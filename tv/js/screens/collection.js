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
      col_no_source: 'Aucune playlist n\'est configurée.',
      col_erase: 'Effacer',
      col_results_for: 'Résultats pour « {q} »',
      col_fav_total_one: '{n} favori au total   ·   Appui long sur OK pour retirer un favori',
      col_fav_total_many: '{n} favoris au total   ·   Appui long sur OK pour retirer un favori',
      col_no_fav_live: 'Aucune chaîne en favori',
      col_no_fav_movie: 'Aucun film en favori',
      col_no_fav_series: 'Aucune série en favori',
      col_fav_empty_help: 'Dans Direct, Films ou Séries, faites un appui long sur OK\nou utilisez le bouton « Ajouter aux favoris » d\'une fiche.',
      col_clear_live: 'Vider les chaînes',
      col_clear_movie: 'Vider les films',
      col_clear_series: 'Vider les séries',
      col_pv_hint: 'OK : aperçu · OK 2 fois : plein écran',
      col_pv_loading: 'Chargement de la chaîne…',
      col_pv_error: 'Impossible de lire cette chaîne.',
      col_pick_channel: 'Choisissez une chaîne pour voir son programme.',
      col_epg_loading: 'Chargement du programme…',
      col_epg_none: 'Programme indisponible pour cette chaîne',
      col_live_badge: 'DIRECT',
      col_all: 'Tout', col_live_now: '● En direct', col_film: 'Film', col_serie: 'Série',
      col_nres_one: '1 résultat', col_nres: '{n} résultats', col_sec_mv: 'Films et séries',
      col_f_ok: 'Ouvrir le clavier / regarder', col_f_rows: 'Passer d\'une rangée à l\'autre', col_f_long: 'Ajouter aux favoris', col_f_back: 'Revenir', col_f_long_key: 'OK long',
      col_recent: 'Recherches récentes', col_recent_rm: 'Retirée des recherches récentes', col_tips: 'Astuces',
      col_tip1_t: 'Chaînes, films et séries', col_tip1_d: 'Une seule recherche couvre tout : les résultats sont rangés par type.',
      col_tip2_t: '2 lettres suffisent', col_tip2_d: 'Les accents et les majuscules ne comptent pas : « soeur » trouve « Sœurs ».',
      col_tip3_t: 'Gardez vos trouvailles', col_tip3_d: 'Appui long sur OK sur un résultat pour l\'ajouter aux favoris. Appui long sur une recherche récente pour la retirer.'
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
      col_no_source: 'No playlist is set up.',
      col_erase: 'Clear',
      col_results_for: 'Results for “{q}”',
      col_fav_total_one: '{n} favorite in total   ·   Long press OK to remove a favorite',
      col_fav_total_many: '{n} favorites in total   ·   Long press OK to remove a favorite',
      col_no_fav_live: 'No favorite channels',
      col_no_fav_movie: 'No favorite movies',
      col_no_fav_series: 'No favorite series',
      col_fav_empty_help: 'In Live, Movies or Series, long press OK\nor use the “Add to favorites” button on a detail page.',
      col_clear_live: 'Clear channels',
      col_clear_movie: 'Clear movies',
      col_clear_series: 'Clear series',
      col_pv_hint: 'OK: preview · OK twice: full screen',
      col_pv_loading: 'Loading channel…',
      col_pv_error: 'This channel cannot be played.',
      col_pick_channel: 'Pick a channel to see its programme.',
      col_epg_loading: 'Loading programme guide…',
      col_epg_none: 'No programme guide for this channel',
      col_live_badge: 'LIVE',
      col_all: 'All', col_live_now: '● Live', col_film: 'Movie', col_serie: 'Series',
      col_nres_one: '1 result', col_nres: '{n} results', col_sec_mv: 'Movies and series',
      col_f_ok: 'Open the keyboard / watch', col_f_rows: 'Move between rows', col_f_long: 'Add to favorites', col_f_back: 'Go back', col_f_long_key: 'Long OK',
      col_recent: 'Recent searches', col_recent_rm: 'Removed from recent searches', col_tips: 'Tips',
      col_tip1_t: 'Channels, movies and series', col_tip1_d: 'One search covers everything: results are grouped by type.',
      col_tip2_t: '2 letters are enough', col_tip2_d: 'Accents and capitals don\'t matter: “soeur” finds “Sœurs”.',
      col_tip3_t: 'Keep your finds', col_tip3_d: 'Long press OK on a result to add it to your favorites. Long press a recent search to remove it.'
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
      '.col-help { position: absolute; left: 154px; right: 40px; top: 232px; font-size: 26px; color: var(--muted); white-space: pre; overflow: hidden; text-overflow: ellipsis; }',
      '.col-content { position: absolute; left: 150px; right: 40px; top: 276px; bottom: 24px; }',
      '.col-listwrap { position: absolute; left: 0; top: 0; right: 0; bottom: 0; padding: 10px; }',
      '.col-empty { position: absolute; left: 0; top: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 40px; }',
      '.col-empty-ic { font-size: 128px; line-height: 1; color: var(--accent); margin-bottom: 20px; }',
      '.col-empty-t { font-size: 44px; font-weight: 800; color: #fff; margin-bottom: 20px; }',
      '.col-empty-s { font-size: 30px; color: var(--muted); max-width: 1100px; line-height: 1.5; }',
      /* ---- Recherche comme Android : champ avec loupe + « Effacer », chaînes à gauche, aperçu et programme à droite ---- */
      '.col-screen.col-search { background: transparent !important; }',
      '.col-bg { position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: #0a0412; }',
      '.col-search .header { position: relative; }',
      '.col-search .col-empty-ic { display: none; }',
      '.col-search .col-empty-t { font-size: 44px; margin-bottom: 18px; }',
      '.col-search .col-empty-s { font-size: 30px; white-space: pre-line; }',
      
      '.col-search .col-bar .col-input { flex: 1; width: auto; min-width: 0; height: 92px; font-size: 36px; font-weight: 600; padding-left: 84px; border-radius: 28px; border-width: 3px; ' +
        'background: #1a1024 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Ccircle cx=%2710%27 cy=%2710%27 r=%276.5%27 fill=%27none%27 stroke=%27%23e2b85a%27 stroke-width=%272.4%27/%3E%3Cpath d=%27M15 15l6 6%27 stroke=%27%23e2b85a%27 stroke-width=%272.8%27 stroke-linecap=%27round%27/%3E%3C/svg%3E") 26px center / 40px no-repeat; }',
      '.col-search .col-bar .col-input.focused { border-color: var(--accent); background-color: var(--focus-bg); }',
      '.col-search .col-bar .col-input::placeholder { color: var(--muted); font-weight: 400; font-size: 32px; }',
      
      '.col-search .col-help { font-size: 26px; top: 238px; }',
      '.col-search .col-content { top: 300px; }',
      '.col-search .col-split { right: auto; width: 760px; padding: 0; }',
      '.col-search .col-split .row-item { height: 88px; }',
      '.col-search .col-split .row-item > div > .ellipsis { font-size: 30px; }',
      '.col-search .col-split .row-item .ctag { font-size: 18px; padding: 4px 8px; border-radius: 6px; vertical-align: 4px; margin-right: 16px; }',
      '.col-pv { position: absolute; left: 784px; top: 0; width: 946px; height: 400px; background: #000; border: 2px solid #2a1a40; border-radius: 22px; overflow: hidden; }',
      '.col-pv.playing { background: transparent; border-color: var(--accent); }',
      '.col-pv .pv-hint { position: absolute; left: 0; top: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; color: var(--muted); font-size: 28px; }',
      '.col-pv .pv-hint .pv-play { width: 96px; height: 96px; border-radius: 50%; border: 6px solid var(--accent); background: #1a0b2e; color: var(--accent); font-size: 44px; display: flex; align-items: center; justify-content: center; margin-bottom: 26px; padding-left: 8px; box-sizing: border-box; }',
      '.col-pv.playing .pv-hint, .col-pv.err .pv-hint { display: none; }',
      '.col-pv .pv-state { position: absolute; left: 50%; top: 50%; -webkit-transform: translate(-50%,-50%); transform: translate(-50%,-50%); background: rgba(11,6,18,.85); border-radius: 14px; padding: 14px 26px; font-size: 26px; display: none; white-space: nowrap; }',
      '.col-pv .pv-state.on { display: block; }',
      '.col-pv.err .pv-state { color: var(--danger); }',
      '.col-pv .pv-tag { position: absolute; left: 0; right: 0; bottom: 0; padding: 14px 22px; font-size: 26px; font-weight: 800; background: linear-gradient(180deg, transparent, rgba(0,0,0,.85)); display: none; }',
      '.col-pv.playing .pv-tag { display: block; }',
      '.col-pv.playing:before { content: attr(data-live); position: absolute; left: 18px; top: 18px; z-index: 2; padding: 4px 16px; border-radius: 8px; background: linear-gradient(180deg, #f8e7b0, #e2b85a 50%, #b07a22); color: var(--on-accent); font-size: 22px; font-weight: 800; }',
      '.col-progwrap { position: absolute; left: 784px; top: 420px; width: 946px; bottom: 0; border: 2px solid #2a1a40; border-radius: 22px; overflow: hidden; background: #120a1c; }',
      '.col-progwrap .lv-prog { position: absolute; left: 0; top: 0; width: auto; right: 0; bottom: 0; height: auto; }',
      '.col-progwrap .lv-info { margin-top: 4px; }',
      /* grille des films / séries : 6 colonnes comme Android */
      '#stage .col-search .poster { width: 266px; }',
      '#stage .col-search .poster .img { height: 398px; }',
      '#stage .col-search .poster .title { height: 104px; padding-top: 20px; font-size: 24px; }',
      /* ---- Recherche premium (maquette validée) : grande barre dorée, filtres en pastilles, résultats rangés par type ---- */
      '.col-s2 .col-bg { background: radial-gradient(1200px 700px at 75% -10%, rgba(139,92,199,.20), transparent 60%), #0b0612; }',
      '.col-s2 .srch-top { position: absolute; left: 150px; right: 50px; top: 136px; height: 104px; display: flex; align-items: center; }',
      '.col-s2 .srch-top .col-input { flex: 1; width: auto; min-width: 0; height: 104px; font-size: 42px; font-weight: 700; padding-left: 112px; padding-right: 300px; border-radius: 28px; border: 2px solid rgba(226,184,90,.55); color: #f6eedd; ' +
        'background: linear-gradient(120deg, #2a1745, #1a1029 60%, #24163a); }',
      '.col-s2 .srch-top .col-input.focused { border-color: #e2b85a; box-shadow: 0 0 0 8px rgba(226,184,90,.10), 0 24px 60px rgba(0,0,0,.5); }',
      '.col-s2 .srch-top .col-input::placeholder { color: #8f7fa3; font-weight: 500; font-size: 34px; }',
      '.col-s2 .srch-mg { position: absolute; left: 26px; top: 23px; width: 58px; height: 58px; border-radius: 50%; pointer-events: none; ' +
        'background: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Ccircle cx=%2710%27 cy=%2710%27 r=%276%27 fill=%27none%27 stroke=%27%231a0f05%27 stroke-width=%272.4%27/%3E%3Cpath d=%27M14.5 14.5l5 5%27 stroke=%27%231a0f05%27 stroke-width=%272.8%27 stroke-linecap=%27round%27/%3E%3C/svg%3E") center / 30px no-repeat, radial-gradient(circle at 30% 30%, #f6d98d, #b07a22); }',
      '.col-s2 .srch-n { position: absolute; right: 40px; top: 0; height: 104px; line-height: 104px; font-size: 24px; color: #b9a9c9; pointer-events: none; white-space: nowrap; }',
      '.col-s2 .srch-top .btn { margin-left: 18px; }',
      '.col-s2 .srch-top.has-clear .srch-n { right: 250px; }',
      '.col-s2 .col-bar { top: 262px; height: 72px; left: 150px; }',
      '.col-s2 .col-bar .tab { border-radius: 40px; padding: 10px 26px; background: #1a1029; border: 2px solid transparent; font-size: 26px; font-weight: 700; height: auto; }',
      '.col-s2 .col-bar .tab .count { margin-left: 14px; font-size: 21px; padding: 2px 12px; border-radius: 20px; background: #231536; color: #e2b85a; }',
      '.col-s2 .col-bar .tab.selected { background: rgba(226,184,90,.10); border-color: rgba(226,184,90,.5); color: #e2b85a; }',
      '.col-s2 .col-bar .tab.selected .count { background: #e2b85a; color: #1a0f05; }',
      '.col-s2 .col-bar .tab.focused { background: #e2b85a; color: #1a0f05; border-color: #fff; }',
      '.col-s2 .col-bar .tab.focused .count { background: #1a0f05; color: #e2b85a; }',
      '.col-s2 .col-help { display: none; }',
      '.col-s2 .col-content { top: 350px; bottom: 76px; left: 150px; right: 40px; }',
      '.col-s2 .col-pv { height: 330px; }',
      '.col-s2 .col-progwrap { top: 350px; }',
      '.col-s2 .srch-st { font-size: 21px; letter-spacing: 3px; text-transform: uppercase; color: #e2b85a; font-weight: 800; margin: 6px 0 16px 4px; }',
      '.col-s2 .srch-st span { color: #8f7fa3; letter-spacing: 0; text-transform: none; font-weight: 500; margin-left: 16px; font-size: 20px; }',
      '.col-s2 .srch-row { display: flex; margin-bottom: 30px; }',
      '.col-s2 .srch-ch { width: 324px; flex: 0 0 324px; height: 112px; margin-right: 22px; border-radius: 20px; background: #1a1029; display: flex; align-items: center; padding: 0 20px; border: 3px solid transparent; }',
      '.col-s2 .srch-ch .lg { width: 70px; height: 70px; flex: 0 0 70px; border-radius: 16px; background: linear-gradient(135deg, #3b1a63, #231536); margin-right: 18px; display: flex; align-items: center; justify-content: center; font-weight: 800; color: #e2b85a; font-size: 22px; overflow: hidden; }',
      '.col-s2 .srch-ch .lg img { max-width: 62px; max-height: 62px; }',
      '.col-s2 .srch-ch .tx { flex: 1; min-width: 0; }',
      '.col-s2 .srch-ch .t { font-size: 24px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.col-s2 .srch-ch .s { font-size: 18px; color: #8f7fa3; margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.col-s2 .srch-ch .s b { color: #5ee39b; font-weight: 600; }',
      '.col-s2 .srch-ch.focused { border-color: #e2b85a; background: linear-gradient(90deg, rgba(226,184,90,.20), rgba(226,184,90,.05)); box-shadow: 0 0 0 6px rgba(226,184,90,.12), 0 18px 40px rgba(0,0,0,.45); -webkit-transform: scale(1.04); transform: scale(1.04); }',
      '.col-s2 .srch-pt { width: 222px; flex: 0 0 222px; margin-right: 24px; }',
      '.col-s2 .srch-pt .im { height: 318px; border-radius: 18px; position: relative; overflow: hidden; border: 3px solid transparent; background: linear-gradient(160deg, #3b1a63, #140a22) center / cover no-repeat; display: flex; align-items: center; justify-content: center; font-size: 54px; font-weight: 800; color: rgba(226,184,90,.5); }',
      '.col-s2 .srch-pt .rt { position: absolute; top: 10px; right: 10px; background: rgba(0,0,0,.65); border: 1px solid #e2b85a; color: #e2b85a; font-size: 17px; font-weight: 800; padding: 2px 9px; border-radius: 8px; }',
      '.col-s2 .srch-pt .fv { position: absolute; top: 10px; left: 10px; color: #e2b85a; font-size: 26px; text-shadow: 0 2px 6px #000; }',
      '.col-s2 .srch-pt .t { font-size: 22px; font-weight: 700; margin-top: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.col-s2 .srch-pt .s { font-size: 18px; color: #8f7fa3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.col-s2 .srch-pt.focused .im { border-color: #e2b85a; box-shadow: 0 0 0 6px rgba(226,184,90,.14), 0 20px 44px rgba(0,0,0,.55); }',
      '.col-s2 .srch-pt.focused { -webkit-transform: scale(1.05); transform: scale(1.05); }',
      '.col-s2 mark { background: none; color: #e2b85a; }',
      '.col-s2 .srch-rc-row { display: flex; flex-wrap: wrap; margin-bottom: 22px; }',
      '.col-s2 .srch-rc { display: flex; align-items: center; padding: 14px 26px; border-radius: 18px; background: #1a1029; margin: 0 16px 16px 0; font-size: 24px; color: #f6eedd; border: 3px solid transparent; }',
      '.col-s2 .srch-rc i { font-style: normal; color: #8f7fa3; margin-right: 14px; }',
      '.col-s2 .srch-rc.focused { border-color: #e2b85a; background: rgba(226,184,90,.12); }',
      '.col-s2 .srch-tips { display: flex; }',
      '.col-s2 .srch-tc { flex: 1; margin-right: 22px; border-radius: 22px; padding: 26px 30px; background: #1a1029; border: 1px solid rgba(226,184,90,.14); }',
      '.col-s2 .srch-tc:last-child { margin-right: 0; }',
      '.col-s2 .srch-tc .ic { width: 54px; height: 54px; border-radius: 14px; background: #231536; color: #e2b85a; display: flex; align-items: center; justify-content: center; font-size: 26px; font-weight: 700; margin-bottom: 16px; }',
      '.col-s2 .srch-tc .t { font-size: 26px; font-weight: 700; color: #f6eedd; }',
      '.col-s2 .srch-tc .d { font-size: 20px; color: #8f7fa3; margin-top: 6px; line-height: 1.4; }',
      '.col-s2 .srch-foot { position: absolute; left: 120px; right: 0; bottom: 0; height: 70px; display: flex; align-items: center; padding-left: 46px; border-top: 1px solid rgba(226,184,90,.14); background: #08040e; font-size: 21px; color: #b9a9c9; }',
      '.col-s2 .srch-foot > div { margin-right: 44px; white-space: nowrap; }',
      '.col-s2 .srch-foot b { display: inline-block; padding: 3px 12px; border-radius: 8px; background: #231536; color: #f6eedd; margin-right: 10px; font-size: 19px; }'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* Recherches récentes (8 au plus, la plus récente d'abord), gardées sur la télé */
  var RECENT_KEY = 'search_recent';
  function recentList() {
    var a = U.store.get(RECENT_KEY, []);
    return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string' && x.trim(); }) : [];
  }
  function addRecent(q) {
    q = String(q || '').trim();
    if (q.length < 2) return;
    var k = norm(q), a = recentList().filter(function (x) { return norm(x) !== k; });
    a.unshift(q);
    U.store.set(RECENT_KEY, a.slice(0, 8));
  }
  function removeRecent(q) { U.store.set(RECENT_KEY, recentList().filter(function (x) { return x !== q; })); }

  /** Minuscules sans accents (é → e, œ → oe) pour une recherche tolérante. */
  var ASCII = /^[\x00-\x7f]*$/;
  function norm(s) {
    s = String(s || '').toLowerCase();
    if (ASCII.test(s)) return s;   // la plupart des titres : rien à enlever (bien plus rapide sur 150 000 films)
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
  // Index identifiant → titre, une fois par catalogue : les favoris se retrouvent sans parcourir tout le catalogue
  var idx = [];   // { data, m } pour les derniers catalogues vus (chaînes, films, séries)
  function byId(data) {
    for (var j = 0; j < idx.length; j++) if (idx[j].data === data) return idx[j].m;
    var m = {};
    for (var i = 0; i < data.items.length; i++) { var it = data.items[i]; m[App.favKey(it)] = it; }
    idx.unshift({ data: data, m: m });
    if (idx.length > 3) idx.pop();
    return m;
  }
  function favItems(data) {
    var m = byId(data), list = [];
    App.state.favorites.forEach(function (k) { var it = m[k]; if (it) list.push(it); });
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

    function totalCount() {
      var n = 0, capped = false;
      for (var i = 0; i < KINDS.length; i++) {
        var d = loaded(KINDS[i].kind);
        if (!d) return null;
        var r = results(KINDS[i].kind, d); n += r.length; if (r.capped) capped = true;
      }
      return { n: n, capped: capped };
    }

    function updateCounts() {
      if (!isFav) {
        var all = S.tabs.all && S.tabs.all.querySelector('.count'), tc = queryOk() ? totalCount() : null;
        if (all) all.textContent = !queryOk() ? '–' : tc ? (tc.capped ? tc.n + '+' : String(tc.n)) : '…';
        if (S.countEl) S.countEl.textContent = !queryOk() ? '' : tc ? (tc.n === 1 ? T('col_nres_one') : T('col_nres', { n: (tc.capped ? tc.n + '+' : tc.n) })) : '';
      }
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
        // Comme Android : total de tous les favoris (chaînes, films, séries)
        var total = favKeyCount('live') + favKeyCount('movie') + favKeyCount('series');
        parts.push(T(total > 1 ? 'col_fav_total_many' : 'col_fav_total_one', { n: total }));
      } else if (!queryOk()) {
        parts.push(T('col_search_min'));
      } else if (!data) {
        parts.push(T('loading'));
      } else {
        // Comme Android : « Résultats pour « france » »
        parts.push(T('col_results_for', { q: String(S.query).trim() }) + (S.items.capped ? ' ' + T('col_capped', { n: MAX }) : ''));
      }
      S.help.textContent = parts.join('  ·  ');
    }

    function onLong(item, i) {
      App.toggleFav(item);
      if (isFav) {
        var data = loaded(S.kind);
        S.items = data ? favItems(data) : [];
        if (!S.items.length) {                    // plus rien : message « Aucune … en favori » (comme Android)
          var wasList = Nav.current === S.list;
          renderContent();
          if (wasList) Nav.focus(S.tabs[S.kind]);
        } else if (S.kind === 'live') S.list.setItems(S.items, true);
        else { S.list.setItems(S.items); S.list.setIndex(Math.min(i, S.items.length - 1)); }
        updateFavClear();
      } else {
        S.list.redraw();
      }
      updateCounts();
      updateHelp();
    }

    /** Favoris : bouton « Vider les chaînes / films / séries » seulement s'il y a quelque chose à vider */
    function updateFavClear() {
      if (!isFav || !S.favClear) return;
      var show = favKeyCount(S.kind) > 0;
      S.favClear.querySelector('.t').textContent = T('col_clear_' + S.kind);
      S.favClear.style.display = show ? '' : 'none';
      S.favClear.classList.toggle('focusable', show);
    }

    function emptyFn() {
      return isFav ? emptyState(T('col_no_fav_' + S.kind), T('col_fav_empty_help'))
        : emptyState(T('col_no_result'), T('col_no_result_hint'));
    }

    /* ---------------- Recherche de chaînes : aperçu et programme (comme l'écran Direct) */
    var PV_PAGE = isFav ? { x: 150 + 784, y: 300, w: 946, h: 400 } : { x: 150 + 784, y: 350, w: 946, h: 330 };   // position de l'aperçu à l'écran
    var LIST_H = isFav ? CONTENT_H - 24 : 640;
    var TABS = isFav ? KINDS : [{ kind: 'all', icon: '', label: 'col_all' }].concat(KINDS);

    function setPv(text) {
      if (!S.pvState) return;
      S.pvState.textContent = text || '';
      S.pvState.classList.toggle('on', !!text);
    }

    function startPreview(ch, i) {
      S.pv = ch; S.pvErr = false;
      S.list.selectedId = ch.id;
      S.list.redraw();
      S.pvTag.textContent = (i + 1) + '  ' + U.splitTitle(ch.name).title;
      S.pvBox.classList.remove('err');
      S.pvBox.classList.add('playing');
      setPv(T('col_pv_loading'));
      Player.setRect(PV_PAGE);
      UI.videoHole(S.bg, PV_PAGE);
      Player.play(ch.url, {
        onState: function (st) {
          if (!connected() || S.pv !== ch) return;
          if (st === 'playing') setPv(null); else if (st === 'buffering') setPv(T('col_pv_loading'));
        },
        onError: function () {
          if (!connected() || S.pv !== ch) return;
          S.pvErr = true;
          UI.videoHole(S.bg, null);
          S.pvBox.classList.remove('playing');
          S.pvBox.classList.add('err');
          setPv(T('col_pv_error'));
        }
      }, { live: true });
    }

    function stopPreview() {
      if (!S) return;
      if (S.pv) { Player.stop(); Player.setRect(null); }
      if (S.bg) UI.videoHole(S.bg, null);
      S.pv = null; S.pvErr = false;
    }

    function channelFocused(ch) {
      if (!ch) return;
      renderProg(ch);
      clearTimeout(S.epgTimer);
      S.epgTimer = setTimeout(function () {       // pas de requête pour chaque chaîne survolée rapidement
        if (!connected()) return;
        App.epg(ch).then(function () { if (connected() && S.progCh === ch) renderProg(ch); });
      }, 350);
    }

    function renderProg(ch) {
      var box = S.prog;
      if (!box) return;
      S.progCh = ch;
      box.innerHTML = '';
      if (!ch) { box.appendChild(el('div.lv-info', { text: T('col_pick_channel') })); return; }
      var idx = S.items.indexOf(ch);
      box.appendChild(el('div.lv-ch', null, [
        idx >= 0 ? el('span.lv-medal', { text: String(idx + 1) }) : null,
        el('div.lv-chname.ellipsis', { text: U.splitTitle(ch.name).title }),
        App.isFav(ch) ? el('span.accent', { text: '★', style: { fontSize: '30px' } }) : null
      ]));
      var e = App.state.epg[ch.id], list = e ? e.list : null;
      if (!list) { box.appendChild(el('div.lv-info', { text: T('col_epg_loading') })); return; }
      var now = Date.now(), ci = -1, i;
      for (i = 0; i < list.length; i++) if (list[i].start <= now && now < list[i].end) { ci = i; break; }
      var next = [];
      for (i = 0; i < list.length && next.length < 1; i++) if (i !== ci && list[i].start >= now) next.push(list[i]);
      if (ci < 0 && !next.length) { box.appendChild(el('div.lv-info', { text: T('col_epg_none') })); return; }
      if (ci >= 0) {
        var p = list[ci], pct = p.end > p.start ? Math.max(0, Math.min(100, (now - p.start) * 100 / (p.end - p.start))) : 0;
        box.appendChild(el('div.lv-cur', null, [
          el('div.lv-ctop', null, [el('div.lv-ptitle.ellipsis', { text: p.title || '—' }), el('span.lv-ptime', { text: U.hhmm(p.start) + ' – ' + U.hhmm(p.end) })]),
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

    function updateClear() {
      if (!S.clearBtn) return;
      var show = !!S.query;
      S.clearBtn.style.display = show ? '' : 'none';
      if (S.top) S.top.classList.toggle('has-clear', show);
      S.clearBtn.classList.toggle('focusable', show);
    }

    function renderContent() {
      var hadFocus = S.list && Nav.current === S.list;
      stopPreview();
      clearTimeout(S.epgTimer);
      S.prog = null; S.pvBox = null;
      var tok = S.token = {};
      var content = S.content;
      content.innerHTML = '';
      if (S.list && Nav.unregister) Nav.unregister(S.list);   // l'ancienne liste de résultats est libérée
      S.list = null;
      S.items = [];

      if (!isFav && !queryOk()) {
        renderHome();
        updateHelp();
        if (hadFocus) Nav.focus(S.input);
        return;
      }

      if (S.kind === 'all') { renderAll(hadFocus, tok); return; }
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
      updateFavClear();
      if (isFav && !items.length) {               // comme Android : grand message centré
        content.appendChild(emptyFn());
        updateHelp();
        if (hadFocus) Nav.focus(S.tabs[kind]);
        return;
      }
      if (kind === 'live') {
        // Comme Android : chaînes à gauche, aperçu vidéo et programme de la chaîne survolée à droite
        if (window.LPLive) LPLive.css();
        var lw = el('div.panel.col-listwrap.col-split');
        content.appendChild(lw);
        S.list = new UI.VList({
          height: LIST_H, rowH: 104, items: items, index: idx,
          idOf: function (c) { return c.id; },
          render: function (it, i, st) { return UI.channelRow(it, i, st, { fav: App.isFav(it) }); },
          onFocus: function (it) { channelFocused(it); },
          onSelect: function (it, i) {
            if (S.pv && S.pv.id === it.id && Player.state !== 'idle' && !S.pvErr) App.go('playback', { list: S.items.map(function (c) { return { title: U.splitTitle(c.name).title, url: c.url, logo: c.logo, item: c }; }), index: i, live: true });
            else startPreview(it, i);
          },
          onLong: onLong,
          empty: emptyFn
        });
        lw.appendChild(S.list.el);
        S.pvState = el('div.pv-state');
        S.pvTag = el('div.pv-tag.ellipsis');
        S.pvBox = el('div.col-pv', { 'data-live': T('col_live_badge') }, [
          el('div.pv-hint', null, [el('div.pv-play', { text: '▶' }), el('div', { text: T('col_pv_hint') })]),
          S.pvTag, S.pvState
        ]);
        content.appendChild(S.pvBox);
        S.prog = el('div.lv-prog');
        content.appendChild(el('div.col-progwrap.lv-screen', null, [S.prog]));
        renderProg(null);                         // comme Android : programme affiché quand une chaîne est survolée
        updateHelp();
        if (hadFocus) Nav.focus(items.length ? S.list : S.tabs[kind]);
        return;
      }
      {
        S.list = new UI.VGrid({
          width: 1740, height: LIST_H, cols: 6, cellW: 290, cellH: 540, items: items,   // 6 colonnes comme Android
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

    /** Titre avec les lettres trouvées en or. */
    function hl(name) {
      var title = U.splitTitle(name).title || name || '', q = String(S.query).trim();
      var i = title.toLowerCase().indexOf(q.toLowerCase());
      if (!q || i < 0) return [document.createTextNode(title)];
      return [document.createTextNode(title.slice(0, i)), el('mark', { text: title.slice(i, i + q.length) }), document.createTextNode(title.slice(i + q.length))];
    }

    /** Les titres qui commencent par le mot cherché d'abord. */
    function ranked(list) {
      var q = norm(S.query).trim(), a = [], b = [];
      list.forEach(function (it) { (norm(U.splitTitle(it.name).title).indexOf(q) === 0 ? a : b).push(it); });
      return a.concat(b);
    }

    /** Recherche vide : recherches récentes (OK = relancer, appui long = retirer) et astuces. */
    function renderHome() {
      var box = el('div.srch-home'), rec = recentList();
      if (rec.length) {
        var row = el('div.srch-rc-row');
        rec.forEach(function (q) {
          var c = el('div.srch-rc.focusable', null, [el('i', { text: '↺' }), document.createTextNode(q)]);
          c.addEventListener('select', function () {
            clearTimeout(S.timer);
            S.input.value = q;
            setQuery(q);
            var f = S.content.querySelector('.focusable');
            Nav.focus(f || S.input);
          });
          c.addEventListener('longselect', function () {
            removeRecent(q);
            UI.toast(T('col_recent_rm'), 1500);
            var next = c.nextSibling || c.previousSibling;
            if (next) { c.parentNode.removeChild(c); Nav.focus(next); } else { renderContent(); Nav.focus(S.input); }
          });
          row.appendChild(c);
        });
        box.appendChild(el('div.srch-st', { text: T('col_recent') }));
        box.appendChild(row);
      }
      var tips = el('div.srch-tips');
      // pas d'émoji : les vieilles télés n'en ont pas toutes
      [['TV', 1], ['Aa', 2], ['★', 3]].forEach(function (t) {
        tips.appendChild(el('div.srch-tc', null, [el('div.ic', { text: t[0] }), el('div.t', { text: T('col_tip' + t[1] + '_t') }), el('div.d', { text: T('col_tip' + t[1] + '_d') })]));
      });
      box.appendChild(el('div.srch-st', { text: T('col_tips') }));
      box.appendChild(tips);
      S.content.appendChild(box);
    }

    /** Âge conseillé sur les affiches (numéro TMDB de la liste ; relais du serveur, jamais le fournisseur), une affiche après l'autre. */
    function fillAges(list, tok) {
      var A = window.LPAudience;
      if (!A || !A.byTmdb) return;
      (function next(i) {
        if (i >= list.length || tok !== S.token || !connected()) return;
        var it = list[i].it, badge = list[i].badge;
        A.byTmdb(it.tmdb, it.kind === 'series').then(function (age) {
          if (tok !== S.token) return;
          if (age != null) { badge.textContent = age <= 0 ? 'TP' : age + '+'; badge.style.display = ''; }
          next(i + 1);
        });
      })(0);
    }

    /** Onglet « Tout » : chaînes en cartes, puis films et séries en affiches. */
    function renderAll(hadFocus, tok) {
      var content = S.content, missing = null;
      for (var i = 0; i < KINDS.length; i++) if (!loaded(KINDS[i].kind)) { missing = KINDS[i].kind; break; }
      if (missing) {
        updateHelp();
        if (!App.state.provider) { content.appendChild(UI.message(T('col_no_source'))); return; }
        content.appendChild(window.LPLoader(T('loading'), 'search'));
        var p;
        try { p = App.catalog(missing); } catch (e) { p = Promise.reject(e); }
        p.then(function () {
          if (tok !== S.token || !connected()) return;
          updateCounts(); renderContent();
        }, function (e) {
          if (tok !== S.token || !connected()) return;
          content.innerHTML = '';
          content.appendChild(UI.message(Net.friendly(e), 'danger'));
        });
        return;
      }
      var live = ranked(results('live', loaded('live'))), mov = results('movie', loaded('movie')), ser = results('series', loaded('series'));
      var vod = ranked(mov.concat(ser));
      updateCounts();
      if (!live.length && !vod.length) { content.appendChild(emptyFn()); if (hadFocus) Nav.focus(S.tabs.all); return; }
      var box = el('div');
      var first = null;
      function sec(label, n) { return el('div.srch-st', null, [document.createTextNode(label), el('span', { text: n === 1 ? T('col_nres_one') : T('col_nres', { n: n }) })]); }
      if (live.length) {
        var lcat = prep('live', loaded('live')).cats, row = el('div.srch-row');
        live.slice(0, 5).forEach(function (ch, i) {
          var t = U.splitTitle(ch.name).title || '?';
          var card = el('div.srch-ch.focusable', null, [
            el('div.lg', null, [ch.logo ? el('img', { src: ch.logo, onerror: function () { this.remove(); } }) : t.slice(0, 2).toUpperCase()]),
            el('div.tx', null, [el('div.t', null, hl(ch.name)), el('div.s', null, [el('b', { text: T('col_live_now') }), document.createTextNode(lcat[ch.cat] ? ' · ' + lcat[ch.cat] : '')])])
          ]);
          card.addEventListener('select', function () {
            App.go('playback', { list: live.map(function (c) { return { title: U.splitTitle(c.name).title, url: c.url, logo: c.logo, item: c }; }), index: i, live: true });
          });
          card.addEventListener('longselect', function () { App.toggleFav(ch); UI.toast(App.isFav(ch) ? '★' : '☆', 1200); });
          row.appendChild(card);
          if (!first) first = card;
        });
        box.appendChild(sec(T('col_live'), live.length));
        box.appendChild(row);
      }
      if (vod.length) {
        var prow = el('div.srch-row'), mc = prep('movie', loaded('movie')).cats, sc = prep('series', loaded('series')).cats, ages = [];
        vod.slice(0, 7).forEach(function (it) {
          var fav = el('span.fv', { text: App.isFav(it) ? '♥' : '' });
          var badge = el('span.rt', { style: { display: 'none' } });   // âge conseillé, affiché dès qu'il est connu
          if (it.tmdb) ages.push({ it: it, badge: badge });
          var im = el('div.im', it.logo ? { style: { backgroundImage: 'url("' + it.logo.replace(/"/g, '%22') + '"), linear-gradient(160deg, #3b1a63, #140a22)' } } : { text: (U.splitTitle(it.name).title || '?').slice(0, 2).toUpperCase() }, [
            badge, fav
          ]);
          var cat = (it.kind === 'series' ? sc : mc)[it.cat];
          var card = el('div.srch-pt.focusable', null, [im, el('div.t', null, hl(it.name)),
            el('div.s', { text: T(it.kind === 'series' ? 'col_serie' : 'col_film') + (cat ? ' · ' + cat : '') })]);
          card.addEventListener('select', function () { App.go('sheet', { item: it }); });
          card.addEventListener('longselect', function () { App.toggleFav(it); fav.textContent = App.isFav(it) ? '♥' : ''; });
          prow.appendChild(card);
          if (!first) first = card;
        });
        box.appendChild(sec(T('col_sec_mv'), vod.length));
        box.appendChild(prow);
        fillAges(ages, tok);
      }
      content.appendChild(box);
      if (hadFocus && first) Nav.focus(first._zone || first);
    }

    function selectKind(kind) {
      if (kind === S.kind) {
        if (S.list && S.items.length) Nav.focus(S.list);   // OK sur l'onglet déjà choisi : aller au contenu
        return;
      }
      S.kind = kind;
      TABS.forEach(function (k) { S.tabs[k.kind].classList.toggle('selected', k.kind === kind); });
      S.restoreIndex = 0;
      renderContent();
    }

    function setQuery(q) {
      if (q === S.query) return;
      S.query = q;
      S.results = {};
      updateClear();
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
        S = { kind: r.kind || params.kind || (isFav ? 'live' : 'all'), query: r.query || '', restoreIndex: r.index || 0, focusList: !!r.focusList,
          results: {}, items: [], list: null, tabs: {}, timer: null, token: null, input: null };
        if (!(S.kind === 'live' || S.kind === 'movie' || S.kind === 'series' || (!isFav && S.kind === 'all'))) S.kind = isFav ? 'live' : 'all';

        var root = S.root = el('div.col-screen');
        // Fond dans un calque à part, percé à l'endroit de l'aperçu (sinon la vidéo de la télé est cachée).
        // Favoris et Recherche partagent la même mise en page (comme sur Android).
        root.classList.add('col-search');
        S.bg = el('div.col-bg');
        root.appendChild(S.bg);
        root.appendChild(UI.header(T(isFav ? 'col_fav_title' : 'col_search_title')));
        root.appendChild(window.LPRail(isFav ? 'favorites' : 'search'));
        root.classList.add('lp-dark');
        if (!isFav) root.classList.add('col-s2');

        var bar = el('div.col-bar');
        TABS.forEach(function (k) {
          var t = UI.tab(isFav ? k.icon : null, T(k.label), '…', k.kind === S.kind, function () { selectKind(k.kind); });
          S.tabs[k.kind] = t;
          bar.appendChild(t);
        });

        if (isFav) {
          bar.appendChild(el('div.col-spacer'));
          S.favClear = UI.button(T('col_clear_' + S.kind), '🗑', { onSelect: askClear });
          bar.appendChild(S.favClear);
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
          var top = S.top = el('div.srch-top', null, [input, el('div.srch-mg')]);
          S.countEl = el('div.srch-n');
          top.appendChild(S.countEl);
          S.clearBtn = UI.button(T('col_erase'), '✕', { onSelect: function () {
            clearTimeout(S.timer);
            input.value = '';
            setQuery('');
            Nav.focus(input);
          } });
          top.appendChild(S.clearBtn);
          root.appendChild(top);
          updateClear();
        }
        root.appendChild(bar);
        if (!isFav) {
          var fk = function (k, txt) { return el('div', null, [el('b', { text: k }), document.createTextNode(txt)]); };
          root.appendChild(el('div.srch-foot', null, [fk('OK', T('col_f_ok')), fk('▲ ▼', T('col_f_rows')), fk(T('col_f_long_key'), T('col_f_long')), fk(T('set_k_back_key'), T('col_f_back'))]));
        }

        S.help = el('div.col-help');
        root.appendChild(S.help);
        S.content = el('div.col-content');
        root.appendChild(S.content);

        updateCounts();
        renderContent();
        // Recherche : noms préparés pendant qu'on ouvre le clavier, pour que la 1re recherche réponde vite
        if (!isFav) {
          var s0 = S, kinds = ['movie', 'series', 'live'];
          var warm = function () {
            if (S !== s0 || !kinds.length) return;
            var k = kinds.shift(), d = loaded(k);
            if (d) prep(k, d);
            setTimeout(warm, 150);
          };
          setTimeout(warm, 400);   // après l'affichage de l'écran
        }
        return root;
      },

      firstFocus: function () {
        if (S.focusList && S.list && S.items.length) return S.list;
        return isFav ? S.tabs[S.kind] : S.input;
      },

      saveState: function () {
        if (!isFav && queryOk()) addRecent(S.query);   // on quitte la Recherche vers un résultat : recherche gardée
        return { kind: S.kind, query: S.query, index: S.list ? S.list.index : 0, focusList: !!S.list && Nav.current === S.list };
      },

      leave: function () {
        if (!S) return;
        stopPreview();
        clearTimeout(S.timer);
        clearTimeout(S.epgTimer);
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
