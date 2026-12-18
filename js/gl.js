/* Minimal raw-WebGL engine: matrices, mesh builder, textures, one lit/fogged shader. No libraries. */
'use strict';
const M4 = {
  ident() { return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); },
  mul(a, b) { // a*b, column-major
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k*4+r] * b[c*4+k];
      o[c*4+r] = s;
    }
    return o;
  },
  persp(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2), o = new Float32Array(16);
    o[0] = t / asp; o[5] = t; o[10] = (f+n)/(n-f); o[11] = -1; o[14] = 2*f*n/(n-f); return o;
  },
  lookAt(e, c, u) {
    let zx=e[0]-c[0], zy=e[1]-c[1], zz=e[2]-c[2]; let l=Math.hypot(zx,zy,zz)||1; zx/=l; zy/=l; zz/=l;
    let xx=u[1]*zz-u[2]*zy, xy=u[2]*zx-u[0]*zz, xz=u[0]*zy-u[1]*zx; l=Math.hypot(xx,xy,xz)||1; xx/=l; xy/=l; xz/=l;
    const yx=zy*xz-zz*xy, yy=zz*xx-zx*xz, yz=zx*xy-zy*xx;
    return new Float32Array([xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0,
      -(xx*e[0]+xy*e[1]+xz*e[2]), -(yx*e[0]+yy*e[1]+yz*e[2]), -(zx*e[0]+zy*e[1]+zz*e[2]), 1]);
  },
  T(x, y, z) { const m = M4.ident(); m[12]=x; m[13]=y; m[14]=z; return m; },
  S(x, y, z) { const m = M4.ident(); m[0]=x; m[5]=y===undefined?x:y; m[10]=z===undefined?x:z; return m; },
  RX(a) { const m = M4.ident(), c=Math.cos(a), s=Math.sin(a); m[5]=c; m[6]=s; m[9]=-s; m[10]=c; return m; },
  RY(a) { const m = M4.ident(), c=Math.cos(a), s=Math.sin(a); m[0]=c; m[2]=-s; m[8]=s; m[10]=c; return m; },
  RZ(a) { const m = M4.ident(), c=Math.cos(a), s=Math.sin(a); m[0]=c; m[1]=s; m[4]=-s; m[5]=c; return m; },
  /* rotate by matrix R about pivot p */
  about(R, p) { return M4.mul(M4.T(p[0],p[1],p[2]), M4.mul(R, M4.T(-p[0],-p[1],-p[2]))); },
  xform(m, p) { return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]; },
};

