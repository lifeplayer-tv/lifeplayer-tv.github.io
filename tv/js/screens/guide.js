/* Life Player · écran « Guide TV » : catégories, chaînes avec l'émission en cours (barre de progression)
   et la suivante, grille des programmes de la chaîne sélectionnée. OK : regarder en plein écran.
   Le guide (EPG) n'est demandé que pour les chaînes visibles à l'écran (jamais pour tout le catalogue).
   Compatible télés Samsung 2018+ (Chromium 56) : pas de ?. ni ??, pas d'async/await, pas de ...objet. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      gd_section: 'Guide TV',
      gd_title: 'Guide TV · {time}',
      gd_help: 'OK : regarder   ·   Appui long : favori',
      gd_categories: 'Catégories',
      gd_all_count: 'Tout ({n})',
      gd_favorites: '★  Favoris',
      gd_loading: 'Chargement…',
      gd_loading_channels: 'Chargement des chaînes…',
      gd_loading_program: 'Chargement du programme…',
      gd_retry: 'Réessayer',
      gd_no_channels: 'Aucune chaîne',
      gd_no_fav: 'Aucune chaîne en favori',
      gd_no_fav_help: 'Faites un appui long sur OK sur une chaîne pour l\'ajouter.',
      gd_program_unavailable: 'Programme non disponible',
      gd_program_unavailable_channel: 'Programme non disponible pour cette chaîne.',
      gd_next: 'Ensuite  {time}   {title}',
      gd_on_now: 'EN COURS',
      gd_choose_channel_program: 'Choisissez une chaîne pour voir son programme.',
      gd_schedule_help: 'OK : regarder en plein écran   ·   Appui long : favori',
      gd_channel_number: 'N° {n}',
      gd_replay: 'Replay'
    },
    en: {
      gd_section: 'TV Guide',
      gd_title: 'TV Guide · {time}',
      gd_help: 'OK: watch   ·   Long press: favorite',
      gd_categories: 'Categories',
      gd_all_count: 'All ({n})',
      gd_favorites: '★  Favorites',
      gd_loading: 'Loading…',
      gd_loading_channels: 'Loading channels…',
      gd_loading_program: 'Loading program…',
      gd_retry: 'Retry',
      gd_no_channels: 'No channels',
      gd_no_fav: 'No favorite channels',
      gd_no_fav_help: 'Long press OK on a channel to add it.',
      gd_program_unavailable: 'No program info',
      gd_program_unavailable_channel: 'No program info for this channel.',
      gd_next: 'Next  {time}   {title}',
      gd_on_now: 'ON NOW',
      gd_choose_channel_program: 'Select a channel to see its program.',
      gd_schedule_help: 'OK: watch full screen   ·   Long press: favorite',
      gd_channel_number: 'No. {n}',
      gd_replay: 'Catch-up'
    }
  });

  /* ------------------------------------------------------------------ Mise en page (1920 × 1080) */
  var M = 24, TOP = 176, BOTTOM = 1080 - M;
  var COLH = BOTTOM - TOP;                          // 880
  var CAT = { x: M, w: 380 };
  var CHN = { x: CAT.x + CAT.w + M, w: 900 };       // 428 → 1328
  var RIGHT = { x: CHN.x + CHN.w + M };             // 1352
  RIGHT.w = 1920 - M - RIGHT.x;                     // 544
  var LIST_PAD = 12, LIST_TITLE = 46;
  var LISTH = COLH - LIST_PAD * 2 - LIST_TITLE;     // 810
  var ROWH = 135;                                   // 6 lignes visibles
  var FAV_ID = '__fav', ALL_ID = '__all';

  /* ------------------------------------------------------------------ Chargement du guide (partagé entre les visites) */
  var EPG_TTL = 30 * 60000;        // même durée que le cache d'App.epg
  var RETRY_MS = 5 * 60000;        // délai avant de redemander un guide en échec
  var MAX_PARALLEL = 4;            // requêtes simultanées au maximum
  var inflight = {};               // id chaîne → true pendant la requête
  var failedAt = {};               // id chaîne → date du dernier échec

  function injectCss() {
    if (document.getElementById('css-guide')) return;
    var css = [
      '.gd-help { position:absolute; left:' + M + 'px; right:' + M + 'px; top:122px; height:40px; display:flex; align-items:center; color:var(--muted); font-size:22px; }',
      '.gd-col { position:absolute; top:' + TOP + 'px; height:' + COLH + 'px; padding:' + LIST_PAD + 'px; }',
      '.gd-coltitle { height:' + LIST_TITLE + 'px; display:flex; align-items:center; gap:12px; padding:0 8px; font-size:22px; font-weight:700; color:var(--muted); text-transform:uppercase; letter-spacing:1px; white-space:nowrap; }',
      '.gd-coltitle .gd-time { color:#fff; text-transform:none; letter-spacing:0; }',
      '.gd-coltitle .gd-catname { color:var(--accent); text-transform:none; letter-spacing:0; overflow:hidden; text-overflow:ellipsis; min-width:0; }',
      '.gd-empty { position:absolute; left:0; right:0; top:0; padding:60px 34px; text-align:center; color:var(--muted); font-size:26px; line-height:1.5; }',
      '.gd-empty b { display:block; color:#fff; font-size:30px; margin-bottom:12px; }',
      /* ligne de chaîne (comme sur Android : fond panneau, bordure jaune au focus) */
      '.gd-row { display:flex; align-items:center; gap:18px; padding:12px 16px; border-radius:14px; background:var(--panel-2); border:3px solid transparent; }',
      '.gd-row.focused { background:var(--focus-bg); border-color:var(--accent); }',
      '.gd-row .logo { width:112px; height:64px; border-radius:8px; background:#0b0e14; flex:0 0 112px; display:flex; align-items:center; justify-content:center; overflow:hidden; color:var(--muted); font-weight:800; }',
      '.gd-row .logo img { max-width:102px; max-height:56px; }',
      '.gd-row .gd-name { width:230px; flex:0 0 230px; }',
      '.gd-row .gd-cname { font-size:24px; font-weight:600; line-height:1.25; max-height:60px; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; word-break:break-word; }',
      '.gd-row.focused .gd-cname { font-weight:800; }',
      '.gd-row .gd-meta { display:flex; align-items:center; gap:10px; margin-top:6px; }',
      '.gd-row .gd-num { background:var(--violet); color:#fff; border-radius:8px; font-size:18px; font-weight:800; padding:2px 10px; }',
      '.gd-row.focused .gd-num { background:var(--accent); color:var(--on-accent); }',
      '.gd-row .gd-star { color:var(--accent); font-size:24px; }',
      '.gd-row .gd-info { flex:1; min-width:0; }',
      '.gd-row .gd-now { font-size:23px; color:#fff; }',
      '.gd-row .gd-now .gd-h { color:var(--accent); font-weight:700; }',
      '.gd-row .gd-bar { height:6px; margin:9px 0; background:var(--violet); border-radius:3px; overflow:hidden; }',
      '.gd-row .gd-bar > div { height:100%; background:var(--accent); }',
      '.gd-row .gd-nxt { font-size:21px; color:var(--muted); }',
      '.gd-row .gd-msg { font-size:21px; color:var(--muted); }',
      /* grille des programmes de la chaîne sélectionnée */
      '.gd-sched { position:absolute; left:' + RIGHT.x + 'px; top:' + TOP + 'px; width:' + RIGHT.w + 'px; height:' + COLH + 'px; padding:22px 24px; }',
      '.gd-sched .gd-ch { display:flex; align-items:center; gap:16px; padding-bottom:16px; margin-bottom:10px; border-bottom:2px solid var(--violet); }',
      '.gd-sched .gd-ch .logo { width:104px; height:60px; border-radius:8px; background:#0b0e14; flex:0 0 104px; display:flex; align-items:center; justify-content:center; overflow:hidden; color:var(--muted); font-weight:800; }',
      '.gd-sched .gd-ch .logo img { max-width:94px; max-height:52px; }',
      '.gd-sched .gd-chname { font-size:28px; font-weight:800; line-height:1.2; max-height:68px; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }',
      '.gd-sched .gd-chsub { display:flex; align-items:center; gap:10px; margin-top:6px; }',
      '.gd-sched .gd-chsub .chip { font-size:18px; padding:2px 12px; }',
      '.gd-sched .gd-list { position:relative; height:' + (COLH - 44 - 100 - 56) + 'px; overflow:hidden; }',
      '.gd-sched .gd-prog { display:flex; gap:16px; padding:12px 12px; border-radius:12px; }',
      '.gd-sched .gd-prog.cur { background:var(--violet); }',
      '.gd-sched .gd-ph { flex:0 0 92px; color:var(--accent); font-weight:800; font-size:24px; }',
      '.gd-sched .gd-ph small { display:block; color:var(--muted); font-weight:600; font-size:19px; margin-top:2px; }',
      '.gd-sched .gd-pb { flex:1; min-width:0; }',
      '.gd-sched .gd-pt { font-size:24px; font-weight:700; }',
      '.gd-sched .gd-badge { display:inline-block; background:var(--accent); color:var(--on-accent); border-radius:6px; font-size:16px; font-weight:800; padding:2px 10px; margin-bottom:6px; letter-spacing:1px; }',
      '.gd-sched .gd-bar { height:6px; margin:8px 0; background:rgba(255,255,255,.15); border-radius:3px; overflow:hidden; }',
      '.gd-sched .gd-bar > div { height:100%; background:var(--accent); }',
      '.gd-sched .gd-pd { color:var(--muted); font-size:20px; line-height:1.35; margin-top:4px; max-height:81px; overflow:hidden; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; }',
      '.gd-sched .gd-prog.cur .gd-pd { color:#d9cdea; }',
      '.gd-sched .gd-info { color:var(--muted); font-size:24px; margin-top:24px; line-height:1.5; }',
      '.gd-sched .gd-foot { position:absolute; left:24px; right:24px; bottom:18px; color:var(--muted); font-size:19px; text-align:center; }'
    ].join('\n');
    document.head.appendChild(el('style#css-guide', { text: css }));
  }

  /* ------------------------------------------------------------------ Programmes */
  function currentIdx(list, now) {
    if (!list) return -1;
    for (var i = 0; i < list.length; i++) if (list[i].start <= now && now < list[i].end) return i;
    return -1;
  }
  function nextProg(list, now) {
    if (!list) return null;
    for (var i = 0; i < list.length; i++) if (list[i].start > now) return list[i];
    return null;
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

    var root = el('div.gd-screen', { style: { position: 'absolute', left: '0', top: '0', right: '0', bottom: '0' } });
    root.appendChild(UI.header(T('gd_section')));
    root.appendChild(el('div.gd-help', { text: T('gd_help') }));

    /* --- colonne 1 : catégories */
    s.catList = new UI.VList({
      height: LISTH, rowH: 88, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) { return UI.categoryRow(c.label, c.count, st); },
      onFocus: function (c) { selectCategory(c.id, false); },
      onSelect: function (c) { selectCategory(c.id, false); if (s.channels.length) Nav.focus(s.chanList); }
    });
    var catCol = el('div.panel.gd-col', { style: { left: CAT.x + 'px', width: CAT.w + 'px' } }, [
      el('div.gd-coltitle', { text: T('gd_categories') }), s.catList.el
    ]);

    /* --- colonne 2 : chaînes + en cours / ensuite */
    s.chanList = new UI.VList({
      height: LISTH, rowH: ROWH, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) { return guideRow(c, i, st); },
      empty: function () {
        if (s.catId === FAV_ID) return el('div.gd-empty', null, [el('b', { text: T('gd_no_fav') }), T('gd_no_fav_help')]);
        return el('div.gd-empty', { text: T('gd_no_channels') });
      },
      onFocus: function (c) { channelFocused(c); },
      onSelect: function (c, i) { play(i); },
      onLong: function (c) { toggleFav(c); }
    });
    s.timeEl = el('span.gd-time');
    s.catName = el('span.gd-catname');
    var chanCol = el('div.panel.gd-col', { style: { left: CHN.x + 'px', width: CHN.w + 'px' } }, [
      el('div.gd-coltitle', null, [s.timeEl, el('span', { text: '·' }), s.catName]),
      s.chanList.el
    ]);

    /* --- colonne 3 : programme de la chaîne sélectionnée */
    s.sched = el('div.panel.gd-sched');

    s.body = el('div', { style: { display: 'none' } }, [catCol, chanCol, s.sched]);
    root.appendChild(s.body);
    s.msg = el('div', { style: { position: 'absolute', left: '0', right: '0', top: '110px', bottom: '0' } });
    root.appendChild(s.msg);
    s.root = root;
    updateTime();
    renderSchedule(null);
    load(sel, restore);
    return root;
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
    var cats = [
      { id: ALL_ID, label: T('gd_all_count', { n: items.length }), count: null, name: T('gd_all_count', { n: items.length }) },
      { id: FAV_ID, label: T('gd_favorites'), count: 0, name: T('gd_favorites') }
    ];
    ((data && data.categories) || []).forEach(function (c) {
      var n = byCat[c.id] ? byCat[c.id].length : 0;
      if (n > 0) cats.push({ id: c.id, label: c.name, name: c.name, count: n });
    });
    s.cats = cats;
    updateFavCount();

    s.msg.style.display = 'none';
    s.body.style.display = 'block';

    var catIdx = 0;
    if (sel && sel.cat) for (var i = 0; i < cats.length; i++) if (cats[i].id === sel.cat) { catIdx = i; break; }
    s.catList.setItems(cats);
    s.catList.setIndex(catIdx);
    selectCategory(cats[catIdx].id, true);

    var chIdx = -1;
    if (sel && sel.id !== null && sel.id !== undefined) chIdx = indexOfId(s.channels, sel.id);
    if (chIdx >= 0) s.chanList.setIndex(chIdx);

    var focusCats = !s.channels.length || !!(restore && restore.focus === 'cats');
    Nav.focus(focusCats ? s.catList : s.chanList);
    s.catList.redraw(); s.chanList.redraw();
    if (s.channels.length) renderSchedule(s.chanList.item());

    // Les barres de progression avancent chaque minute (comme rememberNow() sur Android)
    s.clockTimer = setInterval(function () {
      if (!s.alive || !s.root.isConnected) return;
      updateTime();
      s.chanList.redraw();          // redessine les lignes visibles → redemande les guides périmés
      if (s.schedCh) renderSchedule(s.schedCh);
    }, 60000);
  }

  function favItems() {
    var items = (S.data && S.data.items) || [];
    return items.filter(function (it) { return App.isFav(it); });
  }
  function updateFavCount() {
    for (var i = 0; i < S.cats.length; i++) if (S.cats[i].id === FAV_ID) { S.cats[i].count = favItems().length; return; }
  }
  function listFor(catId) {
    if (catId === FAV_ID) return favItems();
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
    s.catName.textContent = c ? c.name : '';
    renderSchedule(s.channels.length ? s.channels[0] : null);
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

  function updateTime() { if (S && S.timeEl) S.timeEl.textContent = T('gd_title', { time: U.hhmm(Date.now()) }); }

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
    return el('div.logo', null, [ch.logo ? el('img', { src: ch.logo, onerror: function () { this.remove(); } }) : (ch.name || '?').slice(0, 2).toUpperCase()]);
  }

  function guideRow(ch, i, st) {
    scheduleFlush();
    var now = Date.now();
    var list = epgOf(ch);
    var info = el('div.gd-info');
    if (list === null) {
      info.appendChild(el('div.gd-msg', { text: T('gd_loading_program') }));
    } else {
      var ci = currentIdx(list, now);
      var cur = ci >= 0 ? list[ci] : null;
      var nxt = nextProg(list, now);
      if (!cur && !nxt) info.appendChild(el('div.gd-msg', { text: T('gd_program_unavailable') }));
      else {
        if (cur) {
          info.appendChild(el('div.gd-now.ellipsis', null, [
            el('span.gd-h', { text: U.hhmm(cur.start) + ' – ' + U.hhmm(cur.end) }),
            '   ' + (cur.title || '—')
          ]));
          info.appendChild(el('div.gd-bar', null, [el('div', { style: { width: pctOf(cur, now).toFixed(1) + '%' } })]));
        }
        if (nxt) info.appendChild(el('div.gd-nxt.ellipsis', { text: T('gd_next', { time: U.hhmm(nxt.start), title: nxt.title || '—' }) }));
      }
    }
    var row = el('div.gd-row' + (st.focused ? '.focused' : ''), null, [
      logoBox(ch),
      el('div.gd-name', null, [
        el('div.gd-cname', { text: U.splitTitle(ch.name).title }),
        el('div.gd-meta', null, [
          el('span.gd-num', { text: String(i + 1) }),
          App.isFav(ch) ? el('span.gd-star', { text: '★' }) : null
        ])
      ]),
      info
    ]);
    row.setAttribute('data-i', String(i));
    return row;
  }

  function channelFocused(ch) {
    var s = S;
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
    if (s.catId === FAV_ID) {
      s.channels = favItems();
      s.chanList.setItems(s.channels, true);
      renderSchedule(s.chanList.item() || null);
    } else {
      s.chanList.redraw();
      if (s.schedCh && s.schedCh.id === ch.id) renderSchedule(ch);
    }
  }

  /** Regarder en plein écran, avec la liste de la catégorie pour zapper (comme l'écran Direct) */
  function play(i) {
    var s = S;
    if (!s.channels.length) return;
    i = Math.max(0, Math.min(i, s.channels.length - 1));
    var list = s.channels.map(function (c) { return { title: U.splitTitle(c.name).title, url: c.url, logo: c.logo, item: c }; });
    s.fsIdx = i;
    App.go('playback', { list: list, index: i, live: true });
  }

  /* ------------------------------------------------------------------ Grille de la chaîne sélectionnée */
  function renderSchedule(ch) {
    var s = S;
    s.schedCh = ch;
    var box = s.sched;
    box.innerHTML = '';
    if (!ch) { box.appendChild(el('div.gd-info', { text: T('gd_choose_channel_program') })); return; }

    var idx = indexOfId(s.channels, ch.id);
    box.appendChild(el('div.gd-ch', null, [
      logoBox(ch),
      el('div', { style: { flex: '1', minWidth: '0' } }, [
        el('div.gd-chname', { text: U.splitTitle(ch.name).title }),
        el('div.gd-chsub', null, [
          idx >= 0 ? UI.chip(T('gd_channel_number', { n: idx + 1 }), true) : null,
          ch.archive ? UI.chip(T('gd_replay')) : null,
          App.isFav(ch) ? el('span.accent', { text: '★', style: { fontSize: '26px' } }) : null
        ])
      ])
    ]));

    var list = epgOf(ch);
    if (list === null) {
      box.appendChild(el('div.gd-info', { text: T('gd_loading_program') }));
      // chaîne choisie hors écran (ex. retour) : on la fait passer dans la prochaine passe
      scheduleFlush();
    } else {
      var now = Date.now();
      var upcoming = list.filter(function (p) { return p.end > now; });
      if (!upcoming.length) box.appendChild(el('div.gd-info', { text: T('gd_program_unavailable_channel') }));
      else {
        var wrap = el('div.gd-list');
        upcoming.forEach(function (p) {
          var isCur = p.start <= now && now < p.end;
          wrap.appendChild(el('div.gd-prog' + (isCur ? '.cur' : ''), null, [
            el('div.gd-ph', null, [U.hhmm(p.start), el('small', { text: U.hhmm(p.end) })]),
            el('div.gd-pb', null, [
              isCur ? el('span.gd-badge', { text: T('gd_on_now') }) : null,
              el('div.gd-pt.ellipsis', { text: p.title || '—' }),
              isCur ? el('div.gd-bar', null, [el('div', { style: { width: pctOf(p, now).toFixed(1) + '%' } })]) : null,
              p.desc && isCur ? el('div.gd-pd', { text: p.desc }) : null
            ])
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
