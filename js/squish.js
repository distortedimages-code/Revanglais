/* Squishies : matière molle en 3D (WebGL, sans bibliothèque).
   - forme : une fonction de distance (js/squishies.js), transformée en maillage au moment de jouer ;
   - matière : chaque sommet est relié à ses voisins, le volume est conservé, le doigt colle à la surface ;
   - peinture : calculée au pixel dans la position d'origine, donc elle s'étire avec la matière. */
(function (root) {
'use strict';
const VS = `attribute vec3 a,n,o,m;attribute vec2 k;attribute float e;uniform mat4 P,M;uniform float bord;varying vec3 w,N,p,q;varying vec2 v;varying float st;void main(){st=e;vec4 x=M*vec4(a+n*bord,1.);w=x.xyz;N=mat3(M)*n;p=o;q=m;v=k;gl_Position=P*x;}`;
const LIB = `precision highp float;uniform sampler2D Nz;varying vec3 w,N,p,q;varying vec2 v;varying float st;uniform mat4 M;uniform float time,ech,flash,nuit,passe;
const float PI=3.14159265;
float hash(vec3 a){a=fract(a*vec3(.1031,.1030,.0973));a+=dot(a,a.yxz+33.33);return fract((a.x+a.y)*a.z);}
vec3 hash3(vec3 a){a=fract(a*vec3(.1031,.1030,.0973));a+=dot(a,a.yxz+33.33);return fract((a.xxy+a.yxx)*a.zyx);}
/* le bruit des couleurs vient d'une petite image (une lecture au lieu de huit calculs) ; celui du relief, F, reste exact */
float noise(vec3 a){vec3 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);vec2 g=texture2D(Nz,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.).rg;return mix(g.r,g.g,f.z);}
float noiseF(vec3 a){vec3 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 a){return noise(a)*.5+noise(a*2.03+7.)*.26+noise(a*4.1+3.)*.14+noise(a*8.3)*.1;}
float fbmF(vec3 a){return noiseF(a)*.55+noiseF(a*2.03+7.)*.28+noiseF(a*4.1+3.)*.17;}
struct Mat{vec3 c;float lisse,gel,verni,gl;vec3 glc;vec3 lum;float bulles;};
float sm(float a,float b,float x){return smoothstep(a,b,x);}
float ellip(vec2 a,vec2 c,vec2 r,float s){return 1.-smoothstep(1.-s,1.+s,length((a-c)/r));}
/* visage kawaii : c centre, s taille */
void visage(inout Mat m,vec3 a,float av,vec2 c,float s){
 if(av<.05)return;vec2 b=(a.xy-c)/s;float f=sm(.05,.35,av);
 for(int i=0;i<2;i++){float d=i==0?-1.:1.;vec2 e=b-vec2(d*.34,0.);float y=ellip(e,vec2(0),vec2(.105,.135),.10)*f;m.c=mix(m.c,vec3(.018,.008,.02),y);m.lisse=mix(m.lisse,.95,y);m.verni=mix(m.verni,1.,y);m.gel*=1.-y;m.gl*=1.-y;float h=max(ellip(e,vec2(-.034,.052),vec2(.040,.046),.2),ellip(e,vec2(.036,-.05),vec2(.02,.022),.25))*f;m.c=mix(m.c,vec3(1.),h);m.lum+=h*.7;
  float j=ellip(e,vec2(d*.17,-.155),vec2(.115,.07),.45)*f;m.c=mix(m.c,vec3(1.,.20,.36),j*.62);}
 vec2 e=b-vec2(0.,-.055);float r=length(e-vec2(0.,.02));float bo=(1.-sm(.013,.030,abs(r-.075)))*step(e.y,.005)*f;m.c=mix(m.c,vec3(.10,.01,.04),bo);
}
`;
const MAIN = `
float lum3(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 env(vec3 r,float e){vec3 c=mix(vec3(.62,.50,.60),vec3(.98,.95,1.),sm(-.5,.9,r.y))*.42;vec2 d;
 d=abs(r.xy-vec2(-.40,.50))-vec2(.15,.20);float a=(1.-sm(-e,e,d.x))*(1.-sm(-e,e,d.y));float cr=1.-(1.-sm(.004,.012+e*.4,abs(r.x+.40)))*.8*(1.-sm(.05,.2,e));cr*=1.-(1.-sm(.004,.012+e*.4,abs(r.y-.50)))*.8*(1.-sm(.05,.2,e));c+=vec3(3.4,3.3,3.1)*a*cr*step(0.,r.z+.6);
 d=abs(r.xy-vec2(.70,.10))-vec2(.05,.42);c+=vec3(1.5,1.35,1.5)*(1.-sm(-e,e,d.x))*(1.-sm(-e,e,d.y));
 d=abs(r.xy-vec2(.05,-.78))-vec2(.42,.06);c+=vec3(1.3,.72,.95)*(1.-sm(-e*1.5,e*1.5,d.x))*(1.-sm(-e*1.5,e*1.5,d.y));return c;}
void main(){
 vec3 V=normalize(-w),n=normalize(N),n0=normalize(q); float fac=dot(n,V);
 #if defined(CROUTE) || defined(EMPREINTE)
 float bu=0.;if(passe>.5&&passe<1.5)discard;
 #else
 float bu=smoothstep(.05,.62,st);
 /* la bulle : d'abord la paroi du fond, puis la peau de devant, tendue et translucide */
 if(passe<.5){if(st>.05&&fac>0.)discard;}else if(passe<1.5&&(st<=.05||fac<=0.))discard;
 #endif
 if(dot(n,V)<0.)n=normalize(n-V*dot(n,V)*1.02);float av=v.y,ep=v.x;
 mat3 R=mat3(M)/ech;
 Mat m;m.c=vec3(1.);m.lisse=.35;m.gel=0.;m.verni=.25;m.gl=0.;m.glc=vec3(1.);m.lum=vec3(0.);m.bulles=0.;peint(m,p,n0);
 float hcr=0.;vec3 pid=vec3(.5);
 #ifdef CROUTE
 /* plaques de croûte : le bord de chaque plaque s'ouvre sur la mie, et les plaques se soulèvent de travers */
 float cr=clamp(st,0.,1.);if(cr>.01){vec3 g=p*GRAIN,i0=floor(g-.5);float d1=9.,d2=9.;for(int k=0;k<8;k++){float K=float(k);vec3 c=i0+vec3(mod(K,2.),mod(floor(K*.5),2.),floor(K*.25)),h3=hash3(c+3.),o3=c+.5+(h3-.5)*.75-g;float dd=dot(o3,o3);if(dd<d1){d2=d1;d1=dd;pid=h3;}else if(dd<d2)d2=dd;}
  float ff=sqrt(d2)-sqrt(d1),la=.03+cr*.24,li=(1.-sm(la*.45,la,ff))*sm(.02,.22,cr);m.c*=1.+(pid.x-.5)*.26*cr;m.c=mix(m.c,MIE*(.72+.35*noise(p*26.)),li);m.lisse*=1.-li*.8;m.verni*=1.-li;m.gel*=1.-li;m.lum*=1.-li;hcr=-li*cr*.045+(pid.y-.5)*.05*cr;}
 #endif
 /* la pente du relief se lit d'un pixel à l'autre : une seule évaluation au lieu de quatre */
 #ifdef PENTE
 float h=relief(p)+hcr;vec3 px=dFdx(p),py=dFdy(p),r1=cross(py,n0),r2=cross(n0,px);float de=dot(px,r1);vec3 g=(dFdx(h)*r1+dFdy(h)*r2)*sign(de)/max(abs(de),1e-9);
 #else
 float e=.007,h=relief(p);vec3 g=vec3(relief(p+vec3(e,0,0))-h,relief(p+vec3(0,e,0))-h,relief(p+vec3(0,0,e))-h)/e;g-=n0*dot(g,n0);
 #endif
float lg=length(g);g*=min(1.,1.6/max(lg,.001));n=normalize(n-R*g+(pid-.5)*.30*min(1.,abs(hcr)*60.));if(dot(n,V)<.04)n=normalize(n+V*(.04-dot(n,V)));
 vec3 L=normalize(vec3(-.55,.80,.75)),L2=normalize(vec3(.95,-.05,.35));float ao=mix(.42,1.,av);
 #ifdef EMPREINTE
 ao*=1.-.42*clamp(st,0.,1.);m.c*=mix(vec3(1.),vec3(.90,.77,.84),clamp(st,0.,1.));
 #endif

 vec3 al=pow(m.c,vec3(2.2));float w0=.18+.34*m.gel,dl=max((dot(n,L)+w0)/(1.+w0),0.),dr=max((dot(n,L2)+.4)/1.4,0.);
 vec3 am=mix(vec3(.40,.24,.34),vec3(.62,.62,.74),n.y*.5+.5)*ao;
 vec3 c=al*(vec3(1.42,1.34,1.24)*dl*mix(ao,1.,.45)+vec3(.30,.20,.34)*dr*ao+am);
 /* la lumière traverse les bords fins */
 float mince=exp(-ep*2.6);vec3 sat=pow(max(al,vec3(.0008)),vec3(.62));c+=sat*mince*(.16+.55*m.gel)*(.35+.65*max(dot(n,normalize(vec3(.35,-.75,.45))),0.));
 if(m.gel>.01){ /* gelée : sombre au cœur, elle s'éclaire du côté opposé à la lampe */
  float tr=.5+.5*dot(n,normalize(vec3(.50,-.80,.20)));vec3 prof=pow(max(al,vec3(.0008)),vec3(1.18))*.80,clair=pow(max(al,vec3(.002)),vec3(.70))*1.55;
  vec3 je=mix(prof,clair,clamp(tr*tr*(.45+.75*exp(-ep*.7))+mince*.55,0.,1.));c=mix(c,je*(.60+.5*dl)+al*am*.35,m.gel*.82);
 }
 #ifdef LEGER
 const int COUCHES=2;
 #else
 const int COUCHES=3;
 #endif
 vec3 dv=refract(-V,n,.75),di=vec3(dot(dv,R[0]),dot(dv,R[1]),dot(dv,R[2]));
 if(m.bulles>.01)for(int i=0;i<2;i++){float f=float(i);vec3 b=(p+di*(.12+.2*f))*(5.2-f*1.4)+f*9.;vec3 id=floor(b),r3=hash3(id);vec3 o=fract(b)-.5-(r3-.5)*.5;float r=.10+.16*r3.x;vec3 pr=o-di*dot(o,di);float d=length(pr)/r;if(r3.y>.45){float a=1.-sm(.9,1.,d);c+=m.bulles*a*(sm(.55,1.,d)*sat*.9+vec3(1.)*(1.-sm(.0,.3,length(pr/r-R[1]*0.-vec3(-.3,.4,0.))))*.9);}}
 /* paillettes : des écailles à plusieurs profondeurs, qui s'allument une à une quand on tourne */
 if(m.gl>.01)for(int i=0;i<COUCHES;i++){float f=float(i),pf=m.gel>.3?.03+.16*f:.014*f;vec3 b=(p+di*pf)*(21.-f*3.4)+f*17.3;vec3 id=floor(b),r3=hash3(id);vec3 o=fract(b)-.5-(r3-.5)*.62;float d=length(o-di*dot(o,di)*.8),a=(1.-sm(.13,.20+.12*r3.z,d))*step(1.-min(1.,m.gl*.98),r3.x);if(a<.004)continue;vec3 jn=normalize(n*.75+(hash3(id+5.)-.5)*2.1);float s=pow(max(dot(reflect(-V,jn),L),0.),26.)+pow(max(dot(reflect(-V,jn),L2),0.),30.)*.8+pow(max(dot(jn,V),0.),40.)*.35;
  vec3 ir=.55+.45*cos(6.283*(r3.y+dot(jn,V)*.9+vec3(0.,.33,.67)));vec3 gc=mix(m.glc,m.glc*ir*1.7,.42);c=mix(c,gc*(.42+.35*dl),a*.62*exp(-pf*1.1));c+=gc*s*a*3.4*exp(-pf*1.0);}
 float ro=mix(.75,.03,m.lisse),fr=pow(1.-max(dot(n,V),0.),4.);vec3 Rf=reflect(-V,n);
 vec3 sp=env(Rf,.03+ro*.65);c+=sp*mix(.03,.17,m.verni*m.verni)*(1.-ro*.65)+sp*fr*(.10+.50*m.verni)*ao;
 float hl=pow(max(dot(normalize(L+V),n),0.),mix(14.,260.,m.lisse*m.lisse));c+=vec3(1.,.98,.95)*hl*mix(.05,.95,m.verni);
 if(bu>.001){ /* peau étirée : le pigment s'éclaircit, les reflets se durcissent */ vec3 peau=mix(sat,vec3(1.),.22);float bord=pow(1.-abs(fac),2.2);c=mix(c,peau*(.50+.62*dl)+peau*bord*.45,bu*.74)+vec3(1.,.99,.97)*(env(Rf,.035)*.13+pow(max(dot(normalize(L+V),n),0.),220.)*.8)*bu;}
 c+=m.lum;float Al=1.;
 #ifdef LIQUIDE
 if(verre>.004){vec4 li=liquide(p,di,R,V,L);vec3 rfl=sp*mix(.03,.17,m.verni*m.verni)*(1.-ro*.65)+sp*fr*(.10+.50*m.verni)+vec3(1.,.98,.95)*hl*mix(.05,.95,m.verni);float bo=pow(1.-max(dot(n,V),0.),2.6),fv=bo*.55*(1.-li.a);/* le voile d'un reflet ne compte que là où il brille */vec3 rv=max(rfl-.10,0.)*1.15;float at=clamp(li.a+fv+lum3(rv)*.55*(1.-li.a)+.10*(1.-li.a),0.,1.);vec3 cv=(li.rgb*li.a+rv+vec3(1.,.97,1.)*(fv*.85+.09*(1.-li.a)))/max(at,.02);c=mix(c,cv,verre);Al=mix(1.,at,verre);}
 #endif
 c=mix(c,c*vec3(.72,.70,1.12)+vec3(.02,.0,.06),nuit*.7);
 c=c/(1.+max(max(c.r,c.g),c.b)*.24);c=pow(max(c*1.10,0.),vec3(1./2.2));c=mix(c,vec3(1.),flash);float A=passe<.5?mix(1.,.42,bu):mix(1.,clamp(.30+.55*pow(1.-abs(fac),2.),0.,1.),bu);A=max(A,clamp((lum3(c)-.93)*8.,0.,1.)*bu);A*=Al;if(passe>1.5)A*=.45;gl_FragColor=vec4(c*A,A);
}`;
/* capsule du distributeur */
const CVS = `attribute vec3 a;uniform mat4 P,M;varying vec3 w,N,p;void main(){vec4 x=M*vec4(a,1.);w=x.xyz;p=a;N=mat3(M)*vec3(a.x,a.y<-.001||a.y>.001?a.y:0.,a.z);gl_Position=P*x;}`;
const CFS = `precision highp float;varying vec3 w,N,p;uniform vec3 coul;uniform float alpha,haut,dos;float sm(float a,float b,float x){return smoothstep(a,b,x);}
void main(){vec3 V=normalize(-w),n=normalize(N);if(dos>.5)n=-n;if(dot(n,V)<0.)n=normalize(n-V*dot(n,V)*1.05);float an=atan(p.x,p.z),y=abs(p.y),cr=1.-sm(.10,.115,y);float st=sin(an*30.);n=normalize(n+cr*.45*cos(an*30.)*vec3(cos(an),0.,-sin(an)));
 vec3 L=normalize(vec3(-.55,.80,.75));float dl=max((dot(n,L)+.3)/1.3,0.);vec3 al=pow(coul,vec3(2.2));vec3 c;float a=1.,fr=pow(1.-max(dot(n,V),0.),3.);
 /* étoiles moulées dans le plastique : elles montrent que ça tourne */
 float z=an*5./6.2832;vec2 e=vec2((fract(z)-.5)*1.256*max(cos(asin(clamp(y,0.,1.))),.2),y-.46);float t=atan(e.x,e.y),r=length(e);float et=1.-sm(.0,.012,r-.115*(1.+.28*cos(t*5.)));
 if(haut>.5){c=al*(.45+.8*dl)+al*fr*1.2;a=mix(.30,.88,fr);a=mix(a,.92,cr);c=mix(c,vec3(1.)*(.55+.6*dl),et*.75);a=mix(a,.80,et);if(dos>.5){a*=.55;}}
 else{c=mix(al,vec3(.93,.90,.95),.0)*(.42+.95*dl)+al*fr*.5;c=mix(c,vec3(.95)*(.4+.75*dl),et*.85);if(dos>.5)c*=.42;}
 vec3 R=reflect(-V,n);vec2 d=abs(R.xy-vec2(-.40,.50))-vec2(.17,.22);float b=(1.-sm(-.02,.02,d.x))*(1.-sm(-.02,.02,d.y));b*=1.-(1.-sm(.006,.016,abs(R.x+.40)))*.8;b*=1.-(1.-sm(.006,.016,abs(R.y-.50)))*.8;d=abs(R.xy-vec2(.72,.05))-vec2(.045,.42);float b2=(1.-sm(-.03,.03,d.x))*(1.-sm(-.03,.03,d.y));float s=(b*1.1+b2*.55)*(dos>.5?.25:1.)*(1.-cr*.9);c+=vec3(1.)*s;a=min(1.,a+s*.8);
 c=c/(1.+c*.22);c=pow(max(c,0.),vec3(1./2.2));gl_FragColor=vec4(c*a*alpha,a*alpha);}`;

const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, F = 1 / Math.tan(.33), CAM = 5.2;
let X = null;
function contexte() {
  if (X && X.gl && !X.gl.isContextLost() && (X.leger === QUAL.leger || X.actif)) return X; if (X) { X.cv.remove(); const x = X.gl && X.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: !QUAL.leger, depth: true }); if (!gl) return null;
  X = { cv, gl, leger: QUAL.leger, actif: 0, progs: {}, caps: null, pente: !!gl.getExtension('OES_standard_derivatives') };
  { const n = 256, r = new Uint8Array(n * n), b = new Uint8Array(n * n * 4); let g = 12345; for (let i = 0; i < n * n; i++) { g = Math.imul(g ^ g >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; r[i] = g >>> 24; } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; b[i * 4] = r[i]; b[i * 4 + 1] = r[((y + 17) % n) * n + (x + 37) % n]; b[i * 4 + 3] = 255; } gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); } return X;
}
function programme(gl, vs, fs, attr, unif) {
  /* la compilation est lancée sans attendre le résultat ; « u » n'est lu qu'au premier dessin */
  const s = (t, c) => { const q = gl.createShader(t); gl.shaderSource(q, c); gl.compileShader(q); return q; }, p = gl.createProgram(), a = s(gl.VERTEX_SHADER, vs), b = s(gl.FRAGMENT_SHADER, fs); let u = null;
  gl.attachShader(p, a); gl.attachShader(p, b); attr.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); return { p, get u() { if (!u) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(a) || gl.getShaderInfoLog(b) || gl.getProgramInfoLog(p)); u = {}; for (const k of unif) u[k] = gl.getUniformLocation(p, k); } return u; } };
}
const peinture = d => { const C = contexte(), k = d.id + (QUAL.leger ? 1 : 0); return C.progs[k] || (C.progs[k] = programme(C.gl, VS, (C.pente ? '#extension GL_OES_standard_derivatives : enable\n#define PENTE\n' : '') + (QUAL.leger ? '#define LEGER\n' : '') + LIB + (d.relief || 'float relief(vec3 p){return 0.;}').replace(/\b(noise|fbm)\(/g, '$1F(') + '\n' + (d.liq ? '#define LIQUIDE\n' : '') + (d.mou && d.mou.moule && !d.mou.croute ? '#define EMPREINTE\n' : '') + (d.mou && d.mou.croute ? `#define CROUTE\n#define GRAIN ${(d.grain || 6.5).toFixed(2)}\n#define MIE vec3(${(d.mie || [1, .9, .7]).map(x => x.toFixed(3)).join()})\n` : '') + (d.liq ? 'float verre=0.;uniform vec3 Up;uniform vec4 Niv;uniform vec3 Flux;\n' + d.liq.cuve + '\n' : '') + d.peint + (d.liq ? MAIN.replace('void main(){', () => '#define NBU ' + (QUAL.leger ? 7 : root.LIQUIDE.NB) + '\n' + root.LIQUIDE.glsl(d).replace('float verre=0.;', '') + 'void main(){') : MAIN), ['a', 'n', 'o', 'm', 'k', 'e'], ['P', 'M', 'time', 'ech', 'flash', 'nuit', 'passe', 'bord', 'Up', 'Niv', 'Flux', 'Bu', 'Ic', 'Im'])); };

/* ---------- de la fonction de distance au maillage (surface nets), avec normales, épaisseur et creux ---------- */
const MAILLES = {}, min6 = (f, b, u, v) => Math.min(f(b, u, v), f(-b, u, v), f(u, b, v), f(u, -b, v), f(u, v, b), f(u, v, -b));
/* le maillage se calcule d'un coup si on en a besoin tout de suite, ou par tranches de quelques millisecondes quand on a le temps */
function maille(d) { if (MAILLES[d.id]) return MAILLES[d.id]; const t = tisse(d); let r; do r = t.next(); while (!r.done); return r.value; }
async function doucement(d) { const t = tisse(d); while (!MAILLES[d.id]) { const a = performance.now(); do if (t.next().done) return; while (performance.now() - a < 5); await new Promise(r => setTimeout(r, 10)); } }
function* tisse(d) {
  const f = d.f; let B0 = d.boite || 1.12;
  /* la boîte de calcul s'agrandit jusqu'à contenir toute la forme */
  bo: for (;;) { for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) { const u = (i / 12 - 1) * B0, v = (j / 12 - 1) * B0; if (min6(f, B0 * .97, u, v) < 0) { B0 *= 1.07; continue bo; } } break; } const B = B0, n = d.fin || 46, h = 2 * B / n, m = n + 1, V = new Float32Array(m * m * m); let i = 0;
  for (let z = 0; z < m; z++, yield) for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) V[i++] = f(x * h - B, y * h - B, z * h - B);
  const num = new Int32Array(m * m * m).fill(-1), pos = []; const at = (x, y, z) => x + m * (y + m * z);
  for (let z = 0; z < n; z++, yield) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let c = 0, sx = 0, sy = 0, sz = 0, neg = 0; const g = []; for (let k = 0; k < 8; k++) { const v = V[at(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))]; g.push(v); if (v < 0) neg++; } if (!neg || neg === 8) continue;
    for (let a = 0; a < 8; a++) for (let b = 1; b < 8; b <<= 1) { if (a & b) continue; const u = g[a], w = g[a | b]; if (u < 0 === w < 0) continue; const t = u / (u - w); sx += (a & 1) + (b === 1 ? t : 0); sy += (a >> 1 & 1) + (b === 2 ? t : 0); sz += (a >> 2) + (b === 4 ? t : 0); c++; }
    num[at(x, y, z)] = pos.length / 3; pos.push((x + sx / c) * h - B, (y + sy / c) * h - B, (z + sz / c) * h - B);
  }
  const ix = []; for (let z = 1; z < n; z++, yield) for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) { const v0 = V[at(x, y, z)] < 0;
    for (let a = 0; a < 3; a++) { const v1 = V[a === 0 ? at(x + 1, y, z) : a === 1 ? at(x, y + 1, z) : at(x, y, z + 1)] < 0; if (v0 === v1) continue; const q = a === 0 ? [at(x, y - 1, z - 1), at(x, y, z - 1), at(x, y, z), at(x, y - 1, z)] : a === 1 ? [at(x - 1, y, z - 1), at(x - 1, y, z), at(x, y, z), at(x, y, z - 1)] : [at(x - 1, y - 1, z), at(x, y - 1, z), at(x, y, z), at(x - 1, y, z)]; const [A, C, D, E] = q.map(k => num[k]); if (A < 0 || C < 0 || D < 0 || E < 0) continue; v0 ? ix.push(A, C, D, A, D, E) : ix.push(A, D, C, A, E, D); } }
  const N = pos.length / 3, r = new Float32Array(pos), no = new Float32Array(N * 3), at2 = new Float32Array(N * 2), e = .004;
  const grad = (x, y, z) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l, l / (2 * e)]; };
  for (let k = 0; k < N; k++) { if (k % 100 === 99) yield; let x = r[k * 3], y = r[k * 3 + 1], z = r[k * 3 + 2]; for (let t = 0; t < 2; t++) { const v = f(x, y, z), g = grad(x, y, z), s = clamp(v / Math.max(g[3], .5), -h * .5, h * .5); x -= g[0] * s; y -= g[1] * s; z -= g[2] * s; } r[k * 3] = x; r[k * 3 + 1] = y; r[k * 3 + 2] = z; const g = grad(x, y, z); no[k * 3] = g[0]; no[k * 3 + 1] = g[1]; no[k * 3 + 2] = g[2];
    let ep = 0; for (const t of [.12, .28, .5, .8]) ep += clamp(-f(x - g[0] * t, y - g[1] * t, z - g[2] * t) / t, 0, 1) * t; let av = 0; for (const t of [.06, .14, .28]) av += clamp(f(x + g[0] * t, y + g[1] * t, z + g[2] * t) / t, 0, 1) / 3; at2[k * 2] = ep; at2[k * 2 + 1] = av; }
  yield; /* voisins de chaque sommet */
  const vs = Array.from({ length: N }, () => new Set()); for (let k = 0; k < ix.length; k += 3) { const [a, b, c] = [ix[k], ix[k + 1], ix[k + 2]]; vs[a].add(b).add(c); vs[b].add(a).add(c); vs[c].add(a).add(b); } yield; const deb = new Int32Array(N + 1), vo = []; for (let k = 0; k < N; k++) { deb[k] = vo.length; for (const j of vs[k]) vo.push(j); } deb[N] = vo.length;
  let ray = 0; for (let k = 0; k < N * 3; k += 3) ray = Math.max(ray, Math.hypot(r[k], r[k + 1])); return MAILLES[d.id] = { N, r, no, at2, ix: new Uint16Array(ix), deb, vo: new Uint16Array(vo), ray };
}

