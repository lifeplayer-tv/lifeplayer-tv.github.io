/* Life Player · écran « Replay » (rattrapage Xtream) : filtres en haut, chaînes avec replay,
   jours puis émissions passées, fiche de l'émission. OK sur une émission : lecture depuis le début.
   Compatible télés Samsung 2018+ (Chromium 56) : pas de ?. ni ??, pas d'async/await, pas de ...objet. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      rp_title: 'Replay',
      rp_loading_channels: 'Chargement des chaînes…',
      rp_m3u: 'Le replay n\'est pas disponible avec une liste M3U.\nIl faut un abonnement Xtream (serveur, identifiant et mot de passe) qui propose le replay.',
      rp_no_channels: 'Votre abonnement ne propose aucune chaîne en replay.',
      rp_my_favorites: 'Mes favoris',
      rp_all_channels: 'Toutes les chaînes',
      rp_watch_live: 'Voir en direct',
      rp_count_one: '{n} chaîne avec replay',
      rp_count_many: '{n} chaînes avec replay',
      rp_days_back_one: 'jusqu\'à {n} jour en arrière',
      rp_days_back_many: 'jusqu\'à {n} jours en arrière',
      rp_now: 'Maintenant {t}',
      rp_help: 'OK : regarder depuis le début   ·   Appui long : favori',
      rp_no_fav: 'Aucune chaîne replay\nen favori',
      rp_no_fav_help: 'Appui long sur OK sur une chaîne\npour l\'ajouter.',
      rp_choose_channel: 'Choisissez une chaîne avec OK\npour voir ses émissions en replay.',
      rp_loading: 'Chargement du replay…',
      rp_no_programs: 'Aucune émission en replay pour cette chaîne.',
      rp_days_one: 'Replay sur {n} jour',
      rp_days_many: 'Replay sur {n} jours',
      rp_pick_channel: 'Choisissez une chaîne',
      rp_hover: 'Survolez une émission pour voir sa fiche',
      rp_minutes: '{n} min',
      rp_no_desc: 'Pas de description pour cette émission.',
      rp_watch_from_start: 'OK : regarder depuis le début',
      rp_today: 'Aujourd\'hui',
      rp_yesterday: 'Hier',
      rp_weekdays: 'Dim,Lun,Mar,Mer,Jeu,Ven,Sam'
    },
    en: {
      rp_title: 'Replay',
      rp_loading_channels: 'Loading channels…',
      rp_m3u: 'Replay is not available with an M3U playlist.\nIt needs an Xtream subscription (server, username and password) that offers replay.',
      rp_no_channels: 'Your subscription doesn\'t include any replay channels.',
      rp_my_favorites: 'My favorites',
      rp_all_channels: 'All channels',
      rp_watch_live: 'Watch live',
      rp_count_one: '{n} channel with replay',
      rp_count_many: '{n} channels with replay',
      rp_days_back_one: 'up to {n} day back',
      rp_days_back_many: 'up to {n} days back',
      rp_now: 'Now {t}',
      rp_help: 'OK: watch from the start   ·   Long press: favorite',
      rp_no_fav: 'No favorite\nreplay channels',
      rp_no_fav_help: 'Long press OK on a channel\nto add it.',
      rp_choose_channel: 'Select a channel with OK\nto see its replay programs.',
      rp_loading: 'Loading replay…',
      rp_no_programs: 'No replay programs for this channel.',
      rp_days_one: 'Replay: {n} day',
      rp_days_many: 'Replay: {n} days',
      rp_pick_channel: 'Select a channel',
      rp_hover: 'Highlight a program to see its details',
      rp_minutes: '{n} min',
      rp_no_desc: 'No description for this program.',
      rp_watch_from_start: 'OK: watch from the start',
      rp_today: 'Today',
      rp_yesterday: 'Yesterday',
      rp_weekdays: 'Sun,Mon,Tue,Wed,Thu,Fri,Sat'
    }
  });

  /* ------------------------------------------------------------------ Fournisseur : replay Xtream */
  var DAY = 24 * 3600000;
  var cache = {};                 // id chaîne → { at, list }
  var memo = { chId: null };      // dernière chaîne choisie (comme vm.replayChannel sur Android)

  function normServer(s) {
    s = String(s || '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
    return s;
  }

  /** Source Xtream utilisable (un lien M3U get.php est converti), sinon null. */
  function xtreamSource(source) {
    var s = Api.resolve(source);
    return s && s.type === 'xtream' ? s : null;
  }

  /** Émissions passées regardables d'une chaîne (plus récentes d'abord), avec leur lien timeshift. */
  function replayFor(source, channel) {
    var src = xtreamSource(source);
    if (!src || !channel || !(channel.archive > 0)) return Promise.resolve([]);
    var c = cache[channel.id];
    if (c && Date.now() - c.at < 5 * 60000) return Promise.resolve(c.list);
    var server = normServer(src.server), user = String(src.user).trim(), pass = String(src.pass).trim();
    var url = server + '/player_api.php?username=' + encodeURIComponent(user) + '&password=' + encodeURIComponent(pass) +
      '&action=get_simple_data_table&stream_id=' + encodeURIComponent(channel.id);
    return Net.json(url, { timeout: 60000 }).then(function (r) {
      var listings = (r && r.epg_listings) || [];
      var now = Date.now(), from = now - channel.archive * DAY, out = [];
      for (var i = 0; i < listings.length; i++) {
        var e = listings[i];
        if (!e) continue;
        if (e.has_archive !== undefined && e.has_archive !== null && String(e.has_archive) === '0') continue;
        var start = Number(e.start_timestamp) * 1000;
        var endRaw = e.stop_timestamp ? e.stop_timestamp : e.end_timestamp;
        var end = Number(endRaw) * 1000;
        if (!start || !end || isNaN(start) || isNaN(end)) continue;
        if (end > now || start < from) continue;
        // Le serveur attend l'heure de début dans son propre fuseau : on reprend son texte « 2026-11-29 14:00:00 ».
        var raw = String(e.start || '');
        if (raw.length < 16) continue;
        var startTag = raw.substring(0, 10) + ':' + raw.substring(11, 13) + '-' + raw.substring(14, 16);
        var minutes = Math.max(1, Math.floor((end - start) / 60000));
        out.push({
          title: U.b64decode(e.title || ''),
          desc: U.b64decode(e.description || ''),
          start: start, end: end,
          url: server + '/timeshift/' + user + '/' + pass + '/' + minutes + '/' + startTag + '/' + channel.id + '.ts'
        });
      }
      out.sort(function (a, b) { return b.start - a.start; });
      cache[channel.id] = { at: Date.now(), list: out };
      return out;
    });
  }

  /* ------------------------------------------------------------------ Dates */
  function dayStart(ms) { var d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); }

  /** « Aujourd'hui », « Hier », sinon « Ven 27 ». */
  function dayLabel(day) {
    var diff = Math.round((dayStart(Date.now()) - day) / DAY);
    if (diff === 0) return T('rp_today');
    if (diff === 1) return T('rp_yesterday');
    var d = new Date(day);
    return T('rp_weekdays').split(',')[d.getDay()] + ' ' + d.getDate();
  }

  function plural(base, n) { return T(base + (n > 1 ? '_many' : '_one'), { n: n }); }

  /* ------------------------------------------------------------------ Mise en page (1920 × 1080) */
  var M = 24, BAR_TOP = 124, INFO_TOP = 232, TOP = 290, BOTTOM = 1080 - M;
  var COLH = BOTTOM - TOP;                          // 794
  var PAD = 12;
  var L = 122 + M;                                 // place pour la barre d'icônes
  var CHN = { x: L, w: 560 };
  var PRG = { x: CHN.x + CHN.w + M, w: 660 };      // comme Android : chaînes 300 dp, émissions 360 dp
  var DET = { x: PRG.x + PRG.w + M };               // 1272
  DET.w = 1920 - M - DET.x;                         // 624
  var DAYS_H = 84;
  var CHN_LISTH = COLH - PAD * 2;                   // 770
  var PRG_LISTH = COLH - PAD * 2 - DAYS_H - 10;     // 680

  function injectCss() {
    if (document.getElementById('css-replay')) return;
    var css = [
      '.rp-bar { position:absolute; left:' + L + 'px; right:' + M + 'px; top:' + BAR_TOP + 'px; height:92px; display:flex; align-items:center; }',
      '.rp-bar > * + * { margin-left:18px; }',
      '.rp-bar .rp-sp { flex:1; }',
      '.rp-info { position:absolute; left:' + (L + 6) + 'px; right:' + M + 'px; top:' + INFO_TOP + 'px; height:40px; line-height:40px; color:var(--muted); font-size:25px; white-space:pre; overflow:hidden; text-overflow:ellipsis; }',
      '.rp-col { position:absolute; top:' + TOP + 'px; height:' + COLH + 'px; padding:' + PAD + 'px; }',
      '.rp-empty { position:absolute; left:0; right:0; top:0; bottom:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:30px; white-space:pre-line; }',
      '.rp-empty .rp-heart { font-size:80px; color:var(--accent); line-height:1.1; }',
      '.rp-empty .rp-t1 { font-size:28px; font-weight:700; margin-top:10px; }',
      '.rp-empty .rp-t2 { font-size:22px; color:var(--muted); margin-top:10px; line-height:1.4; }',
      '.rp-msg { position:absolute; left:0; right:0; top:0; bottom:0; display:flex; align-items:center; justify-content:center; text-align:center; padding:40px; color:var(--muted); font-size:26px; line-height:1.5; white-space:pre-line; }',
      '.rp-msg.danger { color:var(--danger); }',
      '.rp-days { height:' + DAYS_H + 'px; margin-bottom:10px; white-space:nowrap; overflow:hidden; padding:6px 4px; }',
      '.rp-day { display:inline-block; vertical-align:middle; margin-right:8px; padding:12px 30px; border-radius:16px; font-size:30px; font-weight:500; border:3px solid transparent; color:#d9cfe6; }',
      '.rp-day.selected { background:#4a1f73; color:#fff; font-weight:800; }',
      '.rp-day.focused { background:linear-gradient(180deg, #f8e7b0 0%, #e2b85a 48%, #f2ad25 52%, #b07a22 100%); color:var(--on-accent); font-weight:800; border-color:#fff; }',
      '.rp-prow { display:flex; align-items:center; padding:0 18px; border-radius:12px; }',
      '.rp-prow .rp-time { flex:0 0 205px; color:var(--accent); font-size:24px; font-weight:700; }',
      '.rp-prow .rp-ptitle { flex:1; min-width:0; font-size:28px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.rp-prow.focused { background:var(--accent); color:var(--on-accent); }',
      /* lignes de chaîne comme Android : nom seul, plus grandes */
      '.rp-chans .row-item { height:88px; }',
      '.rp-chans .row-item > div > .ellipsis { font-size:30px; }',
      '.rp-chans .row-item .ctag { font-size:18px; padding:4px 8px; border-radius:6px; vertical-align:4px; margin-right:16px; }',
      '.rp-chans .row-item .num { font-size:26px; }',
      '.rp-bar .tab { font-size:32px; padding:16px 30px; }',
      '.rp-bar .btn { font-size:32px; padding:18px 34px; }',
      '.rp-prow.focused .rp-time { color:var(--on-accent); }',
      '.rp-prow.focused .rp-ptitle { font-weight:700; }',
      '.rp-det { position:absolute; left:' + DET.x + 'px; top:' + TOP + 'px; width:' + DET.w + 'px; height:' + COLH + 'px; padding:28px; }',
      '.rp-det .rp-ch { display:flex; align-items:center; margin-bottom:22px; }',
      '.rp-det .rp-ch .logo { width:120px; height:74px; flex:0 0 120px; border-radius:10px; background:#000; display:flex; align-items:center; justify-content:center; overflow:hidden; color:var(--muted); font-weight:800; margin-right:20px; }',
      '.rp-det .rp-ch .logo img { max-width:108px; max-height:66px; }',
      '.rp-det .rp-chname { font-size:30px; font-weight:800; }',
      '.rp-det .rp-chsub { font-size:21px; color:var(--muted); margin-top:4px; }',
      '.rp-det .rp-hint { position:absolute; left:28px; right:28px; top:150px; bottom:28px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; color:var(--muted); font-size:24px; }',
      '.rp-det .rp-badge { width:110px; height:110px; border-radius:50%; border:5px solid var(--accent); color:var(--accent); background:rgba(26,11,46,.85); display:flex; align-items:center; justify-content:center; font-size:48px; margin-bottom:22px; }',
      '.rp-det .rp-ttl { font-size:38px; font-weight:800; color:var(--accent); line-height:1.25; max-height:86px; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }',
      '.rp-det .rp-chips { margin-top:16px; }',
      '.rp-det .rp-chips .chip { margin-right:12px; font-size:24px; padding:6px 16px; }',
      '.rp-det .rp-hours { font-size:32px; font-weight:700; margin-top:16px; }',
      '.rp-det .rp-desc { font-size:26px; line-height:1.45; margin-top:16px; color:rgba(255,255,255,.9); max-height:300px; overflow:hidden; display:-webkit-box; -webkit-line-clamp:9; -webkit-box-orient:vertical; }',
      '.rp-det .rp-desc.none { color:var(--muted); }',
      '.rp-det .rp-go { position:absolute; left:28px; right:28px; bottom:26px; color:var(--accent); font-size:23px; font-weight:700; }'
    ].join('\n');
    document.head.appendChild(el('style#css-replay', { text: css }));
  }

  /* ------------------------------------------------------------------ Barre des jours (zone horizontale) */
  function DayBar(o) {
    var self = this;
    var root = el('div.rp-days');
    var items = [], index = 0, focused = false;
    this.el = root;

    function draw() {
      root.innerHTML = '';
      var cur = null;
      for (var i = 0; i < items.length; i++) {
        var d = el('span.rp-day' + (i === index ? (focused ? '.focused' : '.selected') : ''), { text: dayLabel(items[i]) });
        if (i === index) cur = d;
        root.appendChild(d);
      }
      if (cur) {
        var left = cur.offsetLeft - root.offsetLeft, w = root.clientWidth;
        if (left + cur.offsetWidth > root.scrollLeft + w) root.scrollLeft = left + cur.offsetWidth - w + 20;
        else if (left < root.scrollLeft) root.scrollLeft = Math.max(0, left - 20);
      }
    }
    this.setItems = function (list, i) { items = list || []; index = Math.max(0, Math.min(i || 0, items.length - 1)); root.scrollLeft = 0; draw(); };
    this.redraw = draw;
    Object.defineProperty(this, 'index', { get: function () { return index; } });
    this.rect = function () { return root.getBoundingClientRect(); };
    this.focus = function () { focused = true; draw(); };
    this.blur = function () { focused = false; draw(); };
    this.key = function (k) {
      if (!items.length) return false;
      if (k === 'left') { if (index <= 0) return false; index--; draw(); o.onChange(index); return true; }
      if (k === 'right') { if (index >= items.length - 1) return false; index++; draw(); o.onChange(index); return true; }
      if (k === 'enter') { if (o.onEnter) o.onEnter(index); return true; }
      return false;
    };
    Nav.register(self);
  }

  /* ------------------------------------------------------------------ Écran */
  var S = null;

  function render(params, entry) {
    injectCss();
    if (S) cleanup(S);
    var s = S = {
      alive: true, all: [], channels: [], onlyFav: false, selected: null, programs: null, progErr: null,
      days: [], dayIdx: 0, focusedProg: null, tok: 0, tick: null
    };
    var restore = (entry && entry.restore) || null;

    var root = el('div.rp-screen', { style: { position: 'absolute', left: '0', top: '0', right: '0', bottom: '0' } });
    root.appendChild(UI.header(T('rp_title')));
    root.appendChild(window.LPRail('replay'));
    root.classList.add('lp-dark');
    s.root = root;

    s.msg = el('div', { style: { position: 'absolute', left: '0', right: '0', top: '110px', bottom: '0' } });
    root.appendChild(s.msg);
    s.body = el('div', { style: { display: 'none' } });
    root.appendChild(s.body);

    if (!xtreamSource(App.state.source)) {
      s.msg.appendChild(el('div.rp-msg', { text: T('rp_m3u') }));
      return root;
    }
    s.msg.appendChild(window.LPLoader(T('rp_loading_channels'), 'replay'));
    buildBody(s);

    App.catalog('live').then(function (data) {
      if (!s.alive) return;
      loaded(s, data, restore);
    }, function (e) {
      if (!s.alive) return;
      s.msg.innerHTML = '';
      s.msg.appendChild(el('div.rp-msg.danger', { text: Net.friendly(e) }));
    });
    return root;
  }

  function buildBody(s) {
    /* --- barre du haut : filtres + direct */
    s.favTab = UI.tab('★', T('rp_my_favorites'), 0, false, function () { setFilter(true); });
    s.allTab = UI.tab('📺', T('rp_all_channels'), 0, true, function () { setFilter(false); });
    s.liveBtn = UI.button(T('rp_watch_live'), '▶', { primary: true, onSelect: watchLive });
    s.body.appendChild(el('div.rp-bar', null, [s.favTab, s.allTab, el('div.rp-sp'), s.liveBtn]));
    s.info = el('div.rp-info');
    s.body.appendChild(s.info);

    /* --- colonne 1 : chaînes avec replay */
    s.chanList = new UI.VList({
      height: CHN_LISTH, rowH: 104, items: [],
      idOf: function (c) { return c.id; },
      render: function (c, i, st) {
        return UI.channelRow(c, i, st, { fav: App.isFav(c) });
      },
      empty: function () {
        return el('div.rp-empty', null, [
          el('div.rp-heart', { text: '♡' }),
          el('div.rp-t1', { text: T('rp_no_fav') }),
          el('div.rp-t2', { text: T('rp_no_fav_help') })
        ]);
      },
      onSelect: function (c) { selectChannel(c, null); },
      onLong: function (c) { toggleFav(c); }
    });
    s.body.appendChild(el('div.panel.rp-col.rp-chans', { style: { left: CHN.x + 'px', width: CHN.w + 'px' } }, [s.chanList.el]));

    /* --- colonne 2 : jours + émissions */
    s.dayBar = new DayBar({
      onChange: function (i) { setDay(i); },
      onEnter: function () { if (s.progList.items.length) Nav.focus(s.progList); }
    });
    s.progList = new UI.VList({
      height: PRG_LISTH, rowH: 88, items: [],
      render: function (p, i, st) {
        return el('div.rp-prow' + (st.focused ? '.focused' : ''), null, [
          el('span.rp-time', { text: U.hhmm(p.start) + ' – ' + U.hhmm(p.end) }),
          el('span.rp-ptitle', { text: p.title || '—' })
        ]);
      },
      onFocus: function (p) { s.focusedProg = p; renderDetails(); },
      onSelect: function (p) { play(p); }
    });
    s.progMsg = el('div.rp-msg');
    s.progWrap = el('div', null, [s.dayBar.el, s.progList.el]);
    s.body.appendChild(el('div.panel.rp-col', { style: { left: PRG.x + 'px', width: PRG.w + 'px' } }, [s.progWrap, s.progMsg]));

    /* --- colonne 3 : fiche */
    s.det = el('div.panel.rp-det');
    s.body.appendChild(s.det);
  }

  /* ------------------------------------------------------------------ Données */
  function loaded(s, data, restore) {
    var items = (data && data.items) || [];
    s.all = items.filter(function (c) { return c.archive > 0; });
    if (!s.all.length) {
      s.msg.innerHTML = '';
      s.msg.appendChild(el('div.rp-msg', { text: T('rp_no_channels') }));
      return;
    }
    s.maxDays = 0;
    s.all.forEach(function (c) { if (c.archive > s.maxDays) s.maxDays = c.archive; });
    s.msg.style.display = 'none';
    s.body.style.display = 'block';

    s.onlyFav = !!(restore && restore.fav);
    applyFilter(restore ? restore.focusId : memo.chId);

    var selId = restore ? restore.chId : memo.chId;
    var sel = null;
    for (var i = 0; i < s.channels.length; i++) if (s.channels[i].id === selId) { sel = s.channels[i]; break; }
    renderProgCol();
    renderDetails();
    Nav.focus(s.chanList);

    if (sel) {
      selectChannel(sel, function () {
        if (!restore) return;
        if (restore.day) for (var d = 0; d < s.days.length; d++) if (s.days[d] === restore.day) { setDay(d); s.dayBar.setItems(s.days, d); break; }
        if (restore.progIdx >= 0 && restore.progIdx < s.progList.items.length) s.progList.setIndex(restore.progIdx);
        if (restore.focus === 'progs' && s.progList.items.length) Nav.focus(s.progList);
        else if (restore.focus === 'days' && s.days.length) Nav.focus(s.dayBar);
      });
    }

    s.tick = setInterval(function () {
      if (!s.alive || !s.root.isConnected) return;
      renderInfo();
    }, 30000);
  }

  function favCount() {
    var n = 0;
    S.all.forEach(function (c) { if (App.isFav(c)) n++; });
    return n;
  }

  /** Recalcule la liste visible (favoris d'abord, comme sur Android) en gardant la chaîne focusId en place. */
  function applyFilter(focusId) {
    var s = S;
    var favs = [], others = [];
    s.all.forEach(function (c) { (App.isFav(c) ? favs : others).push(c); });
    s.channels = s.onlyFav ? favs : favs.concat(others);
    s.chanList.setItems(s.channels);
    if (focusId !== undefined && focusId !== null) {
      for (var i = 0; i < s.channels.length; i++) if (s.channels[i].id === focusId) { s.chanList.setIndex(i); break; }
    }
    // chaîne choisie absente du filtre : plus de sélection (comme Android)
    if (s.selected && s.channels.indexOf(s.selected) < 0) {
      s.selected = null; s.programs = null; s.progErr = null; s.focusedProg = null; s.tok++;
      s.chanList.selectedId = undefined;
      renderProgCol(); renderDetails();
    }
    s.chanList.redraw();
    updateTabs();
    renderInfo();
  }

  function updateTabs() {
    var s = S;
    s.favTab.classList.toggle('selected', s.onlyFav);
    s.allTab.classList.toggle('selected', !s.onlyFav);
    var fc = s.favTab.querySelector('.count'), ac = s.allTab.querySelector('.count');
    if (fc) fc.textContent = String(favCount());
    if (ac) ac.textContent = String(s.all.length);
  }

  function renderInfo() {
    var s = S;
    if (!s || !s.info) return;
    s.info.textContent = plural('rp_count', s.channels.length) + '  ·  ' + plural('rp_days_back', s.maxDays) + '  ·  ' +
      T('rp_now', { t: U.hhmm(Date.now()) }) + '      ' + T('rp_help');
  }

  function setFilter(onlyFav) {
    var s = S;
    if (s.onlyFav === onlyFav) return;
    s.onlyFav = onlyFav;
    var cur = s.chanList.item();
    applyFilter(cur ? cur.id : null);
  }

  function toggleFav(c) {
    var s = S;
    if (!c) return;
    App.toggleFav(c);
    applyFilter(c.id);
    if (s.selected) renderDetails();
  }

  /* ------------------------------------------------------------------ Chaîne choisie → émissions */
  function selectChannel(ch, after) {
    var s = S;
    if (!ch) return;
    if (s.selected === ch && s.programs && !s.progErr) { if (s.progList.items.length) Nav.focus(s.dayBar); return; }
    s.selected = ch;
    memo.chId = ch.id;
    s.chanList.selectedId = ch.id;
    s.chanList.redraw();
    s.programs = null; s.progErr = null; s.days = []; s.dayIdx = 0; s.focusedProg = null;
    renderProgCol();
    renderDetails();
    var tok = ++s.tok;
    replayFor(App.state.source, ch).then(function (list) {
      if (!s.alive || tok !== s.tok) return;
      s.programs = list;
      var seen = {}, days = [];
      list.forEach(function (p) { var d = dayStart(p.start); if (!seen[d]) { seen[d] = []; days.push(d); } seen[d].push(p); });
      days.sort(function (a, b) { return b - a; });
      s.byDay = seen;
      s.days = days;
      s.dayBar.setItems(days, 0);
      setDay(0);
      renderProgCol();
      if (after) after();
    }, function (e) {
      if (!s.alive || tok !== s.tok) return;
      s.programs = [];
      s.progErr = Net.friendly(e);
      renderProgCol();
    });
  }

  function setDay(i) {
    var s = S;
    s.dayIdx = i;
    var d = s.days[i];
    s.progList.setItems(d !== undefined ? (s.byDay[d] || []) : []);
    s.focusedProg = null;
    renderDetails();
  }

  function renderProgCol() {
    var s = S;
    var text = null, danger = false;
    if (!s.selected) text = T('rp_choose_channel');
    else if (s.programs === null) text = T('rp_loading');
    else if (s.progErr) { text = s.progErr; danger = true; }
    else if (!s.programs.length) text = T('rp_no_programs');
    if (text) {
      s.progMsg.textContent = text;
      s.progMsg.className = 'rp-msg' + (danger ? ' danger' : '');
      s.progMsg.style.display = '';
      s.progWrap.style.display = 'none';
      if (Nav.current === s.progList || Nav.current === s.dayBar) Nav.focus(s.chanList);
    } else {
      s.progMsg.style.display = 'none';
      s.progWrap.style.display = '';
      s.dayBar.redraw();
    }
  }

  /* ------------------------------------------------------------------ Fiche */
  function renderDetails() {
    var s = S;
    var box = s.det, ch = s.selected, p = s.focusedProg;
    box.innerHTML = '';
    if (ch) {
      box.appendChild(el('div.rp-ch', null, [
        el('div.logo', null, [ch.logo ? el('img', { src: ch.logo, onerror: function () { this.remove(); } }) : (ch.name || '?').slice(0, 2).toUpperCase()]),
        el('div', { style: { flex: '1', minWidth: '0' } }, [
          el('div.rp-chname.ellipsis', { text: U.splitTitle(ch.name).title }),
          el('div.rp-chsub', { text: plural('rp_days', ch.archive) })
        ]),
        App.isFav(ch) ? el('span.accent', { text: '★', style: { fontSize: '32px', marginLeft: '12px' } }) : null
      ]));
    }
    if (!p) {
      box.appendChild(el('div.rp-hint', { style: ch ? null : { top: '28px' } }, [
        el('div.rp-badge', { text: '▶' }),
        el('div', { text: ch ? T('rp_hover') : T('rp_pick_channel') })
      ]));
      return;
    }
    var mins = Math.max(1, Math.floor((p.end - p.start) / 60000));
    box.appendChild(el('div.rp-ttl', { text: p.title || '—' }));
    box.appendChild(el('div.rp-chips', null, [UI.chip(T('rp_minutes', { n: mins }), true), UI.chip(dayLabel(dayStart(p.start)))]));
    box.appendChild(el('div.rp-hours', { text: U.hhmm(p.start) + ' – ' + U.hhmm(p.end) }));
    box.appendChild(el('div.rp-desc' + (p.desc ? '' : '.none'), { text: p.desc || T('rp_no_desc') }));
    box.appendChild(el('div.rp-go', { text: T('rp_watch_from_start') }));
  }

  /* ------------------------------------------------------------------ Actions */
  function play(p) {
    var s = S;
    var ch = s.selected;
    if (!p || !ch) return;
    App.go('playback', { list: [{ title: U.splitTitle(ch.name).title + ' · ' + (p.title || ''), url: p.url, logo: ch.logo }], index: 0, live: false });
  }

  function watchLive() {
    var s = S;
    if (s.selected) App.state.liveSel = { cat: '__all', id: s.selected.id };
    App.go('live', {}, true);
  }

  /* ------------------------------------------------------------------ Cycle de vie */
  function cleanup(s) {
    s.alive = false;
    s.tok++;
    clearInterval(s.tick);
  }

  App.register('replay', {
    render: render,

    firstFocus: function () { return null; },

    key: function (k) {
      var s = S;
      if (!s || !s.alive) return false;
      if ((k === 'play' || k === 'playpause') && Nav.current === s.progList) { play(s.progList.item()); return true; }
      return false;
    },

    saveState: function () {
      var s = S;
      if (!s || !s.chanList) return null;
      var cur = s.chanList.item();
      var focus = Nav.current === s.progList ? 'progs' : Nav.current === s.dayBar ? 'days' : 'channels';
      return {
        fav: s.onlyFav,
        focusId: cur ? cur.id : null,
        chId: s.selected ? s.selected.id : null,
        day: s.days[s.dayIdx] || null,
        progIdx: s.progList ? s.progList.index : -1,
        focus: focus
      };
    },

    leave: function () {
      if (!S) return;
      cleanup(S);
      S = null;
    }
  });
})();
