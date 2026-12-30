// Escena espacial: cielo profundo, cuerpos, globo con teselas, atmósferas, nubes y fenómenos.
import * as THREE from 'three';
import TEX from './gen/textures.js';
import { starB64, starNames } from './gen/stars.js';
import { twoline2satrec, propagate } from 'satellite.js';
import { AU, PC, LY, R_E, R_SUN, D2R, V, clamp, lerp, smooth, hash, rng, kelvin, ciToK, LOGV, LOGF, NOISE, Quad, b64f32, llToVec, raDec, tween } from './core.js';
import { bodies, sol, exo, rel, orbitPoints, gBasis, issState } from './universe.js';

const C = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
const tl = new THREE.TextureLoader();
const texC = {};
export function tex(k) { if (texC[k]) return texC[k]; const t = tl.load(TEX[k]); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return texC[k] = t; }
const sm = (o) => new THREE.ShaderMaterial(o);

export const env = { layer: 'sat', clouds: true, orbits: true, labels: true, hosts: true, aurora: 1, offline: false, preview: !!window.claude || /claude/.test(location.hostname), liveTime: null, cloudsLive: false };

// ---------- Cielo profundo (unidades: pársecs) ----------
export class DeepSky {
  constructor(renderer) {
    this.scene = new THREE.Scene();
    const cube = new THREE.WebGLCubeRenderTarget(1024, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const bake = new THREE.Scene(), gi = gBasis.clone().transpose();
    bake.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), sm({ side: THREE.BackSide, uniforms: { g: { value: new THREE.Matrix3().setFromMatrix4(gi) } }, vertexShader: `varying vec3 d; void main(){d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d; uniform mat3 g; ${NOISE} void main(){ vec3 p=g*normalize(d); float b=p.y, c=p.x; float bulge=exp(-((1.-c)*3.2+b*b*26.)); float w=.075+.1*exp(-(1.-c)*2.2);
        float n=fbm(p*3.1+4.,6), n2=fbm(p*8.+vec3(n)*1.3,6); float band=exp(-pow(abs(b+.012*n)/w,1.35)); float cl=band*(.42+.75*n+.4*n2);
        float dust=smoothstep(.02,.5,fbm(p*vec3(5.,13.,5.)+9.,6)+.34-abs(b)*5.2)*exp(-abs(b)*9.); float I=max(0.,cl)*(1.-.86*dust)+bulge*(.75-.6*dust);
        vec3 col=mix(vec3(.42,.52,.78),vec3(1.,.8,.58),clamp(bulge*1.5+.32+.4*c,0.,1.))*I*.36; col+=vec3(.85,.25,.35)*pow(max(0.,n2*n*band),1.6)*.55;
        vec3 q=floor(normalize(d)*420.); float s=h31(q); float st=step(.9972-.004*band,s)*fract(s*7919.); col+=vec3(.8,.87,1.)*st*(.1+.38*band); gl_FragColor=vec4(pow(col,vec3(.88))+vec3(.006,.007,.012),1.); }` })));
    const cc = new THREE.CubeCamera(.1, 100, cube); cc.update(renderer, bake); this.cube = cube.texture;
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), sm({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: cube.texture }, a: { value: 1 } }, vertexShader: `varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 d; uniform samplerCube t; uniform float a; void main(){ gl_FragColor=vec4(textureCube(t,vec3(-d.x,d.y,d.z)).rgb*a,1.);}` }));
    this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
    this.buildStars(); this.galaxies = ['galaxy', 'm31'].map(id => this.makeGalaxy(bodies.get(id))); this.nebs = [...bodies.values()].filter(b => b.kind === 'nebula').map(b => this.makeNebula(b));
    this.nova = this.glow(new THREE.Color(.8, .9, 1)); this.nova.visible = false; this.scene.add(this.nova);
  }
  glow(col) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, blending: THREE.AdditiveBlending, depthTest: false, transparent: true })); return m; }
  buildStars() {
    const f = b64f32(starB64), n0 = f.length / 5; this.n0 = n0; this.f = f;
    this.names = starNames.map(([i, n, sp, d, m, con]) => ({ i, name: n, sp, d, m, pos: V(f[i * 5], f[i * 5 + 2], -f[i * 5 + 1]), abs: f[i * 5 + 3], ci: f[i * 5 + 4] }));
    this.rebuild();
  }
  rebuild() {
    const f = this.f, n0 = this.n0, H = exo.hosts, n = n0 + H.length + 1, P = new Float32Array(n * 3), M = new Float32Array(n), K = new Float32Array(n * 3), F = new Float32Array(n);
    for (let i = 0; i < n0; i++) { P[i * 3] = f[i * 5]; P[i * 3 + 1] = f[i * 5 + 2]; P[i * 3 + 2] = -f[i * 5 + 1]; M[i] = f[i * 5 + 3]; const c = kelvin(ciToK(f[i * 5 + 4])); K[i * 3] = c.r; K[i * 3 + 1] = c.g; K[i * 3 + 2] = c.b; }
    H.forEach((h, j) => { const i = n0 + j; P[i * 3] = h.pos.x; P[i * 3 + 1] = h.pos.y; P[i * 3 + 2] = h.pos.z; M[i] = Math.min(h.abs, 14); const c = kelvin(h.teff); K[i * 3] = c.r; K[i * 3 + 1] = c.g; K[i * 3 + 2] = c.b; F[i] = h.pl.some(p => p.temp) ? 2 : 1; });
    const s = n - 1; M[s] = 4.83; K[s * 3] = 1; K[s * 3 + 1] = .96; K[s * 3 + 2] = .9;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('m', new THREE.BufferAttribute(M, 1)); g.setAttribute('k', new THREE.BufferAttribute(K, 3)); g.setAttribute('f', new THREE.BufferAttribute(F, 1));
    if (this.stars) { this.stars.geometry.dispose(); this.stars.geometry = g; return; }
    this.su = { cam: { value: V() }, show: { value: 1 }, px: { value: 1 }, hide: { value: 1e-5 }, dim: { value: 1 } };
    this.stars = new THREE.Points(g, sm({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.su, vertexShader: `attribute float m,f; attribute vec3 k; uniform vec3 cam; uniform float show,px,hide,dim; varying vec4 c; varying float r;
      void main(){ vec3 d=position-cam; float L=length(d); float mag=m+5.*log(max(L,1e-6))/2.302585-5.; float I=pow(2.512,6.4-mag); float s=1.25+min(5.5,.85*log2(1.+I)*.62); float a=clamp(.16+I*.3,0.,1.)*dim*smoothstep(8.5,6.2,mag); vec3 q=k;
        r=0.; if(f>.5&&show>0.){ vec3 hc=f>1.5?vec3(.45,1.,.72):vec3(.55,.8,1.); float w=show*clamp(1.-I*.02,.0,1.); q=mix(k,hc,w*.85); a=max(a,.62*show); s=max(s,f>1.5?4.2:3.); }
        if(L<hide) a=0.; c=vec4(q,a); gl_PointSize=s*px; gl_Position=projectionMatrix*viewMatrix*vec4(d/max(L,1e-9)*100.,1.); }`,
      fragmentShader: `varying vec4 c; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.1,d); if(c.a*a<.004)discard; gl_FragColor=vec4(mix(c.rgb,vec3(1.),smoothstep(.5,0.,d)*.6)*c.a*a,1.); }` }));
    this.stars.frustumCulled = false; this.scene.add(this.stars);
  }
  makeGalaxy(b) {
    if (!this.gg) {
      const N = 90000, P = new Float32Array(N * 3), K = new Float32Array(N * 4), r = rng(.37), g = () => (r() + r() + r() + r() - 2) * .9;
      for (let i = 0; i < N; i++) {
        let x, y, z, c, s, R; const t = r();
        if (t < .2) { R = Math.abs(g()) * 2600; const a = r() * 6.283; const e = (r() < .6); x = R * Math.cos(a) * (e ? 1.5 : 1); z = R * Math.sin(a) * (e ? .5 : 1); y = g() * 900 * Math.exp(-R / 3000); c = [1, .8, .55]; s = 1.4; const q = .5; [x, z] = [x * Math.cos(q) - z * Math.sin(q), x * Math.sin(q) + z * Math.cos(q)]; }
        else { R = 2400 + Math.pow(r(), .75) * 13500; const arm = Math.floor(r() * 4), th = arm * 1.5708 + Math.log(R / 2400) / Math.tan(13 * D2R) + g() * (.36 + 900 / R) * (t > .72 ? 2.4 : 1); x = R * Math.cos(th); z = -R * Math.sin(th); y = g() * 170; const u = r(); c = t > .75 ? [.85, .8, .8] : u < .07 ? [1, .35, .45] : u < .55 ? [.55, .7, 1] : [.85, .88, 1]; s = t > .97 ? .6 : 1; }
        P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; const l = (.35 + r() * .65) * Math.exp(-R / 11000) * (t < .2 ? .42 : 1); K[i * 4] = c[0] * l; K[i * 4 + 1] = c[1] * l; K[i * 4 + 2] = c[2] * l; K[i * 4 + 3] = s * (190 + r() * r() * 900);
      }
      this.gg = new THREE.BufferGeometry(); this.gg.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.gg.setAttribute('k', new THREE.BufferAttribute(K, 4));
    }
    const m = new THREE.Points(this.gg, sm({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: 1 }, h: { value: 800 } }, vertexShader: `attribute vec4 k; uniform float h,a; varying vec3 c; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); float d=length(p.xyz); float s=k.w*h/d; float q=min(s,46.); c=k.rgb*a*clamp(s/1.6,.12,1.)*(s>46.?46./s:1.); gl_PointSize=max(1.6,q); p.xyz=p.xyz/d*100.; gl_Position=projectionMatrix*p; }`, fragmentShader: `varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c*exp(-d*d*3.2)*.17*(1.-smoothstep(.8,1.,d)),1.); }` }));
    m.frustumCulled = false; m.userData.b = b; const s = b.R / PC / 15000; m.matrixAutoUpdate = false; m.userData.rot = (b.id === 'm31' ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(1.1, .4, .9)) : gBasis.clone()).scale(V(s, s, s));
    if (b.id === 'm31') { b.N.set(0, 1, 0); } else { b.M.copy(gBasis); b.N.setFromMatrixColumn(gBasis, 1); }
    this.scene.add(m); return m;
  }
  makeNebula(b) {
    const g = new THREE.Group(), r = rng(hash(b.id)), R = b.R / PC, n = 90; g.userData.b = b;
    const cols = b.cols.map(C);
    for (let i = 0; i < n; i++) { const u = r() * 6.283, v = Math.acos(2 * r() - 1), rr = R * (b.id === 'helix' || b.id === 'crab' ? .5 + .5 * r() : Math.pow(r(), .42)), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(i % 4), color: cols[Math.floor(clamp(rr / R + (r() - .5) * .5) * 2.99)].clone().multiplyScalar(.014 + r() * .024), blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, rotation: r() * 6.28 })); s.position.set(Math.sin(v) * Math.cos(u) * rr, Math.cos(v) * rr * .75, Math.sin(v) * Math.sin(u) * rr); s.scale.setScalar(R * (.5 + r() * .9)); g.add(s); }
    for (let i = 0; i < 26; i++) { const s = this.glow(new THREE.Color(.8, .88, 1)); s.position.set((r() - .5) * R, (r() - .5) * R, (r() - .5) * R); s.scale.setScalar(R * (.02 + r() * .05)); g.add(s); }
    this.scene.add(g); return g;
  }
  update(cam, camPc, ctx) {
    const dSun = camPc.length(), s = this.su; s.cam.value.copy(camPc); s.show.value = lerp(s.show.value, ctx.showHosts ? 1 : 0, .06); s.px.value = ctx.px; s.hide.value = ctx.hideStar; s.dim.value = lerp(1, .85, ctx.day);
    const zg = Math.abs(camPc.dot(this.zg ||= V().setFromMatrixColumn(gBasis, 1))), dg = camPc.distanceTo(bodies.get('sgra').sys.pos), k = smooth(zg, 500, 4500) + smooth(dg, 16000, 26000); this.sky.material.uniforms.a.value = clamp(1 - k) * (1 - .55 * ctx.day); this.sky.visible = k < 1;
    for (const m of this.galaxies) { const p = m.userData.b.sys.pos; m.matrix.copy(m.userData.rot).setPosition(p.x - camPc.x, p.y - camPc.y, p.z - camPc.z); m.matrixWorldNeedsUpdate = true; m.material.uniforms.h.value = ctx.h / 2 / Math.tan(cam.fov * D2R / 2) * ctx.px; m.material.uniforms.a.value = m.userData.b.id === 'galaxy' ? clamp(k) : 1; m.visible = m.material.uniforms.a.value > .01; }
    for (const g of this.nebs) { const b = g.userData.b; g.position.copy(b.sys.pos).sub(camPc); const d = g.position.length(), q = b.R / PC / d; g.visible = q > .002; const f = (1 - smooth(q, .9, 4) * .7) * (.12 + .88 * smooth(q, .01, .16)); if (g.visible) g.children.forEach(s => { s.material.opacity = f; }); }
    if (this.novaT > 0) { this.novaT -= ctx.dt; const t = 1 - this.novaT / 14; this.nova.visible = true; this.nova.position.copy(this.novaDir).multiplyScalar(90); this.nova.scale.setScalar(lerp(.5, 22, Math.exp(-t * 4) * smooth(t, 0, .04)) + 1.5); this.nova.material.opacity = 1 - smooth(t, .6, 1); if (this.novaT <= 0) this.nova.visible = false; }
  }
}

