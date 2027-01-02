/* Life Player · écran « Réglages » : abonnement, lecture, langue, à propos.
   Compatible télés Samsung 2018 (Chromium 56) : pas de ?. ni ?? ni spread ni async, pas de CSS grid ni de « gap » flex. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      set_title: 'Réglages',
      set_tab_account: 'Abonnement',
      set_nav_account: 'Compte et playlists', set_nav_about: 'À propos et aide', set_nav_terms: 'Conditions d\'utilisation',
      set_sum_pl1: '1 playlist', set_sum_pln: '{n} playlists', set_sum_live: 'Flux {f}', set_sum_fav0: 'Aucun favori', set_sum_fav: '{n} favoris',
      set_sum_version: 'Version {v} · télécommande', set_sum_terms: 'Ce que Life Player fait et ne fait pas',
      set_pl_long: 'Appui long sur OK sur une playlist : la renommer ou la supprimer', set_pl_until: 'abonnement jusqu\'au {d}',
      set_pl_name: 'Nom de la playlist (laissez vide pour afficher l\'adresse)', set_pl_save: 'Enregistrer', set_pl_del: 'Supprimer',
      set_pl_del_q: 'Supprimer la playlist « {n} » de cette télé ?', set_maint: 'Entretien',
      set_f_nav: 'Choisir une rubrique', set_f_enter: 'Entrer dans la rubrique', set_f_ok: 'Valider', set_f_back: 'Revenir', set_f_long: 'Appui long',
      set_tab_playback: 'Lecture',
      set_tab_language: 'Langue',
      set_tab_about: 'À propos',
      set_tab_terms: 'CGU', set_help_terms: 'Les règles d\'utilisation de Life Player · ▲▼ pour lire',
      set_terms_title: 'Conditions générales d\'utilisation', set_terms_updated: 'Dernière mise à jour : 1er décembre 2026',
      set_terms_body: '1. Objet\nLife Player est une application de lecture multimédia. Elle permet de lire des listes de lecture (playlists M3U ou codes Xtream) que l\'utilisateur ajoute lui-même. Les présentes conditions encadrent l\'utilisation de l\'application.\n\n' +
        '2. Aucun contenu fourni\nLife Player ne fournit, ne vend, n\'héberge et ne diffuse aucun contenu : aucune chaîne, aucun film, aucune série. L\'application est livrée sans aucune playlist. Life Player n\'a aucun lien avec les fournisseurs de playlists et ne vérifie pas leur contenu.\n\n' +
        '3. Responsabilité de l\'utilisateur\nL\'utilisateur est seul responsable des playlists et des contenus qu\'il ajoute et regarde avec Life Player. Il s\'engage à n\'utiliser que des contenus qu\'il a le droit de lire, dans le respect des lois de son pays et des droits d\'auteur. Life Player ne peut être tenu responsable d\'une utilisation contraire à la loi.\n\n' +
        '4. Activation et accès\nCertaines fonctions nécessitent l\'activation de l\'appareil sur le site Life Player, à l\'aide de l\'adresse MAC et du code de l\'appareil. L\'accès (période d\'essai, abonnement ou accès à vie) concerne uniquement l\'application, jamais un contenu. Life Player peut suspendre l\'accès en cas d\'abus ou d\'utilisation frauduleuse.\n\n' +
        '5. Données personnelles\nLife Player enregistre sur l\'appareil la playlist, son nom, les favoris et les réglages. Pour l\'activation, l\'adresse MAC, le code de l\'appareil et, si l\'utilisateur l\'envoie depuis le site, la playlist sont conservés par notre service d\'activation. Ces données ne sont ni vendues ni partagées, et servent uniquement au fonctionnement de l\'application. L\'utilisateur peut demander leur suppression à tout moment.\n\n' +
        '6. Disponibilité\nL\'application est fournie « en l\'état ». La qualité et la disponibilité des vidéos dépendent uniquement du fournisseur de la playlist et de la connexion Internet de l\'utilisateur. Life Player ne garantit pas que chaque vidéo pourra être lue.\n\n' +
        '7. Mises à jour\nLife Player peut proposer des mises à jour pour améliorer l\'application ou corriger des problèmes. Les présentes conditions peuvent évoluer ; la version en vigueur est toujours consultable dans les Réglages.\n\n' +
        '8. Logiciels tiers\nLife Player utilise des composants libres et le lecteur vidéo intégré à la télévision. Leurs licences restent applicables.\n\n' +
        '9. Acceptation\nL\'utilisation de Life Player vaut acceptation des présentes conditions. Si vous ne les acceptez pas, n\'utilisez pas l\'application.',
      set_reload: 'Recharger',
      set_reloaded: 'Listes effacées : elles seront rechargées à la prochaine ouverture.',
      set_help_account: 'Votre playlist, son expiration, le rechargement et le changement d\'abonnement',
      set_help_playback: 'Format du flux en direct',
      set_help_language: 'Langue des menus et des textes de l\'appli',
      set_help_about: 'Version de l\'appli, appareil et aide-mémoire de la télécommande',
      set_ok_hint: 'OK : choisir ou modifier', set_reload_lists: 'Recharger les listes',
      set_qr_title: 'Depuis votre téléphone',
      set_playback_footer: 'OK sur un réglage pour changer sa valeur. Le changement s\'applique à la prochaine lecture.',
      set_playlist: 'Playlist', set_rename: 'Renommer la playlist (laissez vide pour afficher l\'adresse)', set_rename_ph: 'Ex. : Salon, Abonnement famille',
      set_type: 'Type',
      set_expiry: 'Expiration de l\'abonnement',
      set_mac: 'Adresse MAC',
      set_code: 'Code de l\'appareil',
      set_access: 'Accès Life Player',
      set_change: 'Changer d\'abonnement',
      set_change_q: 'Changer d\'abonnement ? La playlist actuelle sera retirée de cette télé.',
      set_change_yes: 'Changer',
      set_pl_title: 'Mes playlists', set_pl_help: 'OK sur une playlist pour l\'utiliser. Jusqu\'à {n} playlists sur cette télé.',
      set_pl_current: 'En cours', set_pl_use: 'Utiliser', set_pl_add: 'Ajouter une playlist',
      set_pl_full: 'Nombre maximum atteint : supprimez une playlist pour en ajouter une autre.',
      set_pl_remove: 'Supprimer cette playlist', set_pl_remove_q: 'Supprimer la playlist en cours de cette télé ?', set_pl_remove_yes: 'Supprimer',
      set_qr_text: 'Scannez avec le téléphone pour envoyer votre playlist',
      set_opt_format: 'Format du flux en direct',
      set_opt_format_desc: 'Essayez HLS si certaines chaînes ne se lancent pas ou coupent souvent',
      set_opt_format_note: 'appliqué au prochain chargement des chaînes',
      set_opt_pic: 'Taille de l\'image', set_opt_pic_desc: 'Image entière : rien n\'est coupé · Plein écran : remplit l\'écran, bords coupés · Étirée : remplit l\'écran, image déformée', set_opt_pic_note: 'pour les chaînes, films et séries ; modifiable aussi pendant un film',
      set_saved: '{label} : {value} — {note}',
      set_lang_desc: 'Choisissez la langue de l\'application · Choose the app language',
      set_lang_auto: 'Automatique (langue de la télé)',
      set_lang_current: 'Actuellement : {lang}',
      set_tab_theme: 'Thème', set_help_theme: 'Choisissez l\'apparence de l\'appli, le changement est immédiat.',
      set_theme_gold: 'Noir, violet et or', set_theme_diamond: 'Diamant améthyste', set_theme_blue: 'Noir, bleu électrique et or', set_theme_zellige: 'Mosaïque, bleu royal et or',
      set_theme_colors: 'Couleurs', set_theme_dia: 'Style Diamant', set_theme_dia_short: 'Diamant', set_theme_dia_help: 'Matelassé en pointes de diamant, avec le violet comme avec le bleu.', set_theme_z3d: 'Mosaïque 3D', set_theme_z3d_help: 'Carreaux en relief : émail brillant, biseaux et joints creusés.',
      set_theme_on: 'Activé', set_theme_off: 'Désactivé',
      set_version: 'Version', set_ui_online: 'interface du {v}', set_ui_local: 'interface installée (hors ligne)',
      set_model: 'Modèle de la télé', set_agesrc: 'Âge conseillé', set_agesrc_v: 'TMDB et Wikidata',
      set_keys: 'Télécommande',
      set_k_ok: 'Ouvrir, valider',
      set_k_long_key: 'OK (appui long)',
      set_k_long: 'Ajouter / retirer des favoris',
      set_k_ch: 'Chaîne suivante / précédente',
      set_k_down: 'Pendant un film : audio et sous-titres',
      set_k_back_key: 'Retour',
      set_k_back: 'Revenir à l\'écran précédent',
      set_tab_favorites: 'Favoris',
      set_help_favorites: 'Vos chaînes, films, séries et radios préférés.',
      set_fav_live: 'Chaînes favorites', set_fav_movie: 'Films favoris', set_fav_series: 'Séries favorites', set_fav_radio: 'Radios favorites',
      set_fav_view: 'Voir mes favoris', set_fav_clear: 'Vider les favoris',
      set_fav_clear_q: 'Retirer tous les favoris (chaînes, films, séries et radios) ?', set_fav_clear_yes: 'Vider', set_fav_cleared: 'Favoris vidés',
      set_fav_tip: 'Astuce : un appui long sur OK ajoute ou retire un favori, partout dans l\'appli.'
    },
    en: {
      set_title: 'Settings',
      set_tab_account: 'Subscription',
      set_nav_account: 'Account and playlists', set_nav_about: 'About and help', set_nav_terms: 'Terms of use',
      set_sum_pl1: '1 playlist', set_sum_pln: '{n} playlists', set_sum_live: '{f} stream', set_sum_fav0: 'No favorites', set_sum_fav: '{n} favorites',
      set_sum_version: 'Version {v} · remote control', set_sum_terms: 'What Life Player does and doesn\'t do',
      set_pl_long: 'Long press OK on a playlist: rename or delete it', set_pl_until: 'subscription until {d}',
      set_pl_name: 'Playlist name (leave empty to show its address)', set_pl_save: 'Save', set_pl_del: 'Delete',
      set_pl_del_q: 'Delete the playlist « {n} » from this TV?', set_maint: 'Maintenance',
      set_f_nav: 'Choose a section', set_f_enter: 'Open the section', set_f_ok: 'Confirm', set_f_back: 'Go back', set_f_long: 'Long press',
      set_tab_playback: 'Playback',
      set_tab_language: 'Language',
      set_tab_about: 'About',
      set_tab_terms: 'Terms of use', set_help_terms: 'The rules for using Life Player · ▲▼ to read',
      set_terms_title: 'Terms of use', set_terms_updated: 'Last updated: December 1, 2026',
      set_terms_body: '1. Purpose\nLife Player is a media player application. It plays playlists (M3U playlists or Xtream codes) that users add themselves. These terms govern the use of the application.\n\n' +
        '2. No content provided\nLife Player does not provide, sell, host or broadcast any content: no channels, no movies, no series. The application comes without any playlist. Life Player has no connection with playlist providers and does not check their content.\n\n' +
        '3. User responsibility\nUsers are solely responsible for the playlists and content they add and watch with Life Player. They agree to only use content they have the right to play, in compliance with the laws of their country and with copyright. Life Player cannot be held liable for any unlawful use.\n\n' +
        '4. Activation and access\nSome features require the device to be activated on the Life Player website, using the device\'s MAC address and code. Access (trial, subscription or lifetime) only concerns the application, never any content. Life Player may suspend access in case of abuse or fraudulent use.\n\n' +
        '5. Personal data\nLife Player stores the playlist, its name, favorites and settings on the device. For activation, the MAC address, the device code and, if the user sends it from the website, the playlist are kept by our activation service. This data is neither sold nor shared, and is only used to run the application. Users may ask for its deletion at any time.\n\n' +
        '6. Availability\nThe application is provided “as is”. The quality and availability of videos depend solely on the playlist provider and on the user\'s Internet connection. Life Player does not guarantee that every video can be played.\n\n' +
        '7. Updates\nLife Player may offer updates to improve the application or fix issues. These terms may change; the current version can always be read in Settings.\n\n' +
        '8. Third-party software\nLife Player uses open-source components and the TV\'s built-in video player. Their licenses remain applicable.\n\n' +
        '9. Acceptance\nUsing Life Player means accepting these terms. If you do not accept them, do not use the application.',
      set_reload: 'Reload',
      set_reloaded: 'Lists cleared: they will be reloaded next time you open them.',
      set_help_account: 'Your playlist, its expiry, reloading and changing subscription',
      set_help_playback: 'Live stream format',
      set_help_language: 'Language of the app menus and texts',
      set_help_about: 'App version, device and remote control cheat sheet',
      set_ok_hint: 'OK: select or change', set_reload_lists: 'Reload lists',
      set_qr_title: 'From your phone',
      set_playback_footer: 'Press OK on a setting to change its value. The change applies to the next playback.',
      set_playlist: 'Playlist', set_rename: 'Rename the playlist (leave empty to show the address)', set_rename_ph: 'E.g. Living room, Family plan',
      set_type: 'Type',
      set_expiry: 'Subscription expiry',
      set_mac: 'MAC address',
      set_code: 'Device code',
      set_access: 'Life Player access',
      set_change: 'Change subscription',
      set_change_q: 'Change subscription? The current playlist will be removed from this TV.',
      set_change_yes: 'Change',
      set_pl_title: 'My playlists', set_pl_help: 'Press OK on a playlist to use it. Up to {n} playlists on this TV.',
      set_pl_current: 'Current', set_pl_use: 'Use', set_pl_add: 'Add a playlist',
      set_pl_full: 'Maximum reached: delete a playlist to add another one.',
      set_pl_remove: 'Delete this playlist', set_pl_remove_q: 'Delete the current playlist from this TV?', set_pl_remove_yes: 'Delete',
      set_qr_text: 'Scan with your phone to send your playlist',
      set_opt_format: 'Live stream format',
      set_opt_format_desc: 'Try HLS if some channels don\'t start or keep cutting out',
      set_opt_format_note: 'applied the next time channels are loaded',
      set_opt_pic: 'Picture size', set_opt_pic_desc: 'Fit: nothing is cut · Fill screen: fills the screen, edges cut · Stretched: fills the screen, picture distorted', set_opt_pic_note: 'for channels, movies and series; can also be changed during a movie',
      set_saved: '{label}: {value} — {note}',
      set_lang_desc: 'Choisissez la langue de l\'application · Choose the app language',
      set_lang_auto: 'Automatic (TV language)',
      set_lang_current: 'Current: {lang}',
      set_tab_theme: 'Theme', set_help_theme: 'Pick the look of the app, it changes right away.',
      set_theme_gold: 'Black, Purple & Gold', set_theme_diamond: 'Amethyst Diamond', set_theme_blue: 'Black, Electric Blue & Gold', set_theme_zellige: 'Mosaic, Royal Blue & Gold',
      set_theme_colors: 'Colours', set_theme_dia: 'Diamond style', set_theme_dia_short: 'Diamond', set_theme_dia_help: 'Diamond-point quilting, with purple or blue.', set_theme_z3d: 'Mosaic 3D', set_theme_z3d_help: 'Raised tiles: glossy enamel, bevelled edges and recessed joints.',
      set_theme_on: 'On', set_theme_off: 'Off',
      set_version: 'Version', set_ui_online: 'interface of {v}', set_ui_local: 'installed interface (offline)',
      set_model: 'TV model', set_agesrc: 'Age ratings', set_agesrc_v: 'TMDB and Wikidata',
      set_keys: 'Remote control',
      set_k_ok: 'Open, confirm',
      set_k_long_key: 'OK (long press)',
      set_k_long: 'Add to / remove from favorites',
      set_k_ch: 'Next / previous channel',
      set_k_down: 'During a movie: audio and subtitles',
      set_k_back_key: 'Back',
      set_k_back: 'Go back to the previous screen',
      set_tab_favorites: 'Favorites',
      set_help_favorites: 'Your favorite channels, movies, series and radios.',
      set_fav_live: 'Favorite channels', set_fav_movie: 'Favorite movies', set_fav_series: 'Favorite series', set_fav_radio: 'Favorite radios',
      set_fav_view: 'View my favorites', set_fav_clear: 'Clear favorites',
      set_fav_clear_q: 'Remove all favorites (channels, movies, series and radios)?', set_fav_clear_yes: 'Clear', set_fav_cleared: 'Favorites cleared',
      set_fav_tip: 'Tip: a long press on OK adds or removes a favorite, anywhere in the app.'
    }
  });

  /** Version réellement en service : numéro du paquet installé + date de l'interface chargée depuis lifeplayertv.com/tv
      (ou « installée » si la télé a démarré sur sa copie locale). */
  function appVersion() {
    var pkg = '';
    try { pkg = tizen.application.getCurrentApplication().appInfo.version; } catch (e) { pkg = ''; }
    var src = String(window.LP_SOURCE || ''), v = src.indexOf('remote ') === 0 ? src.slice(7) : '';
    var m = v.match(/^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})/);
    var ui = m ? T('set_ui_online', { v: m[3] + '/' + m[2] + '/' + m[1] + ' ' + m[4] + ':' + m[5] }) : T('set_ui_local');
    return 'Life Player ' + (window.LP_APP_VERSION ? window.LP_APP_VERSION + '  ·  Samsung ' : 'Samsung ') + (pkg || '1.1') + '  ·  ' + ui;
  }
  // Rubriques de la colonne de gauche : nom + état actuel en une ligne (summary)
  var SECTIONS = [
    { id: 'account', icon: '👤', label: 'set_nav_account' },
    { id: 'playback', icon: '▶', label: 'set_tab_playback' },
    { id: 'favorites', icon: '★', label: 'set_tab_favorites' },
    { id: 'language', icon: '🌐', label: 'set_tab_language' },
    { id: 'theme', icon: '◆', label: 'set_tab_theme' },
    { id: 'about', icon: 'ℹ', label: 'set_nav_about' },
    { id: 'terms', icon: '§', label: 'set_nav_terms' }
  ];

  function summary(id) {
    try {
      if (id === 'account') {
        var n = App.state.playlists.length;
        return { gold: Panel.label(), rest: n ? (n === 1 ? T('set_sum_pl1') : T('set_sum_pln', { n: n })) : '' };
      }
      if (id === 'playback') {
        var pic = U.store.get('pic_size', 'fit');
        return { rest: T('set_sum_live', { f: U.store.get('live_format', 'ts') === 'm3u8' ? 'HLS' : 'TS' }) + ' · ' + T(pic === 'zoom' ? 'pb_fmt_zoom' : pic === 'stretch' ? 'pb_fmt_stretch' : 'pb_fmt_fit') };
      }
      if (id === 'favorites') {
        var radios = U.store.get('radio_favorites', []) || [], f = App.state.favorites.length + radios.length;
        return { rest: f ? T('set_sum_fav', { n: f }) : T('set_sum_fav0') };
      }
      if (id === 'language') { var c = I18N.choice(); return { rest: c === 'fr' ? 'Français' : c === 'en' ? 'English' : T('set_lang_auto') }; }
      if (id === 'theme') return { rest: T(App.theme() === 2 ? 'set_theme_blue' : App.theme() === 3 ? 'set_theme_zellige' : 'set_theme_gold') + (App.diamond() ? ' · ' + T('set_theme_dia_short') : '') + (App.theme() === 3 && App.zellige3d() ? ' · ' + T('set_theme_z3d') : '') };
      if (id === 'about') return { rest: T('set_sum_version', { v: window.LP_APP_VERSION || '' }) };
      if (id === 'terms') return { rest: T('set_sum_terms') };
    } catch (e) {}
    return { rest: '' };
  }
  function updateSummaries() {
    if (!S || !S.subs) return;
    SECTIONS.forEach(function (s) {
      var box = S.subs[s.id], m = summary(s.id);
      if (!box) return;
      box.innerHTML = '';
      if (m.gold) box.appendChild(el('span.g', { text: m.gold }));
      if (m.gold && m.rest) box.appendChild(document.createTextNode(' · '));
      if (m.rest) box.appendChild(document.createTextNode(m.rest));
    });
  }

  function injectCss() {
    if (document.getElementById('css-settings')) return;
    var s = document.createElement('style');
    s.id = 'css-settings';
    s.textContent = [
      '.set-screen { position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: var(--bg); }',
      '.set-bar { position: absolute; left: 160px; right: 60px; top: 134px; height: 84px; display: flex; align-items: center; }',
      '.set-bar > * { margin-right: 14px; white-space: nowrap; flex-shrink: 0; }',
      
      '.set-screen .set-bar .tab.focused { background: var(--accent); color: var(--on-accent); border-color: #fff; }',
      '.set-bar > *:last-child { margin-right: 0; }',
      '.set-bar .set-spacer { flex: 1; }',
      '.set-help { position: absolute; left: 164px; right: 60px; top: 232px; font-size: 24px; color: var(--muted); }',
      '.set-panel { position: absolute; left: 160px; right: 60px; top: 276px; bottom: 40px; padding: 40px 54px; }',
      '.set-cols { display: flex; align-items: flex-start; }',
      '.set-main { flex: 1; min-width: 0; margin-right: 60px; }',
      '.set-line { display: flex; align-items: baseline; padding: 12px 0; border-bottom: 1px solid rgba(139,92,199,.25); }',
      '.set-k { width: 380px; flex: 0 0 380px; color: var(--muted); font-size: 26px; margin-right: 24px; }',
      '.set-v { flex: 1; min-width: 0; font-size: 30px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.set-actions { margin-top: 36px; }',
      '.set-qr { width: 400px; flex: 0 0 400px; display: flex; flex-direction: column; align-items: center; text-align: center; background: var(--panel-2); border-radius: 18px; padding: 34px 30px; }',
      '.set-qr-t { margin-top: 22px; font-size: 24px; line-height: 1.45; }',
      '.set-qr-site { margin-top: 10px; font-size: 24px; font-weight: 700; color: var(--accent); }',
      '.set-title { font-size: 36px; font-weight: 800; margin-bottom: 10px; }',
      '.set-desc { color: var(--muted); font-size: 24px; line-height: 1.4; margin-bottom: 30px; }',
      '.set-opt { display: flex; align-items: center; max-width: 1300px; padding: 24px 30px; border-radius: 16px; background: var(--panel-2); border: 4px solid transparent; }',
      '.set-opt.focused { background: var(--focus-bg); border-color: var(--accent); transform: scale(1.02); }',
      '.set-opt-txt { flex: 1; min-width: 0; margin-right: 30px; }',
      '.set-opt-l { font-size: 30px; font-weight: 700; }',
      '.set-opt-d { font-size: 22px; color: var(--muted); margin-top: 6px; line-height: 1.4; }',
      '.set-pill { background: var(--accent); color: var(--on-accent); font-weight: 800; font-size: 26px; padding: 8px 26px; border-radius: 30px; min-width: 130px; text-align: center; }',
      '.set-langs { display: flex; flex-direction: column; align-items: flex-start; }',
      '.set-langs > .btn { margin-bottom: 22px; }',
      '.set-about-head { display: flex; align-items: center; margin-bottom: 14px; }',
      '.set-about-head img { height: 100px; margin-right: 22px; }',
      '.set-about-name { font-size: 40px; font-weight: 800; }',
      '.set-about-name b { color: var(--accent); }',
      '.set-keys { width: 620px; flex: 0 0 620px; }',
    '.set-about .set-line { display: block; padding: 10px 0; }',
    '.set-about .set-k { width: auto; display: block; margin: 0 0 4px 0; font-size: 24px; }',
    '.set-about .set-v { display: block; white-space: normal; font-size: 28px; }',
      '.set-keys-t { font-size: 28px; font-weight: 800; margin-bottom: 12px; color: var(--accent); }',
      '.set-key { display: flex; align-items: center; padding: 7px 0; font-size: 24px; }',
      '.set-kbd { flex: 0 0 250px; width: 250px; margin-right: 20px; }',
      '.set-kbd span { display: inline-block; background: var(--violet); border: 2px solid var(--violet-light); border-radius: 10px; padding: 4px 14px; font-weight: 700; font-size: 22px; }',
      '.set-notice { margin-top: 30px; text-align: left; }',
      '.set-panel { overflow: hidden; }',
      '.set-term { max-width:1500px; padding:18px 26px; margin-bottom:14px; border-radius:16px; background:#140a22; border:3px solid transparent; }',
      '.set-term.focused { background:var(--focus-bg); border-color:var(--accent); }',
      '.set-term .tt { font-size:28px; font-weight:800; color:var(--accent); }',
      '.set-term .tx { font-size:24px; line-height:1.45; margin-top:6px; }',
      '.set-pl .pico { flex: 0 0 54px; margin-right: 20px; }',
      '.set-pl { display: flex; align-items: center; max-width: 1100px; padding: 16px 24px; margin-bottom: 14px; border-radius: 16px; background: #140a22; border: 3px solid #2a1a44; }',
      '.set-pl.current { background: #2a1248; border-color: rgba(255,200,40,.45); }',
      '.set-pl.focused { background: var(--focus-bg); border-color: var(--accent); }',
      '.set-pl-ic { width: 54px; height: 54px; flex: 0 0 54px; margin-right: 20px; display: flex; align-items: center; justify-content: center; border-radius: 50%; border: 2px solid rgba(255,200,40,.6); background: #1e0d36; }',
      '.set-pl-txt { flex: 1; min-width: 0; }',
      '.set-pl-n { font-size: 30px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.set-pl-k { font-size: 22px; color: var(--muted); margin-top: 2px; }',
      '.set-pl-badge { font-size: 24px; font-weight: 800; padding: 6px 22px; border-radius: 10px; border: 2px solid var(--accent); color: var(--accent); margin-left: 20px; }',
      '.set-pl.current .set-pl-badge, .set-pl.focused .set-pl-badge { background: var(--accent); color: var(--on-accent); }',
      /* ---- comme Android ---- */
      '.set-bar { top: 118px; height: 92px; }',
      
      '.set-help { top: 226px; font-size: 26px; padding-bottom: 22px; border-bottom: 2px solid #24143a; left: 130px; right: 0; padding-left: 36px; }',
      '.set-help .ok { margin-left: 48px; }',
      '.set-panel { top: 296px; padding: 44px 48px 40px 20px; bottom: 0; right: 40px; }',
      '.set-title { font-size: 44px; color: var(--accent); margin-bottom: 18px; }',
      /* comme Android : titres dorés aussi en thème Diamant (au lieu de l'argent) */
      'body.lp-diamond .set-screen .set-title { background-image: none; color: #e2b85a; -webkit-text-fill-color: #e2b85a; -webkit-filter: none; filter: none; }',
      '.set-desc { font-size: 26px; }',
      '.set-pl { max-width: 1050px; padding: 26px 30px; border-radius: 18px; margin-bottom: 22px; }',
      '.set-pl .pico { flex: 0 0 60px; margin-right: 26px; }',
      '.set-pl-n { font-size: 32px; }',
      '.set-pl-k { font-size: 26px; margin-top: 8px; }',
      '.set-pl-badge { font-size: 28px; padding: 10px 24px; border-radius: 12px; }',
      '.set-qr { width: 600px; flex: 0 0 600px; padding: 44px 40px; border-radius: 28px; background: #1b1424; }',
      '.set-qr-title { font-size: 40px; font-weight: 800; margin-bottom: 26px; }',
      '.set-qr-t { font-size: 28px; }',
      '.set-opt { max-width: none; padding: 30px 34px; margin-bottom: 24px; border-radius: 18px; }',
      '.set-opt-l { font-size: 32px; }',
      '.set-opt-d { font-size: 26px; margin-top: 10px; }',
      '.set-pill { border-radius: 12px; font-size: 30px; padding: 12px 24px; min-width: 0; }',
      '.set-foot { color: var(--muted); font-size: 26px; margin-top: 12px; }',
      '.set-langs { flex-direction: row; display: flex; }',
      '.set-themes { display: flex; flex-direction: column; align-items: stretch; width: 680px; }',
      '.set-dia { display: flex; flex-direction: row; }',
      '.set-dia > .btn, .set-dia > .btn + .btn { margin: 0 24px 0 0 !important; font-size: 32px; padding: 22px 40px; }',
      '.set-th-h { color: #f6eedd; font-size: 30px; font-weight: 700; margin: 6px 0 18px; }',
      '.set-langs > .btn { margin: 0 28px 0 0; font-size: 32px; padding: 22px 40px; }',
      '.set-themes > .btn, .set-themes > .btn + .btn { margin: 0 0 22px 0 !important; font-size: 32px; padding: 22px 40px; justify-content: flex-start; }',
      '.set-actions > .btn + .btn { margin-left: 24px; }',
      /* tailles exactes d'Android (x2) : lignes de playlist, options, lignes d'information */
      '.set-pl { padding: 20px 32px; margin-bottom: 20px; border-radius: 20px; }',
      '.set-pl-n { font-size: 30px; font-weight: 600; }',
      '.set-pl-k { font-size: 24px; margin-top: 4px; }',
      '.set-pl-badge { font-size: 26px; padding: 8px 24px; }',
      '.set-opt { padding: 24px 32px; border-radius: 20px; }',
      '.set-opt-l { font-size: 30px; font-weight: 600; }',
      '.set-opt-d { font-size: 24px; margin-top: 4px; }',
      '.set-pill { font-size: 28px; padding: 8px 24px; }',
      '.set-k { width: 340px; flex: 0 0 340px; font-size: 28px; }',
      '.set-v { font-size: 28px; font-weight: 600; }',
      '.set-foot { font-size: 24px; }',
      /* ---- Nouvelle mise en page (maquette validée) : rubriques à gauche, contenu à droite, touches en bas ---- */
      '.set-screen { background: radial-gradient(1200px 700px at 80% -10%, rgba(139,92,199,.18), transparent 60%), #0b0612; }',
      '.set-nav { position: absolute; left: 140px; top: 112px; width: 560px; bottom: 70px; padding: 26px 26px 0 26px; border-right: 1px solid rgba(226,184,90,.14); }',
      '.set-nav-h { font-size: 44px; font-weight: 800; margin: 0 0 14px 8px; }',
      '.set-it { display: flex; align-items: center; padding: 12px 20px; margin-bottom: 8px; border-radius: 20px; border: 3px solid transparent; }',
      '.set-it .ic { width: 58px; height: 58px; flex: 0 0 58px; margin-right: 22px; border-radius: 16px; display: flex; align-items: center; justify-content: center; background: #231536; color: var(--accent); font-size: 26px; }',
      '.set-it .tx { flex: 1; min-width: 0; }',
      '.set-it .t { font-size: 28px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.set-it .s { font-size: 20px; color: var(--muted); margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.set-it .s .g { color: var(--accent); }',
      '.set-it .chev { font-size: 32px; color: var(--muted); margin-left: 14px; }',
      '.set-it.selected { background: rgba(226,184,90,.07); border-color: rgba(226,184,90,.35); }',
      '.set-it.focused { background: linear-gradient(90deg, rgba(226,184,90,.18), rgba(226,184,90,.05)); border-color: var(--accent); box-shadow: 0 0 0 6px rgba(226,184,90,.12), 0 18px 40px rgba(0,0,0,.45); }',
      '.set-it.focused .ic { background: var(--accent); color: var(--on-accent); }',
      '.set-it.focused .chev { color: var(--accent); }',
      '.set-screen .set-panel { left: 720px; top: 112px; right: 40px; bottom: 70px; padding: 34px 30px 30px 34px; }',
      '.set-foot-keys { position: absolute; left: 120px; right: 0; bottom: 0; height: 70px; display: flex; align-items: center; padding-left: 46px; border-top: 1px solid rgba(226,184,90,.14); background: #08040e; font-size: 21px; color: var(--muted); }',
      '.set-foot-keys > div { margin-right: 44px; white-space: nowrap; }',
      '.set-foot-keys b { display: inline-block; padding: 3px 12px; border-radius: 8px; background: #231536; color: #f6eedd; margin-right: 10px; font-size: 19px; }',
      /* carte d'accès */
      '.set-hero { position: relative; overflow: hidden; display: flex; align-items: center; padding: 30px 38px; margin-bottom: 34px; border-radius: 26px; background: linear-gradient(120deg, #2a1745 0%, #1a1029 55%, #24163a 100%); border: 1px solid rgba(226,184,90,.35); }',
      '.set-hero-b { width: 104px; height: 104px; flex: 0 0 104px; margin-right: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: radial-gradient(circle at 30% 30%, #f6d98d, #b07a22); color: var(--on-accent); font-size: 48px; box-shadow: 0 10px 30px rgba(226,184,90,.35); }',
      '.set-hero-m { flex: 1; min-width: 0; }',
      '.set-hero-k { font-size: 22px; color: var(--muted); }',
      '.set-hero-v { font-size: 38px; font-weight: 800; margin-top: 6px; color: #f6eedd; line-height: 1.15; }',
      '.set-hero-f { margin-left: 30px; font-size: 22px; flex: 0 0 auto; }',
      '.set-hero-f > div { display: flex; margin: 6px 0; }',
      '.set-hero-f span { color: var(--muted); width: 250px; flex: 0 0 250px; }',
      '.set-hero-f b { font-family: Consolas, monospace; letter-spacing: 1px; }',
      '.set-sec-t { font-size: 21px; letter-spacing: 3px; text-transform: uppercase; color: var(--accent); font-weight: 800; margin: 0 0 14px 4px; }',
      '.set-screen .set-pl { max-width: none; padding: 18px 26px; margin-bottom: 12px; border-radius: 18px; background: #1a1029; border: 3px solid transparent; }',
      '.set-screen .set-pl.current { background: #1a1029; border-color: transparent; }',
      '.set-screen .set-pl.focused { background: var(--focus-bg); border-color: var(--accent); box-shadow: 0 0 0 6px rgba(226,184,90,.12); }',
      '.set-screen .set-pl-badge { border-radius: 30px; font-size: 22px; padding: 6px 18px; }',
      '.set-screen .set-pl.current .set-pl-badge { background: rgba(94,227,155,.14); color: #5ee39b; border-color: transparent; }',
      '.set-screen .set-pl.focused:not(.current) .set-pl-badge { background: var(--accent); color: var(--on-accent); }',
      '.set-pl.add { background: transparent; border: 3px dashed rgba(226,184,90,.4); }',
      '.set-pl.add .set-pl-n { color: var(--accent); }',
      '.set-pl-plus { width: 54px; height: 54px; flex: 0 0 54px; margin-right: 26px; border-radius: 14px; background: #231536; color: var(--accent); font-size: 30px; display: flex; align-items: center; justify-content: center; }',
      '.set-hint { font-size: 21px; color: var(--muted); margin: 6px 4px 26px; }',
      '.set-screen .set-qr { width: 420px; flex: 0 0 420px; padding: 32px; border-radius: 26px; background: #1a1029; border: 1px solid rgba(226,184,90,.14); }',
      '.set-screen .set-qr-title { font-size: 30px; margin-bottom: 18px; }',
      '.set-screen .set-qr-t { font-size: 22px; color: var(--muted); }',
      '.set-screen .set-main { margin-right: 36px; }',
      '.set-screen .set-v { white-space: normal; overflow: visible; }',
      /* fenêtre d'une playlist (appui long) */
      '.dialog.lux.set-plmenu { width: 980px; max-width: 980px; }',
      '.set-plmenu .field { width: 100%; margin: 10px 0 6px; box-sizing: border-box; }',
      '.set-plmenu .lux-sub { text-align: left; }'
    ].join('\n');
    document.head.appendChild(s);
  }

  var S = null;

  function line(label, value, extraCls) {
    var v = el('div.set-v' + (extraCls ? '.' + extraCls : ''), { text: value === null || value === undefined || value === '' ? '—' : String(value) });
    return { row: el('div.set-line', null, [el('div.set-k', { text: label }), v]), value: v };
  }

  /** Recrée le fournisseur : vide aussi le cache M3U et applique le format des chaînes. */
  function resetLists() {
    App.reloadAll(true);
    if (App.state.source) {
      try { App.state.provider = Api.provider(App.state.source); } catch (e) { /* on garde l'ancien */ }
    }
  }

  function expiryText() {
    var src = App.state.source;
    if (!src) return '—';
    var r = Api.resolve(src);
    if (!r || r.type !== 'xtream') return '—';      // les listes M3U n'ont pas de date d'expiration
    return App.state.expiry || '…';
  }

  /* ------------------------------------------------------------------ Sections */
  /** Renommer la playlist : le nom remplace l'adresse du lien partout (vide = retour à l'adresse). */
  function renameRow(src) {
    var i = el('input.field.focusable', { type: 'text', placeholder: T('set_rename_ph'), autocomplete: 'off', maxlength: '40' });
    i.value = src.name || '';
    i.addEventListener('select', function () { i.focus(); });
    i.addEventListener('blur', function () {
      var v = i.value.trim().slice(0, 40);
      if (v) src.name = v; else delete src.name;
      App.updateCurrent(src);
    });
    return el('div', { style: { margin: '10px 0 18px', maxWidth: '760px' } }, [el('div.label', { text: T('set_rename') }), i]);
  }

  /** Appui long sur une playlist : la renommer ou la supprimer. */
  function plMenu(pl) {
    var ov = U.$('#overlay');
    var prevScope = Nav.scope, prevFocus = Nav.current;
    var bg = el('div.dialog-bg.lux-bg');
    function close() { bg.remove(); App.popKeys(); Nav.setScope(prevScope, prevFocus); }
    var input = el('input.field.focusable', { type: 'text', placeholder: T('set_rename_ph'), autocomplete: 'off', maxlength: '40' });
    input.value = pl.name || '';
    input.addEventListener('select', function () { input.focus(); });
    var save = UI.button(T('set_pl_save'), '✓', { primary: true, onSelect: function () {
      App.renamePlaylist(pl, input.value); close(); showSection('account');
    } });
    var del = UI.button(T('set_pl_del'), '✕', { onSelect: function () {
      var name = Api.label(pl); close();
      UI.confirm(T('set_pl_del_q', { n: name }), T('set_pl_remove_yes'), function () { App.removePlaylist(pl); showSection('account'); });
    } });
    var cancel = UI.button(T('cancel'), null, { onSelect: close });
    bg.appendChild(el('div.dialog.lux.set-plmenu', null, [
      el('div.lux-line'),
      el('div.lux-title', { text: Api.label(pl) }),
      el('div.lux-sub', { text: T('set_pl_name') }),
      input,
      el('div.lux-actions', null, [save, del, cancel])
    ]));
    ov.appendChild(bg);
    App.pushKeys(function (k) { if (k === 'back') { close(); return true; } return false; });
    Nav.setScope(bg, input);
  }

  function buildAccount() {
    var src = App.state.source;
    var acc = el('div.set-hero-v', { text: Panel.label() || '—' });
    S.accessEl = acc;
    var hero = el('div.set-hero', null, [
      el('div.set-hero-b', { text: '✦' }),
      el('div.set-hero-m', null, [el('div.set-hero-k', { text: T('set_access') }), acc]),
      el('div.set-hero-f', null, [
        el('div', null, [el('span', { text: T('set_mac') }), el('b', { text: Panel.mac || '—' })]),
        el('div', null, [el('span', { text: T('set_code') }), el('b', { text: Panel.code || '—' })])
      ])
    ]);

    // Playlists : OK = l'utiliser ; appui long = renommer / supprimer
    var plBox = el('div.set-pls');
    App.state.playlists.forEach(function (pl) {
      var current = App.samePlaylist(pl, src);
      var r = Api.resolve(pl);
      var kind = pl.type === 'xtream' ? 'Xtream' : (r && r.type === 'xtream' ? 'M3U (Xtream)' : 'M3U');
      var sub = el('div.set-pl-k', { text: kind });
      if (current) {
        var ex = expiryText();
        if (ex && ex !== '—') { var exEl = el('span', { text: T('set_pl_until', { d: ex }) }); sub.appendChild(document.createTextNode(' · ')); sub.appendChild(exEl); S.expiryEl = exEl; }
      }
      var badge = el('span.set-pl-badge', { text: current ? '● ' + T('set_pl_current') : T('set_pl_use') });
      var row = el('div.set-pl.focusable' + (current ? '.current' : ''), null, [
        window.LPIcon ? window.LPIcon.pico('live', 54) : null,
        el('div.set-pl-txt', null, [el('div.set-pl-n', { text: Api.label(pl) }), sub]),
        badge
      ]);
      row.addEventListener('select', function () { if (!current) App.switchPlaylist(pl); });
      row.addEventListener('longselect', function () { plMenu(pl); });
      plBox.appendChild(row);
    });
    if (App.state.playlists.length < App.MAX_PLAYLISTS) {
      var add = el('div.set-pl.add.focusable', null, [
        el('div.set-pl-plus', { text: '＋' }),
        el('div.set-pl-txt', null, [el('div.set-pl-n', { text: T('set_pl_add') }), el('div.set-pl-k', { text: T('set_pl_help', { n: App.MAX_PLAYLISTS }) })])
      ]);
      add.addEventListener('select', function () { App.go('setup', { adding: true }); });
      plBox.appendChild(add);
    } else plBox.appendChild(el('div.set-desc', { text: T('set_pl_full') }));

    var main = el('div.set-main', null, [
      el('div.set-sec-t', { text: T('set_pl_title') }),
      plBox,
      App.state.playlists.length ? el('div.set-hint', { text: T('set_pl_long') }) : null,
      el('div.set-sec-t', { text: T('set_maint') }),
      el('div.set-actions', { style: { marginTop: '0' } }, [
        UI.button(T('set_reload_lists'), '⟳', { onSelect: function () { resetLists(); UI.toast(T('set_reloaded'), 3500); } })
      ])
    ]);
    var qr = el('div.set-qr', null, [
      el('div.set-qr-title', { text: T('set_qr_title') }),
      UI.qr(Panel.siteUrl(), 220),
      el('div.set-qr-t', { text: T('set_qr_text') }),
      el('div.set-qr-site', { text: Panel.siteLabel })
    ]);
    return el('div', null, [hero, el('div.set-cols', null, [main, qr])]);
  }
  function buildPlayback() {
    var options = [{
      key: 'live_format', def: 'ts', label: T('set_opt_format'), desc: T('set_opt_format_desc'), note: T('set_opt_format_note'),
      values: [{ v: 'ts', t: 'TS' }, { v: 'm3u8', t: 'HLS' }],
      onChange: resetLists
    }, {
      key: 'pic_size', def: 'fit', label: T('set_opt_pic'), desc: T('set_opt_pic_desc'), note: T('set_opt_pic_note'),
      values: [{ v: 'fit', t: T('pb_fmt_fit') }, { v: 'zoom', t: T('pb_fmt_zoom') }, { v: 'stretch', t: T('pb_fmt_stretch') }],
      onChange: function (v) { Player.setFormat(v); }
    }];
    var box = el('div');
    options.forEach(function (o) {
      function idxOf(v) { for (var i = 0; i < o.values.length; i++) if (o.values[i].v === v) return i; return 0; }
      var cur = idxOf(U.store.get(o.key, o.def));
      var pill = el('span.set-pill', { text: o.values[cur].t });
      var row = el('div.set-opt.focusable', null, [
        el('div.set-opt-txt', null, [el('div.set-opt-l', { text: o.label }), el('div.set-opt-d', { text: o.desc })]),
        pill
      ]);
      row.addEventListener('select', function () {
        cur = (cur + 1) % o.values.length;
        U.store.set(o.key, o.values[cur].v);
        pill.textContent = o.values[cur].t;
        if (o.onChange) o.onChange(o.values[cur].v);
        UI.toast(T('set_saved', { label: o.label, value: o.values[cur].t, note: o.note }), 3500);
        updateSummaries();
      });
      box.appendChild(row);
    });
    return el('div', null, [el('div.set-title', { text: T('set_tab_playback') }), box, el('div.set-foot', { text: T('set_playback_footer') })]);
  }

  function buildLanguage() {
    var cur = I18N.choice();
    var names = { auto: T('set_lang_auto'), fr: 'Français', en: 'English' };
    var langs = el('div.set-langs');
    [{ c: 'auto', ic: '📺' }, { c: 'fr', ic: null }, { c: 'en', ic: null }].forEach(function (l) {
      langs.appendChild(UI.button(names[l.c], l.ic, {
        primary: l.c === cur,
        onSelect: function () { I18N.setChoice(l.c); location.reload(); }
      }));
    });
    return el('div', null, [
      el('div.set-title', { text: T('set_tab_language') }),
      el('div.set-desc', { text: T('set_help_language') }),
      langs
    ]);
  }

  /** Thème : deux gros boutons, celui en cours mis en avant ; le changement est immédiat (l'accueil reste Noir & Or) */
  function buildTheme() {
    // Couleurs (violet ou bleu) puis option Diamant, valable avec les deux
    var cur = App.theme(), dia = App.diamond();
    var box = el('div.set-themes');
    [{ v: 0, ic: '●', k: 'set_theme_gold' }, { v: 2, ic: '⚡', k: 'set_theme_blue' }, { v: 3, ic: '✦', k: 'set_theme_zellige' }].forEach(function (o) {
      box.appendChild(UI.button(T(o.k), o.ic, { primary: o.v === cur, onSelect: function () { App.setTheme(o.v); showSection('theme'); } }));
    });
    var dbox = el('div.set-dia');
    [{ on: true, ic: '◆', k: 'set_theme_on' }, { on: false, ic: '○', k: 'set_theme_off' }].forEach(function (o) {
      dbox.appendChild(UI.button(T(o.k), o.ic, { primary: o.on === dia, onSelect: function () { App.setDiamond(o.on); showSection('theme'); } }));
    });
    var diaCol = el('div.set-optcol', null, [el('div.set-th-h', { text: T('set_theme_dia') }), el('div.set-desc', { text: T('set_theme_dia_help') }), dbox]);
    // Zellige 3D : option du thème zellige seulement, à côté de Diamant (tout reste visible sans défiler)
    var opts = el('div.set-opts', { style: { display: 'flex', alignItems: 'flex-start' } }, [diaCol]);
    if (cur === 3) {
      var z3 = App.zellige3d(), zbox = el('div.set-dia');
      [{ on: true, ic: '✦', k: 'set_theme_on' }, { on: false, ic: '○', k: 'set_theme_off' }].forEach(function (o) {
        zbox.appendChild(UI.button(T(o.k), o.ic, { primary: o.on === z3, onSelect: function () { App.setZellige3d(o.on); showSection('theme'); } }));
      });
      diaCol.style.width = '520px'; diaCol.style.marginRight = '56px';
      opts.appendChild(el('div.set-optcol', { style: { width: '520px' } }, [el('div.set-th-h', { text: T('set_theme_z3d') }), el('div.set-desc', { text: T('set_theme_z3d_help') }), zbox]));
    }
    return el('div', null, [el('div.set-title', { text: T('set_tab_theme') }),
      el('div.set-th-h', { text: T('set_theme_colors') }), box, opts]);
  }

  function buildAbout() {
    var model = '';
    try { if (typeof webapis !== 'undefined' && webapis.productinfo) model = webapis.productinfo.getRealModel(); } catch (e) { model = ''; }

    var info = el('div.set-main.set-about', null, [
      el('div.set-about-head', null, [el('img', { src: 'img/logo_mark.png', alt: '' }), el('img.set-about-word', { src: 'img/logo_word.png', alt: 'Life Player' })]),
      line(T('set_version'), appVersion()).row,
      line(T('set_mac'), Panel.mac, 'mono').row,
      model ? line(T('set_model'), model).row : null,
      line(T('set_agesrc'), T('set_agesrc_v')).row
    ]);

    function key(k, desc) { return el('div.set-key', null, [el('div.set-kbd', null, [el('span', { text: k })]), el('div', { text: desc })]); }
    var keys = el('div.set-keys', null, [
      el('div.set-keys-t', { text: T('set_keys') }),
      key('OK', T('set_k_ok')),
      key(T('set_k_long_key'), T('set_k_long')),
      key('CH + / CH −', T('set_k_ch')),
      key('▼', T('set_k_down')),
      key(T('set_k_back_key'), T('set_k_back'))
    ]);

    return el('div', null, [
      el('div.set-cols', null, [info, keys]),
      el('div.notice.set-notice', { text: T('notice') })
    ]);
  }

  function buildFavorites() {
    function count(prefix) {
      return App.state.favorites.filter(function (k) { return k.indexOf(prefix + ':') === 0; }).length;
    }
    var radios = U.store.get('radio_favorites', []);
    var actions = el('div.set-actions', null, [
      UI.button(T('set_fav_view'), '★', { primary: true, onSelect: function () { App.go('favorites'); } })
    ]);
    if (App.state.favorites.length || (radios && radios.length)) {
      var clear = UI.button(T('set_fav_clear'), '🗑', {
        onSelect: function () {
          UI.confirm(T('set_fav_clear_q'), T('set_fav_clear_yes'), function () {
            App.state.favorites.length = 0;
            App.saveFavorites();
            U.store.set('radio_favorites', []);
            UI.toast(T('set_fav_cleared'), 2500);
            showSection('favorites');
          });
        }
      });
      clear.style.marginLeft = '20px';
      actions.appendChild(clear);
    }
    return el('div.set-main', null, [
      el('div.set-title', { text: T('set_tab_favorites') }),
      line(T('set_fav_live'), String(count('live'))).row,
      line(T('set_fav_movie'), String(count('movie'))).row,
      line(T('set_fav_series'), String(count('series'))).row,
      line(T('set_fav_radio'), String(radios ? radios.length : 0)).row,
      actions,
      el('div.set-desc', { text: T('set_fav_tip'), style: { marginTop: '30px' } })
    ]);
  }

  /** Conditions générales : un bloc par article, la télécommande passe de l'un à l'autre (▲▼). */
  function buildTerms() {
    var box = el('div', null, [
      el('div.set-title', { text: T('set_terms_title') }),
      el('div.set-desc', { text: T('set_terms_updated'), style: { marginBottom: '18px' } })
    ]);
    T('set_terms_body').split('\n\n').forEach(function (block) {
      var nl = block.indexOf('\n');
      var title = nl > 0 ? block.slice(0, nl) : block, text = nl > 0 ? block.slice(nl + 1) : '';
      box.appendChild(el('div.set-term.focusable', null, [el('div.tt', { text: title }), text ? el('div.tx', { text: text }) : null]));
    });
    return box;
  }

  var BUILDERS = { account: buildAccount, playback: buildPlayback, favorites: buildFavorites, language: buildLanguage, theme: buildTheme, about: buildAbout, terms: buildTerms };

  function showSection(id) {
    if (!BUILDERS[id]) id = 'account';
    var focusInPanel = Nav.current && Nav.current.el && S.panel.contains(Nav.current.el);
    S.section = id;
    SECTIONS.forEach(function (s) { S.tabs[s.id].classList.toggle('selected', s.id === id); });
    S.accessEl = null; S.expiryEl = null;
    S.panel.innerHTML = '';
    S.panel.scrollTop = 0;
    S.panel.appendChild(BUILDERS[id]());
    updateSummaries();
    if (focusInPanel) Nav.focus(S.tabs[id]);
  }

  App.register('settings', {
    render: function (params, entry) {
      injectCss();
      var r = (entry && entry.restore) || {};
      S = { section: r.section || params.section || 'account', tabs: {}, subs: {}, accessEl: null, expiryEl: null };

      var root = S.root = el('div.set-screen');
      root.appendChild(UI.header(T('set_title')));
      root.appendChild(window.LPRail('settings'));
      root.classList.add('lp-dark');

      // Colonne des rubriques : nom + état actuel ; la rubrique s'affiche dès qu'elle reçoit le focus
      var nav = el('div.set-nav', null, [el('div.set-nav-h', { text: T('set_title') })]);
      SECTIONS.forEach(function (s) {
        var sub = el('div.s');
        var t = el('div.set-it.focusable', null, [
          el('div.ic', { text: s.icon }),
          el('div.tx', null, [el('div.t', { text: T(s.label) }), sub]),
          el('div.chev', { text: '›' })
        ]);
        t.addEventListener('select', function () { showSection(s.id); });
        t._zone = {
          el: t, simple: true,
          rect: function () { return t.getBoundingClientRect(); },
          focus: function () { t.classList.add('focused'); },
          blur: function () { t.classList.remove('focused'); },
          key: function (k) { if (k === 'enter') { t.dispatchEvent(new CustomEvent('select')); return true; } return false; },
          onFocus: function () { if (S && S.section !== s.id) showSection(s.id); }
        };
        S.tabs[s.id] = t; S.subs[s.id] = sub;
        nav.appendChild(t);
      });
      root.appendChild(nav);

      S.panel = el('div.panel.set-panel.vscroll');
      root.appendChild(S.panel);

      function fk(k, txt) { return el('div', null, [el('b', { text: k }), document.createTextNode(txt)]); }
      root.appendChild(el('div.set-foot-keys', null, [
        fk('▲ ▼', T('set_f_nav')), fk('►', T('set_f_enter')), fk('OK', T('set_f_ok')), fk(T('set_k_back_key'), T('set_f_back'))
      ]));

      showSection(S.section);
      return root;
    },
    firstFocus: function () { return S.tabs[S.section]; },

    saveState: function () { return { section: S.section }; },

    refresh: function () {
      if (!S || !S.root || !S.root.isConnected) return;
      if (S.accessEl) S.accessEl.textContent = Panel.label();
      if (S.expiryEl) S.expiryEl.textContent = expiryText();
    },

    leave: function () { if (S) { S.accessEl = null; S.expiryEl = null; } }
  });
})();
