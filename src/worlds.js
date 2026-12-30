// De qué está hecho cada mundo, qué se vería al bajar y con cuánta certeza se sabe.
// tag: 'c' confirmado por misiones, 'p' muy probable, 'h' hipótesis.
import { WATER } from './universe.js';
export const TAG = { c: 'Confirmado', p: 'Muy probable', h: 'Hipótesis' };
const L = (n, r, c, d) => ({ n, r, c, d }); // capa: nombre, radio exterior (0..1), color, detalle

const MADE = {
  sun: [['Hidrógeno 73 %, helio 25 % y el resto, elementos pesados.'], [L('Corona y fotosfera', 1, '#ffd98a', 'Plasma a 5500 °C'), L('Zona convectiva', .97, '#ffae4a', 'Plasma que hierve en burbujas'), L('Zona radiativa', .7, '#ff8a2a', 'La luz tarda miles de años en cruzarla'), L('Núcleo', .25, '#fff2c8', 'Fusión a 15 millones de °C')]],
  mercury: [['Roca oscura con grafito y un núcleo de hierro enorme.'], [L('Corteza', 1, '#8c857c', 'Roca volcánica llena de cráteres'), L('Manto', .98, '#7a5a44', 'Silicatos'), L('Núcleo', .83, '#d8a24a', 'Hierro, en parte líquido')]],
  venus: [['Suelo de basalto volcánico bajo aire de dióxido de carbono.'], [L('Nubes', 1, '#ecd59a', 'Gotas de ácido sulfúrico'), L('Corteza', .97, '#8a5a2a', 'Basalto a unos 465 °C'), L('Manto', .95, '#a8482a', 'Roca caliente'), L('Núcleo', .5, '#e0b04a', 'Hierro y níquel')]],
  earth: [['Roca de silicatos, océanos de agua y un núcleo de hierro.'], [L('Océanos y corteza', 1, '#3f7fc4', 'El 71 % es mar'), L('Manto', .985, '#c0562a', 'Roca que fluye muy despacio'), L('Núcleo externo', .55, '#f0a83a', 'Hierro líquido'), L('Núcleo interno', .19, '#fff0c0', 'Hierro sólido')]],
  mars: [['Basalto cubierto de polvo de óxido de hierro: está oxidado.'], [L('Corteza', 1, '#c0683f', 'Basalto y óxido de hierro'), L('Manto', .97, '#8a4228', 'Silicatos'), L('Núcleo', .5, '#dba54a', 'Hierro con azufre')]],
  jupiter: [['Casi todo hidrógeno y helio. No tiene suelo.'], [L('Nubes', 1, '#e0bd94', 'Amoníaco y agua'), L('Hidrógeno líquido', .985, '#b06a3c', 'Pasa de gas a líquido sin superficie'), L('Hidrógeno metálico', .8, '#9aa3b4', 'Conduce electricidad'), L('Núcleo difuso', .42, '#ffd27a', 'Roca y hielo medio disueltos')]],
  saturn: [['Hidrógeno y helio, con posible lluvia de diamantes.'], [L('Nubes', 1, '#ead3a0', 'Amoníaco'), L('Hidrógeno líquido', .97, '#b98a4c', 'Aquí caerían los diamantes'), L('Hidrógeno metálico', .5, '#98a0b0', 'Con gotas de helio'), L('Núcleo', .3, '#ffcf80', 'Roca, hielo y hierro')]],
  uranus: [['Más del 80 % de su masa es un fluido caliente de agua, metano y amoníaco.'], [L('Atmósfera', 1, '#a9dde0', 'Hidrógeno, helio y metano'), L('Mar profundo', .8, '#2f8a9a', 'Fluido denso y caliente'), L('Hielo negro', .5, '#1d2430', 'Agua superiónica, posible'), L('Núcleo', .2, '#c08a5a', 'Roca, a unos 5000 °C')]],
  neptune: [['Como Urano: agua, metano y amoníaco bajo una atmósfera helada.'], [L('Atmósfera', 1, '#5f86e0', 'Hidrógeno, helio y metano'), L('Mar profundo', .83, '#2a4fa0', 'Fluido denso y caliente'), L('Hielo negro', .5, '#1b2030', 'Agua superiónica, posible'), L('Núcleo', .25, '#c08a5a', 'Roca')]],
  pluto: [['Montañas de hielo de agua y un glaciar de nitrógeno.'], [L('Hielos', 1, '#efe8dc', 'Nitrógeno, metano y monóxido de carbono'), L('Hielo de agua', .97, '#9fb7cc', 'Duro como la roca'), L('Océano', .75, '#3a6a94', 'Posible, bajo el hielo'), L('Núcleo', .7, '#8a6a50', 'Roca')]],
  moon: [['Basalto y polvo gris muy fino llamado regolito.'], [L('Corteza', 1, '#a9a7a2', 'Roca clara y mares de basalto'), L('Manto', .97, '#6f665c', 'Silicatos'), L('Núcleo', .2, '#d8a24a', 'Hierro')]],
  io: [['Roca, azufre y lava. Nada de agua.'], [L('Corteza', 1, '#e6d06a', 'Azufre y dióxido de azufre'), L('Manto', .97, '#c8501e', 'Roca en parte fundida'), L('Núcleo', .45, '#d8a24a', 'Hierro')]],
  europa: [['Hielo de agua por fuera y un mar salado por dentro.'], [L('Hielo', 1, '#efe9de', 'Unos 15 a 25 km, quizá más'), L('Océano salado', .985, '#2a6fae', 'De 60 a 150 km de fondo'), L('Manto', .92, '#8a6248', 'Roca'), L('Núcleo', .4, '#d8a24a', 'Hierro')]],
  enceladus: [['Hielo limpio sobre un océano que escapa en géiseres.'], [L('Hielo', 1, '#f2f8fb', 'El mundo más blanco del sistema solar'), L('Océano salado', .9, '#2f86b8', 'Alimenta los géiseres'), L('Núcleo', .73, '#8a6a50', 'Roca porosa y tibia')]],
  titan: [['Hielo de agua duro como roca, arena orgánica y mares de metano.'], [L('Atmósfera', 1, '#e0a04a', 'Nitrógeno y metano'), L('Hielo', .97, '#b89a7a', 'Con dunas de granos orgánicos'), L('Océano', .93, '#3a6a94', 'Agua, bajo el hielo'), L('Núcleo', .75, '#8a6a50', 'Roca')]],
  triton: [['Nitrógeno congelado con géiseres oscuros.'], [L('Hielos', 1, '#efdccf', 'Nitrógeno, metano y agua'), L('Hielo de agua', .97, '#a9bccd', 'Con posible océano'), L('Núcleo', .7, '#8a6a50', 'Roca')]],
};
const ICY = [['Mezcla de hielo de agua y roca.'], [L('Corteza', 1, '#c9d0d6', 'Hielo sucio con cráteres'), L('Interior', .96, '#8aa0b4', 'Hielo y roca'), L('Núcleo', .6, '#7a6250', 'Roca')]], ROCK = [['Roca y polvo sin aire.'], [L('Superficie', 1, '#8a857e', 'Polvo y cráteres'), L('Interior', .9, '#6a5a4c', 'Roca')]];
const EXOM = {
  rocky: [['Por su densidad, roca y hierro.'], [L('Superficie', 1, '#a8825a', 'Sin observar'), L('Manto', .97, '#a8482a', 'Silicatos'), L('Núcleo', .5, '#e0b04a', 'Hierro')]],
  lava: [['Roca tan caliente que se funde.'], [L('Océano de magma', 1, '#ff6a1e', 'Roca líquida'), L('Manto', .9, '#8a2f18', 'Silicatos'), L('Núcleo', .5, '#e0b04a', 'Hierro')]],
  sea: [['Su densidad encaja con muchísima agua.'], [L('Vapor y nubes', 1, '#dfeef6', 'Agua y quizá hidrógeno'), L('Océano global', .97, '#1f6fb4', 'Cientos de km de fondo'), L('Hielo a presión', .85, '#a9c6e0', 'Sólido aunque esté caliente'), L('Roca y hierro', .6, '#8a5a40', 'Núcleo')]],
  mini: [['Núcleo sólido bajo una atmósfera gruesa.'], [L('Atmósfera', 1, '#8fc0c4', 'Hidrógeno, helio y vapor'), L('Fluido denso', .75, '#3a7a94', 'Agua o roca fundida'), L('Núcleo', .5, '#8a5a40', 'Roca y hierro')]],
  nep: [['Hielos y gas, parecido a Neptuno.'], [L('Atmósfera', 1, '#6f98dc', 'Hidrógeno, helio y metano'), L('Fluido de hielos', .8, '#2f5a9a', 'Agua, amoníaco y metano'), L('Núcleo', .3, '#8a5a40', 'Roca')]],
  gas: [['Hidrógeno y helio, como Júpiter.'], [L('Nubes', 1, '#c8a888', 'Según su temperatura'), L('Hidrógeno líquido', .97, '#9a5a3a', 'Sin superficie'), L('Hidrógeno metálico', .75, '#98a0b0', 'Conduce electricidad'), L('Núcleo', .3, '#ffcf80', 'Roca y hielo')]],
};
export function made(b) {
  if (MADE[b.id]) return { text: MADE[b.id][0][0], layers: MADE[b.id][1] };
  let m; if (b.exo) m = EXOM[b.surf === 'sea' ? 'sea' : b.look.k === 'lava' ? 'lava' : b.exo.type]; else if (b.id === 'phobos' || b.id === 'deimos' || b.id === 'halley') m = ROCK; else if (b.surf && b.sys.id === 'sol') m = ICY;
  return m ? { text: m[0][0], layers: m[1], est: !!b.exo } : null;
}

