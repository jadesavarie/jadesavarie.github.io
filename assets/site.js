// Menu mobile
(function () {
  var burger = document.getElementById('burger');
  var menu = document.getElementById('menu');
  if (!burger || !menu) return;
  var voile = document.createElement('div');
  voile.className = 'voile';
  document.body.appendChild(voile);

  function basculer(ouvrir) {
    menu.classList.toggle('ouvert', ouvrir);
    voile.classList.toggle('ouvert', ouvrir);
    burger.setAttribute('aria-expanded', ouvrir ? 'true' : 'false');
    burger.setAttribute('aria-label', ouvrir ? 'Fermer le menu' : 'Ouvrir le menu');
  }
  burger.addEventListener('click', function () { basculer(!menu.classList.contains('ouvert')); });
  voile.addEventListener('click', function () { basculer(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') basculer(false); });
})();

// Ajustement des textes : la police de remplacement n'a pas exactement la même
// largeur que celle de Canva. Chaque bloc connaît la largeur de sa plus longue
// ligne d'origine (data-lw, en % du canevas) ; on corrige légèrement
// l'espacement des lettres pour retrouver cette largeur.
(function () {
  var range = document.createRange();

  function largeurLignes(bloc) {
    // largeur de la plus longue ligne réellement affichée
    var rects = [], walker = document.createTreeWalker(bloc, NodeFilter.SHOW_TEXT), n;
    while ((n = walker.nextNode())) {
      range.selectNodeContents(n);
      var rs = range.getClientRects();
      for (var i = 0; i < rs.length; i++) if (rs[i].width > 0) rects.push(rs[i]);
    }
    var lignes = {};
    rects.forEach(function (r) {
      var k = Math.round(r.top);
      var l = lignes[k] || (lignes[k] = { min: Infinity, max: -Infinity });
      l.min = Math.min(l.min, r.left); l.max = Math.max(l.max, r.right);
    });
    var best = 0, chars = 0;
    Object.keys(lignes).forEach(function (k) { best = Math.max(best, lignes[k].max - lignes[k].min); });
    return best;
  }

  function nbCaracteresLigneMax(bloc) {
    var lignes = bloc.innerText.split('\n');
    return lignes.reduce(function (m, l) { return Math.max(m, l.trim().length); }, 1);
  }

  function ajuster() {
    var blocs = document.querySelectorAll('.t [data-lw]');
    for (var i = 0; i < blocs.length; i++) {
      var b = blocs[i];
      if (!b.offsetParent) continue;            // mise en page masquée
      var cv = b.closest('.cv');
      if (b.dataset.lsBase === undefined) b.dataset.lsBase = b.style.letterSpacing || '0px';
      b.style.letterSpacing = b.dataset.lsBase;
      var cible = parseFloat(b.dataset.lw) / 100 * cv.clientWidth;
      var actuelle = largeurLignes(b);
      if (!cible || !actuelle) continue;
      var ecart = cible - actuelle;
      if (Math.abs(ecart) / cible < 0.01) continue;
      var fs = parseFloat(getComputedStyle(b).fontSize) || 16;
      var em = ecart / nbCaracteresLigneMax(b) / fs;
      em = Math.max(-0.08, Math.min(0.08, em));
      b.style.letterSpacing = 'calc(' + b.dataset.lsBase + ' + ' + em.toFixed(4) + 'em)';
    }
  }

  var mq = window.matchMedia('(max-width: 1149px)');
  function lancer() { ajuster(); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(lancer); else window.addEventListener('load', lancer);
  if (mq.addEventListener) mq.addEventListener('change', lancer); else mq.addListener(lancer);
})();

// Animations au défilement
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('anim');

  var obs = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('vu'); obs.unobserve(e.target); }
    });
  }, { threshold: 0.05 });

  document.querySelectorAll('.cv').forEach(function (cv) {
    var els = Array.prototype.slice.call(cv.children).filter(function (e) { return e.classList.contains('e'); });
    // ordre de lecture : de haut en bas, puis de gauche à droite
    els.sort(function (a, b) {
      var ta = parseFloat(a.style.top), tb = parseFloat(b.style.top);
      return Math.abs(ta - tb) > 1.5 ? ta - tb : parseFloat(a.style.left) - parseFloat(b.style.left);
    });
    var rang = 0;
    els.forEach(function (e) {
      if (e.classList.contains('bleed')) { e.classList.add('rv-fond'); obs.observe(e); return; }
      var h = parseFloat(e.style.height), w = parseFloat(e.style.width);
      if (h < 0.4 && w > 3) e.classList.add('ligne');
      e.classList.add('rv');
      e.style.setProperty('--d', Math.min(rang * 0.07, 0.5).toFixed(2) + 's');
      rang++;
      obs.observe(e);
    });
  });
})();
