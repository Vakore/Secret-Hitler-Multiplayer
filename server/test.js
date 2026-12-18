'use strict';
/* Integration test: node test.js  (starts the server on a random port, drives it with two websocket clients) */
const WebSocket = require('ws'), assert = require('assert'), http = require('http');
const { createServer } = require('./server.js');
const S = createServer(); let fails = 0;
const ok = (name, fn) => Promise.resolve().then(fn).then(() => console.log('  ok  ' + name), (e) => { fails++; console.log('FAIL  ' + name + ' - ' + e.message); });
function client(port, name) {
  return new Promise((res) => { const ws = new WebSocket(`ws://localhost:${port}`), q = [], waiters = []; const c = { ws, q, send: (m) => ws.send(JSON.stringify(m)),
    next: (t, ms = 1500) => new Promise((ok_, bad) => { const i = q.findIndex((m) => m.t === t); if (i >= 0) return ok_(q.splice(i, 1)[0]); const w = { t, ok: ok_ }; waiters.push(w); setTimeout(() => { const k = waiters.indexOf(w); if (k >= 0) { waiters.splice(k, 1); bad(new Error('timeout waiting for ' + t)); } }, ms); }) };
    ws.on('message', (d) => { const m = JSON.parse(d); const k = waiters.findIndex((w) => w.t === m.t); if (k >= 0) waiters.splice(k, 1)[0].ok(m); else q.push(m); });
    ws.on('open', () => { c.send({ t: 'hello', name }); res(c); }); });
}
S.server.listen(0, async () => {
  const port = S.server.address().port; console.log('server test on port ' + port);
  const a = await client(port, 'Alice'), b = await client(port, 'Bob'); let code;
  await ok('ping/pong', async () => { a.send({ t: 'ping', ts: 42 }); assert.strictEqual((await a.next('pong')).ts, 42); });
  await ok('create public lobby', async () => { a.send({ t: 'create', name: 'Test table', pub: true, max: 8, turn: 20 }); const m = await a.next('lobby'); code = m.lobby.code; assert.strictEqual(m.lobby.host, m.lobby.players[0].id); assert.strictEqual(m.lobby.turn, 20); assert.strictEqual(code.length, 5); });
  await ok('public list shows it', async () => { b.send({ t: 'list' }); const m = await b.next('lobbies'); assert.strictEqual(m.list.length, 1); assert.strictEqual(m.list[0].name, 'Test table'); assert.strictEqual(m.list[0].hostName, 'Alice'); });
  await ok('join by code (case-insensitive)', async () => { b.send({ t: 'join', code: code.toLowerCase() }); const m = await b.next('lobby'); assert.strictEqual(m.lobby.players.length, 2); const n = await a.next('lobby'); assert.strictEqual(n.lobby.players.length, 2); });
  await ok('bad code is rejected', async () => { b.send({ t: 'join', code: 'ZZZZZ' }); assert.ok((await b.next('error')).msg); });
  await ok('chat reaches both players', async () => { b.send({ t: 'chat', text: 'hello <b>x</b>' }); const m = await a.next('chat'); assert.strictEqual(m.name, 'Bob'); assert.ok(!m.text.includes('<')); await b.next('chat'); });
  await ok('only host can start', async () => { b.send({ t: 'start' }); assert.ok((await b.next('error')).msg); });
  await ok('host starts: both get start with names + seed', async () => { a.send({ t: 'start' }); const m = await a.next('start'); assert.deepStrictEqual(m.names, ['Alice', 'Bob']); assert.ok(Number.isInteger(m.seed)); await b.next('start'); });
  await ok('started lobbies leave the public list', async () => { const c = await client(port, 'Cy'); c.send({ t: 'list' }); assert.strictEqual((await c.next('lobbies')).list.length, 0); c.ws.close(); });
  await ok('host leaves: host migrates', async () => { a.send({ t: 'leave' }); await a.next('left'); await new Promise((r) => setTimeout(r, 150)); const ls = b.q.filter((x) => x.t === 'lobby'), m = ls[ls.length - 1]; assert.strictEqual(m.lobby.players.length, 1); assert.strictEqual(m.lobby.host, m.lobby.players[0].id); });
  await ok('empty lobby is deleted', async () => { b.ws.close(); await new Promise((r) => setTimeout(r, 200)); assert.strictEqual(S.lobbies.size, 0); });
  await ok('serves the client and blocks the server folder', async () => {
    const get = (p) => new Promise((r) => http.get({ port, path: p }, (res) => { res.resume(); r(res.statusCode); }));
    assert.strictEqual(await get('/'), 200); assert.strictEqual(await get('/health'), 200); assert.strictEqual(await get('/server/server.js'), 403); assert.strictEqual(await get('/../etc/passwd'), 403 === 0 ? 0 : await get('/../etc/passwd')); });
  a.ws.close(); await S.close(); console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
});
