/* Secret Hitler: dark-room table demo. You + N-1 bots (N = 2..10). Presidency/chancellorship tossed around, votes, and the full policy hand-off. */
'use strict';
(async function () {
  const $ = (id) => document.getElementById(id);
  const canvas = $('gl');
  await loadAssets();
  const r = new Renderer(canvas); r.setRetro(false);
  const W = Object.create(World.prototype); W.r = r; W.tex = {}; W.t = 0;
  W.buildAvatarMeshes(); W.buildMisc();
  const T = (cv, o) => r.texFromCanvas(cv, o || { repeat: true });
  const polL = policyCard('L'), polF = policyCard('F');
  const tex = {
    ja: T(voteCard(true), { repeat: false }), nein: T(voteCard(false), { repeat: false }),
    pres: T(imgCanvas('pres'), { repeat: false }), chan: T(imgCanvas('chan'), { repeat: false }),
    cardL: T(polL, { repeat: false }), cardF: T(polF, { repeat: false }), backP: null, unk: null,
    floor: T(texWood('#5a3a20', '#1f1109', 8)), felt: T(texFelt()), wood: T(texWood('#4b2d17', '#1c0f07', 5, true)), wall: T(texWallpaper()),
    boardL: null, boardF: null,
    roleL: T(roleCard('L'), { repeat: false }), roleF: T(roleCard('F'), { repeat: false }), roleH: T(roleCard('H'), { repeat: false }), rback: T(cardBack(), { repeat: false }),
  };
  const ovCv = (txt) => { const c = mkCanvas(256, 384), x = c.getContext('2d'); x.fillStyle = 'rgba(255,255,255,0.92)'; rr(x, 6, 6, 244, 372, 14); x.fill(); x.fillStyle = '#2a2024'; x.font = 'bold 46px ui-monospace,Menlo,Consolas,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 192); return c; };
  tex.ovD = T(ovCv('DISCARD'), { repeat: false }); tex.ovP = T(ovCv('PLAY'), { repeat: false });
  const dataURL = {}; const imgOf = (k) => dataURL[k] || (dataURL[k] = (k[0] === 'r' ? roleCard(k[1]) : partyCard(k[1])).toDataURL('image/png'));
  const gunMesh = (() => { const m = new MB(); m.box(0, 0, 0, 0.03, 0.1, 0.045, [0.1, 0.1, 0.11], 0); m.box(0, 0.065, 0.06, 0.032, 0.042, 0.2, [0.2, 0.2, 0.22], 0); m.box(0, 0.04, -0.005, 0.02, 0.012, 0.05, [0.07, 0.07, 0.08], 0); m.box(0, 0.095, 0.06, 0.008, 0.008, 0.18, [0.05, 0.05, 0.06], 0); return r.mesh(m); })();
  const polBack = () => { const c = mkCanvas(256, 384), x = c.getContext('2d'); x.fillStyle = '#f1ede4'; rr(x, 0, 0, 256, 384, 10); x.fill(); x.fillStyle = '#3a3c40'; x.beginPath(); x.moveTo(30, 22); x.lineTo(226, 22); x.lineTo(226, 362); x.lineTo(30, 362); x.lineTo(30, 62); x.closePath(); x.fill(); x.fillStyle = '#f1ede4'; x.beginPath(); x.moveTo(30, 22); x.lineTo(70, 22); x.lineTo(30, 62); x.closePath(); x.fill(); x.fillStyle = '#26282b'; x.beginPath(); x.moveTo(70, 22); x.lineTo(70, 62); x.lineTo(30, 62); x.closePath(); x.fill(); x.fillStyle = '#f1ede4'; x.font = 'bold 40px ui-monospace,Menlo,Consolas,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POLICY', 128, 110); x.fillRect(60, 142, 136, 0); x.strokeStyle = '#f1ede4'; x.setLineDash([2, 5]); x.lineWidth = 2; x.beginPath(); x.moveTo(52, 140); x.lineTo(204, 140); x.stroke(); x.setLineDash([]); x.fillStyle = 'rgba(241,237,228,0.35)'; for (const [u, v, w] of [[60, 300, 5], [188, 250, 4], [90, 215, 3], [170, 330, 4]]) x.fillRect(u, v, w, w); return c; };
  const polUnk = () => { const c = mkCanvas(256, 384), x = c.getContext('2d'); x.fillStyle = '#efe3c4'; rr(x, 0, 0, 256, 384, 16); x.fill(); x.fillStyle = '#6a6470'; rr(x, 12, 12, 232, 360, 10); x.fill(); x.fillStyle = '#efe3c4'; x.font = 'bold 84px ui-monospace,Menlo,Consolas,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('???', 128, 192); return c; };
  tex.backP = T(polBack(), { repeat: false }); tex.unk = T(polUnk(), { repeat: false });
  const boardCv = { lib: mkCanvas(2048, 728), fas: mkCanvas(2048, 728) };
  tex.boardL = T(boardCv.lib, { repeat: false }); tex.boardF = T(boardCv.fas, { repeat: false });
  (() => { const c = mkCanvas(384, 256), x = c.getContext('2d'); x.fillStyle = '#6a8f7a'; x.fillRect(0, 0, 384, 256); x.fillStyle = '#35503f'; rr(x, 6, 6, 372, 244, 14); x.fill(); x.fillStyle = '#7ad9a6'; x.beginPath(); for (let i = 0; i < 20; i++) x.arc(24 + i * 17, 14, 6, 0, 7); x.fill(); x.fillStyle = '#6fe0a3'; rr(x, 16, 20, 352, 216, 8); x.fill(); x.fillStyle = '#4fbf86'; for (let i = 0; i < 22; i++) { x.beginPath(); x.arc(14 + i * 16.6, 240, 5, 0, 7); x.fill(); } x.fillStyle = '#6fe0a3'; rr(x, 16, 20, 352, 208, 8); x.fill(); x.strokeStyle = 'rgba(30,90,60,0.5)'; x.lineWidth = 4; rr(x, 30, 36, 324, 176, 6); x.stroke(); x.fillStyle = '#1f3f2e'; x.font = 'bold 54px ui-monospace,Menlo,Consolas,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BALLOT', 192, 118); x.fillRect(70, 158, 244, 6); x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(20, 24, 344, 4); tex.back = T(c, { repeat: false }); })();

  const mesh = (f) => { const m = new MB(); f(m); return r.mesh(m); };
  const WH = [1, 1, 1], TH = 0.76, HX = 1.5, HZ = 1.25; // oval table: semi-axes
  // elliptical slab pieces (the mesh builder only has boxes, planes and round cylinders)
  const NE = 2.3, sp = (c, e) => Math.sign(c) * Math.abs(c) ** e; // table outline: a superellipse, so the long sides bulge out
  const SX = (t, a) => a * sp(Math.cos(t), 2 / NE), SZ = (t, b) => b * sp(Math.sin(t), 2 / NE);
  const outN = (x, z, a, b) => { const nx = sp(x / a, NE - 1) / a, nz = sp(z / b, NE - 1) / b, l = Math.hypot(nx, nz) || 1; return [nx / l, nz / l]; };
  const ellTop = (m, a, b, y, seg, rep) => { const P = (t) => [SX(t, a), y, SZ(t, b)], uv = (p) => [(p[0] / (2 * a) + 0.5) * rep[0], (p[2] / (2 * b) + 0.5) * rep[1]]; for (let i = 0; i < seg; i++) for (const p of [[0, y, 0], P((i + 1) / seg * 2 * Math.PI), P(i / seg * 2 * Math.PI)]) m.vert(p, [0, 1, 0], uv(p), WH); };
  const ellSide = (m, a, b, y0, y1, seg, k) => { for (let i = 0; i < seg; i++) { const t0 = i / seg * 2 * Math.PI, t1 = (i + 1) / seg * 2 * Math.PI, nn = (t) => { const n = outN(SX(t, a), SZ(t, b), a, b); return [n[0], 0, n[1]]; }, pt = (t, y) => [SX(t, a), y, SZ(t, b)], u0 = t0 * 1.2 * k, u1 = t1 * 1.2 * k, v = (y1 - y0) * k;
    m.vert(pt(t0, y0), nn(t0), [u0, v], WH); m.vert(pt(t1, y0), nn(t1), [u1, v], WH); m.vert(pt(t1, y1), nn(t1), [u1, 0], WH); m.vert(pt(t0, y0), nn(t0), [u0, v], WH); m.vert(pt(t1, y1), nn(t1), [u1, 0], WH); m.vert(pt(t0, y1), nn(t0), [u0, 0], WH); } };
  const floor = mesh((m) => m.plane(0, 0, 0, 16, 16, WH, [8, 8]));
  const walls = mesh((m) => { m.wall(0, 2, -5, 12, 4, 0, 1, WH, [6, 2]); m.wall(0, 2, 5, 12, 4, 0, -1, WH, [6, 2]); m.wall(-6, 2, 0, 10, 4, 1, 0, WH, [5, 2]); m.wall(6, 2, 0, 10, 4, -1, 0, WH, [5, 2]); });
  const tableTop = mesh((m) => { ellSide(m, HX + 0.05, HZ + 0.05, TH - 0.06, TH, 96, 1.5); ellTop(m, HX + 0.05, HZ + 0.05, TH, 96, [(HX * 2 + 0.1) * 1.5, (HZ * 2 + 0.1) * 1.5]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box(sx * 1.15, 0.36, sz * 0.5, 0.09, 0.72, 0.09, WH, 1.5); });
  const felt = mesh((m) => ellTop(m, HX - 0.03, HZ - 0.03, TH + 0.004, 72, [HX * 2 / 0.22, HZ * 2 / 0.22]));
  const BX = -0.2, BZ = { L: 0.26, F: -0.31 };
  const boardMesh = (z) => mesh((m) => m.plane(BX, TH + 0.026, z, 1.5, 0.533, WH, [1, 1]));
  const boardL = boardMesh(BZ.L), boardF = boardMesh(BZ.F);
  const boardBase = mesh((m) => { for (const z of [BZ.L, BZ.F]) m.box(BX, TH + 0.011, z, 1.56, 0.014, 0.6, [0.1, 0.07, 0.05], 0); });
  const DECK = [-0.84, BZ.L], DISC = [0.43, BZ.L], PB = TH + 0.026, CT = 0.0075, PY = TH + 0.007;
  const frameMesh = mesh((m) => { const c = [1, 1, 1]; for (const z of [-0.09, 0.09]) m.box(0, 0, z, 0.13, 0.004, 0.006, c, 0); for (const x of [-0.065, 0.065]) m.box(x, 0, 0, 0.006, 0.004, 0.18, c, 0); });
  const slab = mesh((m) => m.box(0, 0, 0, 1, 1, 1, [0.93, 0.88, 0.76], 0));
  const pileMesh = mesh((m) => m.box(0, 0.5, 0, 1, 1, 1, [0.92, 0.86, 0.7], 0));

  /* tent-card ("triangular prism") placards, image on the face that looks at the rest of the table */
  const PW = 0.26, PD = 0.07, PHT = 0.06;
  const prismFace = mesh((m) => { const n = [0, PD / 2, PHT], l = Math.hypot(n[1], n[2]), nn = [0, n[1] / l, n[2] / l], c = WH, a = [-PW / 2, 0, PD / 2], b = [PW / 2, 0, PD / 2], t1 = [PW / 2, PHT, 0], t0 = [-PW / 2, PHT, 0];
    for (const [p, uv] of [[a, [0, 1]], [b, [1, 1]], [t1, [1, 0]], [a, [0, 1]], [t1, [1, 0]], [t0, [0, 0]]]) m.vert(p, nn, uv, c); });
  const prismBody = mesh((m) => { const c = WH, nb = [0, PD / 2, -PHT], l = Math.hypot(nb[1], nb[2]), n2 = [0, nb[1] / l, nb[2] / l];
    const a = [PW / 2, 0, -PD / 2], b = [-PW / 2, 0, -PD / 2], t0 = [-PW / 2, PHT, 0], t1 = [PW / 2, PHT, 0];
    for (const p of [a, b, t0, a, t0, t1]) m.vert(p, n2, [0, 0], c);
    for (const sx of [-1, 1]) for (const p of [[sx * PW / 2, 0, PD / 2], [sx * PW / 2, PHT, 0], [sx * PW / 2, 0, -PD / 2]]) m.vert(p, [sx, 0, 0], [0, 0], c); });

  const LOOK = { body: 'std', skin: 3, hair: 0, hairStyle: 'short', shirt: 6, pants: 6, shoes: 6, hat: 'fedora', glasses: true, tie: 'tie', face: 'neutral', scale: 1, suit: true, blocky: true };

const hashS = (t) => { let h = 2166136261 >>> 0; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const mul32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  /* ---------- tween engine ---------- */
  const tws = [];
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), easeO = (t) => 1 - Math.pow(1 - t, 3), lin = (t) => t;
  function tween(o, k, to, dur, ease = easeIO) {
    for (let i = tws.length - 1; i >= 0; i--) if (tws[i].o === o && tws[i].k === k) { const x = tws.splice(i, 1)[0]; x.res(); }
    return new Promise((res) => tws.push({ o, k, from: Array.isArray(o[k]) ? o[k].slice() : o[k], to, t: 0, dur, ease, res }));
  }
  const wait = (s) => tween({ v: 0 }, 'v', 1, s, lin);
  function stepTweens(dt) {
    for (let i = tws.length - 1; i >= 0; i--) {
      const w = tws[i]; w.t += dt; const u = Math.min(1, w.t / w.dur), e = w.ease(u);
      w.o[w.k] = Array.isArray(w.to) ? w.to.map((v, j) => w.from[j] + (v - w.from[j]) * e) : w.from + (w.to - w.from) * e;
      if (u >= 1) { tws.splice(i, 1); w.res(); }
    }
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const xf = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const SUITS = [['Black', [0.075, 0.075, 0.085]], ['Charcoal', [0.17, 0.17, 0.19]], ['Navy', [0.06, 0.09, 0.22]], ['Brown', [0.22, 0.13, 0.07]], ['Burgundy', [0.26, 0.05, 0.09]], ['Forest', [0.06, 0.17, 0.09]], ['Grey', [0.36, 0.36, 0.39]]];
  const TIES = [['Red', [0.7, 0.08, 0.08]], ['Blue', [0.1, 0.22, 0.65]], ['Gold', [0.82, 0.62, 0.12]], ['Green', [0.1, 0.45, 0.2]], ['Black', [0.04, 0.04, 0.05]], ['Purple', [0.42, 0.12, 0.52]], ['White', [0.9, 0.9, 0.88]]];
  const SHIRTS = [['White', [0.92, 0.92, 0.9]], ['Cream', [0.85, 0.8, 0.64]], ['Sky', [0.6, 0.75, 0.92]], ['Pink', [0.92, 0.66, 0.72]], ['Grey', [0.55, 0.55, 0.58]], ['Black', [0.06, 0.06, 0.07]]];
  const toast = (t) => { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3500); };
  const Mic = { stream: null, on: false, err: '',
    async request() { if (this.stream) return true; try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); this.on = true; this.err = ''; } catch (e) { this.err = e && e.name === 'NotAllowedError' ? 'Microphone permission denied' : 'No microphone available'; this.on = false; } this.ui(); if (this.stream && window.VoiceNet) VoiceNet.setStream(this.stream); return !!this.stream; },
    toggle() { if (!this.stream) { toast('Requesting microphone...'); this.request().then((ok) => toast(ok ? 'Microphone on' : (this.err || 'No microphone'))); return; } this.on = !this.on; this.stream.getAudioTracks().forEach((t) => { t.enabled = this.on; }); toast(this.on ? 'Microphone on' : 'Microphone muted'); this.ui(); },
    ui() { const e = $('micind'); e.className = this.stream ? (this.on ? 'on' : 'off') : 'none'; e.textContent = this.stream ? (this.on ? 'MIC ON' : 'MIC OFF') : 'NO MIC'; e.title = 'Click (or press M) to toggle the microphone'; const l = $('lobMic'); if (l) { l.className = e.className; l.textContent = this.stream ? (this.on ? 'Mic on - click to mute' : 'Mic muted - click to unmute') : 'No mic - click to enable'; } } };
  $('lobMic').addEventListener('click', () => Mic.toggle()); Mic.ui();
  $('micind').addEventListener('click', (e) => { e.stopPropagation(); Mic.toggle(); }); $('micind').addEventListener('pointerdown', (e) => e.stopPropagation());
  let mHeld = false, time = 0, paused = false, menuOn = true, inGame = false;
  const SET = Object.assign({ vol: 0.8, sens: 1, dbg: false, turn: 40, srv: '', look: { costume: 'none', hat: 'fedora', hair: 'crop', hairCol: 1, must: 'none', suit: 0, tie: 0, shirt: 0 } }, (() => { try { return JSON.parse(localStorage.getItem('shset') || '{}'); } catch (e) { return {}; } })());
  SET.look = Object.assign({ costume: 'none', hat: 'fedora', hair: 'crop', hairCol: 1, must: 'none', suit: 0, tie: 0, shirt: 0 }, SET.look); if (SET.look.must === true) SET.look.must = 'pencil'; else if (SET.look.must === false) SET.look.must = 'none';
  const NUMK = { suit: 1, tie: 1, shirt: 1, hairCol: 1 }, lv = (k, v) => (NUMK[k] ? +v : v);
  const lookFrom = (c) => Object.assign({}, LOOK, { fit: Outfits.fit({ costume: c.costume, hat: c.hat, hair: c.hair, hairCol: c.hairCol, must: c.must === true ? 'pencil' : c.must === false ? 'none' : c.must }), suitCol: SUITS[c.suit | 0][1], tieCol: TIES[c.tie | 0][1], shirtCol: SHIRTS[c.shirt | 0][1], glasses: false });
  const saveSet = () => { try { localStorage.setItem('shset', JSON.stringify(SET)); } catch (e) { /* ignore */ } };

  function begin(N, opt = {}) {
    const SY = opt.sync || null; // multiplayer: me = my global seat, K = number of human seats (global seats 0..K-1), the rest are bots
    // seating: a seeded shuffle puts humans and bots in random chairs around the ring; everyone sees the same ring, rotated so that they sit at the bottom
    const ring = SY ? (() => { const a = [...Array(N).keys()], rr = mul32(hashS('ring' + SY.seed)); for (let i = N - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })() : null;
    const slotOf = ring ? ring.map((g, sl) => [g, sl]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) : null, mySlot = SY ? slotOf[SY.me] : 0, me = SY ? SY.me : 0;
    const toG = (l) => (SY ? ring[(mySlot + l) % N] : l), toL = (g) => (SY ? (((slotOf[g] - mySlot) % N) + N) % N : g);
    /* ---------- seats ---------- */
    // seats around the oval: one at each end, the rest split over the two long sides (3 + 3 for eight players)
    const SEAT = (() => {
      const ax = HX + 0.26, az = HZ + 0.26, ends = Math.min(2, N), rest = N - ends, k1 = Math.ceil(rest / 2), k2 = rest - k1, slots = [[ax, 0]];
      const side = (k, sgn) => { for (let j = 0; j < k; j++) { const x = sgn * ((k - 1) / 2 - j) * (k > 1 ? Math.min(1.4, 1.5 * ax / (k - 1)) : 0); slots.push([x, sgn * az * Math.max(0, 1 - Math.abs(x / ax) ** NE) ** (1 / NE)]); } };
      side(k1, 1); if (ends > 1) slots.push([-ax, 0]); side(k2, -1);
      const off = SY ? mySlot : q.has('slot') ? +q.get('slot') : Math.floor(Math.random() * N); // multiplayer: every player sits at the same fixed spot on everyone's table (the seeded ring decides who sits where)
      return Array.from({ length: N }, (_, i) => { const [x, z] = slots[(off + i) % N]; return { x, z, yaw: (() => { const n = outN(x, z, ax, az); return Math.atan2(-n[0], -n[1]); })() }; });
    })();
    const gr = SY ? mul32(hashS('deck' + SY.seed)) : Math.random, rk = (...parts) => (SY ? mul32(hashS(SY.seed + '|' + parts.join('|')))() : Math.random());
    const NAME = Array.from({ length: N }, (_, i) => (i === 0 && !opt.spectate ? 'You' : i === 0 ? 'Bot 1' : SY ? (toG(i) < SY.K ? SY.gnames[toG(i)] : 'Bot ' + (toG(i) - SY.K + 1)) : (opt.names && opt.names[i - 1]) || (N === 2 ? 'Bot' : 'Bot ' + (i + (opt.spectate ? 1 : 0)))));
    const seatM = (i) => M4.mul(M4.T(SEAT[i].x, 0, SEAT[i].z), M4.RY(SEAT[i].yaw));
    const baseM = (i) => M4.mul(seatM(i), M4.T(0, 0.58, -0.02));
    const toLocal = (i, wx, wy, wz) => { const s = SEAT[i], c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = wx - s.x, dz = wz - s.z; return [dx * c - dz * n, wy - 0.58, dx * n + dz * c + 0.02]; };
    const toWorld = (i, l) => xf(baseM(i), l);

    /* ---------- hands/arms (rotation driven) ---------- */
    const REST = (sd) => [sd * 0.2, 0.192, 0.3], HELD = (sd) => [sd * 0.12, 0.5, 0.36];
    const SH = (sd) => [sd * 0.31, 0.36, 0];
    const offOf = (lay) => [0, lerp(-0.09, 0.035, lay), lerp(-0.07, -0.05, lay)];
    const gripAt = (pos, lay) => { const o = offOf(lay); return [pos[0] + o[0], pos[1] + o[1], pos[2] + o[2]]; };
    const pose = (sd, Tg) => W.armSolve(SH(sd), sd, Tg);
    const arms = Array.from({ length: N }, () => ({ 1: { a: pose(1, gripAt(REST(1), 1)) }, '-1': { a: pose(-1, gripAt(REST(-1), 1)) } }));
    const armTo = (p, sd, Tg, dur, ease) => tween(arms[p][sd], 'a', pose(sd, Tg), dur, ease);
    const armRest = (p, sd, dur = 0.5) => armTo(p, sd, gripAt(REST(sd), 1), dur);

    /* ---------- objects ---------- */
    const mkCard = (name, sd) => ({ name, sd, tex: name, pos: REST(sd), lay: 1, flip: 0, hov: 0, att: false, rel: false });
    const cards = Array.from({ length: N }, () => ({ ja: mkCard('ja', 1), nein: mkCard('nein', -1) }));
    const PLZ = { pres: 0.3, chan: 0.37 }, bots = Array.from({ length: N }, () => ({ pitch: 0.05, yaw: 0, tyaw: 0, react: 99, nod: false, shake: false, dead: 0, kick: 0 }));
    const slotWorld = (i, name) => { const w = toWorld(i, [0, 0.19, PLZ[name]]); return { x: w[0], z: w[2], rot: SEAT[i].yaw }; };
    const mkPl = (name, i) => { const s = slotWorld(i, name); return { name, sd: name === 'pres' ? -1 : 1, x: s.x, y: PY, z: s.z, rot: s.rot, att: false, gp: -1, sliding: false, k: 0, g: 1, ox: 0, oz: 0 }; };
    const firstG = SY ? Math.floor(mul32(hashS('first' + SY.seed))() * N) : Math.floor(Math.random() * N), first = SY ? toL(firstG) : firstG; // the first President is random every game
    const G = { hold: !SY && q.has('hold'), pres: first, chan: (first + 1) % N, round: 0, pick: null, hover: null, lib: 0, fas: 0, tracker: 0, dl: 0, df: 0, deck: [], discard: [], focus: 0, history: [], over: false, alive: Array(N).fill(true), reg: first, lastPres: -1, lastChan: -1, inv: new Set(), vetoUsed: false, roles: [], showRole: false, roleFlash: 0 };
    const H = (p) => p === 0 && G.human && G.alive[0];
    G.human = !opt.spectate;
    const looks = Array.from({ length: N }, (_, i) => (i === 0 ? lookFrom(SET.look) : Object.assign({}, LOOK, { glasses: true })));
    if (SY) for (let i = 1; i < N; i++) { const g = toG(i); looks[i] = g < SY.K ? (SY.looks && SY.looks[g] ? lookFrom(SY.looks[g]) : lookFrom({ hat: 'fedora', must: false, suit: 0, tie: 0, shirt: 0 })) : Object.assign({}, LOOK, { glasses: true }); } // every bot wears the black bar
    const gun = { p: -1, live: false, s: 0, flash: 0, rec: 0, aim: null };
    const aliveList = () => [...Array(N).keys()].filter((i) => G.alive[i]), nextAlive = (i) => { let j = i; do { j = (j + 1) % N; } while (!G.alive[j]); return j; };
    const assignRoles = () => { if (SY) { const nf = Math.floor((N - 3) / 2), gl = gshuffle([...Array(N - 1 - nf).fill('L'), ...Array(nf).fill('F'), 'H']); G.roles = Array.from({ length: N }, (_, l) => gl[toG(l)]); G.roleFlash = SY.log.length ? 0 : time + 4.5; return; } const nf = N <= 4 ? 0 : Math.floor((N - 3) / 2); G.roles = shuffleA([...Array(N - 1 - nf).fill('L'), ...Array(nf).fill('F'), 'H']); if (opt.role && opt.role !== 'R' && G.human) { const i = G.roles.indexOf(opt.role); if (i > 0) { const t = G.roles[0]; G.roles[0] = G.roles[i]; G.roles[i] = t; } } G.roleFlash = G.human ? time + 4.5 : 0; };
    const pl = { pres: mkPl('pres', G.pres), chan: mkPl('chan', G.chan) };
    /* deterministic randomness shared by every client: one seeded stream for the deck/roles, keyed hashes for per-seat bot decisions */
    const gshuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(gr() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const shuffleA = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const newDeck = () => { G.deck = gshuffle([...Array(6).fill('L'), ...Array(11).fill('F')]); G.discard = []; };
    newDeck();
    let boardSig = '';
    const refreshBoards = () => {
      const sig = [G.dl, G.df, G.tracker].join(); if (sig === boardSig) return; boardSig = sig;
      boardLiberal(boardCv.lib, { lib: G.dl, tracker: G.tracker, cards: { L: polL, F: polF } });
      boardFascist(boardCv.fas, { fas: G.df, n: N, cards: { L: polL, F: polF } });
      r.updateTex(tex.boardL); r.updateTex(tex.boardF);
    };

    /* ---------- policy cards (free in the world, or attached to a hand as part of a fan) ---------- */
    const items = [];
    const mkPol = (type, x, y, z) => { const c = { kind: 'pol', type, tex: type === 'L' ? 'cardL' : 'cardF', id: Math.random(), pos: [x, y, z], yaw: Math.PI, tilt: Math.PI / 2, roll: 0, flip: 1, u: 0, arc: 0, att: null, b: 0, k: 0, n: 1, fan: 0, th: Math.PI / 2, fh: 1, hov: 0, scr: null, cur: null, nd: [0, 0, 0] }; items.push(c); return c; };
    const attach = (c, p, sd, k, n) => { c.th = c.cur ? c.cur.tilt : c.tilt; c.fh = c.cur ? c.cur.flip : c.flip; c.att = { p, sd }; c.k = k; c.n = n; c.fan = 0; c.b = 0; tween(c, 'b', 1, 0.2); };
    const release = (c) => { if (c.cur) { c.pos = c.cur.pos.slice(); c.yaw = c.cur.yaw; c.tilt = c.cur.tilt; c.roll = c.cur.roll; c.flip = c.cur.flip; } c.att = null; c.b = 0; };
    const fly = (c, to, dur, o = {}) => { c.u = 0; c.arc = o.arc || 0; return Promise.all([tween(c, 'pos', to, dur), tween(c, 'u', 1, dur, lin), tween(c, 'yaw', o.yaw === undefined ? c.yaw : c.yaw + wrap(o.yaw - c.yaw), dur), tween(c, 'tilt', o.tilt === undefined ? c.tilt : o.tilt, dur), tween(c, 'flip', o.flip === undefined ? c.flip : o.flip, dur), tween(c, 'roll', 0, dur)]).then(() => { c.arc = 0; }); };
    const dropItem = (c) => { const i = items.indexOf(c); if (i >= 0) items.splice(i, 1); };
    const boardSlot = (type, i) => { const sl = type === 'L' ? LIB_SLOTS[Math.min(i, 4)] : FAS_SLOTS[Math.min(i, 5)]; return [BX + (sl - 700) / 1400 * 1.5, TH + 0.026 + CT / 2 + 0.002, BZ[type]]; };
    const STACK = [0.34, 0.192, 0.3], FANH = [0.12, 0.4, 0.32];

    /* ---------- HUD ---------- */
    const say = (el, html, on = true) => { $(el).innerHTML = html; $(el).classList.toggle('on', on); };
    const setTitle = () => say('title', `<b>${NAME[G.pres]}</b> President &nbsp;·&nbsp; <i>${G.nominated ? NAME[G.chan] : '?'}</i> Chancellor`);


    /* ---------- multiplayer game sync ----------
       Every client runs the same deterministic game. Anything random is seeded; the only things that travel are the decisions of human seats
       (vote, nomination, policy picks, power targets), ordered and logged by the server. A seat whose player left is played by a bot decision
       made by the lowest-numbered present human and logged like any other decision, so a returning player can replay the log to catch up. */
    const acts = new Map(), goneG = new Set(), goneAt = new Map(), waiters = [], outbox = []; let nextN = 0, replaying = false; const AWAY_MS = 30000; const evBuf = new Map();
    const endFF = () => { if (G.ff) { G.ff = false; window.__ff = false; toast('Caught up'); } };
    const leaderG = () => { for (let g = 0; g < (SY ? SY.K : 0); g++) if (!goneG.has(g)) return g; return -1; };
    const sendEv = (ev) => { acts.set(`${ev.k}|${ev.r}|${ev.g}`, ev.v); outbox.push(ev); Net.send({ t: 'g', e: ev }); };
    /* a player who dropped keeps their seat's decision for AWAY_MS (a refresh / reconnect should not lose the vote); a vote is also only filled in by a bot once every other present human has voted */
    const botMayAct = (w) => { if (w.ev.g >= SY.K) return true; if (Date.now() - (goneAt.get(w.ev.g) || 0) < AWAY_MS) return false; if (w.ev.k === 'vote') for (let g = 0; g < SY.K; g++) if (g !== w.ev.g && !goneG.has(g) && !acts.has(`vote|${w.ev.r}|${g}`)) return false; return true; };
    function checkFallback() { if (!SY || leaderG() !== SY.me) return; for (const w of waiters) if (!w.sent && (goneG.has(w.ev.g) || w.ev.g >= SY.K) && !acts.has(w.key) && botMayAct(w)) { w.sent = true; sendEv(Object.assign({}, w.ev, { v: w.bot(), bot: 1 })); resolveWaiters(); } }
    function resolveWaiters() { for (let i = waiters.length - 1; i >= 0; i--) if (acts.has(waiters[i].key)) { const w = waiters.splice(i, 1)[0]; w.res(acts.get(w.key)); } }
    function applyEv(ev) {
      if (ev.k === 'gone') { goneG.add(ev.g); goneAt.set(ev.g, replaying ? Date.now() - AWAY_MS : Date.now()); } else if (ev.k === 'back') { goneG.delete(ev.g); goneAt.delete(ev.g); } else { const key = `${ev.k}|${ev.r}|${ev.g}`; if (!acts.has(key)) acts.set(key, ev.v); }
    }
    function onEv(ev) {
      if (ev.n < nextN) return; evBuf.set(ev.n, ev);
      while (evBuf.has(nextN)) { const e = evBuf.get(nextN); evBuf.delete(nextN); nextN++; applyEv(e); if (e.k === 'gone' || e.k === 'back') { const g = e.g; if (e.k === 'gone' && g !== SY.me) { const i = toL(g); if (i > 0) { NAME[i] = SY.gnames[g] + ' (away)'; } } else if (e.k === 'back' && g !== SY.me) NAME[toL(g)] = SY.gnames[g]; } }
      resolveWaiters(); checkFallback();
    }
    const waitAct = (key, ev, bot) => new Promise((res) => { if (acts.has(key)) return res(acts.get(key)); endFF(); waiters.push({ key, ev, bot, res, sent: false }); checkFallback(); });
    /* one decision of seat p (local index). ask() = my own UI, bot() = deterministic bot choice */
    async function decide(kind, p, ask, bot) {
      if (!SY) { if (H(p)) return ask(); await choose(p, [], ''); return bot(); }
      const gp = toG(p), r = G.round, key = `${kind}|${r}|${gp}`;
      if (gp >= SY.K) { await choose(p, [], ''); if (!Net.botrelay) return bot(); return waitAct(key, { k: kind, r, g: gp }, bot); } // bot seat: the lowest-numbered present human decides for it (it may have heard chat) and the decision is logged like any other
      if (p === 0) { if (acts.has(key)) return acts.get(key); endFF(); const v = await ask(); sendEv({ k: kind, r, g: gp, v }); return v; }
      const b = bots[p]; b.pitch = 0.3; const v = await waitAct(key, { k: kind, r, g: gp }, bot); b.pitch = 0.05; return v;
    }
    const heads = {}, goneNow = (i) => goneG.has(toG(i)), speakingNow = (i) => { const g = toG(i); if (g >= SY.K || g === SY.me) return false; if (!G.alive[i] && G.alive[0]) return false; return VoiceNet.level(SY.gids[g]) > 0.02; };
    if (SY) {
      Net.on('h', (m) => { const g = SY.gids.indexOf(m.id); if (g >= 0) heads[g] = { y: m.y, p: m.p, t: time }; });
      setInterval(() => { if (inGame && G.alive[0] && !G.ff) Net.send({ t: 'h', y: +cam.yaw.toFixed(2), p: +cam.pitch.toFixed(2) }); }, 150);
    }
    if (SY) {
      replaying = true; SY.log.forEach((ev) => onEv(ev)); replaying = false; setInterval(checkFallback, 1000); G.ff = SY.log.length > 0; window.__ff = G.ff;
      Net.on('g', (m) => onEv(m.ev));
      Net.on('reconnected', () => { Net.send({ t: 'gsync', from: nextN }); outbox.forEach((ev) => Net.send({ t: 'g', e: ev })); });
      (async () => { while (true) { if (G.ff) { stepTweens(10); } await new Promise((f) => setTimeout(f, G.ff ? 0 : 400)); } })();
    }

    /* yes/no question for the human (veto agreement): buttons, Y/N keys, gamepad A/B */
    const askYN = (text, yes, no) => new Promise((res) => { const el = $('ask'); el.querySelector('.q').textContent = text; const y = el.querySelector('[data-y]'), n = el.querySelector('[data-n]'); const pd = IN.last === 'pad'; y.textContent = yes + (pd ? ' (A)' : ' (Y)'); n.textContent = no + (pd ? ' (B)' : ' (N)'); const done = (v) => { G.ask = null; el.hidden = true; res(v); }; y.onclick = () => done(true); n.onclick = () => done(false); G.ask = done; el.hidden = false; Sound.play('reveal'); });
    const VETO = { kind: 'veto' };

    /* ---------- choosing (human = click, bot = think) ---------- */
    // what the confirm button says for a given prompt (touch: tapping only selects, the button confirms)
    const btnFor = (text, label) => { const t = String(text || '').toLowerCase(); return label === 'DISCARD' ? 'Discard' : label === 'PLAY' ? 'Enact' : /nominate/.test(t) ? 'Nominate' : /investigate/.test(t) ? 'Investigate' : /special election/.test(t) ? 'Elect' : /shoot/.test(t) ? 'Shoot' : /ja or nein/.test(t) ? 'Vote' : 'OK'; };
    function choose(p, list, text, keys, start, label) {
      if (H(p)) return new Promise((res) => { G.pick = { items: list, keys, res, label, sel: start || 0, tsel: null, text, btn: btnFor(text, label) }; document.body.classList.add('pick'); G.pick.mode = null; });
      const b = bots[p];
      return (async () => { b.pitch = 0.3; await wait(0.8 + Math.random() * 1.2); b.tyaw = (Math.random() - 0.5) * 0.4; await wait(0.5 + Math.random() * 0.7); b.pitch = 0.05; return list; })();
    }
    const humanPick = (item) => { const pk = G.pick; if (!pk) return; if (item && (item.name === 'ja' || item.name === 'nein')) { item.voted = true; G.voteSaid = true; } G.pick = null; G.hover = null; document.body.classList.remove('pick'); say('prompt', G.voteSaid ? 'Voting&hellip;' : '', !!G.voteSaid); Sound.play('click'); pk.res(item); };

    /* confirmation: the chosen card is held out (to play) or set to the side (to discard); the human has to confirm it */
    const CEN = [0.05, 0.42, 0.3], SIDE = [-0.22, 0.36, 0.32];
    // the offhand reaches over the fan, takes (or gives back) one card and holds it out to the side; the rest re-fan symmetrically so rotation never reveals the choice
    async function setSide(p, list, ns, os) {
      const cover = () => { const h = outs[p].hand[1]; return [h[0] - 0.02, h[1] + 0.12, h[2] + 0.06]; };
      const perm = shuffle(list.map((_, i) => i));
      if (os) { // the offhand carries the old card straight back over the main hand and hands it over
        await Promise.all([armTo(p, 1, CEN, 0.45), armTo(p, -1, cover(), 0.55)]);
        attach(os, p, 1, perm[list.indexOf(os)], list.length);
        await Promise.all([tween(os, 'th', 0.35, 0.25), tween(os, 'fh', 0, 0.25), tween(os, 'nd', [0, 0, 0], 0.25), ...list.filter((c) => c !== os).map((c) => tween(c, 'nd', [0, 0, 0], 0.25))]);
      } else await Promise.all([armTo(p, 1, CEN, 0.4), armTo(p, -1, [CEN[0], CEN[1] + 0.12, CEN[2] + 0.07], 0.45)]);
      // fold every card onto one pile so nothing shows which one is chosen
      list.forEach((c, i) => { if (c !== os) { tween(c, 'k', perm[i], 0.3); tween(c, 'n', list.length, 0.3); } });
      await Promise.all(list.map((c) => tween(c, 'fan', 0, 0.3)));
      await armTo(p, -1, cover(), 0.2);
      const rem = list.filter((c) => c !== ns);
      attach(ns, p, -1, 0, 1); tween(ns, 'nd', [0, 0, 0], 0.2); ns.fan = 0;
      rem.forEach((c, i) => { tween(c, 'k', i, 0.45); tween(c, 'n', rem.length, 0.45); tween(c, 'fan', 1, 0.45); tween(c, 'nd', [0, 0.02, 0.05], 0.45); });
      await Promise.all([armTo(p, -1, SIDE, 0.65), armTo(p, 1, FANH, 0.6)]); Sound.play('card');
    }
    // no confirmation: picking a card folds the hand, the offhand takes the discard out of the pile (so the choice stays ambiguous), then it is thrown
    async function pickPol(p, list, text, discardSel, canVeto, kindOver) {
      const sideOf = (c) => (discardSel ? c : list.find((x) => x !== c)), keys = Object.fromEntries(list.map((c, i) => [String(i + 1), c]));
      if (canVeto) keys.x = VETO;
      let sel;
      const ask = async () => { if (canVeto) { G.vetoOn = true; $('vetoBtn').hidden = false; $('vetoBtn').onclick = () => humanPick(VETO); } const it = await choose(0, list, text, keys, 0, discardSel ? 'DISCARD' : 'PLAY'); G.vetoOn = false; $('vetoBtn').hidden = true; return it; };
      if (SY) { const kd = kindOver || (discardSel ? 'pold' : 'pole'); const idx = await decide(kd, p, async () => { const it = await ask(); return it === VETO ? -1 : list.indexOf(it); }, () => botPol(p, list, discardSel, canVeto, kd)); if (idx < 0) return VETO; sel = list[idx]; }
      else if (H(p)) { sel = await ask(); if (sel === VETO) return VETO; }
      else { await choose(p, list, ''); const bi = botPol(p, list, discardSel, canVeto, 'pole'); if (bi < 0) return VETO; sel = list[bi]; }
      await setSide(p, list, sideOf(sel), null);
      return sel;
    }

    // bot policy choice: returns an index into list, or -1 = propose a veto. Bots know their party and play it.
    const botPol = (p, list, discardSel, canVeto, kd) => {
      const S = bsnap(), types = list.map((c) => c.type), rf = brf(kd, p);
      return discardSel ? Brain.discard(S, toG(p), types, toG(G.chan), rf) : Brain.enact(S, toG(p), types, toG(G.pres), canVeto, rf);
    };
    /* ---------- vote ---------- */
    async function pickUp(p) {
      await Promise.all([cards[p].ja, cards[p].nein].map(async (c, i) => { await wait(i * 0.14); await armTo(p, c.sd, gripAt(REST(c.sd), 1), 0.4); c.att = true; await Promise.all([armTo(p, c.sd, gripAt(HELD(c.sd), 0), 0.65), tween(c, 'lay', 0, 0.65)]); }));
    }
    const VSLOT = (sd) => [sd * 0.2, 0.192, 0.38];
    // both cards go face down at the same time, same motion: nothing shows which one is the vote
    async function putDownBoth(p) {
      await Promise.all([cards[p].ja, cards[p].nein].map(async (c) => { await Promise.all([armTo(p, c.sd, gripAt(VSLOT(c.sd), 1), 0.85), tween(c, 'lay', 1, 0.85), tween(c, 'flip', 1, 0.85)]); c.rel = true; await wait(0.08); await armRest(p, c.sd, 0.5); }));
      Sound.play('place');
    }
    // reveal: every player lifts their chosen card and holds it up, front facing the rest of the table
    async function revealCard(p, c) { await armTo(p, c.sd, gripAt(c.pos, 1), 0.35); c.att = true; Sound.play('reveal'); await Promise.all([armTo(p, c.sd, gripAt(HELD(c.sd), 0), 0.75), tween(c, 'lay', 0, 0.75)]); }
    async function collectBoth(p) { await Promise.all([cards[p].ja, cards[p].nein].map(async (c) => { if (!c.att) { await armTo(p, c.sd, gripAt(c.pos, 1), 0.3); c.att = true; } await Promise.all([armRest(p, c.sd, 0.6), tween(c, 'flip', 0, 0.6), tween(c, 'lay', 1, 0.6)]); c.rel = true; })); Sound.play('card'); }
    const voteOf = async (p) => {
      if (SY) return decide('vote', p, async () => (await choose(0, [cards[0].ja, cards[0].nein], 'Click a card &nbsp;·&nbsp; JA or NEIN', { j: cards[0].ja, y: cards[0].ja, n: cards[0].nein })).name, () => (Brain.vote(bsnap(), toG(p), toG(G.pres), toG(G.chan), brf('vote', p)) ? 'ja' : 'nein'));
      let name;
      if (H(p)) { const it = await choose(0, [cards[0].ja, cards[0].nein], 'Click a card &nbsp;·&nbsp; JA or NEIN', { j: cards[0].ja, y: cards[0].ja, n: cards[0].nein }); name = it.name; }
      else { await choose(p, [], ''); name = (mHeld ? Math.random() < 0.2 : Brain.vote(bsnap(), toG(p), toG(G.pres), toG(G.chan), brf('vote', p))) ? 'ja' : 'nein'; }
      return name;
    };

    /* ---------- placards: tossed upright across the table ---------- */
    async function toss(P, from, to, side, lift) {
      if (from === to) return;
      const sd = P.sd, arm = arms[from][sd], slot = [0, 0.192, PLZ[P.name]];
      const live = G.alive[from];
      if (live) {
      await tween(arm, 'a', pose(sd, [slot[0], 0.192 + PHT, slot[2]]), 0.4); P.gp = from; P.att = true;
      { const hw = xf(mats[from], outs[from].hand[sd]), sw = slotWorld(from, P.name); P.ox = sw.x - hw[0]; P.oz = sw.z - hw[2]; P.g = 0; tween(P, 'g', 1, 0.45); }
      const tw_ = slotWorld(to, P.name), tl = toLocal(from, tw_.x, TH, tw_.z), d = Math.hypot(tl[0] - SH(sd)[0], tl[2]) || 1, ux = (tl[0] - SH(sd)[0]) / d, uz = tl[2] / d;
      await tween(arm, 'a', pose(sd, [SH(sd)[0] + ux * 0.42, 0.25, uz * 0.42]), 0.4, (t) => t * t);
      }
      P.att = false; const st = slotWorld(to, P.name); P.fx = P.x; P.fz = P.z; P.tx = st.x; P.tz = st.z; P.r0 = P.rot; P.r1 = P.rot + wrap(st.rot - P.rot); P.side = side; P.lift = lift; P.k = 0; P.sliding = true;
      if (live) armRest(from, sd, 0.7);
      const dist = Math.hypot(P.tx - P.fx, P.tz - P.fz);
      await tween(P, 'k', 1, 0.7 + dist * 0.35, easeO); P.sliding = false; P.gp = -1; P.k = 0; P.rot = st.rot; P.x = st.x; P.z = st.z; P.y = PY;
    }
    async function swapRoles(nP) { const old = G.pres; Sound.play('card'); await toss(pl.pres, old, nP, 0.1, 0.05); Sound.play('place'); G.pres = nP; }
    const seatItems = Array.from({ length: N }, (_, i) => ({ kind: 'seat', i, scr: null }));
    // term limits: the last elected Chancellor can't be nominated; the last elected President can't either unless only five players are alive
    /* ---------- bot brain glue: a snapshot in GLOBAL seat numbers so every client computes the same bot decisions ---------- */
    G.bh = []; G.lastVotes = null;
    const isBotG = (g) => (SY ? g >= SY.K : toL(g) !== 0);
    const bsnap = () => { const gl = (l) => (l < 0 ? -1 : toG(l)), ord = Array.from({ length: N }, (_, g) => toL(g)); return { N, alive: ord.map((l) => G.alive[l]), roles: ord.map((l) => G.roles[l]), lib: G.lib, fas: G.fas, tracker: G.tracker, pres: gl(G.pres), chan: gl(G.chan), lastPres: gl(G.lastPres), lastChan: gl(G.lastChan), hist: G.bh }; };
    const brf = (kd, p) => { let n = 0; return () => (SY ? rk(kd, G.round, toG(p), n++) : Math.random()); };
    const eligible = (i) => G.alive[i] && i !== G.pres && i !== G.lastChan && !(i === G.lastPres && aliveList().length > 5);
    async function nominate() {
      const P = G.pres, cand = aliveList().filter((i) => i !== P && eligible(i)); if (cand.length === 1) return cand[0];
      G.focus = P; let pick;
      if (SY) { const sc = cand.slice().sort((a, b) => toG(a) - toG(b)); pick = toL(await decide('nom', P, async () => toG((await choose(0, cand.map((i) => seatItems[i]), 'You are President &nbsp;·&nbsp; click a player to nominate as Chancellor')).i), () => Brain.nominate(bsnap(), toG(P), sc.map(toG), brf('nom', P)))); return pick; }
      if (H(P)) { const it = await choose(0, cand.map((i) => seatItems[i]), 'You are President &nbsp;·&nbsp; click a player to nominate as Chancellor'); pick = it.i; }
      else { await choose(P, [], ''); pick = toL(Brain.nominate(bsnap(), toG(P), cand.map(toG), brf('nom', P))); }
      return pick;
    }

    /* ---------- policy session ---------- */
    const stackW = (p, k) => { const w = toWorld(p, [STACK[0], STACK[1], STACK[2]]); return [w[0], TH + 0.005 + CT / 2 + CT * k, w[2]]; };
    async function takeStack(p, cs) {
      await armTo(p, 1, gripAt([STACK[0], 0.2, STACK[2]], 1), 0.5);
      cs.forEach((c, k) => attach(c, p, 1, k, cs.length));
      await Promise.all([armTo(p, 1, FANH, 0.7), ...cs.map((c) => Promise.all([tween(c, 'th', 0.35, 0.7), tween(c, 'fh', 0, 0.7), tween(c, 'fan', 1, 0.7)]))]);
    }
    async function tossFrom(p, c, fanList, dest, opts) {
      // free hand (sd -1) pulls the card out of the fan and throws it
      const cur = c.cur || { pos: c.pos, tilt: c.tilt, flip: c.flip }, cw = cur.pos, cl = toLocal(p, cw[0], cw[1], cw[2]);
      await armTo(p, -1, [cl[0] - 0.02, cl[1] - 0.04, cl[2] - 0.05], 0.45);
      const rest = fanList.filter((x) => x !== c); fanList.length = 0; rest.forEach((x) => fanList.push(x));
      rest.forEach((x, i) => { tween(x, 'k', i, 0.3); tween(x, 'n', rest.length, 0.3); });
      tween(c, 'nd', [0, 0, 0], 0.5); release(c); attach(c, p, -1, 0, 1); c.nd = c.nd || [0, 0, 0]; // handed straight from the main hand to the free hand
      const dl = toLocal(p, dest[0], dest[1], dest[2]), d = Math.hypot(dl[0] - SH(-1)[0], dl[2]) || 1, ux = (dl[0] - SH(-1)[0]) / d, uz = dl[2] / d;
      if (opts.down) { tween(c, 'fh', 1, 0.45); tween(c, 'th', Math.PI / 2, 0.45); } else c.reveal = true;
      await armTo(p, -1, [SH(-1)[0] + ux * 0.4, 0.36, uz * 0.4], 0.5);
      release(c); Sound.play('card'); armRest(p, -1, 0.6);
      await fly(c, dest, 0.7, Object.assign({ arc: 0.28 }, opts));
    }
    const pileTop = (arr, base) => [base[0], PB + 0.0012 + CT * (arr.length + 0.5), base[1]];
    async function enactType(type) { if (type === 'L') G.dl++; else G.df++; Sound.play(type === 'L' ? 'liberal' : 'fascist'); await wait(0.4); }
    const roleName = { L: 'Liberal', F: 'Fascist', H: 'Hitler' };
    async function win(side, msg) {
      const ro = $('roster'); ro.innerHTML = '<div class="rtab"></div>' + G.roles.map((x, i) => { const px = 50 + SEAT[i].x / (HX + 0.26) * 41, py = 50 + SEAT[i].z / (HZ + 0.26) * 41; return `<div class="rp ${x}${i === 0 && G.human ? ' me' : ''}" style="left:${px}%;top:${py}%"><b>${NAME[i]}${!G.alive[i] ? ' ✕' : ''}</b><i>${roleName[x]}</i></div>`; }).join('');
      ro.classList.add('on'); document.body.classList.add('over');
      say('result', `${side === 'L' ? 'Liberals win' : side === 'F' ? 'Fascists win' : 'Game over'}<small>${msg}</small>`); $('result').className = 'on ' + (side === 'L' ? 'good' : 'bad'); Sound.play(side === 'L' ? 'win' : 'lose');
      await wait(1.2); G.over = true; $('end').classList.add('on'); $('endbtn').focus();
      if (G.toLobby) { let left = 12; const eb = $('endbtn'), tk = () => { eb.textContent = `Back to lobby (${left})`; if (left-- <= 0) { clearInterval(G.endTimer); G.toLobby(); } }; tk(); G.endTimer = setInterval(tk, 1000); }
      await new Promise(() => {});
    }
    const checkWin = async () => {
      if (G.lib >= 5) { await win('L', 'five Liberal policies'); return true; }
      if (G.fas >= 6) { await win('F', 'six Fascist policies'); return true; }
      return false;
    };
    async function legislate() {
      const P = G.pres, Q = G.chan; tween(cam, 'base', -0.5, 0.6); G.focus = P;
      if (G.deck.length < 3) { G.deck = gshuffle(G.deck.concat(G.discard)); G.discard = []; Sound.play('shuffle'); }
      const hand = [0, 1, 2].map(() => mkPol(G.deck.shift(), DECK[0], PB + CT * (G.deck.length + 1.5), DECK[1]));
      say('prompt', `${NAME[P]} draws three policies`, true);
      await Promise.all(hand.map(async (c, k) => { await wait(k * 0.16); Sound.play('card'); await fly(c, stackW(P, k), 0.65, { yaw: SEAT[P].yaw, tilt: Math.PI / 2, flip: 1, arc: 0.18 }); }));
      await takeStack(P, hand); say('prompt', '', false);
      // president discards one
      const drawn = hand.map((c) => c.type);
      let dis;
      dis = await pickPol(P, hand, 'President: click a policy to DISCARD &nbsp;·&nbsp; the other two go to the Chancellor', true);
      const rest2 = hand.filter((c) => c !== dis);
      await tossFrom(P, dis, hand, pileTop(G.discard, DISC), { yaw: Math.PI, tilt: Math.PI / 2, flip: 1, down: true }); G.discard.push(dis.type); dropItem(dis);
      // pass the other two across the table
      G.focus = Q;
      await Promise.all([armTo(P, 1, gripAt([STACK[0], 0.2, STACK[2]], 1), 0.55), ...rest2.map((c) => Promise.all([tween(c, 'nd', [0, 0, 0], 0.4), tween(c, 'th', Math.PI / 2, 0.55), tween(c, 'fh', 1, 0.55), tween(c, 'fan', 0, 0.55)]))]);
      const ql = toLocal(P, SEAT[Q].x, TH, SEAT[Q].z), qd = Math.hypot(ql[0] - SH(1)[0], ql[2]) || 1, qx = (ql[0] - SH(1)[0]) / qd, qz = ql[2] / qd;
      await armTo(P, 1, [SH(1)[0] + qx * 0.4, 0.22, qz * 0.4], 0.4, (t) => t * t);
      rest2.forEach((c) => release(c)); armRest(P, 1, 0.7);
      const dist = Math.hypot(SEAT[Q].x - SEAT[P].x, SEAT[Q].z - SEAT[P].z);
      await Promise.all(rest2.map((c, k) => fly(c, stackW(Q, k), 0.7 + dist * 0.3, { yaw: SEAT[Q].yaw, tilt: Math.PI / 2, flip: 1, arc: 0.03 })));
      Sound.play('place');
      // chancellor picks up, enacts one
      await takeStack(Q, rest2);
      let enact = await pickPol(Q, rest2, 'Chancellor: click a policy to ENACT' + (G.fas >= 5 && !G.vetoUsed ? ' &nbsp;·&nbsp; or propose a VETO (X)' : ''), false, G.fas >= 5, 'pole');
      if (enact === VETO) { // veto power (unlocked by the fifth Fascist policy): the President must agree
        G.vetoUsed = true; G.focus = Q; say('prompt', `${NAME[Q]} proposes a VETO`, true); Sound.play('reveal'); await wait(1.2);
        const agree = (await decide('vres', P, async () => ((await askYN(`${NAME[Q]} proposes a veto. Agree and discard both policies?`, 'Agree', 'Refuse')) ? 1 : 0), () => (Brain.vetoAgree(bsnap(), toG(P), rest2.map((c) => c.type), brf('vres', P)) ? 1 : 0), true)) === 1;
        if (agree) {
          say('prompt', 'Veto agreed - both policies are discarded', true); const fan3 = rest2.slice();
          for (const c of rest2.slice()) { await tossFrom(Q, c, fan3, pileTop(G.discard, DISC), { yaw: Math.PI, tilt: Math.PI / 2, flip: 1, down: true }); G.discard.push(c.type); dropItem(c); }
          G.bh.push({ k: 'enact', pres: toG(P), chan: toG(Q), type: null, veto: true }); say('prompt', '', false); G.tracker++; setTitle();
          say('result', `Veto<small>both policies discarded &nbsp;·&nbsp; election tracker ${Math.min(G.tracker, 3)}/3</small>`); $('result').className = 'on bad'; await wait(1.6); $('result').className = '';
          return; // an elected government has already reset the tracker to 0, so a veto only ever takes it to 1
        }
        say('prompt', `${NAME[P]} refuses the veto - ${NAME[Q]} must enact a policy`, true); await wait(1.4); say('prompt', '', false);
        enact = await pickPol(Q, rest2, 'Chancellor: click a policy to ENACT', false, false, 'polf');
      }
      const other = rest2.find((c) => c !== enact);
      const fan2 = rest2.slice();
      await tossFrom(Q, other, fan2, pileTop(G.discard, DISC), { yaw: Math.PI, tilt: Math.PI / 2, flip: 1, down: true }); G.discard.push(other.type); dropItem(other);
      const idx = enact.type === 'L' ? G.lib : G.fas; G.focus = P;
      await tossFrom(Q, enact, fan2, boardSlot(enact.type, idx), { yaw: Math.PI, tilt: Math.PI / 2, flip: 0, arc: 0.35 });
      G.bh.push({ k: 'enact', pres: toG(P), chan: toG(Q), type: enact.type, hd: drawn.slice().sort().join(''), hc: rest2.map((c) => c.type), votes: G.lastVotes }); dropItem(enact); if (enact.type === 'L') G.lib++; else G.fas++; await enactType(enact.type); if (await checkWin()) return;
      say('result', `${enact.type === 'L' ? 'Liberal' : 'Fascist'} policy enacted`); $('result').className = 'on ' + (enact.type === 'L' ? 'good' : 'bad'); await wait(1.2); $('result').className = '';
      await claimsPhase(P, Q, drawn, rest2.map((c) => c.type), enact.type);
      if (enact.type === 'F' && POW[G.fas - 1]) await power(POW[G.fas - 1]);
    }
    /* ---------- table talk: bots say what they saw (Fascists may lie, and the stories can clash) ---------- */
    const fmtC = (str) => str.split('').map((c) => `<b style="color:${c === 'L' ? '#6bf' : '#f66'}">${c}</b>`).join('');
    const talk = async (html, sec) => { say('prompt', html, true); G.history.push(html.replace(/<[^>]+>/g, '')); $('history').innerHTML = G.history.slice(-8).join('<br>'); await wait(sec); };
    async function claimsPhase(P, Q, drawn, passed, type) {
      const gP = toG(P), gQ = toG(Q), S = bsnap(), ev = { k: 'claim', pres: gP, chan: gQ, pr: null, cr: null, pd: null, enacted: type }; G.bh.push(ev);
      if (isBotG(gP)) { const c = Brain.claimPres(S, gP, drawn, passed, gQ, brf('cp', P)); ev.pr = c.passed; ev.pd = c.drawn; await talk(`${NAME[P]}: &ldquo;I drew ${fmtC(c.drawn)} and passed ${fmtC(c.passed)}.&rdquo;`, 2.4); }
      if (isBotG(gQ)) { const c = Brain.claimChan(S, gQ, passed, type, gP, brf('cc', Q)); ev.cr = c.recv; await talk(`${NAME[Q]}: &ldquo;I was handed ${fmtC(c.recv)} and enacted a ${type === 'L' ? 'Liberal' : 'Fascist'} policy.&rdquo;`, 2.4); }
      if (ev.pr && ev.cr && ev.pr !== ev.cr) { Sound.play('failed'); await talk(`&#9888; ${NAME[P]} and ${NAME[Q]} tell different stories - one of them is lying`, 2.2); }
      say('prompt', '', false);
    }
    /* ---------- presidential powers ---------- */
    const POW = N <= 6 ? [0, 0, 'peek', 'kill', 'kill'] : N <= 8 ? [0, 'invest', 'special', 'kill', 'kill'] : ['invest', 'invest', 'special', 'kill', 'kill'];
    const knowsAllies = () => G.human && (G.roles[0] === 'F' || (G.roles[0] === 'H' && N <= 6));
    const allyLabel = (i) => { if (i === 0 || !knowsAllies()) return ''; const x = G.roles[i]; return x === 'H' ? ' (Hitler)' : x === 'F' ? ' (Fascist)' : ''; };
    const roleHtml = () => { const ro = G.roles[0], fs = G.roles.map((x, i) => [x, i]).filter(([x, i]) => i !== 0 && (x === 'F' || x === 'H')); return `You are <b>${roleName[ro]}</b>` + (knowsAllies() && fs.length ? `<br>${ro === 'F' ? 'Allies' : 'Fascists'}: ${fs.map(([x, i]) => NAME[i] + (x === 'H' ? ' (Hitler)' : '')).join(', ')}` : ''); };
    const showCard = (src, txt, ms) => { $('roleimg').src = src; $('roletxt').innerHTML = txt; G.cardUntil = time + ms / 1000; G.roleShown = null; };
    async function pickTarget(P, text, only, kind) {
      const cand = aliveList().filter((i) => i !== P && (!only || only(i))); if (cand.length === 1 && !H(P)) return cand[0];
      G.focus = P;
      if (SY) { const sc = cand.slice().sort((a, b) => toG(a) - toG(b)); return toL(await decide('tgt', P, async () => toG((await choose(0, cand.map((i) => seatItems[i]), text)).i), () => Brain.target(bsnap(), toG(P), kind, sc.map(toG), brf('tgt', P)))); }
      if (H(P)) { const it = await choose(0, cand.map((i) => seatItems[i]), text); return it.i; }
      await choose(P, [], ''); return toL(Brain.target(bsnap(), toG(P), kind, cand.map(toG), brf('tgt', P)));
    }
    async function peekPower(P) {
      if (G.deck.length < 3) { G.deck = gshuffle(G.deck.concat(G.discard)); G.discard = []; Sound.play('shuffle'); }
      say('prompt', P === 0 && G.human ? 'Policy peek &nbsp;·&nbsp; you look at the top three policies' : `${NAME[P]} peeks at the top three policies`);
      const top = G.deck.slice(0, 3), cs = top.map((t, k) => mkPol(t, DECK[0], PB + 0.0012 + CT * (G.deck.length + 1.5 + (2 - k)), DECK[1]));
      await Promise.all(cs.map(async (c, k) => { await wait(k * 0.16); Sound.play('card'); await fly(c, stackW(P, k), 0.65, { yaw: SEAT[P].yaw, tilt: Math.PI / 2, flip: 1, arc: 0.18 }); }));
      cs.forEach((c, k) => { c.peekIdx = k; });
      await takeStack(P, cs);
      if (H(P) && (document.body.classList.contains('portrait') || document.body.classList.contains('touchui'))) { const lab = ['TOP', 'MIDDLE', 'BOTTOM'], sub = ['drawn first', 'drawn second', 'drawn last']; $('peek').innerHTML = '<div class="pk-h">Top 3 of the draw pile, as laid out in your hand (left to right)</div><div class="pk-row">' + top.map((t, k) => ({ t, k })).reverse().map(({ t, k }) => `<div class="pk-c ${t}${k === 0 ? ' first' : ''}"><i>${k + 1}</i><b>${t === 'L' ? 'LIBERAL' : 'FASCIST'}</b><span>${lab[k]}</span><small>${sub[k]}</small></div>`).join('<em>&rarr;</em>') + '</div><div class="pk-f">They go back in this same order</div>'; $('peek').hidden = false; }
      if (SY) await decide('pk', P, async () => { await choose(0, cs, 'Click (or Enter) to put them back'); return 1; }, () => 1); else if (H(P)) await choose(0, cs, 'Click (or Enter) to put them back'); else { await choose(P, [], ''); await wait(1); }
      say('prompt', '', false); $('peek').hidden = true;
      await Promise.all([armTo(P, 1, gripAt([STACK[0], 0.2, STACK[2]], 1), 0.55), ...cs.map((c) => Promise.all([tween(c, 'th', Math.PI / 2, 0.55), tween(c, 'fh', 1, 0.55), tween(c, 'fan', 0, 0.55)]))]);
      cs.forEach((c) => { release(c); c.peekIdx = null; }); armRest(P, 1, 0.6);
      await Promise.all(cs.map(async (c, k) => { await wait(k * 0.1); await fly(c, [DECK[0], PB + 0.0012 + CT * (G.deck.length + 1.5 + (2 - k)), DECK[1]], 0.7, { yaw: Math.PI, tilt: Math.PI / 2, flip: 1, arc: 0.2 }); }));
      Sound.play('place'); cs.forEach(dropItem);
      if (isBotG(toG(P))) { // a bot President says what the top three were (a Fascist may lie)
        const gP = toG(P), nx = nextAlive(G.reg), claim = Brain.claimPeek(bsnap(), gP, top, toG(nx), brf('pkc', P));
        G.bh.push({ k: 'peek', pres: gP, claim, real: top.slice().sort().join(''), next: toG(nx) });
        await talk(`${NAME[P]}: &ldquo;I peeked at the top three: ${fmtC(claim)}.&rdquo;`, 2.4); say('prompt', '', false);
      }
    }
    async function investPower(P) {
      const t = await pickTarget(P, 'Investigate loyalty &nbsp;·&nbsp; click a player', (i) => !G.inv.has(i), 'inv'); G.inv.add(t); { const gP = toG(P), gt = toG(t); G.bh.push({ k: 'inv', pres: gP, target: gt, real: G.roles[t] === 'L' ? 'L' : 'F', claim: isBotG(gP) ? Brain.claimInv(bsnap(), gP, gt, brf('claim', P)) : null }); G.lastInv = G.bh[G.bh.length - 1]; } G.focus = t; say('prompt', `${NAME[P]} investigates ${NAME[t]}`);
      await wait(0.8); const party = G.roles[t] === 'L' ? 'L' : 'F';
      if (H(P)) { Sound.play('reveal'); showCard(imgOf('p' + party), `${NAME[t]} is ${party === 'L' ? 'LIBERAL' : 'FASCIST'}`, 3800); await wait(4); } else await wait(1.4);
      say('prompt', '', false);
      const iv = G.lastInv; // the President announces the result (bots only; a Fascist may lie)
      if (iv && iv.claim) {
        await talk(`${NAME[P]}: &ldquo;${NAME[t]} is ${iv.claim === 'L' ? 'a <b style="color:#6bf">Liberal</b>' : 'a <b style="color:#f66">Fascist</b>'}.&rdquo;`, 2.3);
        if (iv.claim === 'F' && isBotG(iv.target)) await talk(`${NAME[t]}: &ldquo;That is not true - I am a Liberal!&rdquo;`, 2.3);
        say('prompt', '', false);
      }
    }
    async function specialPower(P) {
      const t = await pickTarget(P, 'Special election &nbsp;·&nbsp; click the next President', null, 'special'); G.special = t; G.focus = t; say('prompt', `${NAME[t]} will be the next President`); await wait(1.4); say('prompt', '', false);
    }
    const gunTarget = () => gun.aim || (gun.p === 0 && G.hoverSeat > 0 ? [SEAT[G.hoverSeat].x, 1.02, SEAT[G.hoverSeat].z] : gun.p === 0 && G.camAim) || toWorld(gun.p, [0.1, 0.5, 1]);
    const kill = async (t) => {
      G.alive[t] = false; G.bh.push({ k: 'kill', target: toG(t) }); Sound.play('shot'); const b = bots[t]; gun.live = false;
      for (const sd of [1, -1]) tween(arms[t][sd], 'a', pose(sd, [sd * 0.5, 0.6, -0.08]), 0.1, easeO);
      tween(b, 'kick', 1.15, 0.09, easeO); if (t === 0 && G.human) { tween(cam, 'kp', 0.6, 0.09, easeO); tween(cam, 'jaw', 0.25, 0.09, easeO); }
      await wait(0.2); tween(b, 'kick', 0.7, 0.45, easeO); await wait(0.5);
      tween(b, 'kick', 0, 0.8); tween(b, 'dead', 1, 1.0, easeO); armRest(t, 1, 1); armRest(t, -1, 1);
      if (t === 0 && G.human) { tween(cam, 'kp', 0, 0.8); tween(cam, 'jaw', 0, 0.8); tween(cam, 'base', -1.0, 1.2); G.top = true; $('viewbtn').classList.add('on'); tween(cam, 'ov', 1, 1.4); toast('You are dead: you watch from above. You can only talk to the other dead.'); }
      await wait(0.6);
    };
    async function killPower(P) {
      say('prompt', P === 0 && G.human ? 'Execution &nbsp;·&nbsp; you take the gun' : `${NAME[P]} takes the gun`);
      await armTo(P, 1, gripAt([0.18, 0.2, 0.42], 1), 0.5); gun.p = P; gun.s = 0; gun.aim = null; tween(gun, 's', 1, 0.3); Sound.play('place');
      await armTo(P, 1, [0.12, 0.42, 0.34], 0.55); gun.live = true;
      const t = await pickTarget(P, 'Execution &nbsp;·&nbsp; click the player to shoot', null, 'kill'); G.focus = t; say('prompt', `${NAME[P]} aims at ${NAME[t]}`);
      const dl = toLocal(P, SEAT[t].x, TH, SEAT[t].z), d = Math.hypot(dl[0] - SH(1)[0], dl[2]) || 1, ux = (dl[0] - SH(1)[0]) / d, uz = dl[2] / d;
      gun.aim = [SEAT[t].x, 1.02, SEAT[t].z];
      await wait(0.9);
      Sound.play('shot'); gun.flash = 1; gun.rec = 1; tween(gun, 'flash', 0, 0.18, lin); tween(gun, 'rec', 0, 0.5, easeO); Sound.play('failed');
      await wait(0.12); await kill(t); await wait(0.4);
      armRest(P, 1, 0.6); tween(gun, 's', 0, 0.4); await wait(0.6); gun.p = -1; say('prompt', '', false);
      if (G.roles[t] === 'H') await win('L', `${NAME[t]} was Hitler and has been executed`); else if (aliveList().length < 2) await win(null, 'only one player is left');
    }
    async function power(kind) { const P = G.pres; if (kind === 'peek') await peekPower(P); else if (kind === 'invest') await investPower(P); else if (kind === 'special') await specialPower(P); else if (kind === 'kill') await killPower(P); }

    async function chaos() {
      if (G.deck.length < 1) { G.deck = gshuffle(G.deck.concat(G.discard)); G.discard = []; }
      say('result', 'Chaos<small>three failed elections: the top policy is enacted</small>'); $('result').className = 'on bad';
      const type = G.deck.shift(), c = mkPol(type, DECK[0], PB + CT * (G.deck.length + 1.5), DECK[1]); c.reveal = true; await wait(0.6);
      const idx = type === 'L' ? G.lib : G.fas; await fly(c, boardSlot(type, idx), 0.9, { yaw: Math.PI, tilt: Math.PI / 2, flip: 0, arc: 0.35 });
      dropItem(c); G.bh.push({ k: 'chaos', type }); if (type === 'L') G.lib++; else G.fas++; G.tracker = 0; G.lastPres = G.lastChan = -1; await enactType(type); $('result').className = ''; await checkWin();
    }

    /* ---------- round ---------- */
    async function round() {
      while (G.hold && !SY) await wait(0.3); // test hook: ?hold keeps the game loop idle so single screens can be staged
      G.round++; G.focus = G.pres; G.nominated = false; setTitle(); tween(cam, 'base', G.alive[0] ? -0.32 : -1.0, 0.8);
      for (const b of bots) { b.react = 99; b.pitch = 0.05; b.tyaw = 0; }
      if (G.dbg && !SY) { // debug: become President with four Fascist policies enacted, then take the gun
        G.dbg = false; G.fas = G.df = Math.max(4, G.fas); G.reg = 0;
        if (!G.alive[0]) { G.alive.fill(true); bots.forEach((b) => tween(b, 'dead', 0, 0.4)); }
        if (G.pres !== 0) await swapRoles(0); G.pres = 0; setTitle(); await wait(0.5); await killPower(0);
        if (G.alive.length && !G.alive[0]) return;
      }
      await wait(0.6); const nominee = await nominate(); G.focus = nominee; say('prompt', `${NAME[G.pres]} nominates ${NAME[nominee]} as Chancellor`, true);
      if (G.chan !== nominee) { Sound.play('card'); await toss(pl.chan, G.chan, nominee, -0.1, 0.03); }
      G.chan = nominee; G.nominated = true; setTitle(); say('prompt', '', false); G.focus = G.pres;
      for (const b of bots) { b.react = 99; b.pitch = 0.05; b.tyaw = 0; }
      await wait(0.9); Sound.play('card');
      const V = aliveList(), choices = {};
      await Promise.all(V.map((p) => pickUp(p)));
      await Promise.all(V.map(async (p) => { choices[p] = await voteOf(p); }));
      if (G.voteSaid) await wait(0.9); /* let the flash and "Voting" be seen */
      cards[0].ja.voted = cards[0].nein.voted = false; if (G.voteSaid) { G.voteSaid = false; say('prompt', '', false); }
      await Promise.all(V.map((p) => putDownBoth(p)));
      await wait(0.5); tween(cam, 'base', G.alive[0] ? -0.45 : -1.0, 0.6);
      const ja = V.filter((p) => choices[p] === 'ja').length, nein = V.length - ja, ok = ja > nein; if (!ok) G.tracker++;
      G.lastVotes = Array.from({ length: N }, (_, g) => (choices[toL(g)] === undefined ? -1 : choices[toL(g)] === 'ja' ? 1 : 0)); G.bh.push({ k: 'gov', pres: toG(G.pres), chan: toG(G.chan), votes: G.lastVotes, ok });
      V.forEach((p) => { bots[p].react = 0; bots[p].nod = choices[p] === 'ja'; bots[p].shake = choices[p] === 'nein'; });
      await Promise.all(V.map((p) => revealCard(p, cards[p][choices[p]])));
      Sound.play(ok ? 'passed' : 'failed');
      say('result', `${ok ? 'Government elected' : 'Government rejected'}<small>JA ${ja} &nbsp;·&nbsp; NEIN ${nein}${N === 2 ? ' &nbsp;·&nbsp; you: ' + choices[0].toUpperCase() + ', bot: ' + choices[1].toUpperCase() : ''}${ok ? '' : ' &nbsp;·&nbsp; election tracker ' + Math.min(G.tracker, 3) + '/3'}</small>`); $('result').className = 'on ' + (ok ? 'good' : 'bad');
      G.history.push(`Round ${G.round}: JA ${ja} / NEIN ${nein} → ${ok ? 'elected' : 'rejected'}`); $('history').innerHTML = G.history.slice(-8).join('<br>');
      await wait(1.8); $('result').className = '';
      await Promise.all(V.map((p) => collectBoth(p)));
      if (ok) { G.tracker = 0; G.lastPres = G.pres; G.lastChan = G.chan; if (G.fas >= 3 && G.roles[G.chan] === 'H') await win('F', `${NAME[G.chan]} was Hitler and has been elected Chancellor`); else await legislate(); } else if (G.tracker >= 3) await chaos();
      setTitle(); await wait(0.3); tween(cam, 'base', G.alive[0] ? -0.52 : -1.0, 0.8);
      let to; if (G.special !== undefined && G.alive[G.special]) { to = G.special; G.special = undefined; } else { G.special = undefined; to = nextAlive(G.reg); G.reg = to; }
      await swapRoles(to); await wait(0.5);
    }

    /* ---------- input: mouse, keyboard only, gamepad, touch ---------- */
    const M = { x: 0.5, y: 0.5, px: 0, py: 0 };
    const IN = { last: 'mouse', yaw: 0, pitch: 0, keys: new Set(), pad: { prev: {}, ax: 0 }, touch: null };
    const YMAX = 2.0; // +-115 degrees = a 230 degree cone
    const setLast = (m) => { if (IN.last === m) return; if (IN.last === 'mouse') { IN.yaw = cam.yaw; IN.pitch = cam.pitch - cam.base; } IN.last = m; };
    const typing = () => { const ae = document.activeElement; return ae === $('chatin') || !!(ae && ae.closest && ae.closest('#vmenu')); };
    const setMouse = (e) => { M.px = e.clientX; M.py = e.clientY; M.x = e.clientX / innerWidth; M.y = e.clientY / innerHeight; };
    const cycle = (d) => { // d = +1: next item to the right on screen
      const pk = G.pick; if (!pk || !pk.items.length) return; const n = pk.items.length, L = pk.items.map((c, i) => ({ i, x: c.scr ? (c.scr.x0 + c.scr.x1) / 2 : null }));
      if (L.every((o) => o.x !== null)) { L.sort((a, b) => a.x - b.x); const cur = Math.max(0, L.findIndex((o) => o.i === pk.sel % n)); pk.sel = L[(cur + d + n) % n].i; } else pk.sel = (pk.sel + d + n) % n;
    };
    const confirmFocus = () => { const pk = G.pick; if (pk && pk.items.length) humanPick(pk.items[pk.sel % pk.items.length]); };
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') { const t = IN.touch; if (t && t.id === e.pointerId) { const dx = e.clientX - t.x, dy = e.clientY - t.y; if (Math.hypot(e.clientX - t.sx, e.clientY - t.sy) > 10) t.drag = true; if (t.drag) { IN.yaw = Math.max(-YMAX - 0.05, Math.min(YMAX + 0.05, IN.yaw - dx * 0.012)); IN.pitch = Math.max(-1.02, Math.min(1.02, IN.pitch - dy * 0.008)); } t.x = e.clientX; t.y = e.clientY; } return; }
      setLast('mouse'); setMouse(e);
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (!vm.hidden) closeVoice();
      if (e.pointerType === 'touch') { setLast('touch'); const t = IN.touch = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, drag: false, long: false }; setTimeout(() => { if (IN.touch === t && !t.drag) { const i = seatAt(t.x, t.y); if (i) { t.long = true; openVoice(i, t.x, t.y - 120); } } }, 550); return; }
      if (e.button !== 0 || (e.buttons & 2) || e.ctrlKey || e.altKey || e.metaKey) return; // only a plain left click picks (right click / ctrl- or alt-click is the voice menu)
      setLast('mouse'); setMouse(e); updateHover(); if (G.pick && G.hover) humanPick(G.hover);
    });
    const pointerEnd = (e) => { const t = IN.touch; if (e.pointerType !== 'touch' || !t || t.id !== e.pointerId) return; IN.touch = null; if (!t.drag && !t.long && IN.boxes) IN.boxes.forEach(([b], i) => { if (b && e.clientX >= b.x0 && e.clientX <= b.x1 && e.clientY >= b.y0 && e.clientY <= b.y1) IN.tapPile = { i, until: time + 2.5 }; });
      if (!t.drag && !t.long && G.pick) { const it = hitTest(e.clientX, e.clientY, G.pick.items, 14); if (it) G.pick.tsel = G.pick.items.indexOf(it); } };
    canvas.addEventListener('pointerup', pointerEnd); canvas.addEventListener('pointercancel', () => { IN.touch = null; });
    /* per-player voice menu: right-click, V (keyboard), B (gamepad), long-press / Voice button (touch) */
    /* positional voice: while both of you are alive, volume falls off with the distance between your seats. The two farthest seats of a 10-player table hear each other 22% quieter. Dead players and the lobby hear everyone at full volume. */
    const dRef = (() => { const s = seatLayout(10); let m = 1e-6; for (const a of s) for (const b of s) m = Math.max(m, Math.hypot(a.x - b.x, a.z - b.z)); return m; })();
    /* directional voice: players on your right come through the right ear, players on your left through the left (alive players in game only; the lobby and the dead hear centred audio) */
    const panOf = (i) => { if (!(G.alive[0] && G.alive[i])) return 0; const s = SEAT[0], dx = SEAT[i].x - s.x, dz = SEAT[i].z - s.z, d = Math.hypot(dx, dz) || 1, wy = s.yaw + cam.yaw + (cam.jaw || 0), fx = Math.sin(wy), fz = Math.cos(wy); return Math.max(-1, Math.min(1, PANSIGN * (dx * fz - dz * fx) / d)); };
    const PANSIGN = -1; // camera right = forward x up = (-fz, fx)
    const proximity = (i) => (G.alive[0] && G.alive[i] ? Math.max(0.5, 1 - 0.22 * Math.hypot(SEAT[0].x - SEAT[i].x, SEAT[0].z - SEAT[i].z) / dRef) : 1);
    const VOICE = Array.from({ length: N }, () => ({ vol: 1, mute: false })); let vOpen = -1, vCursor = 0;
    const vm = $('vmenu'), vvol = $('vvol'), vmute = $('vmute');
    const vSync = () => { $('vout').textContent = Math.round(VOICE[vOpen].vol * 100) + '%'; };
    function openVoice(i, x, y) {
      if (i <= 0 || i >= N) return; vOpen = i; $('vname').textContent = NAME[i]; vvol.value = VOICE[i].vol; vmute.checked = VOICE[i].mute; vSync(); vm.hidden = false;
      vm.style.left = Math.max(8, Math.min(innerWidth - 240, x)) + 'px'; vm.style.top = Math.max(8, Math.min(innerHeight - 150, y)) + 'px'; vvol.focus();
    }
    function closeVoice() { vm.hidden = true; vOpen = -1; if (document.activeElement) document.activeElement.blur(); }
    vvol.addEventListener('input', () => { if (vOpen >= 0) { VOICE[vOpen].vol = +vvol.value; vSync(); } });
    vmute.addEventListener('change', () => { if (vOpen >= 0) VOICE[vOpen].mute = vmute.checked; });
    vm.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape' || e.key.toLowerCase() === 'v') closeVoice(); });
    function voiceKey() {
      if (vOpen >= 0) { closeVoice(); return; }
      let i = G.hoverSeat > 0 ? G.hoverSeat : 0; if (!i) { for (let k = 1; k < N; k++) { const c = 1 + ((vCursor + k - 1) % (N - 1)); if (c >= 1) { i = c; vCursor = c; break; } } }
      const b = seatBox[i]; openVoice(i, b ? (b.x0 + b.x1) / 2 : innerWidth / 2, b ? b.y0 + 30 : 200);
    }
    const seatAt = (px, py) => { for (let i = 1; i < N; i++) { const b = seatBox[i]; if (b && px >= b.x0 && px <= b.x1 && py >= b.y0 && py <= b.y1) return i; } return 0; };
    canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); setLast('mouse'); setMouse(e); updateHover(); if (G.hoverSeat > 0) openVoice(G.hoverSeat, e.clientX + 6, e.clientY + 6); });
    $('voicebtn').addEventListener('click', voiceKey);
    const LOOKK = { a: -1, arrowleft: -1, d: 1, arrowright: 1 };
    addEventListener('keydown', (e) => {
      if (typing() || paused) return;
      const k = e.key.toLowerCase();
      if (G.ask && (k === 'y' || k === 'n')) { G.ask(k === 'y'); return; }
      if (k === 't') { e.preventDefault(); openChat(); return; }
      if (k === '0' && !SY) mHeld = true;
      if (k === 'm') { Mic.toggle(); return; }
      if (k === 'c') { toggleView(); return; }
      if (k === 'v') { voiceKey(); return; }
      if (k === 'l') { $('history').classList.toggle('on'); return; }
      if (k === 'r') { G.showRole = true; G.roleShown = null; }
      if (k === 'p') { G.showParty = true; G.roleShown = null; }
      if (k === 'g' && !SY) { G.dbg = true; toast('Debug: you become President with 4 Fascist policies and the gun, next round'); }
      if ((k === 'f3' || k === '`') && !SY) { e.preventDefault(); $('dbg').hidden = !$('dbg').hidden; }
      if (G.pick && G.pick.keys && G.pick.keys[k]) { humanPick(G.pick.keys[k]); return; }
      if (k === 'enter' || k === ' ') { e.preventDefault(); setLast('kbd'); confirmFocus(); return; }
      if (k === 'tab') { e.preventDefault(); setLast('kbd'); cycle(e.shiftKey ? -1 : 1); return; }
      if (G.pick && (k === 'arrowleft' || k === 'arrowright')) { e.preventDefault(); setLast('kbd'); cycle(k === 'arrowright' ? 1 : -1); return; }
      if (k in LOOKK || k === 'w' || k === 's' || k === 'arrowup' || k === 'arrowdown') { e.preventDefault(); setLast('kbd'); IN.keys.add(k); }
    });
    addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if (k === '0') mHeld = false; if (k === 'r') { G.showRole = false; G.roleShown = null; } if (k === 'p') { G.showParty = false; G.roleShown = null; } IN.keys.delete(k); });
    addEventListener('blur', () => { G.showRole = false; G.showParty = false; mHeld = false; IN.keys.clear(); });
    function pollPad(dt) {
      if (paused) return;
      const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null; for (const x of pads) if (x && x.connected) { gp = x; break; } if (!gp) return;
      const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v), ax = (i) => dz(gp.axes[i] || 0), bt = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed), prev = IN.pad.prev;
      const rx = ax(2), ry = ax(3); if (rx || ry) { setLast('pad'); IN.yaw = Math.max(-YMAX - 0.05, Math.min(YMAX + 0.05, IN.yaw - rx * 4.8 * SET.sens * dt)); IN.pitch = Math.max(-1.02, Math.min(1.02, IN.pitch - ry * 2.4 * dt)); }
      const lx = ax(0), edge = (name, now) => { const was = prev[name]; prev[name] = now; return now && !was; };
      const L = edge('l', bt(14) || bt(4) || lx < -0.6), R = edge('r', bt(15) || bt(5) || lx > 0.6), A = edge('a', bt(0)), X = edge('x', bt(2)), Bb = edge('b', bt(1));
      if (vOpen >= 0) { const v = VOICE[vOpen]; if (L || R) { v.vol = Math.max(0, Math.min(2, Math.round((v.vol + (R ? 0.1 : -0.1)) * 20) / 20)); vvol.value = v.vol; vSync(); } if (A) { v.mute = !v.mute; vmute.checked = v.mute; } if (Bb) closeVoice(); return; }
      if (G.ask) { if (A) G.ask(true); if (Bb) G.ask(false); return; }
      if (G.vetoOn && X) { humanPick(VETO); return; }
      if (Bb) voiceKey();
      if (L) { setLast('pad'); if (G.pick) cycle(-1); } if (R) { setLast('pad'); if (G.pick) cycle(1); }
      if (A && $('end').classList.contains('on')) { $('endbtn').click(); return; }
      if (A) { setLast('pad'); confirmFocus(); } if (X) openChat();
      G.padRole = bt(3); if (edge('v', bt(11))) toggleView(); G.padParty = bt(8); if (!typing() && !SY) mHeld = mHeld || bt(6); if (!bt(6) && prev.lt) mHeld = false; prev.lt = bt(6);
      if (!lx && !L && !R && !ry && !rx) return;
    }
    function hitTest(px, py, list, pad = 0) {
      let best = 1e9, hit = null;
      for (const c of list) { const b = c.scr; if (!b) continue; if (px >= b.x0 - pad && px <= b.x1 + pad && py >= b.y0 - pad && py <= b.y1 + pad) { const d = Math.hypot(px - (b.x0 + b.x1) / 2, py - (b.y0 + b.y1) / 2); if (d < best) { best = d; hit = c; } } }
      return hit;
    }
    const seatBox = Array.from({ length: N }, () => null);
    // prompt text adapts to the active input method (click / tap / gamepad buttons)
    function fmtPrompt(pk) {
      const t = String(pk.text || ''), pad = IN.last === 'pad', touch = IN.last === 'touch' || document.body.classList.contains('touchui');
      if (touch && document.body.classList.contains('portrait') && (pk.label === 'PLAY' || pk.label === 'DISCARD')) return null;
      if (pad) return t.replace(/click (a policy|a player|a card|\(or Enter\))/gi, (x, w) => (w === '(or Enter)' ? 'press A' : 'select ' + w)).replace(/\bclick\b/gi, 'select').replace(/\(X\)/g, '(X button)') + (pk.btn === 'OK' ? '' : ' &nbsp;·&nbsp; ◀ ▶ move &nbsp;·&nbsp; A confirm');
      return touch ? t.replace(/\bclick\b/gi, 'tap') : t;
    }
    function syncPrompt() { const pk = G.pick; if (!pk || pk.mode === IN.last) return; pk.mode = IN.last; const f = fmtPrompt(pk); if (f === null) say('prompt', '', false); else say('prompt', f); }
    function updateHover() {
      G.hover = null; G.hoverSeat = -1; const pk = G.pick;
      if (IN.last === 'touch' && pk && pk.tsel != null) { G.hover = pk.items[pk.tsel] || null; if (G.hover && G.hover.kind === 'seat') G.hoverSeat = G.hover.i; }
      if (IN.last === 'mouse' || IN.last === 'touch') {
        if (IN.last === 'mouse') {
          G.hover = pk ? hitTest(M.px, M.py, pk.items) : null;
          if (G.hover && G.hover.kind === 'seat') G.hoverSeat = G.hover.i;
          else if (!G.hover) for (let i = 1; i < N; i++) { const b = seatBox[i]; if (b && M.px >= b.x0 && M.px <= b.x1 && M.py >= b.y0 && M.py <= b.y1) { G.hoverSeat = i; break; } }
        }
      } else if (pk && pk.items.length) { G.hover = pk.items[pk.sel % pk.items.length]; if (G.hover.kind === 'seat') G.hoverSeat = G.hover.i; }
    }


    /* ---------- touch panel: board state, players, selection chips, confirm button ---------- */
    const mp = { built: false, sig: '', t: 0 };
    const strip = (h) => String(h || '').replace(/&nbsp;/g, ' ').replace(/<[^>]*>/g, '');
    const POWTXT = { peek: 'PEEK', invest: 'INVEST.', special: 'SPECIAL ELECT.', kill: 'KILL' };
    function buildPanel() {
      mp.built = true; $('mLib').innerHTML = Array.from({ length: 5 }, () => '<i></i>').join('');
      $('mFas').innerHTML = Array.from({ length: 6 }, (_, k) => `<i>${k === 5 ? 'WIN' : (POWTXT[POW[k]] || '') + (k === 4 ? '<br>+VETO' : '')}</i>`).join('');
      $('mplayers').innerHTML = Array.from({ length: N }, (_, i) => `<button data-i="${i}"></button>`).join('');
      $('mplayers').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, pk = G.pick; const k = pk ? pk.items.findIndex((x) => x.kind === 'seat' && x.i === i) : -1; if (k >= 0) pk.tsel = k; else if (i > 0) openVoice(i, innerWidth / 2 - 100, innerHeight * 0.3); };
      $('mchips').onclick = (e) => { const b = e.target.closest('button'); if (b && G.pick) G.pick.tsel = +b.dataset.k; };
      $('mConfirm').onclick = () => { const pk = G.pick; if (!pk) return; const it = pk.tsel != null ? pk.items[pk.tsel] : pk.btn === 'OK' ? pk.items[0] : null; if (it || pk.btn === 'OK') humanPick(it); };
      $('mVeto').onclick = () => { if (G.vetoOn) humanPick(VETO); };
      $('mutil').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const u = b.dataset.u;
        if (u === 'view') { toggleView(); b.classList.toggle('on', G.top); } else if (u === 'chat') openChat(); else if (u === 'voice') { voiceKey(); } else if (u === 'log') $('history').classList.toggle('on');
        else { const k = u === 'role' ? 'touchRole' : 'touchParty'; G[k] = true; G.roleShown = null; setTimeout(() => { G[k] = false; G.roleShown = null; }, 2600); } };
    }
    function updatePanel() {
      const pn = $('mpanel'); if (!document.body.classList.contains('touchui')) return; if (!mp.built) buildPanel();
      const pk = G.pick, portrait = document.body.classList.contains('portrait'), seatPick = !!(pk && pk.items.some((x) => x.kind === 'seat'));
      pn.classList.toggle('idle', !pk && !G.vetoOn);
      if (portrait) {
        [...$('mLib').children].forEach((e, k) => e.classList.toggle('on', k < G.dl)); [...$('mFas').children].forEach((e, k) => e.classList.toggle('on', k < G.df));
        $('mTr').innerHTML = 'Election tracker ' + [0, 1, 2].map((k) => `<span class="dot${k < Math.min(G.tracker, 3) ? ' on' : ''}"></span>`).join('');
        $('mPiles').textContent = `Draw ${G.deck.length} · Discard ${G.discard.length}`;
        const lim = []; if (G.lastChan >= 0 && G.alive[G.lastChan]) lim.push(NAME[G.lastChan]); if (G.lastPres >= 0 && G.alive[G.lastPres] && aliveList().length > 5) lim.push(NAME[G.lastPres]);
        $('mGov').textContent = `President: ${NAME[G.pres]} · Chancellor: ${G.nominated ? NAME[G.chan] : '?'}`; $('mLim').textContent = lim.length ? `Term-limited: ${lim.join(', ')}` : '';
        const bs = $('mplayers').children, cand = seatPick ? pk.items.filter((x) => x.kind === 'seat').map((x) => x.i) : [];
        for (let i = 0; i < N; i++) { const b = bs[i], role = i === 0 ? '' : allyLabel(i), txt = `${NAME[i]}${i === G.pres ? ' · P' : i === G.chan && G.nominated ? ' · C' : ''}${role}${!G.alive[i] ? ' ✕' : ''}`; if (b.textContent !== txt) b.textContent = txt; b.classList.toggle('dead', !G.alive[i]); b.classList.toggle('cand', cand.includes(i)); b.classList.toggle('sel', !!(pk && pk.tsel != null && pk.items[pk.tsel] && pk.items[pk.tsel].i === i && pk.items[pk.tsel].kind === 'seat')); }
      }
      // selection chips: policies in hand, or JA / NEIN
      const sig = pk ? pk.items.map((x) => x.type || x.name || x.i).join() + pk.btn + (pk.tsel == null ? '-' : pk.tsel) : '';
      if (sig !== mp.sig) {
        mp.sig = sig; const ch = $('mchips');
        if (pk && !seatPick && pk.items.length && pk.items.every((x) => x.kind === 'pol' || x.name === 'ja' || x.name === 'nein')) {
          ch.innerHTML = pk.items.map((x, k) => { const nm = x.kind === 'pol' ? (x.type === 'L' ? 'Liberal' : 'Fascist') : x.name.toUpperCase(), cls = x.kind === 'pol' ? x.type : x.name === 'ja' ? 'L' : 'F'; return `<button class="${cls}${pk.tsel === k ? ' sel' : ''}" data-k="${k}">${nm}</button>`; }).join('');
        } else ch.innerHTML = '';
        const hint = pk && (pk.label === 'PLAY' || pk.label === 'DISCARD') ? '' : pk ? strip(pk.text) + (pk.label === 'DISCARD' ? '. Draw pile → your hand; the discarded card goes to the DISCARD pile (face down).' : '') : '';
        $('mhint').textContent = pk ? (hint.replace(/\bclick\b/gi, 'tap') || (pk.label === 'PLAY' || pk.label === 'DISCARD' ? '' : 'Choose')) : (G.vetoOn ? '' : '');
        const it = pk && pk.tsel != null ? pk.items[pk.tsel] : null, c = $('mConfirm');
        const subj = it ? (it.kind === 'seat' ? ' ' + NAME[it.i] : it.name === 'ja' || it.name === 'nein' ? ' ' + it.name.toUpperCase() : it.kind === 'pol' ? (pk.label === 'DISCARD' ? ' ' + (it.type === 'L' ? 'Liberal' : 'Fascist') : '') : '') : '';
        c.textContent = pk ? (it ? pk.btn + subj : pk.btn === 'OK' ? 'OK' : 'Tap to select') : 'Select'; c.disabled = !pk || (!it && pk.btn !== 'OK');
      }
      $('mVeto').hidden = !G.vetoOn;
      if (pk && pk.tsel != null && !mp.selChips) { /* chips re-render via sig */ }
      if (time - mp.t > 0.4) { mp.t = time; const ph = pn.offsetHeight; if (portrait) document.body.style.setProperty('--ph', ph + 'px'); }
    }

    const pbn = $('partybtn'); pbn.addEventListener('pointerdown', (e) => { e.preventDefault(); G.touchParty = true; }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) pbn.addEventListener(ev, () => { G.touchParty = false; G.roleShown = null; });
    const rb = $('rolebtn'); rb.addEventListener('pointerdown', (e) => { e.preventDefault(); G.touchRole = true; }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) rb.addEventListener(ev, () => { G.touchRole = false; G.roleShown = null; });
    /* ---------- chat (T) ---------- */
    const chatLog = $('chatlog'), chatIn = $('chatin'), chatBox = $('chat');
    const BOTSAY = ['Hmm.', 'I am definitely liberal.', 'Vote JA, trust me.', 'That felt suspicious.', 'Who drew the policies?', 'Not me!', 'Interesting choice...', 'Just a bot, sorry.'];
    function addChat(who, text) {
      const d = document.createElement('div'); d.className = 'line'; const b = document.createElement('b'); b.textContent = who + ': '; d.append(b, document.createTextNode(text)); chatLog.appendChild(d);
      while (chatLog.children.length > 40) chatLog.removeChild(chatLog.firstChild); chatLog.scrollTop = 1e6; setTimeout(() => d.classList.add('old'), 9000); return d;
    }
    /* the bots listen to a few fixed phrases (see Brain.parseChat); a small check mark shows the message was understood */
    function hearChat(g, text) {
      if (!G.bh || !G.alive[toL(g)] || (SY && !Net.botrelay)) return false;
      const evs = Brain.parseChat(text, Array.from({ length: N }, (_, x) => (toL(x) === 0 && SY ? SY.gnames[SY.me] : NAME[toL(x)]))); if (!evs.length) return false;
      for (const e of evs) {
        if (e.t === 'cards') {
          const c = G.bh.slice().reverse().find((x) => x.k === 'claim' && (x.pres === g || x.chan === g)); if (!c) continue;
          const had = c.pr && c.cr && c.pr !== c.cr;
          if (c.pres === g) { if (e.drawn) c.pd = e.drawn; if (e.passed) c.pr = e.passed; } if (c.chan === g && e.recv) c.cr = e.recv;
          if (!had && c.pr && c.cr && c.pr !== c.cr) addChat('Table', `${NAME[toL(c.pres)]} and ${NAME[toL(c.chan)]} tell different stories`);
        } else if (e.t === 'peek') G.bh.push({ k: 'peek', pres: g, claim: e.claim, real: null, next: -1 });
        else G.bh.push(Object.assign({ k: 'say', who: g }, e));
      }
      return true;
    }
    const ackMark = (d) => { const a = document.createElement('span'); a.className = 'ack'; a.textContent = ' \u2713'; a.title = 'The bots understood this'; d.appendChild(a); };
    function openChat() { chatBox.classList.add('open'); chatIn.hidden = false; chatIn.value = ''; chatIn.focus(); IN.keys.clear(); }
    function closeChat() { chatIn.blur(); chatIn.hidden = true; chatBox.classList.remove('open'); }
    chatIn.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { closeChat(); return; }
      if (e.key === 'Enter') {
        const t = chatIn.value.trim(); closeChat(); if (!t) return; const dd = SY && !G.alive[0]; const ld = addChat(dd ? 'You (dead)' : 'You', t); Sound.play('click'); const heard = !dd && G.alive[0] && hearChat(toG(0), t); if (heard) ackMark(ld);
        if (Net.connected && Net.lobby) Net.send({ t: 'chat', text: t, dead: dd });
        else if (N > 1 && !heard) { const bp = 1 + Math.floor(Math.random() * (N - 1)); setTimeout(() => { if (VOICE[bp].mute) return; addChat(NAME[bp], BOTSAY[Math.floor(Math.random() * BOTSAY.length)]); Sound.play('click'); }, 1200 + Math.random() * 1800); }
      }
    });
    chatIn.addEventListener('keyup', (e) => e.stopPropagation());
    $('chatbtn').addEventListener('click', openChat);
    addChat('Table', 'Press T to chat.');
    Net.on('chat', (m) => { if (!inGame || m.id === Net.id) return; if (SY) { const g = SY.gids.indexOf(m.id); if (m.dead && G.alive[0]) return; } const ld = addChat(m.dead ? m.name + ' (dead)' : m.name, m.text); if (SY && !m.dead) { const g = SY.gids.indexOf(m.id); if (g >= 0 && hearChat(g, m.text)) ackMark(ld); } });
    if (opt.mp && SY) { // players leaving / dropping mid-game: a bot takes the seat
      const gone = new Set(), off = new Set(), gids = SY.gids;
      Net.on('lobby', (m) => { const ps = m.lobby.players; for (let i = 1; i < N; i++) { const g = toG(i); if (g >= SY.K) continue; const nm = SY.gnames[g], pp = ps.find((x) => x.id === gids[g]);
        if (!pp) { if (!gone.has(i)) { gone.add(i); addChat('Table', `${nm} left the game - a bot takes the seat after 30 seconds`); setTitle(); } } else if (gone.has(i)) { gone.delete(i); off.delete(i); addChat('Table', `${nm} rejoined the game`); setTitle(); } else if (!pp.online) { if (!off.has(i)) { off.add(i); addChat('Table', `${nm} lost connection - the game waits for them...`); } } else if (off.has(i)) { off.delete(i); addChat('Table', `${nm} reconnected`); } } });
      if (window.VoiceNet) { // peer-to-peer voice with every human at the table
        const others = () => gids.filter((id, g) => g !== SY.me && !gone.has(toL(g)));
        VoiceNet.start(Net, Mic.stream, Net.id, others());
        const pt = setInterval(() => { if (!inGame) { clearInterval(pt); return; } for (let i = 1; i < N; i++) { const g = toG(i); if (g < SY.K && VOICE[i]) VoiceNet.setPan(gids[g], panOf(i)); } }, 100); /* pan follows the camera */
        const vt = setInterval(() => { if (!inGame) { clearInterval(vt); VoiceNet.stop(); return; } for (let i = 1; i < N; i++) { const g = toG(i); if (g < SY.K) { const v = VOICE[i]; VoiceNet.setVolume(gids[g], v.mute || (!G.alive[i] && G.alive[0]) ? 0 : v.vol * proximity(i)); VoiceNet.setPan(gids[g], panOf(i)); } } VoiceNet.sync(others()); }, 700);
      }
      Net.on('reconnecting', () => toast('Connection lost - reconnecting...')); Net.on('reconnected', () => toast('Reconnected')); Net.on('lost', () => toast('Could not reconnect - playing offline'));
    }

    /* ---------- camera ---------- */
    const cam = { yaw: 0, pitch: -0.32, base: -0.32, ov: 0, kp: 0, jaw: 0 };
    if (!G.human) { G.top = true; cam.ov = 1; $('viewbtn').style.display = 'none'; }
    const toggleView = () => { if (!G.alive[0] || !G.human) return; G.top = !G.top; tween(cam, 'ov', G.top ? 1 : 0, 0.8); $('viewbtn').classList.toggle('on', G.top); };
    $('viewbtn').onclick = (e) => { toggleView(); e.target.blur(); };
    const EYEP = [SEAT[0].x + Math.sin(SEAT[0].yaw) * 0.08, 1.2, SEAT[0].z + Math.cos(SEAT[0].yaw) * 0.08]; // a little toward the table
    function updateCamera(dt) {
      pollPad(dt);
      const K = IN.keys, k = Math.min(1, dt * 8); let ty, tp;
      if (IN.last === 'mouse') {
        const sh = (v) => Math.sign(v) * Math.pow(Math.max(0, Math.abs(v) - 0.2) / 0.8, 1.4);
        const gain = G.pick ? 0.7 : 1, nx = sh((M.x - 0.5) * 2), ny = sh((M.y - 0.5) * 2);
        ty = Math.max(-YMAX, Math.min(YMAX, -nx * YMAX * gain * SET.sens)); tp = cam.base - ny * 0.92 * (G.pick ? 0.4 : 1);
      } else {
        const yv = (K.has('a') || K.has('arrowleft') ? 1 : 0) - (K.has('d') || K.has('arrowright') ? 1 : 0), pv = (K.has('w') || K.has('arrowup') ? 1 : 0) - (K.has('s') || K.has('arrowdown') ? 1 : 0);
        IN.yaw = Math.max(-YMAX, Math.min(YMAX, IN.yaw + yv * 4.0 * SET.sens * dt)); IN.pitch = Math.max(-1.02, Math.min(1.02, IN.pitch + pv * 2.0 * dt));
        IN.yaw = Math.max(-YMAX, Math.min(YMAX, IN.yaw)); ty = IN.yaw; tp = cam.base + IN.pitch;
      }
      cam.yaw += (ty - cam.yaw) * k; cam.pitch += (tp - cam.pitch) * k;
    }

    /* ---------- drawing ---------- */
    let vp = null, fps = 60, mats = [], outs = [];
    const bbox = (M_, w, h, pad) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const cx of [-0.5, 0.5]) for (const cy of [-0.5, 0.5]) { const q = projectToScreen(vp, xf(M_, [cx, cy, 0]), w, h); if (!q) return null; x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } return { x0: x0 - pad, x1: x1 + pad, y0: y0 - pad, y1: y1 + pad }; };
    function drawVoteCard(base, c, w, h, mine) {
      const lift = Math.sin(Math.PI * c.flip) * 0.07, a = lerp(0.35, Math.PI / 2, c.lay) - c.hov * 0.08 * (1 - c.lay), sc = 1 + c.hov * 0.1, bob = c.lay < 0.5 && c.att ? Math.sin(time * 1.3 + c.sd) * 0.004 : 0;
      const loc = M4.mul(M4.T(c.pos[0], c.pos[1] + lift + bob, c.pos[2]), M4.mul(M4.RX(a), M4.mul(M4.RY(c.flip * Math.PI), M4.S(0.125 * sc, 0.0875 * sc, 1))));
      const M_ = M4.mul(base, loc);
      r.draw(W.av.cardFront, M4.mul(M_, M4.T(0, 0, -0.0036)), { tex: tex[c.tex], emis: 0.32 }); r.draw(W.av.cardBack, M4.mul(M_, M4.T(0, 0, 0.0016)), { tex: tex.back, emis: 0.22 }); r.draw(slab, M4.mul(M_, M4.S(1, 1, 0.006)), { emis: 0.1 });
      if (c.voted) r.draw(W.av.cardFront, M4.mul(M_, M4.T(0, 0, -0.0046)), { tint: [1, 1, 1, 0.35 + 0.35 * Math.sin(time * 7)], emis: 1, noDepthWrite: true }); // the vote you cast flashes white while the others finish
      c.scr = mine && c.lay < 0.4 ? bbox(M_, w, h, 8) : null;
    }
    function drawPolicy(c, w, h) {
      let pos = c.pos.slice(), yaw = c.yaw, tilt = c.tilt, roll = c.roll, flip = c.flip;
      if (c.att && outs[c.att.p] && outs[c.att.p].hand) {
        const hnd = outs[c.att.p].hand[c.att.sd], kk = c.k - (c.n - 1) / 2, hp = xf(mats[c.att.p], [hnd[0] + kk * 0.07 * c.fan + c.nd[0], hnd[1] + 0.105 + c.nd[1], hnd[2] + 0.02 - c.k * 0.009 + c.nd[2]]), b = c.b;
        pos = [lerp(pos[0], hp[0], b), lerp(pos[1], hp[1], b), lerp(pos[2], hp[2], b)]; tilt = lerp(tilt, c.th, b); roll = lerp(roll, -kk * 0.2 * c.fan, b); flip = lerp(flip, c.fh, b); yaw = yaw + wrap(SEAT[c.att.p].yaw - yaw) * b;
      }
      c.cur = { pos: pos.slice(), yaw, tilt, roll, flip };
      const sc = 1 + c.hov * 0.12, y = pos[1] + Math.sin(Math.PI * c.u) * c.arc + Math.sin(Math.PI * flip) * 0.04;
      const M_ = M4.mul(M4.T(pos[0], y, pos[2]), M4.mul(M4.RY(yaw), M4.mul(M4.RX(tilt - c.hov * 0.1), M4.mul(M4.RZ(roll), M4.mul(M4.RY(flip * Math.PI), M4.S(0.1 * sc, 0.15 * sc, 1))))));
      const real = (c.att && c.att.p === 0) || c.reveal;
      r.draw(W.av.cardFront, M4.mul(M_, M4.T(0, 0, -0.0036)), { tex: real ? tex[c.tex] : tex.unk, emis: 0.3 }); r.draw(W.av.cardBack, M4.mul(M_, M4.T(0, 0, 0.0016)), { tex: tex.backP, emis: 0.2 }); r.draw(slab, M4.mul(M_, M4.S(1, 1, 0.006)), { emis: 0.1 });
      if (c.att && H(c.att.p) && G.pick && G.pick.label && G.pick.items.includes(c) && c.hov > 0.03) r.draw(W.av.cardFront, M4.mul(M_, M4.T(0, 0, -0.0046)), { tex: G.pick.label === 'DISCARD' ? tex.ovD : tex.ovP, tint: [1, 1, 1, Math.min(1, c.hov) * (0.45 + 0.4 * Math.sin(time * 7))], emis: 1, noDepthWrite: true });
      if (c.peekIdx != null && G.pick && G.pick.items.includes(c) && c.hov > 0.03) r.draw(W.av.cardFront, M4.mul(M_, M4.T(0, 0, -0.0046)), { tint: [1, 1, 1, Math.min(1, c.hov) * (0.35 + 0.35 * Math.sin(time * 7))], emis: 1, noDepthWrite: true });
      c.scr = G.pick && G.pick.items.includes(c) ? bbox(M_, w, h, 8) : null;
    }
    const stack = (arr, base) => { const cnt = arr.length; if (cnt <= 0) return; const th = cnt * CT; r.draw(pileMesh, M4.mul(M4.T(base[0], PB, base[1]), M4.S(0.1, th, 0.15)), { emis: 0.1 }); r.draw(W.card, M4.mul(M4.T(base[0], PB + th + 0.0006, base[1]), M4.S(0.1, 1, 0.15)), { tex: tex.backP, emis: 0.2 }); };

    // vertical FOV: 65 degrees normally; in portrait widen it so the table still fits sideways
    const fovFor = (asp) => (asp >= 1 ? 65 : Math.min(105, 2 * Math.atan(Math.tan(65 * Math.PI / 360) * 1.25 / asp) * 180 / Math.PI)) * Math.PI / 180;
    function frame(dt) {
      time += dt; stepTweens(dt); updateCamera(dt);
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.5); canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr); r.gl.viewport(0, 0, canvas.width, canvas.height);
      const yaw = SEAT[0].yaw + cam.yaw + (cam.jaw || 0), pit = cam.pitch + (cam.kp || 0), dir = [Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)];
      const eye = [EYEP[0] + Math.sin(time * 0.5) * 0.004, EYEP[1] + Math.sin(time * 1.5) * 0.004, EYEP[2]];
      G.camAim = [eye[0] + dir[0] * 2.5, eye[1] + dir[1] * 2.5, eye[2] + dir[2] * 2.5];
      const ov = easeIO(Math.max(0, Math.min(1, cam.ov || 0))); let eyeV = eye, tgV = [eye[0] + dir[0], eye[1] + dir[1], eye[2] + dir[2]], upV = [0, 1, 0];
      if (ov > 0.001) { const sx = SEAT[0].x, sz = SEAT[0].z, sl_ = Math.hypot(sx, sz) || 1, tO = [0, TH, 0.1], tvv = Math.tan(fovFor(w / h) / 2), DD = Math.max(1.8 / tvv, 2.2 / (tvv * w / h)) + 0.35, eO = [0, TH + DD * Math.cos(0.38), 0.1 + DD * Math.sin(0.38)], uO = [0, 0, -1]; /* boards read upright with their bottom edge at the bottom of the screen */ eyeV = eye.map((v, i) => lerp(v, eO[i], ov)); tgV = tgV.map((v, i) => lerp(v, tO[i], ov)); upV = upV.map((v, i) => lerp(v, uO[i], ov)); }
      const view = M4.lookAt(eyeV, tgV, upV); vp = M4.mul(M4.persp(fovFor(w / h), w / h, 0.1, 30), view);
      { const dv = [tgV[0] - eyeV[0], tgV[1] - eyeV[1], tgV[2] - eyeV[2]], dl_ = Math.hypot(...dv) || 1; r.spot = [dv[0] / dl_, dv[1] / dl_, dv[2] / dl_, lerp(0.62, 0.5, ov)]; }
      r.frame(vp, eyeV, [{ p: [eyeV[0], eyeV[1] + 0.12, eyeV[2]], c: [2.1 + ov * 2.2, 1.95 + ov * 2.0, 1.7 + ov * 1.7] }], [0.03, 0.03, 0.038], [0, 0, 0], 0.16);
      refreshBoards();
      { const wantP = G.showParty || G.padParty || G.touchParty, wantR = G.showRole || G.padRole || G.touchRole || time < G.roleFlash, on = G.human && !!(wantP || wantR || time < (G.cardUntil || 0)); if (on !== G.roleOn) { G.roleOn = on; $('role').classList.toggle('on', on); }
        if (G.human && (wantP || wantR)) { const key = (wantP ? 'P' : 'R') + G.roles[0] + G.round; if (G.roleShown !== key) { G.roleShown = key; if (wantP) { const pa = G.roles[0] === 'L' ? 'L' : 'F'; $('roleimg').src = imgOf('p' + pa); $('roletxt').innerHTML = `Your party: <b>${pa === 'L' ? 'Liberal' : 'Fascist'}</b>`; } else { $('roleimg').src = imgOf('r' + G.roles[0]); $('roletxt').innerHTML = roleHtml(); } } } }
      r.draw(floor, null, { tex: tex.floor, tint: [0.8, 0.8, 0.8, 1], spec: 0.05 }); r.draw(walls, null, { tex: tex.wall, tint: [0.7, 0.7, 0.7, 1] });
      r.draw(tableTop, null, { tex: tex.wood, spec: 0.25 }); r.draw(felt, null, { tex: tex.felt });
      r.draw(boardBase, null, {}); r.draw(boardL, null, { tex: tex.boardL, emis: 0.3, spec: 0 }); r.draw(boardF, null, { tex: tex.boardF, emis: 0.3, spec: 0 });
      stack(G.deck, DECK); stack(G.discard, DISC);
      if (IN.pileHover >= 0) { const bs = IN.pileHover ? DISC : DECK, arr = IN.pileHover ? G.discard : G.deck; r.draw(frameMesh, M4.mul(M4.T(bs[0], PB + Math.max(0.012, arr.length * CT) + 0.004, bs[1]), M4.S(1)), { tint: [1, 0.85, 0.35, 0.65 + 0.3 * Math.sin(time * 6)], emis: 1, noDepthWrite: true }); }
      // avatars
      if (gun.live && gun.p >= 0 && mats[gun.p]) { // the arm aims (IK); the gun simply follows the forearm
        const tg = gunTarget(), tl = toLocal(gun.p, tg[0], tg[1], tg[2]), S0 = SH(1), vx = tl[0] - S0[0], vy = tl[1] - S0[1], vz = tl[2] - S0[2], vl = Math.hypot(vx, vy, vz) || 1;
        const pa = pose(1, [S0[0] + vx / vl * 0.4, S0[1] + vy / vl * 0.4, S0[2] + vz / vl * 0.4]), a0 = arms[gun.p][1].a, kk = Math.min(1, dt * 9); arms[gun.p][1].a = a0.map((v, i) => v + (pa[i] - v) * kk);
      }
      mats = []; outs = [];
      for (let i = 0; i < N; i++) {
        const sm0 = seatM(i), kk = bots[i].kick || 0, sm = kk > 0.001 ? M4.mul(sm0, M4.about(M4.RX(-kk * 0.3), [0, 0.2, -0.25])) : sm0, out = {};
        r.draw(W.chair, sm, { tint: [0.16, 0.12, 0.09, 1], spec: 0.15 }); r.draw(W.cushion, sm, { tint: [0.1, 0.08, 0.08, 1] });
        const b = bots[i];
        if (!G.alive[i]) { /* dead: the head no longer updates */ }
        else if (i === 0 && G.human) { b.yaw = Math.max(-1.3, Math.min(1.3, cam.yaw)); b.pitch = Math.max(-0.8, Math.min(0.95, -cam.pitch)); }
        else if (SY && toG(i) < SY.K && !goneNow(i) && heads[toG(i)] && time - heads[toG(i)].t < 3) { const hd = heads[toG(i)], k = Math.min(1, dt * 8); b.yaw += (Math.max(-1.3, Math.min(1.3, hd.y)) - b.yaw) * k; b.pitch += (Math.max(-0.8, Math.min(0.95, -hd.p)) - b.pitch) * k; }
        else if (i > 0) { const t = G.focus, q = SEAT[t]; let a = t === i ? 0 : wrap(Math.atan2(q.x - SEAT[i].x, q.z - SEAT[i].z) - SEAT[i].yaw); a = Math.max(-0.9, Math.min(0.9, a)) + b.tyaw * 0.3; b.yaw += (a - b.yaw) * Math.min(1, dt * 3); }
        const ao = { phase: i * 1.7, lookYaw: b.yaw, lookPitch: b.pitch, speaking: SY && i > 0 && speakingNow(i), hideHead: i === 0 && G.human && (cam.ov || 0) < 0.5, kick: b.kick, armA: { 1: arms[i][1].a, '-1': arms[i][-1].a }, react: i ? b.react : 99, nod: i && b.nod, shake: i && b.shake, slump: b.dead, out };
        if (i > 0 && G.hoverSeat === i) { const nom = G.pick && G.pick.items.includes(seatItems[i]); W.drawAvatar(looks[i], M4.mul(sm, M4.about(M4.S(1.045), [0, 0.6, 0.1])), time, Object.assign({}, ao, { out: {}, flat: nom ? [0.5, 0.41, 0.15] : [0.42, 0.45, 0.5] })); }
        W.drawAvatar(looks[i], sm, time, ao);
        mats[i] = out.base; outs[i] = out;
      }
      const pickItems = G.pick ? G.pick.items : [];
      for (let p = 0; p < N; p++) for (const c of [cards[p].ja, cards[p].nein]) {
        const want = pickItems.includes(c) && G.hover === c ? 1 : 0; c.hov += (want - c.hov) * Math.min(1, dt * 12);
        if (c.att && outs[p].hand) { const hd = outs[p].hand[c.sd], o = offOf(c.lay); c.pos = [hd[0] - o[0], hd[1] - o[1], hd[2] - o[2]]; if (c.rel) { c.pos[1] = 0.192; c.att = false; c.rel = false; } } else if (c.rel) c.rel = false;
      }
      for (let p = 0; p < N; p++) { const w0 = toWorld(p, [-0.34, 0.192, 0.3]), RM = M4.mul(M4.T(w0[0], w0[1], w0[2]), M4.mul(M4.RY(SEAT[p].yaw), M4.mul(M4.RX(Math.PI / 2), M4.mul(M4.RY(Math.PI), M4.S(0.09, 0.135, 1))))); r.draw(W.av.cardBack, M4.mul(RM, M4.T(0, 0, 0.0016)), { tex: tex.rback, emis: 0.2 }); r.draw(W.av.cardFront, M4.mul(RM, M4.T(0, 0, -0.0036)), { tex: tex.rback, emis: 0.2 }); r.draw(slab, M4.mul(RM, M4.S(1, 1, 0.006)), { emis: 0.1 }); }
      if (gun.p >= 0 && gun.s > 0.01 && outs[gun.p] && outs[gun.p].hand) {
        const hw = xf(mats[gun.p], outs[gun.p].hand[1]), ew = xf(mats[gun.p], outs[gun.p].elbow[1]), dx = hw[0] - ew[0], dy = hw[1] - ew[1], dz = hw[2] - ew[2], len = Math.hypot(dx, dy, dz) || 1;
        const GM = M4.mul(M4.T(hw[0], hw[1] + 0.02, hw[2]), M4.mul(M4.RY(Math.atan2(dx, dz)), M4.mul(M4.RX(-Math.asin(dy / len) - gun.rec * 0.25), M4.S(gun.s))));
        r.draw(gunMesh, GM, { spec: 0.6 });
        if (gun.flash > 0.01) r.draw(W.av.ball, M4.mul(GM, M4.mul(M4.T(0, 0.095, 0.2), M4.S(0.05 + 0.04 * gun.flash))), { tint: [1, 0.85, 0.4, gun.flash], emis: 1, noDepthWrite: true });
      }
      for (const P of [pl.pres, pl.chan]) {
        if (P.att && outs[P.gp] && outs[P.gp].hand) { const wp = xf(mats[P.gp], outs[P.gp].hand[P.sd]); P.x = wp[0] + P.ox * (1 - P.g); P.z = wp[2] + P.oz * (1 - P.g); P.y = PY; }
        else if (P.sliding) { const k = P.k; P.x = lerp(P.fx, P.tx, k) + P.side * Math.sin(Math.PI * k); P.z = lerp(P.fz, P.tz, k); P.y = PY + P.lift * Math.sin(Math.PI * k) * 0.5; P.rot = lerp(P.r0, P.r1, easeIO(k)); }
        const PM = M4.mul(M4.T(P.x, P.y, P.z), M4.RY(P.rot));
        r.draw(prismFace, PM, { tex: tex[P.name], emis: 0.25 }); r.draw(prismBody, PM, { tint: P.name === 'chan' ? [0.72, 0.1, 0.09, 1] : [0.86, 0.8, 0.66, 1], emis: 0.08, spec: 0.1 });
      }
      for (let p = 0; p < N; p++) for (const c of [cards[p].ja, cards[p].nein]) drawVoteCard(mats[p], c, w, h, p === 0);
      for (const c of items) { c.hov += ((G.pick && G.hover === c ? 1 : 0) - c.hov) * Math.min(1, dt * 12); drawPolicy(c, w, h); }
      for (let i = 1; i < N; i++) { const sp = SEAT[i], a = projectToScreen(vp, [sp.x, 1.3, sp.z], w, h), b = projectToScreen(vp, [sp.x, 0.08, sp.z], w, h); if (a && b) { const hw = (b.y - a.y) * 0.32; seatBox[i] = { x0: a.x - hw, x1: a.x + hw, y0: a.y - 8, y1: b.y }; } else seatBox[i] = null; }
      for (const it of seatItems) { it.scr = null; if (G.pick && G.pick.items.includes(it)) { it.scr = seatBox[it.i]; const sp = SEAT[it.i]; r.draw(W.ring, M4.T(sp.x, 0.012, sp.z), { tint: [1, 0.85, 0.35, G.hover === it ? 0.42 : 0.15 + 0.075 * Math.sin(time * 5)], emis: 1, noDepthWrite: true }); } }
      updateHover(); updatePanel(); syncPrompt();
      if (time - (G.hudT || 0) > 0.5) { G.hudT = time; const onl = Net.connected || Net.reconnecting, ms = Net.connected ? Net.ping : null, n = !onl && !Net.lobby ? 5 : Net.bars(ms), bars = $('bars'); bars.className = n >= 4 ? 'g' : n === 3 ? 'y' : 'r'; [...bars.children].forEach((e, i) => e.classList.toggle('on', i < n)); bars.title = Net.reconnecting ? 'Reconnecting...' : Net.connected ? (ms == null ? 'Connecting...' : ms + ' ms') : 'Local game'; }
      { const pb = (base, arr) => { const y1 = PB + Math.max(0.012, arr.length * CT), pts = []; for (const dx of [-0.055, 0.055]) for (const dz of [-0.08, 0.08]) for (const y of [PB, y1]) pts.push(projectToScreen(vp, [base[0] + dx, y, base[1] + dz], w, h)); if (pts.some((q) => !q)) return null; return { x0: Math.min(...pts.map((q) => q.x)) - 12, x1: Math.max(...pts.map((q) => q.x)) + 12, y0: Math.min(...pts.map((q) => q.y)) - 12, y1: Math.max(...pts.map((q) => q.y)) + 12 }; };
        const boxes = [[pb(DECK, G.deck), 'Draw pile', G.deck.length], [pb(DISC, G.discard), 'Discard pile', G.discard.length]]; let hp = null; IN.pileHover = -1;
        if (IN.last === 'mouse' && !(G.hover && G.hover.kind !== 'seat')) boxes.forEach(([b, nm, n], k) => { if (!hp && b && M.px >= b.x0 && M.px <= b.x1 && M.py >= b.y0 && M.py <= b.y1) { hp = { b, txt: `${nm}: ${n}` }; IN.pileHover = k; } });
        if (hp) G.hoverSeat = -1;
        if (IN.tapPile && time < IN.tapPile.until && !hp) { hp = { b: boxes[IN.tapPile.i][0], txt: `${boxes[IN.tapPile.i][1]}: ${boxes[IN.tapPile.i][2]}` }; IN.pileHover = IN.tapPile.i; }
        IN.boxes = boxes;
        const hs = G.hoverSeat, tip = $('tip');
        const pkh = G.pick && G.hover && G.hover.peekIdx != null && G.pick.items.includes(G.hover) ? G.hover.peekIdx : -1;
        if (pkh >= 0 && !(hs > 0)) { hp = { b: null, txt: ['1 · TOP of the draw pile (drawn first)', '2 · MIDDLE (drawn second)', '3 · BOTTOM (drawn last)'][pkh] }; }
        if (hs > 0 || hp) { const txt = hs > 0 ? NAME[hs] + allyLabel(hs) + (hs === G.pres ? ' · President' : hs === G.chan && G.nominated ? ' · Chancellor' : '') + (G.pick && G.pick.items.some((x) => x.kind === 'seat') && G.pres === 0 && !eligible(hs) && hs !== 0 && G.alive[hs] ? ' · term-limited' : '') : hp.txt; if (tip.textContent !== txt) tip.textContent = txt; tip.hidden = false; const b = hs > 0 ? seatBox[hs] : hp.b; const tx = IN.last === 'mouse' ? M.px + 16 : b ? (b.x0 + b.x1) / 2 : w / 2, ty = IN.last === 'mouse' ? M.py + 20 : b ? b.y0 - 26 : h / 2; tip.style.transform = `translate(${Math.round(tx)}px,${Math.round(ty)}px)`; } else tip.hidden = true; }
      if (!$('dbg').hidden) { fps += (1 / Math.max(dt, 1e-3) - fps) * 0.1; $('dbg').textContent = `fps ${fps.toFixed(0)}  ${canvas.width}x${canvas.height}\nplayers ${N}  round ${G.round}\npres ${NAME[G.pres]} chan ${NAME[G.chan]}\nL ${G.lib} F ${G.fas} tracker ${G.tracker}\ndeck ${G.deck.length} discard ${G.discard.length}\npick ${!!G.pick} hover ${G.hover && (G.hover.name || G.hover.type)}\nM held ${mHeld}  tweens ${tws.length}`; }
    }
    let last = performance.now();
    inGame = true; $('dbg').hidden = SY || !SET.dbg;
    const tick = (n) => { const dt = Math.min(0.1, (n - last) / 1000); last = n; frame(paused ? 0 : dt); requestAnimationFrame(tick); };
    assignRoles(); window.Duel = SY ? { VOICE, G, N, SY, win, proximity, panOf, SEAT, projectToScreen, acts, looks, ring, bots, cam, kill, toG, toL, choose: (x) => G.pick && humanPick(typeof x === 'string' ? G.pick.items.find((c) => c.name === x) : G.pick.items[x]) } : { VOICE, G, SEAT, win, gun, kill, power, killPower, POW, cards, pl, cam, bots, items, N, arms, choose: (x) => G.pick && humanPick(typeof x === 'string' ? G.pick.items.find((c) => c.name === x) : G.pick.items[x]) };
    requestAnimationFrame(tick);
    async function intro() {
      const el = $('intro'), rs = (ms) => new Promise((f) => setTimeout(f, ms)); G.roleFlash = 0;
      $('introimg').src = imgOf('r' + G.roles[0]); $('introtxt').innerHTML = roleHtml(); el.classList.add('on'); Sound.play('intro');
      await rs(1800); el.classList.add('show'); await rs(6200); el.classList.remove('show'); await rs(900); el.classList.remove('on'); await rs(1700);
    }
    if (opt.mp) { // multiplayer: the table returns to its lobby (the page reloads and resumes the same seat)
      G.toLobby = () => { if (G.leaving) return; G.leaving = true; try { sessionStorage.removeItem('shIn'); } catch (e) { /* ignore */ } clearInterval(G.endTimer); Net.send({ t: 'again', seed: SY ? SY.seed : undefined }); try { sessionStorage.setItem('shBack', JSON.stringify({ token: Net.token, url: Net.url, name: Net.name, code: Net.lobby && Net.lobby.code })); } catch (e) { /* ignore */ } setTimeout(() => { location.href = location.pathname; }, 150); };
      $('endmenu').hidden = false; $('endmenu').onclick = () => { G.leaving = true; try { sessionStorage.removeItem('shIn'); } catch (e) { /* ignore */ } clearInterval(G.endTimer); Net.send({ t: 'leave', final: true }); setTimeout(() => { location.href = location.pathname; }, 60); };
    }
    $('endbtn').onclick = () => { if (opt.mp && G.toLobby) G.toLobby(); else setTimeout(() => { location.href = location.pathname; }, 60); };
    (async () => { if (G.human && !opt.noIntro && !(SY && SY.log.length)) await intro(); for (;;) await round(); })();
  }

  /* ---------- menus ---------- */
  const menuEl = $('menu'), q = new URLSearchParams(location.search);
  let screen = '', stack = [], soundOn = false;
  const initSound = () => { if (!soundOn) { soundOn = true; Sound.init(); } Sound.setVol('master', SET.vol); };
  function show(sc, push = true) {
    if (push && screen) stack.push(screen); screen = sc; document.body.dataset.menu = sc;
    for (const e of menuEl.querySelectorAll('section')) e.hidden = e.dataset.s !== sc;
    for (const n of menuEl.querySelectorAll('.note')) n.textContent = '';
    const f = menuEl.querySelector(`section[data-s="${sc}"] button`); if (f) f.focus({ preventScroll: true });
  }
  const back = () => show(stack.pop() || 'main', false);
  function startGame(n, opt) { initSound(); menuOn = false; menuEl.classList.remove('on'); document.body.classList.add('ingame'); document.body.dataset.menu = ''; begin(n, opt); }
  function togglePause() {
    if (!inGame) return; paused = !paused;
    if (paused) { stack = []; screen = ''; menuEl.classList.add('on', 'ingame'); show('pause'); } else { menuEl.classList.remove('on', 'ingame'); document.body.dataset.menu = ''; }
  }
  const seg = (id) => { const b = menuEl.querySelector(`#${id} .sel`); return b ? b.dataset.v : null; };
  const stepVal = (id) => +menuEl.querySelector(`#${id} span`).textContent;
  const note = (t) => { for (const n of menuEl.querySelectorAll('section:not([hidden]) .note')) n.textContent = t; };
  const myName = () => $('mpName').value.trim() || 'Player' + (1 + Math.floor(Math.random() * 999));
  async function mpConnect() {
    const url = $('mpServer').value.trim() || Net.defaultUrl(); note('Connecting to ' + url + ' ...');
    try { await Net.connect(url, myName()); SET.srv = $('mpServer').value.trim(); SET.mp = 1; if ($('mpName').value.trim()) SET.mpName = $('mpName').value.trim(); saveSet(); note(''); return true; } catch (e) { note(`Could not reach the server (${e.message}). Host it with: cd server && npm install && npm start`); return false; }
  }
  let listTimer = null;
  async function mpList() { if (!(await mpConnect())) { renderLobbies([]); return; } Net.send({ t: 'list' }); clearInterval(listTimer); listTimer = setInterval(() => { if (screen === 'join' && Net.connected) Net.send({ t: 'list' }); else clearInterval(listTimer); }, 4000); }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function renderLobbies(list) {
    $('lobRows').innerHTML = list.length ? list.map((l) => `<button class="lobrow" data-join="${esc(l.code)}"><span>${esc(l.name)}</span><span>${esc(l.hostName)}</span><span>${l.count}/${l.max}</span><span>${l.turn ? l.turn + 's' : 'off'}</span></button>`).join('') : '<div class="empty">No public lobbies found.</div>';
  }
  let rjDismissed = false; const rjNoCode = () => { try { return localStorage.getItem('shRjNo'); } catch (e) { return null; } };
  const showRejoin = () => { const i = Net.rejoinInfo, b = $('rejoinBtn'); b.hidden = !i; if (i) b.textContent = `Rejoin game "${i.name}" (${i.code}, ${i.count} playing)`;
    const pr = $('rjp'); pr.hidden = !(i && !rjDismissed && !inGame && rjNoCode() !== i.code); if (i) pr.querySelector('.n').textContent = `"${i.name}" - ${i.count} playing`; };
  $('rjGo').onclick = async () => { $('rjp').hidden = true; await Mic.request(); Net.rejoin(); }; $('rjNo').onclick = () => { const i = Net.rejoinInfo; rjDismissed = true; $('rjp').hidden = true; if (i) { try { localStorage.setItem('shRjNo', i.code); } catch (e) { /* ignore */ } Net.send({ t: 'leave', final: true }); Net.rejoinInfo = null; $('rejoinBtn').hidden = true; } };
  Object.defineProperty(Net, 'look', { get: () => SET.look, configurable: true });
  Net.on('rejoin', showRejoin); Net.on('start', showRejoin);
  Net.on('lobbies', (m) => renderLobbies(m.list));
  Net.on('error', (m) => note(m.msg));
  const lobLog = (who, text) => { const d = document.createElement('div'); if (who) { const b = document.createElement('b'); b.textContent = who + ': '; d.append(b); } d.append(document.createTextNode(text)); $('lobLog').appendChild(d); $('lobLog').scrollTop = 1e6; };
  Net.on('lobby', (m) => {
    const L = m.lobby; if (inGame) return;
    if (screen !== 'lobby') { $('lobLog').textContent = ''; show('lobby'); }
    $('lobTitle').textContent = `${L.name}`; $('lobCode').textContent = L.code;
    $('lobInfo').textContent = `${L.pub ? 'Public' : 'Private'} · ${L.players.length}/${L.max} players · turn limit ${L.turn ? L.turn + 's' : 'off'}`;
    $('lobPlayers').innerHTML = L.players.map((p) => `<div>${esc(p.name)}${p.id === L.host ? ' <i>(host)</i>' : ''}${p.id === Net.id ? ' <i>(you)</i>' : ''}</div>`).join('');
    const host = L.host === Net.id; $('lobStart').hidden = !host; $('lobWait').hidden = host;
    if (window.VoiceNet) { const ids = L.players.filter((p) => p.id !== Net.id && p.online !== false).map((p) => p.id); if (VoiceNet.active) VoiceNet.sync(ids); else VoiceNet.start(Net, Mic.stream, Net.id, ids); } // voice works in the lobby too
  });
  const voiceText = () => { if (!window.VoiceNet) return ''; const st = VoiceNet.status().split(' '), mic = Mic.stream ? (Mic.on ? 'mic on' : 'mic muted') : 'NO MIC - you can hear others but they cannot hear you'; if (VoiceNet.audioState && VoiceNet.audioState() === 'suspended') return 'Voice: tap the screen once to turn on sound'; return st[0] === 'alone' ? `Voice: ${mic} · nobody else here yet` : st[0] === 'ok' ? `Voice: ${mic} · connected to ${st[1]}` : st[0] === 'failed' ? `Voice: ${mic} · could not connect to ${st[1]} player(s) - your networks may block direct audio (a TURN server is needed, see js/config.js)` : st[0] === 'connecting' ? `Voice: ${mic} · connecting...` : ''; };
  let diagTxt = ''; setInterval(() => { const vd = $('vdiag'); if (!window.VoiceNet || !VoiceNet.active || !VoiceNet.peers.size) { diagTxt = ''; if (vd) vd.textContent = ''; return; } const ps = [...VoiceNet.peers.values()], ok = ps.filter((p) => p.state === 'connected').length, bad = ps.filter((p) => p.state === 'failed' || p.pc.iceConnectionState === 'failed').length; diagTxt = `VC: ${ok} Linked | ${bad} Failed`; if (vd) vd.textContent = inGame ? diagTxt : ''; }, 1000);
  setInterval(() => { if (screen === 'lobby' && $('lobVoice')) $('lobVoice').textContent = voiceText() + (diagTxt ? ' · ' + diagTxt : ''); else if (inGame && window.VoiceNet && VoiceNet.active) { const e = $('micind'), st = VoiceNet.status().split(' '); if (Mic.stream) e.textContent = (Mic.on ? 'MIC ON' : 'MIC OFF') + (st[0] === 'ok' ? ' · ' + st[1] + ' VOICE' : st[0] === 'failed' ? ' · NO LINK' : ''); else e.textContent = 'NO MIC' + (st[0] === 'ok' ? ' · ' + st[1] + ' VOICE' : st[0] === 'failed' ? ' · NO LINK' : ''); } }, 800);
  Net.on('chat', (m) => { if (screen === 'lobby') lobLog(m.name, m.text); });
  Net.on('sys', (m) => { if (screen === 'lobby') lobLog('', '* ' + m.text); });
  Net.on('start', (m) => { if (inGame) return; try { sessionStorage.setItem('shIn', '1'); } catch (e) { /* ignore */ } const ids = m.ids || [], K = ids.length, mi = Math.max(0, ids.indexOf(Net.id)); startGame(Math.max(5, K), { mp: true, rejoin: !!m.rejoin, sync: { me: mi, K, gnames: m.names, gids: ids, seed: m.seed, log: m.log || [], looks: m.looks || [] } }); });
  Net.on('close', () => { if (screen === 'lobby') { if (window.VoiceNet) VoiceNet.stop(); stack = []; screen = ''; show('multi'); note('Disconnected from the server.'); } });
  $('lobIn').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { const t = $('lobIn').value.trim(); if (t) Net.send({ t: 'chat', text: t }); $('lobIn').value = ''; } });
  const acts = {
    startSingle: () => startGame(stepVal('stS'), { role: seg('segRole') }),
    startSpec: () => startGame(stepVal('stP'), { spectate: true }),
    gomulti: async () => { show('multi'); if (!Mic.stream) { note('Requesting microphone...'); const okm = await Mic.request(); note(okm ? 'Microphone ready. M toggles it in game.' : (Mic.err + ' - you can still play without voice.')); } try { await Net.connect($('mpServer').value.trim() || Net.defaultUrl(), myName()); } catch (e) { /* offline: Join/Host will explain */ } showRejoin(); },
    rejoin: async () => { if (!(await mpConnect())) return; if (!Net.rejoin()) note('Nothing to rejoin.'); },
    join: () => { show('join'); mpList(); },
    host: () => show('host'),
    create: async () => { if (!(await mpConnect())) return; Net.send({ t: 'create', name: $('lobName').value, pub: seg('segVis') !== 'Private', max: stepVal('stH'), turn: SET.turn }); },
    joinCode: async () => { const c = $('joinCode').value.trim(); if (!c) return note('Enter a lobby code first.'); if (!(await mpConnect())) return; Net.send({ t: 'join', code: c }); },
    refresh: () => mpList(),
    lobStart: () => { Net.send({ t: 'look', look: SET.look }); Net.send({ t: 'start' }); },
    lobLeave: () => { if (window.VoiceNet) VoiceNet.stop(); Net.send({ t: 'leave' }); stack = []; screen = ''; show('multi'); },
    resume: () => togglePause(), leave: () => { try { sessionStorage.removeItem('shIn'); } catch (e) { /* ignore */ } if (Net.lobby) { Net.send({ t: 'leave', final: true }); setTimeout(() => { location.href = location.pathname; }, 120); } else location.href = location.pathname; },
  };
  menuEl.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; initSound(); Sound.play('click');
    if (b.dataset.join) { acts.joinCode.call(null, $('joinCode').value = b.dataset.join); }
    else if (b.dataset.go) show(b.dataset.go); else if (b.hasAttribute('data-back')) back(); else if (b.dataset.act) acts[b.dataset.act]();
    else if (b.dataset.look) { const k = b.dataset.look; SET.look[k] = lv(k, b.dataset.v); saveSet(); syncLook(); }
    else if (b.dataset.d) { const st = b.parentElement, sp = st.querySelector('span'); sp.textContent = Math.max(+st.dataset.min, Math.min(+st.dataset.max, +sp.textContent + +b.dataset.d)); }
    else if (b.parentElement.classList.contains('seg')) { for (const x of b.parentElement.children) x.classList.toggle('sel', x === b); if (b.parentElement.id === 'segTurn') { SET.turn = b.dataset.v === 'off' ? 0 : +b.dataset.v; saveSet(); } }
  });
  const slider = (id, key, fmt, f) => { const el = $(id); el.value = SET[key]; const out = el.nextElementSibling; const upd = () => { SET[key] = +el.value; out.textContent = fmt(SET[key]); saveSet(); if (f) f(); }; el.addEventListener('input', upd); out.textContent = fmt(SET[key]); };
  slider('setVol', 'vol', (v) => Math.round(v * 100) + '%', () => { if (soundOn) Sound.setVol('master', SET.vol); });
  slider('setSens', 'sens', (v) => v.toFixed(2) + 'x');
  $('setDbg').checked = SET.dbg; $('setDbg').addEventListener('change', (e) => { SET.dbg = e.target.checked; saveSet(); if (inGame && !Net.lobby) $('dbg').hidden = !SET.dbg; });
  for (const b of menuEl.querySelectorAll('#segTurn button')) b.classList.toggle('sel', (SET.turn === 0 ? 'off' : String(SET.turn)) === b.dataset.v);
  if (window.SH_SERVER) { $('mpServerRow').hidden = true; $('mpServerRow').style.display = 'none'; SET.srv = ''; } // hosted version: the server is fixed in js/config.js
  $('mpServer').value = SET.srv || '';
  try { $('mpName').value = localStorage.getItem('shname') || ''; } catch (e) { /* ignore */ }
  $('mpName').addEventListener('input', () => { try { localStorage.setItem('shname', $('mpName').value); } catch (e) { /* ignore */ } });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (document.activeElement === $('chatin')) return; if (inGame) togglePause(); else if (screen !== 'main') back(); return; }
    if (!(menuOn || paused) || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    const els = [...menuEl.querySelectorAll('section:not([hidden]) button, section:not([hidden]) input')], i = els.indexOf(document.activeElement);
    if (document.activeElement && document.activeElement.type === 'range') return;
    e.preventDefault(); els[(i + (e.key === 'ArrowDown' ? 1 : els.length - 1) + els.length) % els.length].focus();
  });

  /* ---------- title-screen backdrop: a character sitting in a chair ---------- */
  let mtime = 0, mlast = performance.now();
  function menuFrame(nw) {
    if (!menuOn) return; requestAnimationFrame(menuFrame);
    const dt = Math.min(0.1, (nw - mlast) / 1000); mlast = nw; mtime += dt;
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.5); canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr); r.gl.viewport(0, 0, canvas.width, canvas.height);
    const custom = ['custom', 'cCos', 'cHat', 'cMust', 'cHair'].includes(screen), A = [0, 0.95, HZ + 0.26], th = (custom ? 0.2 : 0.6) + Math.sin(mtime * 0.25) * (custom ? 0.35 : 0.18), dist = custom ? 2.0 : 2.7;
    const eye = [A[0] + Math.sin(th) * dist, 1.35, A[2] - Math.cos(th) * dist * 0.9 - 0.2], d = [A[0] - eye[0], 0, A[2] - eye[2]], dl = Math.hypot(d[0], d[2]), rt = [-d[2] / dl, 0, d[0] / dl], off = custom ? 0 : -0.75 * (w > h ? 1 : 0.2);
    const tg = [A[0] + rt[0] * off, custom ? 0.85 : 0.8, A[2] + rt[2] * off];
    const vp_ = M4.mul(M4.persp(50 * Math.PI / 180, w / h, 0.1, 30), M4.lookAt(eye, tg, [0, 1, 0]));
    r.spot = [0, 0, 1, -2];
    r.frame(vp_, eye, [{ p: [eye[0] * 0.8, 2.2, eye[2] * 0.8 + 0.3], c: [4.6, 4.1, 3.4] }], [0.05, 0.05, 0.06], [0, 0, 0], 0.55);
    r.draw(floor, null, { tex: tex.floor, tint: [0.8, 0.8, 0.8, 1], spec: 0.05 }); r.draw(walls, null, { tex: tex.wall, tint: [0.7, 0.7, 0.7, 1] });
    const sm = M4.mul(M4.T(0, 0, A[2]), M4.RY(Math.PI));
    r.draw(W.chair, sm, { tint: [0.16, 0.12, 0.09, 1], spec: 0.15 }); r.draw(W.cushion, sm, { tint: [0.1, 0.08, 0.08, 1] });
    W.drawAvatar(lookFrom(SET.look), sm, mtime, { phase: 0.5, lookYaw: Math.sin(mtime * 0.3) * 0.25, lookPitch: 0.03 });
  }
  Mic.ui();
  { // touch layout: coarse pointers (or the first touch) switch on the select-then-confirm UI; portrait docks a board/status panel under the 3D view
    const mq = matchMedia('(pointer:coarse)'), lay = () => { document.body.classList.toggle('portrait', innerHeight > innerWidth * 1.05); if (mq.matches) document.body.classList.add('touchui'); };
    lay(); addEventListener('resize', lay); addEventListener('orientationchange', lay); addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { document.body.classList.add('touchui'); lay(); } }, { capture: true });
  }
  const buildSw = (id, key, pal) => { const el = $(id); pal.forEach(([nm, c], i) => { const b = document.createElement('button'); b.className = 'sw'; b.title = nm; b.dataset.look = key; b.dataset.v = i; b.style.background = `rgb(${c.map((v) => Math.round(Math.pow(v, 1 / 2.2) * 255)).join(',')})`; el.appendChild(b); }); };
  buildSw('swSuit', 'suit', SUITS); buildSw('swTie', 'tie', TIES); buildSw('swShirt', 'shirt', SHIRTS);
  const syncLook = () => { for (const b of menuEl.querySelectorAll('[data-look]')) { const k = b.dataset.look; b.classList.toggle('sel', SET.look[k] === lv(k, b.dataset.v)); } for (const b of menuEl.querySelectorAll('[data-opt]')) b.classList.toggle('sel', !!SET[b.dataset.opt]); menuEl.classList.toggle('hascos', SET.look.costume !== 'none'); const nm = { costume: () => (SET.look.costume === 'none' ? 'None' : Outfits.COSTUMES.find((c) => c.id === SET.look.costume).name), hat: () => Outfits.HATNAMES[SET.look.hat], hair: () => Outfits.HAIRNAMES[SET.look.hair], must: () => Outfits.MUSTNAMES[SET.look.must] }; for (const e of menuEl.querySelectorAll('[data-val]')) e.textContent = nm[e.dataset.val](); };
  /* tile pickers: a front-on painter's-algorithm icon of the real boxes */
  const icon = (kind, key) => {
    const list = Outfits.raw(kind, key), full = kind === 'costume', cv = document.createElement('canvas'), W = full ? 132 : 132, H = full ? 176 : 132; cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), y0 = full ? 0 : 1.42, y1 = full ? 2.3 : 2.3, sc = (full ? H - 8 : H) / (y1 - y0) * (full ? 1 : 0.9), cx = W / 2, by = full ? H - 2 : H * 0.98;
    g.imageSmoothingEnabled = false;
    const yy = (y) => by - (y - (full ? 0 : y0)) * sc - (full ? 0 : 0);
    for (const p of list.slice().sort((a, b) => (a.z + a.d / 2) - (b.z + b.d / 2))) { g.fillStyle = p.c; g.fillRect(cx + (p.x - p.w / 2) * sc, yy(p.y + p.h / 2), p.w * sc, p.h * sc); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1; g.strokeRect(cx + (p.x - p.w / 2) * sc + 0.5, yy(p.y + p.h / 2) + 0.5, p.w * sc - 1, p.h * sc - 1); }
    return cv;
  };
  const buildTiles = (id, key, kind, items) => { const el = $(id); items.forEach(([v, nm, sub]) => { const b = document.createElement('button'); b.className = 'tile' + (kind === 'costume' ? ' cos' : ''); b.dataset.look = key; b.dataset.v = v; b.appendChild(icon(kind, v)); b.insertAdjacentHTML('beforeend', `<span>${nm}</span>${sub ? `<em>${sub}</em>` : ''}`); el.appendChild(b); }); };
  buildTiles('tCos', 'costume', 'costume', [['none', 'No costume'], ...Outfits.COSTUMES.map((c) => [c.id, c.name, c.era])]);
  buildTiles('tHat', 'hat', 'hat', Outfits.HAT_KEYS.map((k) => [k, Outfits.HATNAMES[k]]));
  buildTiles('tHair', 'hair', 'hair', Outfits.HAIR_KEYS.map((k) => [k, Outfits.HAIRNAMES[k]]));
  buildTiles('tMust', 'must', 'must', Outfits.MUST_KEYS.map((k) => [k, Outfits.MUSTNAMES[k]]));
  Outfits.HAIRC.forEach(([nm, c], i) => { const b = document.createElement('button'); b.className = 'sw'; b.title = nm; b.dataset.look = 'hairCol'; b.dataset.v = i; b.style.background = c; $('swHair').appendChild(b); });
  syncLook();
  show('main', false); menuEl.classList.add('on');
  if (SET.mpName) $('mpName').value = SET.mpName; if (SET.srv) $('mpServer').value = SET.srv;
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => addEventListener(ev, () => { if (window.VoiceNet && VoiceNet.ctx && VoiceNet.ctx.state === 'suspended') VoiceNet.ctx.resume().catch(() => {}); }, { passive: true }));
  /* closing the tab while waiting in a lobby leaves it right away (in a started game the seat stays rejoinable) */
  addEventListener('pagehide', () => { if (!inGame && Net.lobby && window.VoiceNet) { try { Net.send({ t: 'leave', final: true }); Net.ws && Net.ws.close(1000); } catch (e) { /* ignore */ } } });
  const inGameFlag = () => { try { return sessionStorage.getItem('shIn') === '1'; } catch (e) { return false; } };
  const backTo = (() => { try { const v = sessionStorage.getItem('shBack'); sessionStorage.removeItem('shBack'); return v ? JSON.parse(v) : null; } catch (e) { return null; } })();
  if (backTo && backTo.token && !q.has('auto')) { Mic.request(); Net.connect(backTo.url, backTo.name).then(() => { const f = Net.on('resume-failed', () => { Net.off('resume-failed', f); if (backTo.code) Net.send({ t: 'join', code: backTo.code }); }); Net.send({ t: 'resume', token: backTo.token }); }, () => {}); } // back from a finished game: resume the seat, the lobby screen follows
  else if (inGameFlag() && !q.has('auto')) { /* refreshed during a multiplayer game: reconnect and just offer the rejoin prompt (top right); the old socket may take a moment to be released, so ask a few times */
    (async () => { for (let t = 0; t < 8 && !inGame && !Net.rejoinInfo; t++) { try { await Net.connect(SET.srv || Net.defaultUrl(), SET.mpName || myName()); } catch (e) { await new Promise((r) => setTimeout(r, 1500)); continue; } await new Promise((r) => setTimeout(r, 900)); } try { sessionStorage.removeItem('shIn'); } catch (e) { /* ignore */ } showRejoin(); })();
  }
  else if (SET.mp && !q.has('auto')) Net.connect(SET.srv || Net.defaultUrl(), SET.mpName || 'Player').then(showRejoin, () => {}); // quietly look for a game to rejoin
  if (q.has('auto')) startGame(Math.max(2, Math.min(10, +q.get('n') || 2)), { role: q.get('role') || 'R', spectate: q.has('spec'), noIntro: !q.has('intro') }); else requestAnimationFrame(menuFrame);
})();