// ---------- Inmersiones por capas ----------
const top = (o) => ({ deck: 'cloud', self: 0, sunK: 1, fog: 1.25e-4, cov: .6, ...o }), mid = o => ({ deck: 'cloud', self: .32, sunK: .12, fog: 2.6e-4, cov: .95, bolts: 1, ...o }), dark = o => ({ deck: 'none', self: 1, sunK: 0, fog: .0035, cov: 0, ...o }), sea = o => ({ deck: 'sea', self: 1, sunK: 0, fog: 6e-4, cov: 0, ...o });
const P = { diamond: { kind: 'gem', n: 900, vel: [1.5, -7, .8], size: .19, col: '#dff2ff', glow: .25 }, soot: { kind: 'flake', n: 700, vel: [3, -2.2, 1], size: .06, col: '#0b0b0d', glow: 0 }, mush: { kind: 'ball', n: 420, vel: [2, -15, 1], size: .13, col: '#eef4f8', glow: .5 }, molten: { kind: 'drop', n: 520, vel: [0, -12, 0], size: .1, col: '#ffd9a0', glow: 1.3, st: 3 }, helium: { kind: 'drop', n: 480, vel: [.6, -9, 0], size: .07, col: '#ffe6c0', glow: .7, st: 4 }, snow: { kind: 'flake', n: 800, vel: [2, -1.4, .6], size: .045, col: '#ffffff', glow: .3 }, glass: { kind: 'shard', n: 900, vel: [70, -7, 9], size: .1, col: '#a9d4ff', glow: .3, st: 6 }, iron: { kind: 'drop', n: 640, vel: [9, -26, 2], size: .11, col: '#ff8a34', glow: 1.5, st: 7 }, methane: { kind: 'drop', n: 260, vel: [.5, -1.7, 0], size: .1, col: '#e8b46a', glow: .15, st: 1.2 }, marine: { kind: 'flake', n: 500, vel: [.15, -.12, .1], size: .03, col: '#cfe8f4', glow: .5 }, ash: { kind: 'flake', n: 420, vel: [.8, 1.1, .3], size: .05, col: '#ff9a4a', glow: 1.2 }, frost: { kind: 'gem', n: 420, vel: [.4, -.9, .2], size: .03, col: '#e8f6ff', glow: .5 } };
const DIVE = {
  jupiter: [
    top({ n: 'Nubes de amoníaco', km: 0, T: '-145 °C', bar: '1 atm', z: '#6d5a4c', h: '#ecd0aa', tint: '#f7e6cf', precip: P.frost, tag: 'c', txt: 'Las franjas que ves desde el espacio son nubes heladas de amoníaco. La Gran Mancha Roja es una tormenta de estas nubes, no un volcán.' }),
    mid({ n: 'Tormentas de agua', km: 65, T: '0 °C', bar: '5 atm', z: '#1c222e', h: '#5f6a78', tint: '#8a94a2', precip: P.mush, tag: 'p', txt: 'Rayos y granizo de agua con amoníaco. La sonda Juno detectó estos relámpagos.' }),
    dark({ n: 'Hidrógeno líquido', km: 5000, T: '1000 a 8000 °C', bar: 'más de 1000 atm', z: '#3a1206', h: '#b8501c', precip: P.helium, tag: 'p', txt: 'El gas se aprieta hasta volverse líquido, sin orilla ni superficie. Caerías sin tocar nada.' }),
    sea({ n: 'Mar de hidrógeno metálico', km: 15000, T: '8000 a 16 000 °C', bar: 'más de 2 millones de atm', z: '#e07a2c', h: '#ffd08a', seaA: '#343946', seaB: '#e8edf6', waves: .5, precip: P.helium, tag: 'p', txt: 'El hidrógeno se comporta como un metal líquido y crea el campo magnético más fuerte de todos los planetas.' }),
    dark({ n: 'Núcleo difuso', km: 45000, T: 'más de 16 000 °C', bar: 'decenas de millones de atm', z: '#d8701c', h: '#ffd07a', fog: .006, precip: P.molten, tag: 'p', txt: 'Juno mostró que el núcleo no es una bola sólida: roca y hielo están medio disueltos en el hidrógeno.' }),
  ],
  saturn: [
    top({ n: 'Bruma de amoníaco', km: 0, T: '-139 °C', bar: '1 atm', z: '#8b7a55', h: '#f3dda9', tint: '#fbeecb', precip: P.frost, tag: 'c', txt: 'Nubes doradas de cristales de amoníaco sobre un mundo sin suelo.' }),
    mid({ n: 'Rayos y hollín', km: 1000, T: 'cientos de °C', bar: 'miles de atm', z: '#15110c', h: '#6a5a3c', tint: '#7a6a4c', precip: P.soot, tag: 'h', txt: 'La idea: los rayos rompen el metano y sueltan carbono, que cae como hollín.' }),
    dark({ n: 'Lluvia de diamantes', km: 6000, T: 'miles de °C', bar: 'más de 100 000 atm', z: '#1c1608', h: '#8a6a30', precip: P.diamond, tag: 'h', txt: 'Al hundirse, el hollín se aprieta en grafito y luego en diamante. Empezaría a unos 6000 km y seguiría otros 30 000. Nadie lo ha visto.' }),
    sea({ n: 'Diamante derretido', km: 36000, T: '8000 °C', bar: 'millones de atm', z: '#c8641e', h: '#ffc878', seaA: '#5a5e68', seaB: '#f2f0ea', waves: .45, precip: P.molten, tag: 'h', txt: 'Por encima de unos 8000 °C hasta el diamante se funde. Abajo hay hidrógeno metálico.' }),
  ],
  uranus: [
    top({ n: 'Nubes de metano', km: 0, T: '-224 °C', bar: 'menos de 1 atm', z: '#3f8f9e', h: '#c4ecee', tint: '#e6fbfb', cov: .35, precip: P.snow, tag: 'c', txt: 'El planeta más frío: hasta 224 grados bajo cero. El metano le da el color.' }),
    dark({ n: 'Mar caliente de agua y amoníaco', km: 5000, T: 'miles de °C', bar: 'más de 100 000 atm', z: '#04262e', h: '#1f8a94', precip: P.marine, tag: 'p', txt: 'Aquí está la sorpresa: por dentro no es frío. Es un fluido denso y ardiente de agua, amoníaco y metano.' }),
    dark({ n: 'Lluvia de diamantes', km: 8000, T: 'unos 4000 °C', bar: 'más de un millón de atm', z: '#06202a', h: '#2f9aa6', precip: { ...P.diamond, size: .22, vel: [.6, -4, .3] }, tag: 'h', txt: 'La presión separa el carbono del metano y lo vuelve diamante. En laboratorio se logró con láseres; en Urano nadie lo ha visto.' }),
    { deck: 'crystal', self: 1, sunK: 0, fog: .0022, cov: 0, n: 'Hielo negro', km: 14000, T: 'casi 5000 °C', bar: 'millones de atm', z: '#2a0d06', h: '#a8481c', precip: P.diamond, tag: 'h', txt: 'Agua superiónica: un hielo oscuro que sigue sólido a miles de grados por la presión.' },
  ],
  neptune: [
    top({ n: 'Vientos supersónicos', km: 0, T: '-200 °C', bar: '1 atm', z: '#1f418f', h: '#8fb2f4', tint: '#dbe7ff', cov: .5, precip: { ...P.snow, vel: [34, -1.5, 5], st: 3 }, tag: 'c', txt: 'Nubes de metano helado arrastradas por los vientos más rápidos del sistema solar.' }),
    dark({ n: 'Mar caliente de agua y amoníaco', km: 5000, T: 'miles de °C', bar: 'más de 100 000 atm', z: '#050f2c', h: '#2450a8', precip: P.marine, tag: 'p', txt: 'Igual que en Urano, bajo el frío hay un fluido denso y ardiente.' }),
    dark({ n: 'Lluvia de diamantes', km: 10000, T: 'unos 4000 °C', bar: 'más de un millón de atm', z: '#071238', h: '#3a68c8', precip: { ...P.diamond, size: .24, vel: [.8, -4.5, .3] }, tag: 'h', txt: 'Los experimentos con láser formaron diamantes diminutos en estas condiciones. Dentro de Neptuno podrían crecer mucho más.' }),
    { deck: 'crystal', self: 1, sunK: 0, fog: .0022, cov: 0, n: 'Hielo negro', km: 15000, T: 'miles de °C', bar: 'millones de atm', z: '#260c0a', h: '#944020', precip: P.diamond, tag: 'h', txt: 'Agua superiónica, sólida y oscura, a temperaturas de estrella fría.' },
  ],
};
function exoDive(b) {
  const T = b.T, z = b.sky.z, h = b.sky.h, tC = `${Math.round(T - 273)} °C`, iron = T > 1800, glass = T > 900, special = b.name === 'HD 189733 b' ? 'Su azul no es mar: son partículas de silicato. Los vientos, de unos 8700 km/h, harían volar gotas de vidrio de lado.' : b.name === 'WASP-76 b' ? 'De día supera los 2400 °C y evapora el hierro. El viento lo lleva al lado nocturno, donde se condensa y caería como lluvia.' : null;
  const a = [top({ n: iron ? 'Nubes de metal' : glass ? 'Nubes de silicato' : T > 350 ? 'Bruma caliente' : T > 180 ? 'Nubes de agua' : 'Nubes de amoníaco', km: 0, T: tC, bar: '1 atm', z, h, precip: glass ? null : P.frost, tag: 'h', txt: iron ? 'A esta temperatura los metales se evaporan y forman nubes.' : glass ? 'Con este calor las nubes serían de roca vaporizada, parecida a la arena.' : 'Composición estimada a partir de su temperatura.' })];
  if (iron) a.push(mid({ n: 'Lluvia de hierro', km: 300, T: 'más de 1500 °C', bar: 'varias atm', z: '#1a0705', h: '#8a2f14', tint: '#8a4a34', bolts: 0, precip: P.iron, tag: b.name === 'WASP-76 b' ? 'p' : 'h', txt: special || 'El hierro se condensa en el lado más frío y cae en gotas.' }));
  else if (glass) a.push(mid({ n: 'Lluvia de vidrio', km: 200, T: tC, bar: 'varias atm', z: '#0a1e4a', h: '#4a86d8', tint: '#9ab8e4', bolts: 0, self: .6, precip: P.glass, tag: 'h', txt: special || 'Los silicatos pueden formar gotas de vidrio que el viento arrastra casi en horizontal.' }));
  else a.push(mid({ n: 'Tormentas profundas', km: 80, T: 'más cálido', bar: '10 atm', z: '#141a26', h: '#56657a', tint: '#8794a6', precip: P.mush, tag: 'h', txt: 'Como en Júpiter, más abajo podría haber tormentas eléctricas.' }));
  a.push(dark({ n: b.exo.type === 'gas' ? 'Hidrógeno líquido' : 'Fluido caliente', km: 5000, T: 'miles de °C', bar: 'miles de atm', z: '#2c0f08', h: '#a8481c', precip: b.exo.type === 'nep' ? P.diamond : P.helium, tag: 'p', txt: b.exo.type === 'nep' ? 'Si se parece a Neptuno, aquí también podrían caer diamantes.' : 'Sin suelo: el gas se vuelve líquido poco a poco.' })); return a;
}
export const dive = b => DIVE[b.id] || (b.exo && b.surf === 'gas' && b.sky ? exoDive(b) : null);

