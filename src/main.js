// Motor: cámara, viajes, bucle principal y selección.
import * as THREE from 'three';
import { AU, PC, LY, R_E, R_SUN, D2R, R2D, V, clamp, lerp, smooth, wrapPi, hash, llToVec, vecToLL, tween, stepTweens, easeIO, easeS, speed, wait, ciToK, store } from './core.js';
import { bodies, sol, exo, updateSol, updateExo, updateISS, systemOf, rel } from './universe.js';
import { DeepSky, BodyView, SystemExtras, Satellites, SpaceFX, env, tex } from './space.js';
import { startLive, refreshExo, feed } from './live.js';
import { Surface } from './surface.js';
import { UI } from './ui.js';
import { sites } from './worlds.js';
import { LMS, lmById, lmLL } from './lmdata.js';
import { geoStat } from './geoclient.js';

const cv = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.autoClear = false; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setClearColor(0, 1);
const touch = matchMedia('(pointer:coarse)').matches;
let dpr = Math.min(devicePixelRatio || 1, touch ? 1.5 : 1.75);
const cam = new THREE.PerspectiveCamera(45, 1, 1e-6, 1e16), dcam = new THREE.PerspectiveCamera(45, 1, 1e-3, 1e9);
const scene = new THREE.Scene(), deep = new DeepSky(renderer); BodyView.cube = deep.cube;
const sysV = new Map();
const sysView = s => { let v = sysV.get(s); if (!v) { v = { s, views: new Map(), used: 0 }; sysV.set(s, v); } return v; };
const view = b => { const v = sysView(b.sys).views; if (!v.has(b)) v.set(b, new BodyView(b, scene)); return v.get(b); };

export const app = {
  env, bodies, exo, feed, renderer, focus: bodies.get('earth'), st: { lat: -.2, lon: -1.25, range: 21000, head: 0, tilt: 0 }, goal: null, time: Date.now(), rate: 1, flying: 0, mix: 0, surface: null, sel: null, pin: null, ufos: true, intro: true, touch,
  listeners: {}, on(k, f) { (this.listeners[k] ||= []).push(f); }, emit(k, ...a) { (this.listeners[k] || []).forEach(f => f(...a)); },
  log(type, text, tag) { this.emit('log', { type, text, tag, t: Date.now() }); },
};
const S = app.st; app.goal = { ...S };
updateSol(app.time);
{ const e = bodies.get('earth'), l = vecToLL(e.loc.clone().negate().applyMatrix4(e.M.clone().transpose())); S.lon = app.goal.lon = l.lon + .95; S.lat = app.goal.lat = .12; } // abre mostrando el amanecer real
const sats = new Satellites(scene), fx = new SpaceFX(scene, (...a) => app.log(...a)); app.fx = fx;
const surface = new Surface(app, renderer); app.surf = surface;

const minR = b => b.id === 'earth' ? .35 : b.kind === 'star' ? b.R * .35 : b.kind === 'craft' ? b.R * 1.1 : b.kind === 'bh' ? b.R * 7 : b.kind === 'galaxy' || b.kind === 'nebula' ? b.R * .1 : b.R * .02;
const homeR = b => ({ star: 5, bh: 30, galaxy: 2.6, nebula: 3.4, craft: 4 }[b.kind] || (b.ring ? 5.2 : 3.4)) * b.R;
app.landable = b => !!b && (b.id === 'earth' || !!b.surf);

function pose(b, s) {
  const up = llToVec(s.lat, s.lon), e = V(up.z, 0, -up.x).normalize(), n = V().crossVectors(up, e), f = n.multiplyScalar(Math.cos(s.head)).addScaledVector(e, Math.sin(s.head)), ct = Math.cos(s.tilt), stt = Math.sin(s.tilt);
  const z = up.clone().multiplyScalar(ct).addScaledVector(f, -stt), y = f.clone().multiplyScalar(ct).addScaledVector(up, stt), x = V().crossVectors(y, z), solid = !['galaxy', 'nebula', 'craft', 'bh'].includes(b.kind);
  const off = up.multiplyScalar(solid ? b.R : 0).addScaledVector(z, s.range).applyMatrix4(b.M);
  return { off, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().multiplyMatrices(b.M, new THREE.Matrix4().makeBasis(x, y, z))) };
}
app.pose = pose;
const setS = o => { Object.assign(S, o); Object.assign(app.goal, S); };
const toLL = (b, inertial) => vecToLL(inertial.clone().applyMatrix4(b.M.clone().transpose()));

