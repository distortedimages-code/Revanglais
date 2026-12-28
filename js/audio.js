/* Sons : les voix sont des fichiers, les bruitages sont fabriqués à la volée, avec un peu de hasard pour ne jamais s'user. */
(function (root) {
'use strict';
let ac = null, sec = null, salle = null, actif = true, fort = 1, ton = 0; const voix = new Audio(); voix.preload = 'auto';
/* iPhone : sans cela, le bouton silencieux coupe les bruitages mais pas la voix */
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
const al = (a, b) => a + Math.random() * (b - a), midi = m => 440 * Math.pow(2, (m + ton - 69) / 12);
function ctx() {
  if (!ac) { const A = root.AudioContext || root.webkitAudioContext; if (!A) return null; ac = new A(); const lim = ac.createDynamicsCompressor(), g = ac.createGain(); lim.threshold.value = -14; lim.ratio.value = 6; lim.attack.value = .002; lim.release.value = .12; g.gain.value = 1; lim.connect(g); g.connect(ac.destination); sec = ac.createGain(); sec.connect(lim);
    /* petite salle claire, comme une boîte à bonbons en verre */
    const n = ac.sampleRate * .9 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * .55; x[i] = y * Math.pow(1 - i / n, 3.2); } } const cv = ac.createConvolver(), r = ac.createGain(); cv.buffer = b; r.gain.value = .5; salle = ac.createGain(); salle.connect(cv); cv.connect(r); r.connect(lim); }
  if (!ac.onstatechange) ac.onstatechange = () => { if (ac.state === 'running') { if (!joue) lance(); } else if (ac.state === 'interrupted') coupe(); };
  if (ac.state === 'suspended' || ac.state === 'interrupted') { const p = ac.resume(); if (p) p.catch(() => {}); } return ac;
}
function sortie(g, o) { let n = g; if (ac.createStereoPanner && o.pan) { const p = ac.createStereoPanner(); p.pan.value = o.pan; g.connect(p); n = p; } n.connect(sec); if (o.eau !== 0) { const e = ac.createGain(); e.gain.value = o.eau === undefined ? .22 : o.eau; n.connect(e); e.connect(salle); } }
/* une note : f vers f2, montée très courte, extinction douce */
function note(f, t, d, v, o = {}) { const a = ctx(); if (!a || !actif) return; const s = a.createOscillator(), g = a.createGain(), T = a.currentTime + t; s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, T); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, T + (o.gl || d)); if (o.vib) { const l = a.createOscillator(), k = a.createGain(); l.frequency.value = o.vib; k.gain.value = f * (o.prof || .06); l.connect(k); k.connect(s.frequency); l.start(T); l.stop(T + d); } g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime(v * fort, T + (o.att || .004)); g.gain.exponentialRampToValueAtTime(.0004, T + d); s.connect(g); sortie(g, o); s.start(T); s.stop(T + d + .03); }
let tampon = null;
/* un souffle filtré : papier, plastique, sucre */
function bruit(t, d, v, f, o = {}) { const a = ctx(); if (!a || !actif) return; if (!tampon || tampon.sampleRate !== a.sampleRate) { tampon = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const x = tampon.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(), T = a.currentTime + t; s.buffer = tampon; b.type = o.type || 'bandpass'; b.Q.value = o.q || .8; b.frequency.setValueAtTime(f, T); if (o.f2) b.frequency.exponentialRampToValueAtTime(o.f2, T + d); g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime(v * fort, T + (o.att || .003)); g.gain.exponentialRampToValueAtTime(.0004, T + d); s.connect(b); b.connect(g); sortie(g, o); s.start(T, Math.random(), d + .06); }
/* ---- les matières ---- */
const goutte = (t = 0, h = 1, v = .3, pan = 0) => { note(330 * h, t, .11, v, { f2: 940 * h, gl: .06, pan }); note(1900 * h, t + .03, .05, v * .16, { pan }); };                 /* plop de bulle */
const bois = (m, t = 0, v = .3, pan = 0) => { const f = midi(m); note(f, t, .5, v, { pan, eau: .35 }); note(f * 3.94, t, .1, v * .32, { pan }); note(f * 9.2, t, .035, v * .12, { pan }); bruit(t, .015, v * .35, 2600, { pan }); };   /* marimba */
const verre = (m, t = 0, v = .16, pan = 0) => { const f = midi(m); note(f, t, .9, v, { pan, eau: .6 }); note(f * 2.76, t, .45, v * .4, { pan, eau: .6 }); note(f * 5.4, t, .16, v * .22, { pan, eau: .5 }); };                                     /* clochette */
const croc = (t, v = .5) => { for (let i = 0; i < 7; i++) bruit(t + i * .011 + al(0, .006), al(.012, .035), v * al(.4, 1), al(900, 4200), { q: 1.6, eau: .08 }); note(150, t, .07, v * .5, { f2: 80, eau: 0 }); };                                              /* biscuit croqué */
const froisse = (t, n, v, dur) => { for (let i = 0; i < n; i++) bruit(t + Math.random() * dur, al(.008, .03), v * al(.25, 1), al(2400, 8200), { q: 2.2, pan: al(-.5, .5), eau: .1 }); };                                                           /* sachet froissé */
const carton = (t = 0, v = .4, pan = 0) => { bruit(t, .05, v, 1500, { f2: 500, pan, eau: .12 }); note(170, t, .09, v * .62, { f2: 95, pan, eau: .1 }); bruit(t, .012, v * .5, 5200, { pan, eau: 0 }); };                                                    /* carte posée */
const glisse = (t = 0, d = .17, v = .22, pan = 0, haut = 1) => bruit(t, d, v, 700 * haut, { f2: 3400 * haut, q: .7, att: d * .45, pan, eau: .15 });                                                                                                                       /* carte qui file */
const GAMME = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
const SON = {
  tap() { goutte(0, al(.94, 1.06), .3); bruit(0, .012, .14, 3800, { eau: 0 }); },
  prend() { froisse(0, 7, .16, .12); },
  dechire(p = .5) { froisse(0, 9, .5, .07); bruit(0, .06, .3, 3000 + p * 3500, { q: .9 }); note(500 + p * 900, 0, .05, .035, { type: 'triangle' }); },
  ouvre() { froisse(0, 26, .4, .26); bruit(0, .5, .34, 6500, { f2: 900, q: .5 }); note(95, .01, .3, .5, { f2: 48, eau: .1 }); [72, 76, 79, 84, 88, 91].forEach((m, i) => verre(m, .1 + i * .055, .15, (i % 2 ? 1 : -1) * .4)); for (let i = 0; i < 9; i++) goutte(.12 + i * .05 + al(0, .03), al(1.1, 2.1), .09, al(-.7, .7)); },
  carte(i = 0) { glisse(0, .15, .22, al(-.3, .3), al(.95, 1.1)); carton(.13, .24); if (i) note(midi(67 + GAMME[i % 13]), .14, .16, .07, { type: 'triangle' }); },
  retourne() { glisse(0, .1, .24, -.3, 1.2); glisse(.09, .1, .2, .3, 1.5); carton(.2, .3); bruit(.2, .01, .3, 6500, { eau: 0 }); },
  pile() { carton(0, .5); },
  facile() { glisse(0, .22, .24, .4, 1.1); carton(.4, .5, .5); bois(79, .42, .2, .4); bois(84, .5, .22, .5); },
  revoir() { glisse(0, .22, .24, -.4, .8); carton(.4, .5, -.5); bois(72, .42, .18, -.4); bois(69, .52, .18, -.5); },
  /* chaque mot posé monte d'un cran : la phrase devient une petite mélodie */
  pose(i = 0) { goutte(0, Math.pow(2, GAMME[i % 13] / 24), .24); bois(65 + GAMME[i % 13], .035, .2); carton(.03, .16); },
  /* une touche du clavier du mode ultime : un petit bonbon qui claque, une note par lettre */
  touche(k) { if (k < 0) { note(300, 0, .07, .16, { f2: 210 }); carton(.0, .14); return; } const m = 74 + GAMME[(k * 5) % 8]; note(midi(m), 0, .07, .15, { f2: midi(m + 5), gl: .03 }); bruit(0, .014, .13, 3200, { q: 1.4 }); },
  /* un coup sur la serrure du coffre */
  coup(n) { note(150, 0, .16, .5, { f2: 62 }); carton(0, .5); bruit(0, .05, .4, 1800, { q: 1.1 }); for (let i = 0; i < 2 + n; i++) verre(76 + GAMME[(i * 2 + n) % 8], .03 + i * .035, .10); if (n > 2) for (let i = 0; i < 6; i++) note(1900 + Math.random() * 1500, .05 + i * .03, .09, .10, { type: 'triangle' }); },
  retire() { note(620, 0, .11, .22, { f2: 260 }); bruit(0, .02, .1, 2400); },
  valide(i = 0) { bois(72 + GAMME[i % 13], 0, .3); verre(84 + GAMME[i % 13], 0, .1); },
  juste(n = 0) { const k = Math.min(n, 6); note(90, 0, .16, .34, { f2: 55, eau: 0 }); [0, 1, 2, 4].forEach((d, i) => { bois(72 + GAMME[k + d], i * .07, .3, (i - 1.5) * .25); verre(84 + GAMME[k + d], i * .07, .08, (1.5 - i) * .35); }); for (let i = 0; i < 6 + k; i++) goutte(.16 + i * .035 + al(0, .02), al(1.4, 2.6), .06, al(-.8, .8)); },
  combo(n = 2) { const k = Math.min(n, 8); bruit(0, .26, .16, 800, { f2: 5200, att: .16 }); note(midi(60 + k * 2), .02, .24, .13, { f2: midi(72 + k * 2), type: 'triangle' }); verre(84 + k, .24, .16, .3); verre(91 + k, .29, .13, -.3); },
  /* gelée qui tremblote : on rate sans se faire gronder */
  faux() { note(230, 0, .36, .34, { f2: 150, vib: 13, prof: .16 }); note(460, 0, .2, .07, { f2: 290, vib: 13, prof: .16, type: 'triangle' }); goutte(.2, .5, .14); },
  piece(i = 0) { note(midi(88 + Math.min(12, i * .5)), 0, .06, .09, { type: 'triangle', eau: .15 }); note(midi(95 + Math.min(12, i * .5)), .012, .07, .06, { eau: .15 }); },
  tiroir() { [91, 96, 100, 103].forEach((m, i) => verre(m, i * .045, .15, (i - 1.5) * .3)); note(110, 0, .12, .3, { f2: 70, eau: 0 }); bruit(0, .04, .22, 5200); },
  brille() { bruit(0, .5, .1, 2200, { f2: 9000, att: .3, q: 1.5 }); for (let i = 0; i < 12; i++) verre(84 + GAMME[i % 13] + (i > 8 ? 5 : 0), i * .042, .085, Math.sin(i) * .7); [84, 88, 91, 96].forEach(m => verre(m, .56, .12)); },
  bonus() { bruit(0, .3, .1, 1500, { f2: 7000, att: .2 }); [79, 84, 86, 91, 96].forEach((m, i) => verre(m, i * .055, .14, (i - 2) * .25)); goutte(.02, 1.3, .2); },
  /* un son par bonus */
  double() { [0, .16].forEach((t, i) => { note(190 * (1 + i * .5), t, .16, .34, { f2: 420 * (1 + i * .5) }); bois(76 + i * 7, t + .06, .28); }); },
  triple() { [0, .13, .26].forEach((t, i) => { goutte(t, 1 + i * .35, .3); bois([72, 76, 84][i], t + .03, .28); verre([84, 88, 96][i], t + .03, .1); }); },
  croque() { [0, .17, .34].forEach((t, i) => croc(t, .62 - i * .08)); note(260, .56, .16, .3, { f2: 95 }); goutte(.66, .55, .24); },
  chance() { [72, 76, 79, 83, 86].forEach((m, i) => note(midi(m), i * .03, 1.1, .1, { att: .12, eau: .8 })); verre(98, .3, .09); },
  pluie() { for (let i = 0; i < 26; i++) { const t = i * .034 + al(0, .03); al(0, 1) < .55 ? goutte(t, al(1, 2.6), .11, al(-.9, .9)) : verre(72 + GAMME[al(0, 13) | 0], t, .055, al(-.9, .9)); } },
  paillettes() { SON.brille(); },
  oeil() { note(420, 0, .2, .2, { f2: 1150, vib: 7, prof: .03 }); goutte(.2, 1.7, .22); verre(91, .24, .1); },
  niveau() { note(70, 0, .4, .4, { f2: 45, eau: .1 }); [67, 72, 76, 79, 84].forEach((m, i) => { bois(m, i * .085, .3); verre(m + 12, i * .085, .07); }); [79, 84, 88, 91].forEach(m => { bois(m, .52, .24); verre(m + 12, .52, .1); note(midi(m - 12), .52, .9, .07, { type: 'triangle', att: .03, eau: .6 }); }); bruit(.5, .7, .1, 7000, { f2: 2500, eau: .6 }); for (let i = 0; i < 14; i++) goutte(.55 + i * .05, al(1.2, 2.8), .07, al(-.9, .9)); },
  /* sticker : la claque, le vinyle qui adhère, puis qui se décolle */
  colle() { bruit(0, .05, .5, 2300, { f2: 700, eau: .1 }); note(210, 0, .1, .36, { f2: 88, eau: .05 }); bruit(.045, .07, .16, 5200, { q: 1.6, eau: .05 }); goutte(.03, 1.5, .1); },
  decolle() { for (let i = 0; i < 9; i++) bruit(i * .016, .02, .14 + i * .02, 1500 + i * 420, { q: 2.6, eau: .06 }); note(300, .02, .16, .1, { f2: 1050, type: 'triangle' }); goutte(.16, 1.9, .12); },
  agrandit() { glisse(0, .2, .26, 0, 1.1); note(midi(67), .03, .26, .13, { f2: midi(79), gl: .2 }); verre(91, .19, .13); },
  reduit() { glisse(0, .15, .2, 0, .9); note(midi(79), 0, .18, .1, { f2: midi(67), gl: .15 }); carton(.15, .3); },
  /* défi surprise : la nuit tombe. Un souffle qui monte, un gong grave, puis des clochettes en ré mineur, la tonalité de Glassy Shadows. */
  alerte() { const h = m => m - ton; bruit(0, .85, .16, 260, { f2: 3600, att: .7, eau: .7 }); note(midi(h(38)), 0, .85, .2, { f2: midi(h(50)), type: 'triangle', att: .5, eau: .4 }); note(midi(h(38)), .8, 1.9, .32, { eau: .7 }); note(midi(h(50)), .8, 1.5, .2, { type: 'triangle', eau: .7 }); note(midi(h(57)) * 1.01, .8, 1.1, .1, { eau: .8 }); carton(.8, .5); [74, 77, 81, 86, 84, 89].forEach((m, i) => { verre(h(m), .95 + i * .13, .1, Math.sin(i * 2.1) * .7); bois(h(m - 12), .95 + i * .13, .12); }); },
  /* carte animée : l'ongle sur le plastique strié */
  strie() { for (let i = 0; i < 3; i++) bruit(i * .012, .010, .16, al(3000, 5200), { q: 3, eau: .02 }); note(al(760, 900), 0, .05, .05, { type: 'triangle' }); },
  /* paillettes liquides : un petit grelot de verre dans l'eau */
  secoue(v = .6) { bruit(0, .12, .05 + .07 * v, 5200, { f2: 9000, q: 1.2, att: .03, eau: .3 }); for (let i = 0; i < 3; i++) verre(84 + GAMME[al(0, 13) | 0], al(0, .11), .035 + .03 * v, al(-.6, .6)); if (Math.random() < .5) goutte(al(0, .08), al(1.2, 2.2), .07); },
  /* carte à gratter : de l'argent qu'on râpe, puis le verdict */
  gratte(v = .5) { bruit(0, .05 + .03 * v, .20 + .16 * v, al(3200, 5200), { f2: al(5200, 7600), q: 1.1, eau: .03 }); if (Math.random() < .35) bruit(.01, .02, .12, 8200, { q: 2, eau: 0 }); },
  /* une case s'ouvre : une petite note de plus à chaque fois */
  ouvreCase(i = 0) { goutte(0, 1 + i * .07, .3); bois(60 + GAMME[i % 13], .02, .24); verre(72 + GAMME[i % 13], .03, .05); },
  perdu() { note(midi(67), 0, .22, .2, { f2: midi(63), type: 'triangle' }); note(midi(62), .2, .4, .2, { f2: midi(57), type: 'triangle' }); goutte(.5, .5, .14); },
  /* distributeur */
  jeton() { verre(91, 0, .2); verre(96, .07, .2); note(1250, .10, .12, .12); for (let i = 0; i < 4; i++) carton(.24 + i * .07, .22 - i * .04); },
  clac(i = 0) { carton(0, .7); note(150 + i * 9, 0, .05, .4, { f2: 90 }); bruit(.01, .025, .35, 3300, { q: 1.6, eau: .04 }); note(midi(60 + GAMME[i % 13]), .02, .1, .12, { type: 'triangle' }); },
  /* deux capsules qui se touchent : petit clic de plastique */
  choc(v = .5) { note(al(880, 1150), 0, .035, .05 + .10 * v, { f2: 520 }); bruit(0, .014, .06 + .12 * v, al(2600, 3600), { q: 2.2, eau: .05 }); },
  bloque() { note(130, 0, .09, .4, { f2: 80 }); carton(.04, .4); },
  roule() { for (let i = 0; i < 9; i++) { const t = i * .075 + i * i * .004; note(al(320, 420), t, .05, .2 - i * .015, { f2: 210 }); bruit(t, .02, .22 - i * .02, 1900, { q: 2, eau: .06 }); } carton(.92, .7); note(210, .92, .14, .34, { f2: 110 }); },
  cran(v = 0) { bruit(0, .022, .34, 2600 + v * 2200, { q: 2.4, eau: .03 }); note(260 + v * 260, 0, .045, .22, { f2: 180 + v * 200, type: 'triangle' }); },
  capsule() { note(180, 0, .08, .5, { f2: 620 }); goutte(.02, 1.1, .5); bruit(.02, .16, .24, 2200, { f2: 6500, eau: .3 }); [72, 79, 84, 88, 91].forEach((m, i) => { bois(m, .10 + i * .06, .24); verre(m + 12, .12 + i * .06, .07); }); },
  /* squishies : g gelée, m mousse, p paillettes, u gluant */
  mou(quoi, v = .5, sorte = 'gel') {
    /* la bulle : une peau de caoutchouc qui se tend de plus en plus, puis le souffle quand elle se vide */
    if (quoi === 'gonfle') { const f = 190 * Math.pow(2, v * 1.5) * al(.97, 1.03); note(f, 0, .19, .07 + .06 * v, { f2: f * 1.16, type: 'triangle', vib: 24, prof: .03, eau: .06 }); bruit(0, .12, .05 + .05 * v, 1100 + 2300 * v, { f2: 1500 + 2900 * v, q: 5, att: .04, eau: .04 }); if (v > .9) goutte(.02, 1.5, .08); return; }
    if (quoi === 'degonfle') { bruit(0, .20 + .16 * v, .30, 2600, { f2: 260, q: .9, eau: .08 }); note(560, 0, .26, .24, { f2: 110, vib: 15, prof: .14 }); goutte(.16, .7, .28); goutte(.26, .95, .14); return; }
    /* croûte : une rafale de petits éclats secs, plus serrée quand on écrase plus fort */
    if (sorte === 'croustille') {
      if (quoi === 'craque') { const n = 2 + v * 11 | 0; for (let i = 0; i < n; i++) { const t = al(0, .05 + .09 * v); bruit(t, al(.004, .020), (.16 + .34 * v) * al(.4, 1), al(1100, 7200), { q: al(1.2, 3.2), pan: al(-.35, .35), eau: .03 }); if (i % 3 === 0) note(al(700, 1900), t, .014, .10 * v + .03, { f2: al(260, 520), type: 'triangle', eau: 0 }); } if (v > .45) note(170, 0, .06, .30 * v, { f2: 80, eau: 0 }); return; }
      if (quoi === 'touche') { bruit(0, .03, .20, 1500, { f2: 600, q: 1.2, eau: .02 }); note(210, 0, .05, .16, { f2: 110 }); } else if (quoi === 'lache') for (let i = 0; i < 3 + v * 5; i++) bruit(al(.02, .30), al(.004, .012), al(.04, .12), al(2400, 7600), { q: 2.6, eau: .03 }); else bruit(0, .02, .05 + .05 * v, al(1800, 4200), { q: 2, eau: .02 }); return;
    }
    /* liquides : gargouillis, bulles, glaçons, gel qui sort du tube */
    if (sorte === 'liquide') {
      /* il gonfle : le caoutchouc couine de plus en plus aigu, et le liquide bouillonne dedans */
      if (quoi === 'gonfle') { const f = 150 * Math.pow(2, v * 1.9) * al(.97, 1.03); note(f, 0, .20, .09 + .09 * v, { f2: f * 1.22, type: 'triangle', vib: 20 + v * 16, prof: .04, eau: .06 }); bruit(0, .15, .06 + .08 * v, 800 + 2600 * v, { f2: 1300 + 3400 * v, q: 4.5, att: .05, eau: .04 }); goutte(.05, al(.4, .6) + v * .9, .07 + .08 * v); if (v > .7) note(58, 0, .13, .22 * v, { f2: 48 }); return; }
      if (quoi === 'degonfle') { bruit(0, .24 + .30 * v, .32, 3000, { f2: 300, q: .9, eau: .08 }); note(620, 0, .20 + .24 * v, .20, { f2: 105, vib: 19, prof: .20 }); for (let i = 0; i < 2 + v * 4; i++) goutte(.12 + i * .07, al(.5, 1.2), .12, al(-.5, .5)); return; }
      /* splash : la peau claque, le grave cogne, une gerbe s'ouvre, puis les gouttes retombent */
      if (quoi === 'boum') { bruit(0, .035, .95, 5200, { q: .6 }); note(210, 0, .42, .95, { f2: 38 }); note(96, .012, .55, .55, { f2: 30 }); bruit(.008, .50, .62, 3600, { f2: 420, q: .55, att: .012, eau: .22 }); bruit(.10, .62, .30, 1500, { f2: 260, q: .7, att: .12, eau: .25 }); for (let i = 0; i < 13; i++) goutte(.10 + Math.pow(Math.random(), 1.5) * .95, al(.38, 1.5), al(.08, .20), al(-.8, .8)); return; }
      if (quoi === 'plaf') { bruit(0, .06 + .08 * v, .16 + .30 * v, 1500 - 800 * v, { f2: 300, q: .9, att: .004, pan: al(-.7, .7), eau: .06 }); note(190 - 90 * v, 0, .09, .14 + .20 * v, { f2: 62, pan: al(-.5, .5) }); if (v > .4) goutte(.05, al(.5, .9), .12, al(-.6, .6)); return; }
      if (quoi === 'essuie') { const f = 640 + 520 * v; note(f, 0, .10, .07, { f2: f * 1.35, type: 'triangle', vib: 34, prof: .05 }); bruit(0, .12, .13, 2300, { f2: 3400, q: 3, att: .03 }); goutte(.04, al(.8, 1.4), .07); return; }
      /* tout revient : une grande aspiration qui monte */
      if (quoi === 'reviens') { bruit(0, .92, .42, 260, { f2: 3600, q: 1.5, att: .75, eau: .08 }); note(70, 0, .92, .24, { f2: 560, vib: 13, prof: .10 }); for (let i = 0; i < 12; i++) goutte(.08 + Math.pow(i / 12, .6) * .78, .4 + i * .10, .08 + i * .008, al(-.6, .6) * (1 - i / 12)); return; }
      if (quoi === 'plop') { note(260, 0, .17, .62, { f2: 780, gl: .06 }); goutte(.01, .8, .38); verre(91, .06, .09); verre(96, .13, .08); note(150, .10, .28, .22, { f2: 270, vib: 14, prof: .16 }); return; }
      if (quoi === 'glou') { const n = 1 + v * 2.5 | 0; for (let i = 0; i < n; i++) goutte(i * al(.05, .09), al(.42, .72) * (1 + i * .12), .13 + .12 * v, al(-.3, .3)); bruit(0, .22 + .1 * v, .09 + .10 * v, al(420, 700), { f2: al(900, 1500), q: 1.1, att: .07, eau: .08 }); return; }
      if (quoi === 'bulle') { goutte(0, al(1.3, 2.3), .05 + v * 1.2, al(-.4, .4)); return; }
      if (quoi === 'ploc') { goutte(0, al(.6, .95), .08 + .12 * v, al(-.3, .3)); return; }
      if (quoi === 'lave') { note(al(92, 128), 0, .42, .11 + .08 * v, { f2: al(180, 260), vib: 6, prof: .12 }); goutte(.24, al(.34, .5), .07, al(-.3, .3)); return; }
      if (quoi === 'glacon') { for (let i = 0; i < 1 + v * 2; i++) verre(al(91, 101), i * al(.03, .06), .05 + .07 * v, al(-.4, .4)); return; }
      if (quoi === 'etoile') { verre(96 + GAMME[Math.random() * 6 | 0], 0, .03 + .03 * v, al(-.5, .5)); return; }
      if (quoi === 'sort') { bruit(0, .13, .15 + .08 * v, al(380, 620), { f2: al(700, 1150), q: 3.4, att: .03, eau: .04 }); if (Math.random() < .5) goutte(.03, al(.5, .8), .11); return; }
      if (quoi === 'aspire') { bruit(0, .11, .15, 1500 - 700 * v, { f2: 2300, q: 4.5, att: .05, eau: .05 }); goutte(.04, al(.9, 1.5), .10); return; }
      if (quoi === 'touche') { note(170, 0, .10, .24, { f2: 84 }); goutte(.02, al(.55, .8), .2); return; }
      if (quoi === 'lache') { note(130 + 80 * v, 0, .26, .18, { f2: 280, vib: 15, prof: .16 }); for (let i = 0; i < 2 + v * 3; i++) goutte(.05 + i * .07, al(.6, 1.3), .10); return; }
      goutte(0, al(.45, .85), .09 + .07 * v, al(-.4, .4)); bruit(0, .09, .06 + .06 * v, al(500, 900), { f2: al(900, 1700), q: 1.6, att: .03, eau: .06 }); return;
    }
    /* mousse à mémoire de forme : l'air sort sans bruit, puis revient dans un long souffle */
    if (sorte === 'lent') { if (quoi === 'touche') bruit(0, .30, .17, 620, { f2: 240, q: .6, att: .06, eau: .03 }); else if (quoi === 'lache') { bruit(0, 1.5, .075 + .04 * v, 300, { f2: 950, q: .6, att: .5, eau: .06 }); } else bruit(0, .15, .05 + .05 * v, al(300, 480), { f2: al(200, 320), q: .7, att: .05, eau: .02 }); return; }
    /* pâte à modeler : sourd et collant */
    if (sorte === 'pate') { if (quoi === 'touche') { note(96, 0, .12, .30, { f2: 58, eau: .02 }); bruit(0, .06, .16, 420, { f2: 200, q: 1, eau: .02 }); } else if (quoi === 'lache') { goutte(0, al(.34, .46), .14); bruit(0, .05, .12, 900, { f2: 420, q: 2.2, eau: .03 }); } else { bruit(0, .10, .10 + .08 * v, al(240, 460), { f2: al(160, 300), q: 2.4, att: .03, eau: .02 }); if (Math.random() < .4) note(al(80, 120), 0, .09, .07 + .06 * v, { f2: al(60, 90) }); } return; }
    if (sorte === 'mousse') { if (quoi === 'touche') { bruit(0, .13, .20, 700, { f2: 300, q: .8, eau: .03 }); note(120, 0, .10, .22, { f2: 72 }); } else if (quoi === 'lache') { bruit(0, .34, .10 + .06 * v, 420, { f2: 1300, q: .7, att: .12, eau: .04 }); } else bruit(0, .09, .10 + .08 * v, al(420, 820), { f2: al(300, 600), q: 1.2, eau: .02 }); return; }
    const h = sorte === 'gluant' ? .62 : sorte === 'paillettes' ? 1.15 : .9;
    if (quoi === 'touche') { note(210 * h, 0, .10, .26, { f2: 95 * h }); goutte(.02, al(.5, .8) * h, .2); bruit(0, .06, .16, 900, { f2: 380, q: 2.2, eau: .04 }); }
    else if (quoi === 'lache') { const n = 1 + v * 4 | 0; note((150 + 90 * v) * h, 0, .34 + .2 * v, .20 + .16 * v, { f2: 330 * h, vib: 17 - 5 * v, prof: .16 }); goutte(.03, (.6 + v * .5) * h, .3); for (let i = 0; i < n; i++) goutte(.10 + i * .07, al(.6, 1.2) * h, .09); if (sorte === 'gluant') bruit(0, .12, .26, 600, { f2: 2300, q: 2.6, eau: .06 }); }
    else { goutte(al(0, .02), al(.45, .95) * h * (1 + v * .5), .10 + .08 * v, al(-.4, .4)); bruit(0, .06, .10 + .08 * v, al(500, 1000) * (1 + v), { f2: al(260, 520), q: 3.2, eau: .03 }); if (quoi === 'etire') note((130 + 190 * v) * h, 0, .08, .08 + .06 * v, { f2: (150 + 230 * v) * h, type: 'triangle' }); }
    if (sorte === 'paillettes' && quoi !== 'touche') for (let i = 0; i < 2; i++) verre(96 + GAMME[Math.random() * 6 | 0], al(0, .06), .022, al(-.7, .7));
  },
  /* papier bulle : chaque bulle a sa note */
  bulle(i = 0, or) { note(420, 0, .05, .5, { f2: 130 }); bruit(0, .02, .5, 2600, { f2: 900, eau: .05 }); bois(60 + GAMME[i % 13], .012, .22); goutte(.01, 1.1 + (i % 7) * .09, .2); if (or) { verre(96, .05, .16); verre(103, .12, .14); } },
  presse() { bruit(0, .05, .10, 700, { q: 2, eau: .02 }); },
  /* film qu'on décolle : ça crisse, de plus en plus aigu */
  pele(p = 0) { bruit(0, .035, .16 + .18 * p, 1400 + 3200 * p, { f2: 2300 + 3600 * p, q: 2.8, eau: .05 }); if (Math.random() < .3) note(300 + 600 * p, 0, .04, .06, { f2: 460 + 800 * p, type: 'triangle' }); },
  tic(i = 0) { bois(i % 2 ? 84 : 79, 0, .2); },
  coeur() { note(midi(76), 0, .16, .22, { f2: midi(64), type: 'triangle' }); goutte(.12, .6, .2); },
  debloque() { SON.niveau(); for (let i = 0; i < 14; i++) verre(84 + GAMME[i % 13], .9 + i * .05, .07, Math.sin(i) * .7); },
  pop(n = 1) { for (let i = 0; i < n; i++) goutte(i * .03 + al(0, .05), al(1.1, 2.6), .055, al(-.8, .8)); },
};
/* voix.json : un mp3 en base64 par phrase, et sa version lente en « _lent » */
const VX = {}, paquet = fetch('voix.json').then(r => r.json()).then(d => { for (const k in d) VX[k] = d[k]; }).catch(() => {});
const adresse = k => { const v = VX[k]; if (v && !v.startsWith('blob:')) { const b = atob(v), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); VX[k] = URL.createObjectURL(new Blob([u], { type: 'audio/mpeg' })); } return VX[k]; };
/* iPhone : le lecteur doit avoir joué une fois pendant un vrai toucher */
document.addEventListener('click', () => { ctx(); reveil(); try { voix.src = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMQAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAABwAAAWgAmZmZmZmZmZmZmZmZmZmqqqqqqqqqqqqqqqqqqru7u7u7u7u7u7u7u7u7zMzMzMzMzMzMzMzMzMzM3d3d3d3d3d3d3d3d3d3u7u7u7u7u7u7u7u7u7v//////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQEIAAAAAAAAAFo3WAh7wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//MUxAAAAANIAAAAAExBTUUzLjEwMFVV//MUxAsAAANIAAAAAFVVVVVVVVVVVVVV//MUxBYAAANIAAAAAFVVVVVVVVVVVVVV//MUxCEAAANIAAAAAFVVVVVVVVVVVVVV//MUxCwAAANIAAAAAFVVVVVVVVVVVVVV//MUxDcAAANIAAAAAFVVVVVVVVVVVVVV//MUxEIAAANIAAAAAFVVVVVVVVVVVVVV'; const p = voix.play(); if (p) p.catch(() => {}); } catch (e) {} }, { capture: true, once: true });
/* ---------- musiques : Calm and Cool, Level Up! (deux versions), Glassy Shadows pour les défis, par distorted_images ----------
   S et E : début et fin de boucle, en secondes. ton : décalage des bruitages pour qu'ils sonnent dans la tonalité du morceau. */
const PISTES = { calme: { S: .1243, E: 49.683, ton: -5 }, fievre: { S: 9.985, E: 43.963, ton: -5 }, fete: { ton: 2 }, defi: { S: 2.9373, E: 96.656, ton: -7 } }, SONS = {}; let veut = null, volume = .2, joue = null, musOn = true, pret = false, duc = null, reprise = null;
function piste(n) { return SONS[n] || (SONS[n] = fetch(`mus/${n}.mp3`).then(r => r.arrayBuffer()).then(b => new Promise((ok, ko) => { const p = ac.decodeAudioData(b, ok, ko); if (p && p.then) p.then(ok, ko); })).catch(() => { delete SONS[n]; return null; })); }
const ou = j => { const P = PISTES[j.nom]; let t = j.de + ac.currentTime - j.t0; if (P.E && t > P.E) t = P.S + (t - P.S) % (P.E - P.S); return t; };
function eteint(d = .9) { if (!joue) return; const j = joue; joue = null; if (j.nom === 'calme') PISTES.calme.pos = ou(j); j.src.onended = null; j.g.gain.cancelScheduledValues(ac.currentTime); j.g.gain.setTargetAtTime(0, ac.currentTime, d / 4); j.src.stop(ac.currentTime + d + .2); if (j.nom === 'defi') delete SONS.defi; /* long morceau : on rend la mémoire */ }
/* iPhone : après un passage en arrière-plan (ou un appel), le contexte audio repart mais une boucle déjà lancée reste muette.
   On note donc où elle en était, on la jette, et on en relance une neuve au même endroit. */
function coupe() { if (!joue) return; const j = joue; joue = null; reprise = { nom: j.nom, t: ou(j) }; j.src.onended = null; try { j.src.stop(); } catch (e) {} j.g.disconnect(); }
function retour() { if (!ac || document.hidden) return; coupe(); if (duc) { duc.gain.cancelScheduledValues(0); duc.gain.value = 1; } const p = ac.resume(); if (p) p.then(lance, () => {}); }
async function lance() {
  if (!pret || !musOn || !veut || document.hidden || !ctx()) return; if (ac.state !== 'running') return; /* sinon, onstatechange ou le prochain toucher s'en charge */ if (joue && joue.nom === veut.nom) { joue.g.gain.setTargetAtTime(volume, ac.currentTime, .3); return; } const v = veut, b = await piste(v.nom); if (!b || veut !== v || !musOn || (joue && joue.nom === v.nom)) return;
  if (!duc) { duc = ac.createGain(); duc.connect(ac.destination); } eteint(); const P = PISTES[v.nom], src = ac.createBufferSource(), g = ac.createGain(), rep = reprise && reprise.nom === v.nom && reprise.t < b.duration - 2 ? reprise.t : null, de = rep !== null ? rep : v.de !== undefined ? v.de : P.pos || 0; reprise = null; src.buffer = b; if (P.E) { src.loop = true; src.loopStart = P.S; src.loopEnd = P.E; } else src.onended = () => { joue = null; MUS.joue('calme', .3); };
  g.gain.setValueAtTime(0, ac.currentTime); g.gain.setTargetAtTime(volume, ac.currentTime + .05, v.nom === 'calme' ? .35 : .1); src.connect(g); g.connect(duc); src.start(0, de); joue = { nom: v.nom, src, g, de, t0: ac.currentTime }; ton = P.ton;
}
const reveil = () => { pret = true; lance(); };
/* la musique s'efface quand la voix parle */
const baisse = b => { if (duc) duc.gain.setTargetAtTime(b ? .26 : 1, ac.currentTime, b ? .05 : .28); };
voix.addEventListener('playing', () => { if (voix.src.startsWith('blob:')) baisse(true); }); for (const e of ['ended', 'pause', 'error']) voix.addEventListener(e, () => baisse(false));
/* rien ne joue quand le jeu n'est plus à l'écran */
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { try { voix.pause(); } catch (e) {} coupe(); ac.suspend().catch(() => {}); } else retour(); });
root.addEventListener('pageshow', e => { if (e.persisted) retour(); });
/* si le téléphone n'a prévenu de rien : un trou dans le temps veut dire que le jeu a dormi */
let battement = Date.now(); setInterval(() => { const t = Date.now(), trou = t - battement; battement = t; if (trou > 4000 && !document.hidden) retour(); }, 1000);
/* filet de sécurité : à chaque toucher, si la musique devrait jouer et ne joue pas, on la relance */
document.addEventListener('click', () => { if (pret && musOn && veut && !joue && ctx()) lance(); }, true);
const MUS = root.MUS = { joue(nom, v = .2, de) { volume = v; if (!veut || veut.nom !== nom || (joue && joue.nom !== nom)) veut = { nom, de }; lance(); }, charge(n) { if (musOn && ctx()) piste(n); }, actif(v) { musOn = v; if (!v && ac) { eteint(.4); ton = 0; } else lance(); }, get etat() { return joue && { nom: joue.nom, pos: +ou(joue).toFixed(1), ctx: ac.state, boucle: joue.src.loop, vol: joue.g.gain.value, duc: duc.gain.value, ton }; } };
let tour = 0;
/* volume de chaque bruitage, réglé à la mesure pour rester sous la voix */
const VOL = { tap: 2.3, prend: 6, dechire: 5, ouvre: 1.15, carte: 1.6, retourne: 1.4, pile: 2.8, facile: 1.5, retire: 3, faux: 1.7, piece: 4, brille: .8, double: .8, triple: .65, croque: 1.25, pluie: 1.6, oeil: 1.4, niveau: .62, pop: 2.6, colle: 1.3, decolle: 1.5, agrandit: 1.3, reduit: 1.3 };
for (const k of Object.keys(SON)) { const f = SON[k]; SON[k] = (...a) => { const av = fort; fort = VOL[k] || 1; try { f(...a); } catch (e) { console.warn(e); } fort = av; }; }
async function dire(id, lent) { const n = ++tour; await paquet; const url = adresse(id + (lent ? '_lent' : '')); if (!url || n !== tour) return; return new Promise(ok => { try { voix.src = url; voix.onended = voix.onerror = () => ok(); const p = voix.play(); if (p) p.catch(() => ok()); } catch (e) { ok(); } }); }
root.SON = SON; root.VOIX = { dire, stop() { tour++; try { voix.pause(); } catch (e) {} } }; root.sonActif = v => { actif = v; };
})(window);
