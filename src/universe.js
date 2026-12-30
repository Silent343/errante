// Modelo del universo: posiciones reales (efemérides), rotaciones y sistemas de exoplanetas.
import * as THREE from 'three';
import * as A from 'astronomy-engine';
import EXO from './gen/exo.js';
import { AU, PC, LY, R_SUN, R_E, D2R, V, eq, raDec, hash, rng, clamp, kelvin } from './core.js';

export const bodies = new Map();
export const sol = { id: 'sol', name: 'Sistema solar', pos: V(), bodies: [] };
const add = (sys, b) => { b.sys = sys; b.loc = V(); b.M = new THREE.Matrix4(); b.N = V(0, 1, 0); sys.bodies.push(b); if (sys === sol || !sys.exo) bodies.set(b.id, b); return b; };
const basis = (b, X, N) => { const E = V().crossVectors(X, N); b.N.copy(N); b.M.makeBasis(X, N, E); };

const P = (id, name, ab, R, tex, o) => add(sol, { id, name, kind: 'planet', ab, R, tex, ...o });
add(sol, { id: 'sun', name: 'Sol', kind: 'star', R: R_SUN, teff: 5772, ab: 'Sun', mass: 332946, fact: 'Nuestra estrella. Concentra más del 99 % de la masa del sistema solar; su luz tarda unos 8 minutos y 20 segundos en llegar a la Tierra.' });
sol.star = bodies.get('sun');
P('mercury', 'Mercurio', 'Mercury', 2439.7, 'mercury', { mass: .0553, T: 440, g: 3.7, surf: 'moon', pal: ['#5c5650', '#8c857c', '#b5ada2'], fact: 'El más pequeño y el más cercano al Sol. De día supera los 400 °C y de noche baja de −170 °C.' });
P('venus', 'Venus', 'Venus', 6051.8, 'venus', { mass: .815, T: 737, g: 8.87, atm: { c: [.95, .78, .48], d: 34, h: .007 }, surf: 'venus', pal: ['#5a3a1c', '#8a5a2a', '#b07c42'], sky: { z: '#b57a2e', h: '#e3b066', d: 1, cloud: 1 }, fact: 'Superficie a unos 465 °C bajo nubes de ácido sulfúrico. Gira al revés que la mayoría de los planetas.' });
P('earth', 'Tierra', 'Earth', R_E, 'earth', { mass: 1, T: 288, g: 9.81, atm: { c: [.36, .6, 1], d: 20, h: .0052 }, fact: 'Nuestro hogar. Aquí puedes acercarte con imágenes de satélite y bajar a caminar.' });
P('mars', 'Marte', 'Mars', 3389.5, 'mars', { mass: .107, T: 210, g: 3.72, atm: { c: [.86, .62, .45], d: 7, h: .005 }, surf: 'mars', pal: ['#6d3a22', '#a55a34', '#cf8a5c'], sky: { z: '#8f6a4e', h: '#d9ab82', d: .92, cloud: .1 }, fact: 'Desierto helado con el volcán más alto conocido, el monte Olimpo. Sus atardeceres son azules.' });
P('jupiter', 'Júpiter', 'Jupiter', 69911, 'jupiter', { mass: 317.8, T: 165, g: 24.8, atm: { c: [.8, .66, .5], d: 9, h: .004 }, surf: 'gas', pal: ['#8d6a4a', '#d9b88f', '#f2e3cb'], sky: { z: '#6d5a4c', h: '#e8cba4', d: 1, cloud: .7 }, fact: 'El gigante del sistema solar. La Gran Mancha Roja es una tormenta más ancha que la Tierra.' });
P('saturn', 'Saturno', 'Saturn', 58232, 'saturn', { mass: 95.2, T: 134, g: 10.4, atm: { c: [.9, .78, .55], d: 7, h: .004 }, ring: [1.239, 2.27], surf: 'gas', pal: ['#a98a5a', '#dcc391', '#f4e6c3'], sky: { z: '#8b7a55', h: '#f0d9a4', d: 1, cloud: .6 }, fact: 'Sus anillos son hielo y roca. Es tan poco denso que flotaría en agua.' });
P('uranus', 'Urano', 'Uranus', 25362, 'uranus', { mass: 14.5, T: 76, g: 8.87, atm: { c: [.6, .88, .92], d: 9, h: .005 }, surf: 'gas', pal: ['#5f9aa6', '#9fd0d6', '#d6f0f0'], sky: { z: '#3f7f92', h: '#b9e6ea', d: 1, cloud: .3 }, fact: 'Rueda de costado: su eje está inclinado casi 98 grados.' });
P('neptune', 'Neptuno', 'Neptune', 24622, 'neptune', { mass: 17.1, T: 72, g: 11.15, atm: { c: [.36, .55, 1], d: 10, h: .005 }, surf: 'gas', pal: ['#2f4fa8', '#5f86e0', '#c3d6ff'], sky: { z: '#20408f', h: '#83a7f0', d: 1, cloud: .4 }, fact: 'Los vientos más rápidos del sistema solar, de unos 2 000 km/h.' });
P('pluto', 'Plutón', 'Pluto', 1188.3, 'pluto', { kind: 'dwarf', mass: .0022, T: 44, g: .62, surf: 'ice', pal: ['#6b5444', '#b9a48e', '#efe8dc'], sky: { z: '#0b1020', h: '#5474a0', d: .12, cloud: 0 }, atm: { c: [.4, .6, .9], d: 1.5, h: .01 }, fact: 'Planeta enano visitado por New Horizons en 2015. Tiene un glaciar de nitrógeno con forma de corazón.' });

