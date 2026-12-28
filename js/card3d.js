/* Bonbon Class : moteur 3D des cartes (WebGL, sans bibliothèque), repris de Casseroles et éclairé en pastel.
   Chaque carte est une feuille souple : un maillage que l'on courbe (A) et que l'on décolle depuis un bord (B).
   Papier mat, encre en relief, vernis ; les brillantes diffractent la lumière comme un CD.
   - scene() : 1 à 3 cartes dans un petit cadre (accueil, booster, zoom).
   Le masque K dit où va la nacre (rouge) et où va l'or (vert). */
(function (root) {
'use strict';
const VS = `attribute vec2 a;uniform mat4 P,M;uniform float Z,C,mg;uniform vec2 S,A;uniform vec4 B;varying vec2 u;varying vec3 w,n,t,b;
vec3 arc(vec3 p,vec2 d,float k){if(abs(k)<.002)return p;float q=dot(p.xy,d),h=k*q;return vec3(p.xy+d*(sin(h)/k-q-sin(h)*p.z),(1.-cos(h))/k+p.z*cos(h));}
vec3 peel(vec3 p){float q=dot(p.xy,B.xy)-B.w;if(q<=0.||B.z<.01)return p;float m=min(B.z*q,C),l=m/B.z,x=sin(m)/B.z+(q-l)*cos(m),y=(1.-cos(m))/B.z+(q-l)*sin(m);return vec3(p.xy+B.xy*(x-q-sin(m)*p.z),y+p.z*cos(m));}
vec3 f(vec2 p){return peel(arc(arc(vec3(p,Z),vec2(1,0),A.x),vec2(0,1),A.y));}
/* mg : la feuille déborde d'un cheveu, pour que le contour soit adouci par le calcul et non par la puce */
void main(){vec2 aa=a*(1.+mg);u=vec2(aa.x*.5+.5,.5-aa.y*.5);vec2 p=aa*S;vec3 o=f(p),x=f(p+vec2(.02,0))-o,y=f(p+vec2(0,.02))-o;vec4 q=M*vec4(o,1.);w=q.xyz;t=normalize((M*vec4(x,0)).xyz);b=normalize((M*vec4(y,0)).xyz);n=normalize(cross(t,b));gl_Position=P*q;}`;
const LIQ0 = { x: 0, y: 0, r: 0, a: .6 };
const FS = `precision highp float;varying vec2 u;varying vec3 w,n,t,b;uniform sampler2D T,D,K,Ra,Rb,Nz,Arc;uniform vec2 S,X;uniform vec4 Liq,Rond;uniform float rare,foil,gold,mode,time,alpha,glow,tear,dim,flash,soft,nuit;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
/* le grain vient d'une petite image de bruit : une seule lecture au lieu de quatre calculs */
vec2 noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(Nz,(i+f+.5)/256.).rg;}
float noise(vec2 p){return noise2(p).r;}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 spec(float x){x=clamp((x-400.)/300.,0.,1.);vec3 y=vec3(3.545,2.867,2.294)*(x-vec3(.6955,.4942,.2827));return clamp(1.-y*y-vec3(.0232,.1594,.5352),0.,1.);}
/* l'arc-en-ciel du réseau holographique, lu dans une réglette de 512 couleurs calculée au démarrage */
vec3 diff(float k){return texture2D(Arc,vec2(abs(k)*.5,.5)).rgb*2.;}
float box(vec2 p,vec2 c,vec2 h,float s){vec2 d=abs(p-c)-h;return (1.-smoothstep(-s,s,d.x))*(1.-smoothstep(-s,s,d.y));}
vec3 env(vec3 r,float ro){vec2 p=r.xy/(abs(r.z)+.45);float s=.06+ro*.9;vec3 c=vec3(.10,.075,.115)+vec3(.17,.13,.19)*(r.y*.5+.5);
c+=vec3(1.18,1.12,1.02)*box(p,vec2(-.62,.40),vec2(.26,.34),s)*1.7;c+=vec3(1.0,.97,.92)*box(p,vec2(.66,.05),vec2(.055,.9),s)*1.4;c+=vec3(1.,.22,.62)*box(p,vec2(-.2,-1.1),vec2(.9,.16),s)*.7;c+=vec3(.15,.75,1.)*box(p,vec2(1.05,-.5),vec2(.12,.4),s)*.6;return c;}
float rr(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
/* cartes spéciales. 1 : relief, décor loin derrière, personnage qui sort du cadre. 2 : lenticulaire, trois images sous un verre strié, sur la face. 4 : la même chose, au dos. */
vec4 perso(vec2 q){vec2 a=(q-vec2(.5,.485))/1.20+.5;if(a.x<.004||a.x>.996||a.y<.004||a.y>.996)return vec4(0.);return texture2D(Rb,a);}
void main(){
 if(mode>3.5){gl_FragColor=vec4(vec3(.05,.045,.04)*alpha,alpha);return;}
 if(mode>2.5){vec4 k=texture2D(T,u);vec4 o=texture2D(D,u);float rd=step(.25,o.r-o.g);float fl=.86+.22*sin(u.y*46.+time*8.*(rd>.5?1.:-1.));vec3 c=k.rgb*(.82+.35*smoothstep(1.1,.1,length((u-vec2(.42,.55))*vec2(1.,.9))));c=c*(1.-o.a*(1.-soft*0.))+o.rgb*fl;gl_FragColor=vec4(c*k.a*alpha,k.a*alpha);return;}
 vec2 pc=(u-.5)*S*2.;
 if(mode>1.5){float d=rr(pc,S-soft,.09);float sh=1.-smoothstep(-soft*.7,soft*.95,d);float sa=sh*alpha*mix(.72,.80,nuit);gl_FragColor=vec4(mix(vec3(.42,.10,.32),vec3(.015,.0,.07),nuit)*sa,sa);return;}
 float d=rr(pc,S,.075);
 #ifdef PENTE
 float fw=max(fwidth(d),.0008),cov=1.-smoothstep(-fw*.8,fw*.8,d+fw*.3);
 #else
 float cov=1.-smoothstep(-.008,.004,d);
 #endif
 if(cov<.02)discard;
 float jag=0.;if(tear!=0.){float z=pc.x*4.5;jag=pc.y-pc.x*.32-(abs(fract(z)-.5)*.34+(noise(vec2(pc.x*17.,3.))-.5)*.16);if(jag*tear<0.)discard;}
 if(mode>.5){gl_FragColor=vec4(vec3(1.,.20,.58)*(.86+.14*noise(u*vec2(300.,300.)))*(1.-dim*.55)*cov*alpha,cov*alpha);return;}
 bool ff=gl_FrontFacing;vec2 v=ff?u:vec2(1.-u.x,u.y);float fo=foil,go=gold;
 vec3 V=normalize(-w),N=normalize(n);if(!ff)N=-N;
 vec3 al=ff?texture2D(T,v).rgb:texture2D(D,v).rgb;float l0=lum(al),e=1.6;float dx=0.,dy=0.;
 if(ff&&dim<.3){dx=lum(texture2D(T,v+vec2(X.x*e,0)).rgb)-lum(texture2D(T,v-vec2(X.x*e,0)).rgb);dy=lum(texture2D(T,v+vec2(0,X.y*e)).rgb)-lum(texture2D(T,v-vec2(0,X.y*e)).rgb);}
 vec4 k0=texture2D(K,v);float strie=0.;vec2 bos=vec2(0.);float eclair=0.;
 /* 3 : carte à gratter. Ra : la couche d'argent, Rb : ce qu'il en reste. L'argent a une épaisseur et fait une petite ombre. */
 if(ff&&rare>2.5&&rare<3.5){float r0=texture2D(Rb,u).r,a0=smoothstep(.32,.68,r0);vec2 j=vec2(.0050,.0036);bos=vec2(texture2D(Rb,u+vec2(j.x,0.)).r-texture2D(Rb,u-vec2(j.x,0.)).r,texture2D(Rb,u+vec2(0.,j.y)).r-texture2D(Rb,u-vec2(0.,j.y)).r)*.55;al*=1.-.30*smoothstep(.3,.9,texture2D(Rb,u-j*1.5).r)*(1.-a0);al=mix(al,texture2D(Ra,u).rgb,a0);k0=mix(k0,vec4(1.,0.,0.,1.),a0);l0=lum(al);dx*=1.-a0;dy*=1.-a0;}
 else if(ff?((rare>.5&&rare<2.5)||rare>4.5):(rare>3.5&&rare<4.5)){vec3 T0=normalize(t),B0=normalize(b);float vn=max(dot(V,N),.35);vec2 k=vec2(dot(V,T0),-dot(V,B0))/vn;k=k/(1.+length(k)*.5);vec2 q=(v-vec2(.0531,.0984))/vec2(.8938,.6398);float win=1.-smoothstep(-.012,.0,rr(q-.5,vec2(.5),.095)),pla=smoothstep(-1.5,1.5,rr((v-vec2(.5,.8322))*vec2(640.,894.),vec2(286.,114.),50.));win*=pla;
  if(rare<1.5){vec2 f0=(q-.5)*.74+.5-k*.26;vec3 bg=texture2D(Ra,clamp(f0,.004,.996)).rgb;float om=0.;for(int i=0;i<4;i++){vec2 j=vec2(i==0||i==2?-.012:.012,i<2?-.012:.012)*1.4;om+=perso(q-vec2(.035,.055)+j-k*.10).a*.25;}bg*=1.-om*.50;al=mix(al,bg,win);
   vec2 q1=q+k*.115;vec4 pe=perso(q1);float ok=pla*(1.-smoothstep(.735,.74,u.y));pe*=ok*(1.-smoothstep(.985,.995,max(abs(u.x-.5),abs(u.y-.5))*2.));float ax=perso(q1+vec2(.012,0.)).a-perso(q1-vec2(.012,0.)).a,ay=perso(q1+vec2(0.,.012)).a-perso(q1-vec2(0.,.012)).a;float cad=(1.-win)*(1.-pe.a);al*=1.-cad*ok*perso(q-vec2(.02,.035)+k*.03).a*.35;al=al*(1.-pe.a)+pe.rgb;bos=vec2(ax,ay)*pe.a*.9;k0=mix(k0,vec4(0.,0.,.5,1.),max(pe.a,win));
   for(int i=0;i<3;i++){float h=float(i);vec2 z=(q+k*(.20+.10*h))*(5.+h*1.7)+h*3.1;vec2 id=floor(z),fz=fract(z)-.5;float hh=hash(id+h);fz-=(vec2(hash(id+4.),hash(id+8.))-.5)*.5;float tw=.5+.5*sin(time*(2.+hh*3.)+hh*40.+k.x*9.);float st=max(0.,1.-length(fz)*9.)+max(0.,1.-abs(fz.x)*40.)*max(0.,1.-abs(fz.y)*4.5)+max(0.,1.-abs(fz.y)*40.)*max(0.,1.-abs(fz.x)*4.5);eclair+=st*step(.72,hh)*tw*ok*.8;}}
  else if(rare>4.5){/* paillettes liquides : l'image, et des grains qui flottent derrière le verre */
   vec2 c=(q-Rond.xy)/Rond.z;float R=length(c),dd=(1.-smoothstep(.90,.985,R))*(Rond.w<1.5?1.-smoothstep(.775,.795,q.y):smoothstep(.300,.325,q.y));vec3 im=texture2D(Ra,clamp(q-k*.030*dd*(1.-R*R*.6),.004,.996)).rgb;vec2 cs=c*(1.+.16*R*R);
   #ifdef LEGER
   for(int i=0;i<2;i++){
   #else
   for(int i=0;i<4;i++){
   #endif
    float h=float(i),sc=Rond.w<1.5?6.+h*2.6:7.+h*3.1;vec2 z=cs+k*(.05+.06*h)-Liq.xy*(1.-h*.17);float an=Liq.z*(.6+h*.25)*(1.-R*.4);z=vec2(z.x*cos(an)-z.y*sin(an),z.x*sin(an)+z.y*cos(an));z=z*sc+h*7.3;vec2 id=floor(z),fz=fract(z)-.5;float hh=hash(id+h*3.),h2=hash(id+h*3.+11.);fz-=(vec2(hash(id+4.),hash(id+8.))-.5)*.52;
    /* au repos, les grains se posent en bas */ float pre=mix(smoothstep(-.35,.80,cs.y)*.85,.62,Liq.w);float la=step(hh,pre)*dd;
    if(Rond.w<1.5){float r=.10+.11*h2;float fl=1.-smoothstep(r*.45,r,length(fz));im=mix(im,vec3(.97,.985,1.),fl*la*(.92-.12*h));}
    else{float a=h2*6.28+time*(h2-.5)*1.2*Liq.w;vec2 g=vec2(fz.x*cos(a)+fz.y*sin(a),-fz.x*sin(a)+fz.y*cos(a));float s=.15+.12*hash(id+21.),forme=h2<.45?max(abs(g.x)+abs(g.y)*.5,abs(g.y))/s:h2<.75?length(g)/s:(abs(g.x)+abs(g.y)+1.6*sqrt(abs(g.x*g.y)))/s*.62;float gr=1.-smoothstep(.72,1.,forme);float ec=.5+.5*sin(hh*50.+k.x*(14.+20.*h2)+k.y*(17.+9.*hh)+time*(1.+3.*hh)*.8);vec3 co=.55+.45*cos(6.283*(hh*3.1+h2)+vec3(0.,2.1,4.2)+k.x*3.);co=mix(co,vec3(1.,.85,.35),step(.80,h2));im=mix(im,co*(.45+.75*ec),gr*la);im+=gr*la*pow(ec,14.)*vec3(1.1,1.05,.95);eclair+=gr*la*pow(ec,26.)*win*.5;}
   }
   al=mix(al,im,win);k0=mix(k0,vec4(0.,0.,.75,1.),win);}
  else{float f=fract(q.x*48.)-.5;/* les trois images défilent, puis repartent en arrière : on peut pivoter autant qu'on veut. Passage net, strie par strie. */ float ph=abs(mod(1.5+k.x*2.4+f*.07,2.)-1.)*2.;float n0=min(floor(ph),1.),m0=smoothstep(.44,.56,ph-n0);vec2 qa=vec2(clamp(q.x-k.x*.035,.006,.994),clamp(q.y,.004,.996));vec3 A0=texture2D(Ra,vec2((qa.x+n0)/3.,qa.y)).rgb,A1=texture2D(Ra,vec2((qa.x+n0+1.)/3.,qa.y)).rgb;vec3 li=mix(A0,A1,m0);li*=1.-.08*smoothstep(.30,.5,abs(f));al=mix(al,li,win);strie=f*win;k0=mix(k0,vec4(0.,0.,.6,1.),win);}
  l0=lum(al);dx*=1.-win;dy*=1.-win;}
 float ink=1.-smoothstep(.10,.34,l0),red=0.;
 #ifdef LEGER
 float fib=.5;vec2 gr=vec2(0.);
 #else
 float fib=noise(u*vec2(260.,370.));vec2 gr=noise2(u*310.)-.5;
 #endif
 float fm=fo*(1.-ink)*k0.r;
 float gm=step(.5,go)*k0.g;vec3 met=go>1.5?vec3(.84,.88,.95):vec3(1.,.74,.25);
 vec3 nn=normalize(N+(-t*dx+b*dy)*mix(.30,.55,fo)*(1.-.75*k0.b)+(t*gr.x+b*gr.y)*.13*(1.-fm*.8)*(1.-ink*.6));
 nn=normalize(nn+t*strie*.62+(-t*bos.x+b*bos.y)*1.1);
 float ro=mix(mix(mix(.62,.30,max(ink,red*.8)),.16,fm),.24,gm);vec3 R=reflect(-V,nn);
 vec3 L1=normalize(vec3(-.55,.95,1.25)),L2=normalize(vec3(1.1,.1,.8));
 vec3 base=pow(al,vec3(2.2))*(.97+.05*fib);
 float dl=max(dot(nn,L1),0.);float df=dl*.92+max(dot(nn,L2),0.)*.24+.36;vec3 c=base*df*mix(mix(vec3(1.02,.98,1.10),vec3(1.16,1.12,1.08),clamp(dl*1.15,0.,1.)),mix(vec3(.50,.36,.98),vec3(.86,.98,1.16),clamp(dl*1.15,0.,1.)),nuit);
 if(nuit>.01){vec3 neon=mix(vec3(.05,.75,1.),vec3(1.,.10,.62),clamp(u.x*.75+u.y*.45-.1,0.,1.));c+=nuit*neon*(exp(d*9.)*.34+pow(1.-max(dot(nn,V),0.),2.)*.5);}
 float fr=pow(1.-max(dot(nn,V),0.),5.);
 vec3 f0=mix(vec3(.045+ink*.03),mix(vec3(.80,.78,.74),met,gm),max(fm,gm*.85));
 vec3 F=f0+(1.-f0)*fr;c=mix(c,c*.66,max(fm,gm*.45));/* papier vu de face : son reflet est invisible, inutile de le calculer */ if(max(max(fm,gm),max(fr,ink))>.03)c+=env(R,ro)*F*mix(vec3(.85),base*1.25+.10,max(fm,gm));else c+=.0075;
 if(gm>.01){float z=(pc.x*.55+pc.y*.8)/S.y;float sw=exp(-pow((z-mod(time*.62,4.6)+1.9)*5.5,2.));vec2 q=u*vec2(60.,86.);vec2 qi=floor(q);float hh=hash(qi),gl2=0.;if(hh>.72){vec3 qn=normalize(N+t*(hash(qi+3.)-.5)*.9+b*(hash(qi+9.)-.5)*.9);gl2=pow(max(dot(reflect(-V,qn),L1),0.),70.)*smoothstep(.45,.1,length(fract(q)-.5));}c+=gm*met*(sw*(go>1.5?.34:.62)+gl2*2.2);}
 if(dim<.3){
 #ifdef LEGER
 vec3 Rc=reflect(-V,N);
 #else
 vec2 on=noise2(u*9.)-.5;vec3 Rc=reflect(-V,normalize(N+(t*on.x+b*on.y)*.035));
 #endif
 c+=max(env(Rc,.05)-.24,0.)*(.17+.8*fr)*(.7+.6*k0.b);}
 if(fm>.01&&dim<.3){
  vec2 cc=pc-vec2(0.,.16);float an=atan(cc.y,cc.x),r2=max(length(cc),1e-4);float sector=floor(an*3.8197+.5)/3.8197;vec2 g=vec2(-sin(sector),cos(sector));vec3 G=normalize(t*g.x+b*g.y);
  vec3 h1=L1+V;
 #ifdef LEGER
 vec3 dc=diff(dot(h1,G)+r2*.05)*.95;
 #else
 vec3 dc=diff(dot(h1,G)+r2*.05)*.62+diff(dot(L2+V,normalize(t*cc.x+b*cc.y))-r2*.04)*.38;
 #endif
  float wv=.86+.14*sin(r2*34.);c+=dc*fm*wv*(.38+.7*l0)*(.75+lum(env(R,.5))*1.5);
  vec2 k=u*vec2(74.,104.);vec2 id=floor(k),fk=fract(k)-.5;float h=hash(id),lf=length(fk);
  if(h>.62&&lf<.42){vec3 jn=normalize(N+t*(hash(id+3.)-.5)*1.1+b*(hash(id+9.)-.5)*1.1);
  float sp=pow(max(dot(reflect(-V,jn),L1),0.),90.)+pow(max(dot(reflect(-V,jn),L2),0.),90.);
  c+=mix(vec3(1.),spec(400.+300.*h),.6)*sp*smoothstep(.42,.1,lf)*fm*4.;}
 }
 
 if(strie!=0.){vec3 h3=normalize(L1+V);c+=vec3(1.,.98,1.)*pow(max(dot(nn,h3),0.),60.)*.30;}c+=vec3(1.,.96,.85)*eclair;
 c+=glow*(gold>1.5?vec3(.70,.86,1.05):gold>.5?vec3(1.15,.62,.06):vec3(1.,.62,.86));c=c/(1.+c*.20);c=pow(max(c,0.),vec3(1./2.2));
 c=mix(c,vec3(lum(c))*.7+vec3(.2,.1,.2),dim);c=mix(c,vec3(1.),flash);gl_FragColor=vec4(c*cov*alpha,cov*alpha);
}`;
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
const calm = root.matchMedia && root.matchMedia('(prefers-reduced-motion:reduce)').matches;
const T = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]), SC = s => new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]);
const RX = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }, RY = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }, RZ = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
const clamp = (v, m) => Math.max(-m, Math.min(m, v)), NX = 12, NY = 18;

