// Cliente de los workers. geo(m) devuelve una promesa con el resultado.
// Uno se dedica al relieve, que es lo que el suelo necesita primero, y otro a edificios, calles y monumentos.
import { handle } from './geowork.js';
import { setRemote } from './dem.js';
export const geoStat = { worker: false, n: 0, ms: 0 };
class Lane {
  constructor() { this.wait = new Map(); this.id = 0; this.alive = false; this.w = null; try { if (typeof __WORKER__ === 'string' && __WORKER__) { const u = URL.createObjectURL(new Blob([__WORKER__], { type: 'text/javascript' })); this.w = new Worker(u); this.w.onmessage = e => { const { i, r, e: er, ms } = e.data; this.alive = geoStat.worker = true; geoStat.n++; geoStat.ms += ms || 0; const p = this.wait.get(i); if (!p) return; this.wait.delete(i); er ? p.no(Error(er)) : p.ok(r); }; this.w.onerror = () => this.fail(); } } catch { this.w = null; } }
  // Si el worker no arranca, lo pendiente se calcula en el hilo principal
  fail() { if (this.alive || !this.w) return; this.w = null; setRemote(null); for (const [, p] of this.wait) handle(p.m).then(q => p.ok(q.r), p.no); this.wait.clear(); }
  ask(m) { if (!this.w) return handle(m).then(q => q.r); return new Promise((ok, no) => { this.wait.set(++this.id, { ok, no, m }); this.w.postMessage({ i: this.id, m }); }); }
}
const city = new Lane(), dem = city.w ? new Lane() : city;
export const geo = m => city.ask(m);
if (dem.w) setRemote((z, x, y) => dem.ask({ t: 'dem', z, x, y }));