const moon = (id, name, par, R, a, per, o) => add(sol, { id, name, kind: 'moon', par, R, a, per, ph: hash(id) * 6.283, surf: 'moon', pal: ['#5d5a57', '#8f8b86', '#c0bcb5'], T: 100, ...o });
moon('moon', 'Luna', 'earth', 1737.4, 384400, 27.32, { tex: 'moon', ab: 'Moon', mass: .0123, T: 250, g: 1.62, fact: 'El único mundo que hemos pisado además de la Tierra. Doce personas caminaron aquí entre 1969 y 1972.' });
moon('phobos', 'Fobos', 'mars', 11.3, 9376, .319, { g: .006, fact: 'Se acerca a Marte cerca de 2 metros por siglo y acabará destruida.' });
moon('deimos', 'Deimos', 'mars', 6.2, 23463, 1.263, { g: .003, fact: 'La luna pequeña de Marte. De un salto podrías escapar de ella.' });
moon('io', 'Ío', 'jupiter', 1821.6, 421800, 1.769, { jm: 'io', T: 110, g: 1.8, surf: 'io', pal: ['#8c6a1f', '#d9c05a', '#f3e9a8'], fact: 'El lugar con más volcanes activos del sistema solar.' });
moon('europa', 'Europa', 'jupiter', 1560.8, 671100, 3.551, { jm: 'europa', T: 102, g: 1.31, surf: 'ice', pal: ['#8a6448', '#cfc2b0', '#f4f1ea'], fact: 'Bajo su corteza de hielo hay un océano con más agua que toda la Tierra. La sonda Europa Clipper va en camino.' });
moon('ganymede', 'Ganimedes', 'jupiter', 2634.1, 1070400, 7.155, { jm: 'ganymede', T: 110, g: 1.43, surf: 'ice', pal: ['#5c5148', '#94877a', '#cfc7bc'], fact: 'La luna más grande del sistema solar, mayor que Mercurio.' });
moon('callisto', 'Calisto', 'jupiter', 2410.3, 1882700, 16.69, { jm: 'callisto', T: 134, g: 1.24, pal: ['#3d352e', '#6e6257', '#b8ab9b'], fact: 'Una de las superficies con más cráteres que se conocen.' });
moon('mimas', 'Mimas', 'saturn', 198.2, 185539, .942, { T: 64, g: .064, fact: 'Tiene un cráter enorme que cubre un tercio de su diámetro.' });
moon('enceladus', 'Encélado', 'saturn', 252.1, 237948, 1.37, { T: 75, g: .113, surf: 'ice', pal: ['#b9d3e0', '#e4f0f5', '#ffffff'], fact: 'Lanza géiseres de agua al espacio desde su polo sur.' });
moon('rhea', 'Rea', 'saturn', 763.8, 527108, 4.518, { T: 76, g: .264, fact: 'La segunda luna más grande de Saturno.' });
moon('titan', 'Titán', 'saturn', 2574.7, 1221870, 15.95, { T: 94, g: 1.35, atm: { c: [.95, .65, .25], d: 30, h: .012 }, surf: 'titan', pal: ['#4a2f16', '#8a5a26', '#c08a42'], sky: { z: '#8f5a1c', h: '#d99a45', d: 1, cloud: .9 }, fact: 'Con atmósfera densa, ríos y mares de metano. La misión Dragonfly de la NASA volará aquí.' });
moon('iapetus', 'Jápeto', 'saturn', 734.5, 3560820, 79.32, { T: 110, g: .223, fact: 'Una cara es negra como el carbón y la otra blanca como la nieve.' });
moon('titania', 'Titania', 'uranus', 788.4, 435910, 8.706, { T: 70, g: .367, fact: 'La luna más grande de Urano.' });
moon('oberon', 'Oberón', 'uranus', 761.4, 583520, 13.46, { T: 75, g: .346, fact: 'La luna grande más alejada de Urano.' });
moon('triton', 'Tritón', 'neptune', 1353.4, 354759, -5.877, { T: 38, g: .779, surf: 'ice', pal: ['#9c8478', '#d3c0b4', '#f5ebe4'], fact: 'Gira al revés que su planeta: probablemente es un mundo capturado.' });
moon('charon', 'Caronte', 'pluto', 606, 19591, 6.387, { T: 53, g: .288, fact: 'Tan grande frente a Plutón que ambos giran alrededor de un punto entre los dos.' });

