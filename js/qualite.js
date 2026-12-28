/* Rendre le jeu fluide partout, des iPad récents aux plus anciens.
   1. Au premier lancement, on mesure la puissance de la puce graphique (moins d'un dixième de seconde).
   2. Elle fixe combien de pixels on peut calculer à chaque image, donc la finesse de chaque écran, et s'il faut des reflets simplifiés.
   3. Pendant le jeu, on surveille : si ça peine, on baisse encore ; si tout est fluide, on tente de remonter.
   4. En dernier recours, 30 images par seconde bien régulières : c'est plus doux à l'œil que 45 qui sautent. */
(function (root) {
'use strict';
/* ce qui manque aux Safari d'avant 2022 */
if (root.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(Array.isArray(r) ? r[0] : r || 0, Math.abs(w) / 2, Math.abs(h) / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };

const P = new URLSearchParams(location.search), HAUT = Math.min(2, root.devicePixelRatio || 1), BAS = Math.min(1, HAUT), CLE = 'bonbon-finesse2', force = +P.get('finesse') || 0;
/* r : pixels de carte calculés par seconde ; k : correction apprise en jouant */
let E = { r: 0, k: 1, leger: false, fige: false, trente: false, essais: 0 }, v = 1, d = HAUT, n = 0, lent = 0, somme = 0, carre = 0, saute = 25, calme = 0, avant = null, dernier = 0, plafond = false;
const retiens = () => { v++; E.t = Date.now(); try { localStorage.setItem(CLE, JSON.stringify(E)); } catch (e) {} };
try { const s = JSON.parse(localStorage.getItem(CLE) || 'null'); if (s && Date.now() - s.t < 12e8) E = s; } catch (e) {}

/* un calcul de même poids que nos cartes, répété jusqu'à durer assez longtemps pour être mesuré */
function mesure() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const gl = cv.getContext('webgl', { antialias: false, depth: false }); if (!gl) return 0;
  const s = (t, c) => { const q = gl.createShader(t); gl.shaderSource(q, c); gl.compileShader(q); return q; }, p = gl.createProgram(); gl.attachShader(p, s(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 u;void main(){u=a;gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, s(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 u;uniform float g;void main(){vec4 v=vec4(u,g,u.x*u.y);for(int i=0;i<32;i++)v=fract(v*1.7+v.wxyz*.3+.1);gl_FragColor=v;}')); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return 0;
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0); const u = gl.getUniformLocation(p, 'g'), px = new Uint8Array(4);
  const passe = k => { const t = performance.now(); for (let i = 0; i < k; i++) { gl.uniform1f(u, i * .01); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
  passe(2); let k = 4, t = passe(k); while (t < 14 && k < 2048) { k *= t < 3 ? 4 : 2; t = passe(k); } t = Math.min(t, passe(k)); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return k * 65536 / Math.max(t, .5) * 1000;
}
root.QUAL = {
  get v() { return v; }, get leger() { return P.has('leger') ? P.get('leger') !== '0' : E.leger; }, get etat() { return { ...E, d }; },
  prepare() { if (E.r) return; let r = 0; try { r = mesure(); } catch (e) {} E.r = r || 3e8; E.leger = E.r < 1.8e8; retiens(); },
  /* finesse d'un écran de W × H ; poids : ce que coûte un de ses pixels, comparé à une carte */
  pour(W, H, poids = 1) { if (force) return d = force; QUAL.prepare(); const b = E.r * .018 * E.k / poids; return d = Math.round(Math.max(BAS, Math.min(HAUT, Math.sqrt(b / Math.max(1, W * H)))) * 20) / 20; },
  debut() { n = lent = somme = carre = 0; saute = 25; },
  /* faut-il sauter cette image ? Quand rien ne bouge vraiment, 30 par seconde suffisent. */
  passe(now, vif) { if (now - dernier < (!vif || E.trente ? 28 : 0)) return true; dernier = now; return false; },
  /* ms : le temps écoulé depuis l'image d'avant */
  note(ms) {
    if (force || E.trente || plafond || ms > 250 || ms < 4) return; if (saute > 0) { saute--; return; } n++; somme += ms; carre += ms * ms; if (ms > 21) lent++; if (n < 40) return;
    const m = somme / n, ecart = Math.sqrt(Math.max(0, carre / n - m * m)), part = lent / n; n = lent = somme = carre = 0;
    if (part > .2) {
      calme = 0; saute = 12; const av = avant; avant = null; if (av && av.haut) { E.k = av.k; E.leger = av.leger; E.fige = true; return retiens(); }
      /* baisser n'a rien changé, et le rythme est parfaitement régulier : c'est l'appareil qui se limite à 30 (économie d'énergie). On n'y touche pas. */
      if (av && m > av.m * .95) { E.k = av.k; if (ecart < 3 && m > 30 && m < 36) { plafond = true; return retiens(); } if (!E.leger) E.leger = true; else E.trente = true; return retiens(); }
      if (d > BAS + .06) { avant = part > .5 ? { m, k: E.k } : null; E.k *= part > .5 ? .68 : .85; E.essais = 9; } else if (!E.leger) E.leger = true; else if (part > .4) E.trente = true; return retiens();
    }
    avant = null; if (E.fige || E.essais > 3 || (d >= HAUT - .03 && !E.leger)) return;
    if (++calme > 5) { calme = 0; E.essais++; saute = 12; avant = { m, k: E.k, leger: E.leger, haut: true }; if (d < HAUT - .03) E.k *= 1.35; else E.leger = false; retiens(); }
  } };
})(window);