// ---------- Viajes ----------
let over = null, flightId = 0, warp = 0; const warpQ = new THREE.Quaternion();
const lookQ = (dir, up) => { const z = dir.clone().normalize().negate(), x = V().crossVectors(up, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0).cross(z); x.normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V().crossVectors(z, x), z)); };
async function flyOn(o, sec) { // movimiento sobre el mismo cuerpo, con salto si el destino está lejos
  const b = app.focus, a = { ...S }, z = { ...S, ...o }; z.lon = a.lon + wrapPi(z.lon - a.lon); z.head = a.head + wrapPi(z.head - a.head);
  const u0 = llToVec(a.lat, a.lon), u1 = llToVec(z.lat, z.lon), ang = u0.angleTo(u1), hop = Math.max(0, Math.log(clamp(ang * b.R * 1.5, 1e-3, b.R * 2.2) / Math.max(a.range, z.range))), l0 = Math.log(a.range), l1 = Math.log(z.range);
  sec ??= clamp(1.6 + Math.abs(l1 - l0) * .42 + hop * .8 + ang * .8, 1.4, 9.5);
  const near = Math.min(a.range, z.range) < 60;
  await tween(sec, u => {
    // al bajar primero se centra y luego desciende; al subir, al revés
    const m = l1 < l0 ? smooth(u, 0, .62) : smooth(u, .2, 1), p = ang < 1e-9 ? u1 : u0.clone().multiplyScalar(Math.sin((1 - m) * ang)).addScaledVector(u1, Math.sin(m * ang)), ll = vecToLL(p);
    Object.assign(S, ll, { range: Math.exp(lerp(l0, l1, u) + hop * Math.sin(Math.PI * u)), head: lerp(a.head, z.head, u), tilt: lerp(a.tilt, z.tilt, u) }); Object.assign(app.goal, S);
  }, easeIO); setS(z);
}
app.go = async function (b, o = {}) {
  if (app.flying) return false; app.dismissIntro(); if (app.surface) { await app.takeoff(false); }
  const id = ++flightId; app.flying = id; app.emit('state'); app.sel = null; app.emit('sel');
  try {
    if (b === app.focus) await flyOn({ range: homeR(b), tilt: 0, head: 0, lat: S.lat, lon: S.lon, ...o });
    else {
      const a = app.focus, d0 = rel(a, b); renderer.compileAsync && b.kind !== 'galaxy' && b.kind !== 'nebula' && view(b);
      if (a.kind !== 'craft') { const t = toLL(a, d0.clone().normalize()); await flyOn({ lat: clamp(t.lat, -1.3, 1.3), lon: t.lon, range: Math.max(S.range > a.R * 40 ? S.range : 0, homeR(a) * .9), tilt: 0, head: 0 }, S.range < a.R * .5 ? 6 : undefined); }
      const p0 = pose(a, S), sd = b.kind === 'star' || !b.sys.star || b.sys.star === b ? V() : rel(b, b.sys.star).normalize(), ta = rel(b, a).normalize(), vd = sd.multiplyScalar(.85).add(ta.clone().multiplyScalar(.62)).normalize(); if (b.id === 'iss') { const up = b.loc.clone().sub(bodies.get('earth').loc).normalize(); vd.copy(up).multiplyScalar(.9).addScaledVector(V().crossVectors(b.N, V().setFromMatrixColumn(b.M, 0)), .8).addScaledVector(V().setFromMatrixColumn(b.M, 0), -.5).normalize(); } if (b.ring) vd.addScaledVector(b.N, .28 * Math.sign(vd.dot(b.N) || 1)).normalize();
      const L = toLL(b, vd), end = { lat: b.kind === 'galaxy' ? .55 : clamp(L.lat, -1.2, 1.2), lon: L.lon, range: homeR(b), tilt: 0, head: 0 };
      const D0 = rel(a, b).length(), sec = clamp(3.6 + Math.log10(D0 / a.R) * .62, 5, 12), up0 = V(0, 1, 0).applyQuaternion(p0.q); app.emit('warp', b, D0);
      await tween(sec, (u) => {
        const pe = pose(b, end), D = rel(a, b).add(pe.off).sub(p0.off), dl = D.length(), dir = D.clone().divideScalar(dl), ha = Math.max(S.range, a.R * .5), hb = end.range, h = dl / 2;
        const qL = lookQ(dir, up0), q = p0.q.clone().slerp(qL, smooth(u, 0, .24)).slerp(pe.q, smooth(u, .74, 1)); let foc, off;
        if (u < .5) { foc = a; off = p0.off.clone().addScaledVector(dir, ha * (Math.exp(2 * u * Math.log(1 + h / ha)) - 1)); } else { foc = b; off = pe.off.clone().addScaledVector(dir, -hb * (Math.exp(2 * (1 - u) * Math.log(1 + h / hb)) - 1)); }
        over = { a, b, focus: foc, off, q }; warp = smooth(u, .16, .34) * (1 - smooth(u, .62, .82)); warpQ.copy(qL);
      }, u => u + Math.sin(u * 6.283185) * -.035);
      over = null; warp = 0; app.focus = b; setS(end); app.emit('focus'); if (o.lat !== undefined || o.range) await flyOn({ ...S, ...o });
    }
  } finally { over = null; warp = 0; app.flying = 0; app.emit('state'); }
  return true;
};
app.goEarth = (lat, lon, km = 20, o = {}) => app.go(bodies.get('earth'), { lat: lat * D2R, lon: lon * D2R, range: clamp(km * 1.25, .5, 15000), ...o });
app.starSystem = n => { const k = 'hyg' + n.i; if (bodies.has(k)) return bodies.get(k); const T = ciToK(n.ci), L = 10 ** ((4.74 - n.abs) / 2.5), R = clamp(Math.sqrt(L) * (5772 / T) ** 2, .1, 900); const s = { id: k, name: n.name, pos: n.pos.clone(), bodies: [] }, b = { id: k, name: n.name, kind: 'star', R: R * R_SUN, teff: T, sys: s, loc: V(), M: new THREE.Matrix4(), N: V(0, 1, 0), hyg: n, fact: `Estrella ${n.sp ? 'de tipo ' + n.sp : ''} visible desde la Tierra. Radio estimado a partir de su brillo y color.` }; s.star = b; s.bodies.push(b); bodies.set(k, b); return b; };
app.exoBody = p => { const s = systemOf(p.host); updateExo(s, app.time); return s.bodies.find(b => b.exo === p); };
app.hostBody = h => { const s = systemOf(h); updateExo(s, app.time); return s.star; };