let _g, _p = [];
export function glowTex() { if (_g) return _g; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.08, 'rgba(255,255,255,.85)'); g.addColorStop(.2, 'rgba(255,255,255,.28)'); g.addColorStop(.5, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return _g = new THREE.CanvasTexture(c); }
export function puffTex(i) {
  if (_p[i]) return _p[i]; const c = document.createElement('canvas'), S = 256; c.width = c.height = S; const x = c.getContext('2d'), r = rng(.1 + i * .21);
  for (let k = 0; k < 120; k++) { const a = r() * 6.283, d = Math.pow(r(), .7) * 78, px = 128 + Math.cos(a) * d * 1.1, py = 134 + Math.sin(a) * d * .75, q = 14 + r() * 40 * (1 - d / 110), g = x.createRadialGradient(px, py, 0, px, py, q); g.addColorStop(0, `rgba(255,255,255,${.1 + r() * .12})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
  const t = new THREE.CanvasTexture(c); return _p[i] = t;
}

// ---------- Materiales de cuerpos ----------
const VS = `varying vec3 vN,vO,vW; varying vec2 vU; uniform mat3 rot; ${LOGV} void main(){ vO=position; vU=uv; vN=normalize(rot*normal); vec4 p=modelViewMatrix*vec4(position,1.); vW=p.xyz; gl_Position=projectionMatrix*p; logz(); }`;
const HEAD = `varying vec3 vN,vO,vW; varying vec2 vU; uniform vec3 sun,sunC; uniform float t; ${LOGF}`;
// Detalle fino que aparece solo al acercarse, para que el globo no se vea borroso a baja altura
const DET = `float det(vec3 p,float gas){ vec3 w=fwidth(p); float e=max(w.x,max(w.y,w.z)); if(e>.0035) return 1.; vec3 q=p*vec3(1.,1.+1.8*gas,1.); float n=0.,f=46.,a=.34; for(int i=0;i<7;i++){ n+=a*snoise(q*f+float(i)*7.)*smoothstep(.55/f,.14/f,e); f*=2.7; a*=.82; } return 1.+n*.34*smoothstep(.0035,.0008,e); }`;
const sphere = new THREE.SphereGeometry(1, 128, 72);
const COMMON = () => ({ rot: { value: new THREE.Matrix3() }, sun: { value: V(1, 0, 0) }, sunC: { value: new THREE.Color(1, 1, 1) }, t: { value: 0 } });
const FEAT = { moon: 0, mars: 1, ice: 2, ocean: 3, sea: 3, lava: 4, io: 5, venus: 6, titan: 6, gas: 7, haze: 8, scorch: 0, desert: 1 };

function bodyMat(b) {
  const u = COMMON();
  if (b.kind === 'star') { Object.assign(u, { c: { value: kelvin(b.teff) }, sc: { value: b.R / R_SUN } }); return sm({ uniforms: u, vertexShader: VS, fragmentShader: `${HEAD} ${NOISE} uniform vec3 c; varying float dummy; void main(){ vec3 p=vO*7.; float g=fbm(p*1.6+vec3(0.,t*.02,0.),5); float cell=snoise(p*5.+t*.05)*.5+snoise(p*11.-t*.08)*.3; float sp=smoothstep(.36,.62,snoise(vO*2.4+3.)*.7+g*.4)*step(abs(vO.y),.6); vec3 vd=normalize(vW); float mu=abs(dot(normalize(vN),vd)); vec3 w=pow(c,vec3(1.6)); w/=max(w.r,max(w.g,w.b)); vec3 edge=w*vec3(1.,.62,.34), core=mix(w,vec3(1.),.22); if(c.b>.96) edge=w*vec3(.55,.75,1.); vec3 k=mix(edge,core,pow(mu,.55)); k*=.92+.34*g+.1*cell; k-=.42*sp*k; gl_FragColor=vec4(k,1.); logz(); }`.replace('varying float dummy;', '') }); }
  if (b.tex) { u.map = { value: tex(b.tex) }; u.lam = { value: b.kind === 'planet' && b.surf === 'gas' ? .3 : .06 }; return sm({ uniforms: u, vertexShader: VS, fragmentShader: `${HEAD} ${NOISE} ${DET} uniform sampler2D map; uniform float lam; void main(){ float nd=dot(normalize(vN),sun); float l=smoothstep(-lam,1.,nd)*1.15; vec3 k=texture2D(map,vU).rgb*(l*sunC+.012)*det(vO,step(.2,lam)); gl_FragColor=vec4(k,1.); logz(); }` }); }
  const pal = (b.pal || ['#555', '#888', '#bbb']).map(C), k = b.look ? b.look.k : b.surf;
  Object.assign(u, { c1: { value: pal[0] }, c2: { value: pal[1] }, c3: { value: pal[2] }, em: { value: b.look?.emis ? C(b.look.emis) : new THREE.Color(0, 0, 0) }, seed: { value: hash(b.name) * 90 }, eye: { value: b.lock ? 1 : 0 } });
  return sm({ uniforms: u, defines: { K: FEAT[k] ?? 0, WET: k === 'sea' ? 1 : 0 }, vertexShader: VS, fragmentShader: `${HEAD} ${NOISE} ${DET} uniform vec3 c1,c2,c3,em; uniform float seed,eye; uniform mat3 rot;
    float crater(vec3 p,float s){ p*=s; vec3 i=floor(p),f=fract(p); float o=0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); vec3 q=i+g; float h=h31(q+seed); if(h<.55)continue; vec3 c=g+vec3(h31(q+1.7),h31(q+5.1),h31(q+9.3))*.8+.1-f; float r=.16+.32*fract(h*13.); float d=length(c)/r; if(d<1.35) o+=(d<1.? -1.+1.7*d*d*d : .7*(1.35-d)/.35)*r; } return o; }
    float H(vec3 p){
    #if K==0
      return fbm(p*2.2+seed,6)*.5+crater(p,3.)*.7+crater(p,8.)*.4+crater(p,19.)*.22;
    #elif K==1
      return fbm(p*1.7+seed,7)*.8+.18*(1.-abs(snoise(p*3.+seed)))+crater(p,5.)*.22;
    #elif K==2
      return fbm(p*2.+seed,6)*.4-.35*pow(1.-abs(snoise(p*2.6+fbm(p*2.+seed,3)+seed)),9.)-.2*pow(1.-abs(snoise(p*6.+seed)),10.);
    #elif K==3
      return fbm(p*1.45+seed,8);
    #elif K==4
      return fbm(p*2.4+seed,7)-.4*pow(1.-abs(snoise(p*3.4+.6*fbm(p*4.+seed,3)+seed)),7.);
    #elif K==5
      return fbm(p*2.6+seed,6)+.4*crater(p,6.);
    #else
      return 0.;
    #endif
    }
    void main(){ vec3 p=normalize(vO),N=normalize(vN); vec3 k; vec3 gl=vec3(0.); float day=dot(N,sun);
    #if K<=5
      float e=max(.0012,fwidth(vO.x)+fwidth(vO.y)+fwidth(vO.z)); e=min(e,.02); float h=H(p); vec3 tx=normalize(cross(p,vec3(.13,1.,.07))),ty=cross(p,tx); float hx=H(normalize(p+tx*e))-h,hy=H(normalize(p+ty*e))-h; float bs=.05;
      vec3 sO=transpose(rot)*sun; 
      #if K==3
        float sea=WET==1?9.:.04; float ice=smoothstep(.62,.8,abs(p.y)+.25*h)*(1.-eye)+eye*smoothstep(.1,-.35,dot(p,sO)+.4*h); float land=smoothstep(sea,sea+.012,h); if(land<.5) bs=0.;
        k=mix(mix(c1*.55,c1*1.25,smoothstep(-.5,.1,h)),mix(c2,c3,smoothstep(sea,sea+.42,h+.12*snoise(p*9.))),land); k=mix(k,vec3(.93,.96,1.),ice*.92); float cl=smoothstep(.08,.62,fbm(p*2.6+vec3(fbm(p*3.+seed*2.,4))*1.1+vec3(t*.004,0.,seed),6)+.2);
      #else
        k=mix(c1,c2,smoothstep(-.55,.1,h)); k=mix(k,c3,smoothstep(.05,.6,h+.14*snoise(p*14.+seed)));
      #endif
      #if K==1
        k=mix(k,vec3(.94,.95,.97),smoothstep(.86,.93,abs(p.y)+.06*h)*.85);
      #endif
      #if K==5
        float sp=smoothstep(.62,.72,snoise(p*4.5+seed)); k=mix(k,vec3(.95,.93,.8),smoothstep(.2,.5,snoise(p*2.+40.))*.5); k=mix(k,vec3(.2,.12,.07),sp); gl+=vec3(1.,.4,.08)*smoothstep(.86,.95,snoise(p*4.5+seed))*1.2;
      #endif
      vec3 bn=normalize(p-(tx*hx+ty*hy)*bs/e); float l=max(0.,dot(bn,sO))*smoothstep(-.06,.12,day); k*=l*1.2*sunC+.012;
      #if K==3
        vec3 vd=normalize(vW); float sp=pow(max(0.,dot(reflect(vd,N),sun)),60.)*(1.-land)*(1.-ice); k+=sp*sunC*.7; k=mix(k,vec3(1.)*(smoothstep(-.1,.9,day)*1.1*(WET==1?mix(sunC,vec3(1.),.7):sunC)+.012),cl*(WET==1?.6:.9));
      #endif
      #if K==4
        float cr=pow(1.-abs(snoise(p*3.4+.6*fbm(p*4.+seed,3)+seed)),7.); gl+=em*(cr*1.5+.9*smoothstep(-.15,-.5,h))*(.8+.2*snoise(p*20.+t*.2)); gl+=em*.25*smoothstep(.4,1.,day);
      #endif
    #elif K==6
      float f=fbm(p*vec3(1.4,3.4,1.4)+seed+vec3(t*.003,0.,0.),6); k=mix(c2,c3,.5+f)*(smoothstep(-.25,1.,day)*1.2*sunC+.012);
    #else
      float w=fbm(p*vec3(2.2,1.2,2.2)+vec3(t*.004,0.,seed),5); float y=p.y*(5.+mod(seed,6.))+w*(.55); float bnd=snoise(vec3(0.,y,seed))*.5+.5; float fine=fbm(vec3(p.x*3.,p.y*22.,p.z*3.)+w*1.6+seed,5);
      #if K==8
        bnd=mix(.5,bnd,.35); fine*=.35;
      #endif
      k=mix(c1,c2,smoothstep(.1,.55,bnd+fine*.28)); k=mix(k,c3,smoothstep(.5,.95,bnd+fine*.35)); vec3 sc=normalize(vec3(sin(seed),-.32,cos(seed))); vec3 q=p-sc; q.y*=2.; float sd=length(q)/.2; if(sd<1.&&mod(seed,2.)>.8){ float sw=snoise(vec3(q*14.)+atan(q.x,q.y)*1.5+sd*6.); k=mix(k,mix(c1,c3,.5+.5*sw),smoothstep(1.,.6,sd)*.75);} 
      gl=em*(.35+.65*smoothstep(.55,.15,bnd+fine*.3))*(.55+.6*smoothstep(-.2,1.,day)); k*=smoothstep(-.28,1.,day)*1.2*sunC+.01;
    #endif
      gl_FragColor=vec4(k*det(p,K>5?1.:0.)+gl,1.); logz(); }` });
}

// Tierra: día, noche, reflejo del mar y capa en vivo
export const earthU = { near: { value: 0 }, live: { value: 0 } };
const EARTHF = `${HEAD} varying vec2 vG; uniform sampler2D map,night; uniform float near,live,base; void main(){ vec4 tx=texture2D(map,vU); if(tx.a<.35)discard; vec3 d=tx.rgb; vec3 N=normalize(vN); float nd=dot(N,sun); float day=smoothstep(-.14,.22,nd);
  float amb=mix(.018,.62,near); vec3 k=d*mix(amb,1.16,day*(.35+.65*smoothstep(-.05,.75,nd))); vec3 nt=texture2D(night,vG).rgb; k+=pow(max(nt-.03,0.),vec3(.9))*2.1*(1.-day)*(1.-near*.9)*vec3(1.,.82,.58);
  float sea=smoothstep(.02,.12,d.b-d.r)*(1.-near); vec3 vd=normalize(vW); k+=vec3(1.,.93,.8)*pow(max(0.,dot(reflect(vd,N),sun)),42.)*sea*.42*day;
  if(live>.5&&base<.5){ if(max(d.r,max(d.g,d.b))<.012)discard; k=d; } gl_FragColor=vec4(k,1.); logz(); }`;
const EARTHV = VS.replace('void main(){', 'varying vec2 vG; attribute vec2 g; void main(){ vG=G;');
function earthMat(map, u, base) { return sm({ uniforms: { ...u, map: { value: map }, night: { value: tex('earthNight') }, near: earthU.near, live: earthU.live, base: { value: base ? 1 : 0 } }, vertexShader: base ? EARTHV.replace('attribute vec2 g;', '').replace('vG=G', 'vG=uv') : EARTHV.replace('vG=G', 'vG=g'), fragmentShader: EARTHF }); }
const PLAINF = `${HEAD} uniform sampler2D map; uniform vec3 tint; void main(){ float nd=dot(normalize(vN),sun); vec3 k=texture2D(map,vU).rgb*tint*(smoothstep(-.03,.95,nd)*1.25+.015); gl_FragColor=vec4(k,1.); logz(); }`;

function atmoMat(b) {
  const a = b.atm; return sm({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.FrontSide, uniforms: { cam: { value: V() }, sun: { value: V(1, 0, 0) }, sunC: { value: new THREE.Color(1, 1, 1) }, col: { value: new THREE.Color(...a.c) }, D: { value: a.d }, Hs: { value: a.h }, Ra: { value: 1 + a.h * 6 }, lim: { value: 1 } },
    vertexShader: `varying vec3 vP; ${LOGV} void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); logz(); }`,
    fragmentShader: `varying vec3 vP; uniform vec3 cam,sun,sunC,col; uniform float D,Hs,Ra; ${LOGF} void main(){ vec3 d=normalize(vP*Ra-cam); float b=dot(cam,d),c=dot(cam,cam); float q=b*b-c+Ra*Ra; if(q<0.)discard; q=sqrt(q); float t0=max(0.,-b-q),t1=-b+q; float g=b*b-c+.9990; if(g>0.){ float tg=-b-sqrt(g); if(tg>0.) t1=min(t1,tg); }
      float dt=(t1-t0)/16.; if(dt<=0.)discard; float tau=0.; vec3 L=vec3(0.); float mu=dot(d,sun); for(int i=0;i<16;i++){ vec3 p=cam+d*(t0+dt*(float(i)+.5)); float r=length(p); float dn=exp(-max(0.,r-1.)/Hs)*D*dt; float s=dot(p/r,sun); float dl=smoothstep(-.16,.22,s); vec3 k=mix(vec3(1.05,.42,.16)*mix(.6,1.,col.b),col,smoothstep(-.06,.34,s)); L+=k*dn*dl*exp(-tau); tau+=dn; }
      float ph=.72+.28*mu*mu+.55*pow(max(mu,0.),24.); vec3 o=L*ph*sunC*1.05; o=1.-exp(-o*1.15); float al=clamp((1.-exp(-tau*.85))*clamp(max(o.r,max(o.g,o.b))*1.3,0.,1.),0.,.97); gl_FragColor=vec4(o,al); logz(); }` });
}

export class BodyView {
  constructor(b, scene) {
    this.b = b; this.g = new THREE.Group(); scene.add(this.g); this.rotG = new THREE.Group(); this.rotG.matrixAutoUpdate = false; this.g.add(this.rotG); this.um = [];
    if (b.kind === 'craft') { this.model = craft(b.model); this.rotG.add(this.model); this.um.push(...this.model.userData.mats); return; }
    if (b.kind === 'bh') { this.buildBH(); return; }
    const mat = b.id === 'earth' ? earthMat(tex('earthDay'), COMMON(), true) : bodyMat(b); this.um.push(mat);
    this.mesh = new THREE.Mesh(sphere, mat); const s = b.R * (b.tiles || b.id === 'earth' || b.id === 'moon' || b.id === 'mars' ? .9985 : 1); this.mesh.scale.set(s, s, s); if (b.id === 'haumea') this.mesh.scale.set(s * 1.4, s * .7, s); if (b.id === 'phobos' || b.id === 'halley') this.mesh.scale.set(s * 1.2, s * .85, s * .9); this.rotG.add(this.mesh);
    if (b.atm) { this.atm = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), atmoMat(b)); const r = b.R * (1 + b.atm.h * 6); this.atm.scale.set(r, r, r); this.atm.renderOrder = 5; this.g.add(this.atm); }
    if (b.kind === 'star') { const c = kelvin(b.teff); this.halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sm({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: c.clone().multiply(b.teff > 7500 ? new THREE.Color(.8, .9, 1) : new THREE.Color(1, .82, .56)) }, k: { value: .2 }, t: { value: 0 }, fl: { value: 0 } }, vertexShader: `varying vec2 u; ${LOGV} void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); logz(); }`, fragmentShader: `varying vec2 u; uniform vec3 c; uniform float k,t,fl; ${LOGF} ${NOISE} void main(){ float r=length(u); if(r>1.)discard; float e=max(0.,(r-k)/(1.-k)); float a=atan(u.y,u.x); float ray=.5+.5*snoise(vec3(cos(a)*2.4,sin(a)*2.4,t*.03)); float g=exp(-e*9.)*.62+exp(-e*3.2)*.22*(.6+.8*ray); g*=smoothstep(1.,.55,r); g+=(1.-smoothstep(0.,.05,r))*fl; vec3 q=mix(c,vec3(1.),exp(-e*14.)*.7); gl_FragColor=vec4(q*g,1.); logz(); }` })); this.halo.renderOrder = 6; this.g.add(this.halo); }
    if (b.ring || b.id === 'uranus') { const [a, z] = b.ring || [1.64, 2.0], geo = new THREE.RingGeometry(a, z, 160, 1), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (r - a) / (z - a), .5); } geo.rotateX(-Math.PI / 2);
      const u = COMMON(); u.map = { value: tex('satring') }; u.thin = { value: b.ring ? 0 : 1 }; const m = sm({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: u, vertexShader: VS, fragmentShader: `${HEAD} uniform sampler2D map; uniform float thin; void main(){ vec4 k=texture2D(map,vec2(vU.x,.5)); if(thin>.5) k=vec4(vec3(.55),smoothstep(.93,.955,vU.x)*smoothstep(1.,.97,vU.x)*.55+.05*step(.5,fract(vU.x*9.))); vec3 p=vN; vec3 P=vO; vec3 s=sun; float b=dot(P,s); float d2=dot(P,P)-b*b; float sh=(b<0.&&d2<1.)?.06:1.; gl_FragColor=vec4(k.rgb*sh*1.05,k.a*.95); logz(); }`.replace('vec3 p=vN; ', '').replace('vec3 s=sun;', 'vec3 s=normalize(sun*mat3(1.));') }); this.ring = new THREE.Mesh(geo, m); this.ring.scale.setScalar(b.R); this.ring.renderOrder = 4; this.rotG.add(this.ring); this.ringMat = m; }
    if (b.kind === 'comet') { this.tail = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), sm({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 1 } }, vertexShader: `varying vec2 u; ${LOGV} void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); logz(); }`, fragmentShader: `varying vec2 u; uniform float a; ${LOGF} void main(){ float y=u.y; float w=abs(u.x-.5)*2.; float g=exp(-pow(w/(.06+.8*y),2.)*3.)*pow(1.-y,2.2); gl_FragColor=vec4(vec3(.6,.8,1.)*g*a*.8,1.); logz(); }` })); this.tail.geometry.translate(0, .5, 0); this.g.add(this.tail); this.tail.renderOrder = 6; }
    if (b.id === 'earth') this.buildEarth();
    if (b.id === 'moon' || b.id === 'mars') this.buildTrek();
  }
  buildEarth() {
    this.cloudU = { ...COMMON(), map: { value: tex('earthClouds') }, isA: { value: 0 }, op: { value: 1 }, au: { value: auroraTex() }, auK: { value: 1 }, det: { value: 0 } };
    this.clouds = new THREE.Mesh(sphere, sm({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.cloudU, vertexShader: VS, fragmentShader: `${HEAD} ${NOISE} uniform sampler2D map,au; uniform float isA,op,auK,det; void main(){ vec4 m=texture2D(map,vU); float a=isA>.5?m.a:m.r; a=isA>.5?pow(a,1.55)*mix(1.,.55,smoothstep(.72,.95,abs(vO.y))):smoothstep(.05,.9,a); if(det>.01){ float f=.5+.5*(snoise(vO*85.)*.46+snoise(vO*240.)*.3+snoise(vO*690.)*.17+snoise(vO*1900.)*.07); a=mix(a,smoothstep(.45,.9,f*.6+a*.62),det); } float n=dot(normalize(vN),sun); float d=smoothstep(-.12,.5,n); vec3 k=mix(vec3(1.,.62,.4),vec3(1.),smoothstep(-.02,.28,n))*(d*1.05+.02); float al=a*op*mix(.35,.96,d); float q=texture2D(au,vU).r*auK*(1.-smoothstep(-.12,.02,n)); float wv=.55+.45*snoise(vec3(vO.xz*16.,t*.15+vO.y*4.)); vec3 g=mix(vec3(.15,1.,.5),vec3(.6,.3,.9),smoothstep(.55,.95,wv))*q*wv*1.35; gl_FragColor=vec4(k*al+g*(1.-al*.5),max(al,0.)); logz(); }`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.clouds.scale.setScalar(R_E * 1.0022); this.clouds.renderOrder = 3; this.rotG.add(this.clouds); this.um.push(this.clouds.material);
    this.shareU = this.um[0].uniforms; this.setLayer('sat');
  }
  setLayer(l) { env.layer = l; if (this.quad) this.quad.dispose(); earthU.live.value = l === 'live' ? 1 : 0; this.quad = globeQuad(this.rotG, R_E, 'merc', (z, x, y) => earthURL(l, z, x, y), 19, (map) => { const m = earthMat(map, this.shareU, false); return m; }, 2521); }
  buildTrek() {
    const mars = this.b.id === 'mars', path = mars ? 'Mars/EQ/Mars_Viking_MDIM21_ClrMosaic_global_232m' : 'Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02'; this.shareU = this.um[0].uniforms;
    this.quad = globeQuad(this.rotG, this.b.R, 'geo', (z, x, y) => `https://trek.nasa.gov/tiles/${path}/1.0.0/default/default028mm/${z}/${y}/${x}.jpg`, mars ? 7 : 8, map => sm({ uniforms: { ...this.shareU, map: { value: map }, tint: { value: mars ? new THREE.Color(1.5, 1.22, 1.02) : new THREE.Color(1.55, 1.52, 1.48) } }, vertexShader: VS, fragmentShader: PLAINF }), 0);
  }
  buildBH() {
    this.bh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sm({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { cam: { value: V() }, sky: { value: BodyView.cube }, t: { value: 0 } }, vertexShader: `varying vec3 vP; uniform vec3 cam; ${LOGV} void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); logz(); }`, fragmentShader: `varying vec3 vP; uniform vec3 cam; uniform samplerCube sky; uniform float t; ${LOGF} ${NOISE}
      void main(){ vec3 v=normalize(vP),p=cam; float b=length(cross(p,v)); if(b>15.)discard; float tt=max(0.,dot(-p,v)-16.); p+=v*tt; vec3 L=vec3(0.); float T=1.; bool in_=false; float hh=dot(cross(p,v),cross(p,v)); for(int i=0;i<130;i++){ float r=length(p); if(r<1.){in_=true;break;} if(r>19.&&dot(p,v)>0.)break; float st=clamp(r*.09,.03,.7); vec3 a=-1.5*hh*p/pow(r,5.); vec3 pn=p+v*st; v+=a*st; if(p.y*pn.y<0.){ float f=p.y/(p.y-pn.y); vec3 q=mix(p,pn,f); float R=length(q.xz); if(R>2.6&&R<11.){ float an=atan(q.z,q.x)+t*2.2/pow(R,1.5)*3.; float n=.55+.45*snoise(vec3(cos(an)*R*.7,sin(an)*R*.7,R*1.4)); n*=.6+.5*snoise(vec3(R*4.,3.,t*.05)); float e=smoothstep(2.6,3.4,R)*smoothstep(11.,5.,R); float dop=pow(1.+.5*dot(normalize(vec3(-q.z,0.,q.x)),-normalize(v))/sqrt(R*.45),3.); vec3 c=mix(vec3(1.,.35,.1),vec3(1.,.9,.75),smoothstep(8.,2.8,R)); float al=clamp(e*(.45+n),0.,1.); L+=T*c*al*dop*1.25; T*=1.-al*.85; } } p=pn; }
        float ed=smoothstep(15.,11.,b); vec3 bg=in_?vec3(0.):textureCube(sky,vec3(-v.x,v.y,v.z)).rgb; vec3 o=L+T*bg; gl_FragColor=vec4(o*ed,ed); logz(); }` }));
    this.bh.scale.setScalar(this.b.R * 17); this.bh.renderOrder = 8; this.g.add(this.bh);
  }
  update(relPos, ctx) {
    const b = this.b, d = relPos.length(), app = b.R / d; this.g.position.copy(relPos); this.d = d; this.app = app;
    this.g.visible = !(ctx.surfaceBody === b) && (app > 1e-5 || b.kind === 'star' || b.kind === 'comet'); if (!this.g.visible) { return; }
    this.rotG.matrix.copy(b.M); this.rotG.matrixWorldNeedsUpdate = true;
    const sys = b.sys, star = sys.star || bodies.get('sun'), sd = V(); if (star !== b) rel(b, star, sd).normalize(); else sd.set(1, 0, 0);
    const sc = sys.exo ? kelvin(sys.host.teff).lerp(new THREE.Color(1, 1, 1), .45) : W1;
    for (const m of this.um) { const u = m.uniforms; u.sun.value.copy(sd); u.sunC.value.copy(sc); u.rot.value.setFromMatrix4(b.M); u.t.value = ctx.t; }
    if (this.ringMat) { this.ringMat.uniforms.sun.value.copy(sd).applyMatrix4(M4.copy(b.M).transpose()); this.ringMat.uniforms.rot.value.setFromMatrix4(b.M); }
    if (this.mesh) this.mesh.visible = app > 2e-5;
    if (this.atm) { const u = this.atm.material.uniforms, inside = d < b.R * (1 + b.atm.h * 6) * 1.002; u.cam.value.copy(relPos).multiplyScalar(-1 / b.R); u.sun.value.copy(sd); u.sunC.value.copy(sc); this.atm.material.side = inside ? THREE.BackSide : THREE.FrontSide; this.atm.material.depthTest = !inside; this.atm.visible = app > 1e-3; }
    if (this.halo) { this.halo.quaternion.copy(ctx.camQ); const mn = .0045, k = Math.max(b.R * 5, d * mn * 9); this.halo.scale.setScalar(k); const u = this.halo.material.uniforms; u.k.value = b.R / k; u.t.value = ctx.t; u.fl.value = clamp(.004 / app, 0, 1); this.halo.visible = d < .06 * PC; }
    if (this.bh) { this.bh.quaternion.copy(ctx.camQ); const u = this.bh.material.uniforms; u.cam.value.copy(relPos).multiplyScalar(-1 / b.R); u.t.value = ctx.t; this.bh.scale.setScalar(b.R * 17); this.bh.visible = d < b.R * 1e5; const pm = this.bh.position; pm.set(0, 0, 0); this.bhFix = b.R; u.t.value = ctx.t; }
    if (this.tail) { const ds = b.loc.length() / AU, a = clamp(1.6 / ds, 0, 1); this.tail.material.uniforms.a.value = ctx.focus === b ? Math.max(a, .5) : a; const L = lerp(6e2, 4e7, a); this.tail.scale.set(L * .4, L, 1); const o = b.loc.clone().normalize(), side = V().crossVectors(o, relPos).normalize(); this.tail.matrixAutoUpdate = false; this.tail.matrix.makeBasis(side.multiplyScalar(L * .4), o.multiplyScalar(L), V(0, 0, 1)); }
    if (this.quad) { const near = d < b.R * 6; if (near || this.quad.okCount < 8) { Q0.copy(relPos).negate().applyMatrix4(M4.copy(b.M).transpose()); if (app > .02) this.quad.update({ p: Q0, k: ctx.h / 2 / Math.tan(ctx.fov * D2R / 2), R: b.R, d: Q0.length() }); } }
    if (this.clouds) { const alt = d - b.R; this.cloudU.op.value = env.clouds && env.layer === 'sat' ? smooth(alt, 14, 60) : 0; this.cloudU.det.value = 1 - smooth(alt, 260, 1900); this.cloudU.auK.value = env.aurora * smooth(alt, 60, 500); this.clouds.visible = alt > 10; earthU.near.value = smooth(Math.log10(Math.max(alt, 1)), 3.95, 2.95); }
  }
}
const W1 = new THREE.Color(1, 1, 1), M4 = new THREE.Matrix4(), Q0 = V();
// El sombreador del agujero negro trabaja en unidades de su radio
{ const s = BodyView.prototype.buildBH; BodyView.prototype.buildBH = function () { s.call(this); const m = this.bh.material; m.vertexShader = m.vertexShader.replace('varying vec3 vP;', 'varying vec3 vP;').replace('vP=(modelMatrix*vec4(position,1.)).xyz;', 'vP=(modelMatrix*vec4(position,1.)).xyz;'); }; }

