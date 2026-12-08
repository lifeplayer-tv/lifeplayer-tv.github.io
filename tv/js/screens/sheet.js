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
      sh_fav: 'Favori',
      sh_season: 'Saison {n}',
      sh_episode: 'Épisode {n}',
      sh_episodes: '{n} épisodes',
      sh_no_episodes: 'Aucun épisode disponible pour cette série.',
      sh_no_plot: 'Aucun résumé disponible.',
      sh_director: 'Réalisation : {v}',
      sh_cast: 'Avec : {v}',
      sh_min: '{n} min',
      sh_hm: '{h} h {m}',
      sh_no_url: 'Lien de lecture indisponible.',
      sh_last_seen: 'Dernier vu',
      sh_error: 'Impossible de charger la fiche : {e}'
    },
    en: {
      sh_play: 'Play',
      sh_play_ep: 'Play {ep}',
      sh_continue: 'Resume {ep}',
      sh_fav: 'Favorite',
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
      '.sh-ep-p { padding:0 14px 12px; font-size:19px; line-height:1.35; color:var(--muted); height:62px; overflow:hidden; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; }'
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
    return n > 0 ? '★ ' + n.toFixed(1) : '';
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
  function epCode(ep) { return 'S' + ep.season + ' E' + ep.number; }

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
    S.favBtn.querySelector('.t').textContent = T('sh_fav');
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
    var img = el('div.sh-ep-img', ep.image ? { style: { backgroundImage: bgUrl(ep.image) } } : { text: 'E' + ep.number });
    var d = fmtDur(ep.duration);
    if (d) img.appendChild(el('span.dur', { text: d }));
    if (S.resumeEp === ep) img.appendChild(el('span.last', { text: T('sh_last_seen') }));
    return el('div.sh-ep' + (st.focused ? '.focused' : ''), null, [
      img,
      el('div.sh-ep-t.ellipsis', { text: 'E' + ep.number + ' · ' + epTitle(ep) }),
      el('div.sh-ep-p', { text: ep.plot || '' })
    ]);
  }

  function seasonTab(n, i, st) {
    return el('div.tab' + (n === S.season ? '.selected' : '') + (st.focused ? '.focused' : ''), null, [
      el('span', { text: T('sh_season', { n: n }) })
    ]);
  }

  function fillDetails(d) {
    var it = S.item;
    var back = d.backdrop || it.logo;
    S.backdrop = d.backdrop || null;
    if (back) S.bg.style.backgroundImage = bgUrl(back);

    S.chips.innerHTML = '';
    var tag = U.splitTitle(it.name).tag;
    if (tag) S.chips.appendChild(UI.chip(tag));
    var y = year(d.release);
    if (y) S.chips.appendChild(UI.chip(y));
    var du = fmtDur(d.duration);
    if (du && it.kind !== 'series') S.chips.appendChild(UI.chip(du));
    String(d.genre || '').split(/\s*[,\/|]\s*/).filter(function (g) { return g; }).slice(0, 3).forEach(function (g) {
      S.chips.appendChild(UI.chip(g));
    });
    var r = ratingText(d.rating || it.rating);
    if (r) S.chips.appendChild(UI.chip(r, true));
    if (it.kind === 'series' && S.eps.length) S.chips.appendChild(UI.chip(T('sh_episodes', { n: S.eps.length })));

    S.plot.textContent = d.plot || T('sh_no_plot');
    S.plot.classList.toggle('muted', !d.plot);
    S.meta.innerHTML = '';
    if (d.director) S.meta.appendChild(el('div.sh-meta.ellipsis', { text: T('sh_director', { v: d.director }) }));
    if (d.cast) S.meta.appendChild(el('div.sh-meta.ellipsis', { text: T('sh_cast', { v: d.cast }) }));
  }

  function buildSeries(restore) {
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

    var root = el('div.sh' + (isSeries ? '.series' : ''));
    s.bg = el('div.sh-bg', item.logo ? { style: { backgroundImage: bgUrl(item.logo) } } : null);
    root.appendChild(s.bg);
    root.appendChild(el('div.sh-shade'));
    root.appendChild(el('div.sh-shade2'));

    root.appendChild(el('div.sh-poster', item.logo ? { style: { backgroundImage: bgUrl(item.logo) } } : { text: (U.splitTitle(item.name).title || '?').slice(0, 2).toUpperCase() }));

    s.chips = el('div.sh-chips');
    var r0 = ratingText(item.rating);
    if (r0) s.chips.appendChild(UI.chip(r0, true));
    s.plot = el('div.sh-plot.muted', { text: T('loading') });
    s.meta = el('div');
    s.playBtn = UI.button(T('sh_play'), '▶', { primary: true, onSelect: function () { onPlay(); } });
    s.favBtn = UI.button(T('sh_fav'), '♡', {
      onSelect: function () { App.toggleFav(s.item); setFavLabel(); }
    });
    var backBtn = UI.button(T('back'), '↩', { onSelect: function () { App.back(); } });
    // Titre propre (sans « NL| ») ; la langue du fournisseur devient une étiquette
    var tt = U.splitTitle(item.name);
    if (tt.tag) s.chips.insertBefore(UI.chip(tt.tag), s.chips.firstChild);
    if (tt.title.length > 32) root.classList.add('long');
    root.appendChild(el('div.sh-info', null, [
      el('div.sh-title', { text: tt.title }),
      s.chips, s.plot, s.meta,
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
        width: 1780, height: 420, itemW: 384, gap: 28, pad: 18,
        render: epCard,
        onSelect: function (ep) { playEpisode(ep); }
      });
      s.seasonsBox = el('div.sh-seasons.hidden', null, [s.seasonRow.el]);
      s.epsBox = el('div.sh-eps.hidden', null, [s.epRow.el]);
      s.epsMsg = el('div.sh-eps-msg', null, [UI.message(T('loading'))]);
      root.appendChild(s.seasonsBox);
      root.appendChild(s.epsBox);
      root.appendChild(s.epsMsg);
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