// ---------- Aterrizar y despegar ----------
app.land = async function (at, siteId) {
  if (app.flying || app.surface) return; app.dismissIntro(); const b = app.focus; if (!app.landable(b)) return; if (b.id === 'earth' && env.preview) return app.emit('nonet');
  const ll = at || (app.pin && app.pin.b === b ? { ...app.pin } : { lat: S.lat, lon: S.lon }); app.flying = ++flightId; app.emit('trip', b.id === 'earth' ? 'Bajando a la calle' : `Descendiendo a ${b.name}`, b.id === 'earth' ? 'Atravesando las nubes' : ''); app.sel = null; app.emit('sel');
  try {
    const pinned = app.pin && app.pin.b === b && !siteId, L = b.id === 'earth' ? [] : sites(b), site = L.find(s => s.id === (siteId || (pinned ? 'base' : ''))) || L[0]; if (b.id !== 'earth' && !pinned) Object.assign(ll, surface.pickSpot(b, site));
    const lm = b.id === 'earth' && ll.lm ? lmById(ll.lm) : null; if (lm) { const q = lmLL(lm, lm.spot); ll.lat = q[0] * D2R; ll.lon = q[1] * D2R; } const ready = surface.prepare(b, ll.lat, ll.lon, lm ? lm.id : site), top = surface.topR; await flyOn({ lat: ll.lat, lon: ll.lon, range: top, tilt: 1.08, head: S.head + .5 });
    app.emit('busy', 'Preparando el terreno'); await Promise.race([ready, new Promise(r => setTimeout(r, 15000))]); app.emit('busy', null);
    app.pin = null; app.surface = b; app.mix = 1; surface.enter(); surface.beginDescent(S); app.emit('state'); await tween(.7, () => { });
    await tween(b.id === 'earth' ? 12.5 : 10, u => { surface.descendAt(trap(u, .1, .34), u); syncS(); }); app.mix = 0; surface.landed();
  } catch (e) { console.error(e); app.emit('busy', null); app.mix = 0; app.emit('toast', b.id === 'earth' ? 'No llegaron las imágenes de este lugar. Revisa tu conexión y vuelve a intentarlo.' : 'No se pudo aterrizar en este punto.'); app.flash(0, null, .2); if (app.surface) { surface.exit(); app.surface = null; } else surface.clear(); flyOn({ range: b.id === 'earth' ? 3000 : homeR(b), tilt: 0 }); }
  app.flying = 0; app.emit('state');
};
// Perfil de velocidad: arranca suave, mantiene el ritmo y frena suave
const trap = (u, a, b) => { const A = 1 / (1 - a / 2 - b / 2); return u < a ? A * u * u / (2 * a) : u > 1 - b ? 1 - A * (1 - u) ** 2 / (2 * b) : A * (u - a / 2); };
// La vista del globo usa la misma órbita que la del suelo; entre 45 % y 95 % de la altura máxima se funden
function syncS() { const P = surface.path; if (!P) { app.mix = 0; return; } const l = surface.latLon(surface.T0.x, surface.T0.z), top = surface.topR; setS({ lat: l.lat, lon: l.lon, range: P.r / 1000, tilt: P.tilt, head: P.head }); app.mix = smooth(P.r / 1000, top * .45, top * .95); }
app.scene = async function (ref, siteId) { if (app.flying) return; const b = ref.startsWith('x:') ? app.exoBody(exo.planets.find(p => p.name === ref.slice(2))) : bodies.get(ref); app.pin = null; if (app.surface) await app.takeoff(false); if (app.focus !== b) await app.go(b); if (app.focus === b && !app.flying) await app.land(null, siteId); };
app.takeoff = async function (rise = true) {
  if (!app.surface) return; const own = !app.flying; if (own) app.flying = ++flightId; app.emit('state'); const b = app.surface; if (rise) app.emit('trip', b.id === 'earth' ? 'Rumbo al espacio' : `Dejando ${b.name}`, '');
  const top = surface.topR * 1000, A = surface.beginAscent(), l0 = Math.log(A.r0), lt = Math.log(top), l1 = Math.log((rise ? (b.id === 'earth' ? 14000 : homeR(b)) : surface.topR * 5) * 1000), q = view(b).quad; let t = 0, h1 = 0, sim = 0, ll0 = null;
  await tween(clamp((l1 - l0) * .98 + 1.2, 4, 17), u => {
    const l = lerp(l0, l1, trap(u, .16, .22)); if (app.surface) { surface.ascendAt(l, (l - l0) / (lt - l0)); syncS(); h1 = S.head; if (q && t++ % 3 === 0) { const P = pose(b, { ...S, range: Math.max(S.range, surface.topR * .8) }), o = P.off.applyMatrix4(new THREE.Matrix4().copy(b.M).transpose()); q.update({ p: o, k: ctx.h / 2 / Math.tan(ctx.fov * D2R / 2), R: b.R, d: o.length() }); } if (l >= lt) { sim = rise && surface.hourMode !== 'real' ? app.time : 0; surface.exit(!!sim); app.surface = null; app.mix = 0; app.emit('state'); } }
    if (!app.surface) { const m = smooth((l - lt) / (l1 - lt)); if (sim) { app.time = lerp(sim, Date.now(), smooth(m, .55, 1)); lastSol = 0; } setS({ range: Math.exp(l) / 1000, tilt: lerp(A.tilt, 0, m), head: h1 + (rise ? wrapPi(-h1) * m : 0) }); if (rise && b.id !== 'earth') { ll0 ||= { lat: S.lat, lon: S.lon }; const L = toLL(b, rel(b, b.sys.star || bodies.get('sun')).normalize()), k = smooth(m, .45, 1); setS({ lon: ll0.lon + wrapPi(L.lon + .6 - ll0.lon) * k, lat: lerp(ll0.lat, clamp(L.lat + .15, -.5, .5), k) }); } }
  }); if (app.surface) { surface.exit(); app.surface = null; app.mix = 0; } if (sim) app.resetTime(); if (own) app.flying = 0; app.emit('state');
};
const fl = document.getElementById('flash');
app.flash = (to, col, s) => { if (col) fl.style.background = col; else if (to) fl.style.background = '#0a0c12'; const f = +fl.style.opacity || 0; return tween(s, u => { fl.style.opacity = lerp(f, to, u); }); };
app.dismissIntro = () => { if (app.intro) { app.intro = false; app.emit('intro'); } };
app.skip = () => { speed.v = 6; setTimeout(() => { speed.v = 1; }, 1500); };