/* ---------- Mesh builder (interleaved pos3 nor3 uv2 col3) ---------- */
class MB {
  constructor() { this.d = []; }
  vert(p, n, uv, c) { this.d.push(p[0],p[1],p[2], n[0],n[1],n[2], uv[0],uv[1], c[0],c[1],c[2]); }
  quad(a, b, c, d, n, uv, col) { // corners ccw; uv = [u0,v0,u1,v1]
    const [u0,v0,u1,v1] = uv;
    this.vert(a,n,[u0,v1],col); this.vert(b,n,[u1,v1],col); this.vert(c,n,[u1,v0],col);
    this.vert(a,n,[u0,v1],col); this.vert(c,n,[u1,v0],col); this.vert(d,n,[u0,v0],col);
  }
  /* box centred at cx,cy,cz. uvs: tiles per metre (0 => whole texture per face). */
  box(cx, cy, cz, w, h, d, col = [1,1,1], uvs = 1, skip = {}) {
    const x0=cx-w/2, x1=cx+w/2, y0=cy-h/2, y1=cy+h/2, z0=cz-d/2, z1=cz+d/2;
    const U = (a) => uvs ? a*uvs : 1;
    if (!skip.top)    this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],[0,0,U(w),U(d)],col);
    if (!skip.bottom) this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],[0,0,U(w),U(d)],col);
    if (!skip.front)  this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],[0,0,U(w),U(h)],col);
    if (!skip.back)   this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],[0,0,U(w),U(h)],col);
    if (!skip.right)  this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],[0,0,U(d),U(h)],col);
    if (!skip.left)   this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],[0,0,U(d),U(h)],col);
    return this;
  }
  /* vertical cylinder / cone frustum from y0 (radius r0) to y1 (radius r1) */
  cyl(cx, y0, y1, cz, r0, r1, seg = 16, col = [1,1,1], caps = true, uvs = 1) {
    const h = y1 - y0, sl = Math.atan2(r0 - r1, h);
    for (let i = 0; i < seg; i++) {
      const a0 = i/seg*Math.PI*2, a1 = (i+1)/seg*Math.PI*2;
      const c0=Math.cos(a0), s0=Math.sin(a0), c1=Math.cos(a1), s1=Math.sin(a1);
      const n0=[c0*Math.cos(sl),Math.sin(sl),s0*Math.cos(sl)], n1=[c1*Math.cos(sl),Math.sin(sl),s1*Math.cos(sl)];
      const u0 = i/seg*(uvs?uvs:1), u1 = (i+1)/seg*(uvs?uvs:1), vv = uvs ? h*uvs : 1;
      this.vert([cx+c0*r0,y0,cz+s0*r0],n0,[u0,vv],col); this.vert([cx+c1*r0,y0,cz+s1*r0],n1,[u1,vv],col); this.vert([cx+c1*r1,y1,cz+s1*r1],n1,[u1,0],col);
      this.vert([cx+c0*r0,y0,cz+s0*r0],n0,[u0,vv],col); this.vert([cx+c1*r1,y1,cz+s1*r1],n1,[u1,0],col); this.vert([cx+c0*r1,y1,cz+s0*r1],n0,[u0,0],col);
      if (caps) {
        if (r1 > 0) { this.vert([cx,y1,cz],[0,1,0],[.5,.5],col); this.vert([cx+c1*r1,y1,cz+s1*r1],[0,1,0],[.5,.5],col); this.vert([cx+c0*r1,y1,cz+s0*r1],[0,1,0],[.5,.5],col); }
        if (r0 > 0) { this.vert([cx,y0,cz],[0,-1,0],[.5,.5],col); this.vert([cx+c0*r0,y0,cz+s0*r0],[0,-1,0],[.5,.5],col); this.vert([cx+c1*r0,y0,cz+s1*r0],[0,-1,0],[.5,.5],col); }
      }
    }
    return this;
  }
  sphere(cx, cy, cz, r, seg = 12, col = [1,1,1]) {
    for (let i = 0; i < seg; i++) for (let j = 0; j < seg*2; j++) {
      const p = (a, b) => { const th=a/seg*Math.PI, ph=b/(seg*2)*Math.PI*2; const n=[Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph)]; return {p:[cx+n[0]*r,cy+n[1]*r,cz+n[2]*r], n, uv:[b/(seg*2),a/seg]}; };
      const A=p(i,j),B=p(i+1,j),C=p(i+1,j+1),D=p(i,j+1);
      for (const t of [[A,B,C],[A,C,D]]) for (const v of t) this.vert(v.p,v.n,v.uv,col);
    }
    return this;
  }
  /* horizontal quad on the XZ plane, facing up, full 0..1 uv. w along x, d along z */
  plane(cx, cy, cz, w, d, col = [1,1,1], uvRepeat = [1,1], rot = 0) {
    const c=Math.cos(rot), s=Math.sin(rot), hx=w/2, hz=d/2;
    const P = (x,z) => [cx + x*c - z*s, cy, cz + x*s + z*c];
    this.quad(P(-hx,hz),P(hx,hz),P(hx,-hz),P(-hx,-hz),[0,1,0],[0,0,uvRepeat[0],uvRepeat[1]],col);
    return this;
  }
  /* vertical quad facing +z (rotate with matrix after build via transform) */
  wall(cx, cy, cz, w, h, nx, nz, col = [1,1,1], uvRepeat = [1,1]) { // normal in XZ
    const tx = -nz, tz = nx, hw = w/2, hh = h/2;
    const a=[cx-tx*hw,cy-hh,cz-tz*hw], b=[cx+tx*hw,cy-hh,cz+tz*hw], c=[cx+tx*hw,cy+hh,cz+tz*hw], d=[cx-tx*hw,cy+hh,cz-tz*hw];
    this.quad(a,b,c,d,[nx,0,nz],[uvRepeat[0],0,0,uvRepeat[1]],col);
    return this;
  }
  transform(m) { // transform existing verts in place (rigid + uniform scale)
    const d = this.d;
    for (let i = 0; i < d.length; i += 11) {
      const p = M4.xform(m, [d[i],d[i+1],d[i+2]]);
      const n = [m[0]*d[i+3]+m[4]*d[i+4]+m[8]*d[i+5], m[1]*d[i+3]+m[5]*d[i+4]+m[9]*d[i+5], m[2]*d[i+3]+m[6]*d[i+4]+m[10]*d[i+5]];
      const l = Math.hypot(n[0],n[1],n[2]) || 1;
      d[i]=p[0]; d[i+1]=p[1]; d[i+2]=p[2]; d[i+3]=n[0]/l; d[i+4]=n[1]/l; d[i+5]=n[2]/l;
    }
    return this;
  }
  append(o, m) { const c = new MB(); c.d = o.d.slice(); if (m) c.transform(m); this.d.push(...c.d); return this; }
}