const K = (id, name, kind, R, el, o) => add(sol, { id, name, kind, R, el, surf: 'moon', pal: ['#55504b', '#85807a', '#b9b4ad'], T: 60, ...o });
K('ceres', 'Ceres', 'dwarf', 469.7, [2.7692, .076, 10.594, 80.305, 73.597, 77.37, 2458600.5], { T: 168, g: .284, fact: 'El objeto más grande del cinturón de asteroides, con manchas brillantes de sal.' });
K('haumea', 'Haumea', 'dwarf', 780, [43.18, .195, 28.21, 122.16, 239.04, 218.2, 2459200.5], { g: .4, surf: 'ice', fact: 'Gira tan rápido, en unas 4 horas, que está estirado como un huevo.' });
K('makemake', 'Makemake', 'dwarf', 715, [45.43, .161, 28.98, 79.62, 294.8, 165.5, 2458900.5], { g: .5, surf: 'ice', pal: ['#6d4032', '#a87058', '#dcb7a0'], fact: 'Un mundo rojizo y helado del cinturón de Kuiper.' });
K('eris', 'Eris', 'dwarf', 1163, [67.86, .436, 44.04, 35.95, 151.64, 205.99, 2459000.5], { g: .82, surf: 'ice', fact: 'Su descubrimiento llevó a crear la categoría de planeta enano.' });
K('sedna', 'Sedna', 'dwarf', 498, [506, .8496, 11.93, 144.25, 311.35, 358.12, 2459000.5], { g: .3, pal: ['#5a2a1c', '#94482f', '#c67a58'], fact: 'Tarda más de 11 000 años en dar una vuelta al Sol.' });
K('halley', 'Cometa Halley', 'comet', 5.5, [17.834, .96714, 162.26, 58.42, 111.33, 0, 2446470.5], { g: .001, fact: 'Vuelve cada 75 años aproximadamente. Su próximo paso cerca del Sol será en 2061.' });
add(sol, { id: 'iss', name: 'Estación Espacial Internacional', kind: 'craft', R: .055, model: 'iss', par: 'earth', fact: 'Da una vuelta a la Tierra cada 92 minutos aproximadamente, a unos 27 600 km/h. Posición calculada con sus datos orbitales.' });
add(sol, { id: 'jwst', name: 'Telescopio James Webb', kind: 'craft', R: .011, model: 'jwst', par: 'earth', fact: 'Observa en infrarrojo desde el punto L2, a 1,5 millones de km de la Tierra. Posición aproximada.' });
add(sol, { id: 'voyager', name: 'Voyager 1', kind: 'craft', R: .004, model: 'voyager', fact: 'El objeto humano más lejano. Salió en 1977 y ya está en el espacio interestelar. Posición aproximada.' });