let _au; export function auroraTex() { if (_au) return _au; const c = document.createElement('canvas'); c.width = 360; c.height = 181; const x = c.getContext('2d'), im = x.createImageData(360, 181); for (let j = 0; j < 181; j++) for (let i = 0; i < 360; i++) { const la = 90 - j, off = la > 0 ? 4 * Math.cos((i - 100) * D2R) : 6 * Math.cos((i - 320) * D2R), v = Math.exp(-(((Math.abs(la) - 67 + off) / 4) ** 2)) * 150; im.data.set([v, v, v, 255], (j * 360 + i) * 4); } x.putImageData(im, 0, 0); _au = new THREE.CanvasTexture(c); _au.wrapS = THREE.RepeatWrapping; return _au; }
export function setAurora(coords) { const c = auroraTex().image, x = c.getContext('2d'), im = x.createImageData(360, 181); for (const [lo, la, v] of coords) { const i = (lo + 180) % 360, j = 90 - la, q = Math.min(255, v * 5); im.data.set([q, q, q, 255], (j * 360 + i) * 4); } x.putImageData(im, 0, 0); _au.needsUpdate = true; env.auroraLive = true; }

// ---------- Teselas del globo ----------
const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/', M = 20037508.342789;
export const live = { goesE: '', goesW: '', day: new Date(Date.now() - 864e5 * 1.2).toISOString().slice(0, 10) };
const esri = (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
export function earthURL(l, z, x, y) {
  if (l === 'day' && z <= 9) return `${GIBS}VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/${live.day}/GoogleMapsCompatible_Level9/${z}/${y}/${x}.jpg`;
  if (l === 'live' && z <= 7) {
    const lon = (x + .5) / 2 ** z * 360 - 180, eu = lay => { const s = 2 * M / 2 ** z, a = -M + x * s, b = M - (y + 1) * s; return `https://view.eumetsat.int/geoserver/wms?service=WMS&version=1.3.0&request=GetMap&layers=${lay}&styles=&crs=EPSG:3857&bbox=${a},${b},${a + s},${b + s}&width=256&height=256&format=image/jpeg`; };
    if (lon < -106) return `${GIBS}GOES-West_ABI_GeoColor/default/${live.goesW}GoogleMapsCompatible_Level7/${z}/${y}/${x}.png`;
    if (lon < -34) return `${GIBS}GOES-East_ABI_GeoColor/default/${live.goesE}GoogleMapsCompatible_Level7/${z}/${y}/${x}.png`;
    return eu(lon < 56 ? 'mtg_fd:rgb_geocolour' : 'mumi:worldcloudmap_ir108');
  }
  return esri(z, x, y);
}
export async function loadImage(url, missing, signal) {
  const r = await fetch(url, { signal }); if (r.status === 404) return null; if (!r.ok) throw Error(r.status); const b = await r.blob(); if (missing && b.size === missing || !/image/.test(b.type)) return null;
  return createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
export function bmpTex(bmp, cs = THREE.NoColorSpace) { const t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = cs; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; }
const mercLat = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y)));
function globeQuad(parent, R, scheme, url, maxZ, mat, missing) {
  const geo = scheme === 'geo', z0 = geo ? 1 : 2, roots = []; const W = geo ? 2 ** (z0 + 1) : 2 ** z0, Hh = 2 ** z0; for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) roots.push({ z: z0, x, y });
  const info = n => { if (n.c) return; const w = geo ? 2 ** (n.z + 1) : 2 ** n.z, h = 2 ** n.z; n.lo0 = n.x / w * 2 * Math.PI - Math.PI; n.lo1 = (n.x + 1) / w * 2 * Math.PI - Math.PI; n.la1 = geo ? Math.PI / 2 - n.y / h * Math.PI : mercLat(n.y / h); n.la0 = geo ? Math.PI / 2 - (n.y + 1) / h * Math.PI : mercLat((n.y + 1) / h); const la = (n.la0 + n.la1) / 2, lo = (n.lo0 + n.lo1) / 2; n.c = llToVec(la, lo).multiplyScalar(R); n.r = Math.max(n.c.distanceTo(llToVec(n.la0, n.lo0).multiplyScalar(R)), n.c.distanceTo(llToVec(n.la1, n.lo0).multiplyScalar(R))); n.size = R * (n.la1 - n.la0); };
  return new Quad({ scene: parent, roots, maxZ, conc: 12,
    cull: (n, c) => { info(n); n.d = Math.max(n.c.distanceTo(c.p) - n.r, R * 2e-6); const hz = Math.acos(clamp(R / c.d, 0, 1)) + n.r / R * 1.05 + .02; return n.z > 2 && c.p.angleTo(n.c) > hz; },
    split: (n, c) => { info(n); return n.size / n.d * c.k > 400; },
    build: async n => {
      info(n); const bmp = await loadImage(url(n.z, n.x, n.y), missing); if (!bmp) return null; const t = bmpTex(bmp), N = n.z < 5 ? 32 : n.z < 9 ? 12 : 6, P = [], U = [], G = [], I = [], NN = [], h = 2 ** n.z;
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { let la = geo ? lerp(n.la1, n.la0, j / N) : mercLat((n.y + j / N) / h); if (!geo && n.y === 0 && j === 0) la = Math.PI / 2; if (!geo && n.y === h - 1 && j === N) la = -Math.PI / 2; const lo = lerp(n.lo0, n.lo1, i / N), v = llToVec(la, lo); NN.push(v.x, v.y, v.z); v.multiplyScalar(R).sub(n.c); P.push(v.x, v.y, v.z); U.push(i / N, 1 - j / N); G.push(lo / 6.283185307 + .5, la / Math.PI + .5); }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('g', new THREE.Float32BufferAttribute(G, 2)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(V(), n.r);
      const m = new THREE.Mesh(g, mat(t)); m.position.copy(n.c); m.userData = { tex: t, mat: 1 }; m.renderOrder = 1; return m;
    } });
}

