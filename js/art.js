/* Procedural 2D art (canvas). All drawn in code for this prototype — original Art Deco / 1930s-poster-inspired
   designs in the game's blue / orange-red / cream palette. Dedicated CC0. */
'use strict';
const PAL = { cream: '#f1e3c1', paper: '#e8d6a8', ink: '#2b1d14', lib: '#3f93b8', libDark: '#1d5a7a', libLight: '#8cc7de', fas: '#d8532b', fasDark: '#8f2a14', fasLight: '#f08a5a', gold: '#c9a24a', felt: '#27493b', night: '#17110d' };
const mkCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const rand = (() => { let s = 1337; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

function grain(ctx, w, h, amt, mono = true) {
  const id = ctx.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * amt;
    d[i] += n; d[i+1] += mono ? n : (rand()-0.5)*amt; d[i+2] += mono ? n : (rand()-0.5)*amt;
  }
  ctx.putImageData(id, 0, 0);
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x+r, y); ctx.arcTo(x+w, y, x+w, y+h, r); ctx.arcTo(x+w, y+h, x, y+h, r); ctx.arcTo(x, y+h, x, y, r); ctx.arcTo(x, y, x+w, y, r); ctx.closePath(); }
function sunburst(ctx, cx, cy, r, n, c1, c2) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i % 2 ? c1 : c2; ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, i / n * Math.PI * 2, (i + 1) / n * Math.PI * 2); ctx.closePath(); ctx.fill();
  }
}
function text(ctx, str, x, y, size, color, weight = 'bold', align = 'center', spacing = 0, font = 'Georgia, "Times New Roman", serif') {
  ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) { ctx.letterSpacing = spacing + 'px'; }
  ctx.fillText(str, x + (align === 'center' && spacing ? spacing / 2 : 0), y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}
function laurel(ctx, cx, cy, r, color) {
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = r * 0.04;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, side < 0 ? Math.PI * 0.55 : Math.PI * 0.45, side < 0 ? Math.PI * 1.25 : -Math.PI * 0.25, side > 0); ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const a = (side < 0 ? Math.PI * 0.6 + i * 0.09 * Math.PI : Math.PI * 0.4 - i * 0.09 * Math.PI);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + (side < 0 ? Math.PI * 0.85 : Math.PI * 0.15)); ctx.beginPath(); ctx.ellipse(0, 0, r * 0.13, r * 0.045, 0, 0, 7); ctx.fill(); ctx.restore();
    }
  }
}
function star(ctx, cx, cy, r, color, pts = 5) {
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < pts * 2; i++) { const a = -Math.PI/2 + i * Math.PI / pts, rad = i % 2 ? r * 0.42 : r; ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
  ctx.closePath(); ctx.fill();
}
function skull(ctx, cx, cy, r, fg, bg) {
  ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(cx, cy - r * 0.1, r * 0.8, 0, 7); ctx.fill();
  rr(ctx, cx - r * 0.45, cy + r * 0.45, r * 0.9, r * 0.6, r * 0.12); ctx.fill();
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(cx - r * 0.3, cy - r * 0.05, r * 0.2, r * 0.25, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + r * 0.3, cy - r * 0.05, r * 0.2, r * 0.25, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx, cy + r * 0.12); ctx.lineTo(cx - r * 0.1, cy + r * 0.38); ctx.lineTo(cx + r * 0.1, cy + r * 0.38); ctx.fill();
  ctx.lineWidth = r * 0.05; ctx.strokeStyle = bg;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(cx + i * r * 0.2, cy + r * 0.62); ctx.lineTo(cx + i * r * 0.2, cy + r * 1.0); ctx.stroke(); }
}
function dove(ctx, cx, cy, s, color) { // stylised dove silhouette
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(-0.9, 0.1); ctx.bezierCurveTo(-0.5, -0.1, -0.3, -0.5, -0.5, -0.9); ctx.bezierCurveTo(-0.1, -0.6, 0.1, -0.35, 0.2, -0.1);
  ctx.bezierCurveTo(0.35, -0.3, 0.55, -0.35, 0.7, -0.25); ctx.lineTo(0.95, -0.2); ctx.lineTo(0.7, -0.1);
  ctx.bezierCurveTo(0.55, 0.2, 0.2, 0.5, -0.1, 0.5); ctx.bezierCurveTo(-0.4, 0.5, -0.7, 0.4, -0.9, 0.1); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-0.5, 0.35); ctx.lineTo(-0.95, 0.8); ctx.lineTo(-0.3, 0.5); ctx.fill(); ctx.restore();
}