const deep = (id, name, kind, ra, de, pc, R, o) => { const s = { id: 's-' + id, name, pos: raDec(ra, de).multiplyScalar(pc), bodies: [] }; const b = add(s, { id, name, kind, R, ...o }); s.star = b; return b; };
// Polo norte galáctico y centro galáctico (J2000)
export const GN = raDec(192.85948, 27.12825), GC = raDec(266.40499, -28.93617);
export const gBasis = (() => { const n = GN.clone(), x = GC.clone().addScaledVector(n, -GC.dot(n)).normalize(); return new THREE.Matrix4().makeBasis(x, n, V().crossVectors(x, n)); })();
deep('sgra', 'Sagitario A*', 'bh', 266.4168, -29.0078, 8178, 1.27e7, { mass: 0, fact: 'El agujero negro del centro de la Vía Láctea: unos 4,3 millones de veces la masa del Sol. El disco brillante es una recreación.' });
deep('galaxy', 'Vía Láctea', 'galaxy', 266.4168, -29.0078, 8178, 15000 * PC, { fact: 'Nuestra galaxia vista desde fuera: más de 100 000 millones de estrellas. Nadie la ha fotografiado así; es una recreación.' });
deep('m31', 'Galaxia de Andrómeda', 'galaxy', 10.6847, 41.2688, 778000, 22000 * PC, { fact: 'La gran galaxia más cercana, a 2,5 millones de años luz. Recreación artística.' });
const neb = (id, name, ra, de, pc, r, cols, fact) => deep(id, name, 'nebula', ra, de, pc, r * PC, { cols, fact: fact + ' Recreación artística.' });
neb('orion', 'Nebulosa de Orión', 83.822, -5.391, 412, 3.7, ['#ff5f7a', '#b06cff', '#5ab4ff'], 'La guardería de estrellas masivas más cercana. Se ve a simple vista en la espada de Orión.');
neb('eagle', 'Nebulosa del Águila', 274.7, -13.807, 1740, 8, ['#4fd0c0', '#e0a050', '#b04a3a'], 'Aquí están los Pilares de la Creación, columnas de gas donde nacen estrellas.');
neb('crab', 'Nebulosa del Cangrejo', 83.633, 22.0145, 2000, 1.7, ['#ff7a4a', '#5ac8ff', '#ffe0a0'], 'Restos de una supernova que se vio desde la Tierra en el año 1054.');
neb('carina', 'Nebulosa de Carina', 161.265, -59.866, 2600, 40, ['#ffb060', '#e0605a', '#6a8cff'], 'Una de las nebulosas más grandes y brillantes, visible desde el hemisferio sur.');
neb('helix', 'Nebulosa de la Hélice', 337.411, -20.837, 200, .45, ['#ff6a5a', '#5ae0d0', '#4a90ff'], 'Lo que queda de una estrella como el Sol: también puede ser nuestro futuro.');