// ---------- Lugares ----------
const UNDER = (z, h, txt, tag, o = {}) => ({ id: 'deep', n: 'Océano bajo el hielo', kind: 'deep', env: { z, h, self: 1, sunK: 0, fog: .011, cov: 0 }, precip: P.marine, vents: 1, ice: 1, txt, tag, ...o });
const SITES = {
  mercury: [{ id: 'base', n: 'Llanura de cráteres', tag: 'c', txt: 'Roca oscura con grafito y sin aire. Mediodía a más de 400 °C; de noche, 170 bajo cero.' }],
  venus: [{ id: 'base', n: 'Llanura volcánica', kind: 'venus', precip: P.ash, bolts: 0, tag: 'c', txt: 'Lajas de basalto a 465 °C y una presión 93 veces la de la Tierra. La lluvia de ácido se evapora antes de tocar el suelo.' }],
  mars: [{ id: 'olympus', n: 'Monte Olimpo', kind: 'olympus', ll: [18.4, -133.6], tag: 'c', txt: 'El volcán más alto conocido está aquí, no en Júpiter: unos 26 km de alto y 600 de ancho. Estás al borde de su caldera.' }, { id: 'base', n: 'Desierto oxidado', kind: 'mars', ll: [-4.6, 137.4], tag: 'c', txt: 'Basalto cubierto de polvo de óxido de hierro. Los atardeceres son azules.' }],
  moon: [{ id: 'base', n: 'Mar de basalto', tag: 'c', txt: 'Los mares de la Luna no tienen agua: son lava antigua cubierta de polvo gris.' }],
  io: [{ id: 'loki', n: 'Lago de lava Loki', kind: 'loki', plumes: 'io', jup: 1, tag: 'c', txt: 'El volcán gigante de la zona de Júpiter está en su luna Ío. Loki es un lago de lava de unos 200 km con el borde al rojo vivo.' }, { id: 'base', n: 'Llanura de azufre', kind: 'io', plumes: 'io', jup: 1, tag: 'c', txt: 'Azufre amarillo y unos 400 volcanes que lanzan penachos al espacio.' }],
  europa: [{ id: 'base', n: 'Hielo agrietado', kind: 'europa', jup: 1, tag: 'c', txt: 'Corteza de hielo cruzada por grietas y sales oscuras. Júpiter llena el cielo.' }, UNDER('#010810', '#0b3350', 'Un mar salado con más agua que toda la Tierra. El fondo con chimeneas calientes es una posibilidad, aún sin comprobar.', 'p')],
  enceladus: [{ id: 'base', n: 'Géiseres del polo sur', kind: 'ice', ll: [-64], plumes: 'enceladus', tag: 'c', txt: 'Chorros de vapor y hielo que salen del océano interior. La sonda Cassini los atravesó.' }, UNDER('#01090e', '#0d4258', 'Mar bajo el hielo con señales de agua caliente en el fondo.', 'p')],
  titan: [{ id: 'base', n: 'Mar de metano', kind: 'titan', precip: P.methane, tag: 'c', txt: 'Lagos y mares de metano líquido a -179 °C. La lluvia cae en gotas grandes y lentas. Las piedras son de hielo.' }],
  pluto: [{ id: 'base', n: 'Glaciar de nitrógeno', kind: 'sputnik', ll: [20], precip: P.frost, tag: 'c', txt: 'Hielo de nitrógeno de al menos 4 km de grosor, partido en celdas. Las montañas son de hielo de agua.' }],
  triton: [{ id: 'base', n: 'Géiseres de nitrógeno', kind: 'ice', plumes: 'triton', jup: 1, tag: 'c', txt: 'Columnas oscuras que la sonda Voyager 2 vio subir unos 8 km.' }],
};

