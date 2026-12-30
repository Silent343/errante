// Edificios con volumen: vanos hundidos, interiores con profundidad, balcones, cornisas, parapetos y azoteas.
import * as THREE from 'three';
import { V } from './core.js';
import { FH } from './buildgeo.js';
import { uG } from './city.js';

export const uB = { skyH: { value: new THREE.Color('#a9c9e6') }, skyZ: { value: new THREE.Color('#2a62b8') }, day: { value: 1 } };
// Tipos (canal w): >=0 fachada con semilla; -1 azotea; -2 concreto o estuco liso; -3 teja; -4 letrero; -5 reja; -6 metal

export const bMat = new THREE.MeshLambertMaterial({ vertexColors: true });
bMat.onBeforeCompile = s => {
  s.uniforms.uNight = uG.night; s.uniforms.uSkyH = uB.skyH; s.uniforms.uSkyZ = uB.skyZ; s.uniforms.uDay = uB.day;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW; attribute vec2 aS; varying vec2 vP2; flat varying vec4 vF; varying vec3 vWp; varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP2=aW.xy; vF=vec4(aW.zw,aS); vWp=position; vNw=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec2 vP2; flat varying vec4 vF; varying vec3 vWp; varying vec3 vNw; uniform float uNight,uDay; uniform vec3 uSkyH,uSkyZ;
    float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    float bx(float x,float a,float b,float e){ return smoothstep(a-e,a+e,x)*smoothstep(b+e,b-e,x); }
    vec3 gE=vec3(0.); vec3 gBump=vec3(0.);
    vec3 skyR(vec3 r){ float y=max(r.y,0.); vec3 k=mix(uSkyH,uSkyZ,pow(y,.5)); float city=smoothstep(.28,.0,r.y+.12*(vn(r.xz*9.)-.5)); return mix(k,k*vec3(.34,.33,.32),city)*(uDay*.95+.03); }
    vec3 brick(vec2 u,vec3 c,float fp){ vec2 b=u/vec2(.26,.085); float row=floor(b.y); b.x+=mod(row,2.)*.5; vec2 i=vec2(floor(b.x),row),f=fract(b); float r=h2(i+7.); float k=1.-smoothstep(.02,.07,fp); float m=smoothstep(.03,.09,f.x)*smoothstep(.0,.03,1.-f.x)*smoothstep(.08,.2,f.y); vec3 q=c*(.74+.5*r); q=mix(vec3(.46,.42,.38)*.8,q,m); gBump.y+=k*(f.y<.2?.5:0.); return mix(c*.93,q,k); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    float L=vF.x, W=vF.y, HT=vF.z, ST=vF.w; vec2 fwp=fwidth(vP2); float fp=max(fwp.x,fwp.y); vec3 Nw=normalize(vNw); vec3 Vv=vWp-cameraPosition; float dist=length(Vv); Vv/=dist;
    if(W>=0.){
      vec3 T=cross(Nw,vec3(0.,1.,0.)); vec3 vt=vec3(dot(Vv,T),Vv.y,max(.02,-dot(Vv,Nw)));
      float sd=fract(W), id=floor(W); float st=mod(ST,8.); bool shop=ST>7.5; float tgt=st>1.5&&st<2.5?1.6:(st>2.5&&st<3.5?3.7:2.7+sd*1.3); float n=max(1.,floor(L/tgt)); float cw=L/n; float x=vP2.x, y=vP2.y; float ci=clamp(floor(x/cw),0.,n-1.), fi=max(0.,floor(y/${FH.toFixed(2)})); vec2 c=vec2(x-ci*cw,y-fi*${FH.toFixed(2)}); float r=h2(vec2(ci*1.7+sd*91.,fi*2.3+mod(id,97.))), r2=h2(vec2(fi+3.1,ci+sd*37.)); bool top=(fi+1.)*${FH.toFixed(2)}>HT+.5; bool gf=fi<.5;
      vec3 wall=diffuseColor.rgb; float e=clamp(fp*.7,.004,.2); float bal=st>2.5&&st<3.5&&!gf&&mod(ci,2.)<.5?1.:0.;
      // vano: x0,x1,y0,y1, hundimiento y clase (0 ventana, 1 puerta, 2 portón, 3 tienda, 4 vidrio corrido)
      vec4 o=vec4(cw*.5-min(cw*.33,.95),cw*.5+min(cw*.33,.95),.92,2.36); float dp=.17,kd=0.;
      if(st>1.5&&st<2.5){ o=vec4(.04,cw-.04,.5,2.98); dp=.07; kd=4.; } else if(st>2.5&&st<3.5){ o=vec4(cw*.5-min(cw*.4,1.45),cw*.5+min(cw*.4,1.45),bal>.5?.08:.8,2.45); dp=.2; }
      if(gf&&st<1.6||gf&&st>2.5){ float g=h2(vec2(ci+.7,id)); if(shop){ o=vec4(.18,cw-.18,.12,2.5); dp=.3; kd=3.; } else if(g<.24||n<1.5){ o=vec4(cw*.5-.5,cw*.5+.5,-.2,2.15); dp=.26; kd=1.; } else if(g<.46&&cw>2.6){ o=vec4(cw*.5-min(1.35,cw*.44),cw*.5+min(1.35,cw*.44),-.2,2.4); dp=.24; kd=2.; } }
      bool has=L>1.7&&!top&&y>-.15&&!(st>3.5&&st<4.5&&h2(vec2(ci,fi+id))<.82); if(st>.5&&st<1.5&&!gf&&h2(vec2(ci+9.,id))<.25) has=false;
      // paño
      float stain=vn(vec2(x*.9+id,y*.28))*.6+vn(vec2(x*5.,y*1.1+id))*.4;
      if(st>.5&&st<1.5){ wall=brick(vP2,wall,fp); float col=min(c.x,cw-c.x), slab=min(abs(c.y-.02),abs(${FH.toFixed(2)}-c.y)); float cc=1.-smoothstep(.12-e,.12+e,col)*smoothstep(.13-e,.13+e,slab); wall=mix(wall,vec3(.36,.345,.32)*(.8+.3*vn(vP2*7.)),cc); }
      else { float gr=vn(vP2*23.)*.5+vn(vP2*61.)*.5; float kk=1.-smoothstep(.01,.06,fp); wall*=1.+kk*(gr-.5)*.16; float jt=smoothstep(.035+e,.012,abs(c.y-.0))*(st>2.5?1.:.6); wall*=1.-.22*jt; }
      wall*=.8+.3*stain; wall*=mix(.62,1.,smoothstep(-.3,1.7,y)); float un=HT-y; wall*=.8+.2*smoothstep(.0,.9,un);
      if(gf&&st<.5){ float z=smoothstep(.8+e,.8-e,y); wall=mix(wall,wall*.62+vec3(.02),z*step(.45,sd)); }
      vec3 surf=wall;
      if(has){
        float w0=bx(c.x,o.x,o.y,e)*bx(c.y,o.z,o.w,e); // sombra bajo el alféizar y marco exterior
        float rim=bx(c.x,o.x-.09,o.y+.09,e)*bx(c.y,o.z-.1,o.w+.09,e)-w0; if(kd<.5||kd>2.5&&kd<3.5) surf=mix(surf,mix(wall*1.22+.03,vec3(.62,.6,.56),.35),clamp(rim,0.,1.)*.75*step(st,3.6));
        surf*=1.-.3*bx(c.x,o.x,o.y,e+.05)*smoothstep(o.z-.75,o.z-.1,c.y)*step(c.y,o.z-.1)*(.4+.6*stain)*step(kd,.5);
        vec2 q=c+vt.xy/vt.z*dp; float in_=bx(q.x,o.x,o.y,e)*bx(q.y,o.z,o.w,e); vec3 rev=wall*(q.y>o.w?.34:q.y<o.z?1.05:.58);
        vec3 gl; float fr=0.; vec3 frC=mix(vec3(.05,.05,.055),vec3(.6,.58,.54),step(.55,sd)); vec3 em=vec3(0.);
        if(kd>.5&&kd<1.5){ vec2 pn=vec2((q.x-o.x)/(o.y-o.x),(q.y)/2.15); float pl=bx(pn.x,.16,.84,.02)*(bx(pn.y,.1,.42,.015)+bx(pn.y,.5,.9,.015)); vec3 wd=mix(vec3(.17,.085,.04),mix(vec3(.05,.12,.1),vec3(.26,.24,.22),step(.5,r2)),step(.45,r)); wd*=.8+.35*vn(vec2(q.x*30.,q.y*2.5)); gl=wd*(1.-.35*pl); gl+=vec3(.4)*smoothstep(.035,.02,length(vec2(q.x-o.y+.13,q.y-1.02))); surf=mix(surf,mix(rev,gl,in_),w0); }
        else if(kd>1.5&&kd<2.5){ float sl=fract(q.y/.115); vec3 mc=mix(vec3(.42,.43,.44),mix(vec3(.3,.16,.09),vec3(.12,.18,.24),step(.5,r2)),step(.4,r)); float kk=1.-smoothstep(.03,.12,fp); gl=mc*(1.-.45*smoothstep(.75,1.,sl)*kk+.18*smoothstep(.3,.0,sl)*kk)*(.85+.25*vn(q*vec2(3.,.6))); surf=mix(surf,mix(rev,gl,in_),w0); }
        else {
          // vidrio: marco, cortina, cuarto con profundidad y reflejo del cielo
          float ww=o.y-o.x, hh=o.w-o.z; float b=min(min(q.x-o.x,o.y-q.x),min(q.y-o.z,o.w-q.y)); fr=1.-smoothstep(.045,.045+e,b); float mx=kd>2.5&&kd<3.5?mod(q.x-o.x,1.25)-.62:(kd>3.5?9.:(ww>1.25?abs(q.x-(o.x+o.y)*.5)-.0:9.)); fr=max(fr,1.-smoothstep(.022,.022+e,abs(mx))); if(kd<.5) fr=max(fr,1.-smoothstep(.02,.02+e,abs(q.y-o.z-hh*.7)));
          float D=kd>2.5&&kd<3.5?5.5:3.4; vec3 ro=vec3(q,0.), inv=1./max(abs(vt),vec3(1e-3)); vec3 rmn=vec3(-.3*step(kd,3.5),0.,0.), rmx=vec3(cw+.3*step(kd,3.5),2.75,D); vec3 tb=vec3(vt.x>0.?rmx.x-ro.x:ro.x-rmn.x,vt.y>0.?rmx.y-ro.y:ro.y-rmn.y,rmx.z)*inv; float tm=min(tb.x,min(tb.y,tb.z)); vec3 hp=ro+vt*tm; vec3 pc=mix(vec3(.75,.68,.56),mix(vec3(.5,.6,.62),vec3(.72,.5,.4),step(.5,r2)),step(.5,r)); vec3 room; if(tm==tb.z){ room=pc*.8; float f1=h2(vec2(floor(hp.x/1.1),r)); room=mix(room,vec3(.16,.09,.05)*(.8+.5*f1),step(hp.y,.45+f1*1.35)*step(.35,f1)); room=mix(room,vec3(.25,.33,.4)+f1*.3,bx(fract(hp.x/1.4),.3,.7,.01)*bx(hp.y,1.45,2.05,.01)*step(f1,.5)); if(kd>2.5&&kd<3.5){ float sh=step(.12,fract(hp.y/.42)); vec2 it=floor(vec2(hp.x/.16,hp.y/.42)); vec3 pr=.55+.45*cos(6.283*(h2(it+r)*.6+vec3(.0,.12,.3))); pr=mix(vec3(dot(pr,vec3(.33))),pr,.55)*(.55+.6*h2(it.yx+3.)); room=mix(vec3(.2),pr*.75,sh*step(.12,fract(hp.x/.16))*step(hp.y,2.1)); } } else if(tm==tb.y) room=vt.y>0.?vec3(.8):vec3(.24,.16,.1)*(.7+.4*step(.5,fract(hp.x*2.5))); else room=pc*.62; room*=1.15-hp.z/D*.55;
          float lit=step(kd>2.5&&kd<3.5?.12:.47,r); vec3 lc=mix(vec3(1.,.74,.42),vec3(.78,.88,1.),step(.84,r)); float lp=exp(-2.2*length(hp.xy-vec2(cw*.5,2.3))*.35); vec3 inside=room*(lit*uNight*lc*(.55+.75*lp)*1.25+(.05+.11*uDay)*(1.-.6*lit*uNight)+.006);
          float cv=fract(r*7.3); float cu=min(q.x-o.x,o.y-q.x)/ww; if(kd<.5&&cv>.28){ float cl=step(cu,(cv-.28)*.62); float fo=.72+.28*sin(q.x*46.+sin(q.y*2.)*.6); vec3 cc=mix(vec3(.86,.83,.76),mix(vec3(.6,.36,.28),vec3(.42,.5,.56),step(.5,r2)),step(.62,r2))*fo; inside=mix(inside,cc*(lit*uNight*lc*.6+.04+.3*uDay),cl); }
          vec3 R=reflect(Vv,Nw); float f=.045+.955*pow(1.-vt.z,5.); if(kd>3.5) f=.22+.78*pow(1.-vt.z,4.); R+=(vec3(vn(vWp.xz*.5+vWp.y),vn(vWp.yx*.6),vn(vWp.zy*.55))-.5)*.05; vec3 g=inside*(1.-f)+skyR(R)*f*(kd>3.5?mix(vec3(1.),wall*1.6,.5):vec3(1.)); if(kd>3.5&&q.y<.95) g=mix(g,skyR(R)*.35+wall*.1*uDay,.75);
          em=mix(g,vec3(0.),fr); vec3 dif=mix(vec3(0.),frC,fr); float kf=1.-smoothstep(.3,1.,fp); // de lejos se promedia
          float sel=w0*in_; vec3 far_=skyR(R)*.25+vec3(.012)+lit*uNight*lc*.42; gE=mix(vec3(0.),mix(far_,em,kf),sel); surf=mix(surf,mix(rev,dif,in_),w0);
          if(gf&&kd<.5&&sd>.3){ float by=min(abs(fract(c.x/.115)-.5)*.115, abs(fract(c.y/.52)-.5)*.52); float bars=(1.-smoothstep(.008,.008+e*.5,by))*w0*(1.-smoothstep(.02,.07,fp)); surf=mix(surf,vec3(.03),bars); gE*=1.-bars; }
        }
      }
      diffuseColor.rgb=surf;
    } else if(W>-1.5){ vec2 u=vP2; float g=vn(u*.35)*.5+vn(u*2.1)*.3+vn(u*11.)*.2; float jn=1.-smoothstep(.02,.02+fp,min(abs(fract(u.x/3.6)-.5),abs(fract(u.y/3.6)-.5))*3.6); diffuseColor.rgb*=(.7+.6*g)*(1.-.18*jn*(1.-smoothstep(.1,.4,fp))); }
    else if(W>-2.5){ diffuseColor.rgb*=.76+.2*vn(vP2*2.6)+.16*vn(vP2*vec2(.5,.13)+vWp.xz*.05); }
    else if(W>-3.5){ vec2 u=vP2/vec2(.24,.36); float rw=fract(u.y); float cl=sin(fract(u.x)*3.1416); float kk=1.-smoothstep(.05,.2,fp); diffuseColor.rgb*=mix(.9,(.45+.62*cl)*(.72+.4*rw)*(.8+.4*h2(floor(u))),kk); }
    else if(W>-4.5){ float g=bx(vP2.x,.2,L-.2,.02)*bx(vP2.y,.14,HT-.14,.02); float tx=step(.45,h2(floor(vec2(vP2.x/.22,3.))+mod(L*31.,50.)))*bx(fract(vP2.x/.22),.12,.88,.05)*bx(vP2.y,HT*.3,HT*.7,.03); vec3 k=diffuseColor.rgb; float lum=dot(k,vec3(.3,.6,.1)); vec3 t=lum>.45?vec3(.08):vec3(.95); k=mix(k*.7,mix(k,t,tx*step(1.2,L)),g); diffuseColor.rgb=k; gE=k*uNight*.95; }
    else if(W>-5.5){ float P=.12*exp2(max(0.,ceil(log2(max(fp,1e-4)/.03)))); float b=abs(fract(vP2.x/P)-.5)*P; float rl=max(step(HT-max(.06,fp*1.2),vP2.y),step(vP2.y,.05)); float a=max(rl,1.-step(.011*sqrt(P/.12)+fp*.38,b)); if(a<.5) discard; }
    else if(W>-6.5){ diffuseColor.rgb*=.85+.2*vn(vP2*6.); }
    else if(W>-7.5){ // piedra inca: bloques irregulares muy ajustados
      vec2 u=vP2/vec2(.62,.4); u.y+=.22*vn(vec2(u.x*.9,3.)); float rw=floor(u.y); u.x=u.x*(.8+.5*h2(vec2(rw,4.)))+h2(vec2(rw,9.))*7.; vec2 i=vec2(floor(u.x),rw),f=fract(u); float sk=.12*(h2(i)-.5); f.x+=sk*(f.y-.5); float kk=1.-smoothstep(.05,.2,fp); float jn=min(min(f.x,1.-f.x)*.62,min(f.y,1.-f.y)*.4); float j=smoothstep(.004,.026,jn); float r=h2(i+3.); vec3 q=diffuseColor.rgb*(.74+.42*r)*(.82+.3*vn(vP2*14.)); q=mix(q,q*vec3(.8,.86,.68),smoothstep(.5,.8,vn(vP2*1.7+vWp.xz*.3))*.55); diffuseColor.rgb=mix(diffuseColor.rgb*.9,q*mix(.32,1.,j)*(.9+.14*smoothstep(0.,.09,jn)),kk); }
    else if(W>-8.5){ // adobitos en técnica de librero
      vec2 u=vP2/vec2(.13,.27); float rw=floor(u.y); u.x+=h2(vec2(rw,2.))*5.; vec2 i=floor(u),f=fract(u); float kk=1.-smoothstep(.03,.12,fp); float j=smoothstep(.0,.16,min(f.x,1.-f.x))*smoothstep(.0,.12,min(f.y,1.-f.y)); float er=vn(vP2*.55+vWp.xz*.1)*.6+vn(vP2*2.3)*.4; vec3 q=diffuseColor.rgb*(.78+.34*h2(i+5.))*mix(.5,1.,j); vec2 pn=vP2/vec2(2.7,1.02); float pr=floor(pn.y); pn.x+=h2(vec2(pr,8.))*3.; vec2 pf=fract(pn); float pk=1.-smoothstep(.12,.5,fp); float pj=smoothstep(0.,.035,min(pf.x,1.-pf.x))*smoothstep(0.,.08,min(pf.y,1.-pf.y)); vec3 base=mix(diffuseColor.rgb*.88,q,kk*smoothstep(.7,.45,er)); base*=mix(1.,(.88+.2*h2(floor(pn)+3.))*mix(.6,1.,pj),pk); diffuseColor.rgb=base*(.8+.34*er); }
    else if(W>-9.5){ vec2 q=vWp.xz; float n=vn(q*.35)*.45+vn(q*2.1)*.3+vn(q*9.)*.25; diffuseColor.rgb*=.62+.7*n; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.16,.08),smoothstep(.66,.82,vn(q*.9+7.))*.4); }
    else if(W>-10.5){ float s=vn(vP2*vec2(26.,2.2))*.6+vn(vP2*vec2(70.,5.))*.4; float ly=fract(vP2.y/.55); diffuseColor.rgb*=(.55+.7*s)*(.72+.34*ly); }
    else if(W>-11.5){ vec3 R=reflect(Vv,Nw); float f=.08+.9*pow(1.-max(0.,-dot(Vv,Nw)),4.); vec2 g=abs(fract(vP2/vec2(L/max(1.,floor(L/.75+.5)),HT/max(1.,floor(HT/.9+.5))))-.5); float mu=smoothstep(.5-.035-fp,.5-.03,max(g.x,g.y)); float lit=step(.42,h2(floor(vWp.xz*.31)+floor(vWp.y*.2))); vec3 in_=vec3(.018,.02,.024)*uDay+lit*uNight*vec3(1.,.66,.32)*.55; gE=mix(in_*(1.-f)+skyR(R)*f,vec3(0.),mu); diffuseColor.rgb=mix(vec3(0.),diffuseColor.rgb,mu); }
    else if(W>-12.5){ // madera tallada: tableros y celosía
      vec2 c=vP2/vec2(.72,.9); vec2 i=floor(c),f=fract(c); float kk=1.-smoothstep(.04,.16,fp); float pn=bx(f.x,.12,.88,.02)*bx(f.y,.1,.9,.02); vec2 l=fract((vP2.x+vec2(vP2.y,-vP2.y))/.11); float lt=smoothstep(.2,.3,abs(l.x-.5))*smoothstep(.2,.3,abs(l.y-.5)); float up=step(.5,fract(i.y*.5)); vec3 q=diffuseColor.rgb*(.75+.4*vn(vP2*vec2(30.,3.))); q*=mix(1.18,mix(.8,.35+.55*lt,up),pn); diffuseColor.rgb=mix(diffuseColor.rgb*.82,q,kk); }
    else { // sillería regular
      vec2 u=vP2/vec2(.95,.46); float rw=floor(u.y); u.x+=mod(rw,2.)*.5; vec2 i=vec2(floor(u.x),rw),f=fract(u); float kk=1.-smoothstep(.05,.22,fp); float j=smoothstep(.0,.03,min(f.x,1.-f.x))*smoothstep(.0,.06,min(f.y,1.-f.y)); diffuseColor.rgb*=mix(.94,(.86+.2*h2(i+2.))*mix(.62,1.,j),kk)*(.86+.22*vn(vP2*5.)); }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=gE;');
};
bMat.customProgramCacheKey = () => 'bld4';