// ---------- Entrada ----------
const ptr = new Map(); let down = null, pinch = 0;
const G = app.goal;
function zoom(f) { if (app.flying || app.surface) return; app.dismissIntro(); G.range = clamp(G.range * f, minR(app.focus), 6e19); }
app.zoom = zoom;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); if (app.surface) return surface.wheel(e.deltaY); zoom(Math.exp(clamp(e.deltaY, -140, 140) * .0021)); }, { passive: false });
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, b: e.button }; document.activeElement?.blur?.(); });
cv.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
  if (app.surface) { p.x = e.clientX; p.y = e.clientY; surface.look(dx, dy); return; }
  if (app.flying) { p.x = e.clientX; p.y = e.clientY; return; }
  if (ptr.size === 2) { const o = [...ptr.entries()].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y), a0 = Math.atan2(p.y - o.y, p.x - o.x), a1 = Math.atan2(e.clientY - o.y, e.clientX - o.x); zoom(d0 / Math.max(d1, 1)); G.head += wrapPi(a0 - a1); G.tilt = clamp(G.tilt - dy * .003, 0, 1.35); }
  else if (down?.b === 2 || e.shiftKey || e.ctrlKey) { G.head += dx * .005; G.tilt = clamp(G.tilt - dy * .005, 0, 1.35); }
  else if (down?.moved) { app.dismissIntro(); const k = Math.min(.0052, G.range / app.focus.R * 2 * Math.tan(cam.fov * D2R / 2) / innerHeight), c = Math.cos(G.head), s = Math.sin(G.head), X = -dx * c + dy * s * 1, Y = dy * c + dx * s; G.lat = clamp(G.lat + Y * k, -1.55, 1.55); G.lon += X * k / Math.max(.2, Math.cos(G.lat)); }
  p.x = e.clientX; p.y = e.clientY;
});
const pup = e => { const d = down; ptr.delete(e.pointerId); if (!ptr.size) down = null; if (d && !d.moved && performance.now() - d.t < 450 && e.type === 'pointerup' && !app.flying && !app.surface) pick(e.clientX, e.clientY, d.b); };
cv.addEventListener('pointerup', pup); cv.addEventListener('pointercancel', pup);
cv.addEventListener('dblclick', e => { if (app.surface || app.flying) return; const h = hit(e.clientX, e.clientY); if (h) { app.flying = ++flightId; app.pin = null; flyOn({ ...h, range: Math.max(minR(app.focus) * 2, S.range / 3.2) }, 1.3).then(() => { app.flying = 0; app.emit('state'); }); } });
addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (app.surface) return; if (e.key === '+' || e.key === '=') zoom(.7); if (e.key === '-') zoom(1.4); const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (k && !app.flying) { const s = Math.min(.12, G.range / app.focus.R * .2); G.lon += k[0] * s; G.lat = clamp(G.lat + k[1] * s, -1.55, 1.55); } });

