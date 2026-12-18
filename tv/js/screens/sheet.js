/* Life Player · fiche d'un film ou d'une série (façon appli de streaming).
   Fond flou, affiche, titre, infos, résumé, boutons ; pour les séries : saisons + épisodes. */
(function () {
  'use strict';
  var el = U.el;
  var LAST_KEY = 'last_episode';   // même clé que playback.js : { 'series:id': idÉpisode }

  I18N.add({
    fr: {
      sh_play: 'Lecture',
      sh_play_ep: 'Lecture {ep}',
      sh_continue: 'Reprendre {ep}',
      sh_fav: 'Ajouter aux favoris', sh_fav_on: 'Retirer des favoris', sh_director_l: 'Réalisation', sh_cast_l: 'Avec', sh_same: 'Dans la même catégorie',
      sh_age_all: 'Tous publics', sh_aud_l: 'Public visé', sh_aud_all: 'tous publics', sh_aud_min: '{n} ans et plus',
      sh_w_violence: 'violence', sh_w_fear: 'peur', sh_w_sex: 'sexe', sh_w_nudity: 'nudité', sh_w_language: 'langage grossier',
      sh_w_drugs: 'drogues ou alcool', sh_w_discrimination: 'discrimination', sh_w_themes: 'thèmes sensibles',
      sh_seasons1: '1 saison', sh_seasonsN: '{n} saisons',
      sh_season: 'Saison {n}',
      sh_episode: 'Épisode {n}',
      sh_episodes: '{n} épisodes',
      sh_no_episodes: 'Aucun épisode disponible pour cette série.',
      sh_no_plot: 'Aucun résumé disponible.',
      sh_director: 'Réalisation : {v}',
      sh_cast: 'Avec : {v}',
      sh_min: '{n} min',
      sh_hm: '{h} h {m} min',
      sh_no_url: 'Lien de lecture indisponible.',
      sh_last_seen: 'Dernier vu',
      sh_error: 'Impossible de charger la fiche : {e}'
    },
    en: {
      sh_play: 'Play',
      sh_play_ep: 'Play {ep}',
      sh_continue: 'Resume {ep}',
      sh_fav: 'Add to favorites', sh_fav_on: 'Remove from favorites', sh_director_l: 'Director', sh_cast_l: 'Cast', sh_same: 'In the same category',
      sh_age_all: 'All ages', sh_aud_l: 'Audience', sh_aud_all: 'all ages', sh_aud_min: '{n} and over',
      sh_w_violence: 'violence', sh_w_fear: 'fear', sh_w_sex: 'sex', sh_w_nudity: 'nudity', sh_w_language: 'coarse language',
      sh_w_drugs: 'drugs or alcohol', sh_w_discrimination: 'discrimination', sh_w_themes: 'sensitive themes',
      sh_seasons1: '1 season', sh_seasonsN: '{n} seasons',
      sh_season: 'Season {n}',
      sh_episode: 'Episode {n}',
      sh_episodes: '{n} episodes',
      sh_no_episodes: 'No episode available for this series.',
      sh_no_plot: 'No synopsis available.',
      sh_director: 'Director: {v}',
      sh_cast: 'Cast: {v}',
      sh_min: '{n} min',
      sh_hm: '{h} h {m}',
      sh_no_url: 'Playback link unavailable.',
      sh_last_seen: 'Last watched',
      sh_error: 'Could not load the details: {e}'
    }
  });

  function injectCss() {
    if (document.getElementById('css-sheet')) return;
    var s = document.createElement('style');
    s.id = 'css-sheet';
    s.textContent = [
      '.sh { position:absolute; inset:0; background:var(--bg); overflow:hidden; }',
      '.sh-bg { position:absolute; left:-60px; top:-60px; right:-60px; bottom:-60px; background:#000 center/cover no-repeat; filter:blur(26px) brightness(.45); }',
      '.sh-shade { position:absolute; inset:0; background:linear-gradient(90deg, rgba(11,6,18,.96) 0%, rgba(11,6,18,.78) 45%, rgba(11,6,18,.45) 100%); }',
      '.sh-shade2 { position:absolute; inset:0; background:linear-gradient(0deg, rgba(11,6,18,.95) 0%, transparent 55%); }',
      '.sh-poster { position:absolute; left:90px; top:110px; width:360px; height:540px; border-radius:18px; background:#0b0e14 center/cover no-repeat;',
      '  border:2px solid rgba(139,92,199,.6); box-shadow:0 24px 60px rgba(0,0,0,.75); display:flex; align-items:center; justify-content:center; color:var(--muted); font-size:80px; font-weight:800; }',
      '.sh-info { position:absolute; left:520px; right:90px; top:110px; }',
      '.sh-title { font-size:64px; font-weight:800; color:var(--accent); line-height:1.12; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; text-shadow:0 3px 12px rgba(0,0,0,.6); }',
      '.sh-chips { margin-top:22px; display:flex; flex-wrap:wrap; gap:14px; min-height:40px; }',
      '.sh-chips .chip { background:rgba(74,31,115,.85); }',
      '.sh-chips .chip.hl { background:var(--accent); }',
      '.sh-chips .chip.age { color:#fff; font-weight:800; box-shadow:inset 0 0 0 2px rgba(255,255,255,.4); }',
      '.sh-chips .chip.a0 { background:#2e7d32; } .sh-chips .chip.a10 { background:#9e7a10; } .sh-chips .chip.a12 { background:#d96f12; }',
      '.sh-chips .chip.a16 { background:#c4441a; } .sh-chips .chip.a18 { background:#b71c1c; }',
      '.sh-plot { margin-top:26px; font-size:28px; line-height:1.45; max-width:1250px; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:6; overflow:hidden; max-height:244px; }',
      '.sh-meta { margin-top:14px; font-size:24px; color:var(--muted); max-width:1250px; }',
      '.sh-btns { margin-top:36px; display:flex; gap:24px; flex-shrink:0; }',
      '.sh-btns .btn { flex-shrink:0; }',
      '.sh-meta { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      /* séries : partie haute plus compacte pour laisser la place aux épisodes */
      '.sh.series .sh-poster { left:90px; top:56px; width:260px; height:390px; font-size:60px; }',
      '.sh.series .sh-info { left:400px; top:56px; }',
      '.sh.series .sh-title { font-size:54px; -webkit-line-clamp:1; }',
      /* titre long : sur deux lignes, plus petit, résumé raccourci (rien n'est coupé) */
      '.sh.long .sh-title { font-size:50px; }',
      '.sh.series.long .sh-title { font-size:44px; line-height:1.15; -webkit-line-clamp:2; }',
      '.sh.series.long .sh-plot { -webkit-line-clamp:2; max-height:76px; }',
      '.sh.series .sh-chips { margin-top:16px; flex-wrap:nowrap; overflow:hidden; height:40px; }',
      '.sh.series .sh-plot { margin-top:18px; font-size:26px; -webkit-line-clamp:3; max-height:114px; }',
      '.sh.series .sh-meta { margin-top:8px; font-size:22px; }',
      '.sh.series .sh-btns { margin-top:24px; }',
      '.sh-seasons { position:absolute; left:76px; top:500px; }',
      '.sh-seasons .tab { position:absolute; justify-content:center; width:220px; padding:14px 10px; }',
      '.sh-eps { position:absolute; left:76px; top:604px; }',
      '.sh-eps-msg { position:absolute; left:90px; right:90px; top:640px; height:300px; }',
      '.sh-ep { width:384px; border-radius:16px; background:rgba(26,16,41,.92); border:4px solid transparent; overflow:hidden; transition:transform .12s; }',
      '.sh-ep.focused { border-color:var(--accent); background:var(--focus-bg); transform:scale(1.05); }',
      '.sh-ep-img { width:376px; height:212px; background:#0b0e14 center/cover no-repeat; display:flex; align-items:center; justify-content:center; color:var(--muted); font-size:56px; font-weight:800; position:relative; }',
      '.sh-ep-img .last { position:absolute; left:10px; top:10px; background:var(--accent); color:var(--on-accent); border-radius:8px; padding:2px 10px; font-size:20px; font-weight:700; }',
      '.sh-ep-img .dur { position:absolute; right:10px; bottom:10px; background:rgba(0,0,0,.75); border-radius:8px; padding:2px 10px; font-size:20px; color:#fff; }',
      '.sh-ep-t { padding:12px 14px 4px; font-size:24px; font-weight:700; }',
      '.sh-ep.focused .sh-ep-t { color:var(--accent); }',
      '.sh-ep-p { padding:0 14px 12px; font-size:19px; line-height:1.35; color:var(--muted); height:62px; overflow:hidden; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; }',
      /* ---- Mise en page Android : en-tête, affiche à gauche, puces, Réalisation / Avec, résumé, boutons, même catégorie ---- */
      '.sh .header { position:relative; z-index:3; }',
      '.sh-bg { filter:blur(6px) brightness(.5); }',
      '.sh-shade { background:linear-gradient(90deg, rgba(11,6,18,.97) 0%, rgba(11,6,18,.85) 35%, rgba(11,6,18,.35) 75%, rgba(11,6,18,.25) 100%); }',
      '.sh-poster { left:57px; top:126px; width:348px; height:522px; border:3px solid rgba(226,184,90,.55); border-radius:16px; }',
      '.sh-pfav { position:absolute; right:12px; top:12px; width:52px; height:52px; border-radius:10px; background:rgba(20,14,26,.85); color:#fff; font-size:30px; display:flex; align-items:center; justify-content:center; line-height:1; }',
      '.sh-pfav.on { color:var(--accent); }',
      '.sh-info { left:457px; right:60px; top:130px; }',
      '.sh-title { font-size:62px; -webkit-line-clamp:1; white-space:nowrap; text-overflow:ellipsis; display:block; }',
      '.sh-chips { margin-top:22px; gap:16px; flex-wrap:nowrap; overflow:hidden; }',
      '.sh-chips .chip { font-size:30px; font-weight:700; padding:10px 22px; border-radius:12px; background:rgba(74,31,115,.92); white-space:nowrap; }',
      '.sh-chips .chip.hl { background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); color:#1a0b2e; }',
      '.sh-meta { margin-top:22px; font-size:30px; color:#fff; }',
      '.sh-meta .k { color:var(--accent); font-weight:700; margin-right:18px; }',
      '.sh-plot { margin-top:24px; font-size:31px; line-height:1.45; -webkit-line-clamp:2; max-height:92px; color:#f4f1f6; max-width:1400px; }',
      '.sh-btns { margin-top:30px; gap:22px; }',
      '.sh-btns .btn { padding:22px 44px; font-size:34px; border-radius:18px; }',
      '.sh-btns .btn.primary .ic, .sh-btns .btn.focused:first-child .ic { width:52px; height:52px; border-radius:50%; background:#2a1a40; color:#e2b85a; display:inline-flex; align-items:center; justify-content:center; font-size:24px; padding-left:4px; }',
      '.sh-btns .btn .ic { color:var(--accent); }',
      '.sh-same { position:absolute; left:41px; top:676px; }',
      '.sh-same-t { margin-left:16px; font-size:32px; font-weight:800; color:var(--accent); }',
      '.sh-mini { position:relative; width:192px; height:285px; border-radius:14px; background:#0b0e14 center/cover no-repeat; border:3px solid rgba(217,211,226,.25); box-shadow:0 10px 24px rgba(0,0,0,.6); transition:transform .12s; }',
      '.sh-mini.focused { border-color:var(--accent); transform:scale(1.06); box-shadow:0 0 26px rgba(226,184,90,.4); }',
      '.sh-mini .rating { position:absolute; left:10px; top:10px; padding:4px 12px; border-radius:10px; background:rgba(20,14,26,.85); font-size:24px; font-weight:800; color:#fff; }',
      '.sh-mini .fav { position:absolute; right:10px; top:10px; width:46px; height:46px; border-radius:10px; background:rgba(20,14,26,.85); color:#fff; font-size:26px; display:flex; align-items:center; justify-content:center; }',
      '.sh-mini .fav.on { color:var(--accent); }',
      '.sh-mini .lang { position:absolute; left:10px; bottom:10px; padding:4px 10px; border-radius:10px; background:rgba(26,11,46,.92); border:2px solid rgba(226,184,90,.7); font-size:22px; font-weight:800; }',
      /* séries */
      '.sh.series .sh-poster { left:57px; top:123px; width:275px; height:405px; }',
      '.sh.series .sh-info { left:380px; top:126px; }',
      '.sh.series .sh-title { font-size:56px; }',
      '.sh.series .sh-chips { margin-top:16px; height:auto; }',
      '.sh.series .sh-meta { margin-top:16px; font-size:28px; }',
      '.sh.series .sh-plot { margin-top:16px; font-size:29px; -webkit-line-clamp:2; max-height:86px; }',
      '.sh.series .sh-btns { margin-top:22px; }',
      '.sh-seasons { left:43px; top:545px; }',
      '.sh-seasons .tab { width:200px; padding:14px 10px; font-size:32px; border-radius:16px; background:#4a1f73; border-color:#4a1f73; }',
      '.sh-eps { left:43px; top:660px; }',
      '.sh-ep { width:393px; background:rgba(26,16,41,.92); border:3px solid transparent; }',
      '.sh-ep-img { width:100%; height:220px; }',
      '.sh-ep-img .epn { position:absolute; left:12px; top:12px; padding:4px 12px; border-radius:8px; background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); color:#1a0b2e; font-size:26px; font-weight:800; padding:6px 14px; border-radius:10px; }',
      '.sh-ep-img .dur { font-size:24px; padding:8px 14px; border-radius:10px; background:rgba(20,14,26,.85); }',
      '.sh-ep-t { padding:16px 16px 14px; font-size:26px; line-height:1.4; height:104px; overflow:hidden; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; }',
      /* tailles exactes d'Android (x2) : titre, réalisation/acteurs, résumé, « Dans la même catégorie » */
      '.sh-title { font-size:56px; }',
      '.sh-meta { font-size:26px; }',
      '.sh-plot { font-size:30px; line-height:44px; max-height:88px; }',
      '.sh-same-t { font-size:30px; }',
      '.sh.series .sh-title { font-size:48px; }',
      '.sh.series .sh-meta { font-size:26px; }',
      '.sh.series .sh-plot { font-size:28px; line-height:42px; max-height:84px; }'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------------ Rangée horizontale virtuelle
     Zone de navigation : gauche / droite à l'intérieur, haut / bas rendus à Nav. */
  function HRow(o) {
    var root = el('div.hrow', { style: { position: 'relative', overflow: 'hidden', width: o.width + 'px', height: o.height + 'px' } });
    var items = [], index = 0, left = 0, focused = false;
    var step = o.itemW + o.gap, pad = o.pad || 0, inner = o.width - pad * 2;
    this.el = root;

    function draw() {
      var x = index * step;
      if (x < left) left = x;
      if (x + o.itemW > left + inner) left = x + o.itemW - inner;
      left = Math.max(0, left);
      root.innerHTML = '';
      var first = Math.max(0, Math.floor(left / step) - 1), last = Math.min(items.length - 1, Math.ceil((left + inner) / step));
      for (var i = first; i <= last; i++) {
        var c = o.render(items[i], i, { focused: focused && i === index, selected: o.isSelected ? o.isSelected(items[i], i) : false });
        c.style.position = 'absolute';
        c.style.left = (pad + i * step - left) + 'px';
        c.style.top = pad + 'px';
        root.appendChild(c);
      }
    }
    this.setItems = function (list, i) { items = list || []; index = Math.max(0, Math.min(i || 0, items.length - 1)); left = 0; draw(); };
    this.setIndex = function (i) { index = Math.max(0, Math.min(i, items.length - 1)); draw(); };
    this.item = function () { return items[index]; };
    this.redraw = draw;
    Object.defineProperty(this, 'index', { get: function () { return index; } });
    Object.defineProperty(this, 'length', { get: function () { return items.length; } });
    this.rect = function () {
      var r = root.getBoundingClientRect();
      var x = r.left + pad + index * step - left;
      return { left: x, right: x + o.itemW, top: r.top, bottom: r.bottom, width: o.itemW, height: r.height };
    };
    this.focus = function () { focused = true; draw(); if (o.onFocus && items[index]) o.onFocus(items[index], index); };
    this.blur = function () { focused = false; draw(); };
    this.key = function (k) {
      if (!items.length) return false;
      var old = index;
      if (k === 'right') { if (index >= items.length - 1) return false; index++; }
      else if (k === 'left') { if (index <= 0) return false; index--; }
      else if (k === 'enter') { if (o.onSelect) o.onSelect(items[index], index); return true; }
      else if (k === 'long') return true;
      else return false;
      if (old !== index) { draw(); if (o.onFocus) o.onFocus(items[index], index); }
      return true;
    };
    draw();
    Nav.register(this);
  }

  /* ------------------------------------------------------------------ Mise en forme */
  function fmtDur(v) {
    v = String(v || '').trim();
    if (!v || v === '0') return '';
    var mins = null;
    var m = v.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
    if (m) mins = Number(m[1]) * 60 + Number(m[2]);
    else if (/^\d+$/.test(v)) mins = Number(v) > 600 ? Math.round(Number(v) / 60) : Number(v);
    if (mins === null) return v;
    if (!mins) return '';
    if (mins >= 60) return T('sh_hm', { h: Math.floor(mins / 60), m: U.pad(mins % 60) });
    return T('sh_min', { n: mins });
  }

  function year(rel) {
    var m = String(rel || '').match(/(19|20)\d{2}/);
    return m ? m[0] : '';
  }

  function ratingText(r) {
    var n = Number(r);
    // Comme Android : « ★ 7,0 / 10 »
    if (!(n > 0)) return '';
    var s = n.toFixed(1);
    return '★ ' + (I18N.lang === 'fr' ? s.replace('.', ',') : s) + ' / 10';
  }

  function bgUrl(u) { return 'url("' + String(u).replace(/"/g, '%22') + '")'; }

  /** Titre d'épisode lisible : « Série - S01E03 - Titre » → « Titre » */
  function epTitle(ep) {
    var t = String(ep.title || '');
    var m = t.match(/S\d+\s*E\d+\s*[-–:·.]*\s*(.*)$/i);
    if (m) t = m[1];
    t = t.trim();
    return t || T('sh_episode', { n: ep.number });
  }
  function epCode(ep) { return 'S' + ep.season + 'E' + ep.number; }

  function lastEpisodeId(item) {
    var m = U.store.get(LAST_KEY, {}) || {};
    return m[App.favKey(item)] || null;
  }

  /* ------------------------------------------------------------------ Écran */
  var S = null;

  function setPlayLabel() {
    var t = S.playBtn.querySelector('.t');
    if (S.item.kind !== 'series') { t.textContent = T('sh_play'); return; }
    var ep = S.resumeEp || S.eps[0];
    if (!ep) { t.textContent = T('sh_play'); return; }
    t.textContent = T(S.resumeEp ? 'sh_continue' : 'sh_play_ep', { ep: epCode(ep) });
  }

  function setFavLabel() {
    var fav = App.isFav(S.item);
    S.favBtn.querySelector('.ic').textContent = fav ? '♥' : '♡';
    S.favBtn.querySelector('.t').textContent = T(fav ? 'sh_fav_on' : 'sh_fav');
    if (S.posterFav) { S.posterFav.textContent = fav ? '♥' : '♡'; S.posterFav.classList.toggle('on', fav); }
  }

  function playMovie() {
    var it = S.item;
    if (!it.url) { UI.toast(T('sh_no_url')); return; }
    // Dernier film : affiché en fond de la tuile « Films » de l'accueil
    if (window.LPLastVod) LPLastVod.save('movie', it.name, S.backdrop || it.logo);
    App.go('playback', { list: [{ title: U.splitTitle(it.name).title, url: it.url, logo: it.logo, item: it }], index: 0, live: false });
  }

  function playEpisode(ep) {
    var series = S.item, key = App.favKey(series);
    if (!ep || !ep.url) { UI.toast(T('sh_no_url')); return; }
    var list = S.eps.map(function (e) {
      var t = epTitle(e);
      return {
        title: series.name + ' · ' + epCode(e) + (t ? ' · ' + t : ''),
        url: e.url,
        logo: e.image || series.logo,
        item: { id: e.id, name: series.name + ' ' + epCode(e), kind: 'episode', seriesId: key, seriesCat: series.cat, season: e.season, number: e.number, logo: series.logo }
      };
    });
    // Dernière série : affichée en fond de la tuile « Séries » de l'accueil
    if (window.LPLastVod) LPLastVod.save('series', series.name, S.backdrop || series.logo);
    App.go('playback', { list: list, index: Math.max(0, S.eps.indexOf(ep)), live: false });
  }

  function onPlay() {
    if (S.item.kind !== 'series') { playMovie(); return; }
    if (!S.loaded) { UI.toast(T('loading'), 1500); return; }
    var ep = S.resumeEp || S.eps[0];
    if (!ep) { UI.toast(T('sh_no_episodes')); return; }
    playEpisode(ep);
  }

  function epsOfSeason(n) { return S.eps.filter(function (e) { return e.season === n; }); }

  function setSeason(n, epIndex) {
    S.season = n;
    S.seasonEps = epsOfSeason(n);
    S.seasonRow.redraw();
    S.epRow.setItems(S.seasonEps, epIndex || 0);
  }

  function epCard(ep, i, st) {
    // Comme Android : image, pastille dorée « E1 », durée en bas à droite, titre de l'épisode sur deux lignes
    var img = el('div.sh-ep-img', ep.image ? { style: { backgroundImage: bgUrl(ep.image) } } : { style: { backgroundImage: bgUrl(S.item.logo || '') } });
    img.appendChild(el('span.epn', { text: 'E' + ep.number }));
    var d = fmtDur(ep.duration);
    if (d) img.appendChild(el('span.dur', { text: d }));
    if (S.resumeEp === ep) img.appendChild(el('span.last', { text: T('sh_last_seen') }));
    return el('div.sh-ep' + (st.focused ? '.focused' : ''), null, [
      img,
      el('div.sh-ep-t', { text: String(ep.title || '').trim() || T('sh_episode', { n: ep.number }) })
    ]);
  }

  function seasonTab(n, i, st) {
    return el('div.tab' + (n === S.season ? '.selected' : '') + (st.focused ? '.focused' : ''), null, [
      el('span', { text: T('sh_season', { n: n }) })
    ]);
  }

  /** Âge conseillé → âge minimum en années (0 = tous publics), null si inconnu (même règle qu'Android). */
  function ageYears(raw) {
    var s = String(raw == null ? '' : raw).trim().toUpperCase();
    if (!s || s === 'NULL' || s === '0' || s === 'N/A' || s === 'NR' || s === 'NOT RATED') return null;
    var k = s.replace(/[\s-]/g, '');
    if (/^(G|U|TP|TOUSPUBLICS|ALL|TVY|TVG|TVY7|AL|FSK0)$/.test(k)) return 0;
    if (k === 'PG' || k === 'TVPG') return 10;
    if (k === 'PG13') return 13;
    if (k === 'TV14') return 14;
    if (k === 'R') return 17;
    if (/^(NC17|TVMA|X|XXX)$/.test(k)) return 18;
    if (s.indexOf('TOUS') >= 0 || s.indexOf('ALL AGES') >= 0) return 0;
    var m = s.match(/(\d{1,2})/);
    var n = m ? +m[1] : NaN;
    return n >= 0 && n <= 21 ? n : null;
  }
  function ageChip(min) {
    var cls = min <= 0 ? 'a0' : min < 12 ? 'a10' : min < 16 ? 'a12' : min < 18 ? 'a16' : 'a18';
    var c = UI.chip(min <= 0 ? T('sh_age_all') : min + '+');
    c.className += ' age ' + cls;
    return c;
  }

  // Public visé retrouvé sur Wikidata (gratuit, sans clé) par numéro TMDB : âge (France CNC, puis FSK, puis MPAA)
  // et avertissements de contenu (descripteurs des classifications) ramenés à 8 familles. Jamais chez le fournisseur IPTV.
  var AGE_CACHE = {}, AGE_KEYS = [];
  var WARN_ORDER = ['violence', 'fear', 'sex', 'nudity', 'language', 'drugs', 'discrimination', 'themes'];
  function warnFamily(label) {
    var s = String(label || '').toLowerCase();
    if (/discrimination|racism/.test(s)) return 'discrimination';
    if (/nudity|nudit|nudez|desnudo/.test(s)) return 'nudity';
    if (/sex/.test(s)) return 'sex';
    if (/drug|drog|alcohol|alcool|smoking|tobacco|tabac/.test(s)) return 'drugs';
    if (/language|profanity|langage|linguagem|lenguaje/.test(s)) return 'language';
    if (/fear|horror|horreur|frightening|corpse|scary|peur|medo|miedo/.test(s)) return 'fear';
    if (/viol[eêé]n|murder|aggression|gore|meurtre/.test(s)) return 'violence';
    if (/sensitive|suicide|self-harm/.test(s)) return 'themes';
    return null;
  }
  // Âge officiel chez TMDB (via le relais de lifeplayertv.com, la clé reste sur le serveur) : France d'abord, puis pays voisins.
  // null si TMDB ne répond pas ou n'a rien.
  var TMDB_ORDER = ['FR', 'BE', 'CH', 'DE', 'NL', 'GB', 'US', 'CA', 'ES', 'IT', 'BR'];
  function tmdbAudience(tmdb, series) {
    return Net.json('https://lifeplayertv.com/tv/tmdb/' + (series ? 'tv/' : 'movie/') + tmdb, { direct: true, timeout: 8000 }).then(function (r) {
      var by = {}, fam = {};
      ((r && r.results) || []).forEach(function (c) {
        var list = series ? [{ certification: c.rating, descriptors: c.descriptors }] : (c.release_dates || []);
        list.forEach(function (x) {
          var cert = String(x.certification || '').trim();
          var n = cert === '0' ? 0 : ageYears(cert);   // FSK « 0 » = tous publics chez TMDB
          if (n != null && !(c.iso_3166_1 in by)) by[c.iso_3166_1] = n;
          (x.descriptors || []).forEach(function (d) { var f = warnFamily(d); if (f) fam[f] = true; });
        });
      });
      var age = null;
      TMDB_ORDER.some(function (cc) { if (by[cc] != null) { age = by[cc]; return true; } return false; });
      if (age == null) Object.keys(by).some(function (cc) { age = by[cc]; return true; });
      return { age: age, fam: fam };
    }, function () { return null; });
  }

  // Wikidata : âges (France, Allemagne, États-Unis, puis Pays-Bas, Brésil, Russie) et avertissements de contenu.
  function wikidataAudience(tmdb, series) {
    var q = 'SELECT ?p ?l ?d WHERE { ?f wdt:' + (series ? 'P4983' : 'P4947') + ' "' + tmdb + '" . ' +
      '{ VALUES ?p { wdt:P2758 wdt:P1981 wdt:P1657 wdt:P2684 wdt:P3216 wdt:P2637 } ?f ?p ?r . ?r rdfs:label ?l . FILTER(lang(?l) = "fr" || lang(?l) = "en") } UNION ' +
      '{ VALUES ?ps { p:P2684 p:P3216 p:P3156 p:P3650 p:P1657 p:P2758 p:P1981 } ?f ?ps ?st . ?st pq:P7367 ?dv . ?dv rdfs:label ?d . FILTER(lang(?d) = "en") } } LIMIT 80';
    // Wikidata bloque l'identité « SMART-TV » des télés (erreur 429 « robot ») : on passe par le relais de lifeplayertv.com,
    // et seulement s'il ne répond pas, directement chez Wikidata avec l'en-tête Api-User-Agent.
    var qs = '?format=json&query=' + encodeURIComponent(q);
    return Net.json('https://lifeplayertv.com/tv/wd' + qs, { direct: true, timeout: 9000 }).then(null, function () {
      return Net.json('https://query.wikidata.org/sparql' + qs, { direct: true, timeout: 8000, headers: { 'Api-User-Agent': 'LifePlayer TV (https://lifeplayertv.com)' } });
    }).then(function (r) {
      var rows = (r && r.results && r.results.bindings) || [], by = {}, fam = {};
      rows.forEach(function (b) {
        var f = b.d && warnFamily(b.d.value);
        if (f) fam[f] = true;
        var p = String(b.p && b.p.value || '').split('/').pop(), l = b.l || {};
        if (!p || !l.value) return;
        (by[p] = by[p] || [])[l['xml:lang'] === 'fr' ? 'unshift' : 'push'](l.value);
      });
      var ages = [];
      ['P2758', 'P1981', 'P1657', 'P2684', 'P3216', 'P2637'].forEach(function (p) {
        (by[p] || []).some(function (v) { var n = ageYears(v); if (n != null) { ages.push(n); return true; } return false; });
      });
      return { ages: ages, fam: fam };
    }, function () { return null; });
  }

  /** Public visé : âge de TMDB (sinon Wikidata) + avertissements des deux. Échec réseau des deux = rien de gardé. */
  function lookupAge(tmdb, series) {
    var key = (series ? 's' : 'm') + tmdb;
    if (key in AGE_CACHE) return Promise.resolve(AGE_CACHE[key]);
    return Promise.all([tmdbAudience(tmdb, series), wikidataAudience(tmdb, series)]).then(function (two) {
      var t = two[0], w = two[1];
      if (!t && !w) throw new Error('audience');
      var ages = (t && t.age != null ? [t.age] : []).concat(w ? w.ages : []);
      var fam = {};
      [t, w].forEach(function (x) { if (x) Object.keys(x.fam).forEach(function (k) { fam[k] = true; }); });
      var warn = WARN_ORDER.filter(function (k) { return fam[k]; });
      var out = ages.length ? ages[0] : -1;
      // « Tous publics » et des avertissements (violence…) se contredisent : on prend l'âge le plus strict trouvé
      if (out === 0 && warn.length) out = Math.max.apply(null, ages);
      var res = { years: out, warn: out === 0 ? [] : warn };
      AGE_CACHE[key] = res; AGE_KEYS.push(key);
      if (AGE_KEYS.length > 300) delete AGE_CACHE[AGE_KEYS.shift()];
      return res;
    });
  }

  /** Ajoute à la fiche l'âge et les avertissements trouvés sur Wikidata. L'âge du fournisseur reste, sauf s'il manque
      ou s'il dit « tous publics » alors que Wikidata signale des avertissements. Jamais « tous publics » + avertissements. */
  function mergeAudience(d, res) {
    var pa = ageYears(d.age);
    if (res.years >= 0 && (pa == null || (pa === 0 && res.years > 0 && res.warn.length))) d.age = res.years === 0 ? 'TP' : String(res.years);
    d.warnings = ageYears(d.age) === 0 ? [] : res.warn;
    d.audDone = true;
  }

  // Public visé d'un film ou d'une série, pour le bandeau du début de lecture (playback.js) : { age, warn }
  function audienceOf(item) {
    return App.details(item).then(function (d) {
      d = d || {};
      var ag = ageYears(d.age);
      if (d.audDone || !/^\d+$/.test(String(d.tmdb || '')) || !(+d.tmdb > 0)) return { age: ag, warn: d.warnings || [] };
      return lookupAge(d.tmdb, item.kind === 'series').then(function (res) {
        mergeAudience(d, res); ag = ageYears(d.age);
        return { age: ag, warn: d.warnings };
      }, function () { return { age: ag, warn: d.warnings || [] }; });
    });
  }
  // Âge conseillé seul, par numéro TMDB (affiches de la Recherche) : années (0 = tous publics) ou null
  function ageByTmdb(tmdb, series) {
    return lookupAge(tmdb, series).then(function (res) { return res.years >= 0 ? res.years : null; }, function () { return null; });
  }
  window.LPAudience = { of: audienceOf, byTmdb: ageByTmdb };

  function fillDetails(d) {
    var it = S.item;
    var back = d.backdrop || it.logo;
    S.backdrop = d.backdrop || null;
    if (back) S.bg.style.backgroundImage = bgUrl(back);

    S.chips.innerHTML = '';
    var r = ratingText(d.rating || it.rating);
    if (r) S.chips.appendChild(UI.chip(r, true));
    var ag = ageYears(d.age);
    if (ag != null) S.chips.appendChild(ageChip(ag));
    var y = year(d.release);
    if (y) S.chips.appendChild(UI.chip(y));
    var du = fmtDur(d.duration);
    if (du && it.kind !== 'series') S.chips.appendChild(UI.chip(du));
    if (it.kind === 'series' && S.eps.length) {
      var ns = [];
      S.eps.forEach(function (e) { if (ns.indexOf(e.season) < 0) ns.push(e.season); });
      S.chips.appendChild(UI.chip((ns.length > 1 ? T('sh_seasonsN', { n: ns.length }) : T('sh_seasons1')) + ' · ' + T('sh_episodes', { n: S.eps.length })));
    }
    var genres = String(d.genre || '').split(/\s*[,\/|]\s*/).filter(function (g) { return g; }).slice(0, 3);
    if (genres.length) S.chips.appendChild(UI.chip(genres.join(', ')));

    S.plot.textContent = d.plot || T('sh_no_plot');
    S.plot.classList.toggle('muted', !d.plot);
    S.meta.innerHTML = '';
    function metaLine(k, v) { return el('div.sh-meta.ellipsis', null, [el('span.k', { text: T(k) }), el('span', { text: v })]); }
    // « Public visé » façon Netflix : âge puis avertissements (violence, langage grossier…)
    var aud = el('div');
    S.meta.appendChild(aud);
    function showAudience() {
      var a = ageYears(d.age), parts = [];
      if (a != null) parts.push(a <= 0 ? T('sh_aud_all') : T('sh_aud_min', { n: a }));
      var w = (d.warnings || []).map(function (k) { return T('sh_w_' + k); }).join(', ');
      if (w) parts.push(w);
      aud.innerHTML = '';
      if (parts.length) aud.appendChild(metaLine('sh_aud_l', parts.join('  ·  ')));
    }
    showAudience();
    if (!d.audDone && /^\d+$/.test(String(d.tmdb || '')) && +d.tmdb > 0) {
      var s0 = S, chips = S.chips, hasR = !!r;
      lookupAge(d.tmdb, it.kind === 'series').then(function (res) {
        if (S !== s0 || S.left) return;
        mergeAudience(d, res);   // d.audDone : gardé dans la fiche, affiché directement la prochaine fois
        var na = ageYears(d.age);
        if (na != null && na !== ag) {
          var old = chips.querySelector('.age');
          if (old) old.parentNode.removeChild(old);
          chips.insertBefore(ageChip(na), hasR ? chips.children[1] || null : chips.firstChild);
        }
        showAudience();
      }, function () {});
    }
    if (d.director) S.meta.appendChild(metaLine('sh_director_l', d.director));
    if (d.cast) S.meta.appendChild(metaLine('sh_cast_l', d.cast));
  }  function buildSeries(restore) {
    var seasons = [];
    S.eps.forEach(function (e) { if (seasons.indexOf(e.season) < 0) seasons.push(e.season); });
    seasons.sort(function (a, b) { return a - b; });
    S.seasons = seasons;

    if (!S.eps.length) {
      S.epsMsg.innerHTML = '';
      S.epsMsg.appendChild(UI.message(T('sh_no_episodes')));
      return;
    }
    S.epsMsg.classList.add('hidden');

    // Épisode à reprendre : celui de « Poursuivre la lecture » (passe au suivant une fois vu), sinon le dernier lancé
    var pr = App.history.get(App.favKey(S.item));
    var lastId = (pr && pr.ep) || lastEpisodeId(S.item);
    S.resumeEp = null;
    for (var i = 0; i < S.eps.length; i++) if (S.eps[i].id === lastId) { S.resumeEp = S.eps[i]; break; }

    // Saison et épisode affichés : retour de lecture → dernier épisode vu ; sinon saison sauvegardée ou premier
    var season = seasons[0], epIdx = 0;
    if (restore && restore.season !== undefined && seasons.indexOf(restore.season) >= 0) { season = restore.season; epIdx = restore.epIndex || 0; }
    if (S.resumeEp && (!restore || restore.focus === 'ep')) {
      season = S.resumeEp.season;
      epIdx = epsOfSeason(season).indexOf(S.resumeEp);
    }

    S.seasonRow.setItems(seasons, seasons.indexOf(season));
    setSeason(season, epIdx);
    S.seasonsBox.classList.remove('hidden');
    S.epsBox.classList.remove('hidden');

    if (restore && restore.focus === 'ep') Nav.focus(S.epRow);
    else if (restore && restore.focus === 'season') Nav.focus(S.seasonRow);
  }

  function render(params, entry) {
    injectCss();
    var item = params.item || {};
    var isSeries = item.kind === 'series';
    var restore = entry && entry.restore;
    var s = S = { item: item, eps: [], seasons: [], season: null, seasonEps: [], resumeEp: null, loaded: false, left: false };

    var root = el('div.sh.lp-dark' + (isSeries ? '.series' : ''));
    s.bg = el('div.sh-bg', item.logo ? { style: { backgroundImage: bgUrl(item.logo) } } : null);
    root.appendChild(s.bg);
    root.appendChild(el('div.sh-shade'));
    root.appendChild(el('div.sh-shade2'));
    root.appendChild(UI.header(T(isSeries ? 'vod_series' : 'vod_movies')));

    var posterEl = el('div.sh-poster', item.logo ? { style: { backgroundImage: bgUrl(item.logo) } } : { text: (U.splitTitle(item.name).title || '?').slice(0, 2).toUpperCase() });
    s.posterFav = el('span.sh-pfav', { text: '♡' });
    posterEl.appendChild(s.posterFav);
    root.appendChild(posterEl);

    s.chips = el('div.sh-chips');
    var r0 = ratingText(item.rating);
    if (r0) s.chips.appendChild(UI.chip(r0, true));
    s.plot = el('div.sh-plot.muted', { text: T('loading') });
    s.meta = el('div');
    s.playBtn = UI.button(T('sh_play'), '▶', { primary: true, onSelect: function () { onPlay(); } });
    s.favBtn = UI.button(T('sh_fav'), '♡', {
      onSelect: function () { App.toggleFav(s.item); setFavLabel(); }
    });
    var backBtn = UI.button(T('back'), '←', { onSelect: function () { App.back(); } });
    // Titre propre (sans « NL| ») ; la langue du fournisseur devient une étiquette
    var tt = U.splitTitle(item.name);
    if (tt.title.length > 32) root.classList.add('long');
    root.appendChild(el('div.sh-info', null, [
      el('div.sh-title', { text: tt.title }),
      s.chips, s.meta, s.plot,
      el('div.sh-btns', null, [s.playBtn, s.favBtn, backBtn])
    ]));
    setFavLabel();
    setPlayLabel();

    if (isSeries) {
      s.seasonRow = new HRow({
        width: 1780, height: 96, itemW: 220, gap: 18, pad: 14,
        render: seasonTab,
        onFocus: function (n) { if (n !== s.season) setSeason(n, 0); },
        onSelect: function () { if (s.seasonEps.length) Nav.focus(s.epRow); }
      });
      s.epRow = new HRow({
        width: 1822, height: 420, itemW: 384, gap: 28, pad: 18,
        render: epCard,
        onSelect: function (ep) { playEpisode(ep); }
      });
      s.seasonsBox = el('div.sh-seasons.hidden', null, [s.seasonRow.el]);
      s.epsBox = el('div.sh-eps.hidden', null, [s.epRow.el]);
      s.epsMsg = el('div.sh-eps-msg', null, [UI.message(T('loading'))]);
      root.appendChild(s.seasonsBox);
      root.appendChild(s.epsBox);
      root.appendChild(s.epsMsg);
    } else {
      // Comme Android : « Dans la même catégorie », rangée d'affiches du même groupe
      s.sameRow = new HRow({
        width: 1806, height: 320, itemW: 192, gap: 20, pad: 16,
        render: function (it, i, st) {
          var c = el('div.sh-mini' + (st.focused ? '.focused' : ''), { style: { backgroundImage: it.logo ? bgUrl(it.logo) : 'none' } });
          if (it.rating && Number(it.rating) > 0) c.appendChild(el('span.rating', { text: '★ ' + Math.round(Number(it.rating)) }));
          c.appendChild(el('span.fav' + (App.isFav(it) ? '.on' : ''), { text: App.isFav(it) ? '♥' : '♡' }));
          var tg = U.splitTitle(it.name).tag;
          if (tg) c.appendChild(el('span.lang', { text: tg }));
          return c;
        },
        onSelect: function (it) { App.go('sheet', { item: it }, true); }
      });
      s.sameBox = el('div.sh-same.hidden', null, [el('div.sh-same-t', { text: T('sh_same') }), s.sameRow.el]);
      root.appendChild(s.sameBox);
      App.catalog(item.kind || 'movie').then(function (data) {
        if (S !== s || s.left) return;
        var all = (data && data.items) || [], list = [];   // s'arrête aux 40 premiers au lieu de filtrer tout le catalogue
        for (var i = 0; i < all.length && list.length < 40; i++) if (all[i].cat === item.cat && all[i].id !== item.id) list.push(all[i]);
        if (!list.length) return;
        s.sameRow.setItems(list, 0);
        s.sameBox.classList.remove('hidden');
      }, function () {});
    }

    App.details(item).then(function (d) {
      if (S !== s || s.left) return;
      d = d || {};
      s.details = d;
      s.eps = (d.episodes || []).slice();
      s.loaded = true;
      fillDetails(d);
      if (isSeries) buildSeries(restore);
      setPlayLabel();
      // « Poursuivre la lecture » : reprise directe de l'épisode en cours (une seule fois, pas au retour)
      if (params.autoplay && !restore && !s.autoplayed) { s.autoplayed = true; params.autoplay = false; onPlay(); }
    }, function (e) {
      if (S !== s || s.left) return;
      s.loaded = true;
      s.plot.textContent = T('sh_error', { e: Net.friendly(e) });
      s.plot.style.color = 'var(--danger)';
      if (isSeries) {
        s.epsMsg.innerHTML = '';
        s.epsMsg.appendChild(UI.message(T('sh_no_episodes')));
      }
    });

    return root;
  }

  App.register('sheet', {
    render: render,
    firstFocus: function () { return S ? S.playBtn : null; },
    saveState: function () {
      if (!S) return null;
      var focus = 'btn';
      if (S.epRow && Nav.current === S.epRow) focus = 'ep';
      else if (S.seasonRow && Nav.current === S.seasonRow) focus = 'season';
      return { season: S.season, epIndex: S.epRow ? S.epRow.index : 0, focus: focus };
    },
    key: function (k) {
      if (!S) return false;
      if (k === 'play' || k === 'playpause') { onPlay(); return true; }
      return false;
    },
    leave: function () { if (S) S.left = true; }
  });
})();