// ---------- Naves ----------
function craft(kind) {
  const g = new THREE.Group(), mats = []; const mk = (col, em = 0) => { const m = sm({ side: THREE.DoubleSide, uniforms: { ...COMMON(), c: { value: C(col) }, e: { value: em } }, vertexShader: VS, fragmentShader: `${HEAD} uniform vec3 c; uniform float e; void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing)N=-N; float l=max(0.,dot(N,sun)); vec3 vd=normalize(vW); float s=pow(max(0.,dot(reflect(vd,N),sun)),24.); gl_FragColor=vec4(c*(l*1.1+.08+e)+s*.35,1.); logz(); }` }); mats.push(m); return m; };
  const box = (w, h, d, x, y, z, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z).multiplyScalar(1); g.add(q); return q; }, cyl = (r, l, x, y, z, ax, m, r2 = r) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, l, 20), m); q.position.set(x, y, z); if (ax === 'x') q.rotation.z = Math.PI / 2; if (ax === 'z') q.rotation.x = Math.PI / 2; g.add(q); return q; };
  const w = mk('#dfe1e4'), gy = mk('#9a9da3'), pn = mk('#8a5a24'), rd = mk('#e8eaee'), gold = mk('#d9a53a', .1), dk = mk('#33363c'), pu = mk('#b9a6cc');
  if (kind === 'iss') { box(3, 3, 96, 0, 2, 0, gy); for (const s of [-1, 1]) for (const a of [40, 29]) for (const e of [-1, 1]) for (const q of [-2.6, 2.6]) box(33, .15, 4.6, e * 19, 2, s * a + q, pn); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(.15, 13, 3, 0, -6, s * (10 + i * 3.4), rd); cyl(2.2, 44, 4, -1, 0, 'x', w); cyl(2.1, 9, 12, -1, 6, 'z', w); cyl(2.2, 11, 12, -1, -7, 'z', w); cyl(2, 12, -22, -1, 0, 'x', gy, 1.5); cyl(1.4, 6, 0, -5, 0, 'y', gy); }
  if (kind === 'jwst') { const sh = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, .3, 4), pu); sh.scale.set(1.2, 1, .75); g.add(sh); const sh2 = sh.clone(); sh2.material = rd; sh2.position.y = -.8; g.add(sh2); for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { if (Math.abs(q + r) > 2 || (!q && !r)) continue; const h = new THREE.Mesh(new THREE.CylinderGeometry(.74, .74, .16, 6), gold); h.rotation.x = Math.PI / 2; h.position.set((q + r / 2) * 1.32, 4.6 + r * 1.14, 0); g.add(h); } cyl(.35, .3, 0, 4.6, 5.4, 'z', dk); box(.1, .1, 6, 1.4, 5.5, 2.8, dk).rotation.y = -.24; box(.1, .1, 6, -1.4, 5.5, 2.8, dk).rotation.y = .24; }
  if (kind === 'voyager') { cyl(1.85, .7, 0, 1, 0, 'y', w, .4); box(1.6, .6, 1.6, 0, 0, 0, dk); box(.08, .08, 9, 0, 0, 5, gy); box(3.4, .12, .12, 2.2, -.2, 0, gy); cyl(.3, 1.6, 4, -.2, 0, 'x', dk); cyl(.35, .02, .82, 0, 0, 'x', gold); }
  g.scale.setScalar(.001); g.userData.mats = mats; return g;
}