// Piezas de azotea por instancias
const G = {}, mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
function geos() { if (G.tank) return G; const j = (a) => { const P = [], N = [], I = []; let o = 0; for (const g of a) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + o); o += g.attributes.position.count; } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setIndex(I); return q; };
  G.tank = j([new THREE.CylinderGeometry(.58, .62, 1.15, 18).translate(0, 1.25, 0), new THREE.CylinderGeometry(.2, .58, .25, 18).translate(0, 1.95, 0), new THREE.CylinderGeometry(.21, .21, .1, 12).translate(0, 2.1, 0), new THREE.BoxGeometry(1.4, .68, 1.4).translate(0, .34, 0)]); G.box = j([new THREE.BoxGeometry(2.7, 2.35, 3.2).translate(0, 1.17, 0), new THREE.BoxGeometry(3.05, .16, 3.55).translate(0, 2.42, 0)]); G.ac = j([new THREE.BoxGeometry(1, .8, .8).translate(0, .55, 0), new THREE.CylinderGeometry(.32, .32, .06, 14).translate(0, .98, 0)]); const an = [new THREE.CylinderGeometry(.02, .025, 3.2, 5).translate(0, 1.6, 0)]; for (let i = 0; i < 5; i++) an.push(new THREE.BoxGeometry(.9 - i * .12, .02, .02).translate(0, 2.5 + i * .15, 0)); G.ant = j(an); const br = []; for (const x of [-.09, .09]) for (const z of [-.09, .09]) br.push(new THREE.CylinderGeometry(.009, .009, .9, 4).translate(x, .45, z)); G.bar = j(br);
  G.mTank = mat('#ffffff'); G.mBox = mat('#ffffff'); G.mAc = mat('#c9ccd0'); G.mAnt = mat('#8c9096'); G.mBar = mat('#5a3423'); G.set = new Set([G.tank, G.box, G.ac, G.ant, G.bar]); return G; }
export const isRoofGeo = g => !!G.set?.has(g);
const MK = { box: 'mBox', tank: 'mTank', ac: 'mAc', ant: 'mAnt', bar: 'mBar' };
export function roofMeshes(R) { const g = geos(); return R.map(({ k, m, c }) => { const im = new THREE.InstancedMesh(g[k], g[MK[k]], m.length / 16); im.instanceMatrix.array.set(m); if (c) im.instanceColor = new THREE.InstancedBufferAttribute(c, 3); im.castShadow = k !== 'ant' && k !== 'bar'; im.receiveShadow = true; im.renderOrder = 3; im.userData.far = k === 'box' ? 1e9 : k === 'tank' ? 420 : k === 'ac' ? 260 : 170; return im; }); }
export function meshOf(a) { const g = new THREE.BufferGeometry(), F = (k, v, n) => g.setAttribute(k, new THREE.BufferAttribute(v, n)); F('position', a.P, 3); F('normal', a.N, 3); F('color', a.C, 3); F('aW', a.A, 4); F('aS', a.S, 2); g.setIndex(new THREE.BufferAttribute(a.I, 1)); const m = new THREE.Mesh(g, bMat); m.castShadow = m.receiveShadow = true; m.renderOrder = 3; return m; }