const seaEnv = b => ({ waves: 1, seaA: '#08304e', seaB: '#8ec4e6' });
export function sites(b) {
  if (SITES[b.id]) return SITES[b.id]; const dv = dive(b); if (dv) return [{ id: 'base', n: 'Bajar capa por capa', kind: 'gas', dive: dv }];
  if (b.surf === 'sea') return [{ id: 'base', n: 'Océano sin orillas', kind: 'sea', ...seaEnv(b), tag: 'h', txt: (WATER[b.name] || '') + ' Sin continentes que las frenen, las olas crecerían como montañas.' }, { id: 'deep', n: 'Bajo el agua', kind: 'deep', env: { z: '#021a30', h: '#0b5a8a', self: 1, sunK: 0, fog: .008, cov: 0 }, precip: P.marine, tag: 'h', floor: '#a9c6e0', txt: 'A cientos de kilómetros la presión convierte el agua en hielo sólido, aunque esté caliente. Ese sería el fondo.' }];
  if (b.exo) { const k = b.look.k; return [{ id: 'base', n: 'Superficie', kind: k === 'lava' ? 'lavasea' : b.surf, precip: k === 'lava' ? P.ash : k === 'ice' ? P.frost : null, tag: 'h', txt: b.name === '55 Cnc e' ? 'Un año dura unas 18 horas y su cara de día ronda los 1500 °C: la superficie sería un océano de magma burbujeante.' : k === 'lava' ? `Con ${Math.round(b.T - 273)} °C la roca se funde y forma mares de lava.` : k === 'ocean' ? 'Su temperatura permitiría agua líquida, si tiene aire. El paisaje es una suposición.' : k === 'ice' ? 'Tan frío que el agua sería roca. Paisaje supuesto.' : 'Desierto de roca caliente. Paisaje supuesto a partir de su temperatura.' }]; }
  if (b.surf) return [{ id: 'base', n: 'Superficie', tag: 'p', jup: b.par ? 1 : 0, txt: b.surf === 'ice' ? 'Hielo tan frío que es duro como la piedra.' : 'Hielo sucio y roca llenos de cráteres. El relieve es aproximado.' }];
  return [];
}
// Lista de la pestaña «Suelos y mares»: [cuerpo, lugar, título, frase]
export const SCENES = [
  ['mars', 'olympus', 'El volcán más alto', 'Monte Olimpo, Marte'], ['io', 'loki', 'Lago de lava gigante', 'Loki, en la luna Ío de Júpiter'], ['jupiter', 'base', 'Caída dentro de Júpiter', 'De las nubes al hidrógeno metálico'], ['saturn', 'base', 'Lluvia de diamantes', 'Saturno, capa por capa'], ['uranus', 'base', 'Frío por fuera, ardiente por dentro', 'Urano y su mar escondido'], ['neptune', 'base', 'Vientos supersónicos', 'Neptuno'],
  ['x:TOI-1452 b', 'base', 'Un planeta de pura agua', 'TOI-1452 b, candidato'], ['x:TOI-1452 b', 'deep', 'El fondo del planeta de agua', 'Hielo caliente a presión'], ['titan', 'base', 'Playa de metano', 'Titán, luna de Saturno'], ['europa', 'deep', 'Mar bajo el hielo', 'Europa, luna de Júpiter'], ['europa', 'base', 'Hielo agrietado', 'Con Júpiter en el cielo'], ['enceladus', 'base', 'Géiseres de hielo', 'Encélado, luna de Saturno'], ['pluto', 'base', 'Glaciar de nitrógeno', 'Plutón'], ['triton', 'base', 'Géiseres oscuros', 'Tritón, luna de Neptuno'], ['venus', 'base', 'Suelo que derrite plomo', 'Venus'],
  ['x:55 Cnc e', 'base', 'Océano de magma', '55 Cancri e'], ['x:HD 189733 b', 'base', 'Lluvia de vidrio', 'HD 189733 b'], ['x:WASP-76 b', 'base', 'Lluvia de hierro', 'WASP-76 b'], ['mercury', 'base', 'Roca quemada', 'Mercurio'], ['moon', 'base', 'Mar de lava seca', 'La Luna'],
];
