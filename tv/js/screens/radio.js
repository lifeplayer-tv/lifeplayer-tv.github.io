/* Life Player · écran « Radio » : zones (favoris, France, Maghreb…), genres, radios et lecture en cours.
   Annuaire public et gratuit Radio Browser (radio-browser.info), plusieurs serveurs miroirs en cas de panne.
   OK écoute la radio, appui long l'ajoute aux favoris. Le son continue pendant qu'on parcourt la liste.
   Compatible télés Samsung 2018+ (Chromium 56) : pas de ?. ni ??, pas d'async/await, pas de ...objet. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      ra_title: 'Radio',
      ra_favorites: 'Favoris',
      ra_region_france: 'France',
      ra_region_maghreb: 'Maghreb',
      ra_region_belgium_switzerland: 'Belgique · Suisse',
      ra_region_world: 'Monde',
      ra_genre_news: 'Info & débats',
      ra_genre_hits: 'Hits & pop',
      ra_genre_dance: 'Dance & électro',
      ra_genre_urban: 'Rap & RnB',
      ra_genre_rock: 'Rock',
      ra_genre_retro: 'Années 80 · 90',
      ra_genre_jazz: 'Jazz, soul & funk',
      ra_genre_classical: 'Classique',
      ra_genre_world_music: 'Musiques du monde',
      ra_genre_other: 'Autres',
      ra_err_unreachable: 'Les radios ne sont pas disponibles pour le moment. Réessayez dans quelques minutes.',
      ra_err_directory: 'Les radios ne sont pas disponibles pour le moment. Réessayez dans quelques minutes.',
      ra_live_tv: 'TV en direct',
      ra_pause: 'Pause',
      ra_listen: 'Écouter',
      ra_favorite_count_one: '{n} radio en favori',
      ra_favorite_count_other: '{n} radios en favori',
      ra_count_region: '{n} radios · {region}',
      ra_help: 'OK : écouter   ·   Appui long : favori   ·   Le son continue pendant que vous naviguez',
      ra_genres: 'Genres',
      ra_stations: 'Radios',
      ra_all_stations: 'Toutes les radios',
      ra_loading: 'Chargement des radios…',
      ra_empty: 'Aucune radio ici.',
      ra_no_favorites: 'Aucune radio en favori',
      ra_no_favorites_hint: 'Choisissez France, Maghreb…\npuis appui long sur OK sur une radio.',
      ra_choose: 'Choisissez une radio',
      ra_choose_hint: 'OK pour l\'écouter',
      ra_status_offline: 'Hors ligne',
      ra_status_connecting: 'Connexion…',
      ra_status_live: '● En direct',
      ra_status_paused: 'En pause',
      ra_error_not_responding: 'Cette radio ne répond pas pour le moment.\nEssayez-en une autre.',
      ra_fav_added: '♥ {name} ajoutée aux radios favorites',
      ra_fav_removed: '{name} retirée des radios favorites'
    },
    en: {
      ra_title: 'Radio',
      ra_favorites: 'Favorites',
      ra_region_france: 'France',
      ra_region_maghreb: 'Maghreb',
      ra_region_belgium_switzerland: 'Belgium · Switzerland',
      ra_region_world: 'World',
      ra_genre_news: 'News & talk',
      ra_genre_hits: 'Hits & pop',
      ra_genre_dance: 'Dance & electro',
      ra_genre_urban: 'Rap & R&B',
      ra_genre_rock: 'Rock',
      ra_genre_retro: '80s · 90s',
      ra_genre_jazz: 'Jazz, soul & funk',
      ra_genre_classical: 'Classical',
      ra_genre_world_music: 'World music',
      ra_genre_other: 'Other',
      ra_err_unreachable: 'Radio stations aren\'t available right now. Try again in a few minutes.',
      ra_err_directory: 'Radio stations aren\'t available right now. Try again in a few minutes.',
      ra_live_tv: 'Live TV',
      ra_pause: 'Pause',
      ra_listen: 'Listen',
      ra_favorite_count_one: '{n} favorite station',
      ra_favorite_count_other: '{n} favorite stations',
      ra_count_region: '{n} stations · {region}',
      ra_help: 'OK: listen   ·   Long press: favorite   ·   Sound keeps playing while you browse',
      ra_genres: 'Genres',
      ra_stations: 'Stations',
      ra_all_stations: 'All stations',
      ra_loading: 'Loading stations…',
      ra_empty: 'No stations here.',
      ra_no_favorites: 'No favorite stations',
      ra_no_favorites_hint: 'Pick France, Maghreb…\nthen long-press OK on a station.',
      ra_choose: 'Choose a station',
      ra_choose_hint: 'Press OK to listen',
      ra_status_offline: 'Offline',
      ra_status_connecting: 'Connecting…',
      ra_status_live: '● Live',
      ra_status_paused: 'Paused',
      ra_error_not_responding: 'This station is not responding right now.\nTry another one.',
      ra_fav_added: '♥ {name} added to favorite stations',
      ra_fav_removed: '{name} removed from favorite stations'
    }
  });

  /* ------------------------------------------------------------------ Zones et genres (comme Radio.kt) */
  var REGIONS = [
    { id: 'FRANCE', icon: '◉', label: 'ra_region_france', countries: ['FR'] },
    { id: 'MAGHREB', icon: '☾', label: 'ra_region_maghreb', countries: ['MA', 'DZ', 'TN'] },
    { id: 'FRANCOPHONIE', icon: '◆', label: 'ra_region_belgium_switzerland', countries: ['BE', 'CH'] },
    { id: 'WORLD', icon: '◎', label: 'ra_region_world', countries: [] }
  ];

  var GENRES = [
    { id: 'NEWS', label: 'ra_genre_news', keys: ['news', 'info', 'talk', 'actualit', 'généra', 'genera', 'génara', 'genara', 'public radio', 'sport', 'debate'] },
    { id: 'HITS', label: 'ra_genre_hits', keys: ['pop', 'hits', 'top 40', 'top40', 'charts', 'variét', 'variet', 'chanson', 'nrj'] },
    { id: 'DANCE', label: 'ra_genre_dance', keys: ['dance', 'electro', 'house', 'techno', 'trance', 'edm', 'club', 'lounge', 'chill'] },
    { id: 'URBAN', label: 'ra_genre_urban', keys: ['rap', 'hip', 'rnb', 'r&b', 'urban', 'afro'] },
    { id: 'ROCK', label: 'ra_genre_rock', keys: ['rock', 'metal', 'alternative', 'indie', 'punk'] },
    { id: 'RETRO', label: 'ra_genre_retro', keys: ['80', '90', '70', 'oldies', 'retro', 'nostalgie', 'classic hits', 'disco'] },
    { id: 'JAZZ', label: 'ra_genre_jazz', keys: ['jazz', 'soul', 'funk', 'blues'] },
    { id: 'CLASSIC', label: 'ra_genre_classical', keys: ['classical', 'classique', 'opera', 'baroque', 'symphon'] },
    { id: 'WORLDMUSIC', label: 'ra_genre_world_music', keys: ['world', 'reggae', 'arab', 'orient', 'chaabi', 'rai', 'andalou', 'amazigh', 'latin', 'coran', 'quran', 'islam'] },
    { id: 'OTHER', label: 'ra_genre_other', keys: [] }
  ];
  var GENRE_BY_ID = {};
  GENRES.forEach(function (g) { GENRE_BY_ID[g.id] = g; });

  function genreOf(tags, name) {
    var text = (tags.join(' ') + ' ' + name).toLowerCase();
    for (var i = 0; i < GENRES.length; i++) {
      var keys = GENRES[i].keys;
      for (var j = 0; j < keys.length; j++) if (text.indexOf(keys[j]) >= 0) return GENRES[i].id;
    }
    return 'OTHER';
  }
  function genreLabel(id) { var g = GENRE_BY_ID[id]; return g ? T(g.label) : ''; }
  function regionById(id) { for (var i = 0; i < REGIONS.length; i++) if (REGIONS[i].id === id) return REGIONS[i]; return null; }

  /* ------------------------------------------------------------------ Annuaire Radio Browser */
  var MIRRORS = [
    'https://de1.api.radio-browser.info',
    'https://nl1.api.radio-browser.info',
    'https://at1.api.radio-browser.info',
    'https://all.api.radio-browser.info'
  ];

  /** GET sur le premier miroir qui répond (tableau JSON) */
  function apiGet(path) {
    var i = 0;
    function next(last) {
      if (i >= MIRRORS.length) return Promise.reject(last || new Error(T('ra_err_unreachable')));
      var m = MIRRORS[i++];
      return Net.json(m + path, { timeout: 15000 }).then(function (d) {
        if (!Array.isArray(d)) throw new Error(T('ra_err_unreachable'));
        return d;
      }).then(null, function (e) { return next(e); });
    }
    return next(null);
  }

  function str(v) { return v === null || v === undefined ? '' : String(v); }

  function parse(arr) {
    var out = [];
    (arr || []).forEach(function (o) {
      if (!o || typeof o !== 'object') return;
      var url = str(o.url_resolved).trim();
      if (!url) url = str(o.url).trim();
      if (url.indexOf('http') !== 0) return;
      var name = str(o.name).trim().replace(/\s+/g, ' ');
      if (!name) return;
      var logo = str(o.favicon).trim();
      var tags = str(o.tags).split(',').map(function (t) { return t.trim(); }).filter(function (t) { return !!t; });
      var codec = str(o.codec).toUpperCase();
      var bitrate = parseInt(o.bitrate, 10) || 0;
      var q = [];
      if (codec.trim() && codec !== 'UNKNOWN') q.push(codec);
      if (bitrate > 0) q.push(bitrate + ' kb/s');
      out.push({
        id: str(o.stationuuid),
        name: name,
        url: url,
        logo: logo.indexOf('http') === 0 ? logo : null,
        tags: tags,
        country: str(o.countrycode),
        codec: codec,
        bitrate: bitrate,
        hls: parseInt(o.hls, 10) === 1,
        quality: q.join(' · '),
        genre: genreOf(tags, name)
      });
    });
    return out;
  }

  /** Radios d'une zone, les plus écoutées d'abord, sans doublons de nom. */
  function fetchStations(region) {
    var common = 'order=clickcount&reverse=true&hidebroken=true';
    var jobs;
    if (!region.countries.length) jobs = [apiGet('/json/stations/search?' + common + '&limit=400')];
    else jobs = region.countries.map(function (cc) {
      var lang = (cc === 'BE' || cc === 'CH') ? '&language=french' : '';
      return apiGet('/json/stations/search?countrycode=' + cc + lang + '&' + common + '&limit=' + (cc === 'FR' ? 500 : 200));
    });
    return Promise.all(jobs).then(function (arrs) {
      var seen = {}, list = [];
      arrs.forEach(function (a) {
        parse(a).forEach(function (s) {
          // même clé que l'appli Android ; noms sans lettres latines (arabe…) : clé sur le nom complet
          var k = s.name.toLowerCase().replace(/[^a-z0-9]/g, '') || ('#' + s.name.toLowerCase());
          if (seen[k]) return;
          seen[k] = true;
          list.push(s);
        });
      });
      return list;
    });
  }

  function fetchByIds(ids) {
    if (!ids.length) return Promise.resolve([]);
    return apiGet('/json/stations/byuuid?uuids=' + encodeURIComponent(ids.join(','))).then(parse);
  }

  /** Signale l'écoute à l'annuaire (classement des radios populaires), sans données personnelles. */
  function countClick(st) {
    if (!st || !st.id) return;
    Net.text(MIRRORS[0] + '/json/url/' + encodeURIComponent(st.id), { timeout: 15000 }).then(null, function () {});
  }

  /* ------------------------------------------------------------------ État gardé pendant la session (comme le ViewModel Android) */
  var FAV_STORE = 'radio_favorites';
  var V = {
    region: 'FRANCE',      // null = mes radios favorites
    genre: null,           // null = toutes les radios
    now: null,             // radio en cours d'écoute
    radios: {},            // id zone → { loading, stations, error }
    known: {},             // id radio → radio
    favState: null         // { loading, stations }
  };

  function favKeys() { var f = U.store.get(FAV_STORE, []); return Array.isArray(f) ? f : []; }
  function favKey(st) { return 'RADIO:' + st.id; }
  function isFav(st) { return !!st && favKeys().indexOf(favKey(st)) >= 0; }
  function favIds() {
    return favKeys().filter(function (k) { return String(k).indexOf('RADIO:') === 0; }).map(function (k) { return String(k).slice(6); });
  }
  function favCount() { return favIds().length; }

  function sortedFavs(ids) {
    var list = [];
    ids.forEach(function (id) { if (V.known[id]) list.push(V.known[id]); });
    list.sort(function (a, b) { var x = a.name.toLowerCase(), y = b.name.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; });
    return list;
  }

  /** Liste des radios favorites, complétée par l'annuaire pour celles pas encore chargées. */
  function refreshFavorites(done) {
    var ids = favIds();
    var missing = ids.filter(function (id) { return !V.known[id]; });
    if (!missing.length) { V.favState = { loading: false, stations: sortedFavs(ids) }; if (done) done(); return; }
    if (!V.favState) V.favState = { loading: true, stations: [] };
    fetchByIds(missing).then(function (list) {
      list.forEach(function (s) { V.known[s.id] = s; });
    }, function () {}).then(function () {
      V.favState = { loading: false, stations: sortedFavs(favIds()) };
      if (done) done();
    });
  }

  function ensureRegion(id, done) {
    var cur = V.radios[id];
    if (cur && (cur.loading || !cur.error)) { if (!cur.loading && done) done(); else if (cur.loading && done) cur.waiters.push(done); return; }
    var st = V.radios[id] = { loading: true, stations: [], error: null, waiters: done ? [done] : [] };
    fetchStations(regionById(id)).then(function (list) {
      list.forEach(function (s) { V.known[s.id] = s; });
      st.stations = list;
    }, function (e) {
      st.error = T('ra_err_directory');
    }).then(function () {
      st.loading = false;
      var w = st.waiters; st.waiters = [];
      w.forEach(function (f) { try { f(); } catch (e) {} });
    });
  }

  /* ------------------------------------------------------------------ Mise en page (1920 × 1080) */
  var M = 24, BAR_Y = 126, BAR_H = 84, INFO_Y = BAR_Y + BAR_H + 8, TOP = INFO_Y + 48, BOTTOM = 1080 - M;
  var COLH = BOTTOM - TOP;
  var L = 122 + M;                                 // place pour la barre d'icônes
  var GEN = { x: L, w: 440 };                      // comme Android : genres 230 dp, radios 390 dp
  var STA = { x: GEN.x + GEN.w + M, w: 760 };
  var NOW = { x: STA.x + STA.w + M };
  NOW.w = 1920 - M - NOW.x;
  var LIST_PAD = 12, LIST_TITLE = 0;              // pas de titre de colonne (comme Android)
  var LISTH = COLH - LIST_PAD * 2 - LIST_TITLE;
  var ALL_ID = '__all';
  var AUDIO_RECT = { x: 0, y: 0, w: 1, h: 1 };   // son seul : la zone vidéo reste cachée sous l'en-tête
  var EQ_BARS = 7, EQ_H = 64;

  function injectCss() {
    if (document.getElementById('css-radio')) return;
    var css = [
      '.ra-bar { position:absolute; left:' + L + 'px; right:' + M + 'px; top:' + BAR_Y + 'px; height:' + BAR_H + 'px; display:flex; align-items:center; gap:16px; }',
      '.ra-bar .ra-spacer { flex:1; }',
      '.ra-bar .tab .count.off { display:none; }',
      '.ra-info { position:absolute; left:' + (L + 8) + 'px; right:' + M + 'px; top:' + INFO_Y + 'px; height:40px; display:flex; align-items:center; color:var(--muted); font-size:26px; white-space:nowrap; overflow:hidden; }',
      '.ra-info .ra-count { margin-right:48px; }',
      '.ra-col { position:absolute; top:' + TOP + 'px; height:' + COLH + 'px; padding:' + LIST_PAD + 'px; }',
      '.ra-coltitle { height:' + LIST_TITLE + 'px; display:flex; align-items:center; gap:12px; padding:0 8px; font-size:22px; font-weight:700; color:var(--muted); text-transform:uppercase; letter-spacing:1px; }',
      '.ra-coltitle .ra-sub { color:var(--accent); text-transform:none; letter-spacing:0; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }',
      '.ra-msg { position:absolute; left:0; right:0; top:0; padding:80px 34px; text-align:center; color:var(--muted); font-size:26px; line-height:1.5; white-space:pre-line; }',
      '.ra-msg.danger { color:var(--danger); }',
      '.ra-msg .ra-heart { font-size:96px; color:var(--accent); line-height:1.1; }',
      '.ra-msg .ra-big { font-size:30px; font-weight:700; color:#fff; margin:8px 0 10px; }',
      '.ra-logo { position:relative; overflow:hidden; display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg, var(--violet), #1a0b2e); color:var(--accent); font-weight:800; flex:0 0 auto; }',
      '.ra-logo img { position:absolute; left:0; top:0; width:100%; height:100%; object-fit:cover; background:#fff; }',
      '.ra-row .ra-name { font-size:26px; font-weight:500; }',
      '.ra-row.focused .ra-name, .ra-row.selected .ra-name { font-weight:700; }',
      '.ra-row .ra-meta { font-size:19px; margin-top:2px; }',
      '.ra-row .ra-mark { font-size:28px; font-weight:700; color:var(--accent); flex:0 0 auto; }',
      '.ra-row.focused .ra-mark { color:var(--on-accent); }',
      '.ra-now { position:absolute; left:' + NOW.x + 'px; top:' + TOP + 'px; width:' + NOW.w + 'px; height:' + COLH + 'px; padding:30px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; }',
      '.ra-now > * + * { margin-top:20px; }',
      '.ra-now .ra-badge { width:128px; height:128px; border-radius:50%; background:rgba(26,11,46,.85); border:6px solid var(--accent); color:var(--accent); display:flex; align-items:center; justify-content:center; font-size:56px; }',
      '.ra-now .ra-ring { padding:10px; border:5px solid var(--violet-light); border-radius:52px; }',
      '.ra-now .ra-ring.on { border-color:var(--accent); }',
      '.ra-now .ra-title { font-size:40px; font-weight:800; color:var(--accent); line-height:1.25; max-height:100px; overflow:hidden; max-width:100%; }',
      '.ra-now .ra-hint { font-size:26px; color:var(--muted); }',
      '.ra-now .ra-chip { font-size:26px; padding:8px 24px; }',
      '.ra-now .ra-err { color:var(--danger); font-size:26px; line-height:1.4; white-space:pre-line; }',
      '.ra-eq { height:' + EQ_H + 'px; display:flex; align-items:flex-end; gap:9px; }',
      '.ra-eq > div { width:14px; border-radius:5px; background:var(--accent); transition:height .2s; }',
      '.ra-eq > div.alt { background:var(--violet-light); }',
      /* ---- comme Android ---- */
      '.ra-coltitle { display:none; }',
      '.ra-bar .tab { font-size:32px; padding:16px 30px; }',
      '.ra-bar .btn { font-size:32px; padding:18px 34px; }',
      '.ra-gen .row-item { height:88px; }',
      /* lignes de radio : simples, dorées au focus, violettes pour la radio en écoute */
      '.ra-screen .ra-row, body.lp-diamond .ra-screen .ra-row { height:112px; border:0 !important; border-radius:16px; background:transparent !important; box-shadow:none !important; padding:12px 16px !important; }',
      '.ra-screen .ra-row:after, .ra-screen .ra-row:before { display:none !important; }',
      '.ra-screen .ra-row.selected, body.lp-diamond .ra-screen .ra-row.selected { background:#4a1f73 !important; }',
      '.ra-screen .ra-row.focused, body.lp-diamond .ra-screen .ra-row.focused { background:var(--accent) !important; color:var(--on-accent); }',
      '.ra-screen .ra-row.focused .ra-meta.muted { color:rgba(26,11,46,.75); }',
      '.ra-row .ra-name { font-size:30px; }',
      '.ra-row .ra-meta { font-size:23px; margin-top:8px; }',
      '.ra-row .ra-logo { margin-right:12px; }'
    ].join('\n');
    document.head.appendChild(el('style#css-radio', { text: css }));
  }

  /* ------------------------------------------------------------------ Éléments d'interface */
  function initials(name) { return (name || '♪').slice(0, 2).toUpperCase(); }

  function stationLogo(st, size) {
    var box = el('div.ra-logo', { style: { width: size + 'px', height: size + 'px', borderRadius: Math.round(size / 6) + 'px', fontSize: Math.round(size / 3) + 'px' } },
      [st ? initials(st.name) : '♪']);
    if (st && st.logo) box.appendChild(el('img', { src: st.logo, alt: '', onerror: function () { if (this.parentNode) this.parentNode.removeChild(this); } }));
    return box;
  }

  function metaLine(st) {
    return [genreLabel(st.genre), st.quality].filter(function (x) { return !!x; }).join('  ·  ');
  }

  function makeTab(icon, label, onSelect) {
    var count = el('span.count.off');
    var t = el('div.tab.focusable', null, [el('span', { text: icon }), el('span', { text: label }), count]);
    t.addEventListener('select', onSelect);
    t._count = count;
    return t;
  }
  function setTab(t, selected, n) {
    if (selected) t.classList.add('selected'); else t.classList.remove('selected');
    if (n === null || n === undefined) t._count.classList.add('off');
    else { t._count.textContent = String(n); t._count.classList.remove('off'); }
  }

  /* ------------------------------------------------------------------ Écran */
  var S = null;

  function render(params) {
    injectCss();
    if (S) cleanup(S);
    params = params || {};
    if (params.region !== undefined) {
      V.region = params.region === null || params.region === 'favorites' ? null : (regionById(params.region) ? params.region : V.region);
      V.genre = null;
    }
    var s = S = { alive: true, pstate: 'idle', err: null, token: 0, eqTimer: null, stations: [], all: [], byGenre: {}, pendingFocus: true };

    var root = el('div.ra-screen', { style: { position: 'absolute', left: '0', top: '0', right: '0', bottom: '0' } });
    root.appendChild(UI.header(T('ra_title')));
    root.appendChild(window.LPRail('radio'));
    root.classList.add('lp-dark');

    /* --- barre du haut : zones + lecture / pause */
    s.favTab = makeTab('★', T('ra_favorites'), function () { selectRegion(null); });
    s.regionTabs = REGIONS.map(function (r) {
      var t = makeTab(r.icon, T(r.label), function () { selectRegion(r.id); });
      t._region = r.id;
      return t;
    });
    s.action = UI.button(T('ra_listen'), '▶', { primary: true, onSelect: actionPressed });
    s.actionIc = s.action.querySelector('.ic');
    s.actionT = s.action.querySelector('.t');
    var barKids = [s.favTab].concat(s.regionTabs).concat([el('div.ra-spacer'), s.action]);
    root.appendChild(el('div.ra-bar', null, barKids));

    s.count = el('span.ra-count');
    root.appendChild(el('div.ra-info', null, [s.count, el('span', { text: T('ra_help') })]));

    /* --- colonne 1 : genres */
    s.genList = new UI.VList({
      height: LISTH, rowH: 104, items: [],
      idOf: function (g) { return g.id; },
      render: function (g, i, st) { return UI.categoryRow(g.name, g.count, st); },
      onFocus: function (g) { selectGenre(g.id); },
      onSelect: function (g) { selectGenre(g.id); if (s.stations.length) Nav.focus(s.staList); }
    });
    root.appendChild(el('div.panel.ra-col.ra-gen', { style: { left: GEN.x + 'px', width: GEN.w + 'px' } }, [
      el('div.ra-coltitle', { text: T('ra_genres') }), s.genList.el
    ]));

    /* --- colonne 2 : radios */
    s.staList = new UI.VList({
      height: LISTH, rowH: 124, items: [],
      idOf: function (st) { return st.id; },
      render: stationRow,
      empty: emptyStations,
      onSelect: function (st) {
        if (!st) return;
        if (V.now && V.now.id === st.id && s.pstate === 'playing') Player.pause(); else play(st);
      },
      onLong: function (st) { toggleFav(st); }
    });
    s.staSub = el('span.ra-sub');
    root.appendChild(el('div.panel.ra-col', { style: { left: STA.x + 'px', width: STA.w + 'px' } }, [
      el('div.ra-coltitle', null, [el('span', { text: T('ra_stations') }), el('span', { text: '·' }), s.staSub]),
      s.staList.el
    ]));

    /* --- colonne 3 : en écoute */
    s.now = el('div.panel.ra-now');
    root.appendChild(s.now);
    s.root = root;

    // Données : favoris toujours rafraîchis (compteur), zone affichée chargée si besoin
    refreshFavorites(function () { if (s.alive) dataArrived(null); });
    if (V.region !== null) ensureRegion(V.region, function () { if (s.alive) dataArrived(V.region); });
    REGIONS.forEach(function (r) { if (r.id !== V.region && V.radios[r.id] && V.radios[r.id].loading) ensureRegion(r.id, function () { if (s.alive) dataArrived(r.id); }); });

    refresh(true);
    return root;
  }

  function stationRow(st, i, state) {
    var onAir = !!V.now && V.now.id === st.id;
    var fav = isFav(st);
    return el('div.row-item.ra-row' + (state.focused ? '.focused' : '') + (onAir ? '.selected' : ''), { style: { padding: '10px 16px' } }, [
      stationLogo(st, 84),
      el('div', { style: { flex: '1', minWidth: '0' } }, [
        el('div.ra-name.ellipsis', { text: st.name }),
        el('div.ra-meta.ellipsis.muted', { text: metaLine(st) })
      ]),
      onAir ? el('span.ra-mark', { text: '♪' }) : null,
      fav ? el('span.ra-mark', { text: '♥' }) : null
    ]);
  }

  function emptyStations() {
    var vs = viewState();
    if (!vs || vs.loading) return el('div.ra-msg', { style: { position: 'relative', height: '600px', padding: '0' } }, [window.LPLoader(T('ra_loading'), 'radio')]);
    if (vs.error) return el('div.ra-msg.danger', { text: vs.error });
    if (V.region === null) {
      return el('div.ra-msg', null, [
        el('div.ra-heart', { text: '♡' }),
        el('div.ra-big', { text: T('ra_no_favorites') }),
        el('div', { text: T('ra_no_favorites_hint'), style: { fontSize: '22px' } })
      ]);
    }
    return el('div.ra-msg', { text: T('ra_empty') });
  }

  function viewState() { return V.region === null ? V.favState : V.radios[V.region]; }

  /** Recalcule listes, onglets, compteur et panneau. resetStations : nouvelle liste (zone / genre changés). */
  function refresh(resetStations) {
    var s = S;
    if (!s) return;
    var vs = viewState();
    var all = (vs && !vs.loading && vs.stations) ? vs.stations : [];
    var byGenre = {};
    all.forEach(function (st) { (byGenre[st.genre] || (byGenre[st.genre] = [])).push(st); });
    if (V.genre !== null && !byGenre[V.genre]) V.genre = null;
    s.all = all; s.byGenre = byGenre;
    s.stations = V.genre === null ? all : byGenre[V.genre];

    // onglets
    setTab(s.favTab, V.region === null, favCount());
    s.regionTabs.forEach(function (t) {
      var r = V.radios[t._region];
      setTab(t, V.region === t._region, r && !r.loading && r.stations.length ? r.stations.length : null);
    });

    // compteur
    var region = V.region === null ? null : regionById(V.region);
    if (region) s.count.textContent = T('ra_count_region', { n: all.length, region: T(region.label) });
    else s.count.textContent = T(all.length > 1 ? 'ra_favorite_count_other' : 'ra_favorite_count_one', { n: all.length });
    s.staSub.textContent = region ? T(region.label) : T('ra_favorites');

    // genres
    var gens = [{ id: ALL_ID, name: T('ra_all_stations'), count: all.length }];
    GENRES.forEach(function (g) { if (byGenre[g.id]) gens.push({ id: g.id, name: T(g.label), count: byGenre[g.id].length }); });
    var selId = V.genre === null ? ALL_ID : V.genre;
    s.genList.selectedId = selId;
    s.genList.setItems(gens, true);
    if (Nav.current !== s.genList) {
      for (var i = 0; i < gens.length; i++) if (gens[i].id === selId) { s.genList.setIndex(i); break; }
    }

    // radios
    s.staList.setItems(s.stations, !resetStations);
    if (resetStations) s.staList.setIndex(Math.max(0, indexOfNow()));

    updatePlayback();
  }

  function indexOfNow() {
    if (!V.now) return -1;
    for (var i = 0; i < S.stations.length; i++) if (S.stations[i].id === V.now.id) return i;
    return -1;
  }

  /** Données reçues de l'annuaire (zone id, ou null pour les favoris) */
  function dataArrived(id) {
    var s = S;
    if (!s) return;
    var shown = V.region === id;
    refresh(shown);
    if (shown && s.pendingFocus) {
      s.pendingFocus = false;
      if (s.stations.length && Nav.current !== s.staList) setTimeout(function () { if (s.alive && s.stations.length) Nav.focus(s.staList); }, 150);
    }
  }

  function selectRegion(id) {
    var s = S;
    V.genre = null;
    if (id === null) {
      V.region = null;
      s.pendingFocus = true;
      refresh(true);
      refreshFavorites(function () { if (s.alive && V.region === null) dataArrived(null); });
      return;
    }
    V.region = id;
    s.pendingFocus = true;
    refresh(true);
    ensureRegion(id, function () { if (s.alive && V.region === id) dataArrived(id); else if (s.alive) refresh(false); });
  }

  function selectGenre(id) {
    var g = id === ALL_ID ? null : id;
    if (g === V.genre) return;
    V.genre = g;
    refresh(true);
  }

  function toggleFav(st) {
    var s = S;
    if (!st) return;
    V.known[st.id] = st;
    var keys = favKeys(), k = favKey(st), i = keys.indexOf(k);
    if (i >= 0) keys.splice(i, 1); else keys.push(k);
    U.store.set(FAV_STORE, keys);
    UI.toast(T(i >= 0 ? 'ra_fav_removed' : 'ra_fav_added', { name: st.name }), 2000);
    refreshFavorites(function () { if (s.alive) refresh(false); });
  }

  /* ------------------------------------------------------------------ Lecture */
  function play(st) {
    var s = S;
    if (!st) return;
    V.now = st;
    s.err = null;
    var token = ++s.token;
    s.pstate = 'buffering';
    Player.setRect(AUDIO_RECT);
    Player.play(st.url, {
      onState: function (x) {
        if (!s.alive || token !== s.token) return;
        s.pstate = x;
        if (x === 'playing') s.err = null;
        updatePlayback();
      },
      onError: function () {
        if (!s.alive || token !== s.token) return;
        s.err = T('ra_error_not_responding');
        s.pstate = 'idle';
        updatePlayback();
      }
    }, { live: true });
    countClick(st);
    updatePlayback();
  }

  function listen() {
    var s = S;
    if (!V.now) return;
    if (s.pstate === 'idle' || s.err) play(V.now); else Player.resume();
  }

  function actionPressed() {
    var s = S;
    if (!s) return;
    if (!V.now) { App.go('live'); return; }
    if (s.pstate === 'playing' || s.pstate === 'buffering') Player.pause();
    else listen();
  }

  /** Bouton lecture/pause, liste (♪) et panneau « en écoute » */
  function updatePlayback() {
    var s = S;
    if (!s) return;
    var active = s.pstate === 'playing' || s.pstate === 'buffering';
    // Comme Android : pas de bouton tant qu'aucune radio n'est choisie (« TV en direct » est dans la barre d'icônes)
    var showAct = !!V.now;
    s.action.style.display = showAct ? '' : 'none';
    s.action.classList.toggle('focusable', showAct);
    if (!V.now) { s.actionIc.textContent = '▶'; s.actionT.textContent = T('ra_listen'); }
    else if (active) { s.actionIc.textContent = '❚❚'; s.actionT.textContent = T('ra_pause'); }
    else { s.actionIc.textContent = '▶'; s.actionT.textContent = T('ra_listen'); }
    s.staList.selectedId = V.now ? V.now.id : undefined;
    s.staList.redraw();
    renderNow();
  }

  function renderNow() {
    var s = S;
    var box = s.now, st = V.now;
    var playing = s.pstate === 'playing';
    box.innerHTML = '';
    stopEq();
    if (!st) {
      box.appendChild(el('div.ra-badge', { text: '▶' }));
      box.appendChild(el('div', { text: T('ra_choose'), style: { fontSize: '34px', fontWeight: '700' } }));
      box.appendChild(el('div.ra-hint', { text: T('ra_choose_hint') }));
      return;
    }
    box.appendChild(el('div.ra-ring' + (playing ? '.on' : ''), null, [stationLogo(st, 200)]));
    box.appendChild(el('div.ra-title', { text: (isFav(st) ? '♥ ' : '') + st.name }));
    var meta = metaLine(st);
    if (meta) box.appendChild(el('div.ra-hint', { text: meta }));
    var status = s.err ? T('ra_status_offline') : s.pstate === 'buffering' ? T('ra_status_connecting') : playing ? T('ra_status_live') : T('ra_status_paused');
    box.appendChild(el('span.chip.ra-chip' + (playing ? '.hl' : ''), { text: status }));
    if (s.err) { box.appendChild(el('div.ra-err', { text: s.err })); return; }
    var eq = el('div.ra-eq', null, []);
    s.eqBars = [];
    for (var i = 0; i < EQ_BARS; i++) {
      var b = el('div' + (i % 2 ? '.alt' : ''), { style: { height: Math.round(EQ_H * 0.15) + 'px' } });
      s.eqBars.push(b);
      eq.appendChild(b);
    }
    box.appendChild(eq);
    if (playing) startEq();
  }

  /** Petites barres qui bougent pendant l'écoute (boucle simple, comme sur Android). */
  function startEq() {
    var s = S;
    stopEq();
    s.eqTimer = setInterval(function () {
      if (!s.alive || !s.eqBars) return;
      s.eqBars.forEach(function (b) { b.style.height = Math.round(EQ_H * (0.2 + Math.random() * 0.8)) + 'px'; });
    }, 220);
  }
  function stopEq() { var s = S; if (s && s.eqTimer) { clearInterval(s.eqTimer); s.eqTimer = null; } }

  /** CH +/− : radio précédente / suivante de la liste affichée */
  function step(delta) {
    var s = S;
    var n = s.stations.length;
    if (!n) return;
    var base = indexOfNow();
    var i = base < 0 ? s.staList.index : ((base + delta) % n + n) % n;
    s.staList.setIndex(i);
    play(s.stations[i]);
  }

  /* ------------------------------------------------------------------ Cycle de vie */
  function cleanup(s) {
    s.alive = false;
    if (s.eqTimer) clearInterval(s.eqTimer);
    s.eqTimer = null;
  }

  App.register('radio', {
    render: render,

    firstFocus: function () { return S ? S.staList : null; },

    key: function (k) {
      var s = S;
      if (!s) return false;
      if (k === 'back') return false;                 // l'appli revient à l'écran précédent (leave arrête le son)
      if (k === 'playpause') {
        if (!V.now) return true;
        if (s.pstate === 'playing' || s.pstate === 'buffering') Player.pause(); else listen();
        return true;
      }
      if (k === 'play') { if (V.now && s.pstate !== 'playing' && s.pstate !== 'buffering') listen(); return true; }
      if (k === 'pause') { Player.pause(); return true; }
      if (k === 'stop') { if (s.pstate !== 'idle') { s.token++; Player.stop(); s.pstate = 'idle'; updatePlayback(); } return true; }
      if (k === 'chup' || k === 'chdown') { step(k === 'chup' ? -1 : 1); return true; }
      return false;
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
