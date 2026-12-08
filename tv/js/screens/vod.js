/* Life Player · films et séries : catégories à gauche, grille d'affiches à droite.
   OK = fiche · OK long = favori. La position (catégorie + affiche) est gardée dans App.state.vodSel[kind]. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      vod_movies: 'Films', vod_loading_movies: 'Chargement des films…', vod_loading_series: 'Chargement des séries…',
      vod_series: 'Séries',
      vod_favorites: '★ Favoris',
      vod_all: 'Tout',
      vod_continue: '▶ Poursuivre la lecture', vod_hint_continue: 'OK : reprendre là où vous vous êtes arrêté',
      vod_recent: '✦ Récemment ajoutés',
      vod_continue_empty: 'Rien en cours. Les titres que vous commencez à regarder s\'afficheront ici, pour reprendre là où vous vous êtes arrêté.',
      vod_empty: 'Aucun titre dans cette catégorie.',
      vod_fav_empty: 'Aucun favori pour l\'instant. Appui long sur OK sur une affiche pour l\'ajouter.',
      vod_count: '{i} / {n}',
      vod_hint: 'OK : fiche · OK long : favori',
      vod_k_details: 'Fiche', vod_k_hold: 'OK maintenu', vod_k_fav: 'Favori', vod_k_resume: 'Reprendre',
      vod_no_source: 'Aucune playlist configurée.',
      vod_dead_short: 'Serveur hors service',
      vod_dead_bar: '⚠ Serveur du fournisseur hors service : lecture impossible'
    },
    en: {
      vod_movies: 'Movies', vod_loading_movies: 'Loading movies…', vod_loading_series: 'Loading series…',
      vod_series: 'Series',
      vod_favorites: '★ Favorites',
      vod_all: 'All',
      vod_continue: '▶ Continue watching', vod_hint_continue: 'OK: resume where you left off',
      vod_recent: '✦ Recently added',
      vod_continue_empty: 'Nothing in progress. Titles you start watching will show up here, to resume where you left off.',
      vod_empty: 'No title in this category.',
      vod_fav_empty: 'No favorites yet. Long-press OK on a poster to add one.',
      vod_count: '{i} / {n}',
      vod_hint: 'OK: details · Hold OK: favorite',
      vod_k_details: 'Details', vod_k_hold: 'Hold OK', vod_k_fav: 'Favorite', vod_k_resume: 'Resume',
      vod_no_source: 'No playlist configured.',
      vod_dead_short: 'Server down',
      vod_dead_bar: '⚠ Provider server down: cannot play'
    }
  });

  function injectCss() {
    if (document.getElementById('css-vod')) return;
    var s = document.createElement('style');
    s.id = 'css-vod';
    s.textContent = [
      '.vod { position:absolute; inset:0; background:var(--bg); }',
      '.vod-cats { position:absolute; left:150px; top:120px; height:960px !important; width:' + LIST_W + 'px; padding:10px 10px 10px 18px; }',
      '.vod-cats:after { content:\"\"; position:absolute; right:-24px; top:0; bottom:0; width:2px; background:#24143a; }',
      '.vod-main { position:absolute; left:' + GRID_LEFT + 'px; top:120px; width:' + GRID_W + 'px; height:950px; }',
      // Barre premium : trait doré, groupe en grand, compteur en pastille, aide sous forme de touches
      '.vod-bar { position:relative; height:56px; display:flex; align-items:center; padding:0 14px 0 30px; }',
      '.vod-bar:before { content:""; position:absolute; left:10px; top:10px; bottom:10px; width:6px; border-radius:3px; background:linear-gradient(180deg,#f8e7b0,#e2b85a 45%,#b07a22); box-shadow:0 0 14px rgba(226,184,90,.45); }',
      '.vod-bar:after { content:""; position:absolute; left:10px; right:14px; bottom:-6px; height:1px; background:linear-gradient(90deg, rgba(226,184,90,.55), rgba(139,92,199,.35) 40%, transparent); }',
      '.vod-bar .cat { font-size:34px; font-weight:800; letter-spacing:.3px; color:#fff; max-width:600px; text-shadow:0 2px 10px rgba(0,0,0,.5); }',
      '.vod-bar .cnt { margin-left:18px; padding:4px 16px; border-radius:20px; font-size:22px; color:var(--muted); background:rgba(74,31,115,.45); border:1px solid rgba(139,92,199,.55); white-space:nowrap; }',
      '.vod-bar .cnt b { color:var(--accent); font-weight:800; }',
      '.vod-bar .cat, .vod-bar .cnt { flex:0 0 auto; }',
      '.vod-bar .hint { margin-left:auto; display:flex; align-items:center; font-size:21px; color:var(--muted); white-space:nowrap; }',
      '.vod-bar .hint.dead { color:var(--danger); font-weight:700; }',
      '.vod-bar .hint .k { display:flex; align-items:center; margin-left:22px; }',
      '.vod-bar .hint .cap { margin-right:9px; padding:2px 10px; min-width:30px; text-align:center; border-radius:8px; font-size:17px; font-weight:800; color:#1a0b2e; background:linear-gradient(180deg,#f8e7b0,#e2b85a); box-shadow:inset 0 -2px 0 rgba(0,0,0,.25), 0 2px 6px rgba(0,0,0,.4); }',
      '.vod-msg { position:absolute; left:0; right:0; top:56px; bottom:0; }',
      '.vod-prog { position:absolute; left:0; right:0; bottom:0; height:7px; background:rgba(0,0,0,.7); }',
      '.vod-prog > div { height:100%; background:var(--accent); }'
    ].join('\n');
    document.head.appendChild(s);
  }

  var LIST_W = 460;
  // Mêmes proportions qu'Android : groupes à gauche, 4 affiches par ligne
  var GRID_LEFT = 651;
  var GRID_W = 1920 - GRID_LEFT - 30;
  var COLS = 4;
  var CELL_W = Math.floor(GRID_W / COLS);
  var CELL_H = 583;
  var POSTER_W = 293;

  var FAV = '__fav', ALL = '__all', CONT = '__continue', RECENT = '__recent';
  var S = null;   // état de l'écran affiché

  function selStore(kind) {
    var st = App.state;
    if (!st.vodSel) st.vodSel = {};
    if (!st.vodSel[kind]) st.vodSel[kind] = { cat: ALL, index: 0 };
    return st.vodSel[kind];
  }

  function save() {
    if (!S || !S.loaded) return;
    var sel = selStore(S.kind);
    sel.cat = S.catId;
    sel.index = S.grid.index;
  }

  /** « Poursuivre la lecture » : titres en cours, le plus récent d'abord. */
  function continueItems() {
    var m = App.history.all(), byKey = {};
    S.all.forEach(function (it) { byKey[App.favKey(it)] = it; });
    return Object.keys(m).filter(function (k) { return !!byKey[k]; })
      .sort(function (a, b) { return m[b].at - m[a].at; })
      .map(function (k) { return byKey[k]; });
  }

  /** « Récemment ajoutés » : 100 derniers titres selon la date donnée par le fournisseur. */
  function recentItems() {
    return S.all.filter(function (it) { return it.added > 0; })
      .sort(function (a, b) { return b.added - a.added; }).slice(0, 100);
  }

  /** Où on en est (0 → 1) d'un film / d'une série, pour la barre dorée de l'affiche. */
  function progressOf(item) {
    var p = App.history.get(App.favKey(item));
    return p && p.dur > 0 ? Math.min(1, p.pos / p.dur) : 0;
  }

  function itemsOf(id) {
    if (id === FAV) return S.all.filter(function (it) { return App.isFav(it); });
    if (id === CONT) return continueItems();
    if (id === RECENT) return S.recent;
    if (id === ALL) return S.all;
    return S.byCat[id] || [];
  }

  function catName(id) {
    for (var i = 0; i < S.cats.length; i++) if (S.cats[i].id === id) return S.cats[i].name;
    return '';
  }

  function updateBar() {
    // Groupe en doré (sans « ★ »/« ▶ » devant, déjà dans la liste), compteur en pastille, aide en touches
    S.catEl.textContent = String(catName(S.catId)).replace(/^[★▶✦]\s*/, '');
    S.cntEl.innerHTML = '';
    if (S.current.length) {
      S.cntEl.appendChild(el('b', { text: U.fmtInt(S.current.length) }));
    }
    S.cntEl.style.display = S.current.length ? '' : 'none';
    var dead = isDead(S.kind, S.catId);
    S.hintEl.innerHTML = '';
    S.hintEl.classList.toggle('dead', dead);
    if (dead) { S.hintEl.textContent = T('vod_dead_bar'); return; }
    function key(k, label) { return el('span.k', null, [el('span.cap', { text: k }), el('span', { text: label })]); }
    if (S.catId === CONT) S.hintEl.appendChild(key('OK', T('vod_k_resume')));
    else {
      S.hintEl.appendChild(key('OK', T('vod_k_details')));
      S.hintEl.appendChild(key(T('vod_k_hold'), T('vod_k_fav')));
    }
  }

  /* ---------------------------------------------------------------- État des catégories
     Certaines catégories du fournisseur renvoient vers un serveur qui n'existe plus.
     Aucun test en masse (le fournisseur bloque la connexion si on l'interroge trop vite) :
     une catégorie est signalée quand une de ses vidéos échoue pour de vrai alors que le compte répond,
     et le signalement disparaît dès qu'une vidéo de la catégorie se lit. Gardé 3 jours sur la télé. */
  var HEALTH_TTL = 3 * 24 * 3600000;
  function health() {
    if (!App.state.catHealth) App.state.catHealth = U.store.get('cat_health', {});
    return App.state.catHealth;
  }
  function healthKey(kind, id) { return kind + ':' + id; }
  function isDead(kind, id) {
    var h = health()[healthKey(kind, id)];
    return !!(h && h.s === 'dead' && Date.now() - h.at < HEALTH_TTL);
  }
  function markCat(kind, id, status) {
    if (!kind || !id) return;
    var h = health(), k = healthKey(kind, id);
    if (status === 'ok') { if (!h[k]) return; delete h[k]; }
    else h[k] = { s: 'dead', at: Date.now() };
    U.store.set('cat_health', h);
  }
  window.VodHealth = { mark: markCat, isDead: isDead };

  /** Affiche la catégorie id dans la grille, en se plaçant sur l'affiche index. */
  function applyCat(id, index) {
    clearTimeout(S.catTimer);
    S.catId = id;
    S.list.selectedId = id;
    S.list.redraw();
    S.current = itemsOf(id);
    S.grid.setItems(S.current);
    if (index) S.grid.setIndex(index);
    updateBar();
    save();
  }

  function resume(item) {
    if (item.kind === 'movie' && item.url) {
      if (window.LPLastVod) LPLastVod.save('movie', item.name, item.logo);
      App.go('playback', { list: [{ title: U.splitTitle(item.name).title, url: item.url, logo: item.logo, item: item }], index: 0, live: false });
    } else {
      App.go('sheet', { item: item, autoplay: true });
    }
  }

  function onLong(item, i) {
    var added = App.toggleFav(item);
    S.favCount += added ? 1 : -1;
    if (S.favCount < 0) S.favCount = 0;
    if (S.catId === FAV) {
      S.current = itemsOf(FAV);
      S.grid.setItems(S.current);
      if (S.current.length) S.grid.setIndex(Math.min(i, S.current.length - 1));
    } else {
      S.grid.redraw();
    }
    S.list.redraw();
    updateBar();
    save();
  }

  function buildData(data, kind) {
    var all = (data && data.items) || [];
    var byCat = {};
    var favCount = 0;
    for (var i = 0; i < all.length; i++) {
      var it = all[i];
      if (!it.kind) it.kind = kind;
      var c = it.cat;
      (byCat[c] || (byCat[c] = [])).push(it);
      if (App.isFav(it)) favCount++;
    }
    S.all = all;
    S.recent = recentItems();
    var cats = [{ id: FAV, name: T('vod_favorites') }, { id: CONT, name: T('vod_continue'), count: continueItems().length }];
    if (S.recent.length) cats.push({ id: RECENT, name: T('vod_recent'), count: S.recent.length });
    cats.push({ id: ALL, name: T('vod_all'), count: all.length });
    ((data && data.categories) || []).forEach(function (c) {
      var n = byCat[c.id] ? byCat[c.id].length : 0;
      if (n > 0) cats.push({ id: c.id, name: c.name, count: n });
    });
    S.byCat = byCat; S.cats = cats; S.favCount = favCount;
  }

  function render(params, entry) {
    injectCss();
    var kind = params.kind === 'series' ? 'series' : 'movie';
    var sel = selStore(kind);
    var restore = (entry && entry.restore) || { cat: sel.cat, index: sel.index };
    var s = S = { kind: kind, all: [], byCat: {}, cats: [], current: [], favCount: 0, catId: null, loaded: false, catTimer: null, left: false };

    var root = el('div.vod.lp-dark');
    root.appendChild(UI.header(T(kind === 'movie' ? 'vod_movies' : 'vod_series')));
    root.appendChild(window.LPRail(kind === 'movie' ? 'movie' : 'series'));

    // ---- Catégories
    s.list = new UI.VList({
      height: 940, rowH: 104, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) {
        return UI.categoryRow(c.name, c.id === FAV ? s.favCount : c.count, st, isDead(kind, c.id) ? T('vod_dead_short') : null);
      },
      onFocus: function (c) {
        if (!s.loaded || c.id === s.catId) return;
        clearTimeout(s.catTimer);
        s.catTimer = setTimeout(function () { if (S === s && !s.left) applyCat(c.id, 0); }, 350);
      },
      onSelect: function (c) {
        if (c.id !== s.catId) applyCat(c.id, 0);
        if (s.current.length) Nav.focus(s.grid);
      }
    });
    root.appendChild(el('div.vod-cats.panel', null, [s.list.el]));

    // ---- Grille d'affiches
    s.catEl = el('div.cat.ellipsis');
    s.cntEl = el('div.cnt');
    s.hintEl = el('div.hint', { text: T('vod_hint') });
    s.grid = new UI.VGrid({
      width: GRID_W, height: 870, cols: COLS, cellW: CELL_W, cellH: CELL_H, items: [],
      render: function (item, i, st) {
        var p = UI.poster(item, st, App.isFav(item));
        p.style.marginLeft = Math.max(0, Math.floor((CELL_W - POSTER_W) / 2)) + 'px';
        // Barre dorée sous l'affiche : où on en est
        var f = progressOf(item), img = p.querySelector('.img');
        if (f > 0 && img) img.appendChild(el('div.vod-prog', null, [el('div', { style: { width: Math.round(f * 100) + '%' } })]));
        return p;
      },
      empty: function () {
        return s.loaded ? UI.message(T(s.catId === FAV ? 'vod_fav_empty' : s.catId === CONT ? 'vod_continue_empty' : 'vod_empty')) : el('div');
      },
      onFocus: function () { updateBar(); save(); },
      onSelect: function (item) {
        save();
        // « Poursuivre la lecture » : reprise directe là où on s'était arrêté
        if (s.catId === CONT) resume(item);
        else App.go('sheet', { item: item });
      },
      onLong: onLong
    });
    s.msg = el('div.vod-msg', null, [window.LPLoader(T(kind === 'movie' ? 'vod_loading_movies' : 'vod_loading_series'), kind === 'movie' ? 'movie' : 'series')]);
    root.appendChild(el('div.vod-main', null, [
      el('div.vod-bar', null, [s.catEl, s.cntEl, s.hintEl]),
      s.grid.el,
      s.msg
    ]));

    // ---- Données
    if (!App.state.provider) {
      s.msg.innerHTML = '';
      s.msg.appendChild(UI.message(T('vod_no_source')));
      return root;
    }
    App.catalog(kind).then(function (data) {
      if (S !== s || s.left) return;
      buildData(data, kind);
      s.loaded = true;
      s.msg.classList.add('hidden');
      var catId = restore.cat;
      var ci = -1;
      for (var i = 0; i < s.cats.length; i++) if (s.cats[i].id === catId) { ci = i; break; }
      if (ci < 0) { catId = ALL; for (var k = 0; k < s.cats.length; k++) if (s.cats[k].id === ALL) ci = k; }
      s.list.setItems(s.cats);
      s.list.setIndex(ci);
      applyCat(catId, restore.index || 0);
      Nav.focus(s.current.length ? s.grid : s.list);
    }, function (e) {
      if (S !== s || s.left) return;
      s.msg.innerHTML = '';
      var m = UI.message(Net.friendly(e));
      m.style.color = 'var(--danger)';
      s.msg.appendChild(m);
    });

    return root;
  }

  App.register('vod', {
    render: render,
    firstFocus: function () { return S ? S.list : null; },
    saveState: function () {
      if (!S || !S.loaded) return null;
      save();
      return { cat: S.catId, index: S.grid.index };
    },
    // Retour depuis les affiches : on revient d'abord au groupe choisi (sans remonter la grille)
    key: function (k) {
      if (k === 'back' && S && S.loaded && Nav.current === S.grid) { Nav.focus(S.list); return true; }
      return false;
    },
    leave: function () {
      if (!S) return;
      save();
      clearTimeout(S.catTimer);
      S.left = true;
    }
  });
})();