// ---------- Exoplanetas ----------
export const exo = { M: EXO.M, F: EXO.F, hosts: [], planets: [] };
const SP = { O: 38000, B: 18000, A: 8600, F: 6700, G: 5700, K: 4700, M: 3300, L: 1900, T: 1200, Y: 500 };
export function addHost(h) {
  const [name, ra, dec, pc, spt, teff, rad, mass, ns, pl] = h;
  const H = { i: exo.hosts.length, name, ra, dec, pc: pc || 1500, noDist: !pc, spt, ns, teff: teff || SP[(spt || 'G')[0]] || 5500, teffEst: !teff };
  H.rad = rad || (/^PSR|^PSO/.test(name) ? 2e-5 : (H.teff > 6000 ? 1.4 : H.teff > 5200 ? 1 : H.teff > 3900 ? .75 : .3)); H.radEst = !rad; H.mass = mass || clamp(H.rad, .1, 3); H.massEst = !mass;
  H.pos = raDec(ra, dec).multiplyScalar(H.pc); H.L = H.rad ** 2 * (H.teff / 5772) ** 4; H.abs = 4.74 - 2.5 * Math.log10(Math.max(H.L, 1e-5));
  H.pl = pl.map(p => makePlanet(H, p)); exo.hosts.push(H); exo.planets.push(...H.pl); return H;
}
function makePlanet(H, [nm, year, m, f, per, a, R, M, T]) {
  const p = { host: H, name: nm[0] === '~' ? H.name + nm.slice(1) : nm, year, method: m, fac: f, per, a, R, mass: M, T, aEst: false, REst: false, TEst: false };
  if (!p.a) { p.aEst = true; p.a = per ? Math.cbrt(H.mass * (per / 365.25) ** 2) : 1; }
  if (!p.per) p.per2 = 365.25 * Math.sqrt(p.a ** 3 / H.mass); else p.per2 = per;
  if (!p.R) { p.REst = true; p.R = !M ? 1.5 : M < 2 ? M ** .28 : M < 130 ? .808 * M ** .589 : 17.7 * M ** -.044; }
  if (!p.T) { p.TEst = true; p.T = Math.round(278 * H.L ** .25 / Math.sqrt(p.a)); }
  p.type = p.R < 1.7 || (p.R < 2 && p.T > 900) ? 'rocky' : p.R < 3.6 ? 'mini' : p.R < 8 ? 'nep' : 'gas';
  p.temp = p.type === 'rocky' && p.T >= 180 && p.T <= 310;
  return p;
}
EXO.H.forEach(addHost);
// Candidatos a mundos de agua según estudios publicados
export const WATER = { 'TOI-1452 b': 'Su densidad permite un océano muy profundo. También podría ser roca: falta confirmarlo.', 'Kepler-138 d': 'Los modelos indican que cerca de la mitad de su volumen sería agua.', 'Kepler-138 c': 'Tan ligero para su tamaño que parece estar lleno de agua.', 'K2-18 b': 'Podría tener un océano global bajo una atmósfera de hidrógeno. Sigue en debate.', 'TOI-1468 c': 'Probable mundo de agua según su masa y su tamaño.', 'TOI-1266 c': 'Los modelos le dan un interior rico en agua.', 'Kepler-22 b': 'Candidato a planeta océano, sin confirmar.', 'TOI-270 d': 'Con vapor de agua detectado en su atmósfera.' };
export const TYPES = { rocky: 'Rocoso', mini: 'Minineptuno', nep: 'Tipo Neptuno', gas: 'Gigante gaseoso' };
export function look(p) {
  const T = p.T, h = hash(p.name), c = (...x) => x; let s; if (p.name in WATER) return { k: 'sea', pal: c('#0a3560', '#1f6fb4', '#dfeef6'), atm: { c: [.45, .7, 1], d: 20, h: .006 } };
  if (p.type === 'rocky') s = T > 1100 ? { k: 'lava', pal: c('#120c0c', '#2f2020', '#5a3a30'), emis: '#ff5a18' } : T > 600 ? { k: 'scorch', pal: c('#3a2c24', '#7a5a42', '#b89470') } : T > 330 ? { k: 'desert', pal: [c('#6a4326', '#b07a46', '#e0bd8a'), c('#5a4a30', '#a89060', '#dccfa0')][h > .5 ? 1 : 0], atm: { c: [.9, .75, .5], d: 14, h: .006 } } : T > 180 ? { k: 'ocean', pal: [c('#123a66', '#6b5a42', '#b8a27c'), c('#143f5a', '#7a5a3a', '#cdb48c'), c('#1b3358', '#5a4a6a', '#a89ab0')][Math.floor(h * 3)], atm: { c: [.42, .65, 1], d: 18, h: .0055 } } : { k: 'ice', pal: c('#6a7f94', '#b4c6d4', '#f2f8fc'), atm: { c: [.6, .75, .95], d: 4, h: .005 } };
  else if (p.type === 'mini') s = { k: 'haze', pal: T > 900 ? c('#5a3f4f', '#8f6a78', '#c9a8ac') : T > 400 ? c('#3f6a70', '#74a8a4', '#b8dcd0') : c('#3a5f9a', '#74a0d0', '#c0dcf0'), atm: { c: T > 900 ? [.8, .6, .7] : [.5, .8, .95], d: 16, h: .008 } };
  else if (p.type === 'nep') s = { k: 'gas', pal: T > 900 ? c('#3a2f5a', '#6a5a94', '#a898c8') : h > .5 ? c('#2f4fa8', '#5f86e0', '#c3d6ff') : c('#2f7f8f', '#6abcc4', '#c4eeec'), atm: { c: [.5, .7, 1], d: 12, h: .006 } };
  else s = { k: 'gas', pal: T > 1700 ? c('#2a0f0c', '#6a2416', '#c8542a') : T > 1000 ? c('#101c3c', '#24468a', '#5a8ad0') : T > 350 ? c('#5a7a9a', '#a8c0d4', '#eef4f8') : [c('#8d5a3a', '#d0a070', '#f2e0c4'), c('#7a5a48', '#c8b090', '#ece0cc'), c('#9a7a4a', '#dcc391', '#f4e6c3')][Math.floor(h * 3)], emis: T > 1700 ? '#ff4a1a' : T > 1200 ? '#43120d' : 0, atm: { c: T > 1700 ? [1, .5, .3] : T > 1000 ? [.35, .55, 1] : [.9, .8, .65], d: 9, h: .005 } };
  return s;
}
const systems = new Map();
export function systemOf(H) {
  if (systems.has(H.i)) return systems.get(H.i);
  const sys = { id: 'h' + H.i, name: H.name, pos: H.pos, bodies: [], exo: true, host: H }, r = rng(hash(H.name));
  const nrm = V(r() - .5, r() - .5, r() - .5).normalize(), x = V().crossVectors(nrm, V(.3, 1, .2)).normalize(), y = V().crossVectors(nrm, x);
  sys.star = add(sys, { id: 'x' + H.i, name: H.name, kind: 'star', R: H.rad * R_SUN, teff: H.teff, host: H, mass: H.mass * 332946 });
  H.pl.forEach((p, i) => {
    const lk = look(p), g = 9.81 * (p.mass && p.R ? clamp(p.mass / p.R ** 2, .1, 60) : clamp((p.R < 1.7 ? p.R ** 1.6 : p.R < 8 ? 1.1 : 2.5), .3, 6));
    const atm = lk.atm, star = kelvin(H.teff);
    add(sys, { id: p.name, name: p.name, kind: 'planet', exo: p, R: p.R * R_E, mass: p.mass, T: p.T, g, look: lk, pal: lk.pal, atm, orb: { a: p.a * AU, per: p.per2, ph: hash(p.name) * 6.283, x, y }, lock: p.per2 < 60, spin: .4 + hash(p.name + 's') * 1.6,
      surf: lk.k === 'sea' ? 'sea' : p.type === 'rocky' ? { lava: 'lava', scorch: 'moon', desert: 'mars', ocean: 'ocean', ice: 'ice' }[lk.k] : 'gas',
      sky: atm ? { z: '#' + new THREE.Color(atm.c[0] * .45 * (.5 + .5 * star.r), atm.c[1] * .5 * (.4 + .6 * star.g), atm.c[2] * .72 * (.35 + .65 * star.b)).getHexString(THREE.LinearSRGBColorSpace), h: '#' + new THREE.Color(clamp(atm.c[0] * .6 + .35 * star.r), clamp(atm.c[1] * .6 + .32 * star.g), clamp(atm.c[2] * .55 + .3 * star.b)).getHexString(THREE.LinearSRGBColorSpace), d: lk.k === 'ice' ? .6 : 1, cloud: lk.k === 'ocean' || lk.k === 'sea' ? .5 : .25 } : null });
  });
  systems.set(H.i, sys); return sys;
}