const ray = (x, y) => (x += ctx.ox || 0, y += ctx.oy || 0, V((x / innerWidth * 2 - 1) * Math.tan(cam.fov * D2R / 2) * cam.aspect, (1 - y / innerHeight * 2) * Math.tan(cam.fov * D2R / 2), -1).normalize().applyQuaternion(cam.quaternion));
function hit(x, y) { const b = app.focus; if (['galaxy', 'nebula', 'bh', 'craft'].includes(b.kind)) return null; const o = pose(b, S).off, d = ray(x, y), B = o.dot(d), c = o.dot(o) - b.R * b.R, q = B * B - c; if (q < 0) return null; const t = -B - Math.sqrt(q); if (t < 0) return null; return toLL(b, o.addScaledVector(d, t)); }
const proj = (v, out) => { out.copy(v).applyQuaternion(camQi); if (out.z >= 0) return false; const t = Math.tan(cam.fov * D2R / 2), k = -1 / out.z; out.x = (out.x * k / t / cam.aspect * .5 + .5) * innerWidth - (ctx.ox || 0); out.y = (.5 - out.y * k / t * .5) * innerHeight - (ctx.oy || 0); return true; };
const camQi = new THREE.Quaternion(), T = V();
function pick(x, y) {
  let best = null, bd = 1e9; for (const [b, r] of ctx.rels || []) { if (!proj(r, T)) continue; const px = b.R / r.length() * ctx.h / 2 / Math.tan(cam.fov * D2R / 2), d = Math.hypot(T.x - x, T.y - y), lim = Math.max(13, px); if (d < lim && b !== app.focus && (b.kind !== 'moon' || rel(bodies.get(b.par), b).length() / r.length() > .02)) { const s = r.length() * (d < px ? 1e-6 : 1); if (s < bd) { bd = s; best = b; } } }
  const h = hit(x, y); if (h && !(best && bd < S.range)) { app.pin = { b: app.focus, ...h }; app.sel = app.focus; app.emit('sel'); return; }
  if (best) { app.sel = best; app.pin = null; app.emit('sel'); return; }
  if (S.range > 5e7 || app.focus.id !== 'earth') { let H = null, m = 15; for (const q of exo.hosts) { T.copy(q.pos).sub(ctx.camPc); const L = T.length(); if (!proj(T, T)) continue; const d = Math.hypot(T.x - x, T.y - y) + L * .0005; if (d < m) { m = d; H = q; } } let N = null; for (const n of deep.names) { T.copy(n.pos).sub(ctx.camPc); if (!proj(T, T)) continue; const d = Math.hypot(T.x - x, T.y - y); if (d < Math.min(m, 13)) { m = d; N = n; } } if (N) { app.sel = app.starSystem(N); app.pin = null; app.emit('sel'); return; } if (H) { app.sel = app.hostBody(H); app.pin = null; app.emit('sel'); return; } }
  app.sel = null; app.pin = null; app.emit('sel');
}

