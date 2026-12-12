/* Life Player · composants d'interface réutilisables */
var UI = (function () {
  'use strict';
  var el = U.el;

  /** En-tête : logo, nom, rubrique, expiration et heure */
  function header(section, right) {
    var clock = el('div.clock', { text: U.hhmm(Date.now()) });
    // Comme Android : « Playlist <nom>   Accès <état> » à droite de l'en-tête
    if (right === undefined) {
      try {
        var pl = (typeof Api !== 'undefined' && App.state.source) ? Api.label(App.state.source) : '';
        var acc = (typeof Panel !== 'undefined' && Panel.label) ? Panel.label() : '';
        right = el('div.hinfo', null, [
          pl ? el('span.k', { text: T('ho_bar_playlist') }) : null, pl ? el('span.v', { text: pl }) : null,
          acc ? el('span.k', { text: T('ho_bar_access') }) : null, acc ? el('span.a', { text: acc }) : null
        ]);
      } catch (e) { right = null; }
    }
    var h = el('div.header', null, [
      el('img.mark', { src: 'img/logo_mark.png', alt: '' }),
      el('img.word', { src: 'img/logo_word.png', alt: 'Life Player' }),
      section ? el('div.section', { text: section }) : null,
      el('div.spacer'),
      right || null,
      clock
    ]);
    h._timer = setInterval(function () { if (!clock.isConnected) clearInterval(h._timer); else clock.textContent = U.hhmm(Date.now()); }, 20000);
    return h;
  }

  function button(text, icon, opts) {
    opts = opts || {};
    var b = el('div.btn.focusable' + (opts.primary ? '.primary' : '') + (icon === '▶' ? '.ic-play' : ''), null, [icon ? el('span.ic', { text: icon }) : null, el('span.t', { text: text })]);
    if (opts.onSelect) b.addEventListener('select', opts.onSelect);
    if (opts.id) b.id = opts.id;
    return b;
  }

  function tab(icon, label, count, selected, onSelect) {
    var t = el('div.tab.focusable' + (selected ? '.selected' : ''), null, [
      icon ? el('span', { text: icon }) : null, el('span', { text: label }),
      count !== null && count !== undefined ? el('span.count', { text: String(count) }) : null
    ]);
    t.addEventListener('select', onSelect);
    return t;
  }

  function message(text, cls) { return el('div.message' + (cls ? '.' + cls : ''), { text: text }); }
  function chip(text, hl) { return el('span.chip' + (hl ? '.hl' : ''), { text: text }); }

  var toastTimer = null;
  function toast(text, ms) {
    var t = U.$('#toast');
    t.textContent = text; t.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.style.display = 'none'; }, ms || 3500);
  }

  /* ------------------------------------------------------------------ Liste virtuelle
     Affiche seulement les lignes visibles : fluide même avec des milliers de chaînes. */
  function VList(o) {
    var self = this;
    var root = el('div.vlist', { style: { position: 'relative', overflow: 'hidden', height: o.height + 'px' } });
    var items = o.items || [], index = Math.max(0, Math.min(o.index || 0, items.length - 1)), top = 0, focused = false;
    var rowH = o.rowH || 88;
    this.el = root;
    this.selectedId = o.selectedId;

    function draw() {
      var h = o.height;
      var y = index * rowH;
      if (y < top) top = y;
      if (y + rowH > top + h) top = y + rowH - h;
      top = Math.max(0, Math.min(top, Math.max(0, items.length * rowH - h)));
      root.innerHTML = '';
      var first = Math.floor(top / rowH), last = Math.min(items.length - 1, Math.ceil((top + h) / rowH));
      for (var i = first; i <= last; i++) {
        var row = o.render(items[i], i, { focused: focused && i === index, selected: self.selectedId !== undefined && o.idOf && o.idOf(items[i]) === self.selectedId });
        row.style.position = 'absolute'; row.style.left = '0'; row.style.right = '0';
        row.style.top = (i * rowH - top) + 'px'; row.style.height = (rowH - 6) + 'px';
        root.appendChild(row);
      }
      if (!items.length && o.empty) root.appendChild(o.empty());
    }

    this.setItems = function (list, keepIndex) {
      items = list || [];
      if (!keepIndex) { index = 0; top = 0; }
      index = Math.max(0, Math.min(index, items.length - 1));
      draw();
    };
    this.setIndex = function (i) { index = Math.max(0, Math.min(i, items.length - 1)); draw(); };
    this.item = function () { return items[index]; };
    this.redraw = draw;
    Object.defineProperty(this, 'index', { get: function () { return index; } });
    Object.defineProperty(this, 'items', { get: function () { return items; } });

    this.rect = function () {
      var r = root.getBoundingClientRect();
      var y = r.top + index * rowH - top;
      return { left: r.left, right: r.right, top: y, bottom: y + rowH, width: r.width, height: rowH };
    };
    // Hauteur visible de toute la liste : sert à ◀ / ▶ depuis une colonne voisine (sinon une icône de la barre latérale à la même hauteur l'emportait)
    this.area = function () { return root.getBoundingClientRect(); };
    this.focus = function () { focused = true; draw(); if (o.onFocus && items[index]) o.onFocus(items[index], index); };
    this.blur = function () { focused = false; draw(); };
    this.key = function (k) {
      if (!items.length) return false;
      var page = Math.max(1, Math.floor(o.height / rowH) - 1);
      var old = index;
      if (k === 'down') { if (index >= items.length - 1) return false; index++; }
      else if (k === 'up') { if (index <= 0) return false; index--; }
      else if (k === 'pagedown') index = Math.min(items.length - 1, index + page);
      else if (k === 'pageup') index = Math.max(0, index - page);
      else if (k === 'enter') { if (o.onSelect) o.onSelect(items[index], index); return true; }
      else if (k === 'long') { if (o.onLong) o.onLong(items[index], index); return true; }
      else return false;
      if (old !== index) { draw(); if (o.onFocus) o.onFocus(items[index], index); }
      return true;
    };
    draw();
    Nav.register(this);
  }

  /* ------------------------------------------------------------------ Grille virtuelle (affiches) */
  function VGrid(o) {
    var self = this;
    var root = el('div.vgrid', { style: { position: 'relative', overflow: 'hidden', height: o.height + 'px', width: o.width + 'px' } });
    var items = o.items || [], index = 0, top = 0, focused = false;
    var cols = o.cols, cw = o.cellW, ch = o.cellH;
    var cells = {};   // affiches affichées, par position
    this.el = root;

    function scrollTop() {
      var row = Math.floor(index / cols), y = row * ch, t = top;
      if (y < t) t = y;
      if (y + ch > t + o.height) t = y + ch - o.height;
      return Math.max(0, t);
    }
    function draw() {
      top = scrollTop();
      root.innerHTML = '';
      cells = {};
      var firstRow = Math.floor(top / ch), lastRow = Math.ceil((top + o.height) / ch);
      for (var r = firstRow; r <= lastRow; r++) {
        for (var c = 0; c < cols; c++) {
          var i = r * cols + c;
          if (i >= items.length) break;
          var cell = o.render(items[i], i, { focused: focused && i === index });
          cell.style.position = 'absolute';
          cell.style.left = (c * cw + 10) + 'px';
          cell.style.top = (r * ch - top + 12) + 'px';
          cells[i] = cell;
          root.appendChild(cell);
        }
      }
      if (!items.length && o.empty) root.appendChild(o.empty());
    }
    this.setItems = function (list) { items = list || []; index = 0; top = 0; draw(); };
    this.item = function () { return items[index]; };
    this.redraw = draw;
    Object.defineProperty(this, 'index', { get: function () { return index; } });
    this.setIndex = function (i) { index = Math.max(0, Math.min(i, items.length - 1)); draw(); };
    this.rect = function () {
      var r = root.getBoundingClientRect();
      var x = r.left + (index % cols) * cw, y = r.top + Math.floor(index / cols) * ch - top;
      return { left: x, right: x + cw, top: y, bottom: y + ch, width: cw, height: ch };
    };
    this.focus = function () { focused = true; draw(); if (o.onFocus && items[index]) o.onFocus(items[index], index); };
    this.blur = function () { focused = false; draw(); };
    this.key = function (k) {
      if (!items.length) return false;
      var old = index;
      if (k === 'right') { if (index % cols === cols - 1 || index >= items.length - 1) return false; index++; }
      else if (k === 'left') { if (index % cols === 0) return false; index--; }
      else if (k === 'down') { if (index + cols >= items.length) { if (Math.floor(index / cols) === Math.floor((items.length - 1) / cols)) return false; index = items.length - 1; } else index += cols; }
      else if (k === 'up') { if (index < cols) return false; index -= cols; }
      else if (k === 'pagedown') index = Math.min(items.length - 1, index + cols * 2);
      else if (k === 'pageup') index = Math.max(0, index - cols * 2);
      else if (k === 'enter') { if (o.onSelect) o.onSelect(items[index], index); return true; }
      else if (k === 'long') { if (o.onLong) o.onLong(items[index], index); return true; }
      else return false;
      if (old !== index) {
        // Sans défilement : on déplace seulement le cadre doré au lieu de redessiner toutes les affiches
        if (focused && scrollTop() === top && cells[old] && cells[index]) {
          cells[old].classList.remove('focused'); cells[index].classList.add('focused');
        } else draw();
        if (o.onFocus) o.onFocus(items[index], index);
      }
      return true;
    };
    draw();
    Nav.register(this);
  }

  /** Affiche de film / série */
  function poster(item, st, fav) {
    var t = U.splitTitle(item.name);
    var img = el('div.img', item.logo ? { style: { backgroundImage: 'url("' + item.logo.replace(/"/g, '%22') + '")' } } : { text: (t.title || '?').slice(0, 2).toUpperCase() });
    // Comme Android : note « ★ 8 » en haut à gauche, cœur dans un carré en haut à droite, langue en bas à gauche
    if (item.rating && Number(item.rating) > 0) img.appendChild(el('span.rating', { text: '★ ' + Math.round(Number(item.rating)) }));
    img.appendChild(el('span.fav' + (fav ? '.on' : ''), { text: fav ? '♥' : '♡' }));
    // Langue / pays du fournisseur (« NL| … ») : petite étiquette sur l'affiche, titre propre dessous
    if (t.tag) img.appendChild(el('span.lang', { text: t.tag }));
    return el('div.poster' + (st.focused ? '.focused' : ''), null, [img, el('div.title', { text: t.title })]);
  }

  /** Ligne de chaîne : logo, nom, numéro */
  function channelRow(item, i, st, opts) {
    opts = opts || {};
    var logo = el('div.logo', null, [item.logo ? el('img', { src: item.logo, onerror: function () { this.remove(); } }) : (U.splitTitle(item.name).title || '?').slice(0, 2).toUpperCase()]);
    return el('div.row-item' + (st.focused ? '.focused' : '') + (st.selected ? '.selected' : ''), null, [
      logo,
      el('div', { style: { flex: '1', minWidth: '0' } }, [
        el('div.ellipsis', null, [U.splitTitle(item.name).tag ? el('span.ctag', { text: U.splitTitle(item.name).tag }) : null, el('span', { text: U.splitTitle(item.name).title })]),
        opts.sub ? el('div.ellipsis.muted', { text: opts.sub, style: { fontSize: '20px' } }) : null
      ]),
      opts.fav ? el('span', { text: '★', style: { color: st.focused ? 'var(--on-accent)' : 'var(--accent)', fontSize: '28px' } }) : null,
      el('span.num', { text: String(i + 1) })
    ]);
  }

  /** Ligne de catégorie */
  /** Ligne de catégorie. warn (facultatif) : courte alerte affichée en rouge à la place du total. */
  function categoryRow(label, count, st, warn) {
    // Comme Android : nom sur une ligne, nombre à droite (doré quand le groupe est ouvert)
    var sub = warn ? el('div.ellipsis', { text: '⚠ ' + warn, style: { fontSize: '20px', marginTop: '4px', fontWeight: '700', color: st.focused ? '#a3001b' : 'var(--danger)' } }) : null;
    var hasCount = count !== null && count !== undefined;
    return el('div.row-item.cat-row' + (st.focused ? '.focused' : '') + (st.selected ? '.selected' : ''), { style: { opacity: warn && !st.focused ? '.75' : '1' } }, [
      el('div', { style: { flex: '1', minWidth: '0' } }, [el('div.ellipsis.cat-name', { text: label }), sub]),
      hasCount ? el('span.cat-count', { text: String(count) }) : null
    ]);
  }

  /** Fenêtre de confirmation premium. opts (facultatif) : { sub: texte secondaire, logo: true pour le logo Life Player } */
  function confirm(text, yesLabel, onYes, opts) {
    opts = opts || {};
    var ov = U.$('#overlay');
    var prevScope = Nav.scope, prevFocus = Nav.current;
    var bg = el('div.dialog-bg.lux-bg');
    function close() { bg.remove(); App.popKeys(); Nav.setScope(prevScope, prevFocus); }
    var yes = button(yesLabel, null, { primary: true, onSelect: function () { close(); onYes(); } });
    var no = button(T('cancel'), null, { onSelect: close });
    var badge = opts.logo
      ? el('div.lux-badge', null, [el('img', { src: 'img/logo_mark.png', alt: '' })])
      : el('div.lux-badge.lux-q', { text: '?' });
    bg.appendChild(el('div.dialog.lux', null, [
      el('div.lux-line'),
      badge,
      el('div.lux-title', { text: text }),
      opts.sub ? el('div.lux-sub', { text: opts.sub }) : null,
      el('div.lux-actions', null, [yes, no])
    ]));
    ov.appendChild(bg);
    App.pushKeys(function (k) { if (k === 'back') { close(); return true; } return false; });
    Nav.setScope(bg, yes);
  }

  /** Image QR code (bibliothèque qrcode-generator, si présente) */
  function qr(text, size) {
    var box = el('div', { style: { width: size + 'px', height: size + 'px', background: '#fff', borderRadius: '12px', padding: '10px' } });
    try {
      if (typeof qrcode !== 'undefined') {
        var q = qrcode(0, 'M'); q.addData(text); q.make();
        box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
        var svg = box.querySelector('svg'); if (svg) { svg.style.width = '100%'; svg.style.height = '100%'; }
      }
    } catch (e) {}
    return box;
  }

  I18N.add({ fr: { ui_total: 'Total : {n}' }, en: { ui_total: 'Total: {n}' } });

  /**
   * Fenêtre vidéo : sur la télé, la vidéo est dessinée SOUS la page. Tout fond opaque au-dessus la cache
   * (on n'entend que le son). Le fond de l'écran est donc mis dans un calque à part, percé à l'endroit
   * de la vidéo (rect {x,y,w,h} en pixels 1920×1080 ; null = refermer).
   */
  function videoHole(layer, r) {
    var v = 'none';
    if (r) {
      var X = r.x + 'px', Y = r.y + 'px', X2 = (r.x + r.w) + 'px', Y2 = (r.y + r.h) + 'px';
      v = 'polygon(0 0, 1920px 0, 1920px 1080px, 0 1080px, 0 ' + Y + ', ' + X + ' ' + Y + ', ' + X + ' ' + Y2 + ', ' +
        X2 + ' ' + Y2 + ', ' + X2 + ' ' + Y + ', ' + X + ' ' + Y + ', 0 ' + Y + ')';
    }
    layer.style.webkitClipPath = v;
    layer.style.clipPath = v;
  }

  return { header: header, button: button, tab: tab, message: message, chip: chip, toast: toast,
    VList: VList, VGrid: VGrid, poster: poster, channelRow: channelRow, categoryRow: categoryRow, confirm: confirm, qr: qr,
    videoHole: videoHole };
})();