// ---------- Actualización de posiciones ----------
const JD0 = 2440587.5, AX = V(), X = V();
export const jd = ms => ms / 864e5 + JD0;
function kepler([a, e, i, O, w, M0, ep], t) {
  let M = (M0 + 360 / (365.256898 * a ** 1.5) * (jd(t) - ep)) * D2R; M = M % (2 * Math.PI); let E = e > .8 ? Math.PI : M; for (let k = 0; k < 40; k++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-10) break; }
  return orbPt([a, e, i, O, w], E);
}
function orbPt([a, e, i, O, w], E) {
  const px = a * (Math.cos(E) - e), py = a * Math.sqrt(1 - e * e) * Math.sin(E); i *= D2R; O *= D2R; w *= D2R;
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i);
  const x = (cw * cO - sw * sO * ci) * px + (-sw * cO - cw * sO * ci) * py, y = (cw * sO + sw * cO * ci) * px + (-sw * sO + cw * cO * ci) * py, z = sw * si * px + cw * si * py, ob = 23.43928 * D2R;
  return eq(x, y * Math.cos(ob) - z * Math.sin(ob), y * Math.sin(ob) + z * Math.cos(ob)).multiplyScalar(AU);
}
const av = (v, out) => out.set(v.x, v.z, -v.y).multiplyScalar(AU);
function axis(b, date) {
  if (b.id === 'earth') { // tiempo sidéreo + precesión y nutación: el Sol queda donde debe en cada ciudad
    const m = A.Rotation_EQD_EQJ(date), th = A.SiderealTime(date) * 15 * D2R, f = (x, y, z) => { const v = A.RotateVector(m, new A.Vector(x, y, z, A.MakeTime(date))); return V(v.x, v.z, -v.y); };
    return basis(b, f(Math.cos(th), Math.sin(th), 0), f(0, 0, 1));
  }
  const r = A.RotationAxis(A.Body[b.ab], date), N = V(r.north.x, r.north.z, -r.north.y), ra = r.ra * 15 * D2R;
  const Q = eq(-Math.sin(ra), Math.cos(ra), 0), Y = V().crossVectors(N, Q), W = r.spin * D2R;
  basis(b, X.copy(Q).multiplyScalar(Math.cos(W)).addScaledVector(Y, Math.sin(W)).normalize().clone(), N.normalize());
}
export const issState = { get: null };
export function updateSol(t) {
  const date = new Date(t); let jm;
  for (const b of sol.bodies) {
    if (b.id === 'sun') { axis(b, date); continue; }
    const par = b.par && bodies.get(b.par);
    if (b.ab && b.ab !== 'Moon') { av(A.HelioVector(A.Body[b.ab], date), b.loc); axis(b, date); }
    else if (b.ab === 'Moon') { av(A.GeoMoon(date), b.loc).add(par.loc); axis(b, date); }
    else if (b.jm) { jm ||= A.JupiterMoons(date); av(jm[b.jm], b.loc); X.copy(b.loc).normalize().negate(); b.loc.add(par.loc); basis(b, ortho(X, par.N), par.N.clone()); }
    else if (b.a) { const th = b.ph + t / 864e5 / b.per * 6.283185, n = par.N; X.set(1, 0, 0).addScaledVector(n, -n.x).normalize(); const y = V().crossVectors(n, X); b.loc.copy(X).multiplyScalar(Math.cos(th)).addScaledVector(y, Math.sin(th)); X.copy(b.loc).negate(); b.loc.multiplyScalar(b.a).add(par.loc); basis(b, X.clone(), n.clone()); }
    else if (b.el) { b.loc.copy(kepler(b.el, t)); const s = t / 3.6e6 / 9 * 6.283; basis(b, V(Math.cos(s), 0, Math.sin(s)), V(0, 1, 0)); }
    else if (b.id === 'jwst') { b.loc.copy(par.loc).multiplyScalar(1 + 1.5e6 / par.loc.length()); X.copy(par.loc).normalize().negate(); basis(b, ortho(X, V(0, 1, 0)), V(0, 1, 0)); }
    else if (b.id === 'voyager') { const yrs = (t - Date.UTC(2026, 10, 15)) / 3.15576e10; b.loc.copy(raDec(258.1, 12.4)).multiplyScalar((173.1 + 3.57 * yrs) * AU); }
    else if (b.id === 'iss') updateISS(b, t);
  }
}
const ortho = (x, n) => x.clone().addScaledVector(n, -x.dot(n)).normalize();
export function updateISS(b, t) {
  const e = bodies.get('earth').loc, s = issState.get && issState.get(t);
  if (s) { b.loc.copy(s.p).add(e); const up = s.p.clone().normalize(), f = ortho(s.v.clone().normalize(), up); basis(b, f, up); b.approx = s.approx; }
}
export function updateExo(sys, t) {
  for (const b of sys.bodies) if (b.orb) {
    const o = b.orb, th = o.ph + t / 864e5 / o.per * 6.283185; b.loc.copy(o.x).multiplyScalar(o.a * Math.cos(th)).addScaledVector(o.y, o.a * Math.sin(th));
    const n = V().crossVectors(o.x, o.y), s = t / 864e5 / b.spin * 6.283; basis(b, b.lock ? X.copy(b.loc).normalize().negate().clone() : o.x.clone().multiplyScalar(Math.cos(s)).addScaledVector(o.y, Math.sin(s)), n);
  }
}
export function orbitPoints(b, t) {
  const pts = [], n = 256;
  if (b.orb) for (let i = 0; i <= n; i++) { const a = i / n * 6.283185; pts.push(b.orb.x.clone().multiplyScalar(b.orb.a * Math.cos(a)).addScaledVector(b.orb.y, b.orb.a * Math.sin(a))); }
  else if (b.el) for (let i = 0; i <= n; i++) pts.push(orbPt(b.el, i / n * 6.283185));
  else if (b.ab && b.kind !== 'star' && b.id !== 'moon') { const T = { Mercury: 87.97, Venus: 224.7, Earth: 365.26, Mars: 686.98, Jupiter: 4332.6, Saturn: 10759, Uranus: 30688, Neptune: 60195, Pluto: 90560 }[b.ab]; const m = b.ab === 'Pluto' ? 90 : 200; for (let i = 0; i <= m; i++) pts.push(av(A.HelioVector(A.Body[b.ab], new Date(t + (i / m - .5) * T * 864e5)), V())); }
  return pts;
}
// Distancia y dirección entre cuerpos, sin perder precisión dentro de un mismo sistema
export function rel(a, b, out = V()) { if (a.sys === b.sys) return out.copy(b.loc).sub(a.loc); return out.copy(b.sys.pos).sub(a.sys.pos).multiplyScalar(PC).add(b.loc).sub(a.loc); }
