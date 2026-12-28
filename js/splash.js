/* Splash ! Un squishy à liquide pressé trop longtemps explose.
   Le liquide est un champ de gouttes : chaque goutte dessine une tache floue dans une petite image, les taches s'ajoutent,
   et là où il y en a assez, on peint un liquide brillant. Les gouttes proches se fondent donc toutes seules.
   Tout est en pixels de l'écran : x vers la droite, y vers le bas. */
(function (root) {
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, al = (a, b) => a + Math.random() * (b - a), TOUR = 6.28318;
/* une goutte = un bâton arrondi de A à B, avec un rayon à chaque bout */
const CHV = `attribute vec2 a;attribute vec4 s;attribute vec2 r;attribute vec3 c;uniform vec2 T;varying vec2 p,R;varying vec4 S;varying vec3 K;void main(){p=a;S=s;R=r;K=c;gl_Position=vec4(a/T*2.-1.,0.,1.);gl_Position.y=-gl_Position.y;}`;
const CHF = `precision highp float;varying vec2 p,R;varying vec4 S;varying vec3 K;void main(){vec2 d=S.zw-S.xy,o=p-S.xy;float l=dot(d,d),h=l>.01?clamp(dot(o,d)/l,0.,1.):0.;float q=length(o-d*h)/(mix(R.x,R.y,h)*1.9);if(q>=1.)discard;float w=1.-q*q;w*=w*w;gl_FragColor=vec4(K,w);}`;
const RV = `attribute vec2 a;varying vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
const RF = `precision highp float;varying vec2 u;uniform sampler2D Ch;uniform vec2 T;uniform float dense,brille,time,fondu,pas;
float sm(float a,float b,float x){return smoothstep(a,b,x);}
float haut(vec2 q){float h=clamp((texture2D(Ch,q).a-.33)/.62,0.,1.);return sqrt(h*(2.-h));}
vec3 hash3(vec3 a){a=fract(a*vec3(.1031,.1030,.0973));a+=dot(a,a.yxz+33.33);return fract((a.xxy+a.yxx)*a.zyx);}
void main(){vec2 e=pas/T;vec4 f=texture2D(Ch,u);
 /* l'ombre des gouttes sur ce qu'il y a derrière */
 float om=sm(.24,.72,texture2D(Ch,u+vec2(-9.,13.)/T).a)*.20;
 float m=sm(.335,.395,f.a);if(m<.004){gl_FragColor=vec4(.24,.02,.16,1.)*om*fondu;return;}
 vec2 g=vec2(haut(u+vec2(e.x,0.))-haut(u-vec2(e.x,0.)),haut(u+vec2(0.,e.y))-haut(u-vec2(0.,e.y)));float h=haut(u);
 vec3 n=normalize(vec3(-g*2.3,.62)),L=normalize(vec3(-.50,.72,.62));float dl=max(dot(n,L),0.);
 vec3 c=f.rgb*f.rgb;/* le bord laisse passer la lumière, du côté opposé à la lampe */float tr=max(dot(n,normalize(vec3(.50,-.72,.25))),0.);
 vec3 k=c*(.50+.72*dl)+sqrt(max(c,vec3(.001)))*c*tr*1.25+c*(1.-h)*.12;
 vec3 r=reflect(vec3(0.,0.,-1.),n);vec2 d=abs(r.xy-vec2(-.42,.56))-vec2(.17,.17);float w=(1.-sm(-.05,.05,d.x))*(1.-sm(-.05,.05,d.y));w*=1.-(1.-sm(.012,.034,abs(r.x+.42)))*.7;w*=1.-(1.-sm(.012,.034,abs(r.y-.56)))*.7;d=abs(r.xy-vec2(.62,-.30))-vec2(.05,.30);float w2=(1.-sm(-.08,.08,d.x))*(1.-sm(-.08,.08,d.y));
 k+=vec3(1.,.99,.97)*(w*.95+w2*.28+pow(max(dot(normalize(L+vec3(0.,0.,1.)),n),0.),70.)*.45);
 if(brille>.01){vec3 b=vec3(u*T/13.,3.);vec3 i=floor(b),r3=hash3(i);vec2 o=fract(b.xy)-.5-(r3.xy-.5)*.6;float s=(1.-sm(.10,.24,length(o)))*step(.55,r3.z);k+=vec3(1.,.92,.75)*s*(.25+.9*pow(.5+.5*sin(time*3.+r3.x*40.),6.))*brille;}
 float a=mix(dense*.74,min(1.,dense+.08),sm(.0,.75,h))+w*.4;a=clamp(a,0.,1.);k=k/(1.+max(max(k.r,k.g),k.b)*.20);k=sqrt(max(k*1.12,0.));
 vec4 z=vec4(k*a,a)*m;gl_FragColor=(z+vec4(.24,.02,.16,1.)*om*(1.-z.a))*fondu;}`;
/* les fruits, les perles et les glaçons qui volent : un carré chacun, et le vrai volume calculé dedans */
const OV = `attribute vec2 a;uniform mat4 P;uniform vec3 C;uniform float Ra;varying vec3 v;void main(){v=C+vec3(a*Ra,Ra*.6);gl_Position=P*vec4(v,1.);}`;
const OF = l => `precision highp float;varying vec3 v;uniform vec3 C;uniform mat3 O;uniform int idx;const float PI=3.14159265;
float sm(float a,float b,float x){return smoothstep(a,b,x);}vec3 hash3(vec3 a){a=fract(a*vec3(.1031,.1030,.0973));a+=dot(a,a.yxz+33.33);return fract((a.xxy+a.yxx)*a.zyx);}
float noise(vec3 a){vec3 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(mix(hash3(i).x,hash3(i+vec3(1,0,0)).x,f.x),mix(hash3(i+vec3(0,1,0)).x,hash3(i+vec3(1,1,0)).x,f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)).x,hash3(i+vec3(1,0,1)).x,f.x),mix(hash3(i+vec3(0,1,1)).x,hash3(i+vec3(1,1,1)).x,f.x),f.y),f.z);}
${l.objet}
#ifndef TIGE
#define TIGE(i) false
#endif
void main(){vec3 rd=normalize(v),o=O*(-C),e=O*rd,q,n;float t=-1.;int i=idx;
 if(CUBE(i)){vec3 iv=1./(e+vec3(1e-5)),t0=(-1.-o)*iv,t1=(1.-o)*iv,mi=min(t0,t1),ma=max(t0,t1);float a=max(max(mi.x,mi.y),mi.z),b=min(min(ma.x,ma.y),ma.z);if(b>a){t=a;q=o+e*a;vec3 w3=q*q;w3*=w3;n=normalize(q*w3)*O;}}
 else if(TIGE(i)){float A=dot(e.xz,e.xz),B=dot(o.xz,e.xz),K=dot(o.xz,o.xz)-1.,k=B*B-A*K;if(k>0.){float a=(-B-sqrt(k))/A;vec3 h=o+e*a;if(abs(h.y)<1.){t=a;q=h;n=vec3(h.x,0.,h.z)*O;}else{a=(-B+sqrt(k))/A;h=o+e*a;if(abs(h.y)<1.){t=a;q=h;n=-vec3(h.x,0.,h.z)*O;}}}}
 else{float A=dot(e,e),B=dot(o,e),K=dot(o,o)-1.,k=B*B-A*K;if(k>0.){t=(-B-sqrt(k))/A;q=o+e*t;n=q*O;}}
 if(t<0.)discard;float br=.6;vec4 ob=objet(float(i),q,br);if(ob.a<.5)discard;n=normalize(n);vec3 L=normalize(vec3(-.55,.80,.75)),V=-rd;float dl=max(dot(n,L)*.75+.25,0.);vec3 c=ob.rgb*ob.rgb*(1.35*dl+.42+.25*max(n.y,0.))+vec3(1.)*pow(max(dot(normalize(L+V),n),0.),46.)*br*.6+vec3(1.,.97,.99)*pow(1.-max(dot(n,V),0.),3.)*.16;
 c=c/(1.+max(max(c.r,c.g),c.b)*.24);gl_FragColor=vec4(pow(max(c*1.10,0.),vec3(1./2.2)),1.);}`;
/* couleurs du liquide répandu : la première domine */
const TEINTES = { tube: [[1, .40, .62], [1, .72, .84], [.52, .92, .84]], cola: [[.60, .32, .13], [.74, .44, .18], [1, .91, .76]], bubble: [[.76, .60, .98], [.93, .87, 1]], miel: [[1, .62, .05], [1, .76, .16]], citron: [[1, .95, .44], [.88, 1, .56], [1, 1, .88]], ourson: [[1, .32, .80], [1, .60, .92]], globe: [[.62, .82, 1], [1, 1, 1], [.80, .92, 1]], lave: [[.60, .28, 1], [1, .52, .22], [1, .26, .52]], elixir: [[.40, .24, 1], [.94, .22, .82], [.20, .78, 1]], coeur: [[.32, .90, .96], [1, .50, .76]] };
const DENSE = { tube: .94, cola: .78, bubble: .92, miel: .90, citron: .74, ourson: .92, globe: .62, lave: .96, elixir: .90, coeur: .84 };

/* X : le contexte partagé ; prog(gl, vs, fs, attributs, uniformes) */
root.SPLASH = function (X, prog, d, son) {
  const gl = X.gl, l = d.liq, leger = X.leger, S = X.splash || (X.splash = { ch: prog(gl, CHV, CHF, ['a', 's', 'r', 'c'], ['T']), re: prog(gl, RV, RF, ['a'], ['Ch', 'T', 'dense', 'brille', 'time', 'fondu', 'pas']), q: gl.createBuffer(), t: gl.createBuffer(), ob: {} });
  let po = l.lave || !l.objets.length ? null : S.ob[d.id] || (S.ob[d.id] = prog(gl, OV, OF(l), ['a'], ['P', 'C', 'Ra', 'O', 'idx'])), TE = TEINTES[d.id] || [l.corps || [1, .5, .7]], epais = clamp((l.phy && l.phy.visc || 1) / 3, .33, 1);
  if (!S.plein) { S.plein = 1; gl.bindBuffer(gl.ARRAY_BUFFER, S.q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3, -1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); }
  const MAX = 640, data = new Float32Array(MAX * 6 * 11); let tex = null, fb = null, tw = 0, th = 0, L = [], O = [], etat = '', T = 0, U = 100, W = 1, H = 1, cx = 0, cy = 0, boule = 0, fondu = 1, dit = 0;
  const teinte = () => { const x = Math.random(); return TE.length < 2 || x < .58 ? TE[0] : TE.length < 3 || x < .78 ? TE[1] : TE[2]; };
  const ajoute = e => { if (L.length < MAX - 2) L.push(e); return e; }, voile = (c, k = .07) => c.map(v => clamp(v + al(-k, k), 0, 1));
  /* une goutte s'écrase sur l'écran : une flaque, des bras, et des coulures */
  function plaf(x, y, R, c, dx = 0, dy = 0) {
    const t0 = T, m = ajoute({ k: 'plaf', ax: x, ay: y, bx: x, by: y, ra: R, rb: R, R, c, t0 }); if (R < U * .07) return; const n = Math.round((leger ? 4 : 6) + R / U * 9), a0 = Math.random() * TOUR; for (let i = 0; i < n; i++) { const a = a0 + (i + al(-.3, .3)) / n * TOUR, s = R * (al(1.05, 1.75) + (Math.random() < .2 ? .6 : 0)), X = Math.cos(a) * s + dx * R * .5, Y = Math.sin(a) * s + dy * R * .5, r = R * al(.13, .30); ajoute({ k: 'bras', ax: x, ay: y, bx: x, by: y, tx: x + X, ty: y + Y, ra: R * .26, rb: r, R: r, c, t0, d: al(.05, .13) }); }
    if (y < H * .97) for (let i = 0, k = R > U * .17 ? 2 + (Math.random() * 2 | 0) : 1; i < k; i++) { const o = al(-.62, .62) * R, r = Math.max(U * .030, R * al(.15, .30)); ajoute({ k: 'coule', ax: x + o, ay: y + R * .25, bx: x + o, by: y + R * .45, ra: r * .85, rb: r, R: r, c, t0, d: al(.10, .7), v: 0, vm: U * al(.35, 1.5) * (1.25 - epais) * (.6 + r / U * 5), ph: Math.random() * 9, lon: U * al(.5, 3.2) * (1.35 - epais * .7), m }); }
    if (T - dit > .035) { dit = T; son('plaf', clamp(R / U * 2.4, .1, 1)); }
  }
  const o = {
    /* pendant qu'il gonfle, la puce graphique finit de préparer l'explosion. Rend faux si elle n'y arrive pas. */
    chauffe() { try { S.ch.u; S.re.u; } catch (e) { console.error(e); return false; } if (po) try { po.u; } catch (e) { console.error(e); po = null; } return true; },
    get actif() { return !!etat; }, get etat() { return etat; }, L,
    taille(w, h, u) { W = w; H = h; U = u; },
    /* x, y : le centre du squishy ; f : le liquide simulé, dont on libère les objets ; R : son orientation */
    boum(x, y, f, B) {
      L = o.L = []; O = []; etat = 'vide'; T = 0; dit = -1; cx = x; cy = y; boule = 0; fondu = 1; const N = Math.round((leger ? 20 : 30) * clamp(W * H / (U * U) / 14.5, 1, 1.7)); ajoute({ k: 'coeur', ax: x, ay: y, bx: x, by: y, ra: U, rb: U, R: U * 1.02, c: TE[0], t0: 0 });
      /* vers l'écran : les places sont réparties en tournesol, pour tout éclabousser sans trous ni paquets */
      const D = Math.hypot(W, H) * .5, a0 = Math.random() * TOUR; for (let i = 0; i < N; i++) { const q = Math.sqrt((i + .7) / N), a = a0 + i * 2.39996, X = x + Math.cos(a) * q * W * .56 * al(.9, 1.1), Y = y + Math.sin(a) * q * H * .55 * al(.88, 1.1), gros = i % 4 === 0; ajoute({ k: 'vol', ax: x, ay: y, bx: x, by: y, x0: x + Math.cos(a) * U * .4, y0: y + Math.sin(a) * U * .4, tx: clamp(X, -U * .1, W + U * .1), ty: clamp(Y, -U * .1, H * 1.02), ra: U * .1, rb: U * .06, R: U * (gros ? al(.23, .36) : al(.07, .19)), c: voile(teinte()), t0: 0, d: al(.10, .26) + q * .30 }); }
      jet(x, y, leger ? 26 : 46, 1);
      if (po) f.objets().forEach(q => { const an = Math.atan2(q.p[1], q.p[0] || .001) + al(-.5, .5), v = al(1.5, 3.7); O.push({ ...q, V: q.reste ? [0, 0, 0] : [Math.cos(an) * v * .7, Math.abs(Math.sin(an)) * v + al(1.2, 3), al(1, 4.5)], w: q.reste ? [0, 0, 0] : [al(-9, 9), al(-9, 9), al(-9, 9)], c0: q.p.slice() }); });
    },
    /* une petite giclée, quand on lâche avant l'explosion */
    jet(x, y, n) { if (!etat) { etat = 'jet'; T = 0; L = o.L = []; O = []; boule = 0; fondu = 1; } jet(x, y, n, .55, true); },
    /* le doigt essuie : les gouttes proches s'amincissent et suivent */
    essuie(x, y, dx, dy) { let n = 0; const r = U * .40, l = Math.hypot(dx, dy) || 1; for (const e of L) { if (e.k !== 'plaf' && e.k !== 'bras' && e.k !== 'coule') continue; const X = e.bx - e.ax, Y = e.by - e.ay, h = clamp(((x - e.ax) * X + (y - e.ay) * Y) / (X * X + Y * Y + .01), 0, 1), q = Math.hypot(e.ax + X * h - x, e.ay + Y * h - y); if (q > r + e.R * .6) continue; const k = 1 - q / (r + e.R * .6), a = Math.min(1, l / 20) * Math.min(1, k * 1.6); e.R *= 1 - .60 * a; e.sx = (e.sx || 0) + dx * a * .55; e.sy = (e.sy || 0) + dy * a * .55; n++; if (e.R < U * .026) e.fin = true; } return n; },
    retour(x, y) {
      etat = 'retour'; T = 0; cx = x; cy = y; const R = Math.hypot(W, H) * .6; L = o.L = L.filter(e => e.k !== 'libre' && e.k !== 'vol' && !e.fin); /* ce qui était sorti de l'écran revient aussi */ for (let i = 0; i < (leger ? 16 : 26); i++) { const a = Math.random() * TOUR, X = x + Math.cos(a) * R, Y = y + Math.sin(a) * R; ajoute({ k: 'plaf', ax: X, ay: Y, bx: X, by: Y, ra: U * .1, rb: U * .06, R: U * al(.06, .15), c: voile(teinte()), t0: -9 }); }
      for (const e of L) { e.a0 = [e.ax, e.ay]; e.b0 = [e.bx, e.by]; e.r0 = [e.ra, e.rb]; e.d = al(0, .16) + Math.hypot(e.ax - x, e.ay - y) / R * .16; e.k = 'aspire'; e.to = al(.7, 1.5); } for (const q of O) { q.c1 = q.p.slice(); q.d = al(0, .15); }
    },
    fini() { etat = ''; L = o.L = []; O = []; },
    pas(dt) {
      if (!etat) return; T += dt; const g = U * 9.5;
      for (const e of L) {
        const t = T - e.t0;
        if (e.k === 'vol') { const s = Math.min(1, T / e.d), p = 1 - (1 - s) * (1 - s), q = Math.max(0, s - .22), p2 = 1 - (1 - q) * (1 - q); e.ax = e.x0 + (e.tx - e.x0) * p; e.ay = e.y0 + (e.ty - e.y0) * p; e.bx = e.x0 + (e.tx - e.x0) * p2; e.by = e.y0 + (e.ty - e.y0) * p2; e.ra = e.R * (.35 + .55 * s * s); e.rb = e.ra * .45; if (s >= 1) { e.fin = true; const l = Math.hypot(e.tx - e.x0, e.ty - e.y0) || 1; plaf(e.tx, e.ty, e.R, e.c, (e.tx - e.x0) / l, (e.ty - e.y0) / l); } }
        else if (e.k === 'libre') { e.vy += g * dt; e.ax += e.vx * dt; e.ay += e.vy * dt; e.bx = e.ax - e.vx * .040; e.by = e.ay - e.vy * .040; e.rb = e.ra * .5; if (e.ay > H + U || t > 2.5) e.fin = true; }
        else if (e.k === 'coeur') { const s = Math.min(1, t / .20); e.ra = e.rb = e.R * (1 + s * .30) * Math.sqrt(1 - s * s * s) + .01; if (s >= 1) e.fin = true; }
        else if (e.k === 'plaf') { e.ra = e.rb = e.R * (1 + .30 * Math.exp(-t * 9) * Math.cos(t * 27)); }
        else if (e.k === 'bras') { const s = Math.min(1, t / e.d), p = 1 - (1 - s) * (1 - s) * (1 - s); e.bx = e.ax + (e.tx - e.ax) * p; e.by = e.ay + (e.ty - e.ay) * p; e.rb = e.R * (.5 + .5 * p) * (1 + .22 * Math.exp(-t * 7) * Math.cos(t * 23)); /* le bras se rompt, et son bout reste seul */ const c = clamp((t - .35) / .8, 0, 1); e.ra = Math.max(.5, U * .055 * (1 - c)) * Math.min(1, e.R / (U * .02)); if (c >= 1) { e.k = 'plaf'; e.ax = e.bx; e.ay = e.by; e.t0 = T - 3; e.ra = e.rb; } }
        else if (e.k === 'coule') { if (t > e.d) { const lon = e.by - e.ay, but = lon > e.lon ? 0 : e.vm * (.35 + .65 * Math.pow(.5 + .5 * Math.sin(T * 1.7 + e.ph), 2)); e.v += (but - e.v) * Math.min(1, dt * 3); e.by += e.v * dt; e.bx += Math.sin(e.by / U * 3 + e.ph) * e.v * dt * .07; } e.rb = e.R * Math.min(1, t * 4); e.ra = e.rb * (.42 + .4 * Math.exp(-(e.by - e.ay) / U * 1.6)); if (e.by > H + U * .4) e.v = 0; }
        else if (e.k === 'aspire') { const s = clamp((T - e.d) / .52, 0, 1), p = s * s * s, q = clamp((T - e.d - .06) / .52, 0, 1), p2 = q * q * q, tw = (k, z) => { const a = z * e.to, x = k[0] - cx, y = k[1] - cy, c = Math.cos(a), n = Math.sin(a), m = 1 - z; return [cx + (x * c - y * n) * m, cy + (x * n + y * c) * m]; }; [e.ax, e.ay] = tw(e.a0, p); [e.bx, e.by] = tw(e.b0, p2); e.ra = e.r0[0] * (1 - .45 * p); e.rb = e.r0[1] * (1 - .45 * p2); if (q >= 1) { e.fin = true; boule = Math.min(1, boule + 1.6 / Math.max(20, L.length)); } }
        if (e.sx || e.sy) { const f = Math.min(1, dt * 14), x = e.sx * f, y = e.sy * f; e.ax += x; e.ay += y; e.bx += x; e.by += y; if (e.tx !== undefined) { e.tx += x; e.ty += y; } e.sx -= x; e.sy -= y; }
      }
      if (L.some(e => e.fin)) L = o.L = L.filter(e => !e.fin);
      for (const q of O) { if (etat === 'retour') { const s = clamp((T - q.d) / .6, 0, 1), p = s * s * s; for (let i = 0; i < 3; i++) q.p[i] = q.c1[i] + (q.c0[i] * .5 - q.c1[i]) * p; if (!q.reste) q.z = 1 - .5 * p; } else if (!q.reste) { q.V[1] -= 9.5 * dt; q.V[2] -= q.V[2] * dt * 1.6; for (let i = 0; i < 3; i++) q.p[i] += q.V[i] * dt; if (q.p[1] < -7) { q.p[1] = -7; q.V = [0, 0, 0]; } } if (q.w[0]) q.Q = tourne(q.w, dt, q.Q); if (q.reste) q.p[1] = q.c0[1] + Math.abs(Math.sin(Math.min(T, 1.2) * 7.85)) * .16 * Math.exp(-T * 2.2) * (etat === 'retour' ? 0 : 1); if (etat !== 'retour' && q.z > 1) q.z = Math.max(1, q.z - dt * .8); }
      if (etat === 'jet' && !L.length) o.fini();
    },
    get temps() { return T; }, set fondu(v) { fondu = v; },
    rend(P, CAM, ech, dens, time) {
      if (!etat) return; const pw = gl.canvas.width, ph = gl.canvas.height, k = leger ? .42 : .5, w = Math.max(2, Math.round(pw * k)), h = Math.max(2, Math.round(ph * k)); if (!tex) { tex = gl.createTexture(); fb = gl.createFramebuffer(); } gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex);
      if (tw !== w || th !== h) { tw = w; th = h; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); }
      /* les objets d'abord, derrière les gouttes collées à l'écran */
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); for (let i = 0; i < 6; i++) i ? gl.disableVertexAttribArray(i) : gl.enableVertexAttribArray(0);
      if (po && O.length) { gl.useProgram(po.p); gl.uniformMatrix4fv(po.u.P, false, P); gl.bindBuffer(gl.ARRAY_BUFFER, S.q); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 24); O.sort((a, b) => a.p[2] - b.p[2]); for (const q of O) { if (q.p[1] < -6) continue; const z = (q.z || 1) * ech, a = q.a, Q = q.Q, C = [q.p[0] * ech, q.p[1] * ech, -CAM + q.p[2] * ech]; gl.uniform3fv(po.u.C, C); gl.uniform1f(po.u.Ra, Math.max(...a) * z * 1.8); const M = new Float32Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) M[c * 3 + r] = Q[r * 3 + c] / (a[r] * z); gl.uniformMatrix3fv(po.u.O, false, M); gl.uniform1i(po.u.idx, q.i); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
      /* le champ */
      let n = 0; const met = e => { const ra = Math.max(.4, e.ra), rb = Math.max(.4, e.rb), dx = e.bx - e.ax, dy = e.by - e.ay, l = Math.hypot(dx, dy), ux = l > .01 ? dx / l : 1, uy = l > .01 ? dy / l : 0, ea = ra * 1.9, eb = rb * 1.9, m = Math.max(ea, eb), A = [e.ax - ux * ea, e.ay - uy * ea], B = [e.bx + ux * eb, e.by + uy * eb], c = [[A[0] - uy * m, A[1] + ux * m], [A[0] + uy * m, A[1] - ux * m], [B[0] - uy * m, B[1] + ux * m], [B[0] + uy * m, B[1] - ux * m]]; for (const i of [0, 1, 2, 2, 1, 3]) { data[n++] = c[i][0]; data[n++] = c[i][1]; data[n++] = e.ax; data[n++] = e.ay; data[n++] = e.bx; data[n++] = e.by; data[n++] = ra; data[n++] = rb; data[n++] = e.c[0]; data[n++] = e.c[1]; data[n++] = e.c[2]; } };
      for (const e of L) met(e); if (boule > 0) { const r = U * (.10 + .52 * Math.sqrt(boule)) * (1 + .05 * Math.sin(T * 31)); for (let i = 2; i >= 0; i--) { const a = T * 9 + i * 2.1; met({ ax: cx, ay: cy, bx: cx + Math.cos(a) * r * .26, by: cy + Math.sin(a) * r * .26, ra: r * .8, rb: r * .8, c: TE[i % TE.length] }); } }
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.clearColor(TE[0][0], TE[0][1], TE[0][2], 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(S.ch.p); gl.uniform2f(S.ch.u.T, W, H); gl.bindBuffer(gl.ARRAY_BUFFER, S.t); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n), gl.DYNAMIC_DRAW); [[2, 0], [4, 8], [2, 24], [3, 32]].forEach(([c, f], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, 44, f); }); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); if (n) gl.drawArrays(gl.TRIANGLES, 0, n / 11);
      /* puis le liquide */
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, pw, ph); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(S.re.p); gl.uniform1i(S.re.u.Ch, 1); gl.uniform2f(S.re.u.T, W, H); gl.uniform1f(S.re.u.dense, DENSE[d.id] || .9); gl.uniform1f(S.re.u.brille, l.eclat || l.neige ? 1 : 0); gl.uniform1f(S.re.u.time, time); gl.uniform1f(S.re.u.fondu, fondu); gl.uniform1f(S.re.u.pas, Math.max(2.2, U * .022)); for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER, S.q); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); gl.enable(gl.DEPTH_TEST);
    },
    libere() { if (tex) { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); tex = null; tw = 0; } }
  };
  function jet(x, y, n, f, haut) { for (let i = 0; i < n; i++) { const a = haut ? -1.57 + al(-.75, .75) : Math.random() * TOUR, v = U * al(3.2, 9.5) * f; ajoute({ k: 'libre', ax: x + Math.cos(a) * U * .5, ay: y + Math.sin(a) * U * .5, bx: x, by: y, ra: U * al(.022, .075), rb: 2, R: 1, c: voile(teinte()), t0: T, vx: Math.cos(a) * v, vy: Math.sin(a) * v - U * 2.4 * f }); } }
  function tourne(w, dt, Q) { const a = Math.hypot(...w), x = w[0] / a, y = w[1] / a, z = w[2] / a, c = Math.cos(a * dt), s = Math.sin(a * dt), t = 1 - c, R = [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c], N = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) N[j * 3 + i] = R[i] * Q[j * 3] + R[3 + i] * Q[j * 3 + 1] + R[6 + i] * Q[j * 3 + 2]; return N; }
  return o;
};
})(window);
