/* 3D room, table, boards, chairs and Mii-style avatars. */
'use strict';
const TABLE = { hx: 1.6, hz: 0.8, h: 0.76 };
const SKIN_TONES = ['#f2d0b0', '#e5b48c', '#c98e62', '#a06a44', '#74472b', '#4a2d1c'];
const HAIR_COLORS = ['#1c1410', '#4a2e1b', '#7a4a22', '#b88a44', '#d9c27a', '#9a2b1c', '#8a8a92', '#2a4f9c', '#7a2b8a', '#2c8a5c'];
const CLOTH_COLORS = ['#c9a24a', '#3f93b8', '#d8532b', '#2f7d56', '#7a2b8a', '#e8d6a8', '#2b2b30', '#8a8a92', '#5a3a22', '#a8324a', '#1d3a63', '#6b7a3a'];
const EYE_COLORS = ['#2a1a10', '#2c5b8a', '#2f6f46', '#5a4a1a', '#6a6a72'];
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const defaultLook = () => ({ body: 'std', skin: 1, hair: 1, hairStyle: 'short', shirt: 1, pants: 6, shoes: 8, hat: 'none', glasses: false, tie: 'none', face: 'smile', scale: 1 });

function randomLook(rnd = Math.random) {
  const pick = (a) => Math.floor(rnd() * a), of = (arr) => arr[pick(arr.length)];
  return { body: of(['slim', 'std', 'round']), skin: pick(SKIN_TONES.length), hair: pick(HAIR_COLORS.length), hairStyle: of(['short', 'short', 'long', 'bun', 'curly', 'bald']), shirt: pick(CLOTH_COLORS.length), pants: pick(CLOTH_COLORS.length), shoes: pick(CLOTH_COLORS.length), hat: of(['none', 'none', 'none', 'fedora', 'beret', 'tophat', 'flat']), glasses: rnd() < 0.3, tie: of(['none', 'none', 'tie', 'bow']), face: of(['smile', 'smile', 'grin', 'neutral', 'wow']), scale: 0.96 + rnd() * 0.08 };
}

function seatLayout(n) {
  const ox = TABLE.hx + 0.4, oz = TABLE.hz + 0.4, L = 4 * ox + 4 * oz;
  const pt = (s) => { s = ((s % L) + L) % L;
    if (s < ox) return [-s, oz]; s -= ox; // bottom, going left (clockwise seen from above)
    if (s < 2 * oz) return [-ox, oz - s]; s -= 2 * oz;
    if (s < 2 * ox) return [-ox + s, -oz]; s -= 2 * ox;
    if (s < 2 * oz) return [ox, -oz + s]; s -= 2 * oz;
    return [ox - s, oz]; };
  const out = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = pt(i * L / n);
    const tx = Math.max(-TABLE.hx, Math.min(TABLE.hx, x)), tz = Math.max(-TABLE.hz, Math.min(TABLE.hz, z));
    const dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz);
    out.push({ x, z, yaw: Math.atan2(dx, dz), tx, tz, dx: dx / d, dz: dz / d, dist: d });
  }
  return out;
}

