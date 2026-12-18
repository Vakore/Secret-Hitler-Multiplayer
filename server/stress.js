'use strict';
/* Network stress tests: node stress.js
   Puts a latency / jitter / drop proxy between REAL client code (js/net.js) and the server, then checks
   ping bars, message ordering, flapping connections, long outages, half-open sockets and players leaving mid-game. */
const WebSocket = require('ws'), { WebSocketServer } = WebSocket, assert = require('assert');
const { createServer } = require('./server.js'), { NetClient, bars } = require('../js/net.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 4000, what = 'condition') => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return; await sleep(15); } throw new Error('timed out waiting for ' + what); };
let pass = 0, fail = 0; const results = [];
const check = async (name, fn) => { try { await fn(); pass++; console.log('  ok   ' + name); } catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n')[0] + '\n       ' + String(e.stack).split('\n').slice(1,3).join(' ')); } };

/* ---- proxy: order-preserving latency + jitter, kill, refuse, blackhole ---- */
class Proxy {
  constructor(target, o = {}) { this.target = target; this.o = Object.assign({ latency: 0, jitter: 0 }, o); this.conns = new Set(); this.refuse = false; this.blackhole = false;
    this.wss = new WebSocketServer({ port: 0 }); this.port = this.wss.address().port; this.wss.on('connection', (c) => this.accept(c)); }
  accept(c) {
    if (this.refuse) return c.terminate();
    const up = new WebSocket(`ws://localhost:${this.target}`), pair = { c, up }, q = []; this.conns.add(pair); let upOpen = false;
    const last = { c: 0, up: 0 };
    const queues = { c: [], up: [] };
    const drain = (key, to) => { const qq = queues[key]; while (qq.length && qq[0].at <= Date.now()) { const it = qq.shift(); if (!this.blackhole && to.readyState === 1) to.send(it.data, { binary: it.bin }); } if (qq.length) setTimeout(() => drain(key, to), Math.max(1, qq[0].at - Date.now())); };
    const pipe = (from, to, key) => from.on('message', (data, isBinary) => {
      if (this.blackhole) return;
      const at = Math.max(last[key], Math.round(Date.now() + this.o.latency + Math.random() * this.o.jitter)); last[key] = at;
      const wasEmpty = !queues[key].length; queues[key].push({ at, data, bin: isBinary });
      const go = () => { if (key === 'up' && !upOpen) return setTimeout(go, 5); if (wasEmpty) drain(key, to); else if (!queues[key].timer) drain(key, to); };
      setTimeout(() => { if (key === 'up' && !upOpen) { const w = setInterval(() => { if (upOpen) { clearInterval(w); drain(key, to); } }, 5); } else drain(key, to); }, Math.max(0, at - Date.now()));
    });
    up.on('open', () => { upOpen = true; });
    pipe(c, up, 'up'); pipe(up, c, 'c');
    const gone = () => { this.conns.delete(pair); try { c.terminate(); } catch (e) { /* */ } try { up.terminate(); } catch (e) { /* */ } };
    c.on('close', gone); up.on('close', gone); c.on('error', () => {}); up.on('error', () => {});
  }
  killAll() { for (const p of [...this.conns]) { try { p.c.terminate(); p.up.terminate(); } catch (e) { /* */ } } }
  close() { this.killAll(); this.wss.close(); }
}
const mkClient = (proxyPort, name, extra = {}) => { const n = NetClient(Object.assign({ WebSocket, pingEvery: 150, backoff: [80, 160, 320, 640, 640, 640, 640, 640], timeout: 4000, deadAfter: 1500 }, extra)); n.log = []; n.on('sys', (m) => n.log.push(m.text)); n.chat = []; n.on('chat', (m) => n.chat.push(m)); n.ev = []; for (const e of ['reconnecting', 'reconnected', 'lost']) n.on(e, () => n.ev.push(e)); return n.connect(`ws://localhost:${proxyPort}`, name).then(() => n); };

(async () => {
  const S = createServer({ rejoinTtl: 4000, grace: 1500, heartbeat: 400, chatPerSec: 8 }); await new Promise((r) => S.server.listen(0, r)); const port = S.server.address().port; const proxies = []; const P = (o) => { const p = new Proxy(port, o); proxies.push(p); return p; };
  const clients = []; const C = async (p, name, extra) => { const c = await mkClient(p.port, name, extra); clients.push(c); return c; };

  console.log('\n[1] ping bars (Minecraft style)');
  await check('bar thresholds: 0-100=5, 100-200=4, 200-300=3, 300-400=2, 400+=1, none=0', () => { for (const [ms, b] of [[0, 5], [1, 5], [99, 5], [100, 4], [199, 4], [200, 3], [299, 3], [300, 2], [399, 2], [400, 1], [2500, 1], [null, 0]]) assert.strictEqual(bars(ms), b, `${ms}ms`); });

  console.log('\n[2] latency matrix (one-way latency L, jitter 30% of L): ping ~ 2L, chat stays ordered');
  const table = [];
  for (const L of [0, 40, 120, 250, 450, 900]) {
    await check(`latency ${L} ms one-way`, async () => {
      const pa = P({ latency: L, jitter: L * 0.3 }), pb = P({ latency: L, jitter: L * 0.3 });
      const dead = { deadAfter: 1500 + L * 4 }; const a = await C(pa, 'Host' + L, dead), b = await C(pb, 'Guest' + L, dead);
      a.send({ t: 'create', name: 'lat' + L, pub: true, max: 8, turn: 40 }); await until(() => a.lobby, 3000 + L * 6, 'lobby');
      b.send({ t: 'join', code: a.lobby.code }); await until(() => b.lobby && b.lobby.players.length === 2, 3000 + L * 6, 'join');
      await until(() => a.ping != null && b.ping != null, 3000 + L * 4, 'ping samples'); await sleep(Math.max(600, L * 4));
      for (let i = 0; i < 8; i++) b.send({ t: 'chat', text: 'm' + i }); // within the 8-message burst
      await until(() => a.chat.length >= 8, 3000 + L * 8, 'chat delivery');
      assert.deepStrictEqual(a.chat.map((m) => m.text), Array.from({ length: 8 }, (_, i) => 'm' + i), 'ordering');
      const lo = 2 * L - 25, hi = 2 * L * 1.35 + 120; assert.ok(b.ping >= lo && b.ping <= hi, `ping ${b.ping} not in [${lo}, ${hi}]`);
      table.push([2 * L, b.ping, bars(b.ping)]);
      a.send({ t: 'leave' }); b.send({ t: 'leave' }); a.close(); b.close();
    });
  }
  console.log('       RTT (ms) | measured ping | bars'); for (const [r, m, b] of table) console.log(`       ${String(r).padStart(8)} | ${String(m).padStart(13)} | ${b}`);

  console.log('\n[3] unstable connection: repeated hard drops, seat is held and resumed');
  {
    const pa = P({ latency: 30 }), pb = P({ latency: 60, jitter: 40 });
    const a = await C(pa, 'Alice'), b = await C(pb, 'Bob');
    a.send({ t: 'create', name: 'flap', pub: true, max: 8, turn: 40 }); await until(() => a.lobby, 2000);
    b.send({ t: 'join', code: a.lobby.code }); await until(() => b.lobby && b.lobby.players.length === 2, 2000);
    const bid = b.id; let nChat = 0;
    await check('6 random drops in a row: Bob keeps the same seat each time', async () => {
      for (let i = 0; i < 6; i++) { pb.killAll(); await until(() => b.reconnecting || !b.connected, 1500, 'drop seen'); await until(() => b.connected && !b.reconnecting && b.lobby, 5000, 'resume'); assert.strictEqual(b.id, bid, 'same player id'); b.send({ t: 'chat', text: 'after drop ' + i }); nChat++; await until(() => a.chat.some((m) => m.text === 'after drop ' + i), 3000, 'chat ' + i); await sleep(Math.random() * 300); }
      await until(() => a.chat.filter((m) => m.text.startsWith('after drop')).length === nChat, 4000, 'chat after each resume');
    });
    await check('other players are told: lost connection / reconnected; lobby shows 2 players', () => { assert.ok(a.log.some((t) => /lost connection/.test(t)), 'lost msg'); assert.ok(a.log.some((t) => /reconnected/.test(t)), 'reconnected msg'); assert.strictEqual(a.lobby.players.length, 2); assert.ok(b.ev.includes('reconnecting') && b.ev.includes('reconnected')); });
    await check('drop during a chat burst: no crash, later messages still flow', async () => { for (let i = 0; i < 5; i++) b.send({ t: 'chat', text: 'burst' + i }); pb.killAll(); await until(() => !b.connected, 1500, 'drop seen'); await until(() => b.connected && b.lobby && !b.reconnecting, 5000, 'resume'); b.send({ t: 'chat', text: 'final' }); await until(() => a.chat.some((m) => m.text === 'final'), 3000, 'final chat'); });
    await check('bars go to 0 while reconnecting and come back', async () => { pb.killAll(); await until(() => !b.connected, 1500, 'down'); assert.strictEqual(bars(b.connected ? b.ping : null), 0); await until(() => b.connected && b.ping != null, 5000, 'up'); assert.ok(bars(b.ping) >= 1); });
    a.send({ t: 'leave' }); b.send({ t: 'leave' }); a.close(); b.close();
  }

  console.log('\n[4] outage longer than the grace period');
  {
    const pa = P({ latency: 20 }), pb = P({ latency: 20 });
    const a = await C(pa, 'Host'), b = await C(pb, 'Gone');
    a.send({ t: 'create', name: 'outage', pub: true, max: 8, turn: 40 }); await until(() => a.lobby, 2000); b.send({ t: 'join', code: a.lobby.code }); await until(() => a.lobby.players.length === 2, 2000);
    pb.refuse = true; pb.killAll();
    await check('seat is freed after the grace period and the host is told', async () => { await until(() => a.lobby.players.length === 1, 5000, 'seat freed'); assert.ok(a.log.some((t) => /timed out/.test(t))); });
    await check('client gives up cleanly (lost event, no lobby, not stuck reconnecting)', async () => { await until(() => !b.reconnecting && b.ev.includes('lost'), 8000, 'give up'); assert.strictEqual(b.lobby, null); });
    pb.refuse = false;
    await check('late resume with the old token is refused', async () => { const x = await new Promise((res) => { const w = new WebSocket(`ws://localhost:${port}`); w.on('open', () => w.send(JSON.stringify({ t: 'resume', token: 'stale-token' }))); w.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'resume-failed') { w.close(); res(true); } }); setTimeout(() => res(false), 1500); }); assert.ok(x); });
    a.send({ t: 'leave' }); a.close(); b.close();
  }

  console.log('\n[5] half-open socket (silent blackhole, no close event)');
  {
    const pa = P({ latency: 20 }), pb = P({ latency: 20 });
    const a = await C(pa, 'Host'), b = await C(pb, 'Ghost');
    a.send({ t: 'create', name: 'hole', pub: true, max: 8, turn: 40 }); await until(() => a.lobby, 2000); b.send({ t: 'join', code: a.lobby.code }); await until(() => a.lobby.players.length === 2, 2000);
    const bid = b.id; pb.blackhole = true;
    await check('client notices the dead link on its own (no pongs) and starts reconnecting', async () => { await until(() => b.reconnecting || !b.connected, 4000, 'detect'); });
    pb.blackhole = false; pb.killAll();
    await check('it resumes the same seat even though the server still thought the old socket was alive', async () => { await until(() => b.connected && b.lobby && !b.reconnecting, 6000, 'resume'); assert.strictEqual(b.id, bid); assert.strictEqual(a.lobby.players.length, 2); b.send({ t: 'chat', text: 'back' }); await until(() => a.chat.some((m) => m.text === 'back'), 3000, 'chat'); });
    a.send({ t: 'leave' }); b.send({ t: 'leave' }); a.close(); b.close();
  }

  console.log('\n[6] players leaving mid-game (5 players, 60 ms latency)');
  {
    const ps = [0, 1, 2, 3, 4].map(() => P({ latency: 60, jitter: 30 })); const names = ['Host', 'P2', 'P3', 'P4', 'P5'];
    const cs = []; for (let i = 0; i < 5; i++) cs.push(await C(ps[i], names[i]));
    const starts = []; cs.forEach((c, i) => c.on('start', (m) => starts[i] = m));
    cs[0].send({ t: 'create', name: 'match', pub: true, max: 8, turn: 40 }); await until(() => cs[0].lobby, 2000); const code = cs[0].lobby.code;
    for (let i = 1; i < 5; i++) cs[i].send({ t: 'join', code });
    await until(() => cs.every((c) => c.lobby && c.lobby.players.length === 5), 4000, 'all joined');
    cs[0].send({ t: 'start' });
    await check('all five receive the same start (names + seed)', async () => { await until(() => starts.filter(Boolean).length === 5, 3000, 'start'); assert.ok(starts.every((s) => s.seed === starts[0].seed && [...s.names].sort().join() === [...names].sort().join())); });
    await check('started lobby disappears from the public list and rejects newcomers', async () => { const z = await C(P({}), 'Late'); z.send({ t: 'list' }); await until(() => z.lobbies, 1500); assert.strictEqual(z.lobbies.length, 0); z.send({ t: 'join', code }); let err; z.on('error', (m) => { err = m.msg; }); await until(() => err, 1500, 'error'); assert.ok(/already started/.test(err)); z.close(); });
    await check('clean leave mid-game: others see 4 players and a "left" notice', async () => { cs[1].send({ t: 'leave' }); await until(() => cs[0].lobby.players.length === 4, 3000, 'update'); assert.ok(cs[0].log.some((t) => /P2 left/.test(t))); });
    await check('abrupt disconnect + no return: seat freed after grace', async () => { ps[2].refuse = true; ps[2].killAll(); await until(() => cs[0].lobby.players.length === 3, 6000, 'freed'); assert.ok(!cs[0].lobby.players.some((p) => p.name === 'P3')); });
    await check('a player who flaps during the game keeps their seat', async () => { ps[3].killAll(); await until(() => cs[3].reconnecting || !cs[3].connected, 2000); await until(() => cs[3].connected && cs[3].lobby && !cs[3].reconnecting, 5000, 'resume'); await until(() => cs[0].lobby.players.some((p) => p.name === 'P4' && p.online), 3000, 'P4 online'); });
    await check('host disappears: host role migrates, remaining players keep chatting', async () => { ps[0].refuse = true; ps[0].killAll(); await until(() => cs[3].lobby && cs[3].lobby.host !== cs[0].id && cs[3].lobby.players.length === 2, 6000, 'migrate'); const newHost = cs[3].lobby.host; assert.ok([cs[3].id, cs[4].id].includes(newHost)); cs[4].send({ t: 'chat', text: 'still here' }); await until(() => cs[3].chat.some((m) => m.text === 'still here'), 3000, 'chat'); });
    await check('last players leave: lobby and client records are cleaned up (no leaks)', async () => { cs[3].send({ t: 'leave', final: true }); cs[4].send({ t: 'leave', final: true }); cs.forEach((c) => c.close()); await until(() => S.lobbies.size === 0, 9000, 'lobbies empty (after rejoin window)'); await until(() => S.clients.size === 0, 6000, 'clients cleaned'); });
  }

  console.log('\n[7] abuse / robustness');
  const raw = (fn) => new Promise((res) => { const w = new WebSocket(`ws://localhost:${port}`); w.on('open', () => fn(w, res)); w.on('error', () => {}); setTimeout(() => { try { w.terminate(); } catch (e) { /* */ } res('timeout'); }, 3000); });
  await check('garbage frames and unknown message types are ignored; server still answers ping', async () => { const r = await raw((w, done) => { w.send('not json'); w.send('{"t":123}'); w.send('{"t":"bogus"}'); w.send('null'); w.send(JSON.stringify({ t: 'ping', ts: 7 })); w.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'pong') done(m.ts); }); }); assert.strictEqual(r, 7); });
  await check('oversized frame (>16 KB) closes only that socket', async () => { const r = await raw((w, done) => { w.on('close', (code) => done(code)); w.send('x'.repeat(40000)); }); assert.strictEqual(r, 1009); const ok = await raw((w, done) => { w.on('message', (d) => { if (JSON.parse(d).t === 'pong') done('alive'); }); w.send(JSON.stringify({ t: 'ping', ts: 1 })); }); assert.strictEqual(ok, 'alive'); });
  await check('chat flood is rate limited (not every message is relayed) and html is stripped', async () => { const a = await C(P({}), 'F1'), b = await C(P({}), 'F2'); a.send({ t: 'create', name: 'flood', pub: false, max: 6, turn: 0 }); await until(() => a.lobby, 2000); b.send({ t: 'join', code: a.lobby.code }); await until(() => b.lobby, 2000); for (let i = 0; i < 200; i++) b.send({ t: 'chat', text: '<i>spam' + i }); await sleep(800); assert.ok(a.chat.length > 0 && a.chat.length < 40, `relayed ${a.chat.length}`); assert.ok(!a.chat.some((m) => m.text.includes('<'))); a.close(); b.close(); });
  await check('forged / random resume tokens are rejected', async () => { const r = await raw((w, done) => { w.send(JSON.stringify({ t: 'resume', token: 'abc' })); w.on('message', (d) => { if (JSON.parse(d).t === 'resume-failed') done('rejected'); }); }); assert.strictEqual(r, 'rejected'); });
  await check('capacity: 10th joins, 11th is refused, then fits after someone leaves', async () => { const cs = []; const h = await C(P({}), 'H'); cs.push(h); h.send({ t: 'create', name: 'full', pub: true, max: 10, turn: 40 }); await until(() => h.lobby, 2000); for (let i = 1; i < 10; i++) { const c = await C(P({}), 'G' + i); cs.push(c); c.send({ t: 'join', code: h.lobby.code }); } await until(() => h.lobby.players.length === 10, 5000, 'full'); const x = await C(P({}), 'X'); let err; x.on('error', (m) => { err = m.msg; }); x.send({ t: 'join', code: h.lobby.code }); await until(() => err, 1500, 'refused'); assert.ok(/full/.test(err)); cs[9].send({ t: 'leave' }); await until(() => h.lobby.players.length === 9, 2000); x.send({ t: 'join', code: h.lobby.code }); await until(() => x.lobby && x.lobby.players.length === 10, 2000, 'now fits'); cs.concat([x]).forEach((c) => c.close()); });
  await check('sudden server-side termination of many clients at once leaves no stale lobbies', async () => { const hs = []; for (let i = 0; i < 6; i++) { const c = await C(P({}), 'M' + i); hs.push(c); c.send({ t: 'create', name: 'mass' + i, pub: true, max: 6, turn: 40 }); } await until(() => hs.every((c) => c.lobby), 3000); proxies.forEach((p) => { p.refuse = true; p.killAll(); }); await until(() => S.lobbies.size === 0, 12000, 'cleanup'); hs.forEach((c) => c.close()); });

  await check('voice signalling: rtc relayed only between players of the same lobby, with sender id stamped', async () => { const a = await C(P({}), 'V1'), b = await C(P({}), 'V2'), o = await C(P({}), 'Out'); a.send({ t: 'create', name: 'voice', pub: true, max: 6, turn: 0 }); await until(() => a.lobby, 2000); b.send({ t: 'join', code: a.lobby.code }); await until(() => b.lobby, 2000); let got, leak = false; b.on('rtc', (m) => { got = m; }); o.on('rtc', () => { leak = true; }); a.send({ t: 'rtc', to: b.id, data: { k: 'offer', sdp: 'x' } }); a.send({ t: 'rtc', to: o.id, data: { k: 'offer' } }); a.send({ t: 'rtc', to: b.id, data: { big: 'y'.repeat(13000) } }); await until(() => got, 2000, 'relay'); await sleep(300); assert.strictEqual(got.from, a.id); assert.strictEqual(got.data.k, 'offer'); assert.ok(!leak); [a, b, o].forEach((c) => c.close()); });


  console.log('\n[8] rejoin');
  const mkGame = async (n, label) => { const ps = [], cs = []; for (let i = 0; i < n; i++) { ps.push(P({ latency: 20 })); cs.push(await C(ps[i], label + i, { pid: label + 'pid-' + i + '-abcdefgh' })); }
    cs[0].send({ t: 'create', name: label, pub: true, max: 8, turn: 40 }); await until(() => cs[0].lobby, 2000); const code = cs[0].lobby.code; for (let i = 1; i < n; i++) cs[i].send({ t: 'join', code }); await until(() => cs.every((c) => c.lobby && c.lobby.players.length === n), 3000, 'joined'); cs[0].send({ t: 'start' }); const st = []; cs.forEach((c, i) => c.on('start', (m) => { st[i] = m; })); await until(() => cs.every((c) => c.lobby && c.lobby.started), 3000, 'started'); return { ps, cs, code, st }; };
  const reconnectAs = async (pid, name, extra) => { const x = await C(P({ latency: 20 }), name, Object.assign({ pid }, extra)); await until(() => x.rejoinInfo !== null || x.id, 2000); await sleep(150); return x; };
  await check('closing the page mid-game (new connection, same player key) offers a rejoin and restores the same seat id', async () => {
    const g = await mkGame(3, 'RJ'); const oldId = g.cs[1].id; g.cs[1].close(); await until(() => g.cs[0].lobby.players.length === 2, 3000, 'left');
    const x = await reconnectAs('RJ' + 'pid-1-abcdefgh', 'whatever'); assert.ok(x.rejoinInfo && x.rejoinInfo.code === g.code, 'offer');
    let st; x.on('start', (m) => { st = m; }); x.rejoin(); await until(() => st, 2000, 'start');
    assert.ok(st.rejoin); assert.strictEqual(x.id, oldId); assert.deepStrictEqual(st.ids, g.st[0].ids); assert.strictEqual(st.seed, g.st[0].seed);
    await until(() => g.cs[0].lobby.players.length === 3, 2000, 'back'); assert.ok(g.cs[0].log.some((t) => /rejoined/.test(t))); assert.strictEqual(x.rejoinInfo, null);
    x.send({ t: 'leave', final: true }); g.cs.forEach((c) => c.send({ t: 'leave', final: true })); });
  await check('rejoin after the connection-grace expired (long outage) works too', async () => {
    const g = await mkGame(3, 'RK'); g.ps[2].refuse = true; g.ps[2].killAll(); await until(() => g.cs[0].lobby.players.length === 2, 6000, 'timed out');
    const x = await reconnectAs('RKpid-2-abcdefgh', 'RK2'); assert.ok(x.rejoinInfo); x.rejoin(); await until(() => x.lobby && x.lobby.players.length === 3, 2000, 'rejoined');
    [x, ...g.cs].forEach((c) => c.send({ t: 'leave', final: true })); });
  await check('NOT allowed after joining a different game: offer disappears and rejoin is refused', async () => {
    const g = await mkGame(3, 'RL'); g.cs[1].close(); await until(() => g.cs[0].lobby.players.length === 2, 3000);
    const other = await C(P({}), 'Hostile'); other.send({ t: 'create', name: 'other', pub: true, max: 6, turn: 0 }); await until(() => other.lobby, 2000);
    const x = await reconnectAs('RLpid-1-abcdefgh', 'RL1'); assert.ok(x.rejoinInfo, 'offer before');
    x.send({ t: 'join', code: other.lobby.code }); await until(() => x.lobby, 2000); x.send({ t: 'leave' }); await until(() => x.lobby === null, 2000); await sleep(150);
    assert.strictEqual(x.rejoinInfo, null, 'offer gone'); let err; x.on('error', (m) => { err = m.msg; }); x.send({ t: 'rejoin', code: g.code }); await until(() => err, 2000, 'refused'); assert.ok(/no longer/.test(err));
    assert.strictEqual(g.cs[0].lobby.players.length, 2); [x, other, ...g.cs].forEach((c) => c.send({ t: 'leave', final: true })); });
  await check('also refused after hosting a different game, and while currently inside another lobby', async () => {
    const g = await mkGame(3, 'RM'); g.cs[2].close(); await until(() => g.cs[0].lobby.players.length === 2, 3000);
    const x = await reconnectAs('RMpid-2-abcdefgh', 'RM2'); x.send({ t: 'create', name: 'mine', pub: false, max: 5, turn: 0 }); await until(() => x.lobby, 2000);
    let err; x.on('error', (m) => { err = m.msg; }); x.send({ t: 'rejoin', code: g.code }); await until(() => err, 2000); assert.ok(/Leave your current game|no longer/.test(err));
    x.send({ t: 'leave', final: true }); await sleep(100); err = null; x.send({ t: 'rejoin', code: g.code }); await until(() => err, 2000); assert.ok(/no longer/.test(err)); g.cs.forEach((c) => c.send({ t: 'leave', final: true })); });
  await check('someone else cannot take your seat (wrong player key), and a finished game (final leave) cannot be rejoined', async () => {
    const g = await mkGame(3, 'RN'); g.cs[1].close(); await until(() => g.cs[0].lobby.players.length === 2, 3000); g.cs[2].send({ t: 'leave', final: true }); await sleep(200);
    const evil = await reconnectAs('totally-different-key-1', 'Evil'); assert.strictEqual(evil.rejoinInfo, null); let err; evil.on('error', (m) => { err = m.msg; }); evil.send({ t: 'rejoin', code: g.code }); await until(() => err, 2000); assert.ok(/no longer/.test(err));
    const fin = await reconnectAs('RNpid-2-abcdefgh', 'RN2'); assert.strictEqual(fin.rejoinInfo, null); g.cs.forEach((c) => c.send({ t: 'leave', final: true })); });
  await check('everybody leaves: lobby waits for rejoin, the last-man-standing can come back as host, then it expires', async () => {
    const g = await mkGame(2, 'RO'); g.cs[0].close(); g.cs[1].close(); await until(() => S.lobbies.has(g.code) && S.lobbies.get(g.code).players.size === 0, 4000, 'emptied'); assert.ok(S.lobbies.has(g.code), 'kept for rejoin');
    const x = await reconnectAs('ROpid-1-abcdefgh', 'RO1'); assert.ok(x.rejoinInfo); x.rejoin(); await until(() => x.lobby && x.lobby.host === x.id, 2000, 'host');
    x.close(); await until(() => !S.lobbies.has(g.code), 9000, 'expired'); });


  console.log('\n[9] game-event log (gameplay sync transport)');
  await check('decisions are ordered, deduplicated, authorised, logged, and replayed to a rejoining player', async () => {
    const g = await mkGame(3, 'GE'); const seat = g.cs.map((c) => g.st[0] ? g.st[0].ids.indexOf(c.id) : -1); const ids = g.cs[0].lobby && g.st[0].ids; const my = (i) => ids.indexOf(g.cs[i].id);
    const evs = [[], [], []]; g.cs.forEach((c, i) => c.on('g', (m) => evs[i].push(m.ev)));
    g.cs[1].send({ t: 'g', e: { k: 'vote', r: 1, g: my(1), v: 'ja' } });
    g.cs[1].send({ t: 'g', e: { k: 'vote', r: 1, g: my(1), v: 'nein' } }); // duplicate key: ignored
    g.cs[2].send({ t: 'g', e: { k: 'vote', r: 1, g: my(1), v: 'nein' } }); // somebody else's seat: refused
    g.cs[2].send({ t: 'g', e: { k: 'vote', r: 1, g: my(2), v: 'nein' } });
    g.cs[0].send({ t: 'g', e: { k: 'vote', r: 1, g: my(2), v: 'ja', bot: 1 } }); // bot fallback for a seat that IS present: refused
    await until(() => evs.every((e) => e.length >= 2), 2000, 'events'); await sleep(250);
    for (const e of evs) { assert.strictEqual(e.length, 2, 'exactly 2 events'); assert.deepStrictEqual(e.map((x) => [x.n, x.k, x.g, x.v]), [[0, 'vote', my(1), 'ja'], [1, 'vote', my(2), 'nein']]); }
    // seat 2 leaves for good -> everyone sees 'gone', then a bot-fallback act is accepted for that seat
    const gone = my(2); g.cs[2].send({ t: 'leave' }); await until(() => evs[0].some((x) => x.k === 'gone' && x.g === gone), 3000, 'gone event');
    g.cs[0].send({ t: 'g', e: { k: 'nom', r: 2, g: gone, v: 1, bot: 1 } }); await until(() => evs[1].some((x) => x.k === 'nom'), 2000, 'fallback logged');
    // late/lossy client asks for a replay
    const before = evs[1].length; g.cs[1].send({ t: 'gsync', from: 0 }); await until(() => evs[1].length >= before + 4, 2000, 'replay'); assert.deepStrictEqual(evs[1].slice(before).map((x) => x.n), [0, 1, 2, 3]);
    // the player comes back: gets the whole log in the start message, others see 'back'
    const pid2 = g.cs[2].pid; g.cs[2].close(); await sleep(1800); const x = await reconnectAs(pid2, 'x'); let st; x.on('start', (m) => { st = m; }); x.rejoin(); await until(() => st, 2000, 'rejoin start');
    assert.deepStrictEqual(st.log.map((e) => e.k), ['vote', 'vote', 'gone', 'nom', 'back'].slice(0, st.log.length)); assert.ok(st.log.length >= 4);
    await until(() => evs[0].some((e) => e.k === 'back' && e.g === gone), 2000, 'back event');
    [x, ...g.cs].forEach((c) => c.send({ t: 'leave', final: true })); });

  clients.forEach((c) => c.close()); proxies.forEach((p) => p.close()); await S.close();
  console.log(`\n${fail ? fail + ' FAILED, ' : ''}${pass} passed`); process.exit(fail ? 1 : 0);
})();