/* demi-coque de capsule, avec sa bague */
function coque() { const v = [], ix = [], NA = 60, NB = 16; for (let j = 0; j <= NB + 1; j++) { const b = j < 2 ? 0 : (j - 1) / NB * Math.PI / 2, r = Math.cos(b), y = j === 0 ? 0 : j === 1 ? .11 : .11 + Math.sin(b) * .93, R = j < 2 ? 1.035 : r; for (let i = 0; i <= NA; i++) { const a = i / NA * 6.28318; v.push(Math.sin(a) * R, y, Math.cos(a) * R); } } for (let j = 0; j <= NB; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } return { v: new Float32Array(v), ix: new Uint16Array(ix) }; }

const RX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; }, RY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; };
const m3 = (a, b) => { const o = new Array(9).fill(0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) o[j * 3 + i] += a[k * 3 + i] * b[j * 3 + k]; return o; };
const tour = (x, y, z) => { const a = Math.hypot(x, y, z); if (a < 1e-7) return [1, 0, 0, 0, 1, 0, 0, 0, 1]; x /= a; y /= a; z /= a; const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c]; };
const app = (R, v) => [R[0] * v[0] + R[3] * v[1] + R[6] * v[2], R[1] * v[0] + R[4] * v[1] + R[7] * v[2], R[2] * v[0] + R[5] * v[1] + R[8] * v[2]], inv = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
function ortho(R) { const n = (i, d) => { for (let k = 0; k < 3; k++) R[i + k] /= d; }; n(0, Math.hypot(R[0], R[1], R[2])); const d = R[0] * R[3] + R[1] * R[4] + R[2] * R[5]; for (let k = 0; k < 3; k++) R[3 + k] -= d * R[k]; n(3, Math.hypot(R[3], R[4], R[5])); R[6] = R[1] * R[5] - R[2] * R[4]; R[7] = R[2] * R[3] - R[0] * R[5]; R[8] = R[0] * R[4] - R[1] * R[3]; }
/* inverse d'une matrice 3 × 3 symétrique */
function inv3(G) { const [a, b, c, d, e, f] = [G[0], G[1], G[2], G[4], G[5], G[8]], A = d * f - e * e, B = c * e - b * f, C = b * e - c * d, D = a * A + b * B + c * C || 1; return [A / D, B / D, C / D, B / D, (a * f - c * c) / D, (b * c - a * e) / D, C / D, (b * c - a * e) / D, (a * d - b * b) / D]; }