// ---------- Líneas de órbita, cinturones, satélites ----------
export class SystemExtras {
  constructor(sys, scene, t) {
    this.sys = sys; this.g = new THREE.Group(); scene.add(this.g); this.lines = [];
    const col = { planet: [.5, .66, .9], dwarf: [.5, .45, .6], comet: [.45, .7, .75] };
    for (const b of sys.bodies) { const pts = orbitPoints(b, t); if (!pts.length) continue; const g = new THREE.BufferGeometry().setFromPoints(pts), m = sm({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: .3 }, c: { value: new THREE.Color(...(col[b.kind] || col.planet)) } }, vertexShader: `${LOGV} void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); logz(); }`, fragmentShader: `uniform vec3 c; uniform float a; ${LOGF} void main(){ gl_FragColor=vec4(c*a,1.); logz(); }` }), l = new THREE.Line(g, m); l.frustumCulled = false; l.userData.b = b; this.lines.push(l); this.g.add(l); }
    if (sys.id === 'sol') { this.belt(5200, 2.15, 3.3, .16, .55); this.belt(4200, 38, 50, .12, .4); }
  }
  belt(n, a, b, inc, al) {
    const r = rng(a), P = new Float32Array(n * 3), ob = 23.44 * D2R; for (let i = 0; i < n; i++) { const R = (a + (b - a) * (r() + r()) / 2) * AU, th = r() * 6.283, y = (r() + r() - 1) * inc * R, x = R * Math.cos(th), z = R * Math.sin(th); P[i * 3] = x; P[i * 3 + 1] = y * Math.cos(ob) + -z * Math.sin(ob) * -1; P[i * 3 + 2] = z * Math.cos(ob) * 1 - y * Math.sin(ob); }
    // plano de la eclíptica en el marco ecuatorial
    for (let i = 0; i < n; i++) { const x = P[i * 3], R = Math.hypot(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); const th = r() * 6.283, q = R, ex = q * Math.cos(th), ey = q * Math.sin(th), ez = (r() + r() - 1) * inc * q; const Y = ey * Math.cos(ob) - ez * Math.sin(ob), Z = ey * Math.sin(ob) + ez * Math.cos(ob); P[i * 3] = ex; P[i * 3 + 1] = Z; P[i * 3 + 2] = -Y; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const m = sm({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: al }, px: { value: 1 } }, vertexShader: `uniform float px; ${LOGV} void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=1.3*px; logz(); }`, fragmentShader: `uniform float a; ${LOGF} void main(){ gl_FragColor=vec4(vec3(.62,.58,.52)*a,1.); logz(); }` }), p = new THREE.Points(g, m); p.frustumCulled = false; p.userData.belt = [a * AU, b * AU]; this.g.add(p); (this.belts ||= []).push(p);
  }
  update(rp, views, ctx) { // rp: posición de la estrella respecto a la cámara
    this.g.position.copy(rp); const d = rp.length();
    for (const l of this.lines) { const b = l.userData.b, v = views.get(b), k = v ? v.app : 0; const a = env.orbits && !ctx.surfaceBody ? .36 * (1 - smooth(k, .004, .03)) * (1 - smooth(ctx.focusApp, .05, .3)) * smooth(b.loc.length() / d, .0015, .02) : 0; l.material.uniforms.a.value = lerp(l.material.uniforms.a.value, a, .1); l.visible = l.material.uniforms.a.value > .004; }
    if (this.belts) for (const p of this.belts) { const [a, b] = p.userData.belt; p.material.uniforms.a.value = .5 * smooth(b / d, .004, .03) * (1 - smooth(ctx.focusApp, .05, .3)); p.visible = p.material.uniforms.a.value > .01 && !ctx.surfaceBody; p.material.uniforms.px.value = ctx.px; }
  }
}
const TLE0 = `ISS (ZARYA)\n1 25544U 98067A   26363.50646565  .00006057  00000+0  11382-3 0  9992\n2 25544  51.6327  53.3321 0006460 180.5311 179.5672 15.50045149602030`;
export class Satellites {
  constructor(scene) {
    this.max = 220; this.g = new THREE.BufferGeometry(); this.P = new Float32Array(this.max * 3); this.g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); this.u = { px: { value: 1 }, a: { value: 1 } };
    this.pts = new THREE.Points(this.g, sm({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `uniform float px; ${LOGV} void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=3.*px; logz(); }`, fragmentShader: `uniform float a; ${LOGF} void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; gl_FragColor=vec4(1.,.95,.8,(1.-d*.6)*a); logz(); }` })); this.pts.frustumCulled = false; this.pts.renderOrder = 7; scene.add(this.pts); this.list = []; this.parse(TLE0, true); this.last = 0;
    issState.get = t => { const s = this.at(this.iss, t); return s && { ...s, approx: this.approx || Math.abs(t - Date.now()) > 864e5 * 5 }; };
  }
  parse(txt, approx) { const L = txt.split(/\r?\n/).map(s => s.trimEnd()).filter(Boolean), out = []; for (let i = 0; i + 2 < L.length; i += 3) { try { out.push({ name: L[i].trim(), r: twoline2satrec(L[i + 1], L[i + 2]) }); } catch { } } const s = out.find(o => /ISS|ZARYA/.test(o.name)); if (s) { this.iss = s.r; this.approx = approx; } this.list = out.filter(o => o !== s).slice(0, this.max); this.last = 0; }
  at(r, t) { try { const s = propagate(r, new Date(t)); if (!s || !s.position) return null; const { position: p, velocity: v } = s; return { p: V(p.x, p.z, -p.y), v: V(v.x, v.z, -v.y) }; } catch { return null; } }
  update(re, t, ctx) {
    const now = performance.now(); this.pts.position.copy(re); const d = re.length() - R_E; this.pts.visible = !ctx.surfaceBody && d > 200 && d < 9e4 && this.list.length > 0; if (!this.pts.visible) return; this.u.px.value = ctx.px; this.u.a.value = .85 * smooth(d, 300, 1500) * (1 - smooth(d, 5e4, 9e4));
    if (now - this.last > 400) { this.last = now; let k = 0; for (const s of this.list) { const q = this.at(s.r, t); if (q) { this.P[k * 3] = q.p.x; this.P[k * 3 + 1] = q.p.y; this.P[k * 3 + 2] = q.p.z; k++; } } this.g.setDrawRange(0, k); this.g.attributes.position.needsUpdate = true; }
  }
}

