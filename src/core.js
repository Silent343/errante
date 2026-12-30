// Utilidades compartidas: constantes, ruido, GLSL y animaciones.
import * as THREE from 'three';
export const AU = 149597870.7, PC = 3.0856775814913673e13, LY = 9.4607304725808e12, R_SUN = 695700, R_E = 6371;
export const D2R = Math.PI / 180, R2D = 180 / Math.PI;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (x, a = 0, b = 1) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const wrapPi = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
export const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
export const rng = seed => { let a = Math.floor(seed * 4294967295) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// Ecuatorial J2000 (x,y,z) -> ejes de three.js (y arriba = polo norte celeste)
export const eq = (x, y, z) => V(x, z, -y);
export const raDec = (ra, de) => { ra *= D2R; de *= D2R; return eq(Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de)); };
export const llToVec = (lat, lon) => V(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
export const vecToLL = v => { const n = v.clone().normalize(); return { lat: Math.asin(clamp(n.y, -1, 1)), lon: Math.atan2(-n.z, n.x) }; };

const nf = new Intl.NumberFormat('es', { maximumFractionDigits: 1 }), nf0 = new Intl.NumberFormat('es', { maximumFractionDigits: 0 });
export const num = (x, d = 1) => Math.abs(x) >= 1000 ? nf0.format(x) : (d === 0 ? nf0 : nf).format(x);
export function dist(km) {
  if (km < 1) return num(km * 1000, 0) + ' m';
  if (km < 1e6) return num(km) + ' km';
  if (km < 0.1 * AU) return num(km / 1e6) + ' millones de km';
  if (km < 0.1 * LY) return num(km / AU) + ' UA';
  if (km < 1e6 * LY) return num(km / LY) + ' años luz';
  return num(km / LY / 1e6) + ' millones de años luz';
}

// Profundidad logarítmica propia: permite pasar de metros a años luz en una sola escena.
const FC = (1 / Math.log2(1e17)).toFixed(9);
export const LOGV = `varying float vLogW; void logz(){ vLogW=1.0+gl_Position.w*1000.0; gl_Position.z=0.0; }`; // la profundidad real la escribe logz() en el fragmento; aquí solo se evita recortar triángulos enormes
export const LOGF = `varying float vLogW; void logz(){ gl_FragDepth=log2(max(1e-6,vLogW))*${FC}; }`;
export const NOISE = `
vec3 _p(vec3 x){return mod(((x*34.0)+1.0)*x,289.0);} vec4 _p4(vec4 x){return mod(((x*34.0)+1.0)*x,289.0);}
float snoise(vec3 v){ const vec2 C=vec2(1.0/6.0,1.0/3.0); vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx); vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
 vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-0.5; i=mod(i,289.0);
 vec4 p=_p4(_p4(_p4(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
 vec4 j=p-49.0*floor(p*0.02040816326); vec4 x_=floor(j*0.142857142857); vec4 y_=floor(j-7.0*x_); vec4 x=x_*0.285714285714-0.928571428571; vec4 y=y_*0.285714285714-0.928571428571; vec4 h=1.0-abs(x)-abs(y);
 vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw); vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0)); vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
 vec3 p0=vec3(a0.xy,h.x),p1=vec3(a0.zw,h.y),p2=vec3(a1.xy,h.z),p3=vec3(a1.zw,h.w); vec4 n=1.79284291400159-0.85373472095314*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)); p0*=n.x;p1*=n.y;p2*=n.z;p3*=n.w;
 vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m; return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3))); }
float fbm(vec3 p,int o){ float a=0.5,s=0.0; for(int i=0;i<8;i++){ if(i>=o)break; s+=a*snoise(p); p=p*2.03+7.1; a*=0.5; } return s; }
float h31(vec3 p){ p=fract(p*0.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
`;

// Ruido simplex 2D en CPU para los terrenos de otros mundos.
export function makeNoise(seed) {
  const r = rng(seed), P = new Uint8Array(512), t = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
  for (let i = 0; i < 512; i++) P[i] = t[i & 255];
  const G = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]], F = .5 * (Math.sqrt(3) - 1), K = (3 - Math.sqrt(3)) / 6;
  const n = (x, y) => {
    const s = (x + y) * F, i = Math.floor(x + s), j = Math.floor(y + s), q = (i + j) * K, a = x - i + q, b = y - j + q, i1 = a > b ? 1 : 0, j1 = 1 - i1, I = i & 255, J = j & 255; let o = 0;
    for (const [u, v, k] of [[a, b, P[I + P[J]]], [a - i1 + K, b - j1 + K, P[I + i1 + P[J + j1]]], [a - 1 + 2 * K, b - 1 + 2 * K, P[I + 1 + P[J + 1]]]]) { let m = .5 - u * u - v * v; if (m > 0) { m *= m; const g = G[k & 7]; o += m * m * (g[0] * u + g[1] * v); } }
    return 70 * o;
  };
  n.fbm = (x, y, o) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * n(x, y); x = x * 2.03 + 11.3; y = y * 2.03 - 7.7; a *= .5; } return s; };
  n.ridge = (x, y, o) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(n(x, y))); x = x * 2.07 + 3.1; y = y * 2.07 + 9.2; a *= .5; } return s; };
  n.rand = (i, j) => P[(i & 255) + P[j & 255]] / 255;
  return n;
}

