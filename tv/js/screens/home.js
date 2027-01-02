/* Life Player · accueil : logo, icônes et heure en haut ; grande tuile TV en direct à gauche,
   Films / Séries / Replay / Radio en grille 2 × 2 à droite ; infos du compte dans un bandeau en bas.
   Icônes premium dessinées sur mesure (trait doré dans un médaillon violet), comme sur Android. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      ho_legal: 'Life Player est un lecteur multimédia : il ne fournit aucun contenu et n\'est pas responsable des playlists ou des contenus ajoutés par l\'utilisateur.',
      ho_home: 'Accueil', ho_live: 'TV en direct', ho_live_sub: 'Toutes vos chaînes et le guide TV', ho_movies: 'Films', ho_series: 'Séries',
      ho_favorites: 'Favoris', ho_search: 'Recherche', ho_settings: 'Réglages', ho_reload: 'Recharger', ho_exit: 'Quitter',
      ho_reloaded: 'Listes rechargées', ho_guide: 'Guide TV', ho_replay: 'Replay', ho_radio: 'Radio',
      ho_bar_mac: 'MAC', ho_bar_code: 'Code', ho_bar_playlist: 'Playlist', ho_bar_access: 'Accès', ho_bar_expiry: 'Expire le',
      ho_days: 'dim.|lun.|mar.|mer.|jeu.|ven.|sam.', ho_months: 'janv.|févr.|mars|avr.|mai|juin|juil.|août|sept.|oct.|nov.|déc.'
    },
    en: {
      ho_legal: 'Life Player is a media player: it does not provide any content and is not responsible for the playlists or content added by the user.',
      ho_home: 'Home', ho_live: 'Live TV', ho_live_sub: 'All your channels and the TV guide', ho_movies: 'Movies', ho_series: 'Series',
      ho_favorites: 'Favorites', ho_search: 'Search', ho_settings: 'Settings', ho_reload: 'Reload', ho_exit: 'Exit',
      ho_reloaded: 'Lists reloaded', ho_guide: 'TV guide', ho_replay: 'Replay', ho_radio: 'Radio',
      ho_bar_mac: 'MAC', ho_bar_code: 'Code', ho_bar_playlist: 'Playlist', ho_bar_access: 'Access', ho_bar_expiry: 'Expires',
      ho_days: 'Sun|Mon|Tue|Wed|Thu|Fri|Sat', ho_months: 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec'
    }
  });

  /* ------------------------------------------------------------------ Icônes premium (grille 24 × 24) */
  function arcPath(cx, cy, r, start, sweep) {
    function pt(a) { a = a * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2); }
    return 'M' + pt(start) + ' A' + r + ' ' + r + ' 0 ' + (sweep > 180 ? 1 : 0) + ' 1 ' + pt(start + sweep);
  }
  function starPath() {
    var d = '';
    for (var i = 0; i < 10; i++) {
      var a = (-90 + i * 36) * Math.PI / 180, r = i % 2 ? 4.2 : 9.5;
      d += (i ? 'L' : 'M') + (12 + r * Math.cos(a)).toFixed(2) + ' ' + (12.6 + r * Math.sin(a)).toFixed(2);
    }
    return d + 'Z';
  }
  function gearSpokes() {
    var d = '';
    for (var i = 0; i < 8; i++) {
      var a = i * 45 * Math.PI / 180;
      d += 'M' + (12 + 6.6 * Math.cos(a)).toFixed(2) + ' ' + (12 + 6.6 * Math.sin(a)).toFixed(2) +
        'L' + (12 + 9.4 * Math.cos(a)).toFixed(2) + ' ' + (12 + 9.4 * Math.sin(a)).toFixed(2);
    }
    return d;
  }
  var ICONS = {
    home: '<path d="M3 11L12 3.5L21 11M5.5 9.5V20.5H18.5V9.5M10 20.5V14.5H14V20.5"/>',
    guide: '<rect x="3" y="5" width="18" height="15.5" rx="2.5"/><path d="M3 9.5H21M8 3V6.5M16 3V6.5M7 13.5H17M7 17H13"/>',
    star: '<path d="' + starPath() + '"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L20.5 20.5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.6"/><path d="' + gearSpokes() + '"/>',
    refresh: '<path d="' + arcPath(12, 12, 7.5, -60, 300) + '"/><path d="M15.75 2.8L15.75 5.8L12.9 6.3"/>',
    exit: '<path d="M13 4H5V20H13M10 12H20.5M16.5 8L20.5 12L16.5 16"/>',
    live: '<rect x="2.5" y="6.5" width="19" height="13" rx="2.5"/><path d="M8 2.5L12 6.5L16 2.5M10 10.5L15 13L10 15.5Z"/>',
    movie: '<rect x="3" y="10" width="18" height="10.5" rx="2"/><path d="M3.2 10L2.6 6.6L19.6 3.6L20.2 7ZM7.3 5.8L9.6 8.9M12.3 4.9L14.6 8"/>',
    series: '<path d="M7 4H21V14"/><rect x="3" y="7.5" width="14.5" height="12" rx="2"/><path d="M8.5 10.8L12.8 13.5L8.5 16.2Z"/>',
    replay: '<path d="' + arcPath(12.5, 12.5, 8, 200, 290) + '"/><path d="M3.2 6.6L4.9 10L8.4 8.6M12.5 8.2V12.8L15.5 14.6"/>',
    radio: '<circle cx="12" cy="12" r="2.2" class="fill"/><path d="' + arcPath(12, 12, 5.5, -45, 90) + arcPath(12, 12, 5.5, 135, 90).replace('M', ' M') +
      arcPath(12, 12, 9.2, -45, 90).replace('M', ' M') + arcPath(12, 12, 9.2, 135, 90).replace('M', ' M') + '"/>'
  };
  /** Médaillon premium : disque violet cerclé d'or, icône au trait doré (doré plein quand l'élément a le focus). */
  function pico(name, px) {
    return el('span.pico', { style: { width: px + 'px', height: px + 'px' }, html:
      '<svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="49"/><circle class="ring" cx="50" cy="50" r="47"/>' +
      '<g class="ic" transform="translate(22 22) scale(2.3333)">' + ICONS[name] + '</g></svg>' });
  }

  if (!document.getElementById('css-home')) {
    document.head.appendChild(el('style', { id: 'css-home', html: [
      '.home { position:absolute; top:0; right:0; bottom:0; left:0; background:transparent; }',
      '.home .hbg { position:absolute; top:0; right:0; bottom:0; left:0; background:radial-gradient(1400px 700px at 30% 25%, #3a0c5e 0%, #14031f 45%, #000 80%); }',
      '.home .waves { position:absolute; top:0; right:0; bottom:0; left:0; }',
      '.home .waves svg { width:100%; height:100%; display:block; }',
      '.home .hbg img.zel { position:absolute; left:0; top:0; width:1920px; height:1080px; }',
      '.pico { display:inline-block; position:relative; }',
      '.pico svg { width:100%; height:100%; display:block; overflow:visible; }',
      '.pico .bg { fill:url(#lpBadge); }',
      '.pico .ring { fill:none; stroke:url(#lpGold); stroke-width:3; opacity:.8; }',
      '.pico .ic { fill:none; stroke:url(#lpGold); stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }',
      '.pico .ic .fill { fill:url(#lpGold); stroke:none; }',
      '.focused .pico .bg { fill:url(#lpGold); }',
      '.focused .pico .ring { opacity:0; }',
      '.focused .pico .ic { stroke:#1a0b2e; }',
      '.focused .pico .ic .fill { fill:#1a0b2e; }',
      '.home .icons { position:absolute; right:286px; top:40px; display:flex; background:rgba(20,8,31,.85); border:2px solid rgba(226,184,90,0.18); padding:10px; border-radius:70px; }',
      '.home .icons .round + .round { margin-left:16px; }',
      '.home .round { width:96px; height:96px; border-radius:50%; position:relative; }',
      '.home .round .pico { width:96px; height:96px; }',
      '.home .round.focused { transform:scale(1.1); }',
      '.home .round .lbl { display:none; }',
      '.home .round.focused .lbl { display:block; position:absolute; left:50%; top:112px; transform:translateX(-50%); white-space:nowrap; font-size:22px; color:#fff; background:rgba(0,0,0,.75); padding:4px 12px; border-radius:8px; z-index:3; }',
      '.home .clock { position:absolute; right:60px; top:46px; text-align:right; }',
      '.home .clock .h { color:var(--accent); font-size:68px; font-weight:800; line-height:1; }',
      '.home .clock .d { color:var(--muted); font-size:26px; margin-top:8px; }',
      '.home .tile { position:absolute; border-radius:32px; overflow:hidden; border:2px solid rgba(226,184,90,0.16); background:#1a1029 center/cover no-repeat; }',
      '.home .tile:after { content:""; position:absolute; top:0; right:0; bottom:0; left:0; background:linear-gradient(180deg, transparent 35%, #000); }',
      '.home .tile .body { position:absolute; left:32px; bottom:28px; z-index:1; }',
      '.home .tile .name { color:var(--accent); font-size:48px; font-weight:800; margin-top:10px; }',
      '.home .tile .sub { color:rgba(255,255,255,.85); font-size:30px; margin-top:12px; }',
      '.home .tile.big .body { left:48px; bottom:44px; }',
      '.home .tile.big .name { font-size:76px; }',
      '.home .tile.focused { border:6px solid var(--accent); transform:scale(1.05); }',
      '.home .tile.big.focused { transform:scale(1.025); }',
      '.home .tile.radio { background:linear-gradient(180deg, #3a1460, #14061f); }',
      '.home .tile.radio svg.waves2 { position:absolute; right:0; top:0; width:62%; height:84%; opacity:.75; }',
      '.home .tile.radio.focused svg.waves2 { opacity:1; }',
      '.home .tile.playing { background-image:none !important; background-color:transparent !important; }',
      '.home .lastch { position:absolute; left:28px; top:28px; display:flex; align-items:center; padding:16px 22px; border-radius:16px; background:rgba(26,22,32,.85); font-size:28px; font-weight:700; letter-spacing:1px; max-width:80%; white-space:nowrap; overflow:hidden; }',
      '.home .tile .lastch { font-size:26px; padding:14px 20px; left:22px; top:22px; }',
      '.home .tile.big .lastch { font-size:28px; padding:16px 22px; left:28px; top:28px; }',
      '.home .tile.cover { background-position:center 25%; }',
      '.home .lastch span:last-child { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }',
      '.home .lastch .dot { width:18px; height:18px; border-radius:50%; background:#e53935; margin-right:18px; flex:none; }',
      '.home .legal { position:absolute; left:60px; right:60px; bottom:44px; text-align:center; font-size:22px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.home .bar { position:absolute; left:60px; right:60px; bottom:96px; height:88px; display:flex; align-items:center; padding:0 40px; ' +
        'background:rgba(14,4,24,.70); border:2px solid rgba(226,184,90,0.25); border-radius:24px; font-size:30px; }',
      '.home .bar .k { color:var(--accent); margin-right:20px; white-space:nowrap; font-size:26px; font-weight:600; }',
      '.home .bar .v { font-weight:700; white-space:nowrap; color:#fff; }',
      '.home .bar .sep { width:2px; height:44px; background:rgba(226,184,90,0.19); margin:0 28px; flex:none; }',
      '.home .bar .grow { flex:1; min-width:0; display:flex; align-items:center; }',
      '.home .bar .grow .v { overflow:hidden; text-overflow:ellipsis; }'
    ].join('\n') }));
  }

  // Icônes premium réutilisées par les autres écrans (barre d'icônes du Direct…)
  window.LPIcon = { pico: pico };

  /** Barre d'icônes verticale commune (Direct, Films, Séries, Recherche, Radio…). active = rubrique en cours. */
  window.LPRail = function (active) {
    function rk(id, icon, label, fn) {
      var r = el('div.rk.focusable' + (id === active ? '.on' : ''), null, [pico(icon, 74), el('span.lbl', { text: label })]);
      r.addEventListener('select', function () { if (id !== active) fn(); });
      return r;
    }
    return el('div.lv-rail.lp-rail', null, [
      rk('home', 'home', T('ho_home'), function () { App.home(); }),
      // Direct ↔ Guide TV : on bascule sans empiler l'historique (comme les onglets d'Android)
      rk('live', 'live', T('ho_live'), function () { App.go('live', {}, active === 'guide'); }),
      rk('guide', 'guide', T('ho_guide'), function () { App.go('guide', {}, active === 'live'); }),
      rk('movie', 'movie', T('ho_movies'), function () { App.go('vod', { kind: 'movie' }); }),
      rk('series', 'series', T('ho_series'), function () { App.go('vod', { kind: 'series' }); }),
      rk('replay', 'replay', T('ho_replay'), function () { App.go('replay'); }),
      rk('radio', 'radio', T('ho_radio'), function () { App.go('radio'); }),
      rk('favorites', 'star', T('ho_favorites'), function () { App.go('favorites'); }),
      rk('search', 'search', T('ho_search'), function () { App.go('search'); }),
      rk('settings', 'settings', T('ho_settings'), function () { App.go('settings'); })
    ]);
  };

  /** Écran de chargement premium : médaillon doré, arc qui tourne, texte et barre dorée animée. */
  window.LPLoader = function (text, icon) {
    var t = String(text || ''), i = t.indexOf('…');
    var title = i >= 0 ? t.slice(0, i + 1) : t, detail = i >= 0 ? t.slice(i + 1).trim() : '';
    return el('div.lp-loader', null, [
      el('div.lp-ring', null, [el('div.lp-arc'), pico(icon || 'live', 120)]),
      el('div.lp-lt', { text: title }),
      detail ? el('div.lp-ld', { text: detail }) : null,
      el('div.lp-lbar', null, [el('div')])
    ]);
  };

  var clockTimer = null;

  /** Dernière chaîne regardée, liée à la playlist en cours (une autre playlist = rien). */
  function plKey(s) { return !s ? '' : s.type === 'xtream' ? [s.server, s.user].join('|') : String(s.url); }
  window.LPLastChannel = {
    save: function (e) {
      if (!e || !e.url) return;
      // Groupe et chaîne notés aussi : la tuile de l'accueil rouvre Direct sur cette chaîne, dans son groupe
      var sel = App.state.liveSel || {};
      U.store.set('last_channel', { src: plKey(App.state.source), title: e.title || '', logo: e.logo || null, url: e.url,
        id: e.item && e.item.id != null ? e.item.id : null, cat: sel.cat || null });
    },
    get: function () {
      var c = U.store.get('last_channel', null);
      return c && c.url && c.src === plKey(App.state.source) ? c : null;
    }
  };
  /** Dernier film / dernière série regardés (image + nom), liés à la playlist en cours. */
  window.LPLastVod = {
    save: function (kind, name, image) {
      if (!image) return;
      U.store.set('last_' + kind, { src: plKey(App.state.source), name: name || '', image: image });
    },
    get: function (kind) {
      var c = U.store.get('last_' + kind, null);
      return c && c.image && c.src === plKey(App.state.source) ? c : null;
    }
  };
  var homePreview = false, homeBg = null, homeStart = null;
  function stopHomePreview() {
    clearTimeout(homeStart);
    if (homeBg) UI.videoHole(homeBg, null);
    if (!homePreview) return;
    homePreview = false;
    try { Player.stop(); Player.setRect(null); } catch (e) {}
  }

  App.register('home', {
    render: function () {
      var s = App.state.source;
      var root = el('div.home');
      // Fond (dégradé + vagues) dans un calque à part, percé à l'endroit de la vidéo de la tuile « TV en direct »
      var bgLayer = homeBg = el('div.hbg', null, [el('div.waves', { html: (function () {
        var W = 1920, H = 1080, s = '<svg viewBox="0 0 1920 1080" preserveAspectRatio="none">';
        [[0.18, 0.10, 0], [0.30, 0.08, 0.05], [0.42, 0.12, -0.05], [0.50, 0.06, 0.10]].forEach(function (w, i) {
          var y = w[0], a = w[1], sh = w[2];
          var d = 'M0,' + H * y + ' C' + W * (0.25 + sh) + ',' + H * (y - a) + ' ' + W * (0.55 + sh) + ',' + H * (y + a) + ' ' + W + ',' + H * (y - a / 2);
          s += '<path d="' + d + '" fill="none" stroke="#9b3be6" stroke-opacity=".10" stroke-width="46"/>' +
               '<path d="' + d + '" fill="none" stroke="#9b3be6" stroke-opacity=".22" stroke-width="14"/>' +
               '<path d="' + d + '" fill="none" stroke="' + (i === 2 ? '#f8e7b0' : '#d9a6ff') + '" stroke-opacity="' + (i === 2 ? '.55' : '.32') + '" stroke-width="2.5"/>';
        });
        return s + '</svg>';
      })() })]);
      // Thème zellige : rosaces dans les coins (image prête, zone des tuiles laissée libre)
      if (U.royal) bgLayer.appendChild(el('img.zel', { src: App.zellige3d() ? 'img/zellige_home_3d.png' : 'img/zellige_home.png', alt: '' }));
      root.appendChild(bgLayer);
      root.appendChild(el('img', { src: 'img/logo_horizontal.png', alt: 'Lifeplayer TV', style: { position: 'absolute', left: '60px', top: '30px', height: '132px' } }));

      // Raccourcis ronds
      function round(icon, label, fn) {
        var r = el('div.round.focusable', null, [pico(icon, 96), el('span.lbl', { text: label })]);
        r.addEventListener('select', fn);
        return r;
      }
      root.appendChild(el('div.icons', null, [
        round('guide', T('ho_guide'), function () { App.go('guide'); }),
        round('star', T('ho_favorites'), function () { App.go('favorites'); }),
        round('search', T('ho_search'), function () { App.go('search'); }),
        round('settings', T('ho_settings'), function () { App.go('settings'); }),
        round('refresh', T('ho_reload'), function () { App.reloadAll(true); UI.toast(T('ho_reloaded')); }),
        round('exit', T('ho_exit'), function () { App.askExit(); })
      ]));

      // Heure et date
      var hEl = el('div.h'), dEl = el('div.d');
      root.appendChild(el('div.clock', null, [hEl, dEl]));
      function tick() {
        var n = new Date();
        hEl.textContent = (n.getHours() < 10 ? '0' : '') + n.getHours() + ':' + (n.getMinutes() < 10 ? '0' : '') + n.getMinutes();
        dEl.textContent = T('ho_days').split('|')[n.getDay()] + ' ' + n.getDate() + ' ' + T('ho_months').split('|')[n.getMonth()];
      }
      tick();
      clearInterval(clockTimer);
      clockTimer = setInterval(tick, 15000);

      // Tuiles
      function tile(name, img, icon, box, fn, extra) {
        img = U.themeImg(img);
        var t = el('div.tile.focusable', { style: { left: box[0] + 'px', top: box[1] + 'px', width: box[2] + 'px', height: box[3] + 'px',
          backgroundImage: img ? 'url(' + img + ')' : 'none' } }, [
          el('div.body', null, [pico(icon, extra && extra.big ? 116 : 80), el('div.name', { text: name }),
            extra && extra.sub ? el('div.sub', { text: extra.sub }) : null])
        ]);
        if (extra && extra.big) t.classList.add('big');
        t.addEventListener('select', fn);
        return t;
      }
      // Mêmes proportions que l'accueil Android : grande tuile 1,05 part, grille 2 × 2 à droite, espaces de 28 px
      var TOP = 194, H = 672, GAP = 28, BW = 908, RX = 60 + BW + GAP, W2 = (1920 - 60 - RX - GAP) / 2, H2 = (H - GAP) / 2;
      var first = tile(T('ho_live'), 'img/tile_live.jpg', 'live', [60, TOP, BW, H], function () {
        var lc = window.LPLastChannel.get();
        // L'aperçu en cours est la chaîne que Direct va ouvrir : on le laisse tourner, Direct le reprend
        if (homePreview && lc && lc.id != null) { clearTimeout(homeStart); homePreview = false; if (homeBg) UI.videoHole(homeBg, null); }
        else stopHomePreview();
        if (lc && lc.id != null) { App.state.liveSel = { cat: lc.cat || '__all', id: lc.id }; App.go('live', { preview: true }); }
        else App.go('live');
      }, { big: true, sub: T('ho_live_sub') });
      root.appendChild(first);
      // Dernière chaîne regardée en fond de la tuile ; s'il n'y en a pas (ou si elle ne démarre pas), l'image reste
      var last = window.LPLastChannel.get();
      if (last) {
        var chip = el('div.lastch.hidden', null, [el('span.dot'), el('span', { text: U.splitTitle(last.title).title })]);
        first.appendChild(chip);
        homePreview = true;
        // Lancé après 1,2 s sur l'accueil seulement : un simple passage par l'accueil n'ouvre pas de flux
        clearTimeout(homeStart);
        homeStart = setTimeout(function () {
        if (!homePreview) return;
        Player.setRect({ x: 60, y: TOP, w: BW, h: H });
        Player.play(last.url, {
          onState: function (st) {
            if (!homePreview) return;
            if (st === 'playing') {
              first.classList.add('playing'); chip.classList.remove('hidden');
              UI.videoHole(bgLayer, { x: 60, y: TOP, w: BW, h: H });
            }
          },
          onError: function () {
            if (!homePreview) return;
            first.classList.remove('playing'); chip.classList.add('hidden');
            stopHomePreview();
          }
        }, { live: true });
        }, 1200);
      }
      // Films / Séries : affiche du dernier film / de la dernière série regardés (sinon l'image habituelle)
      function vodTile(kind, label, img, icon, box) {
        var last = window.LPLastVod.get(kind);
        var t = tile(label, last ? null : img, icon, box, function () { stopHomePreview(); App.go('vod', { kind: kind }); });
        if (last) {
          t.classList.add('cover');
          // Image chargée à part : si elle ne s'affiche pas, on remet l'image habituelle
          var probe = new Image();
          probe.onload = function () { t.style.backgroundImage = 'url("' + last.image.replace(/"/g, '%22') + '")'; };
          probe.onerror = function () { t.classList.remove('cover'); t.style.backgroundImage = 'url(' + U.themeImg(img) + ')'; };
          probe.src = last.image;
          t.appendChild(el('div.lastch', null, [el('span', { text: U.splitTitle(last.name).title })]));
        }
        return t;
      }
      root.appendChild(vodTile('movie', T('ho_movies'), 'img/tile_movies.jpg', 'movie', [RX, TOP, W2, H2]));
      root.appendChild(vodTile('series', T('ho_series'), 'img/tile_series.jpg', 'series', [RX + W2 + GAP, TOP, W2, H2]));
      root.appendChild(tile(T('ho_replay'), 'img/tile_replay.jpg', 'replay', [RX, TOP + H2 + GAP, W2, H2], function () { App.go('replay'); }));
      root.appendChild(radioTile([RX + W2 + GAP, TOP + H2 + GAP, W2, H2]));

      // Tuile Radio dessinée (ondes jaunes autour d'un point), comme sur Android
      function radioTile(box) {
        var t = tile(T('ho_radio'), null, 'radio', box, function () { App.go('radio'); });
        t.classList.add('radio');
        // fond violet comme Android (le style « backgroundImage: none » de la tuile l'écrasait)
        t.style.backgroundImage = U.themeColors('linear-gradient(180deg, #3a1460, #14061f)');
        var arcs = '';
        [16, 27, 38].forEach(function (r, i) {
          var o = (1 - i * 0.25).toFixed(2);
          arcs += '<path d="' + arcPath(50, 50, r, -45, 90) + '" stroke-opacity="' + o + '"/><path d="' + arcPath(50, 50, r, 135, 90) + '" stroke-opacity="' + o + '"/>';
        });
        t.insertAdjacentHTML('afterbegin', U.themeColors('<svg class="waves2" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">' +
          '<g fill="none" stroke="#e2b85a" stroke-width="2.4" stroke-linecap="round">' + arcs + '</g>' +
          '<circle cx="50" cy="50" r="8" fill="url(#lpGold)"/></svg>'));
        return t;
      }

      // Bandeau du bas : MAC, code, playlist, accès, expiration
      var bar = el('div.bar');
      function drawBar() {
        bar.innerHTML = '';
        function pair(k, v, grow) {
          return el(grow ? 'div.grow' : 'div', grow ? {} : { style: { display: 'flex', alignItems: 'center' } }, [el('span.k', { text: k }), el('span.v', { text: v })]);
        }
        bar.appendChild(pair(T('ho_bar_mac'), Panel.mac));
        bar.appendChild(el('div.sep'));
        bar.appendChild(pair(T('ho_bar_code'), Panel.code));
        bar.appendChild(el('div.sep'));
        bar.appendChild(pair(T('ho_bar_playlist'), Api.label(s), true));
        bar.appendChild(el('div.sep'));
        bar.appendChild(pair(T('ho_bar_access'), Panel.label()));
        bar.appendChild(el('div.sep'));
        bar.appendChild(pair(T('ho_bar_expiry'), App.state.expiry || '…'));
      }
      drawBar();
      this._drawBar = drawBar;
      root.appendChild(bar);
      // Mention légale : simple lecteur, aucun contenu fourni
      root.appendChild(el('div.legal', { text: T('ho_legal') }));

      this._first = first;
      return root;
    },
    firstFocus: function () { return this._first; },
    refresh: function () { if (this._drawBar) this._drawBar(); },
    leave: function () { clearInterval(clockTimer); clockTimer = null; stopHomePreview(); }
  });
})();
