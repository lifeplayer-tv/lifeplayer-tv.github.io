/* Life Player · écrans « Favoris » et « Recherche » (code commun).
   Onglets Chaînes / Films / Séries, liste virtuelle (chaînes) ou grille d'affiches (films, séries).
   Compatible télés Samsung 2018 (Chromium 56) : pas de ?. ni ?? ni spread ni async. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      col_fav_title: 'Favoris',
      col_search_title: 'Recherche',
      col_live: 'Chaînes',
      col_movies: 'Films',
      col_series: 'Séries',
      col_search_ph: 'Rechercher une chaîne, un film, une série…',
      col_clear: 'Vider',
      col_clear_q: 'Retirer les {n} favoris de « {kind} » ?',
      col_cleared: 'Favoris « {kind} » vidés',
      col_nothing_clear: 'Aucun favori à retirer ici.',
      col_count: '{n} favori(s)',
      col_fav_help: 'OK : ouvrir · Appui long : retirer des favoris',
      col_search_min: 'Tapez au moins 2 lettres',
      col_results: '{n} résultat(s)',
      col_capped: '(les {n} premiers)',
      col_search_help: 'OK : ouvrir · Appui long : ajouter / retirer des favoris',
      col_fav_empty: 'Aucun favori ici pour l\'instant',
      col_fav_empty_hint: 'Maintenez OK sur une chaîne, un film ou une série pour l\'ajouter à vos favoris.',
      col_no_result: 'Aucun résultat',
      col_no_result_hint: 'Essayez un autre mot, ou regardez dans les autres onglets.',
      col_type_hint: 'Choisissez le champ de recherche et appuyez sur OK pour ouvrir le clavier.',
      col_no_source: 'Aucune playlist n\'est configurée.'
    },
    en: {
      col_fav_title: 'Favorites',
      col_search_title: 'Search',
      col_live: 'Channels',
      col_movies: 'Movies',
      col_series: 'Series',
      col_search_ph: 'Search for a channel, a movie, a series…',
      col_clear: 'Clear',
      col_clear_q: 'Remove the {n} favorites from “{kind}”?',
      col_cleared: '“{kind}” favorites cleared',
      col_nothing_clear: 'No favorites to remove here.',
      col_count: '{n} favorite(s)',
      col_fav_help: 'OK: open · Long press: remove from favorites',
      col_search_min: 'Type at least 2 letters',
      col_results: '{n} result(s)',
      col_capped: '(first {n})',
      col_search_help: 'OK: open · Long press: add to / remove from favorites',
      col_fav_empty: 'No favorites here yet',
      col_fav_empty_hint: 'Hold OK on a channel, a movie or a series to add it to your favorites.',
      col_no_result: 'No results',
      col_no_result_hint: 'Try another word, or look in the other tabs.',
      col_type_hint: 'Go to the search field and press OK to open the keyboard.',
      col_no_source: 'No playlist is set up.'
    }
  });

  var KINDS = [
    { kind: 'live', icon: '📺', label: 'col_live' },
    { kind: 'movie', icon: '🎬', label: 'col_movies' },
    { kind: 'series', icon: '🎞', label: 'col_series' }
  ];
  var MAX = 500, MIN = 2;
  var CONTENT_H = 780;            // 1080 - 276 (haut) - 24 (bas)

  function kindLabel(kind) {
    for (var i = 0; i < KINDS.length; i++) if (KINDS[i].kind === kind) return T(KINDS[i].label);
    return kind;
  }

  function injectCss() {
    if (document.getElementById('css-collection')) return;
    var s = document.createElement('style');
    s.id = 'css-collection';
    s.textContent = [
      '.col-screen { position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: var(--bg); }',
      '.col-bar { position: absolute; left: 150px; right: 40px; top: 132px; height: 84px; display: flex; align-items: center; }',
      '.col-bar > * { margin-right: 20px; }',
      '.col-bar > *:last-child { margin-right: 0; }',
      '.col-bar .col-spacer { flex: 1; }',
      '.col-bar .col-input { width: 640px; flex: 0 0 640px; margin-left: 16px; }',
      '.col-help { position: absolute; left: 154px; right: 40px; top: 232px; font-size: 24px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.col-content { position: absolute; left: 150px; right: 40px; top: 276px; bottom: 24px; }',
      '.col-listwrap { position: absolute; left: 0; top: 0; right: 0; bottom: 0; padding: 10px; }',
      '.col-empty { position: absolute; left: 0; top: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 40px; }',
      '.col-empty-ic { font-size: 150px; line-height: 1; color: var(--accent); margin-bottom: 26px; }',
      '.col-empty-t { font-size: 36px; font-weight: 800; color: #fff; margin-bottom: 14px; }',
      '.col-empty-s { font-size: 26px; color: var(--muted); max-width: 1100px; line-height: 1.5; }'
    ].join('\n');
    document.head.appendChild(s);
  }

  /** Minuscules sans accents (é → e, œ → oe) pour une recherche tolérante. */
  function norm(s) {
    s = String(s || '').toLowerCase();
    try { s = s.normalize('NFD'); } catch (e) { /* très vieux moteur */ }
    return s.replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae');
  }

  // Noms normalisés et noms de catégories, calculés une fois par catalogue
  var cache = {};
  function prep(kind, data) {
    var c = cache[kind];
    if (!c || c.data !== data) {
      var cats = {};
      (data.categories || []).forEach(function (x) { cats[x.id] = x.name; });
      c = cache[kind] = { data: data, names: data.items.map(function (it) { return norm(it.name); }), cats: cats };
    }
    return c;
  }

  function loaded(kind) {
    var c = App.state.catalogs[kind];
    return c && c.data ? c.data : null;
  }

  function favKeyCount(kind) {
    var p = kind + ':', n = 0;
    App.state.favorites.forEach(function (k) { if (String(k).indexOf(p) === 0) n++; });
    return n;
  }

  /** Favoris présents dans le catalogue, dans l'ordre où ils ont été ajoutés. */
  function favItems(data) {
    var order = {};
    App.state.favorites.forEach(function (k, i) { order[k] = i; });
    var list = data.items.filter(function (it) { return order[App.favKey(it)] !== undefined; });
    list.sort(function (a, b) { return order[App.favKey(a)] - order[App.favKey(b)]; });
    return list;
  }

  function searchItems(kind, data, query) {
    var q = norm(query).trim(), out = [];
    if (q.length < MIN) return out;
    var names = prep(kind, data).names;
    for (var i = 0; i < names.length; i++) {
      if (names[i].indexOf(q) >= 0) {
        if (out.length >= MAX) { out.capped = true; break; }
        out.push(data.items[i]);
      }
    }
    return out;
  }

  function emptyState(text, hint) {
    return el('div.col-empty', null, [
      el('div.col-empty-ic', { text: '♡' }),
      el('div.col-empty-t', { text: text }),
      hint ? el('div.col-empty-s', { text: hint }) : null
    ]);
  }

  /* ------------------------------------------------------------------ Écran (favoris | recherche) */
  function make(mode) {
    var isFav = mode === 'favorites';
    var S = null;

    function connected() { return S && S.root && S.root.isConnected; }

    function queryOk() { return norm(S.query).trim().length >= MIN; }

    function results(kind, data) {
      if (!S.results[kind]) S.results[kind] = searchItems(kind, data, S.query);
      return S.results[kind];
    }

    function itemsFor(kind, data) { return isFav ? favItems(data) : results(kind, data); }

    function updateCounts() {
      KINDS.forEach(function (k) {
        var tab = S.tabs[k.kind], span = tab && tab.querySelector('.count');
        if (!span) return;
        var data = loaded(k.kind), txt;
        if (isFav) txt = String(data ? favItems(data).length : favKeyCount(k.kind));
        else if (!queryOk()) txt = '–';
        else if (data) { var r = results(k.kind, data); txt = r.capped ? MAX + '+' : String(r.length); }
        else txt = '…';
        span.textContent = txt;
      });
    }

    function updateHelp() {
      var data = loaded(S.kind), parts = [];
      if (isFav) {
        parts.push(T('col_count', { n: data ? S.items.length : favKeyCount(S.kind) }));
        parts.push(T('col_fav_help'));
      } else if (!queryOk()) {
        parts.push(T('col_search_min'));
      } else if (!data) {
        parts.push(T('loading'));
      } else {
        parts.push(T('col_results', { n: S.items.length }) + (S.items.capped ? ' ' + T('col_capped', { n: MAX }) : ''));
        parts.push(T('col_search_help'));
      }
      S.help.textContent = parts.join('  ·  ');
    }

    function onLong(item, i) {
      App.toggleFav(item);
      if (isFav) {
        var data = loaded(S.kind);
        S.items = data ? favItems(data) : [];
        if (S.kind === 'live') S.list.setItems(S.items, true);
        else { S.list.setItems(S.items); S.list.setIndex(Math.min(i, S.items.length - 1)); }
        if (!S.items.length && Nav.current === S.list) Nav.focus(S.tabs[S.kind]);
      } else {
        S.list.redraw();
      }
      updateCounts();
      updateHelp();
    }

    function emptyFn() {
      return isFav ? emptyState(T('col_fav_empty'), T('col_fav_empty_hint'))
        : emptyState(T('col_no_result'), T('col_no_result_hint'));
    }

    function renderContent() {
      var hadFocus = S.list && Nav.current === S.list;
      var tok = S.token = {};
      var content = S.content;
      content.innerHTML = '';
      S.list = null;
      S.items = [];

      if (!isFav && !queryOk()) {
        content.appendChild(emptyState(T('col_search_min'), T('col_type_hint')));
        updateHelp();
        if (hadFocus) Nav.focus(S.input);
        return;
      }

      var kind = S.kind, data = loaded(kind);
      if (!data) {
        updateHelp();
        if (!App.state.provider) { content.appendChild(UI.message(T('col_no_source'))); return; }
        content.appendChild(window.LPLoader(T('loading'), 'search'));
        if (hadFocus) Nav.focus(S.tabs[kind]);
        var p;
        try { p = App.catalog(kind); } catch (e) { p = Promise.reject(e); }
        p.then(function () {
          if (tok !== S.token || !connected()) return;
          updateCounts();
          renderContent();
        }, function (e) {
          if (tok !== S.token || !connected()) return;
          content.innerHTML = '';
          content.appendChild(UI.message(Net.friendly(e), 'danger'));
          updateHelp();
        });
        return;
      }

      var items = S.items = itemsFor(kind, data);
      var idx = S.restoreIndex || 0;
      S.restoreIndex = 0;
      if (kind === 'live') {
        var cats = prep(kind, data).cats;
        var wrap = el('div.panel.col-listwrap');
        content.appendChild(wrap);
        S.list = new UI.VList({
          height: CONTENT_H - 20, rowH: 88, items: items, index: idx,
          render: function (it, i, st) { return UI.channelRow(it, i, st, { fav: App.isFav(it), sub: cats[it.cat] || '' }); },
          onSelect: function (it, i) { App.go('playback', { list: S.items, index: i, live: true }); },
          onLong: onLong,
          empty: emptyFn
        });
        wrap.appendChild(S.list.el);
      } else {
        S.list = new UI.VGrid({
          width: 1840, height: CONTENT_H, cols: 7, cellW: 262, cellH: 456, items: items,
          render: function (it, i, st) { return UI.poster(it, st, App.isFav(it)); },
          onSelect: function (it) { App.go('sheet', { item: it }); },
          onLong: onLong,
          empty: emptyFn
        });
        content.appendChild(S.list.el);
        if (idx) S.list.setIndex(idx);
      }
      updateHelp();
      if (hadFocus) Nav.focus(items.length ? S.list : S.tabs[kind]);
    }

    function selectKind(kind) {
      if (kind === S.kind) {
        if (S.list && S.items.length) Nav.focus(S.list);   // OK sur l'onglet déjà choisi : aller au contenu
        return;
      }
      S.kind = kind;
      KINDS.forEach(function (k) { S.tabs[k.kind].classList.toggle('selected', k.kind === kind); });
      S.restoreIndex = 0;
      renderContent();
    }

    function setQuery(q) {
      if (q === S.query) return;
      S.query = q;
      S.results = {};
      updateCounts();
      renderContent();
    }

    function askClear() {
      var kind = S.kind, n = favKeyCount(kind);
      if (!n) { UI.toast(T('col_nothing_clear'), 2500); return; }
      var label = kindLabel(kind);
      UI.confirm(T('col_clear_q', { n: n, kind: label }), T('col_clear'), function () {
        var p = kind + ':', fav = App.state.favorites;
        for (var i = fav.length - 1; i >= 0; i--) if (String(fav[i]).indexOf(p) === 0) fav.splice(i, 1);
        App.saveFavorites();
        UI.toast(T('col_cleared', { kind: label }), 2500);
        if (!connected()) return;
        updateCounts();
        renderContent();
      });
    }

    return {
      render: function (params, entry) {
        injectCss();
        var r = (entry && entry.restore) || {};
        S = { kind: r.kind || params.kind || 'live', query: r.query || '', restoreIndex: r.index || 0, focusList: !!r.focusList,
          results: {}, items: [], list: null, tabs: {}, timer: null, token: null, input: null };
        if (!(S.kind === 'live' || S.kind === 'movie' || S.kind === 'series')) S.kind = 'live';

        var root = S.root = el('div.col-screen');
        root.appendChild(UI.header(T(isFav ? 'col_fav_title' : 'col_search_title')));
        root.appendChild(window.LPRail(isFav ? 'favorites' : 'search'));
        root.classList.add('lp-dark');

        var bar = el('div.col-bar');
        KINDS.forEach(function (k) {
          var t = UI.tab(k.icon, T(k.label), '…', k.kind === S.kind, function () { selectKind(k.kind); });
          S.tabs[k.kind] = t;
          bar.appendChild(t);
        });

        if (isFav) {
          bar.appendChild(el('div.col-spacer'));
          bar.appendChild(UI.button(T('col_clear'), '🗑', { onSelect: askClear }));
        } else {
          var input = S.input = el('input.field.focusable.col-input', { type: 'text', placeholder: T('col_search_ph'), autocomplete: 'off', spellcheck: 'false' });
          input.value = S.query;
          input.addEventListener('select', function () { input.focus(); });   // ouvre le clavier de la télé
          input.addEventListener('input', function () {
            clearTimeout(S.timer);
            S.timer = setTimeout(function () { if (connected()) setQuery(input.value); }, 300);
          });
          input.addEventListener('blur', function () {                         // « Terminé » : appliquer tout de suite
            clearTimeout(S.timer);
            if (connected()) setQuery(input.value);
          });
          bar.appendChild(input);
        }
        root.appendChild(bar);

        S.help = el('div.col-help');
        root.appendChild(S.help);
        S.content = el('div.col-content');
        root.appendChild(S.content);

        updateCounts();
        renderContent();
        return root;
      },

      firstFocus: function () {
        if (S.focusList && S.list && S.items.length) return S.list;
        return isFav ? S.tabs[S.kind] : S.input;
      },

      saveState: function () {
        return { kind: S.kind, query: S.query, index: S.list ? S.list.index : 0, focusList: !!S.list && Nav.current === S.list };
      },

      leave: function () {
        if (!S) return;
        clearTimeout(S.timer);
        S.token = null;
        if (S.input && document.activeElement === S.input) {
          S.root = null;                // évite que le « blur » relance une recherche
          S.input.blur();
        }
      }
    };
  }

  App.register('favorites', make('favorites'));
  App.register('search', make('search'));
})();