/* ---------- le corps mou ---------- */
function corps(d) {
  const Q = maille(d), { N, r, no, ix, deb, vo } = Q, D = new Float32Array(N * 3), v = new Float32Array(N * 3), L = new Float32Array(N * 3), p = new Float32Array(N * 3), nm = new Float32Array(N * 3), nm0 = new Float32Array(N * 3), nn = new Float32Array(N * 3);
  const mou = Object.assign({ raideur: 70, frein: 3.2, onde: 2600, G: 190, Gf: 6.5, long: 1.9, doigt: .30 }, d.mou), B = { Q, p, nn, R: m3(RX(d.vue ? d.vue[0] : .12), RY(d.vue ? d.vue[1] : -.25)), w: [0, 0, 0], G: [1, 0, 0, 0, 1, 0, 0, 0, 1], Gv: new Array(9).fill(0), o: [0, 0, 0], ov: [0, 0, 0], prises: [], V0: 0, aire: 1, mou, tension: 0, vitesse: 0 };
  function normales() { nm.fill(0); let V = 0, A = 0; for (let k = 0; k < ix.length; k += 3) { const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3, ax = p[a], ay = p[a + 1], az = p[a + 2], ux = p[b] - ax, uy = p[b + 1] - ay, uz = p[b + 2] - az, wx = p[c] - ax, wy = p[c + 1] - ay, wz = p[c + 2] - az, x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; nm[a] += x; nm[a + 1] += y; nm[a + 2] += z; nm[b] += x; nm[b + 1] += y; nm[b + 2] += z; nm[c] += x; nm[c + 1] += y; nm[c + 2] += z; V += ax * x + ay * y + az * z; A += Math.sqrt(x * x + y * y + z * z); } for (let k = 0; k < N * 3; k += 3) { const l = 1 / (Math.sqrt(nm[k] * nm[k] + nm[k + 1] * nm[k + 1] + nm[k + 2] * nm[k + 2]) || 1); nm[k] *= l; nm[k + 1] *= l; nm[k + 2] *= l; } B.V = V / 6; B.aire = A / 2; }
  p.set(r); normales(); nm0.set(nm); B.V0 = B.Vr = B.V; const sens = B.V < 0 ? -1 : 1; B.sens = sens;
  /* ce que le doigt attrape : un poids par sommet autour du point touché */
  B.prend = (k, id) => { const x = r[k * 3], y = r[k * 3 + 1], z = r[k * 3 + 2], w = new Float32Array(N), s = 2 * mou.doigt * mou.doigt; for (let i = 0; i < N; i++) { const a = r[i * 3] - x, b = r[i * 3 + 1] - y, c = r[i * 3 + 2] - z, t = (a * a + b * b + c * c) / s; w[i] = t < 7 ? Math.exp(-t * t * .55 - t * .45) : 0; } const g = { id, k, w, D: [0, 0, 0], but: [0, 0, 0], creux: 0, t: 0, r: [x, y, z] }; if (mou.moule) { /* on repart de la forme déjà modelée */ g.D = [D[k * 3], D[k * 3 + 1], D[k * 3 + 2]]; g.D0 = g.D.slice(); g.B = D.slice(); } B.prises.push(g); return g; };
  /* presser longtemps : la matière est chassée ailleurs et gonfle en bulle. k : le sommet où elle sort. */
  const bu = B.bu = { a: 0, v: 0, but: 0, L: null, S: new Float32Array(N), T: 0 };
  B.gonfle = k => { const s = [r[k * 3], r[k * 3 + 1], r[k * 3 + 2]], n = [no[k * 3], no[k * 3 + 1], no[k * 3 + 2]], R0 = B.large(k), L = []; for (let i = 0; i < N; i++) { const d = [r[i * 3] - s[0], r[i * 3 + 1] - s[1], r[i * 3 + 2] - s[2]], l = Math.hypot(...d); if (l > R0 ) continue; const f = Math.max(0, Math.min(1, (no[i * 3] * n[0] + no[i * 3 + 1] * n[1] + no[i * 3 + 2] * n[2] + .25) / .5)); if (!f) continue; const h = d[0] * n[0] + d[1] * n[1] + d[2] * n[2], t = [d[0] - n[0] * h, d[1] - n[1] * h, d[2] - n[2] * h], q = Math.hypot(...t) || 1; L.push([i, l / R0, t[0] / q, t[1] / q, t[2] / q, f * f * (3 - 2 * f)]); } Object.assign(bu, { L, k, n, R0, but: 1 }); if (bu.a < 0) bu.a = 0; };
  B.large = k => Math.max(.32, Math.min(.50, .26 + .17 * Q.at2[k * 2]));
  /* presser longtemps un squishy à liquide : il s'arrondit comme un ballon. enfle : 0 repos, 1 prêt à éclater */
  B.enfle = 0; let BAL = null; const ballon = () => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9, m = 0; for (let i = 0; i < N * 3; i += 3) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); } const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.max(x1 - x0, y1 - y0) * .5 * .94; BAL = new Float32Array(N * 3); for (let i = 0; i < N * 3; i += 3) { const x = r[i] - cx, y = r[i + 1] - cy, z = r[i + 2], l = Math.hypot(x, y, z) || 1, k = .82 * Math.max(0, R / l - 1) + .06; BAL[i] = x * k; BAL[i + 1] = y * k * .8; BAL[i + 2] = z * k; } };
  const bosse = dt => {
    if (!bu.L) return false; const mt = bu.but > .5; bu.T += dt; if (mt) bu.but = Math.min(1.24, bu.but + .07 * dt); bu.v += ((bu.but - bu.a) * (mt ? 5.5 : 190) - bu.v * (mt ? 4 : 13)) * dt; bu.a = Math.max(-.12, Math.min(1.35, bu.a + bu.v * dt)); if (!mt && Math.abs(bu.a) < .012 && Math.abs(bu.v) < .12) { bu.a = 0; bu.L = null; bu.S.fill(0); return false; }
    const a = Math.max(0, bu.a), n = bu.n, k = bu.k * 3, R1 = bu.R0 * (.30 + .80 * a) * (1 + .022 * a * Math.sin(bu.T * 7)), C = [0, 1, 2].map(j => r[k + j] + D[k + j] + n[j] * R1 * (.10 + .62 * a)), fa = Math.min(1, a / .30), F = fa * fa * (3 - 2 * fa), mix = (u, v, t) => u + (v - u) * t;
    for (const [i, t, x, y, z, fn] of bu.L) { const th = t * 2.50, c = Math.cos(th) * R1, s = Math.sin(th) * R1, u = Math.min(1, Math.max(0, (1 - t) / .30)), w = u * u * (3 - 2 * u) * F * fn, j = i * 3, bx = r[j] + D[j], by = r[j + 1] + D[j + 1], bz = r[j + 2] + D[j + 2]; bu.P[j] = mix(bx, C[0] + n[0] * c + x * s, w) - bx; bu.P[j + 1] = mix(by, C[1] + n[1] * c + y * s, w) - by; bu.P[j + 2] = mix(bz, C[2] + n[2] * c + z * s, w) - bz; const e = Math.min(1, Math.max(0, (1 - t) / .52)); bu.S[i] = a * e * e * (3 - 2 * e) * fn; } return true;
  }; bu.P = new Float32Array(N * 3);
  /* mémoire de forme : M est la forme que la matière a prise. Elle suit la déformation pendant qu'on appuie (moule), puis revient à zéro (attend, puis retour). */
  const M = mou.moule ? new Float32Array(N * 3) : null, Gm = [0, 0, 0, 0, 0, 0, 0, 0, 0], lim = M && Float32Array.from({ length: N }, (_, i) => clamp(.62 * Q.at2[i * 2], .22, .64)); B.M = M; B.lim = lim; B.T0 = new Array(9).fill(0); B.repos = 9; B.craque = 0;
  const grainv = mou.croute ? Float32Array.from({ length: N }, () => Math.random()) : null;
  function memoire(dt) {
    B.repos = B.prises.length ? 0 : B.repos + dt; const flux = 1 - Math.exp(-dt * mou.moule), s0 = mou.seuil || 0, k = clamp((B.repos - mou.attend) / Math.max(.3, mou.attend * 1.6), 0, 1), oubli = B.prises.length ? 1 : Math.exp(-dt * mou.retour * k * k * (3 - 2 * k));
    if (B.prises.length) for (let j = 0; j < N * 3; j += 3) { const x = D[j] - M[j], y = D[j + 1] - M[j + 1], z = D[j + 2] - M[j + 2], e = Math.sqrt(x * x + y * y + z * z); if (e <= s0) continue; const q = flux * (1 - s0 / e); M[j] += x * q; M[j + 1] += y * q; M[j + 2] += z * q; const c = -(M[j] * no[j] + M[j + 1] * no[j + 1] + M[j + 2] * no[j + 2]) - lim[j / 3]; if (c > 0) { M[j] += no[j] * c; M[j + 1] += no[j + 1] * c; M[j + 2] += no[j + 2] * c; } }
    else if (oubli < 1) for (let j = 0; j < N * 3; j++) M[j] *= oubli;
    for (let i = 0; i < 9; i++) if (B.prises.length) Gm[i] += (B.T0[i] - Gm[i]) * flux; else Gm[i] *= oubli;
    if (mou.moule) B.V0 += (clamp(B.V / B.Vr, .55, 1.6) * B.Vr - B.V0) * Math.min(1, dt * 4);
  }
  B.pas = dt => {
    const n = 2, h = dt / n, { raideur, frein, onde, G: kG, Gf } = mou, G = B.G, traine = mou.traine === undefined ? 1 : mou.traine; let act = 0;
    /* rotation, avec de l'élan ; la matière traîne derrière */
    const w = B.w, dw = B.dw || [0, 0, 0]; if (w[0] || w[1] || w[2]) { B.R = m3(tour(w[0] * dt, w[1] * dt, w[2] * dt), B.R); ortho(B.R); }
    const a0 = inv(B.R, dw); if (Math.abs(a0[0]) + Math.abs(a0[1]) + Math.abs(a0[2]) > .002) for (let i = 0; i < N * 3; i += 3) { const x = r[i], y = r[i + 1], z = r[i + 2]; let q = .30 * Math.min(1.4, x * x + y * y + z * z); q *= traine; v[i] -= (a0[1] * z - a0[2] * y) * q; v[i + 1] -= (a0[2] * x - a0[0] * z) * q; v[i + 2] -= (a0[0] * y - a0[1] * x) * q; } B.dw = [0, 0, 0];
    /* déformation d'ensemble : on s'étire vers le doigt, on s'aplatit sous lui, et le volume se répartit */
    const T = [1, 0, 0, 0, 1, 0, 0, 0, 1], wv = inv(B.R, w), w2 = Math.min(140, wv[0] ** 2 + wv[1] ** 2 + wv[2] ** 2); const ajoute = (u, s) => { const l = Math.hypot(u[0], u[1], u[2]); if (l < 1e-4) return; const [x, y, z] = [u[0] / l, u[1] / l, u[2] / l], t = (1 / Math.sqrt(1 + s) - 1) * (mou.poisson === undefined ? 1 : mou.poisson), q = s - t; T[0] += t + q * x * x; T[4] += t + q * y * y; T[8] += t + q * z * z; T[1] += q * x * y; T[2] += q * x * z; T[5] += q * y * z; }; let tens = 0;
    for (const g of B.prises) { const l = Math.hypot(g.D[0], g.D[1], g.D[2]), c = g.creux * mou.plat; tens = Math.max(tens, l); if (c > .01) ajoute(inv(B.R, [0, 0, 1]), -Math.min(.62, c)); ajoute(g.lat || g.D, .12 * Math.hypot(...(g.lat || g.D))); } if (B.prises.length > 1) { const a = B.prises[0], b = B.prises[1], u = [0, 1, 2].map(i => a.r[i] + a.D[i] - b.r[i] - b.D[i]), u0 = Math.hypot(...[0, 1, 2].map(i => a.r[i] - b.r[i])); ajoute(u, clamp((Math.hypot(...u) - u0) * .5, -.55, 1.1)); } if (w2 > 9) ajoute(wv, -Math.min(.10, w2 * .0010)); T[3] = T[1]; T[6] = T[2]; T[7] = T[5]; if (M) { const id = [1, 0, 0, 0, 1, 0, 0, 0, 1], ga = mou.global === undefined ? .6 : mou.global; for (let i = 0; i < 9; i++) { const s = T[i] - id[i]; B.T0[i] = s * ga; T[i] = id[i] + s * (1 - ga) + Gm[i]; } }
    for (let s = 0; s < n; s++) for (let i = 0; i < 9; i++) { B.Gv[i] += ((T[i] - G[i]) * kG - B.Gv[i] * Gf) * h; G[i] += B.Gv[i] * h; } B.tension = tens;
    for (let i = 0; i < 9; i += 4) G[i] = clamp(G[i], .35, 2.6); const Gi = inv3(G);
    /* le corps suit un peu le doigt */
    const f = [0, 0, 0]; for (const g of B.prises) { const q = app(B.R, g.D); for (let i = 0; i < 2; i++) f[i] += q[i] * .20; } if (B.LQ && B.LQ.L) { const a = app(B.R, [0, 1, 0]); f[0] -= a[0] * B.LQ.L * .55; f[1] -= a[1] * B.LQ.L * .55; } for (let i = 0; i < 3; i++) { B.ov[i] += ((f[i] - B.o[i]) * 90 - B.ov[i] * 7) * dt; B.o[i] += B.ov[i] * dt; }
    for (const g of B.prises) { g.t += dt; const b = inv(B.R, g.but), t = [Gi[0] * b[0] + Gi[3] * b[1] + Gi[6] * b[2] - g.r[0], Gi[1] * b[0] + Gi[4] * b[1] + Gi[7] * b[2] - g.r[1], Gi[2] * b[0] + Gi[5] * b[1] + Gi[8] * b[2] - g.r[2]], l = Math.hypot(...t), k = l > .001 ? mou.long * Math.tanh(l / mou.long) / l : 1, e = 1 - Math.exp(-dt * 26); let dd = 0; for (let i = 0; i < 3; i++) { const a = (t[i] * k - g.D[i]) * e; g.D[i] += a; dd += a * a; } g.dep = Math.sqrt(dd); act = Math.max(act, g.dep / dt); } B.vitesse = act;
    const pr = clamp((B.V0 - B.V) * sens / B.aire * 30, -3, 3) * sens * (mou.vol === undefined ? 1 : mou.vol); if (M) for (let i = 0; i < N * 3; i++) D[i] -= M[i];
    for (let s = 0; s < n; s++) {
      for (let i = 0; i < N; i++) { let x = 0, y = 0, z = 0; const a = deb[i], b = deb[i + 1], q = 1 / (b - a); for (let k = a; k < b; k++) { const j = vo[k] * 3; x += D[j]; y += D[j + 1]; z += D[j + 2]; } const j = i * 3; if (b === a) { L[j] = L[j + 1] = L[j + 2] = 0; continue; } L[j] = x * q - D[j]; L[j + 1] = y * q - D[j + 1]; L[j + 2] = z * q - D[j + 2]; }
      const fr = Math.exp(-frein * h); for (let i = 0; i < N * 3; i++) { v[i] = (v[i] + (L[i] * onde - D[i] * raideur + nm[i] * pr * 9) * h) * fr; D[i] += v[i] * h + L[i] * mou.lisse; }
      for (const g of B.prises) { const w = g.w; for (let i = 0; i < N; i++) { const q = w[i]; if (q < .02) continue; const j = i * 3, e = q * .7; for (let c = 0; c < 3; c++) { const a = ((g.B ? g.B[j + c] + (g.D[c] - g.D0[c]) * q - M[j + c] : g.D[c] * q) - D[j + c]) * e; D[j + c] += a; v[j + c] = v[j + c] * (1 - e) + a / h * .10; } } }
    }
    if (M) { for (let i = 0; i < N * 3; i++) D[i] += M[i]; memoire(dt); }
    /* mousse et pâte : le fond du creux s'assombrit, on voit l'empreinte */
    if (M && !grainv) { const S = bu.S; for (let i = 0; i < N; i++) { const j = i * 3, c = clamp(-(D[j] * no[j] + D[j + 1] * no[j + 1] + D[j + 2] * no[j + 2]) * 1.9, 0, 1); S[i] += (c - S[i]) * .4; } }
    /* la croûte : elle se fend là où ça bouge trop, puis se ressoude toute seule */
    if (grainv) { const S = bu.S; let dc = 0; for (let i = 0; i < N; i++) { const j = i * 3, x = Math.sqrt(D[j] * D[j] + D[j + 1] * D[j + 1] + D[j + 2] * D[j + 2]), u = clamp((x + grainv[i] * .07 - .09) / .24, 0, 1), c = u * u * (3 - 2 * u); if (c > S[i]) { dc += c - S[i]; S[i] = c; } else if (B.repos > 1.4) S[i] = Math.max(c, S[i] - dt * (.16 + .10 * grainv[i])); } B.craque += dc / N; B.fendu = true; }
    const G2 = bosse(dt), E = bu.P; if (B.enfle > .002) { if (!BAL) ballon(); const k = B.enfle; for (let i = 0; i < N * 3; i++) E[i] = BAL[i] * k; bu.plein = true; } else if (!G2 && bu.plein) { E.fill(0); bu.plein = false; } if (G2) bu.plein = true; for (let i = 0; i < N * 3; i += 3) { const x = r[i] + D[i] + E[i], y = r[i + 1] + D[i + 1] + E[i + 1], z = r[i + 2] + D[i + 2] + E[i + 2]; p[i] = G[0] * x + G[3] * y + G[6] * z; p[i + 1] = G[1] * x + G[4] * y + G[7] * z; p[i + 2] = G[2] * x + G[5] * y + G[8] * z; } normales();
    for (let i = 0; i < N * 3; i++) nn[i] = nm[i] * sens + no[i] - nm0[i] * sens;
  };
  mou.lisse = mou.lisse || 0; mou.plat = mou.plat === undefined ? 1 : mou.plat; B.pas(.001); B.choc = (G, v2) => { for (let i = 0; i < 9; i++) B.Gv[i] += G[i] || 0; if (v2) for (let i = 0; i < 3; i++) B.ov[i] += v2[i]; }; B.v = v; B.D = D; return B;
}