class World {
  constructor(r) {
    this.r = r; this.parts = []; this.tex = {}; this.n = 0; this.seats = []; this.t = 0;
    this.looks = []; this.highlight = new Set(); this.boardSig = '';
    this.buildTextures(); this.buildRoom(); this.buildTable(); this.buildAvatarMeshes(); this.buildMisc();
  }
  T(cv, opt) { return this.r.texFromCanvas(cv, opt || { repeat: true }); }
  buildTextures() {
    const T = (k, cv, o) => (this.tex[k] = this.T(cv, o));
    T('floor', texWood('#6b4426', '#2a180c', 8)); T('wall', texWallpaper()); T('wain', texWood('#4a2e1b', '#1d1008', 8, false));
    T('felt', texFelt()); T('plaster', texPlaster()); T('table', texWood('#5b361c', '#25140a', 5, true));
    T('books', texBooks(), { repeat: false }); T('curtain', texCurtain()); T('window', texWindow(), { repeat: false }); T('clock', texClock(), { repeat: false });
    T('fabricG', texFabric('#8a2a32')); T('noise', texNoise()); T('woodDark', texWood('#3a2314', '#160b05', 4));
    for (const k of ['lib', 'fas', 'gold']) T('poster_' + k, texPoster(k), { repeat: false });
    this.cards = { L: policyCard('L'), F: policyCard('F') };
    T('partyL', partyCard('L'), { repeat: false }); T('partyF', partyCard('F'), { repeat: false }); T('cardL', this.cards.L, { repeat: false }); T('cardF', this.cards.F, { repeat: false }); T('back', cardBack(), { repeat: false });
    T('ja', voteCard(true), { repeat: false }); T('nein', voteCard(false), { repeat: false });
    T('pres', imgCanvas('pres'), { repeat: false }); T('chan', imgCanvas('chan'), { repeat: false });
    T('nom', placard('NOMINEE', PAL.gold, PAL.ink), { repeat: false }); T('dead', placard('EXECUTED', '#2b2b30', '#d8d0c0'), { repeat: false });
    this.boardCv = { lib: mkCanvas(2048, 728), fas: mkCanvas(2048, 728) };
    T('boardL', this.boardCv.lib, { repeat: false }); T('boardF', this.boardCv.fas, { repeat: false });
  }
  add(mb, tex, o = {}) { const p = Object.assign({ mesh: this.r.mesh(mb), tex, model: M4.ident() }, o); this.parts.push(p); return p; }
  buildRoom() {
    const W = 4, D = 3.5, H = 3.2, wd = [0.55, 0.45, 0.4];
    let mb = new MB(); mb.plane(0, 0, 0, 2 * W, 2 * D, [1, 1, 1], [4, 3.5]); this.add(mb, this.tex.floor, { spec: 0.15 });
        mb = new MB(); mb.plane(0, H, 0, 2 * W, 2 * D, [1, 1, 1], [3, 3]); this.ceiling = this.add(mb, this.tex.plaster, { hideOverhead: true });
    // walls: wallpaper upper, wood wainscot lower
    mb = new MB(); const wp = (cx, cz, nx, nz, w) => mb.wall(cx, 2.15, cz, w, 2.1, nx, nz, [1, 1, 1], [w / 1.0, 2.1 / 1.0]);
    wp(0, -D, 0, 1, 2 * W); wp(0, D, 0, -1, 2 * W); wp(-W, 0, 1, 0, 2 * D); wp(W, 0, -1, 0, 2 * D); this.add(mb, this.tex.wall);
    mb = new MB(); const wn = (cx, cz, nx, nz, w) => mb.wall(cx, 0.55, cz, w, 1.1, nx, nz, [1, 1, 1], [w / 1.2, 1]);
    wn(0, -D, 0, 1, 2 * W); wn(0, D, 0, -1, 2 * W); wn(-W, 0, 1, 0, 2 * D); wn(W, 0, -1, 0, 2 * D); this.add(mb, this.tex.wain);
    // trim: chair rail, base, crown
    mb = new MB(); const trim = (cx, cy, cz, w, d) => mb.box(cx, cy, cz, w, 0.07, d, [1, 1, 1], 0);
    for (const y of [1.1, 0.04, 3.12]) { const h = y === 1.1 ? 0.07 : 0.07; for (const [cx, cz, w, d] of [[0, -D + 0.03, 2 * W, 0.06], [0, D - 0.03, 2 * W, 0.06], [-W + 0.03, 0, 0.06, 2 * D], [W - 0.03, 0, 0.06, 2 * D]]) mb.box(cx, y, cz, w, h, d, [1, 1, 1], 0); }
    this.add(mb, this.tex.woodDark);
    // far wall: window with curtains, flanking posters
    mb = new MB(); mb.wall(0, 1.85, -D + 0.02, 1.3, 1.9, 0, 1, [1, 1, 1], [1, 1]); this.add(mb, this.tex.window, { emis: 0.55 });
    mb = new MB(); mb.box(0, 2.84, -D + 0.1, 1.9, 0.06, 0.08, [1, 1, 1], 0); mb.box(-0.95, 1.85, -D + 0.1, 0.08, 1.95, 0.08, [1, 1, 1], 0); mb.box(0.95, 1.85, -D + 0.1, 0.08, 1.95, 0.08, [1, 1, 1], 0); mb.box(0, 0.88, -D + 0.1, 1.4, 0.06, 0.16, [1, 1, 1], 0); this.add(mb, this.tex.woodDark);
    mb = new MB(); for (const sx of [-1, 1]) { mb.wall(sx * 1.0, 1.85, -D + 0.12, 0.5, 2.1, 0, 1, [1, 1, 1], [1, 1]); } this.add(mb, this.tex.curtain);
    mb = new MB(); mb.wall(-2.7, 1.9, -D + 0.02, 0.7, 1.05, 0, 1); this.add(mb, this.tex.poster_lib, { emis: 0.05 });
    mb = new MB(); mb.wall(2.7, 1.9, -D + 0.02, 0.7, 1.05, 0, 1); this.add(mb, this.tex.poster_fas, { emis: 0.05 });
    // bookshelves on right wall and left wall
    const shelf = (cx, cz, nx, nz, w) => {
      const frame = new MB(); const tx = -nz, tz = nx;
      frame.box(cx + nx * 0.17, 1.2, cz + nz * 0.17, Math.abs(tx) * w + Math.abs(nx) * 0.34, 2.4, Math.abs(tz) * w + Math.abs(nz) * 0.34, [1, 1, 1], 0);
      this.add(frame, this.tex.woodDark);
      const bk = new MB(); for (let row = 0; row < 3; row++) bk.wall(cx + nx * 0.345, 0.55 + row * 0.7, cz + nz * 0.345, w - 0.12, 0.62, nx, nz, [1, 1, 1], [1, 1]); this.add(bk, this.tex.books);
    };
    shelf(W - 0.0, -1.7, -1, 0, 1.9); shelf(W - 0.0, 1.5, -1, 0, 1.9); shelf(-W, -2.0, 1, 0, 1.5);
    // clock & posters on side walls and back wall
    mb = new MB(); mb.wall(W - 0.02, 2.6, 0, 0.5, 0.5, -1, 0); this.add(mb, this.tex.clock, { emis: 0.12 });
    mb = new MB(); mb.wall(-W + 0.02, 1.9, 0.3, 0.8, 1.2, 1, 0); this.add(mb, this.tex.poster_gold);
    mb = new MB(); mb.wall(-W + 0.02, 1.9, -1.0, 0.7, 1.05, 1, 0); this.add(mb, this.tex.poster_fas);
    mb = new MB(); mb.wall(-1.8, 1.9, D - 0.02, 0.8, 1.2, 0, -1); this.add(mb, this.tex.poster_lib);
    mb = new MB(); mb.wall(1.8, 1.9, D - 0.02, 0.8, 1.2, 0, -1); this.add(mb, this.tex.poster_gold);
    // sideboard + radio on left wall, armchair
    mb = new MB(); mb.box(-W + 0.3, 0.45, 1.8, 0.5, 0.9, 1.6, [1, 1, 1], 0); mb.box(-W + 0.28, 1.07, 1.8, 0.3, 0.26, 0.5, [0.6, 0.45, 0.3], 0); this.add(mb, this.tex.woodDark);
    mb = new MB(); mb.box(-W + 0.26, 1.07, 1.8, 0.04, 0.2, 0.4, [0.95, 0.8, 0.45], 0); this.add(mb, null, { emis: 0.18 });
    // sconces
    this.sconces = [[-W + 0.1, 2.25, -0.2], [W - 0.1, 2.25, 0.2], [0.0, 2.25, D - 0.1], [-2.5, 2.25, -D + 0.1], [2.5, 2.25, -D + 0.1]];
    mb = new MB(); for (const s of this.sconces) mb.sphere(s[0], s[1], s[2], 0.07, 6, [1, 0.85, 0.5]); this.add(mb, null, { emis: 1.0 });
    // floor lamp
    mb = new MB(); mb.cyl(3.4, 0, 1.5, 2.8, 0.02, 0.02, 6, [0.3, 0.22, 0.12]); mb.cyl(3.4, 0, 0.04, 2.8, 0.18, 0.18, 12, [0.3, 0.22, 0.12]); this.add(mb, null);
    mb = new MB(); mb.cyl(3.4, 1.45, 1.8, 2.8, 0.2, 0.12, 12, [1, 0.88, 0.6], false); this.add(mb, null, { emis: 0.8 });
  }
  buildTable() {
    const h = TABLE.h;
    let mb = new MB(); mb.box(0, h - 0.04, 0, 2 * TABLE.hx, 0.08, 2 * TABLE.hz, [1, 1, 1], 0.7); this.add(mb, this.tex.table, { spec: 0.25 });
    mb = new MB(); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.box(sx * (TABLE.hx - 0.14), (h - 0.08) / 2, sz * (TABLE.hz - 0.12), 0.11, h - 0.08, 0.11, [1, 1, 1], 0.7);
    mb.box(0, h - 0.13, 0, 2 * TABLE.hx - 0.4, 0.1, 2 * TABLE.hz - 0.35, [1, 1, 1], 0.7); this.add(mb, this.tex.table);
    mb = new MB(); mb.plane(0, h + 0.003, 0, 2 * TABLE.hx - 0.3, 2 * TABLE.hz - 0.25, [1, 1, 1], [7, 3.5]); this.add(mb, this.tex.felt);
    // boards
    const bq = (cx, cz) => { const m = new MB(); m.plane(cx, h + 0.013, cz, 1.5, 0.533, [1, 1, 1], [1, 1]); return m; };
    this.add(bq(-0.2, -0.31), this.tex.boardF, { emis: 0.3, spec: 0 }); this.add(bq(-0.2, 0.26), this.tex.boardL, { emis: 0.3, spec: 0 });
    mb = new MB(); mb.box(-0.2, h + 0.004, -0.31, 1.54, 0.01, 0.573, [0.12, 0.08, 0.05], 0); mb.box(-0.2, h + 0.004, 0.26, 1.54, 0.01, 0.573, [0.12, 0.08, 0.05], 0); this.add(mb, null);
    // hanging lamp
    mb = new MB(); mb.box(0, 2.7, 0, 0.015, 1.0, 0.015, [0.1, 0.1, 0.1], 0); this.lampCord = this.add(mb, null, { hideOverhead: true });
    mb = new MB(); mb.cyl(0, 1.95, 2.2, 0, 0.4, 0.09, 20, [0.18, 0.4, 0.3], true); this.lampShade = this.add(mb, null, { hideOverhead: true, spec: 0.4 });
    mb = new MB(); mb.sphere(0, 1.92, 0, 0.09, 8, [1, 0.9, 0.6]); this.add(mb, null, { emis: 1.0, hideOverhead: true });
  }
  buildMisc() {
    const r = this.r;
    const tri = (m, pts, z) => { for (const [x, y] of pts) m.vert([x, y, z], [0, 0, 1], [0, 0], [1, 1, 1]); };
    this.av.vshirt = r.mesh((() => { const m = new MB(); tri(m, [[-0.075, 0.425], [0.075, 0.425], [0, 0.2]], 0.128); return m; })());
    this.av.kite = r.mesh((() => { const m = new MB(); const k = [[-0.02, 0.405], [0.02, 0.405], [0.014, 0.37], [-0.014, 0.37]], d = [[-0.014, 0.37], [0.014, 0.37], [0.036, 0.3], [0, 0.17], [-0.036, 0.3]];
      tri(m, [k[0], k[1], k[2], k[0], k[2], k[3]], 0.1315); tri(m, [d[0], d[1], d[2], d[0], d[2], d[4], d[4], d[2], d[3]], 0.1315); return m; })());
    this.card = r.mesh(new MB().plane(0, 0, 0, 1, 1, [1, 1, 1], [1, 1]));
    this.cardEdge = r.mesh(new MB().box(0, 0.5, 0, 1, 1, 1, [0.92, 0.86, 0.7], 0));
    this.ring = r.mesh(new MB().cyl(0, 0, 0.02, 0, 0.55, 0.55, 28, [1, 1, 1], true));
    this.ringHole = r.mesh(new MB().cyl(0, -0.005, 0.03, 0, 0.44, 0.44, 28, [0, 0, 0], true));
    // chair
    const c = new MB(), wood = [0.36, 0.22, 0.12], cush = [1, 1, 1];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.box(sx * 0.2, 0.23, sz * 0.19, 0.045, 0.46, 0.045, wood, 0);
    c.box(0, 0.48, 0, 0.5, 0.045, 0.46, wood, 0);
    for (const sx of [-1, 1]) c.box(sx * 0.2, 0.78, -0.21, 0.04, 0.56, 0.04, wood, 0);
    c.box(0, 0.84, -0.22, 0.44, 0.3, 0.035, wood, 0); c.box(0, 0.98, -0.22, 0.46, 0.04, 0.045, wood, 0);
    this.chair = r.mesh(c); const cu = new MB(); cu.box(0, 0.51, 0.0, 0.44, 0.03, 0.4, [1, 1, 1], 0.5); cu.box(0, 0.84, -0.195, 0.36, 0.22, 0.02, [1, 1, 1], 0.5); this.cushion = r.mesh(cu);
    // dust motes
    this.motes = Array.from({ length: 50 }, () => ({ p: [(Math.random() - 0.5) * 3.5, 0.9 + Math.random() * 1.2, (Math.random() - 0.5) * 3], v: Math.random() * 6 }));
    this.mote = r.mesh(new MB().sphere(0, 0, 0, 0.006, 3, [1, 0.95, 0.8]));
  }