/* ---------- Renderer ---------- */
const VS = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec2 aUV; attribute vec3 aCol;
uniform mat4 uVP; uniform mat4 uM; uniform float uSnap;
varying vec3 vP; varying vec3 vN; varying vec2 vUV; varying vec3 vC;
void main(){
  vec4 w = uM * vec4(aPos,1.0);
  vP = w.xyz;
  vN = mat3(uM) * aNor;
  vUV = aUV; vC = aCol;
  vec4 p = uVP * w;
  if (uSnap > 0.5) { vec2 g = vec2(240.0, 135.0); p.xy = floor(p.xy / p.w * g + 0.5) / g * p.w; } /* PS2 vertex wobble */
  gl_Position = p;
}`;
const FS = `
precision mediump float;
varying vec3 vP; varying vec3 vN; varying vec2 vUV; varying vec3 vC;
uniform sampler2D uTex; uniform float uUseTex; uniform vec4 uTint; uniform float uEmis;
uniform vec3 uCam; uniform vec3 uLP[6]; uniform vec3 uLC[6]; uniform vec3 uAmb; uniform vec3 uFog; uniform float uFogD;
uniform float uSpec; uniform float uRetro; uniform float uFlat; uniform vec4 uSpot;
void main(){
  vec4 base = vec4(vC,1.0) * uTint;
  if (uUseTex > 0.5) base *= texture2D(uTex, vUV);
  if (base.a < 0.05) discard;
  vec3 N = normalize(vN);
  vec3 V = normalize(uCam - vP);
  if (dot(N, V) < 0.0) N = -N;
  vec3 l = uAmb * (0.75 + 0.25 * N.y);
  vec3 sp = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    vec3 d = uLP[i] - vP; float dist = length(d); d /= dist;
    float att = 1.0 / (1.0 + 0.22 * dist * dist);
    if (i == 0 && uSpot.w > -1.5) att *= smoothstep(uSpot.w, uSpot.w + 0.22, dot(-d, uSpot.xyz));
    float nd = max(dot(N, d), 0.0);
    l += uLC[i] * nd * att;
    if (uSpec > 0.0) { vec3 h = normalize(d + V); sp += uLC[i] * pow(max(dot(N,h),0.0), 40.0) * att * uSpec; }
  }
  vec3 col = base.rgb * l + sp + base.rgb * uEmis;
  float fd = length(uCam - vP);
  float f = clamp(1.0 - exp(-fd * uFogD), 0.0, 1.0);
  col = mix(col, uFog, f);
  if (uRetro > 0.5) { /* posterise + ordered dither, PS2 flavour */
    float dth = (mod(gl_FragCoord.x, 2.0) * 0.5 + mod(gl_FragCoord.y, 2.0) * 0.25 - 0.375) / 28.0;
    col = floor((col + dth) * 28.0 + 0.5) / 28.0;
  }
  gl_FragColor = vec4(col, base.a * uTint.a);
}`;

class Renderer {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL not available');
    this.canvas = canvas;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = this.prog = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);
    this.u = {}; for (const n of ['uVP','uM','uSnap','uTex','uUseTex','uTint','uEmis','uCam','uLP','uLC','uAmb','uFog','uFogD','uSpec','uRetro','uSpot']) this.u[n] = gl.getUniformLocation(p, n);
    this.a = { pos: gl.getAttribLocation(p,'aPos'), nor: gl.getAttribLocation(p,'aNor'), uv: gl.getAttribLocation(p,'aUV'), col: gl.getAttribLocation(p,'aCol') };
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.textures = []; this.retro = true; this.snap = false;
    this.white = this.texFromCanvas(Object.assign(document.createElement('canvas'), { width: 2, height: 2 }), { repeat: true, noMip: true });
    gl.uniform1i(this.u.uTex, 0);
  }
  mesh(mb) {
    const gl = this.gl, buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mb.d), gl.STATIC_DRAW);
    return { buf, n: mb.d.length / 11 };
  }
  texFromCanvas(cv, opt = {}) {
    const gl = this.gl, t = gl.createTexture(), rec = { t, cv, opt };
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    this.textures.push(rec); this._params(rec); return rec;
  }
  _params(rec) {
    const gl = this.gl, { t, cv, opt } = rec; gl.bindTexture(gl.TEXTURE_2D, t);
    const pot = (n) => (n & (n - 1)) === 0;
    const ok = pot(cv.width) && pot(cv.height);
    const wrap = opt.repeat && ok ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    if (this.retro || !ok || opt.noMip) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, this.retro ? gl.NEAREST : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, this.retro ? gl.NEAREST : gl.LINEAR);
    } else {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }
  }
  updateTex(rec) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, rec.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, rec.cv); this._params(rec); }
  setRetro(on) { this.retro = on; for (const r of this.textures) this._params(r); }
  resize(scale) {
    const c = this.canvas, w = Math.max(2, Math.floor(c.clientWidth * scale)), h = Math.max(2, Math.floor(c.clientHeight * scale));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.gl.viewport(0, 0, c.width, c.height);
  }
  frame(vp, cam, lights, amb, fog, fogD) {
    const gl = this.gl;
    gl.clearColor(fog[0], fog[1], fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(this.u.uVP, false, vp); gl.uniform3fv(this.u.uCam, cam);
    const lp = new Float32Array(18), lc = new Float32Array(18);
    lights.slice(0, 6).forEach((l, i) => { lp.set(l.p, i*3); lc.set(l.c, i*3); });
    gl.uniform3fv(this.u.uLP, lp); gl.uniform3fv(this.u.uLC, lc);
    gl.uniform3fv(this.u.uAmb, amb); gl.uniform3fv(this.u.uFog, fog); gl.uniform1f(this.u.uFogD, fogD);
    const sp = this.spot || [0, 0, -1, -2]; gl.uniform4f(this.u.uSpot, sp[0], sp[1], sp[2], sp[3]);
    gl.uniform1f(this.u.uRetro, this.retro ? 1 : 0); gl.uniform1f(this.u.uSnap, this.snap ? 1 : 0);
  }
  draw(mesh, model, o = {}) {
    const gl = this.gl, a = this.a, S = 44;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
    gl.enableVertexAttribArray(a.pos); gl.vertexAttribPointer(a.pos, 3, gl.FLOAT, false, S, 0);
    gl.enableVertexAttribArray(a.nor); gl.vertexAttribPointer(a.nor, 3, gl.FLOAT, false, S, 12);
    gl.enableVertexAttribArray(a.uv);  gl.vertexAttribPointer(a.uv, 2, gl.FLOAT, false, S, 24);
    gl.enableVertexAttribArray(a.col); gl.vertexAttribPointer(a.col, 3, gl.FLOAT, false, S, 32);
    gl.uniformMatrix4fv(this.u.uM, false, model || M4.ident());
    const tint = o.tint || [1,1,1,1];
    gl.uniform4f(this.u.uTint, tint[0], tint[1], tint[2], tint[3] === undefined ? 1 : tint[3]);
    gl.uniform1f(this.u.uEmis, o.emis || 0); gl.uniform1f(this.u.uSpec, o.spec || 0);
    gl.activeTexture(gl.TEXTURE0);
    if (o.tex) { gl.bindTexture(gl.TEXTURE_2D, o.tex.t); gl.uniform1f(this.u.uUseTex, 1); } else gl.uniform1f(this.u.uUseTex, 0);
    gl.depthMask(o.noDepthWrite ? false : true);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
  }
}

/* project world point to CSS pixels; returns null if behind camera */
function projectToScreen(vp, p, w, h) {
  const x = vp[0]*p[0]+vp[4]*p[1]+vp[8]*p[2]+vp[12], y = vp[1]*p[0]+vp[5]*p[1]+vp[9]*p[2]+vp[13];
  const z = vp[2]*p[0]+vp[6]*p[1]+vp[10]*p[2]+vp[14], ww = vp[3]*p[0]+vp[7]*p[1]+vp[11]*p[2]+vp[15];
  if (ww <= 0.05) return null;
  return { x: (x/ww*0.5+0.5)*w, y: (1-(y/ww*0.5+0.5))*h, d: ww, z: z/ww };
}
