// Smoke test: knock -> admit -> chat -> queue -> host-only guard -> close, plus the rules for who may be inside. Run: npm test
process.env.JWT_SECRET = 'test-secret';
process.env.PORT = '3999';
const crypto = require('crypto');
const assert = require('assert');
const { io: ioc } = require('socket.io-client');
const { server, io } = require('./server');
// YouTube's oEmbed answer, faked: one video refuses embedding, every other one exists.
global.fetch = async (url) => (url.includes('NOTEMBEDDAB') ? { ok: false, status: 401 } : { ok: true, status: 200, json: async () => ({ title: 'Karaoke test video' }) });

const b64u = (s) => Buffer.from(s).toString('base64url');
const token = (sub, name) => {
  const h = b64u('{"alg":"HS256","typ":"JWT"}'), b = b64u(JSON.stringify({ sub, name, exp: Date.now() / 1000 + 60 }));
  return `${h}.${b}.${crypto.createHmac('sha256', 'test-secret').update(`${h}.${b}`).digest('base64url')}`;
};
const connect = (t) => ioc('http://localhost:3999', { auth: { token: t }, transports: ['websocket'] });
const within = (p, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`timed out: ${what}`)), 3000))]);
const emit = (s, ev, d) => within(new Promise((res) => s.emit(ev, d, res)), `ack ${ev}`);
const once = (s, ev) => within(new Promise((res) => s.once(ev, res)), `event ${ev}`);

