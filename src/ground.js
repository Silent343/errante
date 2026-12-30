// Altura del suelo compartida por el hilo principal y el worker: relieve real más los ajustes de cada monumento.
import { D2R, clamp, lerp, smooth } from './core.js';
import { demAt, demHas } from './dem.js';
import { LMS } from './lmdata.js';
export const C0 = 40075016.686, LV = [13, 10, 8];
export const mX = lon => (lon * D2R + Math.PI) / (2 * Math.PI), mY = lat => (1 - Math.asinh(Math.tan(lat * D2R)) / Math.PI) / 2;
export const inPoly = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)); return [Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z), t]; };
export const polyD = (x, z, r) => { let d = 1e9; for (let i = 0; i < r.length; i++) d = Math.min(d, segD(x, z, r[i], r[(i + 1) % r.length])[0]); return d; };
const box = (r, m) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of r) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } return [x0 - m, x1 + m, z0 - m, z1 + m]; };
// Monumentos cercanos al origen, con su posición en metros locales
export const nearLms = (fr, max = 90000) => LMS.map(d => ({ d, x: (mX(d.lon) - fr.X0) * fr.k, z: (mY(d.lat) - fr.Y0) * fr.k })).filter(l => Math.hypot(l.x, l.z) < max);
export function makeGround(fr, lms = nearLms(fr)) {
  const raw = (x, z) => { const v = demAt(fr.X0 + x / fr.k, fr.Y0 + z / fr.k, LV); return v === null ? 0 : v - fr.h0; }, mods = [];
  for (const l of lms) for (const m of l.d.mods || []) { const M = m.flat ? m.margin || 14 : m.w1; mods.push({ ...m, l, bb: box(m.flat || m.line, M), M, base: null }); }
  const base = m => { if (m.base !== null) return m.base; const n = 2 ** 13; for (const p of m.flat) if (!demHas(13, Math.floor((fr.X0 + (p[0] + m.l.x) / fr.k) * n), Math.floor((fr.Y0 + (p[1] + m.l.z) / fr.k) * n))) return null; const v = m.flat.map(p => raw(p[0] + m.l.x, p[1] + m.l.z)).sort((a, b) => a - b); return m.base = v[Math.floor(v.length * .35)]; };
  // Teselas de relieve que hacen falta para conocer la base de los monumentos que tocan una zona
  const need = (x0, z0, x1, z1) => { const S = new Map(), n = 2 ** 13; for (const m of mods) { if (!m.flat || x1 < m.bb[0] + m.l.x || x0 > m.bb[1] + m.l.x || z1 < m.bb[2] + m.l.z || z0 > m.bb[3] + m.l.z) continue; for (const p of m.flat) { const X = Math.floor((fr.X0 + (p[0] + m.l.x) / fr.k) * n), Y = Math.floor((fr.Y0 + (p[1] + m.l.z) / fr.k) * n); S.set(X + ',' + Y, [X, Y]); } } return [...S.values()]; };
  return Object.assign((x, z) => {
    let v = raw(x, z); for (const m of mods) { const X = x - m.l.x, Z = z - m.l.z, b = m.bb; if (X < b[0] || X > b[1] || Z < b[2] || Z > b[3]) continue;
      if (m.flat) { const y = base(m); if (y === null) continue; const w = inPoly(X, Z, m.flat) ? 1 : smooth(polyD(X, Z, m.flat), m.M, 0); v = lerp(v, y, w); }
      else { let bd = 1e9, dp = 0; for (let i = 0; i < m.line.length - 1; i++) { const a = m.line[i], c = m.line[i + 1], [d, t] = segD(X, Z, a, c); if (d < bd) { bd = d; dp = lerp(a[2], c[2], t); } } v -= dp * smooth(bd, m.w1, m.w0); } }
    return v; }, { need });
}
