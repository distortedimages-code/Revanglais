/* Les squishies à liquide : une peau transparente, et dedans un vrai liquide.
   - le niveau reste horizontal quand on penche, le volume est conservé, la surface a de l'élan et fait des vagues ;
   - des fruits, des glaçons ou des perles flottent, tombent, se cognent et fuient le doigt ;
   - des bulles montent, la mousse gonfle quand on secoue, et le gel sort du tube quand on appuie.
   d.liq : c(x,y,z) la cavité en JS, cuve la même en GLSL, plein, et les réglages du liquide. */
(function (root) {
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, app = (R, v) => [R[0] * v[0] + R[3] * v[1] + R[6] * v[2], R[1] * v[0] + R[4] * v[1] + R[7] * v[2], R[2] * v[0] + R[5] * v[1] + R[8] * v[2]], inv = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]], vec = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], v3 = a => `vec3(${a.map(x => x.toFixed(4)).join()})`;
const NB = 12;
/* ---------- la peinture du dedans : un rayon part de la peau, traverse le liquide et rencontre ce qui flotte ---------- */
function glsl(d) {
  const l = d.liq, n = l.objets.length, D = Object.assign({ abso: [.3, .3, .3], corps: [1, .5, .6], trouble: 1.2, fond: [1, .97, .95], mousse: [1, .98, .94], gaz: 0, eclat: 0, verre: [1, 1, 1] }, l);
  const lin = a => a.map(x => Math.pow(x, 2.2)); D.corps = lin(D.corps); D.mousse = lin(D.mousse); return `uniform vec4 Bu[${NB}];
#define NI ${Math.max(1, n)}
uniform vec3 Ic[NI];uniform mat3 Im[NI];
float verre=0.;
${n ? l.objet : '#define CUBE(i) false\nvec4 objet(float i,vec3 q,inout float br){return vec4(0.);}'}
#ifndef TIGE
#define TIGE(i) false
#endif
${l.lave ? `/* la lave : des boules qui se fondent les unes dans les autres, et une réserve au fond et en haut */
float fusion(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float lave(vec3 p){float d=p.y-(${l.lave.bas.toFixed(3)})+.02*sin(p.x*7.+time*.8)*sin(p.z*6.-time*.6);d=fusion(d,(${l.lave.haut.toFixed(3)})-p.y,.05);${l.objets.map((q, i) => `d=fusion(d,length((p-Ic[${i}])*vec3(1.,.92,1.))-${q.a[0].toFixed(3)},.13);`).join('')}return max(d,cuve(p)+.012);}` : ''}
/* hauteur au-dessus du liquide, vagues comprises */
float haut(vec3 s){vec3 a=normalize(cross(Up,vec3(.31,.2,.93))),b=cross(Up,a);float x=dot(s,a),y=dot(s,b);return dot(s,Up)-Niv.x-Niv.y*(sin(x*5.2+time*8.)*.6+sin(y*7.4-time*9.7+x*2.)*.45);}
vec4 liquide(vec3 ro,vec3 rd,mat3 R,vec3 V,vec3 L){
 /* jusqu'à la paroi du fond */
 float T=.02;for(int i=0;i<4;i++){float k=cuve(ro+rd*T);if(k<0.)break;T+=k+.012;}if(cuve(ro+rd*T)>.004)return vec4(0.);T+=.026;
 #ifdef LEGER
 for(int i=0;i<9;i++){
 #else
 for(int i=0;i<15;i++){
 #endif
  float k=-cuve(ro+rd*T);if(k<.003&&i>0)break;T+=max(k,.018);}
 vec3 pe=ro+rd*T;float h0=haut(ro),h1=haut(pe),ts=h0<0.?T:0.,surf=0.;
 if(h0*h1<0.){float a=0.,b=T;for(int i=0;i<5;i++){float m=(a+b)*.5;if(haut(ro+rd*m)*h0>0.)a=m;else b=m;}ts=(a+b)*.5;surf=1.;}
 /* la mousse, posée sur le liquide */
 float F=Niv.z,mou=0.,tm=0.;if(F>.004){if(h0>0.&&h0<F){mou=1.;}else if(h0>=F){float hF=h1-F;if(hF<0.){float a=0.,b=T;for(int i=0;i<5;i++){float m=(a+b)*.5;if(haut(ro+rd*m)>F)a=m;else b=m;}tm=(a+b)*.5;mou=1.;}}}
 float d0=h0<0.?0.:ts,d1=h0<0.?(surf>.5?ts:T):(surf>.5?T:0.);if(h0>0.&&surf<.5)d0=0.;
 float len=max(0.,d1-d0);
 /* ce qui flotte : l'objet le plus proche */
 float ti=T,id=-1.;vec3 qi=vec3(0.),ni=vec3(0.);
 ${l.lave ? `{float t=d0+.002;float ok=0.;
 #ifdef LEGER
 for(int i=0;i<12;i++){
 #else
 for(int i=0;i<22;i++){
 #endif
  float k=lave(ro+rd*t);if(k<.006){ok=1.;break;}t+=k*.92;if(t>T)break;}
  if(ok>.5&&t<T){ti=t;id=0.;qi=ro+rd*t;float e=.012;ni=normalize(vec3(lave(qi+vec3(e,0,0))-lave(qi-vec3(e,0,0)),lave(qi+vec3(0,e,0))-lave(qi-vec3(0,e,0)),lave(qi+vec3(0,0,e))-lave(qi-vec3(0,0,e))));}}
 for(int i=0;i<0;i++){` : ' for(int i=0;i<NI;i++){'}vec3 o=Im[i]*(ro-Ic[i]),e=Im[i]*rd;
  if(CUBE(i)){vec3 iv=1./(e+vec3(1e-5)),t0=(-1.-o)*iv,t1=(1.-o)*iv,mi=min(t0,t1),ma=max(t0,t1);float a=max(max(mi.x,mi.y),mi.z),b=min(min(ma.x,ma.y),ma.z);if(b>a&&b>0.){a=max(a,0.);if(a<ti){ti=a;id=float(i);qi=o+e*a;vec3 w3=qi*qi;w3*=w3;ni=normalize(qi*w3)*Im[i];}}}
  else if(TIGE(i)){float A=dot(e.xz,e.xz),B=dot(o.xz,e.xz),C=dot(o.xz,o.xz)-1.,k=B*B-A*C;if(k>0.){float a=(-B-sqrt(k))/A;vec3 h=o+e*a;if(a>=0.&&a<ti&&abs(h.y)<1.){ti=a;id=float(i);qi=h;ni=vec3(h.x,0.,h.z)*Im[i];}}}
  else{float A=dot(e,e),B=dot(o,e),C=dot(o,o)-1.,k=B*B-A*C;if(k>0.){float a=(-B-sqrt(k))/A;if(a<0.&&C<0.)a=0.;if(a>=0.&&a<ti){ti=a;id=float(i);qi=o+e*a;ni=qi*Im[i];}}}}
 vec3 U=R*Up;float jour=.72+.28*sm(-.9,.9,dot(ro,Up));
 /* le fond, vu à travers */
 vec3 ne=normalize(vec3(cuve(pe+vec3(.02,0,0))-cuve(pe-vec3(.02,0,0)),cuve(pe+vec3(0,.02,0))-cuve(pe-vec3(0,.02,0)),cuve(pe+vec3(0,0,.02))-cuve(pe-vec3(0,0,.02))));
 float loupe=pow(max(dot(R*ne,normalize(vec3(.42,-.55,-.60))),0.),5.),clair=max(dot(R*ne,normalize(vec3(.30,-.50,-.80))),0.);
 vec3 bg=${v3(D.fond)}*(.42+.42*clair+.95*loupe);vec4 pf=fond(pe,ne);${l.fondLiq ? 'pf.a*=step(h1,0.);' : ''}bg=mix(bg,pf.rgb*(.45+.5*clair),pf.a);
 float A=h1<0.?1.:pf.a;vec3 c=bg*A;
 vec3 ab=${v3(D.abso)},co=${v3(D.corps)};float tb=${D.trouble.toFixed(3)};
 /* la lumière traverse le liquide : il la mange, et il en renvoie un peu */
 #define TRAVERSE(X,l) X=X*exp(-ab*(l))+co*(1.-exp(-tb*(l)))*(.42+.62*jour+.9*loupe*exp(-tb*.5))
 if(len>0.)TRAVERSE(c,len);
 A=mix(A,1.,1.-exp(-len*11.));
 /* la surface */
 if(surf>.5){vec3 ps=ro+rd*ts,s1=normalize(Up);float w1=haut(ps+vec3(.02,0,0)),w2=haut(ps+vec3(0,.02,0)),w3=haut(ps+vec3(0,0,.02));s1=normalize(vec3(w1,w2,w3)-haut(ps));vec3 Ns=R*s1;float f=pow(1.-abs(dot(Ns,V)),3.);
  vec3 rf=reflect(-V,Ns*sign(dot(Ns,V)));float cote=sm(.10,.0,-cuve(ps));if(h0>0.){c+=env(rf,.10)*(.10+.55*f)+co*.35*cote+vec3(.35)*pow(max(dot(normalize(L+V),Ns),0.),60.);}else c+=co*(.18+.5*f)+vec3(.25)*cote;}
 /* le trait clair du liquide contre la peau */
 {float b=1.-sm(.0,.022,abs(h0+.010));c=mix(c,co*1.25+vec3(.22),b*.62);A=max(A,b*.8);}
 #if ${D.gaz ? 1 : 0}
 /* pétillement : une poussière de bulles qui monte */
 for(int i=0;i<2;i++){float f=float(i),tt=.05+.16*f;vec3 s=ro+rd*tt;if(haut(s)>-.01||tt>T)continue;vec3 b=(s-Up*time*(.34+.2*f))*(11.-3.*f)+f*5.;vec3 g=floor(b),r3=hash3(g);float r=(.10+.16*r3.x)*step(r3.y,${(.30 * D.gaz).toFixed(3)}+.35*Niv.w);vec3 o=fract(b)-.5-(r3-.5)*.55;float q=length(o-rd*dot(o,rd))/max(r,.001),a=1.-sm(.85,1.05,q);c+=a*(co*.6*sm(.5,1.,q)+vec3(.9)*(1.-sm(.1,.45,length(o/max(r,.001)-R[1]*0.-vec3(-.3,.45,0.))))*.7)*exp(-tb*tt*.6);}
 #endif
 #if ${D.eclat ? 1 : 0}
 /* paillettes : elles suivent le courant et s'allument une à une */
 for(int i=0;i<3;i++){float f=float(i),tt=.04+.15*f;vec3 s=ro+rd*tt;if(haut(s)>-.02||tt>T)continue;vec3 b=(s-Flux*(1.-.22*f))*(15.-2.6*f)+f*17.;vec3 g=floor(b),r3=hash3(g);vec3 o=fract(b)-.5-(r3-.5)*.6;float q=length(o-rd*dot(o,rd)*.8),a=(1.-sm(.13,.20+.14*r3.z,q))*step(r3.x,.62);if(a<.01)continue;vec3 j=normalize((hash3(g+5.)-.5)*2.+Flux*3.);float e=pow(max(dot(reflect(-V,R*j),L),0.),14.)+pow(abs(dot(R*j,V)),22.)*.6;c=mix(c,${v3(D.or || [1, .75, .25])}*(.5+.5*r3.y),a*.55*exp(-tt*2.));c+=${v3(D.or || [1, .75, .25])}*e*a*3.2*exp(-tt*1.5);}
 #endif
 #if ${D.neige ? 1 : 0}
 /* la neige : des flocons doux sur trois profondeurs, plus nombreux quand on secoue */
 for(int i=0;i<4;i++){float f=float(i),tt=.05+.24*f;vec3 s=ro+rd*tt;if(haut(s)>-.02||tt>min(T,ti))continue;vec3 b=(s-Flux*(1.+.25*f))*(8.5-.9*f)+f*9.;vec3 g=floor(b),r3=hash3(g);vec3 o=fract(b)-.5-(r3-.5)*.5;float q=length(o-rd*dot(o,rd)*.85),a=(1.-sm(.10,.17+.12*r3.z,q))*step(r3.x,.20+.62*min(1.,Niv.w*1.6));c=mix(c,vec3(1.,1.,1.05)*1.08,a*.95);}
 #endif
 /* les bulles */
 for(int i=0;i<NBU;i++){vec4 b=Bu[i];if(b.w<.004)continue;vec3 o=b.xyz-ro;float t=dot(o,rd);if(t<0.||t>min(T,ti))continue;vec3 e=ro+rd*t-b.xyz;float q=length(e)/b.w;if(q>1.05)continue;float a=1.-sm(.92,1.04,q);vec3 ev=R*e/b.w;c*=1.-a*sm(.55,.98,q)*.34;c+=a*(co*.5*sm(.35,1.,q)*max(0.,-ev.y+.35)+vec3(1.)*(1.-sm(.10,.24,length(ev.xy-vec2(-.36,.42))))*.95+vec3(.5)*(1.-sm(.06,.16,length(ev.xy-vec2(.34,-.42)))));}
 if(id>-.5&&ti<T){float br=.55;vec4 ob=objet(id,qi,br);vec3 No=normalize(R*normalize(ni));vec3 Vr=-(R*rd);float dl=max(dot(No,L)*.75+.25,0.);vec3 al=ob.rgb*ob.rgb;vec3 oc=al*(1.35*dl+.42+.25*max(No.y,0.))+env(reflect(-Vr,No),.12)*br*.12+vec3(1.)*pow(max(dot(normalize(L+Vr),No),0.),50.)*br*.55;
  float dv=max(0.,min(ti,d1)-d0);vec3 oo=oc;TRAVERSE(oo,dv);c=mix(c,oo,ob.a);A=mix(A,1.,ob.a);}
 if(mou>.5){vec3 s=ro+rd*tm;if(tm<ti){vec3 g=s*17.+vec3(0.,Niv.w*.5,0.);vec3 g2=s*9.;vec3 r1=hash3(floor(g)),r2=hash3(floor(g2)+4.);float b1=length(fract(g)-.5-(r1-.5)*.3)/(.42+.1*r1.x),b2=length(fract(g2)-.5-(r2-.5)*.4)/(.40*r2.y+.12);float o=sm(.55,1.,b1)*.22+(1.-sm(.80,1.,b2))*sm(.45,.95,b2)*.25;vec3 cm=${v3(D.mousse)}*(1.-o)*(1.05+.45*jour);cm=mix(co*.9+.25,cm,sm(0.,.035,haut(s)));c=mix(c,cm,.93);A=1.;}}
 return vec4(c/max(A,.02),A);
}
`;
}
/* ---------- le mouvement du liquide ---------- */
function sim(d, B, leger) {
  const l = d.liq, C = l.c, S = [], pas = .085, P = Object.assign({ plein: .8, k: 70, c: 1.5, entraine: .35, trainee: 2.2, vague: 1, calme: 1.1, bulles: 1, vb: .55, mousse: 0, mousseMax: 0, visc: 1 }, l.phy);
  for (let x = -1.1; x < 1.1; x += pas) for (let y = -1.3; y < 1.4; y += pas) for (let z = -1.1; z < 1.1; z += pas) if (C(x, y, z) < 0) S.push(x, y, z); const NS = S.length / 3, H = new Uint16Array(96), Sf = new Float32Array(S);
  const o = { Up: [0, 1, 0], niv: 0, amp: 0, mousse: P.mousse, agite: 0, flux: [0, 0, 0], Bu: new Float32Array(NB * 4), Ic: new Float32Array(Math.max(1, l.objets.length) * 3), Im: new Float32Array(Math.max(1, l.objets.length) * 9), L: 0, sons: [], brin: null };
  let nx = 0, nz = 0, vx = 0, vz = 0, E = 0, tb = 0, dernier = 0, creuxP = 0, sG = [0, -1, 0], T = 0, wl = [0, 0, 0], nivA = null, dc0 = -1; const g3 = (p, e = .02) => { const v = [C(p[0] + e, p[1], p[2]) - C(p[0] - e, p[1], p[2]), C(p[0], p[1] + e, p[2]) - C(p[0], p[1] - e, p[2]), C(p[0], p[1], p[2] + e) - C(p[0], p[1], p[2] - e)], n = Math.hypot(...v) || 1; return v.map(x => x / n); };
  const rnd = (a, b) => a + Math.random() * (b - a), obj = l.objets.map((q, i) => { const p = q.p || [rnd(-.2, .2), rnd(-.5, .4), rnd(-.2, .2)], a = q.a; return { ...q, W: app(B.R, p), V: [0, 0, 0], w: [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)], Q: q.fixe ? null : orient(i), rr: q.r || Math.cbrt(a[0] * a[1] * a[2]) }; }), bul = Array.from({ length: leger ? 7 : NB }, () => ({ r: 0, R: 0, W: [0, 0, 0], v: 0, ph: Math.random() * 7 }));
  function orient(i) { if (P.face) { const a = i * 2.4; return rot([Math.sin(a) * .5, Math.cos(a) * .5, a], [1, 0, 0, 0, 0, 1, 0, -1, 0]); } const a = i * 2.4, b = .5 + i * .9; return rot([Math.sin(a) * b, Math.cos(a * 1.3) * b, Math.sin(a * .7) * b], [1, 0, 0, 0, 1, 0, 0, 0, 1]); }
  function rot(w, Q) { const a = Math.hypot(...w); if (a < 1e-6) return Q; const x = w[0] / a, y = w[1] / a, z = w[2] / a, c = Math.cos(a), s = Math.sin(a), t = 1 - c, R = [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c], O = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) O[j * 3 + i] = R[i] * Q[j * 3] + R[3 + i] * Q[j * 3 + 1] + R[6 + i] * Q[j * 3 + 2]; return O; }
  function redresse(Q) { const n = (i, k) => { for (let j = 0; j < 3; j++) Q[i + j] /= k; }; n(0, Math.hypot(Q[0], Q[1], Q[2])); const k = Q[0] * Q[3] + Q[1] * Q[4] + Q[2] * Q[5]; for (let j = 0; j < 3; j++) Q[3 + j] -= k * Q[j]; n(3, Math.hypot(Q[3], Q[4], Q[5])); Q[6] = Q[1] * Q[5] - Q[2] * Q[4]; Q[7] = Q[2] * Q[3] - Q[0] * Q[5]; Q[8] = Q[0] * Q[4] - Q[1] * Q[3]; }
  function bulle(p, r) { const b = bul.find(b => b.r < .004 && b.R === 0); if (!b) return; b.W = app(B.R, p); b.R = r; b.r = .005; b.v = 0; }
  function niveau(up) { let a = 9, b = -9; for (let i = 0; i < NS * 3; i += 3) { const h = Sf[i] * up[0] + Sf[i + 1] * up[1] + Sf[i + 2] * up[2]; if (h < a) a = h; if (h > b) b = h; } H.fill(0); const k = 95.99 / (b - a || 1); for (let i = 0; i < NS * 3; i += 3) H[(Sf[i] * up[0] + Sf[i + 1] * up[1] + Sf[i + 2] * up[2] - a) * k | 0]++; const but = NS * clamp(P.plein - o.L * (P.vide || 0), .05, .995); let s = 0; for (let i = 0; i < 96; i++) { if (s + H[i] >= but) return a + (i + (but - s) / (H[i] || 1)) / k; s += H[i]; } return b; }
  o.pas = (dt, time) => {
    T += dt; const w = B.w, dw = [w[0] - wl[0], w[1] - wl[1], w[2] - wl[2]]; wl = w.slice(); let creux = 0, cv = (o.presse || 0) * .5 * dt * 9; for (const g of B.prises) { creux += g.creux; cv += g.dep || 0; } const dc = creux - creuxP; creuxP = creux;
    /* la surface : un pendule amorti, bousculé par la rotation et par les doigts */
    const f = P.force || 1; vx += (-nx * P.k - vx * P.c) * dt - (dw[2] * .50 + w[2] * dt * 2.6 - (B.ov[0] || 0) * dt * 4) * f + dc * rnd(-3, 3) * f; vz += (-nz * P.k - vz * P.c) * dt + (dw[0] * .50 + w[0] * dt * 2.6) * f + dc * rnd(-3, 3) * f; nx = clamp(nx + vx * dt, -.85, .85); nz = clamp(nz + vz * dt, -.85, .85); if (Math.abs(nx) > .84) vx *= .5; if (Math.abs(nz) > .84) vz *= .5;
    E = Math.min(1.4, E + (Math.abs(dw[0]) + Math.abs(dw[1]) * .5 + Math.abs(dw[2])) * .045 * P.vague + Math.abs(dc) * 1.6 * P.vague + cv * .5 * P.vague); E *= Math.exp(-dt * P.calme); o.agite = Math.min(1, E); const n = 1 / Math.hypot(nx, 1, nz), Uw = [nx * n, n, nz * n], up = o.Up = inv(B.R, Uw), g0 = [0, 1, 0]; o.amp = Math.min(.075, E * .07) * P.vague;
    const nv = niveau(up) + Math.min(.14, creux * .16); nivA = nivA === null ? nv : nivA + (nv - nivA) * Math.min(1, dt * 24); o.niv = nivA; const but = Math.min(P.mousseMax, P.mousse + E * P.mousseMax * .9); o.mousse += (but - o.mousse) * Math.min(1, dt * (but > o.mousse ? 5 : .45));
    /* gargouillis quand la vague revient */
    const sl = Math.hypot(vx, vz); if (sl > 2.2 && T - dernier > .17 && Math.hypot(nx, nz) < .22) { dernier = T; o.sons.push(['glou', Math.min(1, sl / 9)]); }
    /* le courant entraîne les paillettes */
    const we = inv(B.R, w); for (let i = 0; i < 3; i++) o.flux[i] += (-we[(i + 1) % 3] * .05 + Math.sin(time * .7 + i * 2) * .02 * (1 + E * 5) - (P.tombe ? up[i] * P.tombe * (1 + E * 1.5) - Math.sin(time * 1.9 + i * 2.1) * E * .5 : 0)) * dt;
    const doigts = B.prises.map(g => app(B.R, [g.r[0] * .72 + g.D[0], g.r[1] + g.D[1] * .9, g.r[2] * .72 + g.D[2]]));
    for (const q of obj) {
      if (q.fixe) continue; const h = o.niv - (q.W[0] * Uw[0] + q.W[1] * Uw[1] + q.W[2] * Uw[2]), s = clamp(.5 + h / (2 * q.rr), 0, 1), vl = vec(w, q.W).map(v => v * P.entraine); if (l.lave) { /* elle chauffe en bas, elle refroidit en haut ; un doigt la réchauffe */ const y = inv(B.R, q.W)[1], z = clamp((y - l.lave.bas) / (l.lave.haut - l.lave.bas), 0, 1); q.T = q.T === undefined ? Math.random() : clamp(q.T + ((.42 - z) * (z < .22 || z > .72 ? 1.5 : .32) + creux * .5 + E * .3) * dt * q.vif, 0, 1); q.flot = 1 + (q.T - .5) * .20 * q.vif; if (z > .5 !== q.sus) { q.sus = z > .5; if (q.sus && Math.random() < .5) o.sons.push(['lave', q.rr * 3]); } }
      const tr = Math.exp(-dt * P.trainee * (s > .02 ? 1 : .15)); for (let i = 0; i < 3; i++) q.V[i] = vl[i] * s + (q.V[i] - vl[i] * s) * tr; q.V[1] += 7.5 * (s * q.flot - 1) * dt * (P.poids || 1); if (s > .1 && s < .95) { q.V[0] += Uw[0] * dt * 5 * f; q.V[2] += Uw[2] * dt * 5 * f; }
      if (E > .05) for (let i = 0; i < 3; i++) q.V[i] += rnd(-1, 1) * E * dt * 5 * P.vague;
      for (const D of doigts) { const x = q.W[0] - D[0], y = q.W[1] - D[1], z = q.W[2] - D[2], k = Math.hypot(x, y, z) || 1, e = q.rr + .30 - k; if (e > 0) { for (const [i, c] of [[0, x], [1, y], [2, z]]) { q.V[i] += c / k * e * 34 * dt; q.W[i] += c / k * e * Math.min(1, dt * 9); } } }
      for (const p of obj) { if (p === q || p.fixe) continue; const x = q.W[0] - p.W[0], y = q.W[1] - p.W[1], z = q.W[2] - p.W[2], k = Math.hypot(x, y, z) || .001, e = (q.rr + p.rr) * (P.fusion || .92) - k; if (e > 0) { const c = [x / k, y / k, z / k], a = (q.V[0] - p.V[0]) * c[0] + (q.V[1] - p.V[1]) * c[1] + (q.V[2] - p.V[2]) * c[2]; for (let i = 0; i < 3; i++) { q.W[i] += c[i] * e * .5; p.W[i] -= c[i] * e * .5; if (a < 0) { q.V[i] -= c[i] * a * .65; p.V[i] += c[i] * a * .65; } } if (a < -.55 && !l.lave) choc(q, -a); } }
      for (let i = 0; i < 3; i++) q.W[i] += clamp(q.V[i], -5, 5) * dt; let p = inv(B.R, q.W), e = C(p[0], p[1], p[2]) + q.rr * .9; for (let t = 0; t < 2 && e > 0; t++) { const c = g3(p), cw = app(B.R, c), a = q.V[0] * cw[0] + q.V[1] * cw[1] + q.V[2] * cw[2]; for (let i = 0; i < 3; i++) { q.W[i] -= cw[i] * e; if (a > 0) q.V[i] -= cw[i] * a * 1.35; } const ro = vec(cw, q.V); for (let i = 0; i < 3; i++) q.w[i] += (-ro[i] / q.rr * .5 - q.w[i]) * Math.min(1, dt * 8); if (a > .6 && t === 0 && !l.lave) choc(q, a); p = inv(B.R, q.W); e = C(p[0], p[1], p[2]) + q.rr * .9; }
      for (let i = 0; i < 3; i++) q.w[i] = (q.w[i] + rnd(-1, 1) * E * dt * 30) * Math.exp(-dt * 1.2 * P.visc); if (P.face) { /* les formes plates se tournent doucement vers nous */ const s = q.Q[5] < 0 ? -1 : 1; q.w[0] += q.Q[4] * s * P.face * dt; q.w[1] -= q.Q[3] * s * P.face * dt; } q.Q = rot([(q.w[0] + w[0] * P.entraine) * dt, (q.w[1] + w[1] * P.entraine) * dt, (q.w[2] + w[2] * P.entraine) * dt], q.Q); redresse(q.Q);
    }
    /* bulles : au doigt, quand on secoue, et toutes seules si ça pétille */
    tb -= dt * (P.bulles + E * 9 * (P.bulles > 0 ? 1 : 0) + creux * 10 + (o.presse || 0) * 26); if (tb < 0) { tb = rnd(.35, .8); const g = B.prises[0]; let p; if (g) p = [g.r[0] * .55 + rnd(-.1, .1), g.r[1] + rnd(-.1, .1), g.r[2] * .55 + rnd(-.1, .1)]; else { const i = (Math.random() * NS | 0) * 3; p = [Sf[i], Sf[i + 1], Sf[i + 2]]; } const h = p[0] * up[0] + p[1] * up[1] + p[2] * up[2]; if (h < o.niv - .15 && C(p[0], p[1], p[2]) < -.04) bulle(p, rnd(.018, .05) * (P.grosse || 1)); }
    bul.forEach((b, i) => { if (b.R) { b.r += (b.R - b.r) * Math.min(1, dt * 7); b.v += (P.vb * (.6 + b.R * 12) - b.v) * Math.min(1, dt * 5); const vl = vec(w, b.W); for (let k = 0; k < 3; k++) b.W[k] += vl[k] * P.entraine * dt; b.W[0] += (Uw[0] * b.v + Math.sin(T * 6 + b.ph) * .05 * P.vb) * dt; b.W[1] += b.v * dt; b.W[2] += Uw[2] * b.v * dt; let p = inv(B.R, b.W); const e = C(p[0], p[1], p[2]) + b.r; if (e > 0) { const c = app(B.R, g3(p)); for (let k = 0; k < 3; k++) b.W[k] -= c[k] * e; p = inv(B.R, b.W); } if (p[0] * up[0] + p[1] * up[1] + p[2] * up[2] > o.niv - b.r * .4) { if (P.plein > .98 && b.v < 9) b.v = 0; else { if (b.R > .036 && Math.random() < .5) o.sons.push(['bulle', b.R]); b.R = 0; b.r = 0; } } } const p = inv(B.R, b.W); o.Bu.set([p[0], p[1], p[2], b.r], i * 4); });
    obj.forEach((q, i) => { if (q.fixe) { o.Ic.set(q.p, i * 3); o.Im.set(q.m, i * 9); return; } o.Ic.set(inv(B.R, q.W), i * 3); const Q = q.Q, R = B.R, a = q.a; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.Im[i * 9 + c * 3 + r] = (Q[r * 3] * R[c * 3] + Q[r * 3 + 1] * R[c * 3 + 1] + Q[r * 3 + 2] * R[c * 3 + 2]) / a[r]; });
    if (l.bec) { /* le gel sort du tube quand on appuie, puis il est aspiré */ const but = Math.min(l.bec.max, creux * l.bec.force), v = but - o.L; const av = o.L; o.L = Math.max(0, o.L + clamp(v * (v > 0 ? 3.4 : 5.2), -2.6, 1.5) * dt); if (o.L < .004) o.L = 0; o.dL = (o.L - av) / dt; o.pousse = (o.pousse || 0) + Math.abs(o.L - av); if (o.pousse > .11) { o.pousse = 0; o.sons.push([o.dL > 0 ? 'sort' : 'aspire', o.L / l.bec.max]); } const gr = inv(B.R, [0, -1, 0]), k = Math.min(1, dt * 9); for (let i = 0; i < 3; i++) sG[i] += (gr[i] - sG[i]) * k; brin(time); }
  };
  function choc(q, v) { if (T - (q.son || -1) < .14 || T - dc0 < .05) return; q.son = dc0 = T; o.sons.push([q.sonne || 'ploc', Math.min(1, v / 3)]); }
  /* ---------- le gel qui sort : une rosace de crème rayée, comme une chantilly, qui tourne en grandissant ---------- */
  const NR = 30, NC = 72, NB1 = NC + 1, nv = NR * NB1; if (l.bec) { const ix = []; for (let j = 0; j < NR - 1; j++) for (let i = 0; i < NC; i++) { const a = j * NB1 + i, b = a + 1; ix.push(a, a + NB1, b, b, a + NB1, b + NB1); } o.brin = { a: new Float32Array(nv * 3), n: new Float32Array(nv * 3), o: new Float32Array(nv * 3), k: new Float32Array(nv * 2).fill(.5), ix: new Uint16Array(ix), nv }; for (let i = 0; i < nv; i++) o.brin.k[i * 2 + 1] = 1; }
  function brin(time) {
    const b = o.brin, G = B.G, bec = l.bec, Lg = o.L; if (Lg < .004) return; const p = bec.p, q = [G[0] * p[0] + G[3] * p[1] + G[6] * p[2], G[1] * p[0] + G[4] * p[1] + G[7] * p[2], G[2] * p[0] + G[5] * p[1] + G[8] * p[2]], q01 = clamp(Lg / .34, 0, 1), R = bec.r + (bec.large - bec.r) * q01 * q01 * (3 - 2 * q01), tour = Lg * 7.5, fl = 9;
    const pro = t => { const m = clamp(t / .32, 0, 1), base = bec.r * .92 / R; return t < .32 ? base + (1 - base) * Math.pow(Math.sin(m * 1.5708), .8) : Math.pow(Math.max(0, 1 - Math.pow((t - .32) / .68, 1.5)), .95) * (1 + .10 * Math.sin((t - .32) * 14) * (1 - t)); };
    for (let j = 0; j < NR; j++) { const t = j / (NR - 1), y = Lg * t, r = R * pro(t), pen = t * t * Lg, cx = q[0] + (sG[0] * .55 + Math.sin(tour + 1) * .16 + Math.sin(time * 5) * .02) * pen, cz = q[2] + (sG[2] * .55 + Math.cos(tour + 1) * .16) * pen, tors = tour + (t * 2.2 + t * t * 2.6) * Math.min(1, Lg * 2.2), cr = .27 * Math.min(1, t * 6);
      for (let c = 0; c <= NC; c++) { const a = c / NC * 6.283185, k = (j * NB1 + c) * 3, w = Math.abs(Math.cos((a * fl) / 2)), rr = r * (1 - cr + cr * Math.pow(w, .8) * 1.12), A = a + tors; b.a[k] = cx + Math.cos(A) * rr; b.a[k + 1] = q[1] + y + sG[1] * 0; b.a[k + 2] = cz + Math.sin(A) * rr; b.o[k] = c / NC * fl; b.o[k + 1] = 10; b.o[k + 2] = t; } }
    /* les normales, par différences sur la grille */
    const Pn = b.a, v = (j, c) => (j * NB1 + c) * 3; for (let j = 0; j < NR; j++) for (let c = 0; c <= NC; c++) { const u0 = v(j, c ? c - 1 : NC - 1), u1 = v(j, c < NC ? c + 1 : 1), w0 = v(Math.max(0, j - 1), c), w1 = v(Math.min(NR - 1, j + 1), c), ax = Pn[u1] - Pn[u0], ay = Pn[u1 + 1] - Pn[u0 + 1], az = Pn[u1 + 2] - Pn[u0 + 2], bx = Pn[w1] - Pn[w0], by = Pn[w1 + 1] - Pn[w0 + 1], bz = Pn[w1 + 2] - Pn[w0 + 2]; let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax, n = Math.hypot(x, y, z); if (j === NR - 1 || n < 1e-9) { x = 0; y = 1; z = 0; n = 1; } const k = v(j, c); b.n[k] = x / n; b.n[k + 1] = y / n; b.n[k + 2] = z / n; }
  }
  /* les objets, là où ils sont, pour l'explosion : place et orientation dans la vue */
  o.objets = () => obj.map((q, i) => { const a = q.fixe ? [1 / q.m[0], 1 / q.m[4], 1 / q.m[8]] : q.a; return { i, a, p: q.fixe ? app(B.R, q.p) : q.W.slice(), Q: q.fixe ? B.R.slice() : q.Q.slice(), reste: !!(l.reste && q.fixe) }; });
  o.secoue = v => { E = Math.max(E, v); };
  o.pas(.001, 0); return o;
}
root.LIQUIDE = { glsl, sim, NB };
})(window);
