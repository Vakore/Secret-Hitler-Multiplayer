/* Generated from costumes/parts.js + adapter. Boxes for hats, hair, moustaches and torso details. */
window.Outfits = (function () {
/* Blocky costume builder. Every piece is an axis-aligned box {n,x,y,z,w,h,d,c}; y is up, the character faces +z.
   Layering rule: no two pieces share a same-facing plane over an overlapping area (the check at the bottom enforces it). */
const SKIN = '#9fa1a8'; // the game's grey, faceless player head
const HAND = '#17171a'; // black gloved hands, as in the game
function mkAdder(list) {
  const add = (n, x, y, z, w, h, d, c) => { list.push({ n, x, y, z, w, h, d, c }); };
  add.m = (n, x, y, z, w, h, d, c) => { add(n + ' L', -x, y, z, w, h, d, c); if (x) add(n + ' R', x, y, z, w, h, d, c); };
  return add;
}
/* head: x +-0.23, y 1.46..1.94, z +-0.23 */
function head(add, o) {
  add('head', 0, 1.70, 0, 0.46, 0.48, 0.46, o.skin || SKIN);
}
const HAIR = {
  none() {},
  slick(a, c) { // combed back
    a('hair top', 0, 1.895, -0.01, 0.5, 0.13, 0.5, c); a('hair back', 0, 1.78, -0.255, 0.51, 0.3, 0.05, c); a.m('hair side', 0.2515, 1.845, -0.02, 0.03, 0.2, 0.36, c); a('hair front', 0, 1.935, 0.226, 0.468, 0.04, 0.056, c);
  },
  sidepart(a, c) {
    a('hair top', 0, 1.895, -0.01, 0.5, 0.13, 0.5, c); a('hair back', 0, 1.78, -0.255, 0.51, 0.3, 0.05, c); a.m('hair side', 0.2515, 1.85, -0.02, 0.03, 0.18, 0.36, c);
    a('hair sweep', -0.08, 1.915, 0.2575, 0.3, 0.08, 0.04, c); a('part line', 0.13, 1.963, 0.115, 0.012, 0.006, 0.3, '#2a1f14');
  },
  crop(a, c) { a('hair top', 0, 1.91, -0.01, 0.49, 0.09, 0.49, c); a('hair back', 0, 1.82, -0.25, 0.5, 0.15, 0.03, c); a.m('hair side', 0.246, 1.88, -0.02, 0.02, 0.12, 0.3, c); },
  napoleon(a, c) { // short crop with side curls and a forelock
    a('hair top', 0, 1.905, -0.01, 0.5, 0.11, 0.5, c); a('hair back', 0, 1.79, -0.255, 0.51, 0.28, 0.05, c); a.m('hair side', 0.2515, 1.80, -0.01, 0.03, 0.30, 0.4, c);
    a.m('curl', 0.262, 1.65, 0.02, 0.025, 0.07, 0.07, c); a('forelock', 0.04, 1.875, 0.2595, 0.2, 0.06, 0.04, c); a('forelock tip', 0.13, 1.83, 0.2565, 0.06, 0.05, 0.03, c);
  },
  fringe(a, c) { // balding with a fringe
    a.m('fringe side', 0.2515, 1.74, -0.02, 0.03, 0.14, 0.34, c); a('fringe back', 0, 1.72, -0.255, 0.5, 0.18, 0.05, c); a('wisp', 0, 1.952, 0.02, 0.2, 0.012, 0.16, c); a('wisp 2', 0.05, 1.958, -0.06, 0.12, 0.01, 0.1, c);
  },
  wave(a, c) { // long wavy hair to the shoulders
    a('hair top', 0, 1.895, -0.01, 0.5, 0.13, 0.5, c); a('hair back', 0, 1.62, -0.258, 0.52, 0.66, 0.056, c); a.m('hair side', 0.2535, 1.7, -0.06, 0.04, 0.5, 0.34, c); a('fringe', 0, 1.935, 0.2315, 0.47, 0.04, 0.052, c);
  },
  bun(a, c) { // short top, low chignon at the nape
    a('hair top', 0, 1.905, -0.01, 0.5, 0.11, 0.5, c); a('hair back', 0, 1.8, -0.255, 0.51, 0.25, 0.05, c); a.m('hair side', 0.2515, 1.84, -0.02, 0.03, 0.22, 0.36, c); a('bun', 0, 1.74, -0.31, 0.2, 0.16, 0.06, c); a('bun knot', 0, 1.74, -0.345, 0.12, 0.1, 0.01, c);
  },
  bob(a, c) { // chin-length bob with a fringe
    a('hair top', 0, 1.9, -0.01, 0.5, 0.12, 0.5, c); a('hair back', 0, 1.74, -0.255, 0.51, 0.4, 0.05, c); a.m('hair side', 0.2515, 1.75, -0.03, 0.03, 0.4, 0.4, c); a('bob fringe', 0, 1.905, 0.2315, 0.47, 0.07, 0.044, c);
  },
  victory(a, c) { // 1940s victory rolls with long waves behind
    a('hair top', 0, 1.9, -0.01, 0.5, 0.12, 0.5, c); a('hair back', 0, 1.7, -0.258, 0.52, 0.55, 0.056, c); a.m('hair side', 0.2535, 1.775, -0.05, 0.04, 0.35, 0.34, c); a.m('roll', 0.13, 1.905, 0.2535, 0.13, 0.09, 0.06, c); a('front wave', 0, 1.945, 0.2315, 0.2, 0.05, 0.05, c);
  },
  wig(a, c) { // tall powdered court wig (costume only)
    a('hair top', 0, 1.9, -0.01, 0.5, 0.13, 0.5, c); a('wig base', 0, 2.03, 0, 0.62, 0.13, 0.62, c); a('wig mid', 0, 2.165, 0, 0.5, 0.14, 0.5, c); a('wig top', 0, 2.29, -0.02, 0.36, 0.11, 0.36, c);
    a.m('wig curl', 0.31, 1.84, 0.0, 0.07, 0.07, 0.42, c); a.m('wig curl 2', 0.31, 1.73, 0.0, 0.07, 0.07, 0.3, c); a('wig back', 0, 1.77, -0.26, 0.52, 0.3, 0.06, c); a('wig plume', 0.05, 2.375, -0.02, 0.05, 0.12, 0.05, '#e8c8d4');
  },
  bouffant(a, c) { // swept-up volume (costume only)
    a('hair top', 0, 1.905, -0.01, 0.5, 0.13, 0.5, c); a('volume', 0, 2.0, -0.04, 0.56, 0.1, 0.58, c); a('volume top', 0, 2.075, -0.06, 0.44, 0.06, 0.46, c); a('hair back', 0, 1.78, -0.26, 0.52, 0.28, 0.06, c); a.m('hair side', 0.2535, 1.82, -0.02, 0.04, 0.2, 0.38, c);
  },
  buzz(a, c) { a('hair top', 0, 1.9, -0.01, 0.48, 0.07, 0.5, c); a('hair back', 0, 1.84, -0.245, 0.49, 0.08, 0.02, c); },
  wild(a, c) {
    a('hair top', 0, 1.9, -0.01, 0.5, 0.14, 0.5, c); a('hair back', 0, 1.77, -0.255, 0.51, 0.3, 0.05, c); a.m('hair side', 0.2515, 1.82, -0.02, 0.03, 0.22, 0.4, c);
    a('tuft 1', -0.12, 1.99, 0.05, 0.12, 0.07, 0.12, c); a('tuft 2', 0.1, 2.005, -0.07, 0.14, 0.08, 0.12, c); a('tuft 3', 0.0, 1.975, 0.15, 0.1, 0.05, 0.08, c);
  },
};
/* mustaches / beards: sit on the upper lip, y 1.60..1.64 under the nose (nose bottom at 1.615) */
const MUST = {
  none() {},
  pencil(a, c) { a('pencil', 0, 1.606, 0.2495, 0.17, 0.016, 0.03, c); },
  chevron(a, c) { a('chevron', 0, 1.6, 0.2565, 0.2, 0.04, 0.044, c); },
  handlebar(a, c) { a('handlebar', 0, 1.6, 0.2565, 0.15, 0.036, 0.044, c); a.m('hb curve', 0.105, 1.6, 0.252, 0.05, 0.03, 0.034, c); a.m('hb tip', 0.145, 1.628, 0.2495, 0.026, 0.05, 0.03, c); },
  walrus(a, c) { a('walrus', 0, 1.598, 0.263, 0.24, 0.07, 0.058, c); a.m('walrus droop', 0.125, 1.55, 0.2445, 0.04, 0.09, 0.03, c); },
  imperial(a, c) { a('imperial', 0, 1.606, 0.2565, 0.12, 0.03, 0.044, c); a.m('imp wing', 0.11, 1.61, 0.2495, 0.1, 0.02, 0.03, c); a.m('imp tip', 0.17, 1.62, 0.2465, 0.06, 0.012, 0.02, c); a('imp chin', 0, 1.49, 0.2465, 0.05, 0.08, 0.03, c); },
  horseshoe(a, c) { a('horseshoe', 0, 1.6, 0.2565, 0.22, 0.04, 0.044, c); a.m('hs leg', 0.095, 1.54, 0.249, 0.04, 0.08, 0.03, c); },
  chinstrap(a, c) { a('goatee', 0, 1.49, 0.2465, 0.14, 0.08, 0.034, c); a('goatee 2', 0, 1.455, 0.2525, 0.1, 0.05, 0.036, c); a.m('beard jaw', 0.2205, 1.53, 0.04, 0.012, 0.15, 0.3, c); a('beard jaw 2', 0, 1.47, 0.04, 0.468, 0.012, 0.02, c); },
};
/* hats: y base 1.895; hair top is at most 1.96 and 0.25 wide, so every crown is at least 0.54 wide */
const HATS = {
  none() {},
  fedora(a, c, band) {
    a('brim', 0, 1.905, 0.02, 0.76, 0.02, 0.8, c); a('crown', 0, 1.99, 0, 0.56, 0.17, 0.58, c); a('crown top', 0, 2.087, 0, 0.5, 0.024, 0.54, c);
    a.m('dent ridge', 0.17, 2.109, 0, 0.14, 0.02, 0.52, c); a('band', 0, 1.943, 0, 0.568, 0.05, 0.588, band || '#5a1f1f');
  },
  homburg(a, c, band) {
    a('brim', 0, 1.905, 0.01, 0.66, 0.02, 0.7, c); a.m('rim', 0.325, 1.923, 0.01, 0.02, 0.016, 0.7, c); a('rim front', 0, 1.923, 0.345, 0.63, 0.016, 0.02, c); a('rim back', 0, 1.923, -0.325, 0.63, 0.016, 0.02, c);
    a('crown', 0, 1.99, 0, 0.58, 0.15, 0.6, c); a('crown top', 0, 2.074, 0, 0.5, 0.018, 0.52, c); a('crown ridge', 0, 2.093, 0, 0.14, 0.02, 0.5, c); a('band', 0, 1.947, 0, 0.588, 0.05, 0.608, band || '#161616');
  },
  stovepipe(a, c, band) {
    a('brim', 0, 1.905, 0.01, 0.64, 0.02, 0.66, c); a('crown', 0, 2.08, 0, 0.58, 0.33, 0.6, c); a('top lip', 0, 2.2475, 0, 0.6, 0.014, 0.62, c); a('band', 0, 1.955, 0, 0.588, 0.07, 0.608, band || '#2a2a30');
  },
  bicorne(a, c) { // wide, thin front to back, worn sideways
    a('base', 0, 1.935, -0.005, 0.57, 0.09, 0.53, c); a('wing mid', 0, 2.03, 0, 0.86, 0.1, 0.34, c); a('wing top', 0, 2.115, 0, 0.94, 0.08, 0.28, c); a('wing tip', 0, 2.1775, 0, 1.0, 0.045, 0.22, c);
    a('base front', 0, 1.905, 0.285, 0.5, 0.05, 0.04, c); a('gold trim', 0, 2.0655, 0.1745, 0.78, 0.02, 0.009, '#c9a24a'); a('gold trim top', 0, 2.1355, 0.1445, 0.86, 0.02, 0.009, '#c9a24a');
    a('cockade red', 0.26, 2.02, 0.1745, 0.08, 0.06, 0.009, '#b8322c'); a('cockade white', 0.26, 2.02, 0.1815, 0.05, 0.04, 0.01, '#f3efe3'); a('cockade blue', 0.26, 2.02, 0.189, 0.026, 0.02, 0.01, '#243e8a');
  },
  kepi(a, c, band) {
    a('crown', 0, 1.97, 0, 0.57, 0.14, 0.6, c); a('top plate', 0, 2.062, 0.03, 0.58, 0.045, 0.66, c); a('band', 0, 1.93, 0, 0.579, 0.05, 0.609, band || '#c9a24a'); a('visor', 0, 1.9, 0.38, 0.42, 0.014, 0.2, '#161616');
    a('visor trim', 0, 1.9085, 0.4, 0.34, 0.004, 0.12, '#c9a24a'); a('badge', 0, 1.99, 0.2905, 0.07, 0.06, 0.012, '#d6b45a'); a.m('strap button', 0.2, 1.935, 0.2955, 0.035, 0.035, 0.012, '#d6b45a');
  },
  beret(a, c) {
    a('low', 0, 1.93, 0, 0.56, 0.07, 0.58, c); a('disc', 0.04, 1.99, 0, 0.66, 0.07, 0.68, c); a('rim', 0.06, 1.9, -0.04, 0.6, 0.02, 0.62, c); a('top', 0.06, 2.0325, 0, 0.5, 0.015, 0.54, c); a('stalk', 0.06, 2.0525, 0, 0.04, 0.025, 0.04, '#111');
    a('badge tin', -0.19, 2.0, 0.3475, 0.09, 0.08, 0.012, '#c9a24a'); a('badge red', -0.19, 2.0, 0.3555, 0.05, 0.05, 0.006, '#b8322c'); a('badge small', -0.28, 1.99, 0.3475, 0.04, 0.04, 0.008, '#d8d8d8');
  },
  ushanka(a, c, star) {
    a('crown', 0, 1.995, 0, 0.58, 0.19, 0.6, c); a('top', 0, 2.1, 0, 0.5, 0.02, 0.52, c); a.m('earflap', 0.3, 1.82, -0.02, 0.07, 0.26, 0.3, c); a('front fold', 0, 1.935, 0.328, 0.5, 0.1, 0.056, c);
    a('star', 0, 1.98, 0.3, 0.1, 0.1, 0.012, star || '#c42b2b'); a('star core', 0, 1.98, 0.307, 0.05, 0.05, 0.006, '#d6b45a'); a('back fold', 0, 1.935, -0.328, 0.5, 0.1, 0.056, c);
  },
  pillbox(a, c) {
    a('band', 0, 1.935, 0, 0.56, 0.08, 0.58, c); a('crown', 0.02, 2.015, 0.01, 0.5, 0.08, 0.52, c); a('hat pin', 0.14, 1.985, 0.2695, 0.03, 0.03, 0.01, '#d6b45a'); a('net', 0, 1.99, 0.3025, 0.4, 0.07, 0.006, '#2a2a30');
  },
  bandana(a, c) { // polka-dot headscarf, knotted on top
    a('wrap', 0, 1.94, 0.005, 0.56, 0.12, 0.6, c); a('knot', 0, 2.04, 0.1, 0.2, 0.08, 0.1, c); a.m('tail', 0.075, 2.075, 0.17, 0.06, 0.09, 0.06, c);
    a.m('dot', 0.14, 1.97, 0.3085, 0.045, 0.045, 0.006, '#f3efe3'); a('dot mid', 0, 1.93, 0.3085, 0.045, 0.045, 0.006, '#f3efe3'); a.m('dot side', 0.2825, 1.95, 0.1, 0.006, 0.045, 0.045, '#f3efe3'); a('dot top', 0, 2.0, -0.1, 0.045, 0.006, 0.045, '#f3efe3');
  },
  widowcap(a, c) { // white lace cap with a long veil
    a('cap', 0, 1.945, 0, 0.56, 0.1, 0.58, c); a('cap top', 0, 2.0, 0, 0.5, 0.02, 0.54, c); a('lace', 0, 1.9, 0.2955, 0.5, 0.03, 0.012, '#d9d4c4'); a('veil', 0, 1.72, -0.32, 0.5, 0.5, 0.02, c); a.m('lappet', 0.3, 1.86, 0.0, 0.02, 0.26, 0.3, c);
  },
  sidecap(a, c) { // garrison / side cap
    a('liner', 0, 1.952, 0, 0.4, 0.024, 0.56, c); a('cap', 0, 2.035, 0, 0.38, 0.14, 0.58, c); a('cap fold', 0, 2.115, 0, 0.1, 0.02, 0.58, c); a('cap badge', 0.0, 2.025, 0.2955, 0.07, 0.06, 0.012, '#d6b45a');
  },
  helmet(a, c) { // M1 style
    a('shell low', 0, 1.935, 0, 0.58, 0.08, 0.62, c); a('shell mid', 0, 2.005, 0, 0.52, 0.06, 0.56, c); a('shell top', 0, 2.06, 0, 0.42, 0.05, 0.46, c); a('rim', 0, 1.9, 0.02, 0.66, 0.018, 0.72, c);
    a.m('strap', 0.2755, 1.8, 0.04, 0.012, 0.2, 0.03, '#5b5233'); a('net band', 0, 1.9575, 0, 0.586, 0.015, 0.626, '#3b4430');
  },
  navy(a, c) { // white peaked cap
    a('band', 0, 1.935, 0, 0.56, 0.08, 0.58, '#17202c'); a('white body', 0, 2.0, 0, 0.62, 0.06, 0.64, c); a('top plate', 0, 2.04, 0.0, 0.66, 0.02, 0.68, c); a('visor', 0, 1.9, 0.38, 0.42, 0.014, 0.2, '#161616');
    a('badge', 0, 1.93, 0.2955, 0.07, 0.05, 0.012, '#d6b45a'); a('badge wreath L', -0.055, 1.925, 0.292, 0.03, 0.04, 0.006, '#c9a24a'); a('badge wreath R', 0.055, 1.925, 0.292, 0.03, 0.04, 0.006, '#c9a24a'); a('braid', 0, 1.9085, 0.4, 0.36, 0.004, 0.1, '#c9a24a');
  },
  flying(a, c) { // leather flying helmet with goggles pushed up
    a('cap', 0, 1.93, -0.005, 0.54, 0.18, 0.58, c); a('cap top', 0, 2.03, -0.005, 0.46, 0.02, 0.5, c); a.m('earflap', 0.27, 1.72, -0.02, 0.045, 0.2, 0.2, c); a('strap', 0, 1.935, 0, 0.552, 0.034, 0.6, '#2b1c12');
    a.m('goggle frame', 0.085, 1.97, 0.299, 0.13, 0.11, 0.03, '#b08d3c'); a.m('goggle lens', 0.085, 1.97, 0.319, 0.1, 0.08, 0.01, '#9fd0e6'); a('goggle bridge', 0, 1.97, 0.296, 0.04, 0.03, 0.024, '#b08d3c');
  },
};
/* ---------- outfits ---------- */
function body(add, o) {
  add.opts = o;
  const coat = o.coat, pants = o.pants || coat, shoe = o.shoe || '#1a1412';
  // legs and footwear
  if (o.boots) { add.m('leg', 0.115, 0.59, 0, 0.21, 0.42, 0.23, pants); add.m('boot', 0.115, 0.19, 0.01, 0.225, 0.38, 0.255, o.boots); add.m('boot cap', 0.115, 0.06, 0.1445, 0.215, 0.1, 0.034, '#2b2018'); }
  else { add.m('leg', 0.115, 0.445, 0, 0.21, 0.71, 0.23, o.dress ? (o.stock || '#2a2a30') : pants); add.m('shoe', 0.115, 0.045, 0.04, 0.22, 0.09, 0.32, shoe); }
  if (o.stripe) add.m('trouser stripe', 0.115, 0.445, 0.1155, 0.03, 0.69, 0.011, o.stripe);
  // torso, arms
  add('torso', 0, 1.12, 0, 0.54, 0.64, 0.30, coat);
  const armH = o.armH || 0.62;
  if (!o.handInVest) { add.m('arm', 0.345, 1.44 - armH / 2, 0, 0.15, armH, 0.2, o.sleeve || coat); add.m('hand', 0.345, 1.44 - armH - 0.04, 0.008, 0.125, 0.14, 0.16, o.glove || HAND); if (o.cuff) add.m('cuff', 0.345, 1.44 - armH + 0.016, 0, 0.158, 0.04, 0.208, o.cuff); }
  if (o.dress) { const w = o.dressW || 1, dc = o.dress; add('skirt a', 0, 0.86, 0, 0.6 * w, 0.3, 0.34, dc); add('skirt b', 0, 0.58, 0, 0.72 * w, 0.26, 0.44, dc); add('skirt hem', 0, 0.425, 0, 0.74 * w, 0.03, 0.46, o.hem || '#00000030'.slice(0, 7)); add('skirt pleat', 0, 0.58, 0.2205, 0.04, 0.26, 0.006, '#00000040'.slice(0, 7)); }
  if (o.pearls) { add('pearls', 0, 1.375, 0.162, 0.22, 0.026, 0.012, '#f3efe3'); add('pearl drop', 0, 1.34, 0.162, 0.04, 0.04, 0.012, '#f3efe3'); }
  if (o.brooch) add('brooch', -0.12, 1.3, 0.1665, 0.05, 0.05, 0.014, o.brooch);
  if (o.skirt) { add('skirt', 0, 0.62, 0, 0.564, 0.42, 0.324, o.skirt); add('skirt hem', 0, 0.406, 0, 0.574, 0.012, 0.334, '#2b2b2b'); add('back vent', 0, 0.62, -0.1665, 0.04, 0.4, 0.008, '#00000040'); }
  // front: shirt, tie, lapels
  if (o.shirt) add('shirt', 0, 1.2, 0.154, 0.18, 0.48, 0.008, o.shirt);
  if (o.vest) add('waistcoat', 0, 1.12, 0.1575, 0.26, 0.5, 0.015, o.vest);
  if (o.lapel) { add.m('lapel', 0.12, 1.28, 0.156, 0.12, 0.3, 0.012, o.lapel); }
  if (o.tie) { add('tie knot', 0, 1.385, 0.1695, 0.05, 0.05, 0.02, o.tie); add('tie', 0, 1.255, 0.1635, 0.06, 0.2, 0.01, o.tie); }
  if (o.bow) { add('bow L', -0.045, 1.385, 0.1675, 0.07, 0.06, 0.016, o.bow); add('bow R', 0.045, 1.385, 0.1675, 0.07, 0.06, 0.016, o.bow); add('bow knot', 0, 1.385, 0.1755, 0.03, 0.035, 0.014, o.bow); if (o.dots) for (const [x, y] of [[-0.06, 1.395], [-0.035, 1.37], [0.06, 1.395], [0.035, 1.37]]) add('dot', x, y, 0.1853, 0.012, 0.012, 0.0045, '#f4f0e6'); }
  if (o.collar) add('collar', 0, 1.4575, 0, 0.3, 0.05, 0.22, o.collar);
  if (o.shirtCollar) add('shirt collar', 0, 1.455, 0.04, 0.24, 0.04, 0.18, o.shirtCollar);
  if (o.buttons) for (const y of o.buttonsY || [1.3, 1.18, 1.06, 0.94]) add.m('button', 0.11, y, 0.1685, 0.034, 0.034, 0.012, o.buttons);
  if (o.belt) { add('belt', 0, 0.86, 0, 0.556, 0.06, 0.312, o.belt); add('buckle', 0, 0.86, 0.1635, 0.07, 0.05, 0.015, '#d6b45a'); }
  if (o.epaulettes) { add.m('epaulette', 0.34, 1.465, 0, 0.19, 0.036, 0.22, o.epaulettes); add.m('fringe', 0.34, 1.425, 0.1005, 0.17, 0.04, 0.012, '#d6b45a'); add.m('epaulette bar', 0.34, 1.487, 0, 0.19, 0.008, 0.06, '#b08d3c'); }
  if (o.pockets) add.m('pocket flap', 0.15, 0.98, 0.1585, 0.15, 0.05, 0.016, o.pockets);
  if (o.medals) o.medals.forEach(([x, y, col], i) => add('medal ' + i, x, y, 0.1585, 0.04, 0.05, 0.016, col));
  if (o.ribbon) o.ribbon.forEach(([x, y, col], i) => add('ribbon ' + i, x, y, 0.1585, 0.024, 0.012, 0.016, col));
  if (o.sash) { add('sash', 0, 1.1, 0.1585, 0.1, 0.62, 0.016, o.sash); }
}
/* ---------- costume list ---------- */
const COSTUMES = [
  { id: 'napoleon', name: 'Napoleon Bonaparte', era: 'Emperor of the French, 1804', note: 'Black bicorne worn sideways with a tricolour cockade, green colonel\'s coat with red facings and gold epaulettes, white waistcoat, breeches and tall boots. One hand tucked into the waistcoat.',
    hat: ['bicorne', '#17171a'], hair: ['napoleon', '#6a4a30'], must: ['none'], sw: ['#2f4a3a', '#b02a2a', '#c9a24a', '#e9e5d6', '#17171a'],
    build(a, h) { body(a, { coat: '#2f4a3a', pants: '#e9e5d6', boots: '#17171a', handInVest: true, collar: '#b02a2a', epaulettes: '#c9a24a', vest: '#efebdc', lapel: '#b02a2a', buttons: '#d6b45a', buttonsY: [1.28, 1.14, 1.0], belt: '#e8e3d2', cuff: null, shirtCollar: '#f1eee4', sash: null, medals: [[-0.17, 1.2, '#d6b45a']], ribbon: [] });
      a.m('red facing', 0.267, 1.0, 0, 0.012, 0.3, 0.1, '#b02a2a');
      a('arm L', -0.345, 1.29, 0, 0.15, 0.3, 0.2, '#2f4a3a'); a('arm L low', -0.345, 0.93, 0, 0.15, 0.42, 0.2, '#2f4a3a'); a('hand L', -0.345, 0.69, 0.008, 0.125, 0.14, 0.16, HAND); a('cuff L', -0.345, 0.79, 0, 0.158, 0.05, 0.208, '#b02a2a');
      a('arm R up', 0.345, 1.29, 0, 0.15, 0.3, 0.2, '#2f4a3a'); a('forearm R', 0.215, 1.1, 0.205, 0.34, 0.13, 0.17, '#2f4a3a'); a('cuff R', 0.07, 1.1, 0.205, 0.04, 0.138, 0.178, '#b02a2a'); a('hand R', 0.03, 1.1, 0.2, 0.08, 0.1, 0.1, HAND); a('legion', 0.17, 1.34, 0.1655, 0.05, 0.05, 0.016, '#d6b45a');
    } },
  { id: 'churchill', name: 'Winston Churchill', era: 'Prime Minister, 1940', note: 'Black homburg, charcoal chalk-stripe three-piece suit, polka-dot bow tie, pocket watch chain and a cigar. Balding fringe, heavy brow.',
    hat: ['homburg', '#161619', '#0d0d0f'], hair: ['fringe', '#c9c4b8'], must: ['none'], extra: 'cigar', sw: ['#343842', '#1f2229', '#2b4f9a', '#d6b45a', '#e9e5d6'],
    build(a) { body(a, { coat: '#343842', pants: '#343842', stripe: '#4a4f5c', vest: '#2c2f38', lapel: '#272a33', shirt: '#eeeade', bow: '#2b4f9a', dots: true, shirtCollar: '#eeeade', buttons: '#d6b45a', buttonsY: [1.04, 0.94], cuff: '#eeeade', pockets: null });
      a('watch chain', 0.06, 1.1, 0.1805, 0.14, 0.01, 0.008, '#d6b45a'); a('watch fob', 0.13, 1.07, 0.1805, 0.03, 0.04, 0.008, '#d6b45a'); a('pocket square', -0.18, 1.2, 0.1605, 0.07, 0.05, 0.012, '#f2eee2');
    } },
  { id: 'fdr', name: 'Franklin D. Roosevelt', era: 'President, 1940s', note: 'Grey felt fedora, navy naval cape fastened with a gold chain, pince-nez, dark suit and a long cigarette holder. Warm, wide smile.',
    hat: ['fedora', '#6e7075', '#2b2d33'], hair: ['sidepart', '#8a8a8a'], must: ['none'], extra: 'pince', sw: ['#1f2d4a', '#6e7075', '#d6b45a', '#e9e5d6', '#2b2d33'],
    build(a) { body(a, { coat: '#262c3a', pants: '#262c3a', shirt: '#f0ece0', tie: '#7a2430', shirtCollar: '#f0ece0', lapel: '#20252f', buttons: '#d6b45a', buttonsY: [1.04, 0.92], cuff: '#f0ece0' });
      a('cape', 0, 1.215, 0, 0.8, 0.46, 0.4, '#1f2d4a'); a('cape lower', 0, 0.93, -0.005, 0.74, 0.1, 0.39, '#1f2d4a'); a('cape collar', 0, 1.4575, 0, 0.34, 0.04, 0.27, '#2b3d62'); a('chain', 0, 1.355, 0.2105, 0.2, 0.012, 0.012, '#d6b45a'); a.m('clasp', 0.11, 1.355, 0.2155, 0.034, 0.034, 0.02, '#d6b45a'); a('lining edge', 0, 1.225, 0.2025, 0.032, 0.44, 0.005, '#5a1f24');
    } },
  { id: 'degaulle', name: 'Charles de Gaulle', era: 'Free French leader, 1940', note: 'Tall French kepi with gold oak-leaf braid, khaki tunic with two stars on the shoulder, Sam Browne belt and a short moustache. Stands very upright.',
    hat: ['kepi', '#2f3a52', '#c9a24a'], hair: ['crop', '#4a3a2c'], must: ['pencil', '#4a3a2c'], sw: ['#a8996a', '#2f3a52', '#c9a24a', '#5c4a2c', '#e9e5d6'],
    build(a) { body(a, { coat: '#a8996a', pants: '#a8996a', shoe: '#2a1d14', shirt: '#e4dfcc', tie: '#2a2a2a', shirtCollar: '#e4dfcc', lapel: '#8f8157', buttons: '#d6b45a', buttonsY: [1.04, 0.92, 0.8], belt: '#5c4a2c', pockets: '#9b8c5e', cuff: '#8f8157', armH: 0.62 });
      a('strap', 0.1, 1.15, 0.18, 0.05, 0.62, 0.008, '#5c4a2c'); a.m('star 1', 0.34, 1.42, 0.0, 0.05, 0.012, 0.05, '#e6e6e6'); a('badge', -0.12, 1.2, 0.1685, 0.05, 0.04, 0.012, '#c9a24a');
    } },
  { id: 'monty', name: 'Field Marshal, British Army', era: 'North Africa, 1942', note: 'Black beret with two badges, khaki battledress with a high collar, webbing belt, and a bristling moustache. Practical and plain.',
    hat: ['beret', '#222428'], hair: ['crop', '#7a6a58'], must: ['chevron', '#6a5a48'], sw: ['#8c8a63', '#222428', '#c9a24a', '#5b5233', '#e9e5d6'],
    build(a) { body(a, { coat: '#8c8a63', pants: '#8c8a63', shoe: '#3a2b1a', collar: '#8c8a63', shirtCollar: '#d8d2ba', tie: '#4c5a3a', buttons: '#5b5233', buttonsY: [1.28, 1.16], belt: '#6d6a44', pockets: '#7d7b58', cuff: '#7d7b58', epaulettes: '#7d7b58', ribbon: [[-0.19, 1.22, '#3a6bb0'], [-0.16, 1.22, '#b8322c'], [-0.13, 1.22, '#d6b45a']] });
      a('webbing', 0, 0.78, 0, 0.564, 0.03, 0.324, '#6b6a49'); a.m('gaiter', 0.115, 0.14, 0.0, 0.226, 0.12, 0.264, '#6b6a49');
    } },
  { id: 'raf', name: 'RAF Fighter Pilot', era: 'Battle of Britain, 1940', note: 'Brown leather flying helmet with goggles pushed up, blue-grey tunic, yellow life vest, silk scarf and a handlebar moustache.',
    hat: ['flying', '#6a4326'], hair: ['crop', '#5a4a38'], must: ['handlebar', '#7a5a38'], sw: ['#5b6b7e', '#6a4326', '#e3c33f', '#e9e5d6', '#b8322c'],
    build(a) { body(a, { coat: '#5b6b7e', pants: '#4f5d70', shoe: '#2d2016', shirt: '#cfd8e0', tie: '#2f3a52', shirtCollar: '#cfd8e0', buttons: '#d6b45a', buttonsY: [1.0, 0.9], belt: '#2d2016', cuff: '#4f5d70', ribbon: [[-0.19, 1.22, '#3a6bb0'], [-0.16, 1.22, '#b8322c']], medals: [[-0.17, 1.3, '#c9d6e0']] });
      a('life vest L', -0.16, 1.2, 0.17, 0.12, 0.44, 0.04, '#e3c33f'); a('life vest R', 0.16, 1.2, 0.17, 0.12, 0.44, 0.04, '#e3c33f'); a('vest top', 0, 1.375, 0.168, 0.4, 0.06, 0.036, '#e3c33f'); a('scarf', 0, 1.425, 0.095, 0.3, 0.06, 0.25, '#f1eee4'); a('scarf tail', 0.06, 1.3, 0.2205, 0.06, 0.24, 0.015, '#f1eee4');
    } },
  { id: 'gi', name: 'US Infantry Officer', era: 'Normandy, 1944', note: 'Olive M1 helmet with net band, field jacket with cartridge belt, scarf-style collar, and a chinstrap beard-free square jaw.',
    hat: ['helmet', '#5b6338'], hair: ['buzz', '#4a3a2c'], must: ['none'], sw: ['#6b6f3f', '#5b6338', '#8a7a4a', '#3d3a26', '#e9e5d6'],
    build(a) { body(a, { coat: '#6b6f3f', pants: '#7a7547', boots: '#4a3a24', shirt: '#b9b589', tie: '#4d4a2c', shirtCollar: '#b9b589', buttons: '#4a4a2c', buttonsY: [1.28, 1.16, 1.04], belt: '#8a7a4a', pockets: '#5f6337', cuff: '#5f6337', ribbon: [[-0.19, 1.22, '#b8322c'], [-0.16, 1.22, '#3a6bb0']] });
      a('bandolier', 0.12, 1.12, 0.1695, 0.08, 0.7, 0.006, '#8a7a4a'); a.m('ammo pouch', 0.14, 0.76, 0.1625, 0.1, 0.08, 0.03, '#8a7a4a'); a('canteen', 0.3, 0.78, -0.17, 0.12, 0.16, 0.06, '#6b6f3f');
    } },
  { id: 'soviet', name: 'Red Army Marshal', era: 'Eastern Front, 1943', note: 'Fur ushanka with a red star, long grey-brown greatcoat with double rows of buttons and red collar tabs, high boots and a sweeping moustache.',
    hat: ['ushanka', '#7d6a52'], hair: ['crop', '#3a2e26'], must: ['walrus', '#3a2e26'], sw: ['#6f6a58', '#7d6a52', '#c42b2b', '#d6b45a', '#2a2218'],
    build(a) { body(a, { coat: '#6f6a58', pants: '#6f6a58', boots: '#1d1712', collar: '#6f6a58', shirtCollar: '#d8d2ba', buttons: '#d6b45a', buttonsY: [1.3, 1.18, 1.06, 0.94], belt: '#3a2e26', skirt: '#6f6a58', epaulettes: '#8a7a3a', cuff: '#5e5a49', ribbon: [] });
      a.m('collar tab', 0.13, 1.4, 0.1215, 0.07, 0.05, 0.012, '#b3262a'); a.m('collar tab gold', 0.13, 1.4, 0.1285, 0.04, 0.012, 0.008, '#d6b45a');
    } },
  { id: 'navy', name: 'Naval Captain', era: 'Atlantic convoy, 1941', note: 'White-topped peaked cap with gold anchor badge and braided visor, navy double-breasted coat with four gold sleeve stripes, and a full beard.',
    hat: ['navy', '#f1eee2'], hair: ['sidepart', '#8a8e92'], must: ['chinstrap', '#8a8e92'], sw: ['#1b2538', '#f1eee2', '#d6b45a', '#16202f', '#8a8e92'],
    build(a) { body(a, { coat: '#1b2538', pants: '#1b2538', shirt: '#eeeade', tie: '#111', shirtCollar: '#eeeade', buttons: '#d6b45a', buttonsY: [1.28, 1.16, 1.04, 0.92], belt: null, epaulettes: '#1b2538', cuff: '#1b2538', medals: [[-0.17, 1.24, '#d6b45a']] });
      for (let i = 0; i < 4; i++) a.m('sleeve stripe ' + i, 0.345, 0.9 + i * 0.045, 0, 0.158, 0.02, 0.208, '#d6b45a');
    } },
  { id: 'noir', name: 'Trench-coat Detective', era: 'London, 1944', note: 'Dark snap-brim fedora, belted stone trench coat with epaulette straps and a popped collar, striped tie, pencil moustache.',
    hat: ['fedora', '#2a2c33', '#101114'], hair: ['slick', '#2a2018'], must: ['pencil', '#2a2018'], sw: ['#a99a7b', '#2a2c33', '#7a1f24', '#6d5a3a', '#e9e5d6'],
    build(a) { body(a, { coat: '#a99a7b', pants: '#2d2d34', shirt: '#eee9dc', tie: '#7a1f24', shirtCollar: '#eee9dc', buttons: '#6d5a3a', buttonsY: [1.28, 1.16, 1.04], belt: '#6d5a3a', skirt: '#a99a7b', lapel: '#95886a', epaulettes: '#95886a', cuff: '#95886a', pockets: '#95886a' });
      a.m('storm flap', 0.19, 1.3, 0.1655, 0.1, 0.18, 0.008, '#95886a'); a('collar up', 0, 1.455, -0.06, 0.34, 0.06, 0.09, '#95886a');
    } },
  { id: 'lincoln', name: 'Abraham Lincoln', era: 'President, 1860s', note: 'Tall silk stovepipe hat, black frock coat, high white collar with a black bow tie, and a chin curtain beard with no moustache.',
    hat: ['stovepipe', '#1b1b1f'], hair: ['wild', '#1f1812'], must: ['chinstrap', '#1f1812'], sw: ['#1b1b1f', '#e9e5d6', '#1f1812', '#6b6b73', '#d6b45a'],
    build(a) { body(a, { coat: '#1b1b1f', pants: '#1b1b1f', shirt: '#eee9dc', bow: '#111', shirtCollar: '#eee9dc', vest: '#222228', skirt: '#1b1b1f', buttons: '#2f2f36', buttonsY: [1.06, 0.94], cuff: '#eee9dc', lapel: '#24242a' });
      a('watch chain', 0, 1.0, 0.1805, 0.16, 0.01, 0.008, '#d6b45a');
    } },
  { id: 'antoinette', name: 'Marie Antoinette', era: 'Queen of France, 1780s', note: 'Towering powdered wig with a plume, powder-blue court gown with a lace collar, pink stomacher bow, pearls and a wide skirt.',
    hat: ['none'], hair: ['wig', '#e9e6e0'], must: ['none'], sw: ['#9ec4dc', '#e9e6e0', '#d98fa8', '#f3efe3', '#c9a24a'],
    build(a) { body(a, { coat: '#9ec4dc', dress: '#9ec4dc', dressW: 1.12, hem: '#e9e6e0', stock: '#e8e4d8', shoe: '#c9a24a', shirt: '#f1eee4', bow: '#d98fa8', collar: '#f1eee4', pearls: true, cuff: '#f1eee4' }); } },
  { id: 'victoria', name: 'Queen Victoria', era: 'Queen of the United Kingdom, 1890s', note: 'Black mourning dress with a white lace collar and brooch, white widow\'s cap with a long veil, and a low bun beneath.',
    hat: ['widowcap', '#f1eee4'], hair: ['bun', '#b0aca0'], must: ['none'], sw: ['#16161a', '#f1eee4', '#d6b45a', '#b0aca0', '#3a3a42'],
    build(a) { body(a, { coat: '#16161a', dress: '#16161a', dressW: 1.05, hem: '#2a2a30', stock: '#16161a', shoe: '#0e0e10', collar: '#f1eee4', brooch: '#d6b45a', buttons: '#2f2f36', buttonsY: [1.1, 0.98], cuff: '#f1eee4' }); } },
  { id: 'eleanor', name: 'Eleanor Roosevelt', era: 'First Lady, 1940s', note: 'Navy day dress with a white collar and pearls, a small lavender pillbox hat with a hat pin, and a low grey bun.',
    hat: ['pillbox', '#8a6fa0'], hair: ['bun', '#b0aca0'], must: ['none'], sw: ['#2f4a6e', '#f3efe3', '#8a6fa0', '#b0aca0', '#1a1a1e'],
    build(a) { body(a, { coat: '#2f4a6e', dress: '#2f4a6e', hem: '#f3efe3', stock: '#2a2a30', shoe: '#1a1a1e', collar: '#f3efe3', pearls: true, buttons: '#f3efe3', buttonsY: [1.24, 1.12, 1.0], cuff: '#f3efe3' }); } },
  { id: 'rosie', name: 'Rosie the Riveter', era: 'Home front, 1943', note: 'Red polka-dot bandana knotted on top, rolled-sleeve blue work shirt, denim trousers, a leather belt and sturdy boots, with victory-roll curls.',
    hat: ['bandana', '#c8323a'], hair: ['victory', '#3a2a1e'], must: ['none'], sw: ['#4a79ae', '#2f4f7a', '#c8323a', '#3a2c1e', '#f3efe3'],
    build(a) { body(a, { coat: '#4a79ae', pants: '#2f4f7a', boots: '#3a2c1e', collar: '#4a79ae', pockets: '#3d6490', buttons: '#c9d6e0', buttonsY: [1.28, 1.16, 1.04], belt: '#3a2c1e', cuff: '#4a79ae', shirtCollar: '#d8e0ea' }); } },
  { id: 'thatcher', name: 'Margaret Thatcher', era: 'Prime Minister, 1980s', note: 'Powder-blue skirt suit with a white pussy-bow blouse, pearls and a brooch, plus swept-up blonde hair. A narrow skirt and sensible shoes.',
    hat: ['none'], hair: ['bouffant', '#d8c58a'], must: ['none'], sw: ['#3f6aa8', '#f3efe3', '#d8c58a', '#d6b45a', '#1a1a1e'],
    build(a) { body(a, { coat: '#3f6aa8', dress: '#3f6aa8', dressW: 0.82, hem: '#35598f', stock: '#2a2a30', shoe: '#1a1a1e', shirt: '#f3efe3', bow: '#f3efe3', dots: false, lapel: '#35598f', pearls: true, brooch: '#d6b45a', buttons: '#d6b45a', buttonsY: [1.0, 0.9], cuff: '#35598f' }); } },
  { id: 'golda', name: 'Golda Meir', era: 'Prime Minister of Israel, 1970s', note: 'Muted plum dress with a white collar and a simple necklace, sensible shoes, and silver hair in a low bun.',
    hat: ['none'], hair: ['bun', '#b0aca0'], must: ['none'], sw: ['#6b5a7a', '#f1eee4', '#b0aca0', '#2a2018', '#d6b45a'],
    build(a) { body(a, { coat: '#6b5a7a', dress: '#6b5a7a', hem: '#574a64', stock: '#2a2a30', shoe: '#2a2018', collar: '#f1eee4', pearls: true, buttons: '#d6b45a', buttonsY: [1.24, 1.12], cuff: '#574a64' }); } },
  { id: 'ats', name: 'Women\'s Army Officer', era: 'Auxiliary Territorial Service, 1944', note: 'Khaki jacket and skirt with brass buttons, shirt and tie, shoulder straps, a side cap with badge, and a neat bob.',
    hat: ['sidecap', '#8c8a63'], hair: ['bob', '#5a3a22'], must: ['none'], sw: ['#8c8a63', '#d8d2ba', '#4c5a3a', '#d6b45a', '#3a2b1a'],
    build(a) { body(a, { coat: '#8c8a63', dress: '#8c8a63', dressW: 0.9, hem: '#7d7b58', stock: '#2a2a30', shoe: '#3a2b1a', shirt: '#d8d2ba', tie: '#4c5a3a', shirtCollar: '#d8d2ba', lapel: '#7d7b58', buttons: '#d6b45a', buttonsY: [1.04, 0.92], epaulettes: '#7d7b58', pockets: '#7d7b58', cuff: '#7d7b58', ribbon: [[-0.19, 1.22, '#3a6bb0'], [-0.16, 1.22, '#b8322c']] }); } },
];
/* hats / hair / mustache catalogue used by the lineup views */
const CATALOG = {
  hats: [['Fedora', 'fedora', '#3b3d45', '#5a1f1f'], ['Homburg', 'homburg', '#1b1b1e', '#0d0d0f'], ['Stovepipe', 'stovepipe', '#1b1b1f', '#2a2a30'], ['Bicorne', 'bicorne', '#17171a'], ['Kepi', 'kepi', '#2f3a52', '#c9a24a'], ['Beret', 'beret', '#2a2c30'], ['Ushanka', 'ushanka', '#7d6a52'], ['M1 helmet', 'helmet', '#5b6338'], ['Naval cap', 'navy', '#f1eee2'], ['Flying helmet', 'flying', '#6a4326'], ['Pillbox', 'pillbox', '#8a6fa0'], ['Bandana', 'bandana', '#c8323a'], ['Widow\'s cap', 'widowcap', '#f1eee4'], ['Side cap', 'sidecap', '#8c8a63']],
  hair: [['Slicked back', 'slick', '#2a2018'], ['Side part', 'sidepart', '#7a5a38'], ['Crop', 'crop', '#4a3a2c'], ['Curls and forelock', 'napoleon', '#6a4a30'], ['Balding fringe', 'fringe', '#c9c4b8'], ['Long and wavy', 'wave', '#5a3a22'], ['Buzz cut', 'buzz', '#3a2e26'], ['Wild', 'wild', '#1f1812'], ['Low bun', 'bun', '#b0aca0'], ['Bob', 'bob', '#5a3a22'], ['Victory rolls', 'victory', '#3a2a1e'], ['Powdered wig', 'wig', '#e9e6e0'], ['Swept-up volume', 'bouffant', '#d8c58a']],
  must: [['Pencil', 'pencil', '#2a2018'], ['Chevron', 'chevron', '#5a4030'], ['Handlebar', 'handlebar', '#7a5a38'], ['Walrus', 'walrus', '#3a2e26'], ['Imperial', 'imperial', '#4a3a2c'], ['Horseshoe', 'horseshoe', '#2a2018'], ['Chin curtain', 'chinstrap', '#1f1812']],
};
function buildCostume(co) { const list = [], a = mkAdder(list); head(a, {}); co.build(a); HAIR[co.hair[0]](a, co.hair[1]); MUST[co.must[0]](a, co.must[1] || co.hair[1]); HATS[co.hat[0]](a, co.hat[1], co.hat[2]); extras(a, co); return list; }
function extras(a, co) {
  if (co.extra === 'cigar') { a('cigar', 0.11, 1.575, 0.31, 0.04, 0.04, 0.16, '#6a4326'); a('cigar band', 0.11, 1.575, 0.30, 0.044, 0.044, 0.02, '#c9a24a'); a('cigar tip', 0.11, 1.575, 0.395, 0.034, 0.034, 0.012, '#d0602a'); }
  if (co.extra === 'pince') { a.m('lens', 0.085, 1.74, 0.2475, 0.1, 0.08, 0.008, '#cfe6f2'); a.m('rim h', 0.085, 1.786, 0.2475, 0.12, 0.012, 0.01, '#b08d3c'); a.m('rim l', 0.085, 1.694, 0.2475, 0.12, 0.012, 0.01, '#b08d3c'); a('pince bridge', 0, 1.755, 0.2475, 0.04, 0.012, 0.01, '#b08d3c'); a('cig holder', 0.12, 1.59, 0.34, 0.016, 0.016, 0.22, '#1a1a1a'); a('cigarette', 0.12, 1.59, 0.46, 0.02, 0.02, 0.05, '#f1eee2'); }
}
function buildHead(group, kind, key, col, col2) { const list = [], a = mkAdder(list); head(a, {}); if (group === 'hats') { HAIR.crop(a, '#5a4a38'); HATS[key](a, col, col2); } else if (group === 'hair') HAIR[key](a, col); else { MUST[key](a, col); HAIR.crop(a, '#5a4a38'); } return list; }
/* ---------- check: no same-facing coplanar faces with overlapping area ---------- */
/* a face is hidden when the space just outside it lies inside some other box that also covers its centre */
function hidden(list, self, ax, sg, c, s) {
  const pt = c.slice(); pt[ax] += sg * (s[ax] / 2 + 0.003);
  for (let k = 0; k < list.length; k++) { if (k === self) continue; const q = list[k], qc = [q.x, q.y, q.z], qs = [q.w, q.h, q.d]; let inn = true; for (let o = 0; o < 3; o++) if (pt[o] < qc[o] - qs[o] / 2 || pt[o] > qc[o] + qs[o] / 2) inn = false; if (inn) return true; }
  return false;
}
function checkOverlaps(list) {
  const bad = [], EPS = 0.0016, OV = 0.003;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const A = list[i], B = list[j], ac = [A.x, A.y, A.z], bc = [B.x, B.y, B.z], as = [A.w, A.h, A.d], bs = [B.w, B.h, B.d];
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      const pa = ac[ax] + sg * as[ax] / 2, pb = bc[ax] + sg * bs[ax] / 2; if (Math.abs(pa - pb) > EPS) continue;
      let ok = true; for (let o = 0; o < 3; o++) if (o !== ax) { const lo = Math.max(ac[o] - as[o] / 2, bc[o] - bs[o] / 2), hi = Math.min(ac[o] + as[o] / 2, bc[o] + bs[o] / 2); if (hi - lo <= OV) ok = false; }
      if (ok && !hidden(list, i, ax, sg, ac, as) && !hidden(list, j, ax, sg, bc, bs)) bad.push([A.n, B.n, 'xyz'[ax] + (sg > 0 ? '+' : '-')]);
    }
  }
  return bad;
}
/* ---------- game adapter: map the standing-figure boxes onto the seated rig ---------- */
const hex = (s) => { const n = parseInt(s.slice(1, 7), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map((v) => Math.pow(v, 2.2)); };
const HX = 0.26 / 0.46, HY = 0.26 / 0.48, HZ = 0.26 / 0.46;       // head box: parts 0.46x0.48x0.46 -> game 0.26 cube centred at y 0.675
const TX = 0.44 / 0.54, TY = 0.44 / 0.64, TZ = 0.25 / 0.30;       // torso box: parts 0.54x0.64x0.30 at y 1.12 -> game 0.44x0.44x0.25 at y 0.2
const hp = (p) => ({ t: [p.x * HX, 0.675 + (p.y - 1.70) * HY, p.z * HZ], s: [p.w * HX, p.h * HY, p.d * HZ], c: hex(p.c) });
const tp = (p) => ({ t: [p.x * TX, 0.2 + (p.y - 1.12) * TY, p.z * TZ], s: [p.w * TX, p.h * TY, p.d * TZ], c: hex(p.c) });
const SKIPT = /^(leg|boot|shoe|trouser|torso|arm|forearm|hand|cuff|sleeve|gaiter|skirt|back vent|canteen|red facing|head|neck)/;
const HAIRC = [['Black', '#1f1812'], ['Dark brown', '#4a3a2c'], ['Brown', '#6a4a30'], ['Auburn', '#8a4426'], ['Blond', '#c9a85a'], ['Grey', '#b0aca0']];
const HATNAMES = { pillbox: 'Pillbox', bandana: 'Bandana', widowcap: 'Widow\'s cap', sidecap: 'Side cap', none: 'No hat', fedora: 'Fedora', homburg: 'Homburg', stovepipe: 'Stovepipe', bicorne: 'Bicorne', kepi: 'Kepi', beret: 'Beret', ushanka: 'Ushanka', helmet: 'M1 helmet', navy: 'Naval cap', flying: 'Flying helmet' };
const HAIRNAMES = { bun: 'Low bun', bob: 'Bob', victory: 'Victory rolls', wig: 'Powdered wig', bouffant: 'Swept-up', none: 'Bald', crop: 'Crop', slick: 'Slicked', sidepart: 'Side part', buzz: 'Buzz', wave: 'Long wavy', wild: 'Wild', fringe: 'Balding', napoleon: 'Curls' };
const MUSTNAMES = { none: 'None', pencil: 'Pencil', chevron: 'Chevron', handlebar: 'Handlebar', walrus: 'Walrus', imperial: 'Imperial', horseshoe: 'Horseshoe', chinstrap: 'Chin curtain' };
const hatDef = (k) => { const e = CATALOG.hats.find((x) => x[1] === k); return e ? [e[2], e[3]] : ['#222222', '#555555']; };
const cache = {};
/* spec: {costume: id|'none', hat, hair, hairCol, must}. Returns {head:[..], torso:[..], coat, pants, shoes, ownShirt} */
function fit(spec) {
  spec = { costume: spec.costume || 'none', hat: HATS[spec.hat] ? spec.hat : 'none', hair: HAIR[spec.hair] ? spec.hair : 'none', hairCol: spec.hairCol | 0, must: MUST[spec.must] ? spec.must : 'none' };
  const key = JSON.stringify(spec); if (cache[key]) return cache[key];
  const co = spec.costume && spec.costume !== 'none' ? COSTUMES.find((c) => c.id === spec.costume) : null;
  const hl = [], ha = mkAdder(hl); let out;
  if (co) {
    HAIR[co.hair[0]](ha, co.hair[1]); MUST[co.must[0]](ha, co.must[1] || co.hair[1]); HATS[co.hat[0]](ha, co.hat[1], co.hat[2]); extras(ha, co);
    const bl = [], ba = mkAdder(bl); co.build(ba); const o = ba.opts || {};
    const coat = hex(o.coat), longCoat = !!o.skirt || /trench|greatcoat/.test(co.note);
    const lap = o.dress ? [{ t: [0, 0.125, 0.14], s: [0.5 * (o.dressW || 1), 0.05, 0.56], c: hex(o.dress) }, { t: [0, 0.01, 0.415], s: [0.46 * (o.dressW || 1), 0.2, 0.04], c: hex(o.hem && o.hem.length === 7 ? o.dress : o.dress) }] : [];
    out = { head: hl.map(hp), torso: lap.concat(bl.filter((p) => !SKIPT.test(p.n) && p.y > 0.72 && p.y < 1.52 && Math.abs(p.x) < 0.45).map(tp)), coat, pants: hex(o.dress ? (o.stock || '#2a2a30') : longCoat ? o.coat : (o.pants || o.coat)), shoes: hex(o.boots || o.shoe || '#1a1412'), ownShirt: true, name: co.name };
  } else {
    const hair = HAIRC[spec.hairCol | 0] || HAIRC[1], hd = hatDef(spec.hat);
    HAIR[spec.hair || 'none'](ha, hair[1]); MUST[spec.must || 'none'](ha, hair[1]); HATS[spec.hat || 'none'](ha, hd[0], hd[1]);
    out = { head: hl.map(hp), torso: [], ownShirt: false };
  }
  return (cache[key] = out);
}
function raw(kind, key) {
  if (kind === 'costume') { const co = COSTUMES.find((c) => c.id === key); return co ? buildCostume(co) : buildHead('hair', '', 'none'); }
  const g = kind === 'hat' ? 'hats' : kind === 'hair' ? 'hair' : 'must', e = CATALOG[g].find((x) => x[1] === key);
  return e ? buildHead(g, '', key, kind === 'must' ? e[2] : e[2], e[3]) : buildHead('hair', '', 'none');
}
return { raw, COSTUMES, CATALOG, HAIRC, HATNAMES, HAIRNAMES, MUSTNAMES, fit, checkOverlaps, HAIR_KEYS: Object.keys(HAIR).filter((k) => k !== 'wig' && k !== 'bouffant'), HAT_KEYS: Object.keys(HATS), MUST_KEYS: Object.keys(MUST) };
})();
