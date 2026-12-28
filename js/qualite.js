/* Finesse des images 3D : au départ celle de l'écran (2 au plus), puis on descend tout seul si le téléphone peine.
   Si descendre ne change rien, c'est l'appareil qui plafonne (mode économie d'énergie) : on remonte et on n'y touche plus. */
(function (root) {
'use strict';
const HAUT = Math.min(2, root.devicePixelRatio || 1), BAS = Math.min(1, HAUT), CLE = 'bonbon-finesse'; let d = HAUT, n = 0, lent = 0, somme = 0, avant = 0, fige = false, saute = 25;
try { const v = JSON.parse(localStorage.getItem(CLE) || 'null'); if (v && Date.now() - v.t < 6048e5) { d = Math.max(BAS, Math.min(HAUT, v.d)); fige = !!v.f; } } catch (e) {}
const retiens = () => { try { localStorage.setItem(CLE, JSON.stringify({ d, f: fige, t: Date.now() })); } catch (e) {} };
root.QUAL = { get d() { return d; }, debut() { n = lent = somme = 0; saute = 25; },
  /* une image vient d'être dessinée, ms après la précédente */
  note(ms) {
    if (fige || HAUT <= 1 || ms > 250) return; if (saute > 0) { saute--; return; } n++; somme += ms; if (ms > 21) lent++; if (n < 50) return; const m = somme / n, peine = lent > n * .5; n = lent = somme = 0;
    if (avant && m > avant.m * .90 && peine) { d = avant.d; fige = true; avant = 0; retiens(); return; } avant = 0;
    if (peine && d > 1.05) { avant = { m, d }; d = Math.max(1, Math.round(d * 80) / 100); saute = 12; retiens(); }
  } };
})(window);
