/* Websocket client for the lobby server (server/server.js): connect, auto-reconnect with seat resume, ping bars.
   window.NetClient() makes an independent client (used by the tests); window.Net is the game's instance. */
'use strict';
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const defaultUrl = () => (G.SH_SERVER ? G.SH_SERVER : G.location && G.location.protocol === 'file:' ? 'ws://localhost:8080' : G.location ? (G.location.protocol === 'https:' ? 'wss://' : 'ws://') + G.location.host : 'ws://localhost:8080');
  /* connection quality bars, Minecraft style: 5 bars under 100 ms, 4 under 200, 3 under 300, 2 under 400, else 1; 0 = no connection */
  const bars = (ms) => (ms == null ? 0 : ms < 100 ? 5 : ms < 200 ? 4 : ms < 300 ? 3 : ms < 400 ? 2 : 1);
  const BACKOFF = [400, 800, 1600, 2500, 4000, 4000, 4000, 4000, 4000, 4000];

  function NetClient(opt = {}) {
    const deadAfter = opt.deadAfter || 7000, WS = opt.WebSocket || G.WebSocket, now = opt.now || (() => performance.now()), pingEvery = opt.pingEvery || 2000, backoff = opt.backoff || BACKOFF;
    const pid = opt.pid || (() => { try { let v = G.localStorage && G.localStorage.getItem('shpid'); if (!v) { v = Array.from({ length: 24 }, () => Math.floor(Math.random() * 36).toString(36)).join(''); G.localStorage.setItem('shpid', v); } return v; } catch (e) { return Array.from({ length: 24 }, () => Math.floor(Math.random() * 36).toString(36)).join(''); } })();
    const N = { pid, rejoinInfo: null, connected: false, reconnecting: false, ping: null, id: null, token: null, name: '', lobby: null, lobbies: [], url: '', ws: null, defaultUrl, bars };
    const hs = {}; let lastPong = 0, timer = null, retryTimer = null, wanted = false, tries = 0;
    N.on = (t, f) => { (hs[t] = hs[t] || []).push(f); return f; };
    N.off = (t, f) => { hs[t] = (hs[t] || []).filter((x) => x !== f); };
    const emit = (t, m) => { for (const f of (hs[t] || []).slice()) f(m); };
    N.send = (m) => { if (N.ws && N.ws.readyState === 1) { N.ws.send(JSON.stringify(m)); return true; } return false; };
    const stop = () => { clearInterval(timer); clearTimeout(retryTimer); if (N.ws) { N.ws.onclose = N.ws.onmessage = N.ws.onerror = null; try { N.ws.close(); } catch (e) { /* ignore */ } } N.ws = null; };
    N.close = () => { wanted = false; stop(); N.connected = false; N.reconnecting = false; N.ping = null; N.lobby = null; N.token = null; };
    function attach(ws, onOpen) {
      N.ws = ws;
      ws.onopen = () => { N.connected = true; lastPong = now(); clearInterval(timer); const pg = () => { if (now() - lastPong > deadAfter) return halfOpen(ws); N.send({ t: 'ping', ts: now() }); }; onOpen(); pg(); timer = setInterval(pg, pingEvery); };
      ws.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.t === 'welcome') { N.botrelay = !!m.botrelay; N.id = m.id; if (m.token) N.token = m.token; if (m.name) N.name = m.name; }
        else if (m.t === 'rejoin') N.rejoinInfo = m.info || null;
        else if (m.t === 'start') N.rejoinInfo = null;
        else if (m.t === 'pong') { lastPong = now(); tries = 0; const p = now() - m.ts; N.ping = N.ping == null ? Math.round(p) : Math.round(N.ping * 0.6 + p * 0.4); }
        else if (m.t === 'lobbies') N.lobbies = m.list; else if (m.t === 'lobby') N.lobby = m.lobby; else if (m.t === 'left') N.lobby = null;
        else if (m.t === 'resumed') { N.reconnecting = false; N.lobby = m.lobby || null; emit('reconnected', m); }
        else if (m.t === 'resume-failed') { N.reconnecting = false; N.lobby = null; N.token = null; emit('lost', {}); }
        emit(m.t, m);
      };
      ws.onerror = () => {};
      ws.onclose = () => dropped();
    }
    function dropped() {
      clearInterval(timer); const was = N.connected; N.connected = false; N.ping = null; N.ws = null;
      if (!wanted) return;
      if (was || N.reconnecting) { if (!N.reconnecting) { N.reconnecting = true; emit('reconnecting', {}); } scheduleRetry(); }
    }
    function halfOpen(ws) { /* no pong for too long: the socket looks open but is dead */ ws.onclose = ws.onmessage = ws.onerror = null; try { ws.terminate ? ws.terminate() : ws.close(); } catch (e) { /* ignore */ } dropped(); }
    function scheduleRetry() {
      if (tries >= backoff.length) { N.reconnecting = false; N.lobby = null; N.token = null; emit('lost', {}); emit('close', {}); return; }
      const d = backoff[tries++]; clearTimeout(retryTimer);
      retryTimer = setTimeout(() => { if (!wanted) return; let ws; try { ws = new WS(N.url); } catch (e) { return scheduleRetry(); } attach(ws, () => { if (N.token) N.send({ t: 'resume', token: N.token }); else { N.reconnecting = false; N.send({ t: 'hello', name: N.name, pid, look: N.look }); } }); }, d);
    }
    N.rejoin = () => N.rejoinInfo ? N.send({ t: 'rejoin', code: N.rejoinInfo.code }) : false;
    N.defaultUrl = defaultUrl;
    N.connect = (url, name) => new Promise((res, rej) => {
      if (N.connected && N.url === (url || defaultUrl())) { N.name = name; N.send({ t: 'hello', name, pid, look: N.look }); return res(); }
      stop(); N.connected = false; N.reconnecting = false; N.url = url || defaultUrl(); N.name = name; wanted = true; tries = 0; let ws, done = false;
      try { ws = new WS(N.url); } catch (e) { wanted = false; return rej(new Error('bad address')); }
      const to = setTimeout(() => { if (!done) { done = true; wanted = false; stop(); rej(new Error('timed out')); } }, opt.timeout || 6000);
      attach(ws, () => { done = true; clearTimeout(to); N.send({ t: 'hello', name, pid, look: N.look }); res(); });
      const oe = ws.onerror; ws.onerror = () => { if (!done) { done = true; clearTimeout(to); wanted = false; rej(new Error('could not connect')); } else oe(); };
    });
    return N;
  }
  G.NetClient = NetClient; G.Net = NetClient();
  if (typeof module !== 'undefined') module.exports = { NetClient, bars };
})();