/* ---------- policy / role / vote cards (256 x 384) ---------- */
function drawCardFrame(ctx, w, h, bg, bg2, line) {
  ctx.fillStyle = PAL.cream; rr(ctx, 0, 0, w, h, 18); ctx.fill();
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, bg); g.addColorStop(1, bg2);
  ctx.fillStyle = g; rr(ctx, 10, 10, w - 20, h - 20, 12); ctx.fill();
  ctx.strokeStyle = line; ctx.lineWidth = 3; rr(ctx, 22, 22, w - 44, h - 44, 8); ctx.stroke();
  ctx.lineWidth = 1; rr(ctx, 28, 28, w - 56, h - 56, 6); ctx.stroke();
}
function cardBack() {
  const c = mkCanvas(256, 384), x = c.getContext('2d');
  drawCardFrame(x, 256, 384, '#3b2a1e', '#1d130c', PAL.gold);
  x.save(); rr(x, 28, 28, 200, 328, 6); x.clip(); sunburst(x, 128, 192, 260, 32, 'rgba(201,162,74,0.16)', 'rgba(0,0,0,0)'); x.restore();
  x.strokeStyle = PAL.gold; x.lineWidth = 3; x.beginPath(); x.arc(128, 192, 64, 0, 7); x.stroke(); x.beginPath(); x.arc(128, 192, 50, 0, 7); x.stroke();
  star(x, 128, 192, 34, PAL.gold, 6);
  return c;
}
function placard(label, c1, c2) {
  const c = mkCanvas(256, 96), x = c.getContext('2d');
  x.fillStyle = PAL.cream; rr(x, 0, 0, 256, 96, 10); x.fill();
  x.fillStyle = c1; rr(x, 6, 6, 244, 84, 6); x.fill(); x.strokeStyle = c2; x.lineWidth = 3; rr(x, 12, 12, 232, 72, 4); x.stroke();
  text(x, label, 128, 50, 36, c2, 'bold', 'center', 5); return c;
}

