// Relieve real (Terrain Tiles). Cada bloque se suaviza con sus vecinos, así no quedan escalones en los bordes.
import { clamp } from './core.js';
const raw = new Map(), soft = new Map(); let remote = null; export const setRemote = f => { remote = f; };
const W = z => 2 ** z, key = (z, x, y) => z + '/' + x + '/' + y;
async function fetchRaw(z, x, y) {
  const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`); if (!r.ok) return null;
  const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = typeof document === 'undefined' ? new OffscreenCanvas(256, 256) : Object.assign(document.createElement('canvas'), { width: 256, height: 256 }); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0);
  const q = g.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536); const la = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + .5) / W(z)))), lo = (x + .5) / W(z) * 6.28319 - 3.14159, dry = la > .5 && la < .58 && lo > .6 && lo < .64;
  for (let i = 0; i < 65536; i++) { const v = q[i * 4] * 256 + q[i * 4 + 1] + q[i * 4 + 2] / 256 - 32768; h[i] = v < 0 && !dry ? Math.max(v, -10) : v; } return h;
}
function getRaw(z, x, y) { x = ((x % W(z)) + W(z)) % W(z); if (y < 0 || y >= W(z)) return Promise.resolve(null); const k = key(z, x, y); let p = raw.get(k); if (!p) { p = fetchRaw(z, x, y).catch(() => { raw.delete(k); return null; }); raw.set(k, p); if (raw.size > 260) raw.delete(raw.keys().next().value); } return p; }
const K13 = [1, 2, 3, 4, 4, 3, 2, 1], K1 = [1, 1];
export function demTile(z, x, y) {
  x = ((x % W(z)) + W(z)) % W(z); const k = key(z, x, y); let e = soft.get(k); if (e) return e.p; e = { d: null }; soft.set(k, e); if (soft.size > 120) { const f = soft.keys().next().value; if (f !== k) soft.delete(f); }
  if (remote) { e.p = remote(z, x, y).then(d => { if (!d) soft.delete(k); else e.d = d; return d; }, () => { soft.delete(k); return null; }); return e.p; }
  e.p = (async () => {
    const js = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) js.push(getRaw(z, x + i, y + j)); const T = await Promise.all(js); if (!T[4]) { soft.delete(k); return null; }
    const ker = z >= 12 ? K13 : K1, r = ker.length / 2, S = 256 + 2 * r, P = new Float32Array(S * S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const gi = i - r, gj = j - r, ti = gi < 0 ? 0 : gi > 255 ? 2 : 1, tj = gj < 0 ? 0 : gj > 255 ? 2 : 1, t = T[tj * 3 + ti]; P[j * S + i] = t ? t[((gj + 256) & 255) * 256 + ((gi + 256) & 255)] : T[4][clamp(gj, 0, 255) * 256 + clamp(gi, 0, 255)]; }
    const pass = (ker, o) => { const L = ker.length, sum = ker.reduce((a, b) => a + b), A = new Float32Array(S * 257), D = new Float32Array(257 * 257); for (let j = 0; j < S; j++) for (let n = 0; n <= 256; n++) { let s = 0; for (let q = 0; q < L; q++) s += P[j * S + n + q + o] * ker[q]; A[j * 257 + n] = s / sum; } for (let n = 0; n <= 256; n++) for (let i = 0; i < 257; i++) { let s = 0; for (let q = 0; q < L; q++) s += A[(n + q + o) * 257 + i] * ker[q]; D[n * 257 + i] = s / sum; } return D; };
    const D = pass(ker, 0); if (z >= 12) { const N = pass([1, 1], r - 1); for (let i = 0; i < D.length; i++) { const e = clamp((Math.abs(N[i] - D[i]) - 2) / 6); if (e > 0) D[i] += (N[i] - D[i]) * e * e * (3 - 2 * e); } } // en montaña se conserva el filo; en ciudad se alisa el ruido
    e.d = D; return D;
  })(); return e.p;
}
// Altura en metros en coordenadas Mercator 0..1; null si ese nivel no está cargado
export function demAt(X, Y, levels) {
  for (const z of levels) { const n = W(z), fx = X * n, fy = Y * n, tx = Math.floor(fx), ty = Math.floor(fy), e = soft.get(key(z, ((tx % n) + n) % n, ty)); if (!e || !e.d) continue; const u = (fx - tx) * 256, v = (fy - ty) * 256, i = Math.min(255, u | 0), j = Math.min(255, v | 0), a = u - i, b = v - j, d = e.d, o = j * 257 + i; return (d[o] * (1 - a) + d[o + 1] * a) * (1 - b) + (d[o + 257] * (1 - a) + d[o + 258] * a) * b; } return null;
}
export const demHas = (z, x, y) => !!soft.get(key(z, ((x % W(z)) + W(z)) % W(z), y))?.d;
