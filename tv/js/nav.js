/* Life Player · navigation à la télécommande.
   Une « zone » = un élément simple (classe .focusable) ou un composant (liste, grille) qui gère ses propres flèches.
   Les flèches passent d'une zone à la plus proche dans la direction demandée. */
var Nav = (function () {
  'use strict';
  var scope = null;        // conteneur actif (écran ou fenêtre)
  var zones = [];          // zones complexes enregistrées
  var current = null;      // zone ou élément ayant le focus
  var memory = {};         // dernier focus par écran

  /** Zone simple autour d'un élément .focusable */
  function simple(el) {
    return {
      el: el, simple: true,
      rect: function () { return el.getBoundingClientRect(); },
      focus: function () { el.classList.add('focused'); scrollIntoView(el); },
      blur: function () { el.classList.remove('focused'); },
      key: function (k) {
        if (k === 'enter') { el.dispatchEvent(new CustomEvent('select')); return true; }
        if (k === 'long') { el.dispatchEvent(new CustomEvent('longselect')); return true; }
        return false;
      }
    };
  }

  /** Fait défiler un conteneur .vscroll pour garder l'élément visible */
  function scrollIntoView(el) {
    var p = el.parentElement;
    while (p && p !== scope && !p.classList.contains('vscroll')) p = p.parentElement;
    if (!p || p === scope) return;
    var er = el.getBoundingClientRect(), pr = p.getBoundingClientRect();
    if (er.bottom > pr.bottom - 10) p.scrollTop += er.bottom - pr.bottom + 30;
    else if (er.top < pr.top + 10) p.scrollTop -= pr.top - er.top + 30;
  }

  function visible(el) {
    if (!el.isConnected) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function candidates() {
    var list = [];
    if (!scope) return list;
    zones.forEach(function (z) { if (scope.contains(z.el) && visible(z.el) && !z.disabled) list.push(z); });
    U.$all('.focusable', scope).forEach(function (el) {
      if (!visible(el) || el.classList.contains('disabled')) return;
      // éléments à l'intérieur d'une zone complexe : gérés par la zone
      for (var i = 0; i < zones.length; i++) if (zones[i].el.contains(el)) return;
      list.push(el._zone || (el._zone = simple(el)));
    });
    return list;
  }

  function set(z) {
    if (current === z) return;
    if (current) current.blur();
    current = z;
    if (z) { z.focus(); if (z.onFocus) z.onFocus(); }
  }

  /** Zone la plus proche dans la direction donnée */
  function move(dir) {
    if (!current) { var c0 = candidates(); if (c0.length) set(c0[0]); return; }
    var from = current.rect();
    var fx = (from.left + from.right) / 2, fy = (from.top + from.bottom) / 2;
    var best = null, bestScore = Infinity;
    candidates().forEach(function (z) {
      if (z === current) return;
      // ◀ / ▶ vers une liste : on vise la colonne entière, pas seulement sa ligne choisie
      var r = (dir === 'left' || dir === 'right') && z.area ? z.area() : z.rect();
      var x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
      var dx = x - fx, dy = y - fy, main, cross, overlap;
      if (dir === 'left') { if (r.right > from.left + 4) return; main = from.left - r.right; cross = Math.abs(dy); overlap = r.bottom > from.top && r.top < from.bottom; }
      if (dir === 'right') { if (r.left < from.right - 4) return; main = r.left - from.right; cross = Math.abs(dy); overlap = r.bottom > from.top && r.top < from.bottom; }
      if (dir === 'up') { if (r.bottom > from.top + 4) return; main = from.top - r.bottom; cross = Math.abs(dx); overlap = r.right > from.left && r.left < from.right; }
      if (dir === 'down') { if (r.top < from.bottom - 4) return; main = r.top - from.bottom; cross = Math.abs(dx); overlap = r.right > from.left && r.left < from.right; }
      var score = main + cross * (overlap ? 0.3 : 2.5);
      if (score < bestScore) { bestScore = score; best = z; }
    });
    if (best) set(best);
  }

  /** Touche reçue de l'appli : renvoie true si traitée */
  function handle(k) {
    if (current && !scope.contains(current.el)) current = null;
    if (current && current.key && current.key(k)) return true;
    if (k === 'left' || k === 'right' || k === 'up' || k === 'down') { move(k); return true; }
    return false;
  }

  /** Change de conteneur actif. focusEl : élément ou zone à sélectionner d'abord. */
  function setScope(el, focusEl) {
    if (current) current.blur();
    current = null;
    scope = el;
    zones = zones.filter(function (z) { return z.el.isConnected; });
    if (focusEl) focus(focusEl);
    else { var c = candidates(); if (c.length) set(c[0]); }
  }

  function focus(target) {
    if (!target) return;
    if (target.key && target.el) { set(target); return; }
    for (var i = 0; i < zones.length; i++) if (zones[i].el === target || zones[i].el.contains(target)) { set(zones[i]); return; }
    set(target._zone || (target._zone = simple(target)));
  }

  function register(zone) { zones.push(zone); return zone; }
  /** Oublie une zone remplacée sans changer d'écran (sinon elle reste en mémoire jusqu'au prochain écran). */
  function unregister(zone) { var i = zones.indexOf(zone); if (i >= 0) zones.splice(i, 1); if (current === zone) current = null; }

  return {
    register: register, unregister: unregister, setScope: setScope, focus: focus, handle: handle, move: move,
    get current() { return current; }, get scope() { return scope; }, memory: memory
  };
})();