function build(cv, o) {
  const gl = cv.getContext('webgl', Object.assign({ alpha: true, premultipliedAlpha: true, antialias: false, depth: true }, o)); if (!gl) return null; const pente = !!gl.getExtension('OES_standard_derivatives');
  const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); return q; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, (pente ? '#extension GL_OES_standard_derivatives : enable\n#define PENTE\n' : '') + (QUAL.leger ? '#define LEGER\n' : '') + FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(p);
  const v = [], ix = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) v.push(i / NX * 2 - 1, j / NY * 2 - 1); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  const vb = gl.getParameter(gl.ARRAY_BUFFER_BINDING), ib = gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING), a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); const u = {};
  for (const k of ['mg', 'P', 'M', 'Z', 'C', 'S', 'A', 'B', 'T', 'D', 'K', 'X', 'foil', 'gold', 'mode', 'time', 'alpha', 'glow', 'tear', 'dim', 'flash', 'soft', 'nuit', 'rare', 'Liq', 'Rond', 'Ra', 'Rb', 'Nz', 'Arc']) u[k] = gl.getUniformLocation(p, k);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(u.T, 0); gl.uniform1i(u.D, 1); gl.uniform1i(u.K, 2); gl.uniform1i(u.Ra, 3); gl.uniform1i(u.Rb, 4); gl.uniform1i(u.Nz, 5); gl.uniform1i(u.Arc, 7); { const n = 512, B = new Uint8Array(n * 4), c1 = (v, a, b) => Math.max(a, Math.min(b, v)); for (let i = 0; i < n; i++) { const a = (i + .5) / n * 2, c = [0, 0, 0]; if (a >= .02) for (let k = 1; k <= 3; k++) { const x = c1((a * 1150 / k - 400) / 300, 0, 1); [[3.545, .6955, .0232], [2.867, .4942, .1594], [2.294, .2827, .5352]].forEach(([m, o, d], j) => { const y = m * (x - o); c[j] += c1(1 - y * y - d, 0, 1) / k; }); } const g = c[0] * .3 + c[1] * .59 + c[2] * .11; for (let j = 0; j < 3; j++) B[i * 4 + j] = c1(Math.max(0, g + (c[j] - g) * 1.6) * 127.5, 0, 255); B[i * 4 + 3] = 255; } gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, B); for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w); } { const B = new Uint8Array(256 * 256 * 4); for (let i = 0; i < B.length; i++) B[i] = Math.random() * 256; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, B); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.activeTexture(gl.TEXTURE0); } gl.depthFunc(gl.LEQUAL); gl.frontFace(gl.CCW);
  return { cv, gl, u, p, vb, ib, loc: a, n: ix.length, leger: QUAL.leger };
}
function texture(gl, src, rgba) {
  const t = gl.createTexture(); upload(gl, t, src, rgba);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return { t, w: src.width, h: src.height };
}
/* mode : rien (couleur), true (avec transparence), 'L' (un seul canal, quatre fois plus léger) */
function upload(gl, t, src, mode) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, mode === true); gl.pixelStorei(gl.UNPACK_ALIGNMENT, mode === 'L' ? 1 : 4); const f = mode === 'L' ? gl.LUMINANCE : mode ? gl.RGBA : gl.RGB; gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, src); }
const bind = (gl, a, b) => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a); };
/* dessine une feuille : tranche, puis recto ou verso */
function sheet(X, c, M, S) {
  const { gl, u, n } = X; gl.uniform1f(u.mg, .02); gl.uniformMatrix4fv(u.M, false, M); gl.uniform2f(u.S, S[0], S[1]); gl.uniform2f(u.A, c.fx || 0, c.fy || 0); const B = c.B || [0, 1, 0, 9, 1]; gl.uniform4f(u.B, B[0], B[1], B[2], B[3]); gl.uniform1f(u.C, B[4]);
  gl.uniform1f(u.alpha, c.a); gl.uniform1f(u.tear, c.tear || 0); gl.uniform1f(u.dim, c.dim || 0); gl.uniform1f(u.flash, c.flash || 0);
  gl.enable(gl.DEPTH_TEST); gl.uniform1f(u.mode, 1); for (const z of c.mince ? [-.018] : [-.028, -.010]) { gl.uniform1f(u.Z, z); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); }
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, c.mask ? c.mask.t : null); bind(gl, c.tex.t, c.back.t); gl.uniform2f(u.X, 1 / c.tex.w, 1 / c.tex.h); gl.uniform1f(u.mode, 0); gl.uniform1f(u.rare, c.rare ? c.rare.t : 0); if (c.rare && c.rare.t === 5) { const l = c.liq || LIQ0, r = c.rare.rond || [.5, .5, .4, 2]; gl.uniform4f(u.Liq, l.x, l.y, l.r, l.a); gl.uniform4f(u.Rond, r[0], r[1], r[2], r[3]); } if (c.rare) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, c.rare.a.t); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, (c.rare.b || c.rare.a).t); gl.activeTexture(gl.TEXTURE0); } gl.uniform1f(u.foil, c.foil || 0); gl.uniform1f(u.gold, c.gold || 0); gl.uniform1f(u.glow, c.glow || 0); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.uniform1f(u.Z, 0); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, c.maskB ? c.maskB.t : null); gl.activeTexture(gl.TEXTURE0); gl.cullFace(gl.FRONT); gl.uniform1f(u.Z, -.034); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST);
}
function shade(X, M, S, soft, a) { const { gl, u, n } = X; gl.uniform1f(u.mg, 0); gl.uniformMatrix4fv(u.M, false, M); gl.uniform2f(u.S, S[0] + soft, S[1] + soft); gl.uniform2f(u.A, 0, 0); gl.uniform4f(u.B, 0, 1, 0, 9); gl.uniform1f(u.Z, 0); gl.uniform1f(u.soft, soft); gl.uniform1f(u.alpha, a); gl.uniform1f(u.mode, 2); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); }

