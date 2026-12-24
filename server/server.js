'use strict';
/* Lobby / chat / ping server for the Secret Hitler 3D prototype.
   It also serves the client files from the folder above, so ONE free web service hosts everything.
   Gameplay itself is not synchronised yet; this is the networking foundation (lobbies, chat, ping, start signal). */
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const int = (v, hi) => Math.max(0, Math.min(hi, v | 0));
const LK = { costume: ['none', 'napoleon', 'churchill', 'fdr', 'degaulle', 'monty', 'raf', 'gi', 'soviet', 'navy', 'noir', 'lincoln', 'antoinette', 'victoria', 'eleanor', 'rosie', 'thatcher', 'golda', 'ats'], hat: ['none', 'fedora', 'homburg', 'stovepipe', 'bicorne', 'kepi', 'beret', 'ushanka', 'helmet', 'navy', 'flying', 'pillbox', 'bandana', 'widowcap', 'sidecap'], hair: ['none', 'slick', 'sidepart', 'crop', 'napoleon', 'fringe', 'wave', 'buzz', 'wild', 'bun', 'bob', 'victory', 'wig', 'bouffant'], must: ['none', 'pencil', 'chevron', 'handlebar', 'walrus', 'imperial', 'horseshoe', 'chinstrap'] };
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const cleanLook = (l) => (l && typeof l === 'object' ? { costume: oneOf(l.costume, LK.costume, 'none'), hat: oneOf(l.hat, LK.hat, 'fedora'), hair: oneOf(l.hair, LK.hair, 'crop'), hairCol: int(l.hairCol, 6), must: l.must === true ? 'pencil' : oneOf(l.must, LK.must, 'none'), suit: int(l.suit, 9), tie: int(l.tie, 9), shirt: int(l.shirt, 9) } : null);
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