(async () => {
  const bad = connect('nope');
  assert.equal((await once(bad, 'connect_error')).message, 'unauthorized');
  bad.close();

  const host = connect(token(1, 'Kenji')), guest = connect(token(2, 'Aster'));
  await Promise.all([once(host, 'connect'), once(guest, 'connect')]);

  const { room } = await emit(host, 'create_room', { name: 'Ramen-ya at 2am', knock: true, level: 'N5' });
  assert.equal(room.hostId, '1');

  const asked = once(host, 'admission_requested');
  assert.equal((await emit(guest, 'request_entry', { roomId: room.id })).status, 'waiting');
  assert.deepEqual((await asked).knocks, [{ id: '2', name: 'Aster' }]);

  assert.match((await emit(guest, 'approve_entry', { roomId: room.id, userId: '2' })).error, /not inside/);
  const approved = once(guest, 'entry_approved');
  await emit(host, 'approve_entry', { roomId: room.id, userId: '2' });
  assert.equal((await approved).room.members.length, 2);

  const chat = once(host, 'chat_message');
  await emit(guest, 'chat_message', { roomId: room.id, text: '灯り = akari' });
  const said = await chat;
  assert.deepEqual([said.text, said.roomId], ['灯り = akari', room.id]);   // chat says which booth it belongs to
  assert.ok(room.session && !('invite' in room));

  const started = once(host, 'song_started');
  const state = once(host, 'room_state');
  await emit(guest, 'join_queue', { roomId: room.id, song: { id: 1, title: 'Yoru', duration_s: 48, vocals: true } });
  const s = await started;
  assert.equal((await state).now.vocals, true);   // the singer's vocals choice reaches everyone
  assert.equal(s.songId, 1);
  assert.ok(s.startedAt > Date.now());

  assert.match((await emit(guest, 'skip_song', { roomId: room.id })).error, /Only the host/);
  assert.match((await emit(guest, 'close_room', { roomId: room.id })).error, /Only the host/);

  // voice: guest can't signal before joining; newcomer gets the peers already on voice; signals are relayed
  assert.match((await emit(guest, 'voice_signal', { roomId: room.id, to: '1', data: {} })).error, /not on voice/);
  assert.deepEqual((await emit(host, 'voice_join', { roomId: room.id })).peers, []);
  assert.deepEqual((await emit(guest, 'voice_join', { roomId: room.id })).peers, ['1']);
  const sig = once(host, 'voice_signal');
  await emit(guest, 'voice_signal', { roomId: room.id, to: '1', data: { sdp: 'offer' } });
  assert.deepEqual(await sig, { from: '2', data: { sdp: 'offer' } });
  // relay fallback: PCM from a voice member is forwarded to the named voice members only
  const pcm = once(host, 'voice_pcm');
  guest.emit('voice_pcm', { roomId: room.id, to: ['1'], pcm: new Int16Array([1, -2, 3]).buffer });
  const got = await pcm;
  assert.equal(got.from, '2');
  assert.deepEqual([...new Int16Array(new Uint8Array(got.pcm).buffer)], [1, -2, 3]);
  const left = once(host, 'voice_left');
  await emit(guest, 'voice_leave', { roomId: room.id });
  assert.equal((await left).userId, '2');

  // a private booth has one way in: knock, and the host admits you (an old invite code skips nothing)
  const third = connect(token(3, 'Mika'));
  await once(third, 'connect');
  assert.equal((await emit(third, 'request_entry', { roomId: room.id, invite: 'abc123' })).status, 'waiting');
  await emit(third, 'cancel_entry', { roomId: room.id });
  // and the seat-reclaim after a drop is only for people already inside this session
  assert.equal((await emit(third, 'rejoin_room', { roomId: room.id, session: room.session })).error, 'gone');
  third.close();

  // only the singer: with the spotlight on, relay audio from anyone but the singer (or, with no song, the host) is dropped
  await emit(host, 'voice_join', { roomId: room.id });   // (already on voice: harmless)
  await emit(guest, 'voice_join', { roomId: room.id });
  assert.match((await emit(guest, 'set_spotlight', { roomId: room.id, on: true })).error, /Only the host/);
  const lit = once(guest, 'room_state');
  await emit(host, 'set_spotlight', { roomId: room.id, on: true });
  assert.equal((await lit).spotlight, true);
  let heard = 0;
  const count = () => heard++;
  host.on('voice_pcm', count);
  guest.emit('voice_pcm', { roomId: room.id, to: ['1'], pcm: new Int16Array([5]).buffer });   // guest is the singer (song 1): heard
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(heard, 1);
  await emit(host, 'skip_song', { roomId: room.id });   // no song now: only the host may be heard
  guest.emit('voice_pcm', { roomId: room.id, to: ['1'], pcm: new Int16Array([5]).buffer, at: 123 });
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(heard, 1);
  host.off('voice_pcm', count);
  const pcmAt = once(guest, 'voice_pcm');
  host.emit('voice_pcm', { roomId: room.id, to: ['2'], pcm: new Int16Array([7]).buffer, at: 456 });
  assert.equal((await pcmAt).at, 456);   // the send time travels with the audio, for measuring the delay
  await emit(host, 'set_spotlight', { roomId: room.id, on: false });

  // singer volume: host only, 1-4 times, and everyone gets it in the room state (a new booth starts at 2)
  assert.equal(room.boost, 2);
  assert.match((await emit(guest, 'set_boost', { roomId: room.id, boost: 3 })).error, /Only the host/);
  assert.match((await emit(host, 'set_boost', { roomId: room.id, boost: 9 })).error, /1 to 4/);
  const louder = once(guest, 'room_state');
  await emit(host, 'set_boost', { roomId: room.id, boost: 3 });
  assert.equal((await louder).boost, 3);

  const removed = once(guest, 'removed');
  await emit(host, 'remove_member', { roomId: room.id, userId: '2' });
  await removed;

  const closed = once(host, 'room_closed');
  await emit(host, 'close_room', { roomId: room.id });
  await closed;
  assert.equal((await emit(host, 'list_rooms')).length, 0);

  // saved booths: the API signs a ticket; whoever holds one lights the booth (or walks in), the owner always hosts
  const ticket = (extra) => {
    const h = b64u('{"alg":"HS256","typ":"JWT"}'), b = b64u(JSON.stringify({ typ: 'booth', booth: 'b00th001', name: 'Friday N5 karaoke', level: 'N5',
      color: '#1D4ED8', private: true, owner: '1', invite: 'abc123', exp: Date.now() / 1000 + 60, ...extra }));
    return `${h}.${b}.${crypto.createHmac('sha256', 'test-secret').update(`${h}.${b}`).digest('base64url')}`;
  };
  const asLogin = connect(ticket());
  assert.equal((await once(asLogin, 'connect_error')).message, 'unauthorized');   // a booth ticket is not a login
  asLogin.close();
  assert.match((await emit(guest, 'light_room', { ticket: ticket({ exp: 1 }) })).error, /expired/);
  assert.match((await emit(guest, 'light_room', { ticket: token(9, 'x') })).error, /expired/);   // a login is not a booth ticket
  assert.match((await emit(guest, 'light_room', { ticket: ticket() })).error, /only its owner/);   // a private booth: only its owner lights it
  const ownerIn = (await emit(host, 'light_room', { ticket: ticket() })).room;         // owner lights it and hosts
  assert.deepEqual([ownerIn.id, ownerIn.name, ownerIn.knock, ownerIn.hostId, ownerIn.members.length], ['b00th001', 'Friday N5 karaoke', true, '1', 1]);
  await emit(guest, 'leave_room', { roomId: 'b00th001' });
  await emit(host, 'leave_room', { roomId: 'b00th001' });
  assert.equal((await emit(host, 'list_rooms')).length, 0);                            // lamp out when empty...
  const relit = (await emit(host, 'light_room', { ticket: ticket() })).room;               // ...and it relights with the same id
  assert.equal(relit.id, 'b00th001');

  // the reported bug: a booth closes while a friend's phone is asleep; the owner lights it again; the friend's phone
  // wakes and tries to reclaim its old seat. The new session has no seat for them, so they stay out.
  const open = (extra) => ticket({ booth: 'b00th002', private: false, ...extra });
  const first = (await emit(host, 'light_room', { ticket: open() })).room;   // owner moves to an open booth...
  assert.equal((await emit(host, 'list_rooms')).find((r) => r.id === 'b00th001'), undefined);   // ...leaving the first one (one booth at a time)
  const friendIn = (await emit(guest, 'light_room', { ticket: open() })).room;                    // friend taps it: open, so walks in
  assert.equal(friendIn.members.length, 2);
  const came = (await emit(host, 'list_rooms')).find((r) => r.id === 'b00th002');
  assert.equal(came.count, 2);
  guest.disconnect();                                                                             // friend's phone sleeps
  await emit(host, 'close_room', { roomId: 'b00th002' });                                         // owner turns the lamp off
  const second = (await emit(host, 'light_room', { ticket: open() })).room;                       // and lights it again
  assert.notEqual(second.session, first.session);
  guest.connect(); await once(guest, 'connect');
  assert.equal((await emit(guest, 'rejoin_room', { roomId: 'b00th002', session: first.session })).error, 'gone');
  assert.equal((await emit(guest, 'rejoin_room', { roomId: 'b00th002', session: second.session })).error, 'gone');   // not a member of this session either
  assert.equal((await emit(host, 'list_rooms')).find((r) => r.id === 'b00th002').count, 1);       // only the owner is inside

  // a dropped connection inside the same session keeps its seat for 30 s and can reclaim it
  await emit(guest, 'light_room', { ticket: open() });
  const inSession = (await emit(guest, 'rejoin_room', { roomId: 'b00th002', session: second.session })).room;
  assert.equal(inSession.members.length, 2);

  // entering another booth takes you out of this one, and the others see you leave
  const leftMsg = new Promise((res) => host.on('chat_message', (m) => m.system && /Aster left/.test(m.text) && res(m)));
  await emit(guest, 'light_room', { ticket: ticket({ booth: 'b00th003', private: false, owner: '2' }) });
  assert.equal((await within(leftMsg, 'left message')).roomId, 'b00th002');
  assert.equal((await emit(host, 'list_rooms')).find((r) => r.id === 'b00th002').count, 1);

  // a lit private booth: a non-owner's ticket can't walk past the door, they knock instead
  const priv = (await emit(host, 'light_room', { ticket: ticket({ booth: 'b00th004' }) })).room;
  assert.equal(priv.knock, true);
  assert.match((await emit(guest, 'light_room', { ticket: ticket({ booth: 'b00th004' , owner: '1' }) })).error, /knock/);
  assert.equal((await emit(guest, 'request_entry', { roomId: 'b00th004' })).status, 'waiting');

  // YouTube karaoke: a pasted video is checked with YouTube (title from there); its length comes from the first player
  const ytRoom = (await emit(host, 'create_room', { name: 'YouTube night', knock: false })).room;
  assert.match((await emit(host, 'join_queue', { roomId: ytRoom.id, song: { youtube: 'not-an-id' } })).error, /not a YouTube/);
  assert.match((await emit(host, 'join_queue', { roomId: ytRoom.id, song: { youtube: 'NOTEMBEDDAB' } })).error, /outside YouTube/);
  const queued = once(host, 'room_state');
  assert.deepEqual(await emit(host, 'join_queue', { roomId: ytRoom.id, song: { youtube: 'jNQXAC9IVRw' } }), { ok: true });
  const ytNow = (await queued).now;
  assert.deepEqual([ytNow.youtube, ytNow.title, ytNow.durationS, ytNow.singerId], ['jNQXAC9IVRw', 'Karaoke test video', 0, '1']);
  const timed = once(host, 'room_state');
  assert.deepEqual(await emit(host, 'set_duration', { roomId: ytRoom.id, startedAt: ytNow.startedAt, durationS: 19.5 }), { ok: true });
  assert.equal((await timed).now.durationS, 19.5);
  await emit(host, 'set_duration', { roomId: ytRoom.id, startedAt: ytNow.startedAt, durationS: 1 });   // only the first report counts
  assert.equal((await emit(host, 'list_rooms')).find((r) => r.id === ytRoom.id).nowTitle, 'Karaoke test video');

  host.close(); guest.close(); io.close(); server.close();
  console.log('ok');
})().catch((e) => { console.error(e); process.exit(1); });