/* ---------- boards ---------- */
function slotIcon(x, kind, cx, cy, s, col) {
  x.strokeStyle = col; x.fillStyle = col; x.lineWidth = s * 0.09; x.lineCap = 'round';
  if (kind === 'investigate') { x.beginPath(); x.arc(cx - s*0.1, cy - s*0.1, s*0.32, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx + s*0.14, cy + s*0.14); x.lineTo(cx + s*0.42, cy + s*0.42); x.stroke(); }
  else if (kind === 'peek') { for (let i = 0; i < 3; i++) { x.save(); x.translate(cx - s*0.28 + i*s*0.2, cy + s*0.12); x.rotate((i-1)*0.18); x.strokeRect(-s*0.1, -s*0.2, s*0.2, s*0.32); x.restore(); } x.beginPath(); x.ellipse(cx, cy - s*0.3, s*0.3, s*0.15, 0, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy - s*0.3, s*0.07, 0, 7); x.fill(); }
  else if (kind === 'special') { star(x, cx, cy - s*0.05, s*0.38, col, 5); x.beginPath(); x.arc(cx, cy + s*0.05, s*0.5, 0.15*Math.PI, 0.85*Math.PI); x.stroke(); }
  else if (kind === 'kill') { x.beginPath(); x.arc(cx, cy, s*0.34, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx - s*0.5, cy); x.lineTo(cx + s*0.5, cy); x.moveTo(cx, cy - s*0.5); x.lineTo(cx, cy + s*0.5); x.stroke(); x.beginPath(); x.arc(cx, cy, s*0.06, 0, 7); x.fill(); }
}
/* ---------- environment textures ---------- */
function texWood(base, dark, planks = 6, vertical = false) {
  const c = mkCanvas(512, 512), x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  const w = 512 / planks;
  for (let i = 0; i < planks; i++) {
    x.fillStyle = `rgba(0,0,0,${0.05 + rand() * 0.14})`; if (vertical) x.fillRect(0, i * w, 512, w); else x.fillRect(i * w, 0, w, 512);
    x.strokeStyle = dark; x.lineWidth = 3; x.beginPath(); if (vertical) { x.moveTo(0, i * w); x.lineTo(512, i * w); } else { x.moveTo(i * w, 0); x.lineTo(i * w, 512); } x.stroke();
    for (let k = 0; k < 14; k++) { x.strokeStyle = `rgba(0,0,0,${0.05 + rand() * 0.09})`; x.lineWidth = 1 + rand() * 1.5; x.beginPath(); const o = i * w + rand() * w; if (vertical) { x.moveTo(0, o); x.bezierCurveTo(170, o + rand()*8-4, 340, o + rand()*8-4, 512, o + rand()*6-3); } else { x.moveTo(o, 0); x.bezierCurveTo(o + rand()*8-4, 170, o + rand()*8-4, 340, o + rand()*6-3, 512); } x.stroke(); }
    const j = rand() * 512; x.fillStyle = dark; if (vertical) x.fillRect(j, i * w, 2, w); else x.fillRect(i * w, j, w, 2);
  }
  grain(x, 512, 512, 18); return c;
}
function texWallpaper() {
  const c = mkCanvas(256, 256), x = c.getContext('2d'); x.fillStyle = '#1b3f46'; x.fillRect(0, 0, 256, 256);
  grain(x, 256, 256, 14); return c;
}
function texRug() {
  const c = mkCanvas(512, 512), x = c.getContext('2d'); x.fillStyle = '#6e1f1a'; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = PAL.gold; for (const [i, w] of [[14, 6], [40, 2], [66, 3]]) { x.lineWidth = w; x.strokeRect(i, i, 512 - i * 2, 512 - i * 2); }
  x.fillStyle = '#12424a'; x.fillRect(80, 80, 352, 352);
  x.save(); x.translate(256, 256); for (let r = 0; r < 4; r++) { x.strokeStyle = r % 2 ? PAL.gold : PAL.cream; x.lineWidth = 3; x.rotate(Math.PI / 4); const s = 150 - r * 28; x.strokeRect(-s / 2, -s / 2, s, s); } x.restore();
  star(x, 256, 256, 40, PAL.gold, 8);
  for (let i = 0; i < 24; i++) { x.fillStyle = i % 2 ? PAL.cream : PAL.gold; x.fillRect(100 + i * 13.5, 90, 7, 7); x.fillRect(100 + i * 13.5, 415, 7, 7); }
  grain(x, 512, 512, 24); return c;
}
function texFelt() { const c = mkCanvas(128, 128), x = c.getContext('2d'); x.fillStyle = PAL.felt; x.fillRect(0, 0, 128, 128); grain(x, 128, 128, 34); return c; }
function texFabric(base) { const c = mkCanvas(64, 64), x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 64; i += 4) x.fillRect(i, 0, 2, 64); grain(x, 64, 64, 22); return c; }
function texPlaster() { const c = mkCanvas(128, 128), x = c.getContext('2d'); x.fillStyle = '#b9ac95'; x.fillRect(0, 0, 128, 128); grain(x, 128, 128, 26); return c; }
function texNoise() { const c = mkCanvas(64, 64), x = c.getContext('2d'); x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, 64, 64); grain(x, 64, 64, 55); return c; }
function texBooks() {
  const c = mkCanvas(256, 128), x = c.getContext('2d'); x.fillStyle = '#1a120c'; x.fillRect(0, 0, 256, 128);
  for (let row = 0; row < 3; row++) { let px = 2; while (px < 252) { const w = 6 + rand() * 12, h = 28 + rand() * 12; x.fillStyle = ['#7a2a22', '#2c5b6b', '#c9a24a', '#3e5a3a', '#5b3b6b', '#d8c9a0', '#a0522d'][rand() * 7 | 0]; x.fillRect(px, row * 42 + 40 - h + 2, w, h); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(px, row * 42 + 40 - h + 2, 2, h); px += w + 1; } x.fillStyle = '#3a2616'; x.fillRect(0, row * 42 + 40, 256, 4); }
  return c;
}
function texCurtain() { const c = mkCanvas(128, 256), x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 128, 0); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i % 2 ? '#5d1a22' : '#8a2a32'); x.fillStyle = g; x.fillRect(0, 0, 128, 256); grain(x, 128, 256, 18); return c; }
function texWindow() { const c = mkCanvas(128, 192), x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 192); g.addColorStop(0, '#0a1a33'); g.addColorStop(1, '#25405f'); x.fillStyle = g; x.fillRect(0, 0, 128, 192); x.fillStyle = '#e8e2c8'; x.beginPath(); x.arc(92, 40, 12, 0, 7); x.fill(); for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillRect(rand() * 128, rand() * 100, 1.5, 1.5); } x.fillStyle = '#10161f'; for (let i = 0; i < 7; i++) { const w = 14 + rand() * 18, h = 30 + rand() * 60; x.fillRect(i * 20, 192 - h, w, h); x.fillStyle = 'rgba(255,214,120,0.8)'; for (let k = 0; k < 4; k++) if (rand() < 0.5) x.fillRect(i * 20 + 3 + (k % 2) * 8, 192 - h + 6 + (k >> 1) * 12, 4, 5); x.fillStyle = '#10161f'; } x.strokeStyle = '#2b1a10'; x.lineWidth = 6; x.strokeRect(0, 0, 128, 192); x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 192); x.moveTo(0, 96); x.lineTo(128, 96); x.stroke(); return c; }
function texPoster(kind) {
  const c = mkCanvas(256, 384), x = c.getContext('2d');
  const sets = { lib: [PAL.lib, PAL.libDark], fas: [PAL.fas, PAL.fasDark], gold: ['#d9b85f', '#6b4a1a'] }[kind];
  x.fillStyle = PAL.cream; x.fillRect(0, 0, 256, 384); const g = x.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, sets[0]); g.addColorStop(1, sets[1]); x.fillStyle = g; x.fillRect(14, 14, 228, 356);
  sunburst(x, 128, 230, 300, 20, 'rgba(255,255,255,0.12)', 'rgba(0,0,0,0)');
  if (kind === 'lib') { dove(x, 128, 200, 70, PAL.cream); text(x, 'VOTE', 128, 70, 46, PAL.cream, 'bold', 'center', 10); text(x, 'FOR THE REPUBLIC', 128, 335, 22, PAL.cream, 'bold', 'center', 2); }
  else if (kind === 'fas') { skull(x, 128, 190, 62, PAL.cream, sets[1]); text(x, 'ORDER', 128, 70, 46, PAL.cream, 'bold', 'center', 10); text(x, 'TRUST NO ONE', 128, 335, 24, PAL.cream, 'bold', 'center', 2); }
  else { star(x, 128, 190, 80, PAL.cream, 8); text(x, 'GRAND', 128, 70, 44, PAL.cream, 'bold', 'center', 8); text(x, 'SESSION', 128, 335, 38, PAL.cream, 'bold', 'center', 6); }
  grain(x, 256, 384, 14); return c;
}
function texClock() { const c = mkCanvas(128, 128), x = c.getContext('2d'); x.fillStyle = '#2b1a10'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = PAL.cream; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill(); x.strokeStyle = PAL.ink; x.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * 7; x.beginPath(); x.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); x.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); x.stroke(); } x.lineWidth = 4; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 28); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(64, 64); x.lineTo(90, 76); x.stroke(); return c; }
function texLogoRug() { return texRug(); }