function createServer({ root = path.join(__dirname, '..'), grace = 25000, chatPerSec = 8, heartbeat = +process.env.HB || 15000, rejoinTtl = 10 * 60 * 1000 } = {}) {
  const lobbies = new Map(), clients = new Map(), tokens = new Map(), lastGame = new Map(); let nextId = 1; // lastGame: stable player key (pid) -> code of the lobby they most recently entered
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent((req.url || '/').split('?')[0]);
    if (p === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok v1.3.6 (bot seats relayed, lobby return, instant rejoin, abandon game)'); }
    if (p === '/') p = '/index.html';
    const f = path.normalize(path.join(root, p));
    if (!f.startsWith(path.normalize(root)) || f.includes(`${path.sep}server${path.sep}`) || f.includes('node_modules')) { res.writeHead(403); return res.end('forbidden'); }
    fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); return res.end('not found'); } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(data); });
  });
  const wss = new WebSocketServer({ server, maxPayload: 16 * 1024 });
  const send = (c, m) => { if (c && c.ws && c.ws.readyState === 1) c.ws.send(JSON.stringify(m)); };
  const lobbyInfo = (L) => ({ code: L.code, name: L.name, pub: L.pub, max: L.max, turn: L.turn, started: L.started, host: L.host, hostName: clients.get(L.host) ? clients.get(L.host).name : '', players: [...L.players].map((id) => ({ id, name: clients.get(id).name, online: !clients.get(id).dropped })) });
  const publicList = () => [...lobbies.values()].filter((L) => L.pub && !L.started).map((L) => ({ code: L.code, name: L.name, hostName: clients.get(L.host).name, count: L.players.size, max: L.max, turn: L.turn }));
  const pushLobby = (L) => { const info = lobbyInfo(L); for (const id of L.players) send(clients.get(id), { t: 'lobby', lobby: info }); };
  const newCode = () => { let c; do { c = Array.from({ length: 5 }, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join(''); } while (lobbies.has(c)); return c; };
  const logEv = (L, e) => { const ev = Object.assign({ n: L.log.length }, e); L.log.push(ev); for (const id of L.players) send(clients.get(id), { t: 'g', ev }); return ev; };
  const dropLobby = (L) => { clearTimeout(L.expire); lobbies.delete(L.code); };
  /* final=true: the player is done with this game for good (no rejoin). Otherwise leaving a started game keeps a seat they can rejoin. */
  function leave(c, final) {
    const L = c.lobby && lobbies.get(c.lobby); c.lobby = null; if (!L) return;
    L.players.delete(c.id);
    if (L.started && L.ids) { const gi = L.ids.indexOf(c.id); if (gi >= 0) logEv(L, { k: 'gone', g: gi }); }
    if (L.started && c.pid && !final) L.away.set(c.pid, { id: c.id, name: c.name }); else if (c.pid) L.away.delete(c.pid);
    if (!L.players.size) { if (L.started && L.away.size) { clearTimeout(L.expire); L.expire = setTimeout(() => dropLobby(L), rejoinTtl); if (L.expire.unref) L.expire.unref(); } else dropLobby(L); return; }
    if (L.host === c.id) L.host = [...L.players][0];
    for (const id of L.players) send(clients.get(id), { t: 'sys', text: `${c.name} left` });
    pushLobby(L);
  }
  /* entering a different lobby cancels the right to rejoin the previous game */
  function claim(c, code) { if (c.pid) { const prev = lastGame.get(c.pid); if (prev && prev !== code) { const pl = lobbies.get(prev); if (pl) { pl.away.delete(c.pid); if (pl.started && !pl.players.size && !pl.away.size) dropLobby(pl); } } lastGame.set(c.pid, code); } }
  const rejoinOffer = (c) => { if (!c.pid || c.lobby) return null; const L = lobbies.get(lastGame.get(c.pid)); return L && L.started && L.away.has(c.pid) ? { code: L.code, name: L.name, count: L.players.size, max: L.max } : null; };
  const forget = (c) => { leave(c); clients.delete(c.id); tokens.delete(c.token); };
  wss.on('connection', (ws) => {
    let c = { id: nextId++, ws, name: 'Player' + (nextId - 1), lobby: null, alive: true, token: Math.random().toString(36).slice(2) + Date.now().toString(36), dropped: false, bucket: chatPerSec, bt: Date.now() }; clients.set(c.id, c); tokens.set(c.token, c);
    ws.on('error', () => {});
    ws.on('pong', () => { c.alive = true; });
    send(c, { t: 'welcome', botrelay: 1, id: c.id, token: c.token });
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(raw); } catch (e) { return; } if (!m || typeof m.t !== 'string') return;
      if (m.t === 'resume') {
        const o = tokens.get(String(m.token));
        if (!o || o === c) return send(c, { t: 'resume-failed' });
        clearTimeout(o.timer); if (!o.dropped && o.ws) { const old = o.ws; o.ws = null; try { old.terminate(); } catch (e) { /* ignore */ } } clients.delete(c.id); tokens.delete(c.token); o.ws = ws; o.dropped = false; o.alive = true; c = o;
        ws.on('pong', () => { c.alive = true; });
        const lb = c.lobby && lobbies.get(c.lobby); send(c, { t: 'welcome', botrelay: 1, id: c.id, token: c.token, name: c.name }); send(c, { t: 'resumed', lobby: lb ? lobbyInfo(lb) : null });
        if (lb) { c.returning = false; for (const id of lb.players) if (id !== c.id) send(clients.get(id), { t: 'sys', text: `${c.name} reconnected` }); pushLobby(lb); if (lb.started && lb.ids && lb.ids.includes(c.id)) send(c, { t: 'start', seed: lb.seed, names: lb.names, ids: lb.ids, looks: lb.looks, turn: lb.turn, rejoin: true, log: lb.log }); }
        return;
      }
      const L = c.lobby && lobbies.get(c.lobby);
      switch (m.t) {
        case 'hello': c.name = clean(m.name, 20) || c.name; if (m.look) c.look = cleanLook(m.look); { const pid = clean(m.pid, 40); if (pid.length >= 8) c.pid = pid; } if (c.pid && !c.lobby) for (const o of [...clients.values()]) { /* a refreshed page: its old socket may not have closed yet - release that seat now so the rejoin offer is immediate */ if (o !== c && o.pid === c.pid && o.lobby) { const ol = lobbies.get(o.lobby); if (ol && ol.started) { clearTimeout(o.timer); const ow = o.ws; o.ws = null; forget(o); try { ow && ow.close(); } catch (e) { /* ignore */ } } } } send(c, { t: 'welcome', botrelay: 1, id: c.id, name: c.name }); send(c, { t: 'rejoin', info: rejoinOffer(c) }); break;
        case 'look': c.look = cleanLook(m.look); break;
        case 'h': { if (!L || !L.started) return; const nw = Date.now(); if (nw - (c.ht || 0) < 60) return; c.ht = nw; const y = +m.y, p = +m.p; if (!isFinite(y) || !isFinite(p)) return; for (const id of L.players) if (id !== c.id) send(clients.get(id), { t: 'h', id: c.id, y, p }); break; }
        case 'ping': send(c, { t: 'pong', ts: m.ts }); break;
        case 'list': send(c, { t: 'lobbies', list: publicList() }); break;
        case 'create': {
          leave(c); const code = newCode(), turn = [0, 20, 40, 60].includes(+m.turn) ? +m.turn : 40;
          const lb = { code, name: clean(m.name, 24) || `${c.name}'s table`, pub: m.pub !== false, max: Math.max(5, Math.min(10, +m.max || 10)), turn, host: c.id, players: new Set([c.id]), started: false, away: new Map(), log: [], keys: new Set() };
          lobbies.set(code, lb); c.lobby = code; claim(c, code); pushLobby(lb); break; }
        case 'join': {
          const lb = lobbies.get(clean(m.code, 8).toUpperCase());
          if (!lb) return send(c, { t: 'error', msg: 'No lobby with that code.' });
          if (lb.started) return send(c, { t: 'error', msg: 'That game already started.' });
          if (lb.players.size >= lb.max) return send(c, { t: 'error', msg: 'That lobby is full.' });
          leave(c); lb.players.add(c.id); c.lobby = lb.code; claim(c, lb.code);
          for (const id of lb.players) if (id !== c.id) send(clients.get(id), { t: 'sys', text: `${c.name} joined` });
          pushLobby(lb); break; }
        case 'leave': if (m.final && !c.lobby && c.pid) { const pl = lobbies.get(lastGame.get(c.pid)); if (pl) { pl.away.delete(c.pid); if (pl.started && !pl.players.size && !pl.away.size) dropLobby(pl); } lastGame.delete(c.pid); } else leave(c, !!m.final); send(c, { t: 'left' }); send(c, { t: 'rejoin', info: rejoinOffer(c) }); break;
        case 'rejoin': {
          if (c.lobby) return send(c, { t: 'error', msg: 'Leave your current game first.' });
          const lb = c.pid && lobbies.get(String(m.code || '').toUpperCase()), a = lb && lb.started && lb.away.get(c.pid);
          if (!a || lastGame.get(c.pid) !== lb.code) return send(c, { t: 'error', msg: 'You can no longer rejoin that game.' });
          if (a.id !== c.id) { if (clients.has(a.id)) return send(c, { t: 'error', msg: 'That seat is in use on another connection.' }); clients.delete(c.id); c.id = a.id; clients.set(c.id, c); }
          clearTimeout(lb.expire); lb.away.delete(c.pid); c.name = a.name; const first = !lb.players.size; lb.players.add(c.id); c.lobby = lb.code; if (first) lb.host = c.id;
          send(c, { t: 'welcome', botrelay: 1, id: c.id, name: c.name, token: c.token });
          const gi = lb.ids.indexOf(c.id); if (gi >= 0) logEv(lb, { k: 'back', g: gi });
          send(c, { t: 'start', seed: lb.seed, names: lb.names, ids: lb.ids, looks: lb.looks, turn: lb.turn, rejoin: true, log: lb.log });
          for (const id of lb.players) if (id !== c.id) send(clients.get(id), { t: 'sys', text: `${c.name} rejoined` });
          pushLobby(lb); break; }
        case 'chat': { if (!L) return; const nw = Date.now(); c.bucket = Math.min(chatPerSec, c.bucket + (nw - c.bt) / 1000 * chatPerSec); c.bt = nw; if (c.bucket < 1) return; c.bucket--; const text = clean(m.text, 200); if (!text) return; for (const id of L.players) send(clients.get(id), { t: 'chat', id: c.id, name: c.name, text, dead: !!m.dead }); break; }
        case 'g': { // a game decision from a human seat (or a bot-fallback for a seat nobody is playing)
          const e = m.e; if (!L || !L.started || !L.ids || !e || typeof e !== 'object') return;
          const k = clean(e.k, 8), r = e.r | 0, g = e.g | 0; if (!k || k === 'gone' || k === 'back' || g < 0 || g >= (e.bot ? 16 : L.ids.length)) return; // bot seats (beyond the humans) are decided by the lowest-numbered present human and logged here
          if (JSON.stringify(e.v === undefined ? null : e.v).length > 120) return;
          const mine = L.ids.indexOf(c.id);
          if (e.bot) { if (L.players.has(L.ids[g])) return; } else if (g !== mine) return;
          const key = `${k}|${r}|${g}`; if (L.keys.has(key)) return; L.keys.add(key);
          logEv(L, { k, r, g, v: e.v === undefined ? null : e.v, bot: e.bot ? 1 : 0 }); break; }
        case 'gsync': { if (!L || !L.started) return; for (const ev of L.log.slice(Math.max(0, m.from | 0))) send(c, { t: 'g', ev }); break; }
        case 'again': { c.returning = true; if (L && L.started && (m.seed === undefined || m.seed === L.seed)) { L.started = false; L.ids = null; L.names = null; L.looks = null; L.log = []; L.keys = new Set(); L.away.clear(); L.seed = null; pushLobby(L); } break; } // game over: the table goes back to the lobby
        case 'rtc': { if (!L || typeof m.to !== 'number' || !L.players.has(m.to) || m.to === c.id) return; if (JSON.stringify(m.data || '').length > 12000) return; send(clients.get(m.to), { t: 'rtc', from: c.id, data: m.data }); break; }
        case 'start': {
          if (!L || L.host !== c.id) return send(c, { t: 'error', msg: 'Only the host can start.' });
          L.started = true; const seed = Math.floor(Math.random() * 2 ** 31); const names = [...L.players].map((id) => clients.get(id).name);
          const ids = [...L.players]; L.seed = seed; L.names = names; L.ids = ids; L.looks = ids.map((id) => clients.get(id).look || null); for (const id of L.players) send(clients.get(id), { t: 'start', seed, names, ids, looks: L.looks, turn: L.turn }); pushLobby(L); break; }
        default: break;
      }
    });
    ws.on('close', (code) => {
      if (ws !== c.ws) return; // an old socket that was replaced by a resumed one
      const L = c.lobby && lobbies.get(c.lobby);
      if (!L || !grace || (!c.returning && (code === 1000 || code === 1001 || code === 1005))) return forget(c); // clean close = the player left; anything else = a dropped connection, hold the seat
      c.dropped = true; c.ws = null; for (const id of L.players) if (id !== c.id) send(clients.get(id), { t: 'sys', text: `${c.name} lost connection` }); pushLobby(L);
      c.timer = setTimeout(() => { if (c.dropped) { const l2 = c.lobby && lobbies.get(c.lobby); if (l2) for (const id of l2.players) if (id !== c.id) send(clients.get(id), { t: 'sys', text: `${c.name} timed out` }); forget(c); } }, L.started ? grace : Math.min(grace, 6000)); /* a waiting lobby does not hold seats for long */
    });
  });
  const hb = setInterval(() => { for (const c of clients.values()) { if (!c.ws) continue; if (!c.alive) { c.ws.terminate(); continue; } c.alive = false; try { c.ws.ping(); } catch (e) { /* ignore */ } } }, heartbeat);
  wss.on('close', () => clearInterval(hb));
  return { server, wss, lobbies, clients, close: () => new Promise((res) => { clearInterval(hb); for (const L of lobbies.values()) clearTimeout(L.expire); for (const c of clients.values()) { clearTimeout(c.timer); if (c.ws) c.ws.terminate(); } wss.close(() => server.close(res)); }) };
}

module.exports = { createServer };
if (require.main === module) {
  const port = +process.env.PORT || 8080, s = createServer();
  s.server.listen(port, () => console.log(`Secret Hitler 3D server on http://localhost:${port}  (client + websocket)`));
}