/* ---------- le sachet : un booster en plastique métallisé, soudé en haut et en bas ----------
   Deux feuilles gonflées (devant, dos) et la languette du haut, qui se déchire en suivant le doigt. */
const NOI = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cut(float x){return .795+(noise(vec2(x*2.3,4.))-.5)*.050+(noise(vec2(x*17.,9.))-.5)*.020+(noise(vec2(x*61.,2.))-.5)*.009;}`;
const PVS = `precision highp float;attribute vec2 a;uniform mat4 P,M;uniform float side,piece,tip,dir,mouth,flat_;varying vec2 q;varying vec3 w,t,b;varying float s0;const float R=1.54,YS=.865;
${NOI}
vec3 shape(vec2 p){float ax=abs(p.x),yy=p.y/YS;float hx=pow(max(0.,1.-pow(ax,3.2)),.58),hy=abs(yy)<1.?pow(max(0.,1.-pow(abs(yy),3.4)),.62):0.;float k=hx*hy;
 float h=(.155-.075*flat_)*k+(noise(p*vec2(2.1,2.9)+side*7.)-.5)*.048*k+(noise(p*vec2(5.,4.)+side*3.)-.5)*.009*k;h+=sin(p.x*17.+noise(p*3.+side)*6.)*.009*smoothstep(.55,.84,abs(p.y))*step(abs(p.y),YS)*hx;
 vec3 o=vec3(p.x*(1.-.050*hy*(1.-.4*p.y*p.y)),p.y*R,side*h+(abs(p.y)>YS?sin(p.x*3.1+p.y*2.)*.012:0.));
 float X=p.x*dir,s=tip-X;
 if(piece<.5){float m=mouth*smoothstep(0.,.5,s)*smoothstep(.20,.80,p.y);o.z+=side*(.03+.15*hx)*m;}
 else if(s>0.){float r=.40,an=min(s/r,2.55),st=max(0.,s-r*an);float sx=r*sin(an)+st*cos(an),sl=r*(1.-cos(an))+st*sin(an);o.x=(tip-sx)*dir;o+=normalize(vec3(0.,.62,.80))*sl*.92;o.y+=(p.y-.8)*.2*sin(an);}
 return o;}