/* ---------- la scène : un squishy, seul ou dans sa capsule ----------
   o.capsule : couleur [r,v,b] ; o.onSon(nom, valeur) ; o.onOuvert() ; o.onPaillettes(x, y, n) */
/* X ne répond plus : on repart d'un moteur neuf */
function jette() { if (!X) return; const x = X.gl && X.gl.getExtension('WEBGL_lose_context'); X.cv.remove(); X = null; if (x) x.loseContext(); }
function scene(canvas, id, o = {}) {
  const C = contexte(), d = root.SQUISHIES.find(s => s.id === id); if (!C || !d) return null; const { gl, cv } = C, g = canvas.getContext('2d', { desynchronized: false }), K = peinture(d); K.u; const B = corps(d), Q = B.Q, buf = [B.p, B.nn, Q.r, Q.no, Q.at2, B.bu.S].map((a, i) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, i < 2 || i === 5 ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b; }), ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Q.ix, gl.STATIC_DRAW);
  cv.className = 'gl'; cv.setAttribute('aria-hidden', 'true'); if (!o.fixe) canvas.after(cv); QUAL.debut(); C.actif++; let ver = 0, tic = 0, dens = 1, gonfl = 0, W = 0, H = 0, raf = 0, vit = true, t0 = performance.now(), last = t0, ech = 1, px = 1, flash = 0, taille = 1, tv = 0, tb = 1, grain = 0, pivot = null; const doigts = new Map();
  const cap = o.capsule ? { a: 0, lift: 0, v: 0, ouvert: 0, t: 0, but: 0, tour: 0, cran: 0, al: 1, sec: 0 } : null; if (cap) { taille = tb = .50; }
  if (cap && !C.caps) { const q = coque(), a = gl.createBuffer(), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, q.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, q.ix, gl.STATIC_DRAW); C.caps = { a, b, n: q.ix.length, ...programme(gl, CVS, CFS, ['a'], ['P', 'M', 'coul', 'alpha', 'haut', 'dos']) }; }
  const son = (n, v) => o.onSon && o.onSon(n, v, d);
  function lay() { W = canvas.clientWidth; H = canvas.clientHeight; if (haut || bas) deborde(true); ver = QUAL.v; dens = o.fixe ? Math.min(2, root.devicePixelRatio || 1) : QUAL.pour(W, H, 1.4); const q = o.fixe ? dens : .5; /* l'ombre est floue : un point sur deux suffit */ canvas.width = W * q; canvas.height = H * q; px = 2 * CAM / F / H; const rp = Math.min(W * .37, H * .335) * (o.zoom || 1); ech = rp * px / Math.max(.85, Q.ray); }
  /* quand ça va éclater, la toile 3D déborde sur tout l'écran, en haut et en bas */
  let haut = 0, bas = 0; const HT = () => haut + H + bas;
  function deborde(v) { if (o.fixe) return; if (v) { const r = canvas.getBoundingClientRect(), z = (canvas.closest('#malaxe') || document.body).getBoundingClientRect(); haut = Math.max(0, Math.round(r.top - z.top)); bas = Math.max(0, Math.round(z.bottom - r.bottom)); } else haut = bas = 0; cv.style.cssText = v ? `inset:auto;left:0;top:${-haut}px;width:100%;height:${HT()}px` : ''; }
  const PM = () => new Float32Array([F / (W / H), 0, 0, 0, 0, F * H / HT(), 0, 0, 0, (2 * haut + H) / HT() - 1, -1.02, -1, 0, 0, -.2, 0]);
  const modele = (e, R, o3) => new Float32Array([R[0] * e, R[1] * e, R[2] * e, 0, R[3] * e, R[4] * e, R[5] * e, 0, R[6] * e, R[7] * e, R[8] * e, 0, o3[0] * e, o3[1] * e, -CAM + o3[2] * e, 1]);
  /* écran → repère de la vue, à la profondeur z (en unités du squishy) */
  const vers = (x, y, z) => { const e = ech * taille, k = (CAM - z * e) / CAM; return [(x - W / 2) * px * k / e - B.o[0], -(y - H / 2) * px * k / e - B.o[1], z]; };
  function touche(x, y) { const e = ech * taille; let m = -1, bz = -9, md = 1e9, mp = -1; const R = B.R, p = B.p; for (let i = 0; i < Q.N; i++) { const a = p[i * 3], b = p[i * 3 + 1], c = p[i * 3 + 2], z = R[2] * a + R[5] * b + R[8] * c, k = CAM / (CAM - z * e), sx = W / 2 + ((R[0] * a + R[3] * b + R[6] * c) + B.o[0]) * e / px * k, sy = H / 2 - ((R[1] * a + R[4] * b + R[7] * c) + B.o[1]) * e / px * k, q = (sx - x) ** 2 + (sy - y) ** 2; if (q < 150 && z > bz) { bz = z; m = i; } if (q < md) { md = q; mp = i; } } if (m < 0 && md < 520) m = mp; return m; }
  function down(e) {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch (q) {} if (vide()) { doigts.set(e.pointerId, { essuie: true, x, y }); return; }
    if (cap && !cap.ouvert) { doigts.set(e.pointerId, { cap: true, x, y, x0: x, y0: y, t: performance.now(), d: 0 }); return; } if (cap && cap.al > .3) return;
    const k = doigts.size < 2 ? touche(x, y) : -1; if (k < 0) { if (!pivot) { pivot = { id: e.pointerId, x, y, t: performance.now(), ax: 0, ay: 0 }; doigts.set(e.pointerId, { pivot: true }); } return; }
    const n = app(B.R, [B.nn[k * 3], B.nn[k * 3 + 1], B.nn[k * 3 + 2]]), z = app(B.R, [B.p[k * 3], B.p[k * 3 + 1], B.p[k * 3 + 2]])[2], v = vers(x, y, z), q = B.prend(k, e.pointerId); doigts.set(e.pointerId, { g: q, x, y, x0: x, y0: y, z, dec: [0, 0], t: performance.now(), n }); q.but = v; q.creux = 0; son('touche', 1); if (o.onTouche) o.onTouche();
  }
  function move(e) {
    const f = doigts.get(e.pointerId); if (!f) return; const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (f.essuie) { if (vide() && SP.etat === 'vide') { const dx = x - f.x, dy = y - f.y; if (SP.essuie(x, y + haut, dx, dy)) { boum.main = SP.temps; boum.frotte += Math.hypot(dx, dy); if (boum.frotte > W * .11) { boum.frotte = 0; son('essuie', Math.random()); } } } f.x = x; f.y = y; return; }
    if (f.cap) { const dx = x - f.x, dy = y - f.y; f.d = Math.max(f.d, Math.hypot(x - f.x0, y - f.y0)); f.x = x; f.y = y; if (!cap.ouvert && Math.abs(dx) > .01) { if (!f.s) f.s = Math.sign(dx); cap.but += Math.max(0, dx * f.s) * .017; if (dx * f.s < -1.5) f.s = -f.s; } return; }
    if (f.pivot) { pivot.ax += y - pivot.y; pivot.ay += x - pivot.x; pivot.x = x; pivot.y = y; pivot.t = performance.now(); return; }
    /* glisser tout de suite : on le fait tourner. Appuyer d'abord un instant : on l'attrape, pour l'écraser ou l'étirer. */
    if (!f.pris) { if (performance.now() - f.t > 190 || B.prises.length > 1) f.pris = true; else if (Math.hypot(x - f.x0, y - f.y0) > 7) { B.prises.splice(B.prises.indexOf(f.g), 1); relache(); doigts.set(e.pointerId, { pivot: true }); pivot = { id: e.pointerId, x, y, t: performance.now(), ax: y - f.y0, ay: x - f.x0 }; return; } }
    f.x = x; f.y = y;
  }
  function up(e) {
    const f = doigts.get(e.pointerId); if (!f) return; doigts.delete(e.pointerId); if (f.essuie) return; if (f.g) tomb = { x: f.x, y: f.y }; if (f.cap) { if (f.d < 9 && performance.now() - f.t < 450 && !cap.ouvert) cap.but += .75; return; } if (f.pivot) { if (pivot) B.w = performance.now() - pivot.t > 90 || !pivot.w ? [0, 0, 0] : pivot.w.map(v => clamp(v, -9, 9)); pivot = null; return; }
    const g2 = f.g, l = Math.hypot(...g2.D), bref = performance.now() - f.t < 200 && l < .5; B.prises.splice(B.prises.indexOf(g2), 1); if (!B.prises.length) relache(); son('lache', Math.min(1, l / 1.6)); if (l > 1.1 && o.onPaillettes) { const r = canvas.getBoundingClientRect(); o.onPaillettes(r.left + f.x, r.top + f.y, 10, d); }
    if (bref && !B.mou.calme) { const n = app(B.R, [0, 0, 0]); B.choc([1.6, 0, 0, 0, 1.6, 0, 0, 0, -2.4], [(W / 2 - f.x) / W * 2.4, (f.y - H / 2) / H * 2.4, 0]); }
  }
  function relache() { if (!B.bu.but) return; B.bu.but = 0; if (B.bu.a > .25) son('degonfle', Math.min(1, B.bu.a)); }
  /* la bulle sort là où la matière est épaisse, du côté visible, plutôt vers le haut et loin du doigt */
  function sortie(q) { const R = B.R, { r, no, at2 } = Q, L = []; for (let i = 0; i < Q.N; i += 2) { const j = i * 3, d = Math.hypot(r[j] - q.r[0], r[j + 1] - q.r[1], r[j + 2] - q.r[2]); if (d < .50 || d > 1.7) continue; const nx = R[0] * no[j] + R[3] * no[j + 1] + R[6] * no[j + 2], ny = R[1] * no[j] + R[4] * no[j + 1] + R[7] * no[j + 2], nz = R[2] * no[j] + R[5] * no[j + 1] + R[8] * no[j + 2]; if (nz < .10 || nz > .93) continue; /* la bulle entière doit tenir à l'écran */ const g = B.large(i), X = R[0] * r[j] + R[3] * r[j + 1] + R[6] * r[j + 2] + nx * g * 1.1, Y = R[1] * r[j] + R[4] * r[j + 1] + R[7] * r[j + 2] + ny * g * 1.1, u = px / ech / .86, hors = Math.max(0, Math.abs(X) + g * 1.15 - W / 2 * u) + Math.max(0, Y + g * 1.3 - H / 2 * u); const s = ny * .75 - hors * 5 - Math.abs(nx) * .15 + nz * .25 + Math.min(1.3, at2[i * 2]) * .55 - Math.abs(d - .95) * .7 + Math.random() * .12; L.push([s, i]); }
    /* parmi les bonnes places, la plus lisse : ni pli, ni œil, ni pointe */
    let m = -1, bs = -99; L.sort((a, b) => b[0] - a[0]); for (let c = 0; c < L.length; c += Math.max(1, L.length / 70 | 0)) { const [s, i] = L[c], j = i * 3, R0 = B.large(i) * 1.05; let n = 0, e = 0; for (let h = 0; h < Q.N; h += 3) { const x = h * 3; if (Math.hypot(r[x] - r[j], r[x + 1] - r[j + 1], r[x + 2] - r[j + 2]) > R0) continue; const p = no[x] * no[j] + no[x + 1] * no[j + 1] + no[x + 2] * no[j + 2]; n++; e += p < .6 ? .6 - p : 0; } const t = s - (n ? e / n : 1) * 7; if (t > bs) { bs = t; m = i; } } return m; }
  /* ---------- presser longtemps un squishy à liquide : il gonfle, il gonfle… et splash ! ---------- */
  const SP = d.liq && root.SPLASH && !o.fige ? root.SPLASH(C, programme, d, (n, v) => son(n, v)) : null, boum = { p: 0, cri: 0, tenu: false, vide: false, main: 0, frotte: 0, v: 0 }, vide = () => boum.vide;
  const centreP = () => [W / 2 + B.o[0] * ech * taille / px, haut + H / 2 - B.o[1] * ech * taille / px];
  function bombe(dt, time) {
    if (SP.actif) SP.pas(dt); if (boum.vide) {
      if (SP.etat === 'vide') { const t = SP.temps; if (t > 3.3 && (t > boum.main + 1.0 || t > 9)) { SP.retour(W / 2, haut + H / 2); son('reviens', 1); } }
      else if (SP.temps > .92) { boum.vide = false; boum.p = boum.v = B.enfle = 0; boum.sort = 1; taille = .42; tv = 7; flash = .30; for (const a of [B.v, B.D]) a.fill(0); B.w = [0, 0, 0]; B.o.fill(0); B.ov.fill(0); [1, 0, 0, 0, 1, 0, 0, 0, 1].forEach((v, i) => { B.G[i] = v; }); B.Gv.fill(0); B.choc([5, 0, 0, 0, -6, 0, 0, 0, 5]); if (LQ) { LQ.presse = 0; LQ.secoue(1.1); } son('plop', 1); for (const [k, f] of doigts) if (f.essuie) doigts.delete(k); if (o.onRevient) o.onRevient(); } return;
    }
    if (boum.sort) { boum.sort = Math.max(0, boum.sort - dt * 6); SP.fondu = boum.sort; if (!boum.sort) { SP.fini(); SP.fondu = 1; deborde(false); } }
    /* un doigt posé au même endroit fait monter la pression */
    const q = [...doigts.values()].find(f => f.g && Math.hypot(f.x - f.x0, f.y - f.y0) * px / (ech * taille) < (boum.p > .05 ? .60 : .26) && f.g.t > (d.liq.bec ? 1.15 : .65)), av = boum.p; if (q && !boum.sort) { if (!boum.p) { if (boum.pret === undefined) boum.pret = SP.chauffe(); if (!boum.pret) return; deborde(true); if (o.onGonfle) o.onGonfle(); } boum.p += dt / 2.5; boum.tenu = true; if (boum.p > boum.cri) { boum.cri = boum.p + .075; son('gonfle', Math.min(1, boum.p)); } }
    else if (boum.p) { if (boum.tenu) { boum.tenu = false; boum.cri = 0; if (av > .12) { son('degonfle', Math.min(1, av)); const c = centreP(); SP.taille(W, HT(), Math.min(W * .37, H * .335)); SP.jet(c[0], c[1] - H * .12, 4 + av * 16 | 0); } if (o.onDegonfle) o.onDegonfle(av); } boum.p = Math.max(0, boum.p - dt * 2.6); }
    if (!boum.p && !boum.sort && !SP.actif && cv.style.top) deborde(false);
    const e = boum.p * boum.p * (3 - 2 * boum.p); boum.v += ((e - B.enfle) * 210 - boum.v * 13) * dt; B.enfle = Math.max(-.05, B.enfle + boum.v * dt); if (!boum.p && Math.abs(B.enfle) < .004 && Math.abs(boum.v) < .05) B.enfle = boum.v = 0; if (LQ) LQ.presse = boum.p;
    /* il tremble de plus en plus fort, et la peau blanchit par vagues, jamais plus de trois par seconde */
    if (boum.p > .45) { const k = (boum.p - .45) * 26; B.choc([0, 0, 0, 0, 0, 0, 0, 0, 0], [(Math.random() - .5) * k * .22, (Math.random() - .5) * k * .22, 0]); boum.ph = (boum.ph || 0) + dt * (1.3 + boum.p * 1.5) * 6.283; flash = Math.max(flash, (.5 - .5 * Math.cos(boum.ph)) * .24 * (boum.p - .45) / .55); } else boum.ph = 0;
    if (boum.p >= 1) explose();
  }
  function explose() {
    const [x, y] = centreP(), z = taille, os = LQ.objets().map(k => ({ ...k, p: k.p.map((v, i) => (v + B.o[i]) * z), z })); boum.vide = true; boum.tenu = false; boum.p = boum.cri = 0; boum.main = -9; boum.frotte = 0; for (const [k, f] of doigts) if (f.g) doigts.set(k, { essuie: true, x: f.x, y: f.y }); B.prises.length = 0; pivot = null; LQ.presse = 0; SP.taille(W, HT(), Math.min(W * .37, H * .335)); SP.boum(x, y, { objets: () => os }, B); son('boum', 1);
    const r = canvas.getBoundingClientRect(); if (o.onBoum) o.onBoum(r.left + x, r.top + y - haut, d);
  }
  let tomb = null; const LQ = d.liq ? root.LIQUIDE.sim(d, B, C.leger) : null; B.LQ = LQ; const bb = LQ && LQ.brin ? [LQ.brin.a, LQ.brin.n, LQ.brin.o, LQ.brin.n, LQ.brin.k].map(a => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); return b; }) : null, bi = bb && gl.createBuffer(); if (bi) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, LQ.brin.ix, gl.STATIC_DRAW); }
  function avance(dt, time) {
    if (cap) { const k = cap; if (!k.ouvert) { const av = k.a; k.a += (k.but - k.a) * Math.min(1, dt * 14); k.tour = k.a; k.sec *= Math.pow(.002, dt); const c = Math.floor(k.a / .36); if (c > k.cran) { k.cran = c; k.sec = 1; son('cran', c / 11); } k.lift = k.a * .024; if (k.a > 4) { k.ouvert = 1; k.t = time; k.v = 2.6; son('ouvre', 1); flash = .25; tb = 1; tv = 3.2; B.choc([-3, 0, 0, 0, 7, 0, 0, 0, -3], [0, 1.2, 0]); if (o.onOuvert) o.onOuvert(); } } else { const t = time - k.t; k.lift += k.v * dt * (1 + t * 3); k.tour += dt * 9; k.al = Math.max(0, 1 - t * 1.9); } }
    /* pendant que la bulle gonfle, le reste se dégonfle */ tv += ((tb * (1 - .17 * clamp(B.bu.a, 0, 1) - (LQ ? LQ.L * .30 : 0) + B.enfle * .24) - taille) * 130 - tv * 9) * dt; taille = Math.max(.1, taille + tv * dt); flash *= Math.pow(.004, dt);
    for (const f of doigts.values()) { if (!f.g) continue; const q = f.g, lat = Math.hypot(f.x - f.x0, f.y - f.y0) * px / (ech * taille), ap = 1 - clamp((lat - .35) / .8, 0, 1); let vise = (B.mou.fond ? B.mou.fond[0] + (B.mou.fond[1] - B.mou.fond[0]) * Math.min(1, q.t / B.mou.fond[2]) : .30 + .24 * Math.min(1, q.t * 1.1) + .05 * Math.max(0, B.bu.a)) * ap; if (B.lim) vise = Math.min(vise, B.lim[q.k] * 1.1); if (SP) vise *= 1 - .72 * clamp(B.enfle, 0, 1); if (!B.mou.moule && !LQ && q.t > .50 && lat < .28 && B.bu.but < .5 && B.bu.a < .1 && !q.dit) { q.dit = true; const k = sortie(q); if (k >= 0) { B.gonfle(k); gonfl = 0; } } if (lat > .55 && B.bu.but) relache(); q.creux += (vise - q.creux) * Math.min(1, dt * 11); q.but = vers(f.x, f.y, f.z - q.creux * 1.0 + lat * .06); q.lat = lat > .15 ? inv(B.R, [(f.x - f.x0) * px / (ech * taille), -(f.y - f.y0) * px / (ech * taille), 0]) : [0, 0, 0]; grain += (q.dep || 0) + Math.abs(vise - q.creux) * dt * 2; if (grain > .15) { grain = 0; son(q.creux > .2 ? 'malaxe' : 'etire', Math.min(1, B.tension / 1.8)); } }
    if (pivot) { const k = 1 / Math.min(W * .37, H * .335), q = 1 - Math.exp(-dt * 28), a = pivot.ax * q, b = pivot.ay * q, n = [a * k / dt, b * k / dt, 0]; pivot.ax -= a; pivot.ay -= b; B.dw = [0, 1, 2].map(i => clamp(n[i] - B.w[i], -3, 3)); B.w = n.map((v, i) => clamp(v, -22, 22)); pivot.w = B.w.map((v, i) => (pivot.w ? pivot.w[i] : 0) * .7 + v * .3); }
    if (!pivot) { const f = Math.pow(d.lent ? .16 : .22, dt); for (let i = 0; i < 3; i++) { const a = B.w[i]; B.w[i] *= f; if (Math.abs(B.w[i]) < .002) B.w[i] = 0; } }
    if (SP && (!cap || cap.al < .02)) bombe(dt, time);
    if (B.bu.but && B.bu.a > gonfl + .085) { gonfl = B.bu.a; son('gonfle', Math.min(1, B.bu.a)); }
    /* la croûte se brise : un craquement, et des miettes sous le doigt */
    if (B.craque > .0022) { const f = [...doigts.values()].find(f => f.g) || tomb; son('craque', Math.min(1, B.craque * 55)); if (f && o.onMiettes) { const r = canvas.getBoundingClientRect(); o.onMiettes(r.left + f.x, r.top + f.y, Math.min(9, 1 + B.craque * 260 | 0), d); } B.craque = 0; }
    /* il respire */
    if (!B.prises.length && !B.mou.calme) { const s = Math.sin(time * 2.1) * .35 * dt * 4; B.Gv[4] += s; B.Gv[0] -= s * .5; B.Gv[8] -= s * .5; } B.pas(dt); if (LQ) { LQ.pas(dt, time); for (const [n, v] of LQ.sons.splice(0)) if ((!cap || cap.ouvert) && !boum.vide) son(n, v); }
  }
  /* la 3D affiche-t-elle vraiment quelque chose ? On regarde trois lignes au milieu, une fois la capsule posée, puis une fois ouverte. */
  let vues = 0, nues = 0, sur = false; const lit = new Uint8Array(12 * 4096);
  function panne() {
    if (gl.isContextLost()) return 'perdue'; vues++; if (cap && cap.al < .01) nues++; if (vues !== 3 && !(nues === 3)) return ''; if (nues === 3) nues++;
    const n = Math.min(4096, cv.width); gl.readPixels(0, Math.max(0, (cv.height >> 1) - 1), n, 3, gl.RGBA, gl.UNSIGNED_BYTE, lit); let c = 0, m = 0; for (let i = 0; i < n * 12; i += 4) if (lit[i + 3] > 20) { c++; m = Math.max(m, lit[i], lit[i + 1], lit[i + 2]); } sur = true; return c < n * 3 * .03 ? 'vide' : m < 24 ? 'noire' : '';
  }
  let reveil = performance.now() + 2000;
  function draw(now) { if (!vit) return; raf = requestAnimationFrame(draw); if (!canvas.isConnected) return stop(); const vif = doigts.size || pivot || (cap && cap.al > 0) || B.bu.L || boum.vide || boum.p || boum.sort || now - reveil < 2500; if (vif) reveil = doigts.size || pivot ? now : reveil; if (vif) QUAL.note(now - tic); tic = now; if (QUAL.passe(now, vif)) return; if (ver !== QUAL.v) { ver = QUAL.v; dens = QUAL.pour(W, H, 1.4); } const dt = Math.min(.034, Math.max(.001, (now - last) / 1000)); last = now; const time = (now - t0) / 1000; avance(dt, time); rend(time); if (o.onPanne) { const q = panne(); if (q) return o.onPanne(q, now - t0); if (sur) o.onPanne('', now - t0); } }
  function rend(time) {
    const PW = Math.max(1, Math.round(W * dens)), PH = Math.max(1, Math.round(HT() * dens)); if (cv.width !== PW || cv.height !== PH) { cv.width = PW; cv.height = PH; } const P = PM(), e = ech * taille, M = modele(e, B.R, B.o); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (let i = 0; i < 6; i++) gl.enableVertexAttribArray(i);
    if (cap && cap.al > .01) demi(P, 0);
    if (boum.vide) { SP.rend(P, CAM, ech, dens, time); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); if (o.fixe) g.drawImage(cv, 0, 0); return; }
    gl.useProgram(K.p); gl.uniformMatrix4fv(K.u.P, false, P); gl.uniformMatrix4fv(K.u.M, false, M); gl.uniform1f(K.u.time, time); gl.uniform1f(K.u.ech, e); gl.uniform1f(K.u.flash, flash); gl.uniform1f(K.u.nuit, o.nuit ? 1 : 0); const cr = !!B.mou.moule, bul = !cr && B.bu.a > .004; gl.uniform1f(K.u.passe, 0); if (LQ) { gl.uniform3fv(K.u.Up, LQ.Up); gl.uniform4f(K.u.Niv, LQ.niv, LQ.amp, LQ.mousse, LQ.agite); gl.uniform3fv(K.u.Flux, LQ.flux); gl.uniform4fv(K.u.Bu, C.leger ? LQ.Bu.subarray(0, 28) : LQ.Bu); gl.uniform3fv(K.u.Ic, LQ.Ic); gl.uniformMatrix3fv(K.u.Im, false, LQ.Im); if (bb && LQ.L > .01) { gl.disableVertexAttribArray(5); gl.vertexAttrib1f(5, 0); [3, 3, 3, 3, 2].forEach((s, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, bb[i]); if (i < 4) gl.bufferSubData(gl.ARRAY_BUFFER, 0, [LQ.brin.a, LQ.brin.n, LQ.brin.o, LQ.brin.n][i]); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 0, 0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); gl.drawElements(gl.TRIANGLES, LQ.brin.ix.length, gl.UNSIGNED_SHORT, 0); gl.enableVertexAttribArray(5); } } [3, 3, 3, 3, 2, 1].forEach((s, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf[i]); if (i < 2) gl.bufferSubData(gl.ARRAY_BUFFER, 0, i ? B.nn : B.p); else if (i === 5) { if (!bul && !cr && !B.bu.envoye) { gl.disableVertexAttribArray(5); gl.vertexAttrib1f(5, 0); return; } gl.bufferSubData(gl.ARRAY_BUFFER, 0, B.bu.S); B.bu.envoye = bul; } gl.vertexAttribPointer(i, s, gl.FLOAT, false, 0, 0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.drawElements(gl.TRIANGLES, Q.ix.length, gl.UNSIGNED_SHORT, 0); if (bul) { gl.uniform1f(K.u.passe, 1); gl.drawElements(gl.TRIANGLES, Q.ix.length, gl.UNSIGNED_SHORT, 0); }
    /* sans l'anticrénelage de la puce : un liseré d'un pixel, à moitié transparent, adoucit le contour */ if (C.leger) { gl.uniform1f(K.u.passe, 2); gl.uniform1f(K.u.bord, 1.1 * px / dens / e); gl.enable(gl.CULL_FACE); gl.cullFace(B.sens > 0 ? gl.FRONT : gl.BACK); gl.drawElements(gl.TRIANGLES, Q.ix.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE); gl.uniform1f(K.u.bord, 0); }
    if (cap && cap.al > .01) demi(P, 1); if (SP && SP.actif) SP.rend(P, CAM, ech, dens, time);
    /* l'ombre sur le bureau, teintée par la gelée, puis le squishy */
    const q = canvas.width / W; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const R = B.R, p = B.p; for (let i = 0; i < Q.N * 3; i += 9) { const x = R[0] * p[i] + R[3] * p[i + 1] + R[6] * p[i + 2], y = R[1] * p[i] + R[4] * p[i + 1] + R[7] * p[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (cap && !cap.ouvert) { x0 = y0 = -2.05; x1 = y1 = 2.05; } const cx = (W / 2 + ((x0 + x1) / 2 + B.o[0]) * e / px) * q, cy = (H / 2 - (y0 + B.o[1] + (y1 - y0) * .10) * e / px) * q, rx = (x1 - x0) / 2 * e / px * q * 1.12, ry = rx * .30;
    if (!o.sansOmbre) for (const [k, a] of [[1.25, .20], [.86, .34]]) { g.save(); g.translate(cx + rx * .06, cy + ry * .35); g.scale(rx * k, ry * k); const s = g.createRadialGradient(0, 0, 0, 0, 0, 1), cc = o.nuit ? '10,0,40' : d.ombre || '122,24,84'; s.addColorStop(0, `rgba(${cc},${a})`); s.addColorStop(.45, `rgba(${cc},${a * .62})`); s.addColorStop(1, `rgba(${cc},0)`); g.fillStyle = s; g.fillRect(-1, -1, 2, 2); g.restore(); }
    if (o.fixe) g.drawImage(cv, 0, 0);
  }
  function demi(P, haut) {
    const c = C.caps, k = cap, e = ech * .50 * 2.05 * (1 + k.sec * .012); gl.useProgram(c.p); gl.uniformMatrix4fv(c.u.P, false, P); for (let i = 1; i < 6; i++) gl.disableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER, c.a); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.b); gl.uniform3fv(c.u.coul, haut ? o.capsule : o.capsule2 || [1, .97, .99]); gl.uniform1f(c.u.alpha, k.al); gl.uniform1f(c.u.haut, haut);
    const inc = m3(RX(.30), haut ? RY(k.tour) : [1, 0, 0, 0, 1, 0, 0, 0, 1]), R = haut ? inc : m3(inc, RX(Math.PI)), off = app(RX(.30), [0, haut ? k.lift : -(k.ouvert ? k.lift * .8 : 0), 0]); if (k.ouvert && haut) off[0] += k.lift * .5; gl.uniformMatrix4fv(c.u.M, false, modele(e, R, off)); gl.enable(gl.CULL_FACE); if (haut) gl.depthMask(false); for (const s of [1, 0]) { gl.uniform1f(c.u.dos, s); gl.cullFace(s ? gl.FRONT : gl.BACK); gl.drawElements(gl.TRIANGLES, c.n, gl.UNSIGNED_SHORT, 0); } gl.depthMask(true); gl.disable(gl.CULL_FACE); for (let i = 1; i < 6; i++) gl.enableVertexAttribArray(i);
  }
  canvas.style.touchAction = 'none'; canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); const ro = new ResizeObserver(lay); ro.observe(canvas); lay(); if (!o.fixe) raf = requestAnimationFrame(draw);
  function stop() { if (!vit) return; vit = false; cancelAnimationFrame(raf); ro.disconnect(); C.actif--; if (cv.previousSibling === canvas) { cv.remove(); cv.width = cv.height = 1; } canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); for (const b of buf) gl.deleteBuffer(b); gl.deleteBuffer(ib); if (bb) { bb.forEach(b => gl.deleteBuffer(b)); gl.deleteBuffer(bi); } if (SP) SP.libere(); cv.style.cssText = ''; }
  return { stop, B, d, C, lay, cap, boum, SP, avance, rend, get ech() { return ech; }, touche };
}
/* prépare forme et peinture à l'avance, pour qu'il n'y ait pas d'attente à l'ouverture */
const prepare = async id => { try { if (root.SECOURS.evite(id)) return; const d = root.SQUISHIES.find(s => s.id === id); if (contexte()) { peinture(d); await doucement(d); } } catch (e) { console.error(e); } };
/* la scène telle que le jeu la voit. Si la 3D échoue, s'arrête ou reste vide : un deuxième essai avec un moteur neuf, puis le même squishy en 2D. */
function tient(canvas, id, o = {}) {
  if (o.fixe) { try { return scene(canvas, id, o); } catch (e) { console.error(e); return null; } }
  const S = root.SECOURS; let cur = null, essais = 0, fini = false, bon = false;
  const pose = (opt, plat) => {
    if (plat || S.evite(id)) { S.essai(); return S.squishy(canvas, id, opt); }
    let s = null, e = null; S.essai(id); try { s = scene(canvas, id, { ...opt, onPanne }); } catch (x) { e = x; console.error(x); } if (s) return s;
    jette(); if (!e) { S.essai(); S.note('squishy', '3D refusée'); return S.squishy(canvas, id, opt); } if (++essais < 2) return pose(opt); S.rate(id, e); return pose(opt, true);
  };
  function onPanne(q, ms) {
    if (!q) { if (!bon) { bon = true; S.essai(); } if (ms > 12000) essais = 0; return; } if (fini) return; const k = cur.cap, ouvert = k && k.ouvert, opt = ouvert ? { ...o, capsule: null } : o; cur.stop(); jette(); bon = false; const vite = ms < 12000; essais++;
    if (vite && (essais > 1 || q !== 'perdue')) { S.rate(id, 'image ' + q); cur = pose(opt, true); } else { S.note('squishy ' + id, 'image ' + q + ', on relance'); cur = pose(opt); } if (k && !ouvert && cur.cap) cur.cap.but = cur.cap.a = k.but; if (cur.plat && o.onPlat) o.onPlat();
  }
  cur = pose(o); return { d: cur.d, stop() { fini = true; S.essai(); cur.stop(); }, get plat() { return !!cur.plat; }, get B() { return cur.B; }, get boum() { return cur.boum; }, get SP() { return cur.SP; }, get cap() { return cur.cap; }, lay: () => cur.lay(), avance: (...a) => cur.avance(...a), rend: (...a) => cur.rend(...a), get ech() { return cur.ech; }, touche: (...a) => cur.touche(...a) };
}
root.SQUISH = { scene: tient, prepare, maille };
})(window);
