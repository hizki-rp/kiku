// Smoke test: knock -> admit -> chat -> queue -> host-only guard -> close. Run: npm test
process.env.JWT_SECRET = 'test-secret';
process.env.PORT = '3999';
const crypto = require('crypto');
const assert = require('assert');
const { io: ioc } = require('socket.io-client');
const { server, io } = require('./server');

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
  assert.equal((await chat).text, '灯り = akari');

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

  // invite link: a third person with the room's code walks straight in, a wrong code still knocks
  const third = connect(token(3, 'Mika'));
  await once(third, 'connect');
  assert.equal((await emit(third, 'request_entry', { roomId: room.id, invite: 'nope' })).status, 'waiting');
  await emit(third, 'cancel_entry', { roomId: room.id });
  assert.equal((await emit(third, 'request_entry', { roomId: room.id, invite: room.invite })).status, 'inside');
  assert.ok(room.invite && room.invite.length === 6);
  third.close();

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
  const lit = (await emit(guest, 'light_room', { ticket: ticket() })).room;            // invited guest lights it first
  assert.deepEqual([lit.id, lit.name, lit.knock, lit.hostId, lit.invite], ['b00th001', 'Friday N5 karaoke', true, '2', 'abc123']);
  const ownerIn = (await emit(host, 'light_room', { ticket: ticket() })).room;         // owner arrives: walks in and hosts
  assert.equal(ownerIn.hostId, '1'); assert.equal(ownerIn.members.length, 2);
  await emit(guest, 'leave_room', { roomId: 'b00th001' });
  await emit(host, 'leave_room', { roomId: 'b00th001' });
  assert.equal((await emit(host, 'list_rooms')).length, 0);                            // lamp out when empty...
  assert.equal((await emit(host, 'light_room', { ticket: ticket() })).room.id, 'b00th001');   // ...and it relights with the same id

  host.close(); guest.close(); io.close(); server.close();
  console.log('ok');
})().catch((e) => { console.error(e); process.exit(1); });