/* ---------- Official Secret Hitler print-and-play art (see assets.js / LICENSES.md) ---------- */
const IMG = {};
function loadAssets() {
  return Promise.all(Object.entries(window.SH_ASSETS).map(([k, src]) => new Promise((res) => { const i = new Image(); i.onload = () => { IMG[k] = i; res(); }; i.onerror = res; i.src = src; })));
}
function imgCanvas(k, rot = 0) {
  const im = IMG[k], c = mkCanvas(rot ? im.height : im.width, rot ? im.width : im.height), x = c.getContext('2d');
  if (rot) { x.translate(c.width / 2, c.height / 2); x.rotate(rot); x.drawImage(im, -im.width / 2, -im.height / 2); } else x.drawImage(im, 0, 0);
  return c;
}
const policyCard = (t) => imgCanvas(t === 'L' ? 'policyL' : 'policyF');
const roleCard = (r) => imgCanvas({ L: 'roleL', F: 'roleF', H: 'roleH' }[r]);
const partyCard = (p) => imgCanvas(p === 'L' ? 'partyL' : 'partyF');
const voteCard = (ja) => imgCanvas(ja ? 'ja' : 'nein', Math.PI / 2); // card text is printed sideways; turn it upright (landscape)
const LIB_SLOTS = [311, 505, 698, 892, 1087], LIB_TRACK = [492, 627, 753, 887], FAS_SLOTS = [217, 412, 606, 798, 991, 1191];
function drawSlotCard(x, cv, cx, cy, h, k) { const w = h * cv.width / cv.height; x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 10; x.drawImage(cv, cx * k - w / 2, cy * k - h / 2, w, h); x.restore(); }
function boardLiberal(cv, st) {
  const x = cv.getContext('2d'), k = cv.width / 1400; x.drawImage(IMG.boardL, 0, 0, cv.width, cv.height);
  for (let i = 0; i < st.lib; i++) drawSlotCard(x, st.cards.L, LIB_SLOTS[i], 246, 250 * k, k);
  const tx = LIB_TRACK[Math.min(3, st.tracker)] * k, ty = 414 * k; x.fillStyle = PAL.fas; x.strokeStyle = PAL.cream; x.lineWidth = 5; x.beginPath(); x.arc(tx, ty, 17 * k, 0, 7); x.fill(); x.stroke();
}
function boardFascist(cv, st) {
  const key = st.n <= 6 ? 'boardF5' : st.n <= 8 ? 'boardF7' : 'boardF9', x = cv.getContext('2d'), k = cv.width / 1400;
  x.drawImage(IMG[key], 0, 0, cv.width, cv.height);
  for (let i = 0; i < st.fas; i++) drawSlotCard(x, st.cards.F, FAS_SLOTS[i], 246, 250 * k, k);
}
