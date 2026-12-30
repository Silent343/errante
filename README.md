# Errante

Explorador 3D de la Tierra y del universo, en el navegador. Busca un lugar, baja desde el espacio hasta la calle, camina, súbete a un águila y vuelve a salir hacia otro planeta.

| | |
|---|---|
| ![Catedral de Lima](docs/catedral.jpg) | ![Machu Picchu](docs/machu-picchu.jpg) |
| ![Jet sobre la costa](docs/jet.jpg) | ![Júpiter](docs/jupiter.jpg) |
| ![Marte](docs/marte.jpg) | ![Saturno](docs/saturno.jpg) |

Las capturas de la Tierra se tomaron con mapas, relieve y clima de prueba. Con internet, la app usa los datos reales de cada lugar.

## Qué se puede hacer

**En la Tierra**
- Buscar un país, una ciudad o una calle y bajar hasta ahí, cruzando las nubes.
- Caminar en primera o tercera persona, o ver todo desde el aire, entre edificios, calles, árboles, autos y gente.
- Seguir tu GPS para recorrer tu propia zona.
- Ver el clima y la hora del lugar, o cambiar a día, atardecer o noche.
- Visitar 12 monumentos modelados: el centro de Lima, Huaca Pucllana, Huaca Huallamarca, el Faro de la Marina, el Puente de los Suspiros, el Estadio Nacional y Machu Picchu, entre otros.
- Ver desde el espacio imágenes satelitales, satélites en órbita, auroras, sismos y desastres naturales.

**En el espacio**
- Viajar a los planetas, sus lunas, estrellas, nebulosas, galaxias y agujeros negros.
- Visitar los exoplanetas del archivo de la NASA.
- Aterrizar en otros mundos o hundirse en los gaseosos capa por capa. Cada ficha dice qué está confirmado y qué es una hipótesis o una recreación.
- Ver estrellas fugaces y ovnis (los ovnis son un juego, no datos).

**Monturas**
- A pie, bici, caballo, carro, águila gigante y jet. En planetas gaseosos y mundos de agua solo sirven las que vuelan.

## Usar
- Compila con `npm install` y `npm run build`. Todo queda en un solo archivo, `dist/index.html`, que se abre en Chrome o Edge con internet.
- Para tener enlace propio y ubicación en el celular, sube la carpeta a Vercel (`vercel.json` ya está listo). La ubicación del navegador necesita HTTPS.

## Controles a nivel del suelo
- WASD o flechas para moverse, Mayús para ir más rápido, Espacio para saltar o frenar.
- M abre las monturas; las teclas 1 a 6 las eligen directo.
- Águila y jet: van hacia donde miras, Espacio sube y C baja. Con el jet, pasar de unos 17 km de altura te saca al espacio.

## Compilar
```
npm install
npm run build
```

## Código
| Archivo | Qué hace |
|---|---|
| `src/universe.js` | Cuerpos, efemérides, rotaciones y sistemas de exoplanetas |
| `src/space.js` | Cielo, planetas, atmósferas, teselas del globo, satélites, ovnis |
| `src/surface.js` | Caminar: terreno, cámara, clima, cielo local, otros mundos |
| `src/worlds.js` | De qué está hecho cada mundo, lugares, capas y nivel de certeza |
| `src/worldscape.js` | Relieve de otros mundos, mares con olas, lluvias, géiseres, rayos e inmersiones |
| `src/geo.worker.js`, `src/geowork.js`, `src/geoclient.js` | Cálculo en segundo plano: relieve, teselas, edificios y monumentos. Si no hay workers, corre en el hilo principal |
| `src/citydata.js`, `src/buildgeo.js` | Datos y geometría de la ciudad, sin materiales |
| `src/lmdata.js`, `src/landmarks.js` | Monumentos de Lima y Machu Picchu: fichas, ubicación y modelos |
| `src/ground.js` | Altura del suelo, con ajustes para huacas, estadio y la Bajada de los Baños |
| `src/city.js` | Calles, árboles, autos y gente desde OpenStreetMap |
| `src/buildings.js` | Edificios: fachadas con ventanas hundidas, interiores, balcones, tiendas y azoteas |
| `src/dem.js` | Relieve de la Tierra sin escalones entre teselas |
| `src/mounts.js` | Bici, caballo, carro, águila y jet: modelos, animación y manejo |
| `src/clouds.js` | Nubes con volumen que se cruzan al subir y bajar |
| `src/live.js` | Fuentes en vivo |
| `src/main.js` | Cámara, viajes y bucle principal |
| `src/ui.js`, `src/index.html` | Interfaz |
| `src/gen/` | Datos y texturas incluidos |

## Agregar un monumento
1. Súmalo a `LMS` en `src/lmdata.js` con su ubicación, la zona que reemplaza, el punto de llegada y su ficha.
2. Escribe su modelo en `src/landmarks.js` y regístralo en `BUILD`.

Las plantas salen de OpenStreetMap (licencia ODbL: si publicas la app, mantén el crédito a sus colaboradores).

## Qué es real y qué no
- Las calles y las plantas y alturas de los edificios vienen de OpenStreetMap. Las fachadas son inventadas.
- Los monumentos parten de plantas reales, pero varias alturas y detalles son recreación.
- El suelo de los exoplanetas es una interpretación a partir de los pocos datos que hay.

## Fuentes, todas sin clave
Esri World Imagery, NASA GIBS, EUMETSAT, NOAA, NASA EONET, USGS, CelesTrak, Open-Meteo, OpenStreetMap (OpenFreeMap, Nominatim, Photon), Terrain Tiles, NASA Trek, Launch Library 2, NASA Exoplanet Archive (copia semanal de `datasets/exoplanets`), catálogo HYG, texturas de three.js y Planet Pixel Emporium.

Nominatim, Photon y Esri piden uso moderado y tienen condiciones propias. Antes de un uso comercial o con mucho tráfico, revísalas o cambia a un proveedor con contrato en `src/live.js`, `src/space.js` y `src/surface.js`.
