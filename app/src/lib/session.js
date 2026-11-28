import { createContext, createElement, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { io } from 'socket.io-client';
import { setIceServers } from './useVoice';
import { isDue, nowS, review } from './srs';
import { addDays, bump, dayKey, emptyProgress, mergeProgress } from './journey';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/api').replace(/\/$/, '');
// Fallback only: the API's /config (SOCKET_URL in api/.env) wins, so moving the Render service needs no rebuild.
// Public site address, used to build shareable booth links.
export const SITE_URL = Platform.OS === 'web' && typeof window !== 'undefined' && window.location ? window.location.origin : API_URL.replace(/\/api$/, '');
export const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || 'http://localhost:3001';

export const store = Platform.OS === 'web'
  ? {
      get: async (k) => { try { return localStorage.getItem(k); } catch { return null; } },
      set: async (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
    }
  : { get: (k) => SecureStore.getItemAsync(k), set: (k, v) => (v == null ? SecureStore.deleteItemAsync(k) : SecureStore.setItemAsync(k, v)) };

let currentToken = null;
let onUnauthorized = () => {};
// JSON body, tolerating a PHP warning printed before it (only skips ahead when plain parsing fails).
const parseBody = (t) => { try { return JSON.parse(t); } catch { try { return JSON.parse(t.slice(t.search(/[[{]/))); } catch { return {}; } } };
export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  if (currentToken) headers.Authorization = `Bearer ${currentToken}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(API_URL + path, { method, headers, body: form || (body && JSON.stringify(body)) });
  const text = await res.text();
  const data = parseBody(text);
  if (res.status === 401 && currentToken) onUnauthorized();   // expired or revoked token: back to login
  // Not our JSON (a host firewall page, wrong URL…): say where it came from so it can be diagnosed.
  const where = `${API_URL}${path}`.replace(/^https?:\/\//, '');
  if (!res.ok && /captcha|bot verification/i.test(text)) {
    throw new Error("The server's bot protection blocked the app. Turn off bot verification for this site in hPanel → Security / CDN.");
  }
  if (!res.ok) throw Object.assign(new Error(data.error || `Request failed (${res.status}) at ${where}: ${text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90)}`), { details: data.details });
  return data;
}

// Multipart upload with progress (fetch can't report upload progress). Same errors as api().
export function uploadForm(path, form, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', API_URL + path);
    if (currentToken) xhr.setRequestHeader('Authorization', `Bearer ${currentToken}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onerror = () => reject(new Error('Upload failed: check your connection and try again'));
    xhr.ontimeout = () => reject(new Error('Upload timed out: try a smaller file or a better connection'));
    xhr.timeout = 10 * 60 * 1000;
    xhr.onload = () => {
      const data = parseBody(xhr.responseText);
      if (xhr.status === 401 && currentToken) onUnauthorized();
      if (xhr.status >= 200 && xhr.status < 300) return resolve(data);
      const blocked = /captcha|bot verification/i.test(xhr.responseText);
      reject(Object.assign(new Error(data.error || (blocked ? "The server's bot protection blocked the upload" : `Upload failed (${xhr.status})`)), { details: data.details }));
    };
    xhr.send(form);
  });
}

const Ctx = createContext(null);
export const useSession = () => useContext(Ctx);

