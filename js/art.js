/* Dessin des cartes, de leurs masques (nacre et or) et des sachets. */
(function (root) {
'use strict';
/* format d'une vraie carte à jouer : 63 × 88 mm */
const W = 640, H = 894, ENCRE = '#4a1747', imgs = {};
/* jetable : une fois envoyée à la puce graphique, l'image ne sert plus, sa mémoire est rendue */
const jetable = c => { c.jetable = true; return c; };
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function image(src) { if (!imgs[src]) imgs[src] = new Promise(ok => { const i = new Image(); /* décodée à part, avant de servir : pas d'arrêt au moment de la peindre */ i.onload = () => { if (i.decode) i.decode().catch(() => {}).then(() => ok(i)); else ok(i); }; i.onerror = () => ok(null); i.src = src; }); return imgs[src]; }
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function coeur(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * .82); g.bezierCurveTo(x - s * 1.5, y - s * .15, x - s * .75, y - s * 1.15, x, y - s * .35); g.bezierCurveTo(x + s * .75, y - s * 1.15, x + s * 1.5, y - s * .15, x, y + s * .82); g.closePath(); }
function etoile(g, x, y, s) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * .52 : s; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }
/* fond : petits cœurs en quinconce */
function semis(g, w, h, coul, pas = 58, forme = coeur) { g.fillStyle = coul; for (let j = 0, y = 10; y < h + pas; y += pas * .8, j++) for (let x = j % 2 ? pas / 2 : 0; x < w + pas; x += pas) { forme(g, x, y, 9); g.fill(); } }
/* texte centré, à la plus grande taille qui tient */
function texte(g, t, x, y, w, h, max, coul, police = '"Mochiy Pop One"') {
  let s = max, L; for (; s > 18; s -= 2) { g.font = `400 ${s}px ${police}, sans-serif`; L = []; let l = ''; for (const m of t.split(' ')) { const e = l ? l + ' ' + m : m; if (g.measureText(e).width > w && l) { L.push(l); l = m; } else l = e; } L.push(l); if (L.length * s * 1.22 <= h && L.every(q => g.measureText(q).width <= w)) break; }
  g.fillStyle = coul; g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach((q, i) => g.fillText(q, x, y + (i - (L.length - 1) / 2) * s * 1.22)); return s;
}
const FEN = [34, 88, 572, 572, 54], PLAQUE = [34, 630, 572, 228, 50];
/* bord blanc, puis le fond à l'intérieur */
function bord(g, dedans) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.save(); rr(g, 15, 15, W - 30, H - 30, 34); g.clip(); dedans(); g.restore(); }
function cadre(g, pastel, flash, or) { bord(g, () => { if (or) { const a = g.createLinearGradient(0, 0, W, H); ['#ffb300', '#ffe680', '#ffbf1f', '#fff0a8', '#ffa800'].forEach((c, i) => a.addColorStop(i / 4, c)); g.fillStyle = a; } else g.fillStyle = pastel; g.fillRect(0, 0, W, H); semis(g, W, H, or ? '#ffffff80' : flash + '3d', 58, or ? etoile : coeur); }); }
function fenetre(g, im) { const [x, y, w, h, r] = FEN; g.save(); rr(g, x, y, w, h, r); g.fillStyle = '#fff'; g.fill(); g.clip(); if (im) g.drawImage(im, x, y, w, h); g.restore(); g.lineWidth = 13; g.strokeStyle = '#fff'; rr(g, x, y, w, h, r); g.stroke(); }
function plaque(g, flash) { const [x, y, w, h, r] = PLAQUE; g.fillStyle = flash; rr(g, x, y + 9, w, h, r); g.fill(); g.fillStyle = '#fff'; rr(g, x, y, w, h, r); g.fill(); }
const insignes = (g, n) => {
  g.fillStyle = '#fff'; rr(g, 32, 28, 206, 52, 26); g.fill(); for (let i = 0; i < 4; i++) { coeur(g, 66 + i * 46, 54, 15); g.fillStyle = i < c4(n) ? n.flash : '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = i < c4(n) ? n.flash : n.flash + '77'; g.stroke(); }
  g.fillStyle = n.fonce; rr(g, 478, 28, 130, 50, 25); g.fill(); texte(g, '+' + n.pts, 543, 54, 110, 40, 31, '#fff');
}, c4 = n => Object.values(NIVEAUX).indexOf(n) + 1;
/* le nuage blanc où s'écrit la question */
function nuage(g, x, y, a, b) { g.beginPath(); for (let i = 0; i <= 160; i++) { const t = i / 160 * Math.PI * 2, k = 1 + .04 * Math.cos(t * 12), e = .82, s = v => Math.sign(v) * Math.pow(Math.abs(v), e); g.lineTo(x + s(Math.cos(t)) * a * k, y + s(Math.sin(t)) * b * k); } g.closePath(); }
/* face « question » : le texte seul, sans dessin */
function question(c, langue = 'en', or = false) {
  const n = NIVEAUX[c.niv], cv = toile(W, H), g = cv.getContext('2d'); cadre(g, n.pastel, n.flash, or); insignes(g, n); nuage(g, W / 2, 454, 272, 311); g.save(); g.translate(0, 12); g.fillStyle = n.flash; g.fill(); g.restore(); nuage(g, W / 2, 450, 272, 311); g.fillStyle = '#fff'; g.fill();
  texte(g, langue === 'en' ? c.en : c.fr, W / 2, 454, 478, 410, 104, ENCRE); g.fillStyle = n.fonce; rr(g, W / 2 - 105, 800, 210, 52, 26); g.fill(); texte(g, langue === 'en' ? 'English' : 'Français', W / 2, 827, 190, 44, 30, '#fff'); return cv;
}
/* face « écoute » : ni texte ni dessin, juste un haut-parleur */
function oreille(c, or = false) {
  const n = NIVEAUX[c.niv], cv = toile(W, H), g = cv.getContext('2d'); cadre(g, n.pastel, n.flash, or); insignes(g, n); nuage(g, W / 2, 454, 272, 311); g.save(); g.translate(0, 12); g.fillStyle = n.flash; g.fill(); g.restore(); nuage(g, W / 2, 450, 272, 311); g.fillStyle = '#fff'; g.fill();
  g.save(); g.translate(W / 2 - 24, 448); g.lineJoin = g.lineCap = 'round'; g.fillStyle = g.strokeStyle = n.flash; g.lineWidth = 26; g.beginPath(); g.moveTo(-104, -42); g.lineTo(-56, -42); g.lineTo(16, -100); g.lineTo(16, 100); g.lineTo(-56, 42); g.lineTo(-104, 42); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 25; for (const [ra, a] of [[62, .75], [112, .85]]) { g.beginPath(); g.arc(22, 0, ra, -a, a); g.stroke(); } g.restore();
  g.fillStyle = n.fonce; rr(g, W / 2 - 105, 800, 210, 52, 26); g.fill(); texte(g, 'Écoute', W / 2, 827, 190, 44, 30, '#fff'); return cv;
}
/* face « gagnée » : le dessin, la réponse en grand et l'autre langue dessous */
async function dessin(c, langue = 'fr', or = false) {
  const n = NIVEAUX[c.niv], im = await image(`img/c/${c.id}.webp`), cv = toile(W, H), g = cv.getContext('2d'), [A, B] = langue === 'fr' ? [c.fr, c.en] : [c.en, c.fr]; cadre(g, n.pastel, n.flash, or); fenetre(g, im); plaque(g, n.flash); insignes(g, n);
  texte(g, A, W / 2, PLAQUE[1] + 84, 530, 134, 62, ENCRE); texte(g, B, W / 2, PLAQUE[1] + 183, 520, 62, 40, n.fonce, '"M PLUS Rounded 1c"'); return cv;
}
/* dos neutre, pendant l'ouverture du sachet */
function dos(niv) { const n = NIVEAUX[niv], cv = toile(W, H), g = cv.getContext('2d'); bord(g, () => { g.fillStyle = n.flash; g.fillRect(0, 0, W, H); semis(g, W, H, '#ffffff3d', 74); }); coeur(g, W / 2, H / 2 - 10, 190); g.lineJoin = 'round'; g.lineWidth = 56; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = n.pastel; g.fill(); return cv; }
async function rectoBonus(id) {
  const b = BONUS[id], im = await image(`img/b/${id}.webp`), cv = toile(W, H), g = cv.getContext('2d'), a = g.createLinearGradient(0, 0, W, H); ['#ffb3dc', '#fff3a6', '#b5f7dc', '#b3dcff', '#dcc4ff'].forEach((c, i) => a.addColorStop(i / 4, c)); bord(g, () => { g.fillStyle = a; g.fillRect(0, 0, W, H); semis(g, W, H, '#ffffff9a', 58, etoile); }); fenetre(g, im); plaque(g, b.a);
  g.fillStyle = ENCRE; rr(g, 215, 26, 210, 54, 27); g.fill(); texte(g, 'Bonus', W / 2, 54, 180, 44, 32, '#fff'); texte(g, b.nom, W / 2, 674, 520, 50, 40, '#7b3a78'); texte(g, b.gros, W / 2, 750, 520, 98, 92, ENCRE); texte(g, b.effet, W / 2, 824, 520, 50, 34, '#7b3a78', '"M PLUS Rounded 1c"'); return cv;
}
/* bonus rare : cadre doré, et les images que le moteur 3D met en relief ou fait bouger */
async function rare(id) {
  const b = BONUS[id], cv = await rectoBonus(id), g = cv.getContext('2d'), a = g.createLinearGradient(0, 0, W, H); ['#ff9d00', '#ffe98a', '#ffc21a', '#fff6c4', '#ffab00'].forEach((c, i) => a.addColorStop(i / 4, c)); const or = toile(W, H), o = or.getContext('2d'), F = FEN, P = PLAQUE; o.fillStyle = a; rr(o, 15, 15, W - 30, H - 30, 34); o.fill(); o.save(); o.clip(); semis(o, W, H, '#ffffff66', 58, etoile); o.restore(); o.globalCompositeOperation = 'destination-out'; o.fillStyle = '#000'; for (const [x, y, w, h, r] of [[F[0] - 7, F[1] - 7, F[2] + 14, F[3] + 14, F[4]], [P[0], P[1], P[2], P[3] + 9, P[4]], [215, 26, 210, 54, 27]]) { rr(o, x, y, w, h, r); o.fill(); } g.drawImage(or, 0, 0); or.width = or.height = 0;
  g.fillStyle = '#b3105c'; rr(g, 170, 24, 300, 58, 29); g.fill(); texte(g, b.royal ? 'Carte royale' : 'Bonus rare', W / 2, 54, 270, 48, 36, '#fff36b'); const r = b.rare === 1 ? { t: 1, a: await image(`img/r/${b.img}_fond.webp`), b: await image(`img/r/${b.img}_perso.webp`) } : { t: b.rare, rond: b.rond, a: await image(`img/r/${b.img}.webp`) }; return { front: cv, mask: masque(true), foil: 1, gold: 1, rare: r.a && (b.rare !== 1 || r.b) ? r : null };
}
/* carte à gratter : une grille de 9 cases, chacune sous sa pastille d'argent. Trois squishies identiques : gagné.
   grille : 9 identifiants. Rien ne distingue une gagnante avant de gratter.
   Trois images : le dessous (fixe), l'argent (le même pour toutes) et « reste », un petit pochoir noir et blanc.
   Gratter ne redessine que le pochoir : c'est la puce graphique qui mélange. */
const Z = [40, 162, 560, 560, 58], COTE = 168, casse = i => [Z[0] + 18 + (i % 3) * (COTE + 10), Z[1] + 18 + (i / 3 | 0) * (COTE + 10)], FONDS = ['#ffd9ea', '#d3f6ff', '#fff4b8', '#e6d9ff', '#d2f7e4'], RW = 256, RH = Math.round(256 * H / W);
let ARGENT = null, MASQT = null;
function argent() {
  if (ARGENT) return ARGENT; const cv = ARGENT = toile(W, H), q = cv.getContext('2d'); q.fillStyle = '#c9ced9'; q.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) { const [x, y] = casse(i); q.save(); q.beginPath(); q.rect(x - 5, y - 5, COTE + 10, COTE + 10); q.clip(); const a = q.createLinearGradient(x, y, x + COTE, y + COTE); ['#c4c9d6', '#f8f9fc', '#b4bbca', '#eceef5', '#a9b0c2'].forEach((k, n) => a.addColorStop(n / 4, k)); q.fillStyle = a; q.fillRect(x - 5, y - 5, COTE + 10, COTE + 10); q.fillStyle = '#ffffff70'; for (let n = 0; n < 9; n++) { (n % 2 ? coeur : etoile)(q, x + 28 + (n % 3) * 56, y + 28 + (n / 3 | 0) * 56, 10); q.fill(); } q.lineJoin = 'round'; q.font = '400 92px "Mochiy Pop One", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 18; q.strokeStyle = '#fff'; q.strokeText('?', x + COTE / 2, y + COTE / 2 + 2); q.fillStyle = '#8f97ad'; q.fillText('?', x + COTE / 2, y + COTE / 2 + 2); q.restore(); }
  return cv;
}
function masqueT() { if (MASQT) return MASQT; const m = MASQT = toile(W / 2, H / 2), k = m.getContext('2d'); k.scale(.5, .5); k.fillStyle = '#500000'; k.fillRect(0, 0, W, H); k.lineWidth = 16; k.strokeStyle = '#ffff00'; rr(k, 8, 8, W - 16, H - 16, 44); k.stroke(); k.fillStyle = '#000040'; rr(k, ...Z); k.fill(); rr(k, 60, 741, 520, 98, 49); k.fill(); return m; }
async function ticket(serie, grille, perdu) {
  const c = serie[2], N = 7, cv = toile(W, H), g = cv.getContext('2d'), im = await Promise.all(grille.map(id => image(`img/q/${id}.webp`))), dec = Math.random() * 5 | 0, bonne = grille.find(id => grille.filter(x => x === id).length >= 3) || null;
  /* v : verdict (null, 'gagne' ou 'perdu') */
  const dessous = (v = null) => { bord(g, () => { const a = g.createLinearGradient(0, 0, 0, H); a.addColorStop(0, c); a.addColorStop(1, '#ff2e93'); g.fillStyle = a; g.fillRect(0, 0, W, H); semis(g, W, H, '#ffffff38', 58, etoile); }); texte(g, 'À gratter', W / 2, 93, 520, 100, 84, '#fff'); g.fillStyle = '#ffffff'; rr(g, ...Z); g.fill();
    const ordre = [...Array(9).keys()].sort((a, b) => (grille[a] === bonne) - (grille[b] === bonne)); for (const i of ordre) { const [x, y] = casse(i), G = v === 'gagne' && grille[i] === bonne, e = G ? 1.045 : 1; g.save(); g.translate(x + COTE / 2, y + COTE / 2); g.scale(e, e); g.translate(-COTE / 2, -COTE / 2); rr(g, 0, 0, COTE, COTE, 34); g.save(); g.clip(); g.fillStyle = G ? '#fff36b' : FONDS[(i * 2 + dec) % 5]; g.fillRect(0, 0, COTE, COTE); if (G) { g.fillStyle = '#ffc93c'; for (let a = 0; a < 10; a++) { g.beginPath(); g.moveTo(COTE / 2, COTE / 2); g.arc(COTE / 2, COTE / 2, 150, a * .6283, a * .6283 + .3142); g.fill(); } } if (im[i]) g.drawImage(im[i], 13, 13, COTE - 26, COTE - 26); if (v && !G) { g.fillStyle = '#ffffff9c'; g.fillRect(0, 0, COTE, COTE); } g.restore(); g.lineWidth = G ? 11 : 4; g.strokeStyle = G ? '#ff2e93' : '#ffffff'; rr(g, 0, 0, COTE, COTE, 34); g.stroke(); g.restore(); }
    g.fillStyle = v === 'gagne' ? '#fff36b' : '#fff'; rr(g, 60, 741, 520, 98, 49); g.fill(); if (v === 'perdu') { texte(g, 'Perdu', W / 2, 772, 400, 50, 42, ENCRE); texte(g, perdu, W / 2, 814, 460, 40, 29, '#8a3dff', '"M PLUS Rounded 1c"'); } else texte(g, v ? 'Gagné !' : '3 identiques = gagné', W / 2, 791, 470, 80, v ? 62 : 42, v ? '#ff2e93' : ENCRE); };
  const reste = toile(RW, RH), q = reste.getContext('2d', { willReadFrequently: true }); q.fillStyle = '#000'; q.fillRect(0, 0, RW, RH); q.scale(RW / W, RH / H); q.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const [x, y] = casse(i); rr(q, x - 1, y - 1, COTE + 2, COTE + 2, 35); q.fill(); } q.fillStyle = '#000';
  dessous(); const T = { front: cv, mask: masqueT(), argent: argent(), reste, bonne, grille, ouvertes: [], pts: Array.from({ length: 9 }, () => new Uint8Array(N * N)),
    dans(u, v) { for (let i = 0; i < 9; i++) { const [x, y] = casse(i); if (!T.ouvertes.includes(i) && u * W > x && u * W < x + COTE && v * H > y && v * H < y + COTE) return true; } return false; },
    /* centre d'une case, de 0 à 1 */
    centre(i) { const [x, y] = casse(i); return [(x + COTE / 2) / W, (y + COTE / 2) / H]; },
    /* un trait de doigt : l'argent part par écailles irrégulières. Rend les cases qui viennent de s'ouvrir. */
    frotte(P) { const R = 36, neuves = []; q.beginPath(); for (let e = 1; e < P.length; e++) { const X0 = P[e - 1][0] * W, Y0 = P[e - 1][1] * H, X1 = P[e][0] * W, Y1 = P[e][1] * H, n = Math.max(1, Math.ceil(Math.hypot(X1 - X0, Y1 - Y0) / 12)); for (let s = 0; s <= n; s++) { const X = X0 + (X1 - X0) * s / n, Y = Y0 + (Y1 - Y0) * s / n; for (let a = 0; a < 10; a++) { const t = a / 10 * 6.283, r = R * (.76 + Math.random() * .42); a ? q.lineTo(X + Math.cos(t) * r, Y + Math.sin(t) * r) : q.moveTo(X + r, Y); } q.closePath();
        for (let i = 0; i < 9; i++) { if (T.ouvertes.includes(i)) continue; const [x, y] = casse(i); if (X < x - R || X > x + COTE + R || Y < y - R || Y > y + COTE + R) continue; for (let b = 0; b < N * N; b++) if (Math.hypot(x + (b % N + .5) * COTE / N - X, y + ((b / N | 0) + .5) * COTE / N - Y) < R * .95) T.pts[i][b] = 1; } } } q.fill();
      for (let i = 0; i < 9; i++) if (!T.ouvertes.includes(i) && T.pts[i].reduce((a, b) => a + b, 0) > N * N * .58) { T.ouvre(i); neuves.push(i); } return neuves; },
    ouvre(i) { const [x, y] = casse(i); T.ouvertes.push(i); q.fillRect(x - 5, y - 5, COTE + 10, COTE + 10); },
    /* trois pareils parmi les cases ouvertes ? */
    trois() { return !!bonne && T.ouvertes.filter(i => grille[i] === bonne).length >= 3; }, fin() { dessous(bonne ? 'gagne' : 'perdu'); } }; return T;
}
/* feuille d'un sticker gagné, et le film argenté qui le cache */
async function feuille(c) {
  const w = 512, im = await image(`img/g/${c.id}.webp`), cv = toile(w, w), g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); const a = g.createLinearGradient(0, 0, w, w); ['#ffd0e6', '#fff3a6', '#c4f7e2', '#cdeaff'].forEach((k, i) => a.addColorStop(i / 3, k)); g.fillStyle = a; rr(g, 12, 12, w - 24, w - 24, 34); g.fill(); g.save(); g.clip(); semis(g, w, w, '#ffffffa0', 58, etoile); g.restore(); if (im) { g.shadowColor = '#7a1f5a55'; g.shadowBlur = 16; g.shadowOffsetY = 7; g.drawImage(im, 34, 34, w - 68, w - 68); }
  const f = toile(w, w), q = f.getContext('2d'), b = q.createLinearGradient(0, 0, w, w); ['#b9a4ff', '#ffb0dc', '#fff0a0', '#a8f0ff', '#c9b0ff'].forEach((k, i) => b.addColorStop(i / 4, k)); q.fillStyle = b; q.fillRect(0, 0, w, w); semis(q, w, w, '#ffffff70', 66); q.lineJoin = 'round'; q.font = '400 250px "Mochiy Pop One", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 40; q.strokeStyle = '#fff'; q.strokeText('?', w / 2, w / 2 + 6); q.fillStyle = '#8a3dff'; q.fillText('?', w / 2, w / 2 + 6);
  const d = toile(64, 64), e = d.getContext('2d'); e.fillStyle = '#fbf4ff'; e.fillRect(0, 0, 64, 64); const m = toile(32, 32), n = m.getContext('2d'); n.fillStyle = '#ff0000'; n.fillRect(0, 0, 32, 32); return { front: cv, film: f, dos: d, mask: m };
}
async function versoBonus() { const cv = toile(W, H), g = cv.getContext('2d'), a = g.createLinearGradient(0, 0, W, H); ['#ff2e93', '#ff8ac2', '#8a3dff'].forEach((c, i) => a.addColorStop(i / 2, c)); bord(g, () => { g.fillStyle = a; g.fillRect(0, 0, W, H); semis(g, W, H, '#ffffff55', 74, etoile); }); etoile(g, W / 2, H / 2, 190); g.lineJoin = 'round'; g.lineWidth = 60; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#ffe14a'; g.fill(); return cv; }
/* rouge : nacre ; vert : or ; bleu : vernis lisse, sans relief */
const MSK = {};
function masque(or = false) { if (MSK[or]) return MSK[or]; const cv = MSK[or] = toile(W / 2, H / 2), g = cv.getContext('2d'); g.scale(.5, .5); g.fillStyle = or ? '#58e000' : '#ff0000'; g.fillRect(0, 0, W, H); g.lineWidth = 16; g.strokeStyle = '#ffff00'; rr(g, 8, 8, W - 16, H - 16, 44); g.stroke(); { const [x, y, w, h, r] = FEN; rr(g, x, y, w, h, r); g.fillStyle = '#3800ff'; g.fill(); g.lineWidth = 13; g.stroke(); } { const [x, y, w, h, r] = PLAQUE; g.fillStyle = '#800000'; rr(g, x, y + 9, w, h, r); g.fill(); g.fillStyle = '#000060'; rr(g, x, y, w, h, r); g.fill(); } g.fillStyle = '#000060'; rr(g, 478, 28, 130, 50, 25); g.fill(); rr(g, 32, 28, 206, 52, 26); g.fill(); return cv; }
function masqueQ(or = false) { const k = 'q' + or; if (MSK[k]) return MSK[k]; const cv = MSK[k] = toile(W / 2, H / 2), g = cv.getContext('2d'); g.scale(.5, .5); g.fillStyle = or ? '#58e000' : '#ff0000'; g.fillRect(0, 0, W, H); g.lineWidth = 16; g.strokeStyle = '#ffff00'; rr(g, 8, 8, W - 16, H - 16, 44); g.stroke(); g.fillStyle = '#000060'; nuage(g, W / 2, 450, 272, 311); g.fill(); for (const [x, y, w] of [[478, 28, 130], [32, 28, 206], [W / 2 - 105, 800, 210]]) { rr(g, x, y, w, 52, 26); g.fill(); } return cv; }
/* un sachet : à gauche le dessin, à droite ce qui est métallisé (rouge) et irisé (bleu) */
const SACHETS = { facile: ['Facile', '#00c98b', '#c4f3dc'], moyen: ['Moyen', '#ff2e93', '#ffcfe3'], difficile: ['Difficile', '#8a3dff', '#ddccff'], expert: ['Expert', '#ffcf00', '#fff0a0'], bonus: ['Surprise', '#ff2e93', '#e4d6ff'], gratter: ['À gratter', '#00a8d6', '#c9f3ff'] };
/* copine : le même sachet, avec la super copine dessus */
async function sachet(cle, copine) {
  const w = 640, h = 985, [nom, flash, pastel] = SACHETS[cle], im = (copine && await image(`img/p/${cle}_c.webp`)) || await image(`img/p/${cle}.webp`), cv = toile(w * 2, h), g = cv.getContext('2d'), j = 68, n = { facile: 1, moyen: 2, difficile: 3, expert: 4 }[cle] || 0;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = pastel; g.fillRect(0, 0, w, h); if (im) g.drawImage(im, 0, 30, w, w * 1.5);
  for (const y of [0, h - j]) { g.fillStyle = flash; g.fillRect(0, y, w, j); g.fillStyle = '#ffffff66'; for (let x = -20; x < w; x += 44) { g.beginPath(); g.moveTo(x, y + j); g.lineTo(x + 22, y + j); g.lineTo(x + 44, y); g.lineTo(x + 22, y); g.fill(); } }
  /* le logo, en grosses lettres gonflées */
  g.lineJoin = 'round'; for (const [t, y, s] of [['Bonbon', 176, 124], ['Class', 278, 104]]) { g.font = `400 ${s}px "Mochiy Pop One", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 42; g.strokeStyle = ENCRE; g.strokeText(t, w / 2, y + 7); g.lineWidth = 26; g.strokeStyle = '#fff'; g.strokeText(t, w / 2, y); g.fillStyle = cle === 'expert' || cle === 'bonus' || cle === 'gratter' ? '#ff2e93' : flash; g.fillText(t, w / 2, y); }
  g.fillStyle = ENCRE; rr(g, 70, h - j - 160, w - 140, 122, 61); g.fill(); g.lineWidth = 9; g.strokeStyle = '#fff'; g.stroke(); texte(g, nom, w / 2, h - j - (n ? 116 : 98), 420, 76, 62, '#fff'); for (let i = 0; i < n; i++) { coeur(g, w / 2 + (i - (n - 1) / 2) * 48, h - j - 66, 16); g.fillStyle = cle === 'expert' ? '#ffcf00' : cle === 'difficile' ? '#c9a5ff' : flash; g.fill(); }
  g.restore(); g.save(); g.translate(w, 0); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = cle === 'bonus' || cle === 'gratter' ? '#2c0070' : '#200048'; g.fillRect(0, 0, w, h); for (const y of [0, h - j]) { g.fillStyle = '#e000c0'; g.fillRect(0, y, w, j); } g.lineJoin = 'round'; for (const [t, y, s] of [['Bonbon', 176, 124], ['Class', 278, 104]]) { g.font = `400 ${s}px "Mochiy Pop One", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 42; g.strokeStyle = '#180020'; g.strokeText(t, w / 2, y + 4); g.fillStyle = '#480040'; g.fillText(t, w / 2, y); } g.fillStyle = '#080008'; rr(g, 70, h - j - 160, w - 140, 122, 61); g.fill(); g.restore(); return cv;
}
const vignettes = {}; let suite = Promise.resolve();
function vignette(cle, copine) { const id = cle + (copine ? '_c' : ''); return vignettes[id] || (vignettes[id] = suite = suite.then(() => new Promise(r => setTimeout(r, 0))).then(() => sachet(cle, copine)).then(a => { const v = CARD3D.packShot(a, 420, 600, -.06, cle === 'difficile' ? .22 : -.24, cle === 'moyen' || cle === 'expert' ? .035 : -.03) || aplat(a); a.width = a.height = 0; return v; })); }
/* sans 3D, le sachet à plat : seulement la face avant */
function aplat(a) { const c = toile(420, 600); c.getContext('2d').drawImage(a, 0, 0, a.width / 2, a.height, 20, 15, 380, 570); return c; }
{ const j = f => (...a) => { const r = f(...a); return r && r.then ? r.then(jetable) : jetable(r); }; question = j(question); oreille = j(oreille); dessin = j(dessin); dos = j(dos); }
root.ART = { rare, ticket, feuille, question, oreille, dessin, dos, masqueQ, rectoBonus, versoBonus, masque, sachet, vignette, image, coeur, etoile };
})(window);