// ---------- Fenómenos: meteoros, ovnis, relámpagos, cometas y nubes de cruce ----------
export class SpaceFX {
  constructor(scene, log) {
    this.scene = scene; this.log = log; this.streaks = []; this.next = { met: 3, ufo: 55, bolt: 1, comet: 25 };
    this.sg = new THREE.BufferGeometry(); this.sg.setAttribute('position', new THREE.Float32BufferAttribute([0, -.5, 0, 0, .5, 0, 1, -.5, 0, 1, .5, 0], 3)); this.sg.setIndex([0, 2, 1, 1, 2, 3]);
    this.ufo = saucer(true); this.ufo.visible = false; scene.add(this.ufo);
    this.bolt = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.sprMat(glowTex(), new THREE.Color(.75, .82, 1))); this.bolt.visible = false; this.bolt.renderOrder = 6; scene.add(this.bolt);
    this.puffs = new THREE.Group(); const r = rng(.77); for (let i = 0; i < 170; i++) { const m = new THREE.Mesh(PL, this.sprMat(puffTex(i % 4), new THREE.Color(1, 1, 1), THREE.NormalBlending)); m.userData = { e: (r() - .5) * 26, n: (r() - .5) * 26, u: 2.2 + r() * 7.5, s: 2.5 + r() * 5, ro: r() * 6.28 }; m.renderOrder = 9; this.puffs.add(m); } this.puffs.visible = false; scene.add(this.puffs);
    // estelas de velocidad en los viajes
    const N = 500, P = new Float32Array(N * 6), E = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const a = r() * 6.283, q = .25 + r() * 1.6, z = r(); for (let k = 0; k < 2; k++) { P[i * 6 + k * 3] = Math.cos(a) * q; P[i * 6 + k * 3 + 1] = Math.sin(a) * q; P[i * 6 + k * 3 + 2] = z; E[i * 2 + k] = k; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 1)); this.wu = { t: { value: 0 }, k: { value: 0 } };
    this.warp = new THREE.LineSegments(g, sm({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.wu, vertexShader: `attribute float e; uniform float t,k; varying float a; void main(){ float z=fract(position.z+t); float L=.05+.5*k; vec3 p=vec3(position.xy,-(1.-z)*4.-e*L); a=(1.-e)*smoothstep(0.,.25,z)*k; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.); }`, fragmentShader: `varying float a; void main(){ gl_FragColor=vec4(vec3(.7,.84,1.)*a*.75,1.); }` })); this.warp.frustumCulled = false; this.warp.renderOrder = 20; scene.add(this.warp);
  }
  sprMat(map, c, bl = THREE.AdditiveBlending) { return sm({ transparent: true, depthWrite: false, blending: bl, uniforms: { map: { value: map }, c: { value: c }, o: { value: 1 } }, vertexShader: `varying vec2 u; ${LOGV} void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); logz(); }`, fragmentShader: `varying vec2 u; uniform sampler2D map; uniform vec3 c; uniform float o; ${LOGF} void main(){ vec4 t=texture2D(map,u); gl_FragColor=vec4(c${bl === THREE.AdditiveBlending ? '*t.a*o' : ''},t.a*o); logz(); }` }); }
  streak(p0, p1, w, dur, col, name) { const m = sm({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { u: { value: 0 }, c: { value: new THREE.Color(...col) } }, vertexShader: `varying vec2 v; ${LOGV} void main(){ v=vec2(position.x,position.y*2.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); logz(); }`, fragmentShader: `varying vec2 v; uniform float u; uniform vec3 c; ${LOGF} void main(){ float h=u*1.35; float t=h-v.x; float a=step(0.,t)*exp(-t*5.5)*(1.-smoothstep(.8,1.,u)); float w=1.-abs(v.y); w=pow(w,1.5)*smoothstep(1.,0.,abs(v.y)/(.25+.75*exp(-t*7.))); float hd=exp(-t*60.)*step(0.,t); gl_FragColor=vec4((mix(c,vec3(1.),hd+.3)*a*w)*1.6,1.); logz(); }` }), q = new THREE.Mesh(this.sg, m); q.frustumCulled = false; q.matrixAutoUpdate = false; q.renderOrder = 7; this.scene.add(q); this.streaks.push({ q, p0, p1, w, dur, t: 0 }); }
  // f: marco local de cámara relativo al cuerpo enfocado
  update(dt, ctx, nav) {
    const { focus: b, range, camOff } = ctx, near = b.id === 'earth' && range < 6e4 && range > 60, n = this.next;
    if (!ctx.surfaceBody) {
      if ((n.met -= dt) < 0 && (near || range > 3 * b.R)) { n.met = 3 + Math.random() * 6; this.meteor(ctx, near); }
      if ((n.ufo -= dt) < 0 && ctx.ufos) { n.ufo = 70 + Math.random() * 80; this.spawnUfo(ctx); }
      if ((n.comet -= dt) < 0) { n.comet = 45 + Math.random() * 60; if (range > b.R * 2.5) { this.meteor(ctx, false, true); } }
    }
    for (const s of [...this.streaks]) { s.t += dt; const u = s.t / s.dur, a = s.p0.clone().sub(camOff), d = s.p1.clone().sub(s.p0), w = V().crossVectors(d, a).normalize().multiplyScalar(s.w); s.q.matrix.makeBasis(d, w, V(0, 0, 1)).setPosition(a); s.q.matrixWorldNeedsUpdate = true; s.q.material.uniforms.u.value = u; if (u >= 1) { this.scene.remove(s.q); s.q.material.dispose(); this.streaks.splice(this.streaks.indexOf(s), 1); } }
    const U = this.ufoS; if (U) { U.t += dt; const u = U.t / U.dur; if (u >= 1 || ctx.surfaceBody) { this.ufo.visible = false; this.ufoS = null; } else { const q = u < .8 ? u / .8 : 1, out = smooth(u, .86, 1); const p = U.a.clone().lerp(U.b, smooth(q, 0, 1)).addScaledVector(U.w, Math.sin(u * 14) * U.s * 1.2).addScaledVector(U.z, out * out * U.s * 260); this.ufo.visible = true; this.ufo.position.copy(p).sub(camOff); this.ufo.quaternion.copy(ctx.camQ).multiply(QT.setFromEuler(EU.set(.35, U.t * 1.4, Math.sin(U.t * 2) * .25))); this.ufo.scale.setScalar(U.s); this.ufo.userData.tick(U.t); } }
    if (b.id === 'earth' && !ctx.surfaceBody && range > 300) { if ((n.bolt -= dt) < 0) { n.bolt = .08 + Math.random() * .9; for (let i = 0; i < 14; i++) { const la = (Math.random() - .5) * 60 * D2R, lo = Math.random() * 6.283; const v = llToVec(la, lo).applyMatrix4(MX.extractRotation(b.M)); if (v.dot(ctx.sunDir) < -.12 && v.dot(camOff.clone().normalize()) > R_E / camOff.length()) { this.bp = v.multiplyScalar(R_E * 1.0025); this.bt = .22; this.bs = 60 + Math.random() * 130; break; } } } if (this.bt > 0) { this.bt -= dt; this.bolt.visible = true; this.bolt.position.copy(this.bp).sub(camOff); this.bolt.quaternion.copy(ctx.camQ); this.bolt.scale.setScalar(this.bs); this.bolt.material.uniforms.o.value = Math.random() * .8; } else this.bolt.visible = false; } else this.bolt.visible = false;
    // nubes que se atraviesan al subir y bajar
    const alt = camOff.length() - b.R, on = b.id === 'earth' && ctx.flying && !ctx.surfaceBody && alt < 0 && env.clouds; this.puffs.visible = on; if (on) { if (!this.anc || this.ancT !== ctx.flying) { this.ancT = ctx.flying; this.anc = ctx.anchor.clone(); } const up = this.anc.clone(), e = V().crossVectors(b.N, up).normalize(), no = V().crossVectors(up, e), fade = 1 - smooth(alt, 45, 70), day = clamp(up.dot(ctx.sunDir) * 1.6 + .35, .12, 1); for (const m of this.puffs.children) { const q = m.userData, p = up.clone().multiplyScalar(R_E + q.u).addScaledVector(e, q.e).addScaledVector(no, q.n).sub(camOff); m.position.copy(p); m.quaternion.copy(ctx.camQ).multiply(QT.setFromAxisAngle(ZA, q.ro)); m.scale.setScalar(q.s); m.material.uniforms.o.value = fade * smooth(p.length(), .25, 2.2) * .9; m.material.uniforms.c.value.setRGB(day, day * .99, day * .97); } }
    this.wu.k.value = lerp(this.wu.k.value, ctx.warp, .08); this.wu.t.value = (this.wu.t.value + dt * (.25 + 1.4 * this.wu.k.value)) % 1; this.warp.visible = this.wu.k.value > .01; if (this.warp.visible) { this.warp.quaternion.copy(ctx.warpQ); }
  }
  meteor(ctx, near, comet) {
    const { camOff, focus: b, range } = ctx, o = camOff.clone().normalize();
    if (near) { const t1 = V(Math.random() - .5, Math.random() - .5, Math.random() - .5).cross(o).normalize(), a = Math.random() * Math.acos(R_E / camOff.length()) * .9, p = o.clone().multiplyScalar(Math.cos(a)).addScaledVector(t1, Math.sin(a)), d = V(Math.random() - .5, Math.random() - .5, Math.random() - .5).cross(p).normalize(), L = Math.max(160, range * .1); const p0 = p.clone().multiplyScalar(R_E + 110), p1 = p0.clone().addScaledVector(d, L).normalize().multiplyScalar(R_E + 75); this.streak(p0, p1, Math.max(3, range * .0016), .9 + Math.random() * .7, [.7, 1, .8]); }
    else { const f = V(0, 0, -1).applyQuaternion(ctx.camQ), r = V(1, 0, 0).applyQuaternion(ctx.camQ), u = V(0, 1, 0).applyQuaternion(ctx.camQ), S = range * 1.5, c = camOff.clone().addScaledVector(f, S).addScaledVector(r, (Math.random() - .5) * S).addScaledVector(u, (Math.random() - .3) * S * .7), an = Math.random() * 6.283, L = S * (comet ? .5 : .35), d = r.multiplyScalar(Math.cos(an)).addScaledVector(u, Math.sin(an) * .6); this.streak(c, c.clone().addScaledVector(d, L), S * (comet ? .008 : .003), comet ? 7 : 1.3, comet ? [.5, .85, 1] : [.8, .88, 1]); }
  }
  spawnUfo(ctx) { const f = V(0, 0, -1).applyQuaternion(ctx.camQ), r = V(1, 0, 0).applyQuaternion(ctx.camQ), u = V(0, 1, 0).applyQuaternion(ctx.camQ), S = Math.max(ctx.range * .5, .3), s = Math.random() < .5 ? 1 : -1, y = (Math.random() - .3) * .3 * S; this.ufoS = { t: 0, dur: 11, s: S * .035, a: ctx.camOff.clone().addScaledVector(f, S * .9).addScaledVector(r, -s * S * .75).addScaledVector(u, y), b: ctx.camOff.clone().addScaledVector(f, S * .65).addScaledVector(r, s * S * .14).addScaledVector(u, y + S * .1), w: u, z: r.multiplyScalar(s).addScaledVector(u, .5).addScaledVector(f, 1.5).normalize() }; this.log('ufo', 'Objeto no identificado cruzando tu vista', 'ficción'); }
  shower() { let i = 0; const go = () => { if (i++ < 26) { this.next.met = 0; setTimeout(go, 220 + Math.random() * 350); } }; go(); }
}
const PL = new THREE.PlaneGeometry(1, 1), QT = new THREE.Quaternion(), EU = new THREE.Euler(), ZA = V(0, 0, 1), MX = new THREE.Matrix4();
export function saucer(log) {
  const g = new THREE.Group(), pts = [[0, .18], [.35, .17], [.62, .08], [1, 0], [.62, -.09], [.3, -.15], [0, -.16]].map(p => new THREE.Vector2(...p)), V2 = log ? LOGV : 'void logz(){}', F2 = log ? LOGF : 'void logz(){}';
  const m = (f, o = {}) => sm({ side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: `varying vec3 n,o; ${V2} void main(){ n=normalize(normalMatrix*normal); o=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); logz(); }`, fragmentShader: `varying vec3 n,o; uniform float t; ${F2} void main(){ ${f} logz(); }`, ...o });
  const hull = m(`vec3 N=normalize(n); float l=.35+.65*max(0.,dot(N,normalize(vec3(.4,.8,.5)))); float a=atan(o.z,o.x); float r=length(o.xz); float lt=step(.9,cos(a*14.))*smoothstep(.05,.0,abs(r-.82)); float on=.5+.5*sin(t*9.+floor(a*14./6.283+.5)*1.7); vec3 k=vec3(.56,.6,.66)*l*(.85+.15*step(.5,fract(r*7.))); k+=lt*on*vec3(.5,1.,.85)*1.6; k+=smoothstep(.32,.0,r)*step(o.y,0.)*vec3(.6,1.,.9); gl_FragColor=vec4(k,1.);`), dome = m(`vec3 N=normalize(n); float f=pow(1.-abs(N.z),2.); gl_FragColor=vec4(vec3(.5,.9,1.)*(.25+f),.55);`, { transparent: true });
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 48), hull)); const d = new THREE.Mesh(new THREE.SphereGeometry(.34, 24, 12, 0, 6.3, 0, 1.57), dome); d.position.y = .14; g.add(d); g.traverse(o => { o.frustumCulled = false; o.renderOrder = 8; }); g.userData.tick = t => { hull.uniforms.t.value = t; }; return g;
}