void main(){vec2 p=a;if(piece>.5)p.y=mix(.74,1.,a.y*.5+.5);else p.y=mix(-1.,.84,a.y*.5+.5);q=p;s0=tip-p.x*dir;vec3 o=shape(p);float e=.012;vec3 dx=shape(p+vec2(e,0.))-o,dy=shape(p+vec2(0.,e))-o;t=mat3(M)*dx;b=mat3(M)*dy;vec4 v=M*vec4(o,1.);w=v.xyz;gl_Position=P*v;}`;
const PFS = `precision highp float;uniform sampler2D T;uniform float side,piece,tip,dir,alpha,time,px;varying vec2 q;varying vec3 w,t,b;varying float s0;const float YS=.865;
${NOI}
uniform sampler2D Rel;
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
/* RELIEF */
float ridge(vec2 p){float n=noise(p);return pow(1.-abs(2.*n-1.),3.);}
float hgt(vec2 p){float ed=smoothstep(.35,.95,abs(p.x)),en=smoothstep(.40,.84,abs(p.y)),c=step(YS,abs(p.y));float h=ridge(p*vec2(1.9,2.5)+3.+side*5.)*.021*(.35+.65*max(ed,en))+ridge(p*vec2(6.+4.*en,5.+3.*ed-2.*en)+9.)*.0075*smoothstep(.25,1.,max(ed,en))+noise(p*vec2(30.,36.))*.0004;return mix(h,(.5+.5*sin(p.x*150.))*.0085+ridge(p*4.)*.006,c);}
float hsoft(vec2 p){float en=smoothstep(.30,.84,abs(p.y)),ed=smoothstep(.3,.95,abs(p.x));return ridge(p*vec2(1.9,2.5)+3.+side*5.)*.023*(.4+.6*max(ed,en))+noise(p*vec2(4.+3.*en,3.2))*.024+step(YS,abs(p.y))*(.5+.5*sin(p.x*150.))*.006;}
/* FIN */
float box(vec2 r,vec2 c,vec2 s,float e){vec2 d=abs(r-c)-s;return (1.-smoothstep(-e,e,d.x))*(1.-smoothstep(-e,e,d.y));}
/* studio photo : de grandes boîtes à lumière, c'est leur reflet net qui fait le plastique */
vec3 env(vec3 r,float e){float g=.20+.34*smoothstep(-.4,1.,r.y)+.12*smoothstep(.2,-.9,r.y);vec3 c=vec3(g)*vec3(1.,.95,1.02);c+=vec3(3.1,3.05,2.9)*box(r.xy,vec2(-.42,.46),vec2(.17,.36),e);c+=vec3(2.1,2.15,2.3)*box(r.xy,vec2(.58,.18),vec2(.07,.62),e);c+=vec3(1.0,.93,.84)*box(r.xy,vec2(.10,-.62),vec2(.55,.10),e*1.6);c+=vec3(.55)*box(r.xy,vec2(-.86,0.),vec2(.05,.7),e);return c;}
void main(){float ff=gl_FrontFacing?1.:0.;bool inner=side>0.?ff<.5:ff>.5;float torn=smoothstep(-.02,.0,s0);
 float ly=cut(q.x)+(piece<.5&&side<0.?.018:0.),cov=1.,dT=piece<.5?ly-q.y:q.y-ly;cov*=smoothstep(-px,px,dT+(1.-torn)*.03);
 float saw=1.-.016*abs(fract(q.x*24.)*2.-1.);cov*=smoothstep(-px,px,saw-abs(q.y))*smoothstep(0.,2.*px,1.-abs(q.x));if(cov<.01)discard;
 vec3 N=normalize(cross(t,b)),Tn=normalize(t),Bn=normalize(b),V=normalize(-w);vec4 re=texture2D(Rel,q*.5+.5);vec2 g1=(re.rg-.50196)*4.,g2=re.ba-.50196;if(side<0.)N=-N;
 vec3 n=normalize(N-(Tn*g1.x+Bn*g1.y)*1.15);vec3 ns=normalize(N-(Tn*g2.x+Bn*g2.y)*1.1);if(inner)n=-n;if(dot(n,V)<0.)n=normalize(n-V*dot(n,V)*1.05);
 vec2 uv=vec2((q.x*side*.5+.5)*.5,.5-q.y*.5);vec3 al=pow(texture2D(T,uv).rgb,vec3(2.2));vec3 mk=texture2D(T,uv+vec2(.5,0.)).rgb;float me=mk.r;
 vec3 R=reflect(-V,n);float fr=pow(1.-max(dot(n,V),0.),5.);vec3 L=normalize(vec3(-.5,.8,1.1));float df=max(dot(n,L),0.)*.85+.20;vec3 c;
 if(inner){float d2=smoothstep(.0,.5,.8-q.y);c=vec3(.95,.62,.80)*(env(R,.35)*.7+df*.45)*(piece<.5?1.-.75*d2:1.);}
 else{vec3 ink=al*df*1.02;vec3 foil=al*(env(R,.20)*1.45+.30+df*.34);c=mix(ink,foil,me);
  float ph=dot(n,V)*9.+q.x*2.2+q.y*3.1+n.x*5.;vec3 rb=.5+.5*cos(6.2832*(vec3(ph)+vec3(0.,.33,.67)));c+=rb*mk.b*lum(env(R,.4))*.40;
  c+=max(env(reflect(-V,ns),.17)-.34,0.)*(.07+.7*fr);}
 float bite=(1.-smoothstep(.0,.020+.012*noise(vec2(q.x*40.,1.)),dT))*torn;c=mix(c,vec3(1.,.97,.99)*(df+.25),bite*.92);
 c=c/(1.+c*.20);c=pow(max(c,0.),vec3(1./2.2));float A=cov*alpha;gl_FragColor=vec4(c*A,A);}`;
/* la même fonction que dans le sachet, gravée dans une image : pentes fines (rouge, vert) et douces (bleu, transparence) */
const GRAVE = 'precision highp float;varying vec2 q;const float YS=.865,side=1.;\n' + NOI + PFS.slice(PFS.indexOf('/* RELIEF */'), PFS.indexOf('/* FIN */')) + 'void main(){float e=.0035,h0=hgt(q);vec2 a=vec2((hgt(q+vec2(e,0.))-h0)/e,(hgt(q+vec2(0.,e))-h0)/(e*1.54));float k=hsoft(q);vec2 b=vec2((hsoft(q+vec2(.008,0.))-k)/.008,(hsoft(q+vec2(0.,.008))-k)/.0123);gl_FragColor=clamp(vec4(a*.25,b)+.50196,0.,1.);}';
const PFS2 = PFS.slice(0, PFS.indexOf('/* RELIEF */')) + PFS.slice(PFS.indexOf('/* FIN */'));
const PX = 56, PY = 64;
function packer(X) {
  if (X.pk) return X.pk; const { gl } = X, sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); return q; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, PVS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, PFS2)); gl.bindAttribLocation(p, X.loc, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const v = [], ix = []; for (let j = 0; j <= PY; j++) for (let i = 0; i <= PX; i++) v.push(i / PX * 2 - 1, j / PY * 2 - 1); for (let j = 0; j < PY; j++) for (let i = 0; i < PX; i++) { const a = j * (PX + 1) + i, b = a + PX + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, X.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, X.ib);
  /* gravure du relief, une seule fois */
  const T6 = gl.createTexture(), S = 1024; { const pg = gl.createProgram(), fb = gl.createFramebuffer(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 q;void main(){q=a;gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, GRAVE)); gl.bindAttribLocation(pg, X.loc, 'a'); gl.linkProgram(pg); if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pg));
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, T6); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T6, 0); gl.useProgram(pg); gl.viewport(0, 0, S, S); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.drawElements(gl.TRIANGLES, X.n, gl.UNSIGNED_SHORT, 0); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteProgram(pg);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0); gl.useProgram(X.p); }
  const u = {}; for (const k of ['Rel', 'P', 'M', 'T', 'side', 'piece', 'tip', 'dir', 'mouth', 'flat_', 'alpha', 'time', 'px']) u[k] = gl.getUniformLocation(p, k);
  X.pk = { /* part : 'dos', 'face' ou 'haut' */
    draw(part, tex, P, M, st) {
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.vertexAttribPointer(X.loc, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.t); gl.uniform1i(u.T, 0); gl.uniform1i(u.Rel, 6);
      gl.uniformMatrix4fv(u.P, false, P); gl.uniformMatrix4fv(u.M, false, M); gl.uniform1f(u.side, part === 'dos' ? -1 : 1); gl.uniform1f(u.piece, part === 'haut' ? 1 : 0); gl.uniform1f(u.tip, -1.02 + 2.06 * st.p); gl.uniform1f(u.dir, st.dir); gl.uniform1f(u.mouth, st.mouth); gl.uniform1f(u.flat_, st.flat); gl.uniform1f(u.alpha, st.a); gl.uniform1f(u.time, st.t); gl.uniform1f(u.px, st.px);
      gl.enable(gl.DEPTH_TEST); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(X.p); gl.bindBuffer(gl.ARRAY_BUFFER, X.vb); gl.vertexAttribPointer(X.loc, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, X.ib);
    } }; return X.pk;
}
/* photo d'un sachet fermé, pour la boutique */
function packShot(art, w, h, rx = -.10, ry = .42, rz = -.05) {
  const X = context(); if (!X) return null; const { gl, cv, u } = X, K = packer(X), F = 1 / Math.tan(.33), CAM = 5.2; cv.width = w; cv.height = h; const P = new Float32Array([F / (w / h), 0, 0, 0, 0, F, 0, 0, 0, 0, -1.02, -1, 0, 0, -.2, 0]), s = Math.min(CAM / F / 1.62, CAM / F * w / h / 1.12), tex = texture(gl, art);
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthRange(0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(u.P, false, P); gl.uniform1f(u.nuit, 0); const M = mul(mul(T(0, 0, -CAM), RZ(rz)), mul(RX(rx), mul(RY(ry), SC(s)))), st = { p: 0, dir: 1, mouth: 0, flat: 0, a: 1, t: 0, px: 1.5 / w };
  shade(X, mul(T(s * .07, -s * .10, -CAM - .3), SC(s * .96)), [1, 1.54], .22, .55); K.draw('dos', tex, P, M, st); K.draw('face', tex, P, M, st); K.draw('haut', tex, P, M, st); const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(cv, 0, 0); gl.deleteTexture(tex.t); return o;
}

/* ---------- petites scènes ---------- */
let shared = null;
function context() { /* contexte perdu, ou reflets simplifiés depuis la dernière fois : on refait */ if (shared && shared.gl && (shared.gl.isContextLost() || shared.leger !== QUAL.leger && !(shared.pile && shared.pile.length))) { const x = shared.gl.getExtension('WEBGL_lose_context'); shared.cv.remove(); shared = null; if (x) x.loseContext(); } if (shared) return shared.gl ? shared : null; const cv = document.createElement('canvas'); shared = build(cv, {}) || { gl: null }; return shared.gl ? shared : null; }
function scene(canvas, list, o = {}) {
  const X = context(); if (!X) return null; const { gl, u, cv } = X; /* le rendu 3D s'affiche directement, juste au-dessus du canevas qui reçoit les doigts */ cv.className = 'gl'; cv.setAttribute('aria-hidden', 'true'); /* si deux scènes sont ouvertes, seule la dernière se dessine ; l'autre reprend l'écran à sa fermeture */ const moi = {}; (X.pile = X.pile || []).push(moi); moi.canvas = canvas; canvas.after(cv); /* le canevas sous le rendu ne sert qu'à recevoir les doigts : invisible, il ne coûte plus rien à afficher */ canvas.style.opacity = '0'; const vus = new Map(), jette = s => { if (s && s.jetable) s.width = s.height = 0; }, tx = (s, m) => { if (!vus.has(s)) { vus.set(s, texture(gl, s, m)); jette(s); } return vus.get(s); };
  /* les images d'une carte partent dans la puce quand elle va paraître, une carte à la fois : pas d'arrêt au début d'une partie */
  const prete = c => { const s = c.src; if (!s) return true; if (s.tard) return false; c.src = null; c.tex = texture(gl, s.front); jette(s.front); c.back = s.back ? tx(s.back) : c.tex; c.mask = s.mask ? tx(s.mask) : null; c.maskB = s.maskB ? tx(s.maskB) : null; c.rare = s.rare ? { t: s.rare.t, rond: s.rare.rond, a: tx(s.rare.a), b: s.rare.b ? texture(gl, s.rare.b, s.rare.t === 3 ? 'L' : true) : null } : null; return true; }; QUAL.debut(); let ver = 0, dens = 1, PW = 1, PH = 1, W = 0, H = 0, raf = 0, alive = true, t0 = performance.now(), last = t0, grab = null, endormi = false;
  const cards = list.map((c, i) => ({ i, src: c, tex: null, back: null, mask: null, maskB: null, rare: c.rare ? { t: c.rare.t } : null, film: !!c.film, sage: false, rest: c.plat ? 1 : 0, drag: false, lock: false, dx: 0, data: c.data, foil: c.foil ? 1 : 0, gold: +c.gold || 0, ar: c.front ? c.front.height / c.front.width : 894 / 640, x: 0, y: 0, s: 1, rx: 0, ry: c.flipped ? Math.PI : 0, rz: 0, vx: 0, vy: 0, tx: 0, ty: c.flipped ? Math.PI : 0, a: 1, glow: 0, lift: 0, home: c.flipped ? Math.PI : 0, fx: 0, fy: 0, vfx: 0, vfy: 0, px: null, py: 0 }));
  const pk = o.pack ? Object.assign({ tex: texture(gl, o.pack.art), x: 0, y: 0, rx: 0, ry: 0, rz: 0, vx: 0, vy: 0, tx: 0, ty: 0, p: 0, to: 0, dir: 1, mouth: 0, flat: 0, a: 1, open: false, strip: null, done: 0, w: 100, rip: 0, jolt: 0 }, {}) : null; if (pk) for (const c of cards) { c.a = 0; }
  const pad = o.pad || 0, packW = () => Math.min(W * .74, (H - 2 * pad) * .94 / 1.54);
  function lay() { W = canvas.clientWidth; H = canvas.clientHeight; ver = QUAL.v; dens = QUAL.pour(W, H); PW = Math.max(1, Math.round(W * dens)); PH = Math.max(1, Math.round(H * dens)); if (o.layout) o.layout(cards, W, H - 2 * pad); else for (const c of cards) { c.w = Math.min(W * .74, H * .88 / c.ar); c.x = 0; c.y = 0; } if (pk) pk.w = packW(); }
  const F = 1 / Math.tan(.33), CAM = 5.2; let tic = t0;
  let tours = 0;
  function draw(now) {
    if (!alive) return; if (gl.isContextLost()) { stop(); if (root.CARD3D.onPerte) root.CARD3D.onPerte(); return; } raf = requestAnimationFrame(draw); if (!canvas.isConnected) return stop(); if (endormi || X.pile[X.pile.length - 1] !== moi) { last = tic = now; return; }
    /* rien ne bouge vraiment : une image sur deux suffit, le téléphone chauffe moins */
    const vif = !!grab || !!(pk && pk.a > .01) || !!o.vif || cards.some(c => Math.abs(c.vx) + Math.abs(c.vy) > .4 || Math.abs(c.vfx) > .5 || c.glow > .05 || Math.abs(c.dx) > .5 || c.film || c.e0 !== c.x + c.y * 3 + c.s * 500 + c.a * 700 + (c.dim || 0) * 900 + c.home); if (vif) QUAL.note(now - tic); tic = now; if (QUAL.passe(now, vif)) return; if (ver !== QUAL.v) { ver = QUAL.v; dens = QUAL.pour(W, H); PW = Math.round(W * dens); PH = Math.round(H * dens); } const dt = Math.min(.04, Math.max(.001, (now - last) / 1000)); last = now; const time = (now - t0) / 1000;
    if (cv.width !== PW || cv.height !== PH) { cv.width = PW; cv.height = PH; }
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthRange(0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(u.P, false, new Float32Array([F / (W / H), 0, 0, 0, 0, F, 0, 0, 0, 0, -1.02, -1, 0, 0, -.2, 0])); gl.uniform1f(u.time, time); gl.uniform1f(u.nuit, o.nuit ? 1 : 0); const px = 2 * CAM / F / H, PM = new Float32Array([F / (W / H), 0, 0, 0, 0, F, 0, 0, 0, 0, -1.02, -1, 0, 0, -.2, 0]); let front = null;
    if (pk && pk.a > .01) { /* le sachet : dos, puis les cartes, puis la face et la languette */
      const held = grab && grab.pk, k = held ? 130 : 46, dm = held ? 17 : 8, ax = pk.tx + (held ? 0 : Math.sin(time * 1.1) * .10), ay = pk.ty + (held ? 0 : Math.sin(time * .8) * .30); pk.vx += ((ax - pk.rx) * k - pk.vx * dm) * dt; pk.vy += ((ay - pk.ry) * k - pk.vy * dm) * dt; pk.rx += pk.vx * dt; pk.ry += pk.vy * dt;
      const was = pk.p; pk.p += (pk.to - pk.p) * Math.min(1, dt * (pk.auto ? 7 : 22)); if (pk.p - was > .0002) { pk.rip += pk.p - was; if (pk.rip > .035) { pk.rip = 0; pk.rz = (Math.random() - .5) * .035; if (o.onRip) { const e = pk.dir * (-1.02 + 2.06 * pk.p); o.onRip(pk.p, pk.x + e * pk.w / 2, pk.y - pk.w / 2 * 1.54 * .80); } } } pk.rz *= Math.pow(.01, dt); if (pk.p > .975 && !pk.open) { pk.open = true; pk.t1 = time; grab = null; if (o.onOpen) o.onOpen(pk); }
      pk.mouth += ((pk.open ? 1 : pk.p * .45) - pk.mouth) * Math.min(1, dt * 7);
      const s = pk.w * px / 2, st = { p: pk.p, dir: pk.dir, mouth: pk.mouth, flat: pk.flat, a: pk.a, t: time, px: 1.1 / (pk.w * dens) }, M = mul(mul(T(pk.x * px, -pk.y * px, -CAM), RZ(pk.rz)), mul(RX(pk.rx), mul(RY(pk.ry), SC(s)))), K = packer(X);
      gl.depthRange(.985, 1); shade(X, mul(T((pk.x * px) + s * .10 - pk.ry * .1, -pk.y * px - s * .14, -CAM - .45), mul(RY(pk.ry * .4), SC(s * .96))), [1, 1.50], .26, .55 * pk.a); gl.depthRange(.97, .984); K.draw('dos', pk.tex, PM, M, st);
      front = () => { gl.depthRange(.03, .06); K.draw('face', pk.tex, PM, M, st); let SM = M, q = Object.assign({}, st); if (pk.open) { const t2 = time - pk.t1, D = pk.dir; q.a = pk.a * Math.max(0, 1 - Math.max(0, t2 - .45) * 2.2); q.p = 1; SM = mul(T((D * (.5 + t2 * 2.4) * t2 * 1.5) * s * 1.2, (t2 * 2.2 - t2 * t2 * 4.6) * s, t2 * .9), mul(M, mul(T(0, 1.25, 0), mul(RZ(-D * t2 * 4.2), mul(RY(D * t2 * 3), T(0, -1.25, 0)))))); } if (q.a > .01) { gl.depthRange(0, .029); K.draw('haut', pk.tex, PM, SM, q); } };
    }
    (cards.some(c => c.top) ? cards.slice().sort((a, b) => (a.top || 0) - (b.top || 0)) : cards).forEach((c, i) => { if (c.a < .01) return; if (c.src && !prete(c)) return; const cache = cards.find(q => q !== c && q.top && !c.top && q.a > .99 && Math.abs(c.x - q.x) + c.w * c.s * .56 < q.w * q.s * .47 && Math.abs(c.y - q.y) + c.w * c.s * c.ar * .56 < q.w * q.s * q.ar * .47); c.mince = QUAL.leger || c.w * c.s < 150;
      c.e0 = c.x + c.y * 3 + c.s * 500 + c.a * 700 + (c.dim || 0) * 900 + c.home; const held = grab && grab.c === c, idle = held ? 0 : 1, sw = (o.still ? .75 : 1) * (1 - c.rest) * (calm ? 0 : 1), ax = c.tx + idle * Math.sin(time * .9 + c.i * 1.7) * .10 * sw, /* une carte animée se balance davantage : on voit tout de suite qu'elle bouge */ anim = c.rare && (c.rare.t === 2 || c.rare.t > 3) && Math.cos(c.home) * (c.rare.t === 4 ? -1 : 1) > 0 && c.w * c.s > 150, ay = c.ty + (anim ? idle * Math.sin(time * 1.5 + c.i * 2.1) * .36 * (1 - c.rest) * (calm ? 0 : 1) : idle * Math.sin(time * .62 + c.i * 2.1) * .20 * sw), k = held ? 220 : 60, dm = held ? 24 : 9;
      c.vx += ((ax - c.rx) * k - c.vx * dm) * dt; c.vy += ((ay - c.ry) * k - c.vy * dm) * dt; c.rx += c.vx * dt; c.ry += c.vy * dt; c.lift += ((held ? 1 : 0) - c.lift) * Math.min(1, dt * 10); c.glow *= Math.pow(.02, dt);
      /* la feuille plie avec le mouvement, puis vibre */
      if (c.px === null) { c.px = c.x; c.py = c.y; } const mvx = (c.x - c.px) / dt, mvy = (c.y - c.py) / dt; c.px = c.x; c.py = c.y; const bx = clamp(-c.vy * .045 + mvx * .00036, .45) + (held ? .06 : .025), by = clamp(c.vx * .036 - mvy * .00036, .30); c.vfx += ((bx - c.fx) * 260 - c.vfx * 17) * dt; c.vfy += ((by - c.fy) * 260 - c.vfy * 17) * dt; c.fx += c.vfx * dt; c.fy += c.vfy * dt;
      if (anim && c.rare.t === 5) { /* le liquide suit la carte avec du retard, puis les paillettes retombent */
        const l = c.liq || (c.liq = { x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, a: 1, son: 0 }), go = Math.min(1, Math.hypot(c.vx, c.vy) * .16 + Math.hypot(mvx, mvy) * .0006); l.a += (Math.max(go, l.a) - l.a) * Math.min(1, dt * 9); l.a *= Math.pow(.62, dt); if (l.a < .22) l.a = .22;
        l.vx += (-c.vy * .30 + Math.sin(c.ry - c.home) * .5 * l.a - l.vx * 1.7) * dt; l.vy += (c.vx * .30 + .34 * l.a - l.vy * 1.7) * dt; l.vr += (c.vy * .9 * (c.i % 2 ? -1 : 1) - l.vr * 1.2) * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.r += l.vr * dt * .5;
        if (held && go > .55 && time > l.son) { l.son = time + .16; if (root.CARD3D.onSecoue) root.CARD3D.onSecoue(go); }
      } else if (anim) { const g = Math.floor((1.5 + Math.tan(clamp(c.ry - c.home, 1.2)) * 2.1) * 2); if (g !== c.pas) { if (held && c.pas !== undefined && root.CARD3D.onStrie) root.CARD3D.onStrie(); c.pas = g; } }
      if (!held && c.dx) { c.dx *= Math.pow(.0004, dt); if (Math.abs(c.dx) < .5) c.dx = 0; } if (cache) return; /* entièrement derrière la carte agrandie : inutile de la dessiner */ const s = c.w * px / 2 * c.s * (1 + c.lift * .05), S = [1, c.ar], X0 = (c.x + c.dx) * px, Y0 = -c.y * px, lo = .96 - .88 * (i + 1) / (cards.length + 1); gl.depthRange(lo, lo + .8 / (cards.length + 2)); const wy = c.ry - Math.PI * Math.round(c.ry / Math.PI); /* de profil, la carte fait une ombre étroite */ const SO = [Math.max(.12, Math.abs(Math.cos(wy))), c.ar];
      if (c.film) { const e = Math.min(1, dt * 16); if (!c.f) c.f = { d: [.76, -.65], w: 3, but: 3, bd: [.76, -.65] }; const f = c.f; f.w += (f.but - f.w) * e; for (const k of [0, 1]) f.d[k] += (f.bd[k] - f.d[k]) * e; const l = Math.hypot(f.d[0], f.d[1]) || 1; c.B = [f.d[0] / l, f.d[1] / l, 6, f.w, 2.75]; } else shade(X, mul(T(X0 + s * .06 - wy * .06, Y0 - s * (.10 + c.lift * .07), -CAM - .25), mul(RX(c.rx * .3), mul(RY(wy * .3), SC(s)))), SO, .30, (QUAL.leger ? .80 : .62) * c.a); if (!c.film && !QUAL.leger) shade(X, mul(T(X0 + s * .02, Y0 - s * .035, -CAM - .06), mul(RZ(c.rz), mul(RX(c.rx * .6), mul(RY(wy * .6), SC(s))))), SO, .07, .42 * c.a * (1 - c.lift * .6)); sheet(X, c, mul(mul(T(X0, Y0, -CAM), RZ(c.rz - c.dx / W * .35)), mul(RX(c.rx), mul(RY(c.ry), SC(s)))), S);
    }); if (front) front(); /* pendant ce temps, on prépare la suivante */ if (++tours % (vif ? 5 : 2) === 0) { const c = cards.find(c => c.src && !c.src.tard); if (c) prete(c); }
    /* les points du doigt sont traités une fois par image, pas à chaque mouvement */ if (grab && grab.pts && grab.pts.length > 1) { const p = grab.pts; grab.pts = [p[p.length - 1]]; o.onFrotte(grab.c, p); }
  }
  const hit = e => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left - W / 2, y = e.clientY - r.top - H / 2; let b = null; for (const c of cards) if (!c.lock && c.a > .3 && Math.abs(x - c.x) < c.w * c.s / 2 + 6 && Math.abs(y - c.y) < c.w * c.s * c.ar / 2 + 6 && !(b && b.top)) b = c; return b; };
  function downPack(e) { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left - W / 2 - pk.x) / (pk.w / 2), y = -(e.clientY - r.top - H / 2 - pk.y) / (pk.w / 2 * 1.54); if (Math.abs(x) > 1.35 || Math.abs(y) > 1.25) return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch (q) {} grab = { pk: true, id: e.pointerId, x: e.clientX, y: e.clientY, x0: x, top: y > .38, d: 0, t: performance.now() }; pk.ty = x * .36; pk.tx = -y * .22; if (o.onGrab) o.onGrab(pk); }
  /* la déchirure part d'un bord et suit le doigt */
  function movePack(e) { const r = canvas.getBoundingClientRect(), dx = e.clientX - grab.x, dy = e.clientY - grab.y, x = (e.clientX - r.left - W / 2 - pk.x) / (pk.w / 2); grab.d = Math.max(grab.d, Math.hypot(dx, dy)); if (grab.top) { if (pk.p < .03 && Math.abs(dx) > 6) pk.dir = dx > 0 ? 1 : -1; if (Math.abs(dx) > 6) { const t2 = (Math.max(-1.02, Math.min(1.06, x * pk.dir)) + 1.02) / 2.06; pk.to = Math.max(pk.to, t2); if (pk.to > .86) { pk.auto = true; pk.to = 1.02; } pk.ty = pk.dir * (pk.p - .5) * .5; pk.tx = -.16; } } else { const lim = (v, m) => m * Math.tanh(v / m); pk.ty = lim(grab.x0 * .36 + dx / pk.w * 1.8, 1.1); pk.tx = lim(dy / pk.w * 1.5, .7); } }
  function down(e) { if (pk && !pk.open) return downPack(e); const c = hit(e); if (!c) { if (o.onVide) o.onVide(); return; } e.preventDefault(); if (c.film || o.frotte && o.frotte(c)) { try { canvas.setPointerCapture(e.pointerId); } catch (x) {} const q = dans(e, c); grab = { id: e.pointerId, c, t: performance.now(), d: 0, x: e.clientX, y: e.clientY, u: q[0], v: q[1], sorte: c.film ? 'film' : 'frotte' }; if (c.film) { const f = c.f, M = 1 / Math.hypot(1, c.ar); grab.f0 = [q[0] * 2 - 1, (1 - q[1] * 2) * c.ar]; grab.neuf = f.but > 1.4; if (grab.neuf) { /* on attrape toujours le coin le plus proche */ grab.f0 = [grab.f0[0] < 0 ? -1 : 1, grab.f0[1] < 0 ? -c.ar : c.ar]; } grab.w0 = f.but; } else grab.pts = [q, q]; if (o.onGrab) o.onGrab(c); return; } try { canvas.setPointerCapture(e.pointerId); } catch (x) {} grab = { c, id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), d: 0, vx: 0, lx: e.clientX }; const r = canvas.getBoundingClientRect(); grab.ox = (e.clientX - r.left - W / 2 - c.x) / (c.w / 2); grab.oy = (e.clientY - r.top - H / 2 - c.y) / (c.w * c.ar / 2); c.ty = c.home + grab.ox * .34; c.tx = grab.oy * .26; if (o.onGrab) o.onGrab(c); }
  /* position du doigt sur la carte, de 0 à 1 */
  const dans = (e, c) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - W / 2 - c.x) / (c.w * c.s) + .5, (e.clientY - r.top - H / 2 - c.y) / (c.w * c.s * c.ar) + .5]; };
  function moveFilm(e) { const c = grab.c, f = c.f, q = dans(e, c), p = [q[0] * 2 - 1, (1 - q[1] * 2) * c.ar], m = Math.hypot(1, c.ar), a = [grab.f0[0] - p[0], grab.f0[1] - p[1]], l = Math.hypot(a[0], a[1]); if (l < .06) return; if (grab.neuf) { f.bd = [a[0] / l, a[1] / l]; f.but = ((grab.f0[0] + p[0]) * f.bd[0] + (grab.f0[1] + p[1]) * f.bd[1]) / 2; } else f.but = Math.min(m, grab.w0 - Math.max(0, a[0] * f.bd[0] + a[1] * f.bd[1]) * .5); const pr = Math.max(0, Math.min(1, (m - f.but) / (2 * m))); if (o.onPele) o.onPele(c, pr); if (pr > .60) { grab = null; f.but = -m - 1.2; c.lock = true; if (o.onPele) o.onPele(c, 1); if (o.onDecolle) o.onDecolle(c); } }
  function move(e) { if (!grab || e.pointerId !== grab.id) return; if (grab.sorte === 'film') return moveFilm(e); if (grab.sorte) { const q = dans(e, grab.c); grab.d = Math.max(grab.d, Math.hypot(e.clientX - grab.x, e.clientY - grab.y)); grab.c.tx = (q[1] - .5) * .10; grab.c.ty = grab.c.home + (q[0] - .5) * .12; grab.pts.push(q); return; } if (grab.pk) return movePack(e); const c = grab.c, dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.d = Math.max(grab.d, Math.hypot(dx, dy)); grab.vx = grab.vx * .6 + (e.clientX - grab.lx) * .4; grab.lx = e.clientX; const lim = (v, m) => m * Math.tanh(v / m); c.ty = c.home + lim(grab.ox * .34 + dx / c.w * 1.9, 1.15); c.tx = lim(grab.oy * .26 + dy / c.w * 1.6, .8); if (c.drag) { c.dx = dx; c.ty = c.home + lim(dx / c.w * .5, .45); if (o.onDrag) o.onDrag(c, dx); } }
  function up(e) { if (!grab || e.pointerId !== grab.id) return; if (grab.sorte) { const q = grab; grab = null; if (q.sorte === 'frotte') { if (q.pts.length > 1) o.onFrotte(q.c, q.pts); q.c.tx = 0; q.c.ty = q.c.home; if (o.onFrotteFin) o.onFrotteFin(q.c, q.d); } return; } if (grab.pk) { const { d, t } = grab; grab = null; pk.tx = pk.ty = 0; if (pk.to > .62 || (d < 9 && performance.now() - t < 420)) { pk.auto = true; pk.to = 1.02; } return; } const { c, d, t, vx } = grab; grab = null; if (c.drag) { const far = Math.abs(c.dx) > Math.min(90, W * .2) || Math.abs(vx) > 11 && Math.abs(c.dx) > 30, dir = Math.sign(c.dx); c.tx = 0; c.ty = c.home; if (far && o.onSwipe) { o.onSwipe(c, dir); return; } if (o.onDrag) o.onDrag(c, 0); c.back0 = 1; } else if (Math.abs(vx) > 13 && !c.sage) c.home += Math.sign(vx) * Math.PI * 2; c.tx = 0; c.ty = c.home; if (d < 8 && performance.now() - t < 420 && o.onTap) o.onTap(c); }
  canvas.style.touchAction = 'none'; canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const ro = new ResizeObserver(lay); ro.observe(canvas); lay(); raf = requestAnimationFrame(draw);
  function stop() { if (!alive) return; alive = false; cancelAnimationFrame(raf); ro.disconnect(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); X.pile.splice(X.pile.indexOf(moi), 1); if (X.pile.length) X.pile[X.pile.length - 1].canvas.after(cv); else { cv.remove(); cv.width = cv.height = 1; /* rend la mémoire de l'écran */ } for (const c of cards) { if (c.src) continue; gl.deleteTexture(c.tex.t); gl.deleteTexture(c.back.t); for (const m of [c.mask, c.maskB, c.rare && c.rare.a, c.rare && c.rare.b]) if (m) gl.deleteTexture(m.t); } if (pk) gl.deleteTexture(pk.tex.t); }
  /* « tard » : une carte pas encore peinte. On les peint une par une pendant que la scène vit déjà. */
  const toutes = (async () => { for (const c of cards) { if (!c.src || !c.src.tard) continue; await new Promise(r => setTimeout(r, QUAL.leger ? 30 : 8)); if (!alive) return; const f = await c.src.tard(); if (!alive) { jette(f.front); jette(f.back); return; } c.src = { ...c.src, ...f, tard: null }; } })().catch(e => console.error(e));
  return { cards, stop, lay, toutes, dort(v) { endormi = v; }, /* redessine la face d'une carte sans recréer sa texture */ retouche(c, f) { prete(c); upload(gl, c.tex.t, f); }, /* ce qu'il reste de la couche d'argent */ gratte(c, reste) { prete(c); upload(gl, c.rare.b.t, reste, 'L'); }, habille(c, f) { prete(c); for (const [k, v] of [['tex', f.front], ['back', f.back], ['mask', f.mask], ['maskB', f.maskB]]) { c[k] = texture(gl, v); jette(v); } }, pack: pk, get W() { return W; }, get H() { return H; }, flip(c, on) { if (on === false) { c.home = Math.round(c.home / (2 * Math.PI)) * 2 * Math.PI; c.ty = c.home; return; } c.home = Math.round(c.home / (2 * Math.PI)) * 2 * Math.PI + Math.PI; c.ty = c.home; } };
}

const safe = f => { try { return f(); } catch (e) { console.error(e); return null; } };
/* sans 3D, les cartes restent jouables en 2D ; les sachets, les stickers à décoller et les cartes à gratter ont déjà leur version sans 3D */
const sure = (canvas, L, o = {}) => { const s = safe(() => scene(canvas, L, o)); if (s) return s; root.SECOURS.note('cartes', '3D refusée'); return o.pack || o.onFrotte || L.some(c => c.film) ? null : root.SECOURS.cartes(canvas, L, o); };
root.CARD3D = { scene: sure, packShot: (...a) => safe(() => packShot(...a)), ok: () => !!safe(context) };
})(window);
