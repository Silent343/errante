import { handle, transfers } from './geowork.js';
onmessage = async e => { const { i, m } = e.data, t0 = performance.now(); try { const { r } = await handle(m); postMessage({ i, r, ms: performance.now() - t0 }, transfers(r)); } catch (x) { postMessage({ i, e: String(x?.message || x) }); } };