  /* ---- avatars (Mii-style, built procedurally from spheres & capsules) ---- */
  buildAvatarMeshes() {
    const r = this.r, W = [1, 1, 1], mk = (f) => { const m = new MB(); f(m); return r.mesh(m); };
    const sph = (m, x, y, z, rx, ry, rz, seg = 10) => { const s = new MB().sphere(0, 0, 0, 1, seg, W); s.transform(M4.mul(M4.T(x, y, z), M4.S(rx, ry, rz))); m.d.push(...s.d); };
    const cap = (m, thF, thB, rad, cy, n = 16) => { // hair cap: sphere section, shorter at the front (forehead) than the back
      const P = (a, b) => { const ph = b / n * Math.PI * 2, f = (1 + Math.cos(ph)) / 2, th = a / n * (thB + (thF - thB) * f * f); const nn = [Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)]; return { p: [nn[0] * rad, cy + nn[1] * rad, nn[2] * rad], n: nn }; };
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), D = P(i, j + 1); for (const t of [[A, B, C], [A, C, D]]) for (const v of t) m.vert(v.p, v.n, [0, 0], W); }
    };
    const HC = 0.66, HR = 0.17; this.HC = HC;
    this.builds = { slim: { rb: 0.14, rt: 0.13, sw: 0.16 }, std: { rb: 0.165, rt: 0.15, sw: 0.185 }, round: { rb: 0.2, rt: 0.17, sw: 0.215 } };
    const A = (this.av = { torso: {}, hips: {}, tie: {}, bow: {}, hair: {}, mouth: {} });
    for (const k in this.builds) {
      const { rb, rt } = this.builds[k];
      A.torso[k] = mk((m) => { m.cyl(0, 0.0, 0.36, 0, rb, rt, 16, W, false); sph(m, 0, 0.36, 0, rt, rt * 0.62, rt * 0.9, 12); if (k === 'round') sph(m, 0, 0.14, 0.05, rb * 0.95, rb * 0.95, rb * 0.95, 12); });
      A.hips[k] = mk((m) => sph(m, 0, 0.0, 0, rb * 1.03, rb * 0.85, rb * 1.0, 12));
      const fz = rb + (k === 'round' ? 0.045 : 0.0) + 0.012;
      A.tie[k] = mk((m) => { m.box(0, 0.22, fz, 0.045, 0.2, 0.01, W, 0); m.box(0, 0.335, fz - 0.002, 0.052, 0.04, 0.016, W, 0); });
      A.bow[k] = mk((m) => { m.box(-0.035, 0.345, rt * 0.93, 0.055, 0.04, 0.016, W, 0); m.box(0.035, 0.345, rt * 0.93, 0.055, 0.04, 0.016, W, 0); m.box(0, 0.345, rt * 0.93 + 0.004, 0.02, 0.026, 0.02, W, 0); });
    }
    A.neck = mk((m) => m.cyl(0, 0.34, 0.52, 0, 0.05, 0.05, 10, W, false));
    A.head = mk((m) => sph(m, 0, HC, 0, HR, HR * 0.97, HR * 0.97, 18));
    // hair styles
    A.hair.short = mk((m) => cap(m, 0.95, 1.85, 0.178, HC));
    A.hair.long = mk((m) => { cap(m, 0.95, 2.35, 0.178, HC); sph(m, 0, 0.5, -0.085, 0.165, 0.27, 0.1, 10); });
    A.hair.bun = mk((m) => { cap(m, 0.9, 1.9, 0.178, HC); sph(m, 0, 0.87, -0.04, 0.075, 0.075, 0.075, 10); });
    A.hair.curly = mk((m) => { cap(m, 0.85, 1.7, 0.172, HC); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; sph(m, Math.sin(a) * 0.145, 0.735 + (Math.cos(a) < -0.3 ? -0.06 : 0), Math.cos(a) * 0.14 - 0.01, 0.065, 0.065, 0.065, 7); } for (let i = 0; i < 4; i++) sph(m, Math.sin(i * 1.6) * 0.06, 0.83, Math.cos(i * 1.6) * 0.06 - 0.02, 0.07, 0.07, 0.07, 7); });
    // face
    const fz = (x, y) => Math.sqrt(Math.max(0.0001, HR * HR * 0.94 - x * x - (y - HC) * (y - HC)));
    A.eyes = mk((m) => { for (const sx of [-1, 1]) sph(m, sx * 0.064, 0.672, fz(0.064, 0.672) - 0.004, 0.0165, 0.03, 0.01, 8); });
    A.eyeHi = mk((m) => { for (const sx of [-1, 1]) sph(m, sx * 0.06, 0.684, fz(0.06, 0.684) + 0.002, 0.0055, 0.0085, 0.004, 5); });
    A.brows = mk((m) => { for (const sx of [-1, 1]) m.box(sx * 0.064, 0.718, fz(0.064, 0.718), 0.056, 0.015, 0.01, W, 0); });
    A.nose = mk((m) => sph(m, 0, 0.642, 0.168, 0.017, 0.014, 0.013, 8));
    A.ears = mk((m) => { for (const sx of [-1, 1]) sph(m, sx * (HR * 0.985), 0.655, 0.0, 0.028, 0.04, 0.026, 8); });
    const arc = (curve, w) => mk((m) => { for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * w, y = 0.603 + curve * (x / (w / 2)) ** 2; m.box(x, y, fz(x, y) + 0.001, w / 8 + 0.004, 0.008, 0.006, W, 0); } });
    A.mouth.smile = arc(0.016, 0.08); A.mouth.neutral = arc(0, 0.06); A.mouth.grin = mk((m) => { sph(m, 0, 0.606, fz(0, 0.606) - 0.002, 0.036, 0.02, 0.008, 8); });
    A.mouth.wow = mk((m) => sph(m, 0, 0.603, fz(0, 0.603) - 0.001, 0.014, 0.018, 0.008, 8));
    A.teeth = mk((m) => m.box(0, 0.614, fz(0, 0.614) + 0.004, 0.056, 0.01, 0.005, W, 0));
    // hats & glasses (head space)
    A.fedoraB = mk((m) => { m.cyl(0, 0.795, 0.807, 0, 0.235, 0.235, 22, W); m.cyl(0, 0.80, 0.915, 0, 0.12, 0.105, 16, W); }); A.fedoraBand = mk((m) => m.cyl(0, 0.806, 0.83, 0, 0.123, 0.123, 16, W, false));
    A.topB = mk((m) => { m.cyl(0, 0.795, 0.807, 0, 0.2, 0.2, 22, W); m.cyl(0, 0.80, 1.02, 0, 0.115, 0.115, 16, W); }); A.topBand = mk((m) => m.cyl(0, 0.81, 0.84, 0, 0.118, 0.118, 16, W, false));
    A.beret = mk((m) => { m.cyl(0.02, 0.79, 0.835, 0.01, 0.2, 0.19, 22, W); m.cyl(0.02, 0.835, 0.87, 0.01, 0.19, 0.06, 22, W); sph(m, 0.02, 0.885, 0.01, 0.014, 0.02, 0.014, 6); });
    A.flat = mk((m) => { m.cyl(0, 0.79, 0.85, 0, 0.19, 0.17, 22, W); m.box(0, 0.795, 0.2, 0.21, 0.014, 0.1, W, 0); });
    A.glasses = mk((m) => { for (const sx of [-1, 1]) { const x = sx * 0.062, z = 0.172; m.box(x, 0.699, z, 0.08, 0.007, 0.008, W, 0); m.box(x, 0.645, z, 0.08, 0.007, 0.008, W, 0); m.box(x - 0.04, 0.672, z, 0.007, 0.061, 0.008, W, 0); m.box(x + 0.04, 0.672, z, 0.007, 0.061, 0.008, W, 0); m.box(sx * 0.172, 0.678, 0.085, 0.006, 0.006, 0.17, W, 0); } m.box(0, 0.683, 0.172, 0.04, 0.007, 0.008, W, 0); });
    A.lens = mk((m) => { for (const sx of [-1, 1]) m.box(sx * 0.062, 0.672, 0.171, 0.074, 0.054, 0.002, W, 0); });
    // limbs & misc primitives
    A.seg = mk((m) => m.cyl(0, 0, 1, 0, 1, 1, 10, W, false)); A.ball = mk((m) => m.sphere(0, 0, 0, 1, 8, W)); A.bbox = mk((m) => m.box(0, 0, 0, 1, 1, 1, W, 0)); A.bseg = mk((m) => m.box(0, 0.5, 0, 1, 1, 1, W, 0));
    // held cards: one quad facing the holder (-z), one facing the table (+z), unit size
    A.cardFront = mk((m) => m.quad([0.5, -0.5, 0], [-0.5, -0.5, 0], [-0.5, 0.5, 0], [0.5, 0.5, 0], [0, 0, -1], [0, 0, 1, 1], W));
    A.cardBack = mk((m) => m.quad([-0.5, -0.5, 0.002], [0.5, -0.5, 0.002], [0.5, 0.5, 0.002], [-0.5, 0.5, 0.002], [0, 0, 1], [0, 0, 1, 1], W));
  }
  /* 2-bone IK in avatar space: returns elbow & hand */
  ik(S, T, a, b, pole) {
    const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], d = sub(T, S); let L = Math.hypot(d[0], d[1], d[2]); const reach = a + b - 0.002; if (L > reach) L = reach; if (L < 0.05) L = 0.05;
    const dn = (() => { const l = Math.hypot(d[0], d[1], d[2]) || 1; return [d[0] / l, d[1] / l, d[2] / l]; })();
    const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(a * a - x * x, 0));
    const dp = pole[0] * dn[0] + pole[1] * dn[1] + pole[2] * dn[2]; let pp = [pole[0] - dn[0] * dp, pole[1] - dn[1] * dp, pole[2] - dn[2] * dp]; const pl = Math.hypot(pp[0], pp[1], pp[2]) || 1; pp = pp.map((v) => v / pl);
    return { E: [S[0] + dn[0] * x + pp[0] * h, S[1] + dn[1] * x + pp[1] * h, S[2] + dn[2] * x + pp[2] * h], H: [S[0] + dn[0] * L, S[1] + dn[1] * L, S[2] + dn[2] * L] };
  }
  /* rotation-driven arm: ang = [shoulder pitch (0 = hanging, PI/2 = forward), shoulder yaw, elbow flex]. Rigid segments, no stretching. */
  armFK(S, sd, ang) {
    const [p, y, el] = ang, A = 0.21, B = 0.22, pole = [sd * 0.5, -1, -0.15];
    const u = [Math.sin(y) * Math.sin(p), -Math.cos(p), Math.cos(y) * Math.sin(p)];
    let a = [u[1] * pole[2] - u[2] * pole[1], u[2] * pole[0] - u[0] * pole[2], u[0] * pole[1] - u[1] * pole[0]]; const al = Math.hypot(a[0], a[1], a[2]) || 1; a = a.map((v) => v / al);
    const c = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]], ce = Math.cos(el), se = Math.sin(el);
    const f = [u[0] * ce + c[0] * se, u[1] * ce + c[1] * se, u[2] * ce + c[2] * se];
    const E = [S[0] + u[0] * A, S[1] + u[1] * A, S[2] + u[2] * A];
    return { E, H: [E[0] + f[0] * B, E[1] + f[1] * B, E[2] + f[2] * B] };
  }
  /* angles that put the hand at (or as near as the arm can reach to) target T */
  armSolve(S, sd, T) {
    const { E, H } = this.ik(S, T, 0.21, 0.22, [sd * 0.5, -1, -0.15]), n = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    const u = n([E[0] - S[0], E[1] - S[1], E[2] - S[2]]), f = n([H[0] - E[0], H[1] - E[1], H[2] - E[2]]), pole = [sd * 0.5, -1, -0.15];
    const a = n([u[1] * pole[2] - u[2] * pole[1], u[2] * pole[0] - u[0] * pole[2], u[0] * pole[1] - u[1] * pole[0]]);
    const c = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]];
    return [Math.acos(Math.max(-1, Math.min(1, -u[1]))), Math.atan2(u[0], u[2]), Math.atan2(c[0] * a[0] + c[1] * a[1] + c[2] * a[2], u[0] * f[0] + u[1] * f[1] + u[2] * f[2])];
  }
  limbM(base, P0, P1, rad) {
    const Y = [P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]], L = Math.hypot(Y[0], Y[1], Y[2]) || 1e-4, yn = Y.map((v) => v / L);
    let ref = Math.abs(yn[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    let X = [yn[1] * ref[2] - yn[2] * ref[1], yn[2] * ref[0] - yn[0] * ref[2], yn[0] * ref[1] - yn[1] * ref[0]]; const xl = Math.hypot(X[0], X[1], X[2]); X = X.map((v) => v / xl);
    const Z = [X[1] * yn[2] - X[2] * yn[1], X[2] * yn[0] - X[0] * yn[2], X[0] * yn[1] - X[1] * yn[0]];
    const m = new Float32Array([X[0] * rad, X[1] * rad, X[2] * rad, 0, Y[0], Y[1], Y[2], 0, Z[0] * rad, Z[1] * rad, Z[2] * rad, 0, P0[0], P0[1], P0[2], 1]);
    return M4.mul(base, m);
  }
  /* Draw a seated Mii-style avatar. o: {speaking, lookYaw, lookPitch, hideHead, hold:{cards}, holdY, phase} */
  drawAvatar(look, seatM, t, o = {}) {
    const r = this.r, A = this.av, sc = look.scale || 1, bk = this.builds[look.body] ? look.body : 'std', B = this.builds[bk], ph = o.phase || 0;
    const skin = rgb(SKIN_TONES[look.skin]), shirt = rgb(CLOTH_COLORS[look.shirt]), pants = rgb(CLOTH_COLORS[look.pants]), shoes = rgb(CLOTH_COLORS[look.shoes]), hair = rgb(HAIR_COLORS[look.hair]);
    const suit = !!look.suit, K = look.suitCol || [0.075, 0.075, 0.085];
    const d = (mesh, M, c, ex) => o.flat ? r.draw(mesh, M, { tint: [o.flat[0], o.flat[1], o.flat[2], 1], emis: 1, noDepthWrite: true }) : r.draw(mesh, M, Object.assign({ tint: [c[0], c[1], c[2], 1], spec: suit && c.dark ? 0.12 : 0.12 }, ex));
    if (suit) { for (const k of ['shirt', 'pants', 'shoes', 'hair']) { const v = k === 'shirt' ? shirt : k === 'pants' ? pants : k === 'shoes' ? shoes : hair; v[0] = K[0]; v[1] = K[1]; v[2] = K[2]; v.dark = true; } }
    const fit = look.fit;
    if (fit && fit.coat) { shirt.splice(0, 3, ...fit.coat); pants.splice(0, 3, ...fit.pants); shoes.splice(0, 3, ...fit.shoes); }
    const base = M4.mul(seatM, M4.mul(M4.S(sc), M4.T(0, 0.58 / sc, -0.02)));
    if (o.out) o.out.base = base;
    const sl = (o.slump || 0) - (o.kick || 0) * 0.9, ubase = Math.abs(sl) > 0.001 ? M4.mul(base, M4.RX(sl)) : base;
    const bob = Math.sin(t * 1.5 + ph) * 0.004 * (1 - Math.min(1, sl));
    const bm = M4.mul(base, M4.T(0, bob, 0)), ubm = M4.mul(ubase, M4.T(0, bob, 0));
    let cur = ubase;
    const BL = !!look.blocky, blk = [0.09, 0.09, 0.1]; blk.dark = true;
    if (BL) { skin.splice(0, 3, ...blk); skin.dark = true; }
    if (BL && o.hideHead) { /* own body is invisible in first person */ } else if (BL) { d(A.bbox, M4.mul(ubm, M4.mul(M4.T(0, 0.2, 0), M4.S(0.44, 0.44, 0.25))), shirt); d(A.bbox, M4.mul(bm, M4.mul(M4.T(0, -0.04, 0), M4.S(0.42, 0.14, 0.25))), pants); if (!(fit && fit.ownShirt)) { d(A.vshirt, ubm, look.shirtCol || [0.92, 0.92, 0.9], { spec: 0.1 }); d(A.kite, ubm, look.tieCol || [0.7, 0.08, 0.08], { spec: 0.1 }); }
      if (fit) for (const p of fit.torso) d(A.bbox, M4.mul(ubm, M4.mul(M4.T(p.t[0], p.t[1], p.t[2]), M4.S(p.s[0], p.s[1], p.s[2]))), p.c); }
    else { d(A.torso[bk], ubm, shirt); d(A.hips[bk], bm, pants); d(A.neck, ubm, skin); }
    const ball = (P, rad, c) => BL ? d(A.bbox, M4.mul(cur, M4.mul(M4.T(P[0], P[1], P[2]), M4.S(rad * 1.7))), c) : d(A.ball, M4.mul(cur, M4.mul(M4.T(P[0], P[1], P[2]), M4.S(rad))), c);
    const seg = (P0, P1, rad, c) => BL ? d(A.bseg, this.limbM(cur, P0, P1, rad * 1.15), c) : d(A.seg, this.limbM(cur, P0, P1, rad), c);
    // arms
    const holding = !!o.hold, sp = o.speaking ? 1 : 0;
    for (const sd of [1, -1]) {
      const S = [sd * (BL ? 0.31 : B.sw), BL ? 0.36 : 0.33, 0]; let T = [sd * 0.15, 0.218, 0.37 + Math.sin(t * 0.7 + ph) * 0.006];
      if (o.handT && o.handT[sd]) T = o.handT[sd];
      else if (holding) T = [sd * 0.062, o.holdY || 0.43, 0.3];
      else if (sl > 0.5) T = [sd * 0.2, 0.3, 0.1];
      else if (sp && (sd === 1 || Math.sin(t * 0.8 + ph) > 0.6)) { const w = Math.sin(t * 5.5 + ph); T = [sd * 0.17 + sd * 0.03 * w, 0.34 + 0.05 * w, 0.3 + 0.05 * Math.sin(t * 3.1 + ph)]; }
      const { E, H } = (o.armA && o.armA[sd]) ? this.armFK(S, sd, o.armA[sd]) : this.ik(S, T, 0.21, 0.22, [sd * 0.5, -1, -0.15]);
      if (o.out) { (o.out.hand = o.out.hand || {})[sd] = H; (o.out.elbow = o.out.elbow || {})[sd] = E; }
      if (BL) { ball(S, 0.085, shirt); seg(S, E, o.hideHead ? 0.06 : 0.085, shirt); ball(E, 0.08, shirt); seg(E, H, o.hideHead ? 0.06 : 0.085, shirt); ball(H, 0.07, skin); } else { ball(S, 0.052, shirt); seg(S, E, 0.045, shirt); ball(E, 0.044, skin); seg(E, H, 0.038, skin); ball(H, 0.052, skin); }
    }
    // legs (seated)
    cur = base;
    for (const sd of [1, -1]) {
      const hip = [sd * 0.085, 0.0, 0.02], knee = [sd * 0.095, 0.02, 0.37], ank = [sd * 0.095, -0.49, 0.41];
      seg(hip, knee, 0.075, pants); ball(knee, 0.075, pants); seg(knee, ank, 0.062, pants);
      d(BL ? A.bbox : A.ball, M4.mul(base, M4.mul(M4.T(ank[0], ank[1] - 0.045, ank[2] + 0.045), BL ? M4.S(0.12, 0.09, 0.24) : M4.S(0.07, 0.048, 0.12))), shoes);
    }
    // held cards
    if (holding) {
      const cs = o.hold.cards, n = cs.length, hy = o.holdY || 0.43, texOf = { L: 'cardL', F: 'cardF', PL: 'partyL', PF: 'partyF' };
      for (let k = 0; k < n; k++) {
        const ap = o.appear === undefined ? 1 : o.appear, ang = (k - (n - 1) / 2) * 0.2 * (0.3 + 0.7 * ap) + Math.sin(t * 1.7 + k * 2 + ph) * 0.012, M = M4.mul(base, M4.mul(M4.T(0, hy + 0.045 - (1 - ap) * 0.18, 0.325 - k * 0.004 - (1 - ap) * 0.12), M4.mul(M4.RX(-0.25), M4.mul(M4.RZ(-ang), M4.S(0.105 * (0.2 + 0.8 * ap), 0.157 * (0.2 + 0.8 * ap), 1)))));
        r.draw(A.cardFront, M, { tex: this.tex[texOf[cs[k]] || 'back'], emis: 0.25 }); r.draw(A.cardBack, M, { tex: this.tex.back, emis: 0.15 });
      }
    }
    if (o.hideHead) return;
    // head
    const rt = o.react || 0, rk = Math.max(0, 1 - Math.abs(rt) / 1.4), rs = Math.sin(Math.abs(rt) * 11) * rk * 0.16;
    const idle = Math.sin(t * 0.45 + ph) * 0.07 + Math.sin(t * 0.17 + ph * 2) * 0.05;
    const yawA = (o.lookYaw || 0) + idle * (o.lookYaw ? 0.3 : 1) + (o.shake ? rs : 0);
    const pitA = (o.lookPitch || 0) + (sp ? Math.sin(t * 8 + ph) * 0.04 : 0) + Math.sin(t * 0.6 + ph) * 0.015 + (o.nod ? Math.abs(rs) : 0) + sl * 0.6;
    let headM = M4.mul(M4.mul(ubase, M4.about(M4.mul(M4.RY(yawA), M4.RX(pitA)), [0, 0.5, 0])), M4.about(M4.S(BL ? 1 : 1.2), [0, 0.6, 0]));
    if (BL) headM = M4.mul(headM, M4.T(0, -0.11, 0));
    const bph = (t * 0.33 + ph * 0.37) % 1, blink = bph > 0.955 || sl > 0.3;
    const blinkM = M4.mul(headM, M4.about(M4.S(1, 0.12, 1), [0, 0.672, 0]));
    if (BL) d(A.bbox, M4.mul(headM, M4.mul(M4.T(0, 0.675, 0), M4.S(0.26, 0.26, 0.26))), [0.62, 0.63, 0.66], { spec: 0.1 });
    if (!BL) { d(A.head, headM, skin, { spec: 0.08 }); d(A.ears, headM, skin, { spec: 0.08 });
    if (look.hairStyle !== 'bald' && A.hair[look.hairStyle]) d(A.hair[look.hairStyle], headM, hair, { spec: 0.25 });
    d(A.eyes, blink ? blinkM : headM, [0.05, 0.045, 0.06], { spec: 0.4 }); if (!blink) d(A.eyeHi, headM, [1, 1, 1], { emis: 0.6 });
    d(A.brows, headM, hair.map((v) => v * 0.7)); d(A.nose, headM, skin.map((v) => v * 0.9));
    const open = sp && Math.sin(t * 13 + ph) > 0, mt = open ? A.mouth.wow : (A.mouth[look.face] || A.mouth.smile);
    d(mt, headM, [0.5, 0.13, 0.14]); if (look.face === 'grin') d(A.teeth, headM, [1, 1, 1]);
    }
    const hat = look.hat;
    if (BL && fit) { for (const p of fit.head) d(A.bbox, M4.mul(headM, M4.mul(M4.T(p.t[0], p.t[1], p.t[2]), M4.S(p.s[0], p.s[1], p.s[2]))), p.c); }
    else if (BL && hat === 'fedora') { const hc = K.map((v) => v * 0.95); hc.dark = true; d(A.bbox, M4.mul(headM, M4.mul(M4.T(0, 0.82, 0), M4.S(0.36, 0.025, 0.36))), hc); d(A.bbox, M4.mul(headM, M4.mul(M4.T(0, 0.865, 0), M4.S(0.25, 0.07, 0.25))), hc); d(A.bbox, M4.mul(headM, M4.mul(M4.T(0, 0.838, 0), M4.S(0.255, 0.018, 0.255))), [0.36, 0.38, 0.3]); }
    else if (hat === 'fedora') { const fc = suit ? K : [0.32, 0.25, 0.18]; fc.dark = suit; d(A.fedoraB, headM, fc); d(A.fedoraBand, headM, suit ? [0.13, 0.13, 0.14] : [0.12, 0.08, 0.06]); }
    else if (hat === 'tophat') { d(A.topB, headM, [0.1, 0.1, 0.12]); d(A.topBand, headM, [0.7, 0.15, 0.16]); }
    else if (hat === 'beret') d(A.beret, headM, [0.6, 0.12, 0.18]); else if (hat === 'flat') d(A.flat, headM, [0.45, 0.4, 0.34]);
    if (BL && look.mustache && !fit) { const mc = [0.05, 0.035, 0.03]; mc.dark = true; d(A.bbox, M4.mul(headM, M4.mul(M4.T(0, 0.625, 0.134), M4.S(0.13, 0.032, 0.014))), mc); }
    if (BL && look.glasses) { const gc = [0.02, 0.02, 0.025]; gc.dark = true; d(A.bbox, M4.mul(headM, M4.mul(M4.T(0, 0.69, 0.133), M4.S(0.22, 0.035, 0.012))), gc); }
    else if (look.glasses) { d(A.glasses, headM, [0.06, 0.06, 0.07]); r.draw(A.lens, headM, { tint: [0.7, 0.85, 1, 0.3], noDepthWrite: true }); }
    if (look.tie === 'tie' && !BL) d(A.tie[bk], ubm, suit ? Object.assign([0.02, 0.02, 0.025], { dark: true }) : [0.72, 0.13, 0.15]); else if (look.tie === 'bow') d(A.bow[bk], ubm, [0.1, 0.1, 0.16]);
  }
  seatMatrix(i) { const s = this.seats[i]; return M4.mul(M4.T(s.x, 0, s.z), M4.RY(s.yaw)); }
  setPlayers(n) { this.n = n; this.seats = seatLayout(n); }

  /* ---- boards ---- */
  refreshBoards(g0) {
    const g = { lib: this.dl, fas: this.df, tracker: g0.tracker, n: g0.n, powers: g0.powers, vetoUnlocked: g0.vetoUnlocked };
    const sig = [g.lib, g.fas, g.tracker, g.n, g.vetoUnlocked].join();
    if (sig === this.boardSig) return; this.boardSig = sig;
    boardLiberal(this.boardCv.lib, { lib: g.lib, tracker: g.tracker, cards: this.cards });
    boardFascist(this.boardCv.fas, { fas: g.fas, n: g.n, powers: g.powers, cards: this.cards, veto: g.vetoUnlocked });
    this.r.updateTex(this.tex.boardL); this.r.updateTex(this.tex.boardF);
  }

  /* ---- frame ---- */
  render(cam, g, o) {
    const r = this.r, t = this.t = o.time, overhead = o.overhead > 0.6;
    const lights = [{ p: [0, 1.85, 0], c: [1.35, 1.12, 0.78] }, { p: [0, 1.7, 0.6], c: [0.5, 0.42, 0.3] }, { p: [-3.8, 2.2, -0.2], c: [0.35, 0.24, 0.12] }, { p: [3.8, 2.2, 0.2], c: [0.35, 0.24, 0.12] }, { p: [0, 2.2, 3.4], c: [0.3, 0.2, 0.1] }, { p: [0, 2.0, -3.0], c: [0.12, 0.18, 0.4] }];
    if (o.overhead > 0.4) lights[0].c = [1.7, 1.45, 1.05];
    r.frame(cam.vp, cam.eye, lights, [0.2, 0.17, 0.14], [0.06, 0.045, 0.035], 0.035);
    const gl = r.gl;
    for (const p of this.parts) { if (p.hideOverhead && overhead) continue; r.draw(p.mesh, p.model, { tex: p.tex, tint: p.tint, emis: p.emis, spec: p.spec }); }
    if (!g) return;
    const dt = Math.min(0.1, Math.max(0, t - (this._lt || t))); this._lt = t;
    if (this.dl === undefined || g.lib < this.dl || g.fas < this.df) { this.dl = g.lib; this.df = g.fas; this.fl = []; this._dk = g.deck.length; this._dc = g.discard.length; }
    this.fl = this.fl || [];
    const fseat = (i) => { const s = this.seats[i] || this.seats[0]; return [s.tx - s.dx * 0.22, TABLE.h + 0.3, s.tz - s.dz * 0.22]; };
    const spawn = (from, to, tex, t0, dur, then) => this.fl.push({ from, to, tex, t0, dur, then });
    const hh = g.hand ? g.hand.holder : -1, holderPos = this._hp || [0, 1.1, 0];
    if (g.deck.length < this._dk && hh >= 0) for (let k = 0; k < Math.min(3, this._dk - g.deck.length); k++) spawn([0.98, TABLE.h + 0.06, -0.31], fseat(hh), 'back', t + k * 0.12, 0.55);
    this._dk = g.deck.length;
    if (g.discard.length > this._dc) { for (let k = this._dc; k < g.discard.length; k++) spawn(this._hp || [0, 1.1, 0], [1.28, TABLE.h + 0.04, -0.31], 'back', t, 0.6); }
    this._dc = g.discard.length;
    if (this._tl === undefined || g.lib < this._tl || g.fas < this._tf) { this._tl = g.lib; this._tf = g.fas; }
    for (; this._tl < g.lib; this._tl++) { const sl = LIB_SLOTS[Math.min(this._tl, 4)]; spawn(this._hp || [0, 1.1, 0], [-0.2 + (sl - 700) / 1400 * 1.5, TABLE.h + 0.03, 0.26], 'cardL', t, 0.85, () => this.dl++); }
    for (; this._tf < g.fas; this._tf++) { const sl = FAS_SLOTS[Math.min(this._tf, 5)]; spawn(this._hp || [0, 1.1, 0], [-0.2 + (sl - 700) / 1400 * 1.5, TABLE.h + 0.03, -0.31], 'cardF', t, 0.85, () => this.df++); }
    if (g.hand) this._hp = fseat(g.hand.holder);
    const hsig = g.hand ? g.hand.holder + ':' + g.hand.n + ':' + g.hand.cards.join('') : '';
    if (hsig !== this._hs) { this._hs = hsig; this._ht = t; }
    if (g.revealVotes && !this._rv) this._rvT = t; this._rv = !!g.revealVotes;
    this.refreshBoards(g);
    const h = TABLE.h, cardS = (x, z, rot, tex, y = h + 0.012, sx = 0.1, sz = 0.15) => r.draw(this.card, M4.mul(M4.T(x, y, z), M4.mul(M4.RY(rot), M4.S(sx, 1, sz))), { tex, emis: 0.2 });
    // piles
    const stack = (x, z, n, back) => { if (n <= 0) return; const th = Math.max(0.004, n * 0.0012); r.draw(this.cardEdge, M4.mul(M4.T(x, h + 0.005, z), M4.S(0.1, th, 0.15))); cardS(x, z, 0, back ? this.tex.back : this.tex.back, h + 0.006 + th, 0.1, 0.15); };
    stack(0.98, -0.31, g.deck.length, true); stack(1.28, -0.31, g.discard.length, true);
    // per-player table items
    for (const p of g.P) {
      const s = this.seats[p.idx], rot = s.yaw - Math.PI;
      const cx = s.tx - s.dx * 0.2, cz = s.tz - s.dz * 0.2, side = [-s.dz, s.dx];
      if (!p.alive) { cardS(cx, cz, rot, this.tex.dead, h + 0.012, 0.16, 0.06); continue; }
      this._vt = this._vt || []; if (p.voted && this._vt[p.idx] === undefined) this._vt[p.idx] = t; if (!p.voted) this._vt[p.idx] = undefined;
      if (p.voted) {
        const drop = Math.min(1, (t - this._vt[p.idx]) / 0.35), dy = (1 - drop * drop) * 0.12, fk = g.revealVotes ? Math.min(1, (t - this._rvT) / 0.5) : 0;
        const face = fk > 0.5, wk = g.revealVotes ? Math.max(0.08, Math.abs(Math.cos(fk * Math.PI))) : 1, lift = g.revealVotes ? Math.sin(fk * Math.PI) * 0.06 : 0;
        const sx = (face ? 0.12 : 0.075), sz = (face ? 0.083 : 0.11);
        cardS(cx, cz, rot, face ? (p.vote ? this.tex.ja : this.tex.nein) : this.tex.back, h + 0.013 + dy + lift, sx, sz * (g.revealVotes ? wk : 1));
      }
      const tag = p.idx === g.pres ? 'pres' : p.idx === g.chan ? 'chan' : p.idx === g.nominee ? 'nom' : null;
      if (tag) cardS(cx + side[0] * 0.17, cz + side[1] * 0.17, rot, this.tex[tag], h + 0.012, 0.18, tag === 'pres' ? 0.045 : 0.048);
    }
    // seats & avatars
    const sel = o.selectable || new Set();
    for (let i = 0; i < this.n; i++) {
      const sm = this.seatMatrix(i), p = g.P[i], s = this.seats[i];
      r.draw(this.chair, sm, { tint: [0.9, 0.8, 0.7, 1], spec: 0.1 }); r.draw(this.cushion, sm, { tex: this.tex.fabricG });
      this._sl = this._sl || []; const slT = p.alive ? 0 : 1.2; this._sl[i] = (this._sl[i] || 0) + (slT - (this._sl[i] || 0)) * Math.min(1, dt * 2.5);
      const look = this.looks[i] || defaultLook();
      const sp = o.speaking && o.speaking.has(i);
      let ly = 0;
      if (o.lookAt && o.lookAt[i] !== undefined && o.lookAt[i] !== null) { const q = this.seats[o.lookAt[i]] || s; const dx = q.x - s.x, dz = q.z - s.z; let a = Math.atan2(dx, dz) - s.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); ly = Math.max(-0.9, Math.min(0.9, a)); }
      this.drawAvatar(look, sm, t, { speaking: sp, phase: i * 1.7, lookYaw: ly, lookPitch: 0.04, hideHead: i === 0 && !o.showSelf, slump: this._sl[i], appear: Math.min(1, Math.max(0, (t - this._ht - 0.45) / 0.4)), react: g.revealVotes && p.alive ? (t - this._rvT) : 99, nod: !!p.vote, shake: !p.vote, hold: p.alive && g.hand && g.hand.holder === i && g.hand.cards ? g.hand : null, holdY: i === 0 ? 0.5 : 0.42 });
    }
    // flying cards
    this.fl = this.fl.filter((f) => {
      const k = (t - f.t0) / f.dur; if (k < 0) return true; if (k >= 1) { if (f.then) f.then(); return false; }
      const e = k * k * (3 - 2 * k), y = f.from[1] + (f.to[1] - f.from[1]) * e + Math.sin(k * Math.PI) * 0.22;
      const x = f.from[0] + (f.to[0] - f.from[0]) * e, z = f.from[2] + (f.to[2] - f.from[2]) * e;
      r.draw(this.card, M4.mul(M4.T(x, y, z), M4.mul(M4.RY(k * 3.0), M4.mul(M4.RX(-0.35 * Math.sin(k * Math.PI)), M4.S(0.1, 1, 0.15)))), { tex: this.tex[f.tex] || this.tex.back, emis: 0.3 });
      return true;
    });
    // selection rings (transparent, last)
    for (const i of sel) { const s = this.seats[i]; const pulse = 0.55 + 0.35 * Math.sin(t * 5); r.draw(this.ring, M4.mul(M4.T(s.x, 0.01, s.z), M4.S(1, 1, 1)), { tint: [1, 0.85, 0.35, pulse * 0.45], emis: 1, noDepthWrite: true }); }
    // dust motes
    for (const m of this.motes) { const y = m.p[1] + Math.sin(t * 0.3 + m.v) * 0.1; r.draw(this.mote, M4.T(m.p[0] + Math.sin(t * 0.1 + m.v) * 0.2, y, m.p[2]), { tint: [1, 1, 0.9, 0.5], emis: 1, noDepthWrite: true }); }
  }
}