export function SessionProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('idle');          // idle | connecting | online | offline
  const [everConnected, setEverConnected] = useState(false);
  const [songs, setSongs] = useState([]);
  const [words, setWords] = useState(null);             // My words with their review schedule; null until loaded
  const progRef = useRef(emptyProgress());                // journey / mission / streak / plan (see journey.js)
  const [progress, setProgress] = useState(progRef.current);
  const [progressReady, setProgressReady] = useState(false);
  const saveTimer = useRef(null);
  const [rooms, setRooms] = useState([]);
  const [booths, setBooths] = useState(null);           // saved booths from the API; rooms = which are lit right now
  const [room, setRoom] = useState(null);                 // full state of the booth we're inside
  const [feed, setFeed] = useState([]);                   // chat messages + reactions for that booth
  const [knocks, setKnocks] = useState([]);               // host only: people waiting at the door
  const [notice, setNotice] = useState(null);             // { kind: 'closed'|'removed'|'declined'|'approved', roomId }
  const sockRef = useRef(null);
  const offsetRef = useRef(0);                            // serverNow - Date.now()
  // The booth we're inside: its id and the session (one lighting of its lamp). Only this seat is ever reclaimed after a drop.
  const roomIdRef = useRef(null);
  const sessionRef = useRef(null);
  const knockingRef = useRef(null);                        // the door we're knocking on; only that door may let us in

  const signIn = useCallback(async ({ token, user }) => {
    currentToken = token;
    await store.set('session', JSON.stringify({ token, user }));
    setUser(user);
  }, []);
  const signOut = useCallback(async () => {
    currentToken = null;
    await store.set('session', null);
    sockRef.current?.close();
    setUser(null); setRoom(null); setStatus('idle');
  }, []);

  useEffect(() => { onUnauthorized = signOut; }, [signOut]);

  useEffect(() => {
    store.get('session').then((raw) => {
      try { const s = JSON.parse(raw); if (s?.token) { currentToken = s.token; setUser(s.user); } } catch {}
      setReady(true);
    });
  }, []);

  const loadSongs = useCallback(() => api('/songs').then(setSongs).catch(() => {}), []);
  useEffect(() => { if (user) loadSongs(); }, [user, loadSongs]);

  // My words live here so every screen shows them instantly; changes apply locally first, then sync (the API is slow).
  const guest = user?.role === 'guest';

  // Progress: apply now, save a moment later (batched). Guests keep it for this visit only.
  const track = useCallback((fn) => {
    progRef.current = fn(progRef.current);
    setProgress(progRef.current);
    if (guest) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const keep = addDays(dayKey(), -120);   // daily counters older than ~4 months aren't needed
      const p = { ...progRef.current, days: Object.fromEntries(Object.entries(progRef.current.days).filter(([k]) => k >= keep)) };
      api('/progress', { method: 'POST', body: p }).catch(() => {});
    }, 1500);
  }, [guest]);
  useEffect(() => {
    progRef.current = emptyProgress(); setProgress(progRef.current); setProgressReady(false);
    if (!user) return;
    if (guest) return void setProgressReady(true);
    api('/progress').then((srv) => { track((local) => mergeProgress(local, { ...emptyProgress(), ...srv })); setProgressReady(true); })
      .catch(() => setProgressReady(true));
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadWords = useCallback(() => (guest ? Promise.resolve(setWords([])) : api('/words').then(setWords).catch(() => {})), [guest]);
  useEffect(() => { if (user) loadWords(); else setWords(null); }, [user, loadWords]);
  // w: { word, reading, romaji, meaning, line_jp?, line_en?, booth_name?, song_id?, missed? }. missed = a quiz miss: due again now.
  const saveWord = useCallback(async (w) => {
    if (guest) throw new Error('Create a free account to save words');
    if (!(words || []).some((x) => x.word === w.word)) track((p) => bump(p, dayKey(), 'newWords'));
    setWords((ws) => {
      const list = ws || [];
      const old = list.find((x) => x.word === w.word);
      if (old) return w.missed ? list.map((x) => (x === old ? { ...x, due_at: 0, known: false } : x)) : list;
      return [{ id: `new-${w.word}`, known: false, due_at: 0, interval_days: 0, ease: 2.5, reps: 0, lapses: 0, ...w }, ...list];
    });
    try { await api('/words', { method: 'POST', body: w }); }
    finally { loadWords(); }   // real ids, or undo the optimistic add if it failed
  }, [guest, loadWords, words, track]);
  const updateWord = useCallback((w, fields) => {
    setWords((ws) => ws?.map((x) => (x.id === w.id ? { ...x, ...fields } : x)));
    if (typeof w.id === 'number') api(`/words/${w.id}`, { method: 'PATCH', body: fields }).catch(() => loadWords());
  }, [loadWords]);
  const reviewWord = useCallback((w, rating) => { updateWord(w, review(w, rating)); track((p) => bump(p, dayKey(), 'reviews')); }, [updateWord, track]);
  const dueCount = words ? words.filter((w) => isDue(w, nowS())).length : 0;

  useEffect(() => {
    if (!user) return;
    setStatus('connecting');
    let s = null, cancelled = false;
    (async () => {
      const cfg = await api('/config').catch(() => ({}));
      if (cancelled) return;
      const url = cfg.socket_url || SOCKET_URL;
      setIceServers(cfg.ice_servers);   // STUN + any TURN relays configured on the server
      // Render free tier sleeps; wake it over plain HTTP while socket.io retries with backoff.
      fetch(url).catch(() => {});
      s = io(url, {
        auth: { token: currentToken }, transports: ['websocket'],
        reconnectionDelay: 1000, reconnectionDelayMax: 10000, timeout: 20000,
      });
      sockRef.current = s;
      if (Platform.OS === 'web') window.__socket = s;   // debug handle for tests and devtools

      s.on('connect', async () => {
        setStatus('online'); setEverConnected(true);
        // Clock offset: keep the lowest-latency of three pings.
        let best = Infinity;
        for (let i = 0; i < 3; i++) {
          const t0 = Date.now();
          const { now } = await s.timeout(5000).emitWithAck('time_sync', {}).catch(() => ({}));
          const t1 = Date.now();
          if (now && t1 - t0 < best) { best = t1 - t0; offsetRef.current = now - (t0 + t1) / 2; }
        }
        s.emit('list_rooms', {}, setRooms);
        if (roomIdRef.current) {  // back from a drop: reclaim our own seat in the same session (held 30 s), never a fresh entry
          const roomId = roomIdRef.current;
          s.emit('rejoin_room', { roomId, session: sessionRef.current }, (r) => {
            if (roomIdRef.current !== roomId) return;
            if (r?.room) setRoom(r.room);
            else { roomIdRef.current = null; sessionRef.current = null; setRoom(null); setNotice({ kind: 'closed', roomId }); }
          });
        }
      });
      s.on('disconnect', () => setStatus('offline'));
      s.on('connect_error', (e) => { setStatus('offline'); if (e.message === 'unauthorized') signOut(); });
      s.on('rooms_updated', setRooms);
      // Everything below is for the booth we're in (or knocking on); anything else is ignored.
      const mine = (roomId) => roomId === roomIdRef.current;
      s.on('room_state', (r) => { if (mine(r.id) && r.session === sessionRef.current) setRoom(r); });
      s.on('chat_message', (m) => { if (mine(m.roomId)) setFeed((f) => [...f.slice(-30), m]); });
      s.on('reaction', (m) => { if (mine(m.roomId)) setFeed((f) => [...f.slice(-30), { ...m, text: m.kind, reaction: true }]); });
      s.on('admission_requested', ({ knocks }) => setKnocks(knocks));
      s.on('entry_approved', ({ room }) => {
        if (room.id !== knockingRef.current) return void s.emit('leave_room', { roomId: room.id }, () => {});   // a door we're not at
        knockingRef.current = null;
        roomIdRef.current = room.id; sessionRef.current = room.session;
        setRoom(room); setFeed(room.chat); setKnocks([]); setNotice({ kind: 'approved', roomId: room.id });
      });
      s.on('entry_declined', ({ roomId }) => setNotice({ kind: 'declined', roomId }));
      const gone = (kind) => ({ roomId }) => {
        if (roomId === roomIdRef.current) { roomIdRef.current = null; sessionRef.current = null; setRoom(null); }
        setNotice({ kind, roomId });
      };
      s.on('room_closed', gone('closed'));
      s.on('removed', gone('removed'));
    })();
    return () => { cancelled = true; s?.close(); sockRef.current = null; };
  }, [user, signOut]);

  // Promise-style emit; resolves with the server's ack, rejects with { error }.
  const emit = useCallback((event, data = {}) => new Promise((resolve, reject) => {
    const s = sockRef.current;
    if (!s?.connected) return reject(new Error('Still lighting the lamp… try again in a moment'));
    s.timeout(10000).emit(event, data, (err, res) => {
      if (err) return reject(new Error('The booth did not answer'));
      if (res?.error) return reject(new Error(res.error));
      resolve(res);
    });
  }), []);

  const enterRoom = useCallback((r) => { roomIdRef.current = r.id; sessionRef.current = r.session; setRoom(r); setFeed(r.chat || []); setKnocks([]); }, []);
  const loadBooths = useCallback(() => api('/booths').then(setBooths).catch(() => {}), []);
  useEffect(() => { if (user) loadBooths(); else setBooths(null); }, [user, loadBooths]);
  // A saved booth: get a signed pass from the API, then light it, or walk in if it's already lit.
  // Only ever called from a tap on a booth: entering one booth takes you out of any other (the server enforces it too).
  const lightBooth = useCallback(async (id) => {
    const { ticket } = await api(`/booths/${id}/ticket`, { method: 'POST', body: {} });
    const { room: r } = await emit('light_room', { ticket });
    enterRoom(r);
    return r;
  }, [emit, enterRoom]);
  // Knock on a lit booth's door: an open booth lets you straight in, a private one waits for the host.
  const knock = useCallback(async (id) => {
    knockingRef.current = id;
    const r = await emit('request_entry', { roomId: id }).catch((e) => { knockingRef.current = null; throw e; });
    if (r.status === 'inside') { knockingRef.current = null; enterRoom(r.room); }
    return r;
  }, [emit, enterRoom]);
  const stopKnocking = useCallback((id) => {
    if (knockingRef.current === id) knockingRef.current = null;
    emit('cancel_entry', { roomId: id }).catch(() => {});
  }, [emit]);
  const leaveRoom = useCallback(() => {
    const id = roomIdRef.current;
    roomIdRef.current = null; sessionRef.current = null; setRoom(null); setFeed([]); setKnocks([]);
    if (id) emit('leave_room', { roomId: id }).catch(() => {});
  }, [emit]);
  const subscribe = useCallback((event, fn) => {
    const s = sockRef.current;
    s?.on(event, fn);
    return () => s?.off(event, fn);
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  // Fire-and-forget, droppable emit for streaming data (voice relay chunks): never queue stale audio.
  const sendRaw = useCallback((event, data) => { const s = sockRef.current; if (s?.connected) s.volatile.emit(event, data); }, []);
  const serverNow = useCallback(() => Date.now() + offsetRef.current, []);

  const value = {
    ready, user, status, everConnected, songs, loadSongs, words, loadWords, saveWord, updateWord, reviewWord, dueCount, progress, progressReady, track, rooms, room, feed, knocks, notice, setNotice,
    signIn, signOut, emit, subscribe, sendRaw, leaveRoom, serverNow, booths, loadBooths, lightBooth, knock, stopKnocking,
  };
  return createElement(Ctx.Provider, { value }, children);
}
