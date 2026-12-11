/* Life Player · écran « Guide TV », identique à Android : même habillage que le Direct (barre d'icônes,
   groupes, chaînes), barre de filtres en haut, émission en cours sous chaque chaîne et grille complète
   de la chaîne survolée à droite. OK : regarder en plein écran.
   Le guide (EPG) n'est demandé que pour les chaînes visibles à l'écran (jamais pour tout le catalogue).
   Compatible télés Samsung 2018+ (Chromium 56) : pas de ?. ni ??, pas d'async/await, pas de ...objet. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      gd_section: 'Guide TV',
      gd_help: 'OK : regarder · Appui long : favori',
      gd_my_favorites: 'Mes favoris',
      gd_all: 'Toutes les chaînes',
      gd_favorites: 'Favoris',
      gd_recent: 'Récemment regardés',
      gd_watch_live: 'Voir en direct',
      gd_loading_channels: 'Chargement des chaînes…',
      gd_loading_program: 'Chargement du programme…',
      gd_retry: 'Réessayer',
      gd_no_channels: 'Aucune chaîne',
      gd_no_fav: 'Aucune chaîne en favori',
      gd_no_fav_help: 'Faites un appui long sur OK sur une chaîne pour l\'ajouter.',
      gd_no_recent: 'Aucune chaîne regardée pour l\'instant',
      gd_program_unavailable: 'Programme non disponible',
      gd_program_unavailable_channel: 'Programme non disponible pour cette chaîne.',
      gd_on_now: 'EN COURS',
      gd_choose_channel_program: 'Survolez une chaîne pour voir son programme',
      gd_schedule_help: 'OK : regarder en plein écran · Appui long : favori',
      gd_channel_number: 'N° {n}'
    },
    en: {
      gd_section: 'TV Guide',
      gd_help: 'OK: watch · Long press: favorite',
      gd_my_favorites: 'My favorites',
      gd_all: 'All channels',
      gd_favorites: 'Favorites',
      gd_recent: 'Recently watched',
      gd_watch_live: 'Watch live',
      gd_loading_channels: 'Loading channels…',
      gd_loading_program: 'Loading program…',
      gd_retry: 'Retry',
      gd_no_channels: 'No channels',
      gd_no_fav: 'No favorite channels',
      gd_no_fav_help: 'Long press OK on a channel to add it.',
      gd_no_recent: 'No channel watched yet',
      gd_program_unavailable: 'No program info',
      gd_program_unavailable_channel: 'No program info for this channel.',
      gd_on_now: 'ON NOW',
      gd_choose_channel_program: 'Hover a channel to see its program',
      gd_schedule_help: 'OK: watch full screen · Long press: favorite',
      gd_channel_number: 'No. {n}'
    }
  });

  /* ------------------------------------------------------------------ Mise en page (1920 × 1080) */
  // Mêmes proportions qu'Android : barre d'icônes, barre de filtres, groupes 250 dp, chaînes 380 dp, grille
  var RAIL = 120, LINE = 2, HEAD = 112, BAR_H = 130;
  var TOP = HEAD + BAR_H + LINE;                     // 244
  var COLH = 1080 - TOP;                             // 836
  var CAT = { x: RAIL + LINE, w: 500 };
  var CHN = { x: CAT.x + CAT.w + LINE, w: 760 };
  var RIGHT = { x: CHN.x + CHN.w + LINE + 8 };
  RIGHT.w = 1920 - RIGHT.x;
  var ROWH = 136, CATH = 100;
  var FAV_ID = '__fav', ALL_ID = '__all', RECENT_ID = '__recent';

  /* ------------------------------------------------------------------ Chargement du guide (partagé entre les visites) */
  var EPG_TTL = 30 * 60000;        // même durée que le cache d'App.epg
  var RETRY_MS = 5 * 60000;        // délai avant de redemander un guide en échec
  var MAX_PARALLEL = 4;            // requêtes simultanées au maximum
  var inflight = {};               // id chaîne → true pendant la requête
  var failedAt = {};               // id chaîne → date du dernier échec

  function injectCss() {
    if (window.LPLive) LPLive.css();         // habillage sombre du Direct (fond, lignes, focus doré)
    if (document.getElementById('css-guide')) return;
    var css = [
      '.gd-bar { position:absolute; left:' + (RAIL + LINE) + 'px; right:0; top:' + HEAD + 'px; height:' + BAR_H + 'px; display:flex; align-items:center; padding:0 28px; border-bottom:' + LINE + 'px solid #24143a; }',
      '.gd-bar .tab { margin-right:24px; padding:14px 26px; border-radius:18px; font-size:30px; }',
      '.gd-bar .tab .count { font-size:28px; padding:2px 14px; }',
      '.gd-bar .gd-tv { display:inline-block; width:34px; height:26px; border:4px solid currentColor; border-radius:7px; position:relative; vertical-align:-2px; }',
      '.gd-bar .gd-tv:after { content:""; position:absolute; left:8px; top:3px; border-left:11px solid currentColor; border-top:7px solid transparent; border-bottom:7px solid transparent; }',
      '.gd-bar .gd-help { flex:1; min-width:0; text-align:right; padding-right:26px; color:var(--muted); font-size:26px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.gd-bar .btn { font-size:30px; padding:16px 30px; }',
      '.gd-cats .row-item { height:' + CATH + 'px; }',
      '.gd-chans .row-item { height:' + ROWH + 'px; }',
      '.gd-chans .row-item .gd-nm { font-size:28px; }',
      '.gd-chans .row-item.focused .gd-nm, .gd-chans .row-item.selected .gd-nm { font-weight:800; }',
      '.gd-chans .row-item .ctag { font-size:18px; padding:4px 8px; border-radius:6px; vertical-align:4px; margin-right:14px; }',
      '.gd-screen .gd-chans .row-item .gd-sub { font-size:24px; color:var(--muted); margin-top:8px; }',
      '.gd-screen .gd-chans .row-item .gd-pbar { height:6px; margin-top:10px; background:#4a1f73; border-radius:3px; overflow:hidden; }',
      '.gd-screen .gd-chans .row-item .gd-pbar > div { height:100%; background:var(--accent); }',
      /* thème Noir & Or : ligne dorée au focus → texte et barre sombres (le thème Diamant garde le texte clair) */
      'body:not(.lp-diamond) .gd-screen .gd-chans .row-item.focused .gd-sub { color:rgba(26,11,46,.75); }',
      'body:not(.lp-diamond) .gd-screen .gd-chans .row-item.focused .gd-pbar { background:rgba(26,11,46,.2); }',
      'body:not(.lp-diamond) .gd-screen .gd-chans .row-item.focused .gd-pbar > div { background:#1a0b2e; }',
      '.gd-chans .row-item .num { font-size:26px; }',
      '.gd-empty { position:absolute; left:0; right:0; top:0; padding:80px 40px; text-align:center; color:var(--muted); font-size:26px; line-height:1.5; }',
      '.gd-empty b { display:block; color:#fff; font-size:32px; margin-bottom:12px; }',
      /* grille de la chaîne survolée (panneau à droite, en-tête violet) */
      '.gd-sched { position:absolute; left:' + RIGHT.x + 'px; top:' + TOP + 'px; width:' + RIGHT.w + 'px; height:' + COLH + 'px; background:#150d20; border-radius:24px 0 0 0; overflow:hidden; display:flex; flex-direction:column; }',
      'body.lp-diamond .gd-sched { background:#1b1521; }',
      '.gd-sched .gd-ch { display:flex; align-items:center; gap:24px; padding:20px 28px; background:#4a1f73; flex:none; }',
      '.gd-sched .gd-ch .logo { width:128px; height:80px; border-radius:12px; background:#07040b; flex:0 0 128px; display:flex; align-items:center; justify-content:center; overflow:hidden; color:var(--muted); font-weight:800; }',
      '.gd-sched .gd-ch .logo img { max-width:112px; max-height:68px; }',
      '.gd-sched .gd-chname { flex:1; min-width:0; font-size:32px; font-weight:800; }',
      '.gd-sched .gd-chnum { color:var(--accent); font-size:26px; font-weight:800; white-space:nowrap; }',
      '.gd-sched .gd-list { flex:1; min-height:0; overflow:hidden; padding:20px 24px; }',
      '.gd-sched .gd-prog { padding:20px; border-radius:16px; margin-bottom:12px; }',
      '.gd-sched .gd-prog.cur { background:#261838; }',
      'body.lp-diamond .gd-sched .gd-prog.cur { background:#2b2232; }',
      '.gd-sched .gd-ptop { display:flex; align-items:center; }',
      '.gd-sched .gd-ph { color:var(--accent); font-size:26px; font-weight:700; white-space:nowrap; }',
      '.gd-sched .gd-badge { margin-left:20px; background:var(--accent); color:var(--on-accent); border-radius:8px; font-size:20px; font-weight:800; padding:4px 12px; letter-spacing:.5px; }',
      '.gd-sched .gd-pt { font-size:30px; margin-top:8px; }',
      '.gd-sched .gd-prog.cur .gd-pt { font-weight:800; }',
      '.gd-sched .gd-pd { color:var(--muted); font-size:24px; line-height:1.55; margin-top:8px; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }',
      '.gd-sched .gd-prog.cur .gd-pd { -webkit-line-clamp:3; }',
      '.gd-sched .gd-pbar { height:8px; margin-top:18px; background:#4a1f73; border-radius:4px; overflow:hidden; }',
      '.gd-sched .gd-pbar > div { height:100%; background:var(--accent); }',
      '.gd-sched .gd-info { flex:1; display:flex; align-items:center; justify-content:center; text-align:center; padding:40px; color:var(--muted); font-size:28px; line-height:1.5; }',
      '.gd-sched .gd-foot { flex:none; padding:16px 28px 22px; color:var(--accent); font-size:24px; line-height:1.5; }'
    ].join('\n');
    document.head.appendChild(el('style#css-guide', { text: css }));
  }

  /* ------------------------------------------------------------------ Programmes */
  function currentIdx(list, now) {
    if (!list) return -1;
    for (var i = 0; i < list.length; i++) if (list[i].start <= now && now < list[i].end) return i;
    return -1;
  }
  function pctOf(p, now) {
    var d = Math.max(1, p.end - p.start);
    return Math.max(0, Math.min(100, (now - p.start) * 100 / d));
  }

  /** Guide connu pour la chaîne : liste (éventuellement vide) ou null s'il n'est pas encore chargé */
  function epgOf(ch) {
    var e = App.state.epg[ch.id];
    if (e) return e.list || [];
    if (failedAt[ch.id]) return [];
    return null;
  }
  function needsEpg(ch) {
    if (!ch || inflight[ch.id]) return false;
    var now = Date.now();
    var e = App.state.epg[ch.id];
    if (e && now - e.at < EPG_TTL) return false;
    if (!e && failedAt[ch.id] && now - failedAt[ch.id] < RETRY_MS) return false;
    return true;
  }

  var S = null;   // instance de l'écran affiché

  function render(params, entry) {
    injectCss();
    if (S) cleanup(S);
    var s = S = {
      data: null, byCat: {}, cats: [], catId: null, channels: [],
      queue: [], active: 0, flushTimer: null, clockTimer: null, redrawPending: false, schedCh: null, fsIdx: undefined, alive: true
    };
    var restore = (entry && entry.restore) || null;
    var sel = restore || App.state.guideSel || null;

    var root = el('div.lv-screen.gd-screen', { style: { position: 'absolute', left: '0', top: '0', right: '0', bottom: '0' } });
    root.appendChild(el('div.lv-bg'));
    var hdr = UI.header(T('gd_section'));
    // Comme Android : nom du groupe affiché à côté de « Guide TV »
    s.hdrCat = el('div.hcat.ellipsis');
    var sec = hdr.querySelector('.section');
    if (sec && sec.nextSibling) hdr.insertBefore(s.hdrCat, sec.nextSibling); else hdr.appendChild(s.hdrCat);
    root.appendChild(hdr);
    root.appendChild(window.LPRail('guide'));

    /* --- barre du haut : filtres rapides + passage au Direct */
    s.bar = el('div.gd-bar');

    /* --- colonne 1 : groupes */
    s.catList = new UI.VList({
      height: COLH, rowH: CATH, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) { return UI.categoryRow(c.name, c.count, st); },
      onFocus: function (c) { selectCategory(c.id, false); },
      onSelect: function (c) { selectCategory(c.id, false); if (s.channels.length) Nav.focus(s.chanList); }
    });
    var catCol = el('div.panel.lv-col.gd-cats', { style: { left: CAT.x + 'px', width: CAT.w + 'px', top: TOP + 'px', height: COLH + 'px' } }, [s.catList.el]);

    /* --- colonne 2 : chaînes avec l'émission en cours */
    s.chanList = new UI.VList({
      height: COLH, rowH: ROWH, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) { return guideRow(c, i, st); },
      empty: function () {
        if (s.catId === FAV_ID) return el('div.gd-empty', null, [el('b', { text: T('gd_no_fav') }), T('gd_no_fav_help')]);
        if (s.catId === RECENT_ID) return el('div.gd-empty', { text: T('gd_no_recent') });
        return el('div.gd-empty', { text: T('gd_no_channels') });
      },
      onFocus: function (c) { channelFocused(c); },
      onSelect: function (c, i) { play(i); },
      onLong: function (c) { toggleFav(c); }
    });
    var chanCol = el('div.panel.lv-col.lv-chans.gd-chans', { style: { left: CHN.x + 'px', width: CHN.w + 'px', top: TOP + 'px', height: COLH + 'px' } }, [s.chanList.el]);

    /* --- colonne 3 : grille de la chaîne survolée */
    s.sched = el('div.gd-sched');

    s.body = el('div', { style: { display: 'none' } }, [s.bar, catCol, chanCol, s.sched]);
    root.appendChild(s.body);
    s.msg = el('div', { style: { position: 'absolute', left: '0', right: '0', top: '110px', bottom: '0' } });
    root.appendChild(s.msg);
    s.root = root;
    renderSchedule(null);
    load(sel, restore);
    return root;
  }

  /* ------------------------------------------------------------------ Barre du haut */
  function renderBar() {
    var s = S;
    var focusedIdx = -1;
    var kids = s.bar.children;
    for (var i = 0; i < kids.length; i++) if (kids[i].classList.contains('focused')) focusedIdx = i;
    s.bar.innerHTML = '';
    var all = (s.data && s.data.items) ? s.data.items.length : 0;
    var favTab = UI.tab('★', T('gd_my_favorites'), favItems().length, s.catId === FAV_ID, function () { pickCategory(FAV_ID); });
    var allTab = UI.tab(null, T('gd_all'), all, s.catId === ALL_ID, function () { pickCategory(ALL_ID); });
    allTab.insertBefore(el('span.gd-tv'), allTab.firstChild);
    s.bar.appendChild(favTab);
    s.bar.appendChild(allTab);
    s.bar.appendChild(el('div.gd-help', { text: T('gd_help') }));
    s.bar.appendChild(UI.button(T('gd_watch_live'), '▶', { primary: true, onSelect: function () { App.go('live', {}, true); } }));
    if (focusedIdx >= 0 && s.bar.children[focusedIdx]) Nav.focus(s.bar.children[focusedIdx]);
  }

  /** Filtre choisi dans la barre du haut : on ouvre le groupe et on place la liste dessus */
  function pickCategory(id) {
    var s = S;
    for (var i = 0; i < s.cats.length; i++) if (s.cats[i].id === id) { s.catList.setIndex(i); break; }
    selectCategory(id, false);
  }

  /* ------------------------------------------------------------------ Données */
  function load(sel, restore) {
    var s = S;
    s.msg.innerHTML = '';
    s.msg.style.display = 'block';
    s.msg.appendChild(window.LPLoader(T('gd_loading_channels'), 'guide'));
    App.catalog('live').then(function (data) {
      if (!s.alive) return;
      loaded(data, sel, restore);
    }, function (e) {
      if (!s.alive) return;
      s.msg.innerHTML = '';
      var retry = UI.button(T('gd_retry'), '⟳', { primary: true, onSelect: function () { load(sel, restore); } });
      s.msg.appendChild(el('div', { style: { position: 'absolute', left: '0', right: '0', top: '0', bottom: '0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '34px' } }, [
        el('div.danger', { text: Net.friendly(e), style: { fontSize: '30px', textAlign: 'center', padding: '0 80px' } }),
        retry
      ]));
      Nav.focus(retry);
    });
  }

  function loaded(data, sel, restore) {
    var s = S;
    s.data = data;
    var items = (data && data.items) || [];
    if (!items.length) {
      s.msg.innerHTML = '';
      s.msg.appendChild(UI.message(T('gd_no_channels')));
      return;
    }
    var byCat = {};
    items.forEach(function (it) { (byCat[it.cat] || (byCat[it.cat] = [])).push(it); });
    s.byCat = byCat;
    // Comme Android : Favoris, Récemment regardés, Toutes les chaînes, puis les groupes
    var cats = [
      { id: FAV_ID, name: '★  ' + T('gd_favorites'), count: 0 },
      { id: RECENT_ID, name: '↺  ' + T('gd_recent'), count: recentItems(items).length },
      { id: ALL_ID, name: T('gd_all'), count: items.length }
    ];
    ((data && data.categories) || []).forEach(function (c) {
      var n = byCat[c.id] ? byCat[c.id].length : 0;
      if (n > 0) cats.push({ id: c.id, name: c.name, count: n });
    });
    s.cats = cats;
    updateFavCount();

    s.msg.style.display = 'none';
    s.body.style.display = 'block';

    var catIdx = 2;
    if (sel && sel.cat) for (var i = 0; i < cats.length; i++) if (cats[i].id === sel.cat) { catIdx = i; break; }
    s.catList.setItems(cats);
    s.catList.setIndex(catIdx);
    selectCategory(cats[catIdx].id, true);

    var chIdx = -1;
    if (sel && sel.id !== null && sel.id !== undefined) chIdx = indexOfId(s.channels, sel.id);
    if (chIdx >= 0) s.chanList.setIndex(chIdx);

    var focusCats = !s.channels.length || chIdx < 0 || !!(restore && restore.focus === 'cats');
    Nav.focus(focusCats ? s.catList : s.chanList);
    s.catList.redraw(); s.chanList.redraw();
    if (s.channels.length && chIdx >= 0) renderSchedule(s.chanList.item());

    // Les barres de progression avancent chaque minute (comme rememberNow() sur Android)
    s.clockTimer = setInterval(function () {
      if (!s.alive || !s.root.isConnected) return;
      s.chanList.redraw();          // redessine les lignes visibles → redemande les guides périmés
      if (s.schedCh) renderSchedule(s.schedCh);
    }, 60000);
  }

  function favItems() {
    var items = (S.data && S.data.items) || [];
    return items.filter(function (it) { return App.isFav(it); });
  }
  /** Chaînes récemment regardées (plein écran), la plus récente d'abord. */
  function recentItems(items) {
    var byId = {};
    items.forEach(function (it) { byId[it.id] = it; });
    var ids = (App.history && App.history.recentLive) ? App.history.recentLive() : [];
    return ids.map(function (id) { return byId[id]; }).filter(function (x) { return !!x; });
  }
  function updateFavCount() {
    for (var i = 0; i < S.cats.length; i++) if (S.cats[i].id === FAV_ID) { S.cats[i].count = favItems().length; return; }
  }
  function listFor(catId) {
    if (catId === FAV_ID) return favItems();
    if (catId === RECENT_ID) return recentItems(S.data.items);
    if (catId === ALL_ID) return S.data.items;
    return S.byCat[catId] || [];
  }

  function selectCategory(catId, force) {
    var s = S;
    if (!s.data || (!force && s.catId === catId)) return;
    s.catId = catId;
    s.catList.selectedId = catId;
    s.catList.redraw();
    s.channels = listFor(catId);
    s.queue = [];                    // les chaînes de l'ancienne catégorie ne sont plus visibles
    s.chanList.setItems(s.channels);
    var c = null;
    for (var i = 0; i < s.cats.length; i++) if (s.cats[i].id === catId) { c = s.cats[i]; break; }
    s.hdrCat.textContent = c ? String(c.name).replace(/^[★▶✦↺⟲]\s*/, '') : '';
    renderBar();
    renderSchedule(null);
    remember();
  }

  function indexOfId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
    return -1;
  }

  function remember() {
    var s = S;
    var ch = s.chanList.item();
    App.state.guideSel = { cat: s.catId, id: ch ? ch.id : null };
  }

  /* ------------------------------------------------------------------ Guide des chaînes visibles
     La liste virtuelle ne dessine que les lignes à l'écran : chaque dessin programme une passe
     (après 250 ms sans défilement) qui ne demande le guide que des lignes réellement affichées. */
  function scheduleFlush() {
    var s = S;
    if (!s || !s.alive) return;
    clearTimeout(s.flushTimer);
    s.flushTimer = setTimeout(function () { flush(s); }, 250);
  }

  function flush(s) {
    if (!s.alive) return;
    var rows = s.chanList.el.children, want = [];
    for (var r = 0; r < rows.length; r++) {
      var i = parseInt(rows[r].getAttribute('data-i'), 10);
      if (isNaN(i)) continue;
      var ch = s.channels[i];
      if (ch && needsEpg(ch)) want.push(ch);
    }
    // la chaîne sélectionnée passe en premier
    var cur = s.chanList.item();
    want.sort(function (a, b) { return (cur && b.id === cur.id ? 1 : 0) - (cur && a.id === cur.id ? 1 : 0); });
    s.queue = want;                  // remplace la file : les lignes qui ont défilé hors écran sont oubliées
    pump(s);
  }

  function pump(s) {
    while (s.alive && s.active < MAX_PARALLEL && s.queue.length) {
      var ch = s.queue.shift();
      if (needsEpg(ch)) fetchEpg(s, ch);
    }
  }

  function fetchEpg(s, ch) {
    s.active++;
    inflight[ch.id] = true;
    App.epg(ch).then(function () { done(); }, function () { done(); });
    function done() {
      delete inflight[ch.id];
      if (App.state.epg[ch.id]) delete failedAt[ch.id]; else failedAt[ch.id] = Date.now();
      s.active--;
      if (!s.alive) return;
      if (s.schedCh && s.schedCh.id === ch.id) renderSchedule(ch);
      redrawSoon(s);
      pump(s);
    }
  }

  function redrawSoon(s) {
    if (s.redrawPending) return;
    s.redrawPending = true;
    setTimeout(function () {
      s.redrawPending = false;
      if (s.alive) s.chanList.redraw();
    }, 60);
  }

  /* ------------------------------------------------------------------ Lignes de chaîne */
  function logoBox(ch) {
    return el('div.logo', null, [ch.logo ? el('img', { src: ch.logo, onerror: function () { this.remove(); } }) : (U.splitTitle(ch.name).title || '?').slice(0, 2).toUpperCase()]);
  }

  /** Comme Android : logo, étiquette + nom, puis « 17:25  Titre » et la progression (ou « Programme non disponible ») */
  function guideRow(ch, i, st) {
    scheduleFlush();
    var now = Date.now();
    var list = epgOf(ch);
    var t = U.splitTitle(ch.name);
    var lines = [el('div.ellipsis', null, [t.tag ? el('span.ctag', { text: t.tag }) : null, el('span.gd-nm', { text: t.title })])];
    if (list === null) lines.push(el('div.gd-sub.ellipsis', { text: T('gd_loading_program') }));
    else {
      var ci = currentIdx(list, now);
      if (ci >= 0) {
        var cur = list[ci];
        lines.push(el('div.gd-sub.ellipsis', { text: U.hhmm(cur.start) + '   ' + (cur.title || '—') }));
        lines.push(el('div.gd-pbar', null, [el('div', { style: { width: pctOf(cur, now).toFixed(1) + '%' } })]));
      } else lines.push(el('div.gd-sub.ellipsis', { text: T('gd_program_unavailable') }));
    }
    var row = el('div.row-item' + (st.focused ? '.focused' : '') + (st.selected ? '.selected' : ''), null, [
      logoBox(ch),
      el('div', { style: { flex: '1', minWidth: '0' } }, lines),
      App.isFav(ch) ? el('span', { text: '★', style: { color: st.focused ? 'var(--on-accent)' : 'var(--accent)', fontSize: '28px' } }) : null,
      el('span.num', { text: String(i + 1) })
    ]);
    row.setAttribute('data-i', String(i));
    return row;
  }

  function channelFocused(ch) {
    if (!ch) return;
    remember();
    renderSchedule(ch);
  }

  function toggleFav(ch) {
    var s = S;
    if (!ch) return;
    App.toggleFav(ch);
    updateFavCount();
    s.catList.redraw();
    renderBar();
    if (s.catId === FAV_ID) {
      s.channels = favItems();
      s.chanList.setItems(s.channels, true);
      renderSchedule(s.chanList.item() || null);
    } else {
      s.chanList.redraw();
      if (s.schedCh && s.schedCh.id === ch.id) renderSchedule(ch);
    }
  }

  /** Regarder en plein écran, avec la liste du groupe pour zapper (comme l'écran Direct) */
  function play(i) {
    var s = S;
    if (!s.channels.length) return;
    i = Math.max(0, Math.min(i, s.channels.length - 1));
    var list = s.channels.map(function (c) { return { title: U.splitTitle(c.name).title, url: c.url, logo: c.logo, item: c }; });
    s.fsIdx = i;
    App.go('playback', { list: list, index: i, live: true });
  }

  /* ------------------------------------------------------------------ Grille de la chaîne survolée */
  function renderSchedule(ch) {
    var s = S;
    s.schedCh = ch;
    var box = s.sched;
    box.innerHTML = '';
    if (!ch) {
      box.appendChild(el('div.gd-info', null, [el('div', null, [
        el('div', { text: '▶', style: { fontSize: '64px', color: 'var(--accent)', marginBottom: '18px' } }),
        T('gd_choose_channel_program')
      ])]));
      return;
    }

    var idx = indexOfId(s.channels, ch.id);
    box.appendChild(el('div.gd-ch', null, [
      logoBox(ch),
      el('div.gd-chname.ellipsis', { text: U.splitTitle(ch.name).title }),
      idx >= 0 ? el('span.gd-chnum', { text: T('gd_channel_number', { n: idx + 1 }) }) : null
    ]));

    var list = epgOf(ch);
    if (list === null) {
      box.appendChild(el('div.gd-info', { text: T('gd_loading_program') }));
      scheduleFlush();               // chaîne choisie hors écran (ex. retour) : elle passe dans la prochaine passe
    } else {
      var now = Date.now();
      var upcoming = list.filter(function (p) { return p.end > now; });
      if (!upcoming.length) box.appendChild(el('div.gd-info', { text: T('gd_program_unavailable_channel') }));
      else {
        var wrap = el('div.gd-list');
        upcoming.slice(0, 8).forEach(function (p) {
          var isCur = p.start <= now && now < p.end;
          wrap.appendChild(el('div.gd-prog' + (isCur ? '.cur' : ''), null, [
            el('div.gd-ptop', null, [
              el('span.gd-ph', { text: U.hhmm(p.start) + ' – ' + U.hhmm(p.end) }),
              isCur ? el('span.gd-badge', { text: T('gd_on_now') }) : null
            ]),
            el('div.gd-pt.ellipsis', { text: p.title || '—' }),
            p.desc ? el('div.gd-pd', { text: p.desc }) : null,
            isCur ? el('div.gd-pbar', null, [el('div', { style: { width: pctOf(p, now).toFixed(1) + '%' } })]) : null
          ]));
        });
        box.appendChild(wrap);
      }
    }
    box.appendChild(el('div.gd-foot', { text: T('gd_schedule_help') }));
  }

  /* ------------------------------------------------------------------ Cycle de vie */
  function cleanup(s) {
    s.alive = false;
    s.queue = [];
    clearTimeout(s.flushTimer); clearInterval(s.clockTimer);
  }

  App.register('guide', {
    render: render,

    firstFocus: function () { return S && S.catList ? S.catList : null; },

    key: function (k) {
      var s = S;
      if (!s) return false;
      // Comme Android : depuis la liste des chaînes, Retour revient d'abord au groupe choisi
      if (k === 'back' && s.data && Nav.current === s.chanList) { Nav.focus(s.catList); return true; }
      if (!s.data || !s.channels) return false;
      if (k === 'chup' || k === 'chdown') {
        if (!s.channels.length) return true;
        if (Nav.current !== s.chanList) Nav.focus(s.chanList);
        s.chanList.key(k === 'chup' ? 'pageup' : 'pagedown');
        return true;
      }
      if (k === 'play' || k === 'playpause') {
        if (s.channels.length) play(s.chanList.index);
        return true;
      }
      return false;
    },

    saveState: function () {
      var s = S;
      if (!s) return null;
      var ch = s.chanList ? s.chanList.item() : null;
      var st = { cat: s.catId, id: ch ? ch.id : null, focus: Nav.current === s.catList ? 'cats' : 'channels' };
      // retour du plein écran : on retrouve la chaîne regardée
      if (s.fsIdx !== undefined && s.channels[s.fsIdx]) { st.id = s.channels[s.fsIdx].id; st.focus = 'channels'; }
      App.state.guideSel = { cat: st.cat, id: st.id };
      return st;
    },

    leave: function () {
      var s = S;
      if (!s) return;
      cleanup(s);
      S = null;
    }
  });
})();