// ---------- Etiquetas ----------
const lab = document.getElementById('labels'), pool = new Map(); let starL = [], hostL = [], starT = 0;
function labels(P) {
  const out = [], W = innerWidth, H = innerHeight, push = (key, text, cls, v, pr, click, col) => { if (!proj(v, T) || T.x < 4 || T.x > W - 4 || T.y < 64 || T.y > H - 8) return; out.push({ key, text, cls, x: T.x, y: T.y, pr, click, col }); };
  if (env.labels && !app.surface && !app.intro) {
    for (const [b, r] of ctx.rels) { const d = r.length(); if (b === P.focus && !over && b.kind !== 'craft') continue; if (occluded(r, b)) continue; let ok = false, pr = 5;
      if (b.kind === 'moon') { ok = b.a / d > .035; pr = 6; } else if (b.id === 'iss') { ok = d < 9e4; pr = 4; } else if (b.id === 'jwst') { ok = d < 2.5e7; pr = 7; } else if (b.id === 'voyager') { ok = P.range > 12 * AU || d < 1e9; pr = 7; } else if (b.kind === 'star') { ok = d < 2e4 * AU || b === app.sel; pr = 1; } else { const a = b.loc.length() || 1; ok = a / d > .02; pr = b.kind === 'planet' ? 2 : 6; }
      if (b === app.sel) { ok = true; pr = 0; } if (ok) push(b.id, b.name, 'b ' + b.kind, r, pr, () => { app.sel = b; app.pin = null; app.emit('sel'); }); }
    if (performance.now() - starT > 700) { starT = performance.now(); const c = ctx.camPc; starL = deep.names.map(n => ({ n, m: n.abs + 5 * Math.log10(Math.max(n.pos.distanceTo(c), 1e-4)) - 5 })).filter(o => o.m < 2.2 && n0(o.n.pos, c)).sort((a, b) => a.m - b.m).slice(0, 26); hostL = env.hosts && (P.range > 3e9 || app.focus.sys.exo) ? exo.hosts.map(h => ({ h, d: h.pos.distanceTo(c) })).filter(o => o.d > .06 && o.d < 60).sort((a, b) => a.d - b.d).slice(0, 26) : []; }
    if (P.range > 2e6 || P.focus.sys !== sol) { const far = (key, text, cls, v, pr, cl) => { if (vis(v)) push(key, text, cls, v, pr, cl); }; for (const o of starL) far('s' + o.n.i, o.n.name, 'st', o.n.pos.clone().sub(ctx.camPc), 8 + o.m * .1, () => { app.sel = app.starSystem(o.n); app.pin = null; app.emit('sel'); }); for (const o of hostL) far('h' + o.h.i, o.h.name, 'ho', o.h.pos.clone().sub(ctx.camPc), 9 + o.d * .01, () => { app.sel = app.hostBody(o.h); app.pin = null; app.emit('sel'); }); for (const b of bodies.values()) if (['nebula', 'bh', 'galaxy'].includes(b.kind) && b !== P.focus && P.range > 1e10) far(b.id, b.name, 'dp', b.sys.pos.clone().sub(ctx.camPc), 7, () => { app.sel = b; app.pin = null; app.emit('sel'); }); if (ctx.camPc.length() > .3) far('sol', 'Sol (nuestro hogar)', 'ho', ctx.camPc.clone().negate(), 3, () => { app.sel = bodies.get('sun'); app.emit('sel'); }); }
    if (P.focus.id === 'earth' && env.events !== false && P.range < 4.5e4 && !app.flying) { const up = P.off.clone().normalize(); let k = 0; for (const e of feed.events) { const v = llToVec(e.lat * D2R, e.lon * D2R).applyMatrix4(P.focus.M); if (v.dot(up) < R_E / P.off.length() + .03) continue; if (k++ > 70) break; push('e' + e.id, e.title, 'ev', v.multiplyScalar(R_E).sub(P.off), 10 - (e.mag || 3) * .2, () => { app.emit('event', e); }, e.col); } }
  }
  if (app.pin && app.pin.b === P.focus && !app.surface) { const v = llToVec(app.pin.lat, app.pin.lon).applyMatrix4(P.focus.M); if (v.dot(P.off) > P.focus.R * .98) push('pin', '', 'pin', v.multiplyScalar(P.focus.R).sub(P.off), -1); }
  out.sort((a, b) => a.pr - b.pr); const boxes = [], seen = new Set();
  for (const o of out) { const w = o.cls === 'ev' ? 12 : o.text.length * 7.2 + 26, hh = 20; const dot = o.cls === 'ev' || o.cls === 'pin'; if (!dot && boxes.some(q => o.x < q.x + q.w && o.x + w > q.x && Math.abs(o.y - q.y) < hh)) continue; if (!dot) boxes.push({ x: o.x, y: o.y, w }); let el = pool.get(o.key); if (!el) { el = document.createElement('button'); el.className = 'lb ' + o.cls; el.type = 'button'; el.tabIndex = -1; if (dot) { el.title = o.text; el.setAttribute('aria-label', o.text || 'Punto elegido'); if (o.col) el.style.setProperty('--c', o.col); } else el.textContent = o.text; lab.append(el); pool.set(o.key, el); } el.onclick = o.click; el.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px)`; el.classList.toggle('on', app.sel && o.key === app.sel.id); seen.add(o.key); }
  for (const [k, el] of pool) if (!seen.has(k)) { el.remove(); pool.delete(k); }
}
const vis = v => !occluded(v.multiplyScalar(PC), null) && v;
const n0 = (p, c) => p.distanceTo(c) > .06;
function occluded(r, self) { for (const [b, q] of ctx.big) { if (b === self) continue; const d = r.length(), k = q.dot(r) / d; if (k < 0 || q.length() > d) continue; if (q.lengthSq() - k * k < b.R * b.R * .98) return true; } return false; }

// ---------- Bucle ----------
const ctx = { px: 1, h: 1, fov: 45, dt: 0, t: 0, camPc: V(), camOff: V(), camQ: new THREE.Quaternion(), sunDir: V(1, 0, 0), rels: [], big: [], ufos: true, warp: 0, warpQ, day: 0, anchor: V(0, 1, 0) }; app.ctx = ctx;
let mixT = null; const mixS = new THREE.Scene(), mixM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, a: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float a; void main(){ gl_FragColor=vec4(texture2D(t,u).rgb,a); }' })); mixM.frustumCulled = false; mixS.add(mixM);
let lastSol = 0, last = performance.now(), slow = 0, fast = 0;
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); for (const c of [cam, dcam]) { c.aspect = w / h; c.fov = w < h ? 56 : 45; c.updateProjectionMatrix(); } surface.resize(w, h); ctx.h = h; ctx.px = dpr; ctx.fov = cam.fov; }
addEventListener('resize', resize); resize();
const m0 = new THREE.Matrix4();
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, .1); if (document.hidden) return;
  if (raw > .05 && raw < 1) { if (++slow > 45 && dpr > .75) { dpr = Math.max(.75, dpr * .82); slow = 0; resize(); } } else { slow = Math.max(0, slow - .5); }
  stepTweens(Math.min(raw, .1)); app.time += dt * 1000 * app.rate; ctx.t += dt; ctx.dt = dt;
  // efemérides
  const b0 = app.focus, dirI = !over && !app.surface ? llToVec(S.lat, S.lon).applyMatrix4(b0.M) : null, ex = app.focus.sys.exo ? app.focus.sys : null;
  if (Math.abs(app.rate) > 1.01 || now - lastSol > 900) { lastSol = now; updateSol(app.time); for (const s of sysV.keys()) if (s.exo && (s === ex || over)) updateExo(s, app.time); } else updateISS(bodies.get('iss'), app.time);
  if (dirI && !app.flying) { const w = smooth(S.range / b0.R, 4, 12); if (w > 0) { const l = vecToLL(dirI.applyMatrix4(m0.copy(b0.M).transpose())), d = wrapPi(l.lon - S.lon) * w; if (Math.abs(d) < 3) { S.lon += d; G.lon += d; } } }
  if (!app.flying && !app.surface) { if (app.intro) G.lon += dt * .012; const k = 1 - Math.exp(-dt * 7); S.lat = lerp(S.lat, G.lat, k); S.lon += (G.lon - S.lon) * k; S.range = Math.exp(lerp(Math.log(S.range), Math.log(G.range), k)); S.head = lerp(S.head, G.head, k); S.tilt = lerp(S.tilt, G.tilt, k); }
  // pose
  const mix = app.surface ? app.mix : 0; let P; if (mix > 0) { P = pose(app.surface, S); P.focus = app.surface; P.range = S.range; } else if (app.surface) { P = surface.spacePose(dt); P.focus = app.surface; P.range = P.off.length() - app.surface.R; } else if (over) { P = { ...over }; P.range = Math.max(over.off.length() - over.focus.R, over.focus.R * .01); } else { P = pose(app.focus, S); P.focus = app.focus; P.range = S.range; }
  cam.quaternion.copy(P.q); dcam.quaternion.copy(P.q); camQi.copy(P.q).invert(); ctx.camQ.copy(P.q); ctx.camOff.copy(P.off); ctx.focus = P.focus; ctx.range = P.range; ctx.surfaceBody = app.surface; ctx.flying = app.flying; ctx.warp = warp; ctx.ufos = app.ufos; ctx.focusApp = P.focus.R / P.off.length();
  ctx.camPc.copy(P.focus.loc).add(P.off).divideScalar(PC).add(P.focus.sys.pos); const star = P.focus.sys.star || bodies.get('sun'); if (star !== P.focus) rel(P.focus, star, ctx.sunDir).normalize(); if (!over) { ctx.anchor.copy(llToVec(S.lat, S.lon)).applyMatrix4(P.focus.M); } app.P = P;
  { const W = innerWidth, H = innerHeight, tx = app.surface || app.flying ? 0 : app.intro && W > 760 ? -W * .2 : (app.shift || 0) * Math.min(200, W * .17), ty = app.surface || (app.flying && S.range < surface.topR * 6) ? 0 : app.intro ? (W > 760 ? 0 : H * .1) : app.lift ? H * .26 : H * .05, k = Math.min(1, dt * 3), sp = app.surface ? Math.min(1, dt * 12) : k; ctx.ox = lerp(ctx.ox ?? tx, tx, sp); ctx.oy = lerp(ctx.oy ?? ty, ty, sp); for (const c of [cam, dcam]) { if (Math.abs(ctx.ox) + Math.abs(ctx.oy) > .5) c.setViewOffset(W, H, ctx.ox, ctx.oy, W, H); else if (c.view) c.clearViewOffset(); } }
  // sistemas activos
  const act = new Set([P.focus.sys]); if (over) { act.add(over.a.sys); act.add(over.b.sys); } if (ctx.camPc.length() < .5) act.add(sol);
  ctx.rels = []; ctx.big = []; const skyA = app.surface ? surface.skyAlpha() : 0;
  if (skyA < .995) {
    for (const [s, v] of sysV) if (!act.has(s)) { if (v.on) { v.on = false; v.views.forEach(q => q.g.visible = false); if (v.ex) v.ex.g.visible = false; } }
    for (const s of act) { if (s.bodies[0].kind === 'galaxy' || s.bodies[0].kind === 'nebula') continue; const v = sysView(s); v.on = true; const rs = rel(P.focus, s.star || bodies.get('sun')).sub(P.off);
      if (!v.ex) v.ex = new SystemExtras(s, scene, app.time); v.ex.g.visible = true;
      for (const b of s.bodies) { const r = rel(P.focus, b).sub(P.off); ctx.rels.push([b, r]); const ap = b.R / r.length(); if (ap > .01 && b.kind !== 'craft' && b.kind !== 'bh') ctx.big.push([b, r]); if (v.views.has(b) || ap > (b.kind === 'star' ? 0 : 2e-5) || (b.kind === 'comet' && r.length() < 4 * AU)) view(b).update(r, ctx); }
      v.ex.update(rs, v.views, ctx); }
    if (act.has(sol)) sats.update(rel(P.focus, bodies.get('earth')).sub(P.off), app.time, ctx); else sats.pts.visible = false;
    fx.update(dt, ctx);
    const alt = P.focus.id === 'earth' ? P.off.length() - R_E : 1e9; ctx.day = alt < 120 ? smooth(alt, 120, 20) : 0; ctx.hideStar = .06; ctx.showHosts = env.hosts && !app.surface && (P.range > 2e9 || P.focus.sys !== sol) && P.focus.id !== 'galaxy';
    renderer.clear(); renderer.toneMapping = THREE.NoToneMapping; deep.update(dcam, ctx.camPc, ctx); renderer.render(deep.scene, dcam); renderer.clearDepth(); renderer.render(scene, cam);
  } else renderer.clear();
  if (app.surface) { renderer.clearDepth(); surface.render(dt, ctx); }
  if (mix > 0) { // fundido entre el mundo cercano y el globo, con la misma cámara
    const s = renderer.getDrawingBufferSize(new THREE.Vector2()); if (!mixT || mixT.image.width !== s.x || mixT.image.height !== s.y) { mixT?.dispose(); mixT = new THREE.FramebufferTexture(s.x, s.y); mixT.colorSpace = THREE.NoColorSpace; mixM.material.uniforms.t.value = mixT; }
    renderer.copyFramebufferToTexture(mixT); ctx.surfaceBody = null; view(P.focus).update(P.off.clone().negate(), ctx); renderer.clear(); renderer.toneMapping = THREE.NoToneMapping; renderer.render(deep.scene, dcam); renderer.clearDepth(); renderer.render(scene, cam); mixM.material.uniforms.a.value = 1 - mix; renderer.clearDepth(); renderer.render(mixS, cam);
  }
  labels(P); app.emit('frame', P);
}
app.deep = deep; app.supernova = () => { const f = V((Math.random() - .5) * .5, (Math.random() - .2) * .4, -1).normalize().applyQuaternion(ctx.camQ); deep.novaDir = f; deep.novaT = 14; app.log('nova', 'Supernova a la vista', 'simulada'); };
app.setLayer = l => { view(bodies.get('earth')).setLayer(l); app.emit('layer'); };
app.view = view; app.S = S; app.G = G; app.flyOn = flyOn; app.resetTime = () => { app.time = Date.now(); app.rate = 1; };
new UI(app);
requestAnimationFrame(t => { last = t; frame(t); });
document.getElementById('boot').classList.add('off'); setTimeout(() => document.getElementById('boot').remove(), 900);
startLive(() => view(bodies.get('earth')), sats, k => app.emit('live', k));
setTimeout(() => refreshExo().then(n => { if (n) { deep.rebuild(); app.emit('live', 'exo'); } app.exoFresh = true; app.emit('live', 'exo'); }).catch(() => { }), 9000);
// ¿Hay red para las imágenes de satélite?
setTimeout(() => { const q = view(bodies.get('earth')).quad; if (!q.okCount) { env.offline = true; app.emit('offline'); } }, 11000);
app.LMS = LMS; app.geoStat = geoStat; window.errante = app;
