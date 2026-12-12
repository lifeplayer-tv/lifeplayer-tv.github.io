/* Life Player · écran « TV en direct » : catégories, chaînes, aperçu vidéo et programme (EPG).
   Compatible télés Samsung 2018+ (Chromium 56) : pas de ?. ni ??, pas d'async/await, pas de ...objet. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      live_title: 'Direct',
      live_help: 'OK : aperçu · OK 2 fois : plein écran · Appui long : favori · CH +/− : changer',
      live_categories: 'Catégories',
      live_channels: 'Chaînes',
      live_favorites: '★ Favoris',
      live_all: 'Toutes les chaînes',
      live_recent: '↺ Récemment regardés',
      live_recent_empty: 'Aucune chaîne regardée pour l\'instant — les dernières chaînes vues en plein écran s\'afficheront ici',
      live_fav_empty: 'Aucune chaîne en favori — appui long sur OK sur une chaîne pour l\'ajouter',
      live_cat_empty: 'Aucune chaîne dans cette catégorie',
      live_no_channels: 'Aucune chaîne en direct dans cette playlist.',
      live_preview_hint: '▶ OK : aperçu · OK 2 fois : plein écran',
      live_preview_loading: 'Chargement de la chaîne…',
      live_preview_error: 'Impossible de lire cette chaîne.',
      live_now: 'En ce moment',
      live_next: 'À suivre',
      live_epg_loading: 'Chargement du programme…',
      live_epg_none: 'Programme indisponible pour cette chaîne',
      live_pick_channel: 'Choisissez une chaîne pour voir son programme',
      live_no_number: 'Pas de chaîne n° {n} dans cette liste',
      live_replay: 'Replay',
      live_badge: 'DIRECT', live_loading_channels: 'Chargement des chaînes…'
    },
    en: {
      live_title: 'Live',
      live_help: 'OK: preview · OK twice: full screen · Long press: favorite · CH +/−: switch',
      live_categories: 'Categories',
      live_channels: 'Channels',
      live_favorites: '★ Favorites',
      live_all: 'All channels',
      live_recent: '↺ Recently watched',
      live_recent_empty: 'No channel watched yet — the last channels you watch full screen will show up here',
      live_fav_empty: 'No favorite channels yet — long press OK on a channel to add it',
      live_cat_empty: 'No channels in this category',
      live_no_channels: 'No live channels in this playlist.',
      live_preview_hint: '▶ OK: preview · OK twice: full screen',
      live_preview_loading: 'Loading channel…',
      live_preview_error: 'This channel cannot be played.',
      live_now: 'On now',
      live_next: 'Up next',
      live_epg_loading: 'Loading programme guide…',
      live_epg_none: 'No programme guide for this channel',
      live_pick_channel: 'Pick a channel to see its programme',
      live_no_number: 'No channel number {n} in this list',
      live_replay: 'Catch-up',
      live_badge: 'LIVE', live_loading_channels: 'Loading channels…'
    }
  });

  /* ------------------------------------------------------------------ Mise en page (1920 × 1080) */
  // Version sombre et homogène : colonnes collées, séparées par un trait fin, barre d'icônes à gauche
  var M = 0, RAIL = 120, TOP = 112, BOTTOM = 1080, LINE = 2;
  var COLH = BOTTOM - TOP;                         // 968
  // Mêmes largeurs qu'Android : groupes, chaînes, puis aperçu + programme
  var CAT = { x: RAIL + LINE, w: 500 };
  var CHN = { x: CAT.x + CAT.w + LINE, w: 680 };
  var RIGHT = { x: CHN.x + CHN.w + LINE };
  RIGHT.w = 1920 - RIGHT.x;
  var PREV = { x: RIGHT.x, y: TOP, w: RIGHT.w, h: Math.round(RIGHT.w * 9 / 16) };
  var PROG = { y: PREV.y + PREV.h + LINE };
  PROG.h = BOTTOM - PROG.y;
  var LIST_PAD = 0, LIST_TITLE = 0;
  var LISTH = COLH - LIST_PAD * 2 - LIST_TITLE;    // 810
  var FAV_ID = '__fav', ALL_ID = '__all', RECENT_ID = '__recent';

  function injectCss() {
    if (document.getElementById('css-live')) return;
    var css = [
      '.lv-help { position:absolute; left:' + M + 'px; right:' + M + 'px; top:122px; height:40px; display:flex; align-items:center; color:var(--muted); font-size:22px; }',
      '.lv-help b { color:var(--accent); font-weight:700; }',
      '.lv-col { position:absolute; top:' + TOP + 'px; height:' + COLH + 'px; padding:' + LIST_PAD + 'px; }',
      '.lv-coltitle { height:' + LIST_TITLE + 'px; display:flex; align-items:center; gap:12px; padding:0 8px; font-size:22px; font-weight:700; color:var(--muted); text-transform:uppercase; letter-spacing:1px; }',
      '.lv-coltitle .lv-catname { color:var(--accent); text-transform:none; letter-spacing:0; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }',
      '.lv-empty { position:absolute; left:0; right:0; top:0; padding:60px 34px; text-align:center; color:var(--muted); font-size:26px; line-height:1.5; }',
      '.lv-preview { position:absolute; left:' + PREV.x + 'px; top:' + PREV.y + 'px; width:' + PREV.w + 'px; height:' + PREV.h + 'px; background:#000; border-radius:18px; border:2px solid var(--violet); overflow:hidden; }',
      '.lv-preview.playing { background:transparent; border-color:var(--accent); }',
      '.lv-preview .lv-hint { position:absolute; left:0; top:0; right:0; bottom:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:22px; color:var(--muted); font-size:28px; text-align:center; padding:40px; }',
      '.lv-preview .lv-hint .lv-big { font-size:84px; color:var(--accent); line-height:1; }',
      '.lv-preview.playing .lv-hint, .lv-preview.err .lv-hint { display:none; }',
      '.lv-preview.err .lv-state { color:var(--danger); }',
      '.lv-preview .lv-state { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); background:rgba(11,6,18,.85); border-radius:14px; padding:14px 26px; font-size:26px; display:none; white-space:nowrap; }',
      '.lv-preview .lv-state.on { display:block; }',
      '.lv-preview .lv-tag { position:absolute; left:16px; top:16px; max-width:70%; background:rgba(11,6,18,.8); border-radius:10px; padding:6px 16px; font-size:22px; font-weight:700; display:none; }',
      '.lv-preview.playing .lv-tag { display:block; }',
      '.lv-number { position:absolute; right:' + (M + 30) + 'px; top:' + (TOP + 24) + 'px; min-width:180px; padding:10px 34px; text-align:center; background:rgba(26,11,46,.92); border:4px solid var(--accent); border-radius:20px; color:var(--accent); font-size:110px; font-weight:800; line-height:1.1; display:none; z-index:5; }',
      '.lv-number.on { display:block; }',
      '.lv-prog { position:absolute; left:' + RIGHT.x + 'px; top:' + PROG.y + 'px; width:' + RIGHT.w + 'px; height:' + PROG.h + 'px; padding:22px 28px; }',
      '.lv-prog .lv-ch { display:flex; align-items:center; gap:18px; margin-bottom:10px; }',
      '.lv-prog .lv-ch .logo { width:96px; height:56px; border-radius:8px; background:#0b0e14; flex:0 0 96px; display:flex; align-items:center; justify-content:center; overflow:hidden; color:var(--muted); font-weight:800; }',
      '.lv-prog .lv-ch .logo img { max-width:86px; max-height:50px; }',
      '.lv-prog .lv-chname { font-size:30px; font-weight:800; flex:1; min-width:0; }',
      '.lv-prog .lv-label { color:var(--accent); font-size:20px; font-weight:700; text-transform:uppercase; letter-spacing:1px; margin-bottom:4px; }',
      '.lv-prog .lv-ptitle { font-size:28px; font-weight:700; }',
      '.lv-prog .lv-time { display:flex; align-items:center; gap:16px; margin:6px 0 8px; color:var(--muted); font-size:22px; }',
      '.lv-prog .lv-time .progress { flex:1; }',
      '.lv-prog .lv-desc { color:var(--muted); font-size:21px; line-height:1.35; max-height:57px; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }',
      '.lv-prog .lv-nextrow { display:flex; gap:18px; font-size:23px; margin-top:4px; }',
      '.lv-prog .lv-nextrow .lv-h { color:var(--accent); font-weight:700; min-width:76px; }',
      '.lv-prog .lv-sep { height:8px; }',
      '.lv-prog .lv-info { color:var(--muted); font-size:24px; margin-top:24px; }',
      /* --- Version sombre et homogène : un seul fond, colonnes séparées par des traits fins --- */
      '.lv-screen { background:transparent; }',
      '.lv-screen .lv-bg { position:absolute; left:0; top:0; right:0; bottom:0; background:#0a0412; }',
      '.lv-screen .header { background:#0a0412; border-bottom:2px solid #24143a; position:relative; }',
      '.lv-screen .lv-help, .lv-screen .lv-coltitle { display:none; }',
      '.lv-screen .panel { background:transparent; border:0; border-radius:0; }',
      '.lv-screen .lv-col { border-right:2px solid #24143a; }',
      '.lv-rail { position:absolute; left:0; top:' + TOP + 'px; width:' + RAIL + 'px; bottom:0; border-right:2px solid #24143a; display:flex; flex-direction:column; align-items:center; padding-top:16px; }',
      '.lv-rail .rk { width:74px; height:74px; border-radius:50%; display:flex; align-items:center; justify-content:center; margin-bottom:12px; position:relative; }',
      '.lv-rail .rk .pico { width:74px; height:74px; }',
      '.lv-rail .rk .pico .bg { fill:transparent; }',
      '.lv-rail .rk .pico .ring { opacity:0; }',
      '.lv-rail .rk.on .pico .bg { fill:#3a1a5e; }',
      '.lv-rail .rk.focused .pico .bg { fill:url(#lpGold); }',
      '.lv-rail .rk.focused { transform:scale(1.1); }',
      '.lv-rail .rk .lbl { display:none; }',
      '.lv-rail .rk.focused .lbl { display:block; position:absolute; left:98px; top:50%; transform:translateY(-50%); white-space:nowrap; font-size:24px; font-weight:800; letter-spacing:.5px; color:#e2b85a; background:linear-gradient(180deg,#2c1748,#140a22); border:2px solid #e2b85a; padding:10px 22px; border-radius:14px; box-shadow:0 10px 28px rgba(0,0,0,.65), inset 0 1px 0 rgba(255,233,163,.25); z-index:6; }',
      '.lv-rail .rk.focused .lbl:before { content:""; position:absolute; left:-11px; top:50%; margin-top:-9px; border-top:9px solid transparent; border-bottom:9px solid transparent; border-right:9px solid #e2b85a; }',
      '.lv-screen .row-item { border-radius:0; border:0; border-bottom:2px solid #1c0f2e; margin:0; background:transparent; box-shadow:none; position:relative; }',
      '.lv-screen .row-item.selected { background:#3a1a5e; box-shadow:inset 6px 0 0 #e2b85a; }',
      '.lv-screen .row-item.focused { color:var(--on-accent); border-bottom-color:#7a4a10; ' +
        'background:linear-gradient(180deg, #f8e7b0 0%, #e2b85a 48%, #f2ad25 52%, #b07a22 100%); box-shadow:inset 0 2px 0 rgba(255,255,255,.75), inset 0 -3px 0 rgba(120,60,0,.5); }',
      '.lv-screen .row-item.focused:before { content:""; position:absolute; left:0; right:0; top:0; height:46%; background:rgba(255,255,255,.2); pointer-events:none; }',
      '.lv-cats .row-item { height:88px; }',
      '.lv-chans .row-item { height:96px; }',
      '.lv-screen .row-item .num { min-width:56px; border-radius:8px; background:#2a1a40; color:var(--accent); }',
      '.lv-screen .row-item.selected .num { background:linear-gradient(180deg, #f8e7b0, #e2b85a 50%, #b07a22); color:var(--on-accent); }',
      '.lv-screen .row-item.focused .num { background:var(--on-accent); color:var(--accent); }',
      '.lv-screen .row-item .logo { background:#05020a; }',
      '.lv-screen .lv-preview { border:0; border-radius:0; border-bottom:2px solid #24143a; }',
      '.lv-screen .lv-preview.playing:before { content:attr(data-live); position:absolute; left:18px; top:18px; z-index:2; padding:4px 16px; border-radius:8px; ' +
        'background:linear-gradient(180deg, #f8e7b0, #e2b85a 50%, #b07a22); color:var(--on-accent); font-size:22px; font-weight:800; }',
      '.lv-screen .lv-preview .lv-tag { left:0; right:0; top:auto; bottom:0; max-width:none; border-radius:0; padding:14px 22px; background:linear-gradient(180deg, transparent, rgba(0,0,0,.85)); }',
      '.lv-screen .lv-prog { padding:20px 24px; }',
      '.lv-screen .lv-prog .lv-cur { background:#3a1a5e; box-shadow:inset 6px 0 0 #e2b85a; padding:14px 18px 14px 26px; margin-bottom:8px; }',
      '.lv-screen .lv-prog .lv-nextrow { justify-content:space-between; border-bottom:2px solid #1c0f2e; padding:10px 10px; margin:0; }',
      '.lv-screen .lv-prog .lv-nextrow .lv-h { order:2; color:var(--muted); font-weight:400; text-align:right; min-width:0; white-space:nowrap; margin-left:16px; }',
      /* ---- comme Android ---- */
      '.header .hcat { margin-left:26px; font-size:28px; color:var(--muted); max-width:560px; }',
      '.lv-chans .row-item > div > .ellipsis { font-size:28px; }',
      '.lv-chans .row-item .ctag { font-size:18px; padding:4px 8px; border-radius:6px; vertical-align:4px; margin-right:16px; }',
      '.lv-chans .row-item .num { font-size:26px; }',
      '.lv-screen .lv-prog { padding:22px 26px; }',
      '.lv-prog .lv-ch { margin-bottom:16px; gap:20px; }',
      '.lv-prog .lv-medal { min-width:64px; padding:6px 14px; text-align:center; border-radius:10px; font-size:28px; font-weight:800; color:#1a0b2e; background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); }',
      '.lv-prog .lv-chname { font-size:30px; }',
      '.lv-screen .lv-prog .lv-cur { padding:20px 24px 20px 30px; margin-bottom:10px; }',
      '.lv-prog .lv-ctop { display:flex; align-items:center; }',
      '.lv-prog .lv-ctop .lv-ptitle { flex:1; min-width:0; font-size:30px; font-weight:800; }',
      '.lv-prog .lv-ptime { margin-left:18px; color:var(--accent); font-size:26px; font-weight:800; white-space:nowrap; }',
      '.lv-prog .lv-cur .lv-desc { margin-top:10px; font-size:26px; color:#d9cfe6; max-height:none; display:block; }',
      '.lv-prog .lv-cur .progress { margin-top:16px; height:8px; background:rgba(255,255,255,.12); }',
      '.lv-screen .lv-prog .lv-nextrow { padding:20px 10px; font-size:28px; }',
      '.lv-screen .lv-prog .lv-nextrow .lv-h { font-size:26px; }'
    ].join('\n');
    document.head.appendChild(el('style#css-live', { text: css }));
  }

  /* ------------------------------------------------------------------ EPG */
  function nowProg(list, now) {
    if (!list) return -1;
    for (var i = 0; i < list.length; i++) if (list[i].start <= now && now < list[i].end) return i;
    return -1;
  }
  function cachedEpg(ch) { var e = App.state.epg[ch.id]; return e ? e.list : null; }
  function nowTitle(ch) {
    var list = cachedEpg(ch);
    var i = nowProg(list, Date.now());
    return i >= 0 ? list[i].title : null;
  }

  // Partagé avec l'écran Guide TV (même habillage que le Direct, comme sur Android)
  window.LPLive = { css: function () { injectCss(); } };

  var S = null;   // instance de l'écran affiché

  function render(params, entry) {
    injectCss();
    if (S) cleanup(S);
    var s = S = {
      data: null, byCat: {}, cats: [], catId: null, channels: [],
      previewId: null, previewIdx: -1, previewErr: false,
      epgTimer: null, progTimer: null, numTimer: null, numBuf: '', progCh: null, alive: true
    };
    var restore = (entry && entry.restore) || null;
    var sel = restore || App.state.liveSel || null;

    var root = el('div.lv-screen', { style: { position: 'absolute', left: '0', top: '0', right: '0', bottom: '0' } });
    // Fond dans un calque à part, percé à l'endroit de l'aperçu (sinon la vidéo de la télé est cachée)
    var bgLayer = s.bgLayer = el('div.lv-bg');
    root.appendChild(bgLayer);
    var hdr = UI.header(T('live_title'));
    // Comme Android : nom du groupe affiché à côté de « Direct »
    s.hdrCat = el('div.hcat.ellipsis');
    var sec = hdr.querySelector('.section');
    if (sec && sec.nextSibling) hdr.insertBefore(s.hdrCat, sec.nextSibling); else hdr.appendChild(s.hdrCat);
    root.appendChild(hdr);
    root.appendChild(el('div.lv-help', { text: T('live_help') }));

    /* --- barre d'icônes : changer de rubrique sans repasser par l'accueil */
    s.rail = window.LPRail('live');
    root.appendChild(s.rail);

    /* --- colonne 1 : catégories */
    s.catList = new UI.VList({
      height: LISTH, rowH: 88, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) { return UI.categoryRow(c.name, c.count, st); },
      onFocus: function (c) { selectCategory(c.id, false); },
      onSelect: function (c) { selectCategory(c.id, false); if (s.channels.length) Nav.focus(s.chanList); }
    });
    s.catTitle = el('div.lv-coltitle', { text: T('live_categories') });
    var catCol = el('div.panel.lv-col.lv-cats', { style: { left: CAT.x + 'px', width: CAT.w + 'px' } }, [s.catTitle, s.catList.el]);

    /* --- colonne 2 : chaînes */
    s.chanList = new UI.VList({
      height: LISTH, rowH: 96, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) { return UI.channelRow(c, i, st, { fav: App.isFav(c) }); },
      empty: function () { return el('div.lv-empty', { text: s.catId === FAV_ID ? T('live_fav_empty') : s.catId === RECENT_ID ? T('live_recent_empty') : T('live_cat_empty') }); },
      onFocus: function (c, i) { channelFocused(c, i); },
      onSelect: function (c, i) { channelOk(c, i); },
      onLong: function (c) { toggleFav(c); }
    });
    s.chanName = el('span.lv-catname');
    var chanCol = el('div.panel.lv-col.lv-chans', { style: { left: CHN.x + 'px', width: CHN.w + 'px' } }, [
      el('div.lv-coltitle', null, [el('span', { text: T('live_channels') }), el('span', { text: '·' }), s.chanName]),
      s.chanList.el
    ]);

    /* --- colonne 3 : aperçu + programme */
    s.prevState = el('div.lv-state');
    s.prevTag = el('div.lv-tag.ellipsis');
    s.preview = el('div.lv-preview', { 'data-live': T('live_badge') }, [
      el('div.lv-hint', null, [el('div.lv-big', { text: '▶' }), el('div', { text: T('live_preview_hint') })]),
      s.prevTag, s.prevState
    ]);
    s.prog = el('div.panel.lv-prog');
    s.numBox = el('div.lv-number');

    s.body = el('div', { style: { display: 'none' } }, [catCol, chanCol, s.preview, s.prog, s.numBox]);
    root.appendChild(s.body);
    s.msg = el('div', { style: { position: 'absolute', left: '0', right: '0', top: '110px', bottom: '0' } }, [window.LPLoader(T('live_loading_channels'), 'live')]);
    root.appendChild(s.msg);
    s.root = root;
    renderProgram(null);

    // Aperçu de l'accueil laissé ouvert pour être repris : on le coupe s'il ne l'est pas (sinon le son continuerait)
    function dropHomeStream() { if (params && params.preview && !(App.current && App.current.name === 'playback')) { Player.stop(); Player.setRect(null); } }
    App.catalog('live').then(function (data) {
      if (!s.alive) { dropHomeStream(); return; }
      loaded(data, sel, restore, params);
    }, function (e) {
      dropHomeStream();
      if (!s.alive) return;
      s.msg.innerHTML = '';
      s.msg.appendChild(UI.message(Net.friendly(e), 'danger'));
    });

    return root;
  }

  /* ------------------------------------------------------------------ Données */
  function loaded(data, sel, restore, params) {
    var s = S;
    s.data = data;
    var items = (data && data.items) || [];
    if (!items.length) {
      s.msg.innerHTML = '';
      s.msg.appendChild(UI.message(T('live_no_channels')));
      return;
    }
    var byCat = {};
    items.forEach(function (it) { (byCat[it.cat] || (byCat[it.cat] = [])).push(it); });
    s.byCat = byCat;
    var cats = [{ id: FAV_ID, name: T('live_favorites'), count: 0 }, { id: RECENT_ID, name: T('live_recent'), count: recentItems(items).length },
      { id: ALL_ID, name: T('live_all'), count: items.length }];
    ((data && data.categories) || []).forEach(function (c) {
      var n = byCat[c.id] ? byCat[c.id].length : 0;
      if (n > 0) cats.push({ id: c.id, name: c.name, count: n });
    });
    s.cats = cats;
    updateFavCount();

    s.msg.style.display = 'none';
    s.body.style.display = 'block';

    // catégorie de départ : celle mémorisée, sinon favoris (s'il y en a), sinon toutes
    var catIdx = -1;
    if (sel && sel.cat) for (var i = 0; i < cats.length; i++) if (cats[i].id === sel.cat) { catIdx = i; break; }
    if (catIdx < 0) catIdx = cats[0].count > 0 ? 0 : 2;
    s.catList.setItems(cats);
    s.catList.setIndex(catIdx);
    selectCategory(cats[catIdx].id, true);

    var chIdx = -1;
    if (sel && sel.id) for (var j = 0; j < s.channels.length; j++) if (s.channels[j].id === sel.id) { chIdx = j; break; }
    // Chaîne absente du groupe noté (favori retiré, groupe changé…) : on la cherche dans « Toutes les chaînes »
    if (chIdx < 0 && sel && sel.id && s.catId !== ALL_ID) {
      var all = s.data && s.data.items || [];
      for (var k = 0; k < all.length; k++) if (all[k].id === sel.id) {
        for (var a = 0; a < cats.length; a++) if (cats[a].id === ALL_ID) { s.catList.setIndex(a); break; }
        selectCategory(ALL_ID, true); chIdx = k; break;
      }
    }
    if (chIdx >= 0) s.chanList.setIndex(chIdx);
    var fromHome = params && params.preview && chIdx >= 0;

    var focusCats = !s.channels.length || chIdx < 0 || (restore && restore.focus === 'cats');
    Nav.focus(focusCats ? s.catList : s.chanList);
    s.catList.redraw(); s.chanList.redraw();
    if (s.channels.length) channelFocused(s.chanList.item(), s.chanList.index);
    if ((restore && restore.preview && chIdx >= 0) || fromHome) startPreview(s.channels[chIdx], chIdx);
    else if (params && params.preview) { Player.stop(); Player.setRect(null); }   // aperçu de l'accueil non repris

    s.progTimer = setInterval(function () {
      if (!s.alive || !s.root.isConnected) return;
      if (s.progCh) renderProgram(s.progCh);
      s.chanList.redraw();
    }, 30000);
  }

  function favItems() {
    var items = (S.data && S.data.items) || [];
    return items.filter(function (it) { return App.isFav(it); });
  }

  /** Chaînes récemment regardées (plein écran), la plus récente d'abord. */
  function recentItems(items) {
    var byId = {};
    items.forEach(function (it) { byId[it.id] = it; });
    return App.history.recentLive().map(function (id) { return byId[id]; }).filter(function (x) { return !!x; });
  }

  function updateFavCount() {
    if (S.cats.length) S.cats[0].count = favItems().length;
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
    s.chanList.setItems(s.channels);
    var c = null;
    for (var i = 0; i < s.cats.length; i++) if (s.cats[i].id === catId) { c = s.cats[i]; break; }
    s.chanName.textContent = c ? c.name : '';
    if (s.hdrCat) s.hdrCat.textContent = c ? String(c.name).replace(/^[★▶✦↺⟲]\s*/, '') : '';
    s.previewIdx = indexOfId(s.previewId);
    remember();
  }

  function indexOfId(id) {
    if (id === null) return -1;
    var list = S.channels;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
    return -1;
  }

  function remember() {
    var s = S;
    var ch = s.chanList.item();
    App.state.liveSel = { cat: s.catId, id: ch ? ch.id : null };
  }

  /* ------------------------------------------------------------------ Chaînes */
  function channelFocused(ch, i) {
    var s = S;
    if (!ch) return;
    remember();
    renderProgram(ch);
    clearTimeout(s.epgTimer);
    s.epgTimer = setTimeout(function () {
      if (!s.alive) return;
      App.epg(ch).then(function () {
        if (!s.alive) return;
        if (s.progCh && s.progCh.id === ch.id) renderProgram(ch);
        s.chanList.redraw();
      });
    }, 300);
  }

  function channelOk(ch, i) {
    var s = S;
    if (!ch) return;
    if (s.previewId === ch.id && Player.state !== 'idle' && !s.previewErr) fullscreen(i);
    else startPreview(ch, i);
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
      s.previewIdx = indexOfId(s.previewId);
      var cur = s.chanList.item();
      if (cur) channelFocused(cur, s.chanList.index); else renderProgram(null);
    } else {
      s.chanList.redraw();
      if (s.progCh && s.progCh.id === ch.id) renderProgram(s.progCh);
    }
  }

  function fullscreen(i) {
    var s = S;
    if (!s.channels.length) return;
    i = Math.max(0, Math.min(i, s.channels.length - 1));
    var list = s.channels.map(function (c) { return { title: U.splitTitle(c.name).title, url: c.url, logo: c.logo, item: c }; });
    s.fsIdx = i;
    App.go('playback', { list: list, index: i, live: true });
  }

  /* ------------------------------------------------------------------ Aperçu */
  function startPreview(ch, i) {
    var s = S;
    s.previewId = ch.id; s.previewIdx = i; s.previewErr = false;
    s.chanList.selectedId = ch.id;
    s.chanList.redraw();
    s.prevTag.textContent = (i + 1) + '  ' + U.splitTitle(ch.name).title;
    s.preview.classList.remove('err');
    s.preview.classList.add('playing');
    setPrevState(T('live_preview_loading'));
    Player.setRect({ x: PREV.x, y: PREV.y, w: PREV.w, h: PREV.h });
    UI.videoHole(s.bgLayer, PREV);
    Player.play(ch.url, {
      onState: function (st) {
        if (!s.alive || s.previewId !== ch.id) return;
        if (st === 'playing') setPrevState(null);
        else if (st === 'buffering') setPrevState(T('live_preview_loading'));
      },
      onError: function () {
        if (!s.alive || s.previewId !== ch.id) return;
        s.previewErr = true;
        UI.videoHole(s.bgLayer, null);
        s.preview.classList.remove('playing');
        s.preview.classList.add('err');
        setPrevState(T('live_preview_error'));
      }
    }, { live: true });
    remember();
  }

  function setPrevState(text) {
    S.prevState.textContent = text || '';
    if (text) S.prevState.classList.add('on'); else S.prevState.classList.remove('on');
  }

  function stopPreview() {
    var s = S;
    if (!s) return;
    if (s.previewId !== null) {
      Player.stop();
      Player.setRect(null);
    }
    if (s.bgLayer) UI.videoHole(s.bgLayer, null);
    s.previewId = null; s.previewIdx = -1; s.previewErr = false;
    if (s.chanList) { s.chanList.selectedId = undefined; }
    if (s.preview) { s.preview.classList.remove('playing'); s.preview.classList.remove('err'); setPrevState(null); }
  }

  /** Aller à la chaîne i de la liste et la lancer en aperçu */
  function gotoChannel(i) {
    var s = S;
    if (!s.channels.length) return;
    var n = s.channels.length;
    i = ((i % n) + n) % n;
    s.chanList.setIndex(i);
    var ch = s.channels[i];
    channelFocused(ch, i);
    // Zapping CH+/CH- : la sélection suit tout de suite, mais le flux ne s'ouvre qu'après 450 ms sans
    // nouvel appui (comme en plein écran) : 10 appuis rapides = 1 seule connexion au fournisseur.
    s.previewIdx = i;
    clearTimeout(s.zapTimer);
    s.zapTimer = setTimeout(function () {
      if (!s.alive || s.channels[i] !== ch) return;
      startPreview(ch, i);
    }, 450);
  }

  /* ------------------------------------------------------------------ Saisie d'un numéro */
  function digit(d) {
    var s = S;
    if (!s.channels.length) return;
    if (s.numBuf.length >= 4) s.numBuf = '';
    s.numBuf += d;
    s.numBox.textContent = s.numBuf;
    s.numBox.classList.add('on');
    clearTimeout(s.numTimer);
    s.numTimer = setTimeout(function () {
      if (!s.alive) return;
      var n = parseInt(s.numBuf, 10);
      s.numBuf = '';
      s.numBox.classList.remove('on');
      if (n >= 1 && n <= s.channels.length) { Nav.focus(s.chanList); gotoChannel(n - 1); }
      else UI.toast(T('live_no_number', { n: isNaN(n) ? '?' : n }), 2500);
    }, 1500);
  }

  /* ------------------------------------------------------------------ Panneau programme */
  function renderProgram(ch) {
    var s = S;
    s.progCh = ch;
    var box = s.prog;
    box.innerHTML = '';
    if (!ch) { box.appendChild(el('div.lv-info', { text: T('live_pick_channel') })); return; }

    var idx = indexOfIdIn(s.channels, ch.id);
    box.appendChild(el('div.lv-ch', null, [
      idx >= 0 ? el('span.lv-medal', { text: String(idx + 1) }) : null,
      el('div.lv-chname.ellipsis', { text: U.splitTitle(ch.name).title }),
      App.isFav(ch) ? el('span.accent', { text: '★', style: { fontSize: '30px' } }) : null,
      ch.archive ? UI.chip(T('live_replay')) : null
    ]));

    var list = cachedEpg(ch);
    if (!list) { box.appendChild(el('div.lv-info', { text: T('live_epg_loading') })); return; }
    var now = Date.now();
    var ci = nowProg(list, now);
    var next = [];
    for (var i = 0; i < list.length && next.length < 4; i++) {
      if (i === ci) continue;
      if (list[i].start >= now || (ci >= 0 && list[i].start >= list[ci].end)) next.push(list[i]);
    }
    if (ci < 0 && !next.length) { box.appendChild(el('div.lv-info', { text: T('live_epg_none') })); return; }

    if (ci >= 0) {
      var p = list[ci];
      var pct = p.end > p.start ? Math.max(0, Math.min(100, (now - p.start) * 100 / (p.end - p.start))) : 0;
      box.appendChild(el('div.lv-cur', null, [
        el('div.lv-ctop', null, [
          el('div.lv-ptitle.ellipsis', { text: p.title || '—' }),
          el('span.lv-ptime', { text: U.hhmm(p.start) + ' – ' + U.hhmm(p.end) })
        ]),
        p.desc ? el('div.lv-desc.ellipsis', { text: p.desc }) : null,
        el('div.progress', null, [el('div', { style: { width: pct.toFixed(1) + '%' } })])
      ]));
    }
    next.forEach(function (n) {
      box.appendChild(el('div.lv-nextrow', null, [
        el('span.ellipsis', { text: n.title || '—', style: { flex: '1', minWidth: '0' } }),
        el('span.lv-h', { text: U.hhmm(n.start) + ' – ' + U.hhmm(n.end) })
      ]));
    });
  }
  function indexOfIdIn(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
    return -1;
  }

  /* ------------------------------------------------------------------ Cycle de vie */
  function cleanup(s) {
    s.alive = false;
    clearTimeout(s.epgTimer); clearTimeout(s.numTimer); clearTimeout(s.zapTimer); clearInterval(s.progTimer);
  }

  App.register('live', {
    render: render,

    firstFocus: function () { return S && S.catList ? S.catList : null; },

    key: function (k) {
      var s = S;
      if (!s) return false;
      if (k === 'back') {
        if (s.numBuf) { clearTimeout(s.numTimer); s.numBuf = ''; s.numBox.classList.remove('on'); return true; }
        // Depuis la liste des chaînes : retour d'abord au groupe choisi (l'aperçu continue)
        if (s.data && Nav.current === s.chanList) { Nav.focus(s.catList); return true; }
        stopPreview();
        return false;                       // l'appli revient à l'écran précédent
      }
      if (!s.data || !s.channels) return false;
      if (k === 'chup' || k === 'chdown') {
        if (!s.channels.length) return true;
        var base = s.previewIdx >= 0 ? s.previewIdx : s.chanList.index;
        if (s.previewIdx < 0 && s.previewId === null) gotoChannel(base);   // rien en cours : chaîne sélectionnée
        else gotoChannel(base + (k === 'chup' ? -1 : 1));
        return true;
      }
      var m = /^digit(\d)$/.exec(k);
      if (m) { digit(m[1]); return true; }
      if (k === 'play' || k === 'playpause') {
        if (!s.channels.length) return true;
        if (Nav.current === s.chanList) fullscreen(s.chanList.index);
        else if (s.previewIdx >= 0) fullscreen(s.previewIdx);
        else fullscreen(s.chanList.index);
        return true;
      }
      return false;
    },

    saveState: function () {
      var s = S;
      if (!s) return null;
      var ch = s.chanList ? s.chanList.item() : null;
      var st = {
        cat: s.catId,
        id: ch ? ch.id : null,
        preview: s.previewId !== null && !!ch && ch.id === s.previewId,
        focus: Nav.current === s.catList ? 'cats' : 'channels'
      };
      // passage en plein écran : on garde la chaîne regardée pour la retrouver (et la relancer) au retour
      if (s.fsIdx !== undefined && s.channels[s.fsIdx]) { st.id = s.channels[s.fsIdx].id; st.preview = true; st.focus = 'channels'; }
      App.state.liveSel = { cat: st.cat, id: st.id };
      return st;
    },

    leave: function () {
      var s = S;
      if (!s) return;
      cleanup(s);
      Player.stop();
      Player.setRect(null);
      S = null;
    }
  });
})();