// Color aproximado de un cuerpo negro (K) en sRGB 0..1
export function kelvin(T) {
  T = clamp(T || 5700, 1000, 40000) / 100; let r, g, b;
  if (T <= 66) { r = 255; g = 99.47 * Math.log(T) - 161.12; } else { r = 329.7 * Math.pow(T - 60, -.1332); g = 288.12 * Math.pow(T - 60, -.0755); }
  b = T >= 66 ? 255 : T <= 19 ? 0 : 138.52 * Math.log(T - 10) - 305.04;
  return new THREE.Color().setRGB(clamp(r / 255), clamp(g / 255), clamp(b / 255), THREE.LinearSRGBColorSpace);
}
export const ciToK = ci => 4600 * (1 / (.92 * ci + 1.7) + 1 / (.92 * ci + .62));

// Curvatura del suelo en modo superficie: el horizonte se curva de verdad al subir
export const uCurve = { c: { value: new THREE.Vector2() }, k: { value: 0 } };
export const CURVE = 'uniform vec2 uCc; uniform float uCk; float drop(vec2 p){ vec2 h=p-uCc; return dot(h,h)*uCk; }';
// Animaciones
const tweens = new Set();
export const speed = { v: 1 };
export function tween(sec, fn, ease = x => x) {
  return new Promise(res => { const o = { t: 0, sec, fn, ease, res }; tweens.add(o); fn(ease(0)); });
}
export function stepTweens(dt) { for (const o of [...tweens]) { o.t += dt * speed.v; const u = clamp(o.t / o.sec); o.fn(o.ease(u), u); if (u >= 1) { tweens.delete(o); o.res(); } } }
export const easeIO = x => x * x * x * (x * (x * 6 - 15) + 10), easeS = x => x * x * (3 - 2 * x);
export const wait = s => tween(s, () => { });

export function b64f32(b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Float32Array(u.buffer); }
export async function getJSON(u, ms = 15000) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw Error(r.status); return await r.json(); } finally { clearTimeout(t); } }
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('errante.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('errante.' + k, JSON.stringify(v)); } catch { } } };

// Árbol de teselas genérico (lo usan el globo, el suelo de la Tierra y los otros mundos)
export class Quad {
  constructor(o) { Object.assign(this, { conc: 10, maxZ: 19, keep: 420 }, o); this.roots = this.roots.map(r => ({ ...r })); this.frame = 0; this.busy = 0; this.want = []; this.shown = new Set(); this.dead = false; this.okCount = 0; this.failCount = 0; }
  kids(n) { if (!n.k) n.k = [0, 1, 2, 3].map(i => ({ z: n.z + 1, x: n.x * 2 + (i & 1), y: n.y * 2 + (i >> 1), p: n })); return n.k; }
  visit(n, cam) {
    n.last = this.frame; if (this.cull && this.cull(n, cam)) return;
    if (!n.mesh) this.want.push(n);
    if (n.z < this.maxZ && !(n.leaf && n.leaf > performance.now()) && this.split(n, cam)) {
      const ks = this.kids(n); let all = true;
      for (const c of ks) { c.last = this.frame; if (!c.mesh && !(this.cull && this.cull(c, cam))) { all = false; this.want.push(c); } }
      if (all) { for (const c of ks) this.visit(c, cam); return; }
    }
    if (n.mesh) { n.mesh.visible = true; this.now.add(n); }
  }
  update(cam) {
    if (this.dead) return; this.frame++; this.want.length = 0; this.now = new Set();
    for (const r of this.roots) this.visit(r, cam);
    for (const n of this.shown) if (!this.now.has(n) && n.mesh) n.mesh.visible = false;
    this.shown = this.now;
    if (this.busy < this.conc && this.want.length) {
      this.want.sort((a, b) => a.z - b.z || (a.d || 0) - (b.d || 0));
      for (const n of this.want) { if (this.busy >= this.conc) break; if (!n.load && !(n.wait > performance.now())) this.start(n); }
    }
    if (this.frame % 90 === 0) for (const r of this.roots) this.prune(r);
  }
  async start(n) {
    n.load = 1; this.busy++;
    try {
      const m = await this.build(n);
      if (this.dead) { m && this.free(m); return; }
      if (m) { m.visible = false; this.scene.add(m); n.mesh = m; this.okCount++; } else if (n.p) n.p.leaf = performance.now() + 6e5;
    } catch (e) { this.failCount++; n.wait = performance.now() + 5000; n.fails = (n.fails || 0) + 1; if (n.p && n.fails > 1) n.p.leaf = performance.now() + 30000; }
    finally { n.load = 0; this.busy--; }
  }
  free(m) { this.scene.remove(m); m.geometry.dispose(); if (m.userData.tex) m.userData.tex.dispose(); if (m.userData.mat) m.material.dispose(); }
  prune(n) { if (!n.k) return; if (this.frame - Math.max(...n.k.map(c => c.last || 0)) > 240) { this.drop(n); return; } n.k.forEach(c => this.prune(c)); }
  drop(n) { if (!n.k) return; for (const c of n.k) { this.drop(c); if (c.mesh) { this.free(c.mesh); c.mesh = null; } if (c.load) return; } n.k = null; }
  dispose() { this.dead = true; for (const r of this.roots) { this.drop(r); if (r.mesh) this.free(r.mesh); r.mesh = null; } }
}

export const sleepRace = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
