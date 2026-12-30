// Monumentos: ubicación, ficha y ajustes del terreno. Plantas tomadas de OpenStreetMap; las coordenadas locales van en metros (x al este, z al sur).
// zone: los edificios genéricos cuyo centro cae dentro se reemplazan. spot: dónde aparece quien camina y hacia dónde mira.
const PM = [-12.0460, -77.0302];
export const PUC = [[-24, -120], [30, -108], [10, -34], [-10, 34], [-38, 106], [-74, 160], [-126, 204], [-160, 166], [-104, 92], [-62, -10]];
export const EST_OUT = '-16.6,123 -21.3,120.7 -75,81 -111.3,-23 -112.4,-34.1 -111.8,-46.9 -109.5,-61.5 -106,-71.4 -99,-84.9 -90.8,-97.1 -76.2,-111.1 -55.8,-122.2 -26.6,-131 -7.3,-130.4 12,-126.3 25.4,-119.9 39.4,-110.6 50.5,-98.3 59.3,-86 95.5,19.1 97.8,36.6 96.6,50.6 93.1,66.4 85.5,81.6 79.7,90.9 70.9,100.8 61.6,108.4 50.5,115.4 24.2,126.5 10.2,127.7'.split(' ').map(p => p.split(',').map(Number));
export const LMS = [
  { id: 'catedral', n: 'Catedral de Lima', lat: PM[0], lon: PM[1], at: [16, 56], far: 2600, zone: [[26.3, 40.8], [6.4, 70.6], [88, 128], [109, 95]], spot: [-22, 28], look: [22, 58], h: 12,
    txt: 'Mide unos 100 metros de largo por 36 de ancho y mira a la Plaza Mayor. Sus dos torres tienen chapitel de pizarra. Aquí está la tumba de Francisco Pizarro.' },
  { id: 'arzobispal', n: 'Palacio Arzobispal', lat: PM[0], lon: PM[1], at: [48, 6], far: 2200, zone: [[37.4, 22.7], [59, -10.6], [85.9, 5.7], [66.6, 39]], spot: [14, -14], look: [48, 6], h: 8,
    txt: 'Está al lado de la Catedral. Sus dos grandes balcones de madera cerrados son de los más conocidos del centro.' },
  { id: 'palacio', n: 'Palacio de Gobierno', lat: PM[0], lon: PM[1], at: [22, -95], far: 2600, zone: [[-42.6, -97.6], [-20.4, -112.8], [-14, -119.8], [56, -77], [40.3, -46.8], [51.4, -40.4], [126.8, -144.3], [103.4, -158.4], [66, -182.3], [29.8, -203.9], [-23.9, -125.1]], spot: [-18, -32], look: [18, -92], h: 10,
    txt: 'Casa de Pizarro. Ocupa todo el lado norte de la Plaza Mayor, con un patio de honor cerrado por rejas.' },
  { id: 'municipal', n: 'Palacio Municipal y portales', lat: PM[0], lon: PM[1], at: [-81, -66], far: 2200, zone: [[-65.4, -88.3], [-112.7, -119.8], [-141.3, -73.7], [-97.5, -44.5]], zones: [[[-108, -29.9], [-140.7, -51.5], [-163.5, -15.3], [-131.4, 6.3]], [[-80, 53.6], [-110.4, 98.6], [-61, 128], [-32.7, 85.8]], [[-18, 92], [-40, 121], [2, 148], [24, 121]]], spot: [-48, -28], look: [-86, -62], h: 9,
    txt: 'Fachadas amarillas con arcos en la planta baja y balcones de madera cerrados, el sello del centro de Lima.' },
  { id: 'pileta', n: 'Pileta de la Plaza Mayor', lat: PM[0], lon: PM[1], at: [-39.5, -4.7], far: 900, spot: [-26, 6], look: [-39.5, -4.7], h: 3, txt: 'Es de bronce y se inauguró el 8 de setiembre de 1651, por encargo del virrey conde de Salvatierra.' },
  { id: 'sanfrancisco', n: 'Basílica de San Francisco', lat: -12.04555, lon: -77.02725, at: [-26, -3], far: 2400, zone: [[-21.5, -10.2], [-30.9, 5], [27, 41], [40, 44], [48, 30], [36, 22], [44, 8]], spot: [-58, -22], look: [-22, 0], h: 9,
    txt: 'Fachada amarilla con portada de piedra tallada y dos torres. Debajo están las catacumbas, que se visitan desde el museo del convento.' },
  { id: 'pucllana', n: 'Huaca Pucllana', lat: -12.1110, lon: -77.0336, at: [-60, 40], far: 2600, zone: PUC, spot: [62, 84], look: [-46, 40], h: 8, mods: [{ flat: PUC, margin: 26 }],
    txt: 'Pirámide de adobe de la cultura Lima, de más de mil años. Tiene siete plataformas y entre 20 y 25 metros de alto. Los adobitos van parados, como libros en un estante.' },
  { id: 'huallamarca', n: 'Huaca Huallamarca', lat: -12.0973, lon: -77.0403, at: [-20, 11], far: 2200, zone: [[-52, 58], [8, 60], [18, -22], [8, -34], [4, -62], [-22, -62], [-46, -34]], spot: [22, -66], look: [-14, 4], h: 9, mods: [{ flat: [[-54, 58], [8, 62], [18, -24], [4, -60], [-22, -60], [-48, -36]], margin: 16 }],
    txt: 'Pirámide trunca de unos 19 metros en medio de San Isidro, empezada hacia el año 200 antes de Cristo. Se sube por una rampa.' },
  { id: 'faro', n: 'Faro de la Marina', lat: -12.123722, lon: -77.040097, at: [0, 0], far: 2600, spot: [20, 16], look: [0, 0], h: 10,
    txt: 'Torre de fierro de 22 metros. Se armó en 1900 en Punta Coles, cerca de Ilo, y en 1973 la desmontaron y la trajeron a Miraflores.' },
  { id: 'suspiros', n: 'Puente de los Suspiros', lat: -12.1494, lon: -77.0222, at: [-42.5, -25.2], far: 1500, spot: [-60, 4], look: [-42, -26], h: 7, mods: [{ line: [[-132, 67, 14], [-106, 54, 12], [-98, 47, 11], [-72, 15, 9.5], [-36, -40, 8.5], [2, -91, 4], [17, -116, 0]], w0: 4.5, w1: 13 }],
    txt: 'Puente de madera de 1876 sobre la Bajada de los Baños, en Barranco. La costumbre dice que si lo cruzas sin respirar se cumple tu deseo.' },
  { id: 'estadio', n: 'Estadio Nacional', lat: -12.0673, lon: -77.0337, at: [-7, 0], far: 3200, zone: EST_OUT, spot: [-3, 12], look: [-60, 40], h: 14, mods: [{ flat: EST_OUT, margin: 18 }],
    txt: 'El estadio principal del Perú, en Santa Beatriz. Aquí juega la selección.' },
  { id: 'machupicchu', n: 'Machu Picchu', lat: -13.1633, lon: -72.5453, at: [20, 60], far: 3600, inca: 1, spot: [60, 206], look: [-10, -60], h: 6,
    zone: [[90, 412], [48, 385], [-10, 385], [-60, 330], [-30, 262], [-62, 232], [-112, 215], [-118, 172], [-144, 77], [-121, 49], [-92, 29], [-77, 18], [-80, -27], [-94, -93], [-120, -147], [-118, -178], [-66, -205], [-28, -172], [10, -146], [66, -140], [101, -112], [128, -90], [146, -44], [140, -11], [120, 32], [146, 64], [196, 92], [212, 132], [206, 178], [172, 206], [132, 226], [96, 330]],
    txt: 'Ciudad inca del siglo XV. Las plantas de los recintos y los andenes salen de OpenStreetMap. Los techos de paja y los vanos son una recreación.' },
];
export const lmById = id => LMS.find(l => l.id === id);
// Coordenadas geográficas de un punto local
export const lmLL = (d, p) => { const k = 40075016.686 * Math.cos(d.lat * Math.PI / 180); return [d.lat - p[1] / 111195, d.lon + p[0] / k * 360]; };
