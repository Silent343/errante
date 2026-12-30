// Trabajo pesado de la Tierra: relieve, lectura de teselas, edificios, calles y monumentos.
// Se ejecuta en un worker embebido; si el navegador no lo permite, el mismo código corre en el hilo principal.
import { demTile } from './dem.js';
import { CityData, CELL } from './citydata.js';
import { buildLandmark } from './landmarks.js';
import { getJSON, sleepRace } from './core.js';
let tpl; const S = new Map(); const template = async () => tpl ||= (await getJSON('https://tiles.openfreemap.org/planet')).tiles[0];
const bufs = (o, L = []) => { if (o && typeof o === 'object') { if (ArrayBuffer.isView(o)) L.push(o.buffer); else for (const k in o) bufs(o[k], L); } return L; };
async function demFor(c, x0, z0, x1, z1) { const n = 2 ** 13, js = [], [a, b] = c.toMerc(x0, z0), [d, e] = c.toMerc(x1, z1); for (let x = Math.floor(a * n); x <= Math.floor(d * n); x++) for (let y = Math.floor(b * n); y <= Math.floor(e * n); y++) js.push(demTile(13, x, y)); for (const [x, y] of c.h.need(x0, z0, x1, z1)) js.push(demTile(13, x, y)); await sleepRace(Promise.all(js), 9000); }
export async function handle(m) {
  if (m.t === 'dem') { const d = await demTile(m.z, m.x, m.y); return { r: d && d.slice() }; }
  if (m.t === 'init') { S.set(m.sid, new CityData(m.fr)); return { r: 1 }; }
  if (m.t === 'drop') { S.delete(m.sid); return { r: 1 }; }
  const c = S.get(m.sid); if (!c) return { r: null };
  if (m.t === 'tile') { const u = (await template()).replace('{z}', 14).replace('{x}', m.x).replace('{y}', m.y), r = await fetch(u); if (!r.ok) { if (r.status === 404 || r.status === 204) return { r: null }; throw Error(r.status); } const buf = new Uint8Array(await r.arrayBuffer()); if (!buf.length) return { r: null }; await sleepRace(demTile(13, m.x >> 1, m.y >> 1), 9000); if (!S.has(m.sid)) return { r: null }; const O = c.parse(buf, m.x, m.y); c.ingest(O); return { r: O }; }
  if (m.t === 'cell') { const [x, z] = m.k.split(',').map(Number); await demFor(c, x * CELL - 40, z * CELL - 40, (x + 1) * CELL + 40, (z + 1) * CELL + 40); return { r: c.build(m.k) }; }
  if (m.t === 'detail') return { r: c.detail(m.k) };
  if (m.t === 'lm') { const l = c.lms.find(q => q.d.id === m.id); if (!l) return { r: null }; const [x, z] = [l.x + l.d.at[0], l.z + l.d.at[1]]; await demFor(c, x - 260, z - 260, x + 260, z + 260); return { r: buildLandmark(c, l) }; }
  return { r: null };
}
export const transfers = o => [...new Set(bufs(o))];
