/* Life Player · lecture plein écran.
   Direct : bandeau façon décodeur (numéro, logo, programme en cours / suivant), zapping, saisie du numéro.
   Films / séries : barre de progression, pause, avance / retour, pistes audio et sous-titres, épisode suivant automatique. */
(function () {
  'use strict';
  var el = U.el;
  var LAST_KEY = 'last_episode';   // même clé que sheet.js : { 'series:id': idÉpisode }
  var HIDE_MS = 5000;

  I18N.add({
    fr: {
      pb_error: 'Lecture impossible',
      pb_retry: 'Réessayer',
      pb_report: 'Signaler', pb_reported: 'Signalé',
      pb_report_sent: '✓ Panne signalée, merci. Elle sera vérifiée.', pb_report_dup: 'Cette panne a déjà été signalée aujourd\'hui.',
      pb_report_many: 'Trop de signalements pour le moment. Réessayez dans une heure.', pb_report_fail: 'Signalement impossible pour le moment (pas de connexion au service).',
      pb_skip_intro: 'OK : Passer l\'intro', pb_upnext_in: 'Épisode suivant dans {n} s', pb_upnext_help: 'OK : regarder maintenant · Retour : annuler',
      pb_err_network: 'Impossible de joindre cette chaîne ou cette vidéo. Vérifiez votre connexion Internet, puis réessayez.',
      pb_err_format: 'Cette télé ne sait pas lire cette vidéo. Essayez une autre version chez votre fournisseur.',
      pb_err_url: 'Cette chaîne ou cette vidéo n\'est plus disponible chez votre fournisseur.',
      pb_err_ended: 'La chaîne s\'est interrompue. Appuyez sur Réessayer ou changez de chaîne.',
      pb_err_other: 'Votre fournisseur ne diffuse pas cette vidéo pour le moment. Réessayez plus tard ou choisissez-en une autre.',
      pb_err_vod_server: 'Cette vidéo n\'est pas disponible : le serveur de votre fournisseur qui la contient ne répond plus. Essayez une autre vidéo et signalez-le à votre fournisseur.',
      pb_live: 'DIRECT',
      pb_now: 'En ce moment',
      pb_next: 'Ensuite',
      pb_no_epg: 'Pas d\'informations sur le programme',
      pb_ends_at: 'Fin à {t}',
      pb_hint: '◀ −10 s   ▶ +30 s   ▼ Audio et sous-titres',
      pb_audio: 'Audio',
      pb_subtitles: 'Sous-titres',
      pb_sub_off: 'Désactivés',
      pb_no_tracks: 'Aucune piste disponible',
      pb_track: 'Piste {n}',
      pb_next_ep: 'Épisode suivant : {t}',
      pb_no_channel: 'Chaîne {n} introuvable',
      pb_next_ep_btn: 'Épisode suivant', pb_hint_channel: 'chaîne', pb_hint_info: 'liste des chaînes', pb_hint_zap: 'zapper',
      pb_chl_title: 'Chaînes', pb_chl_help: '▲▼ parcourir · CH page suivante · OK regarder · Retour fermer', pb_chl_now: 'EN COURS', pb_left: 'reste {n} min',
      pb_days: 'Dimanche|Lundi|Mardi|Mercredi|Jeudi|Vendredi|Samedi', pb_months: 'janv.|févr.|mars|avr.|mai|juin|juil.|août|sept.|oct.|nov.|déc.',
      pb_fav: 'Favori', pb_replay: 'Replay', pb_bitrate: 'Débit {n} Mb/s', pb_restart: 'Recommencer',
      pb_fmt_fit: 'Image entière', pb_fmt_zoom: 'Plein écran', pb_fmt_stretch: 'Étirée', pb_fmt_now: 'Format : {t}', pb_sleep: 'Veille', pb_sleep_end: 'Fin de l\'épisode',
      pb_sleep_now: 'Veille : {t}', pb_sleep_off: 'Veille désactivée', pb_episodes: 'Épisodes', pb_next_btn: 'Suivant',
      pb_ep_of: 'Épisode {i} / {n}', pb_remaining: 'Reste {t}',
      pb_ep_pos: '{i} / {n}',
      pb_err_format_codec: 'Cette télé ne sait pas lire cette vidéo ({c}). Essayez une autre version chez votre fournisseur.',
      pb_err_network_lost: 'La connexion Internet a été coupée et n\'est pas revenue. Vérifiez votre box, puis appuyez sur Réessayer : la vidéo reprendra là où elle s\'était arrêtée.',
      pb_unsupported: 'non pris en charge',
      pb_audio_switch: 'Son {from} non pris en charge par cette télé : passage sur la piste {to}',
      pb_audio_bad: 'Son {codec} non pris en charge par cette télé : la vidéo risque d\'être muette',
      pb_engine2: 'Format refusé par le lecteur principal : essai avec le second lecteur…',
      pb_reconnect: 'Connexion perdue : reconnexion ({n}/{max})…',
      pb_reconnected: 'Connexion rétablie'
    },
    en: {
      pb_error: 'Playback failed',
      pb_retry: 'Retry',
      pb_report: 'Report', pb_reported: 'Reported',
      pb_report_sent: '✓ Problem reported, thank you. It will be checked.', pb_report_dup: 'This problem was already reported today.',
      pb_report_many: 'Too many reports for now. Try again in an hour.', pb_report_fail: 'Cannot report right now (no connection to the service).',
      pb_skip_intro: 'OK: Skip intro', pb_upnext_in: 'Next episode in {n} s', pb_upnext_help: 'OK: watch now · Back: cancel',
      pb_err_network: 'Can\'t reach this channel or video. Check your Internet connection, then try again.',
      pb_err_format: 'This TV can\'t play this video. Try another version from your provider.',
      pb_err_url: 'This channel or video is no longer available from your provider.',
      pb_err_ended: 'The channel stopped. Press Retry or switch channel.',
      pb_err_other: 'Your provider isn\'t streaming this video right now. Try again later or pick another one.',
      pb_err_vod_server: 'This video isn\'t available: your provider\'s server that holds it no longer answers. Try another video and let your provider know.',
      pb_live: 'LIVE',
      pb_now: 'Now',
      pb_next: 'Next',
      pb_no_epg: 'No program information',
      pb_ends_at: 'Ends at {t}',
      pb_hint: '◀ −10 s   ▶ +30 s   ▼ Audio and subtitles',
      pb_audio: 'Audio',
      pb_subtitles: 'Subtitles',
      pb_sub_off: 'Off',
      pb_no_tracks: 'No track available',
      pb_track: 'Track {n}',
      pb_next_ep: 'Next episode: {t}',
      pb_no_channel: 'Channel {n} not found',
      pb_next_ep_btn: 'Next episode', pb_hint_channel: 'channel', pb_hint_info: 'channel list', pb_hint_zap: 'zap',
      pb_chl_title: 'Channels', pb_chl_help: '▲▼ browse · CH next page · OK watch · Back close', pb_chl_now: 'NOW', pb_left: '{n} min left',
      pb_days: 'Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday', pb_months: 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec',
      pb_fav: 'Favorite', pb_replay: 'Catch-up', pb_bitrate: 'Bitrate {n} Mb/s', pb_restart: 'Restart',
      pb_fmt_fit: 'Fit', pb_fmt_zoom: 'Fill screen', pb_fmt_stretch: 'Stretched', pb_fmt_now: 'Format: {t}', pb_sleep: 'Sleep', pb_sleep_end: 'End of episode',
      pb_sleep_now: 'Sleep: {t}', pb_sleep_off: 'Sleep timer off', pb_episodes: 'Episodes', pb_next_btn: 'Next',
      pb_ep_of: 'Episode {i} / {n}', pb_remaining: '{t} left',
      pb_ep_pos: '{i} / {n}',
      pb_err_format_codec: 'This TV can\'t play this video ({c}). Try another version from your provider.',
      pb_err_network_lost: 'The Internet connection dropped and didn\'t come back. Check your router, then press Retry: the video will resume where it stopped.',
      pb_unsupported: 'not supported',
      pb_audio_switch: '{from} audio is not supported by this TV: switching to the {to} track',
      pb_audio_bad: '{codec} audio is not supported by this TV: the video may have no sound',
      pb_engine2: 'Format refused by the main player: trying the second player…',
      pb_reconnect: 'Connection lost: reconnecting ({n}/{max})…',
      pb_reconnected: 'Connection restored'
    }
  });

  /* ------------------------------------------------------------------ Langues des pistes */
  var LANGS = {
    fr: ['Français', 'French'], en: ['Anglais', 'English'], ar: ['Arabe', 'Arabic'], es: ['Espagnol', 'Spanish'],
    de: ['Allemand', 'German'], it: ['Italien', 'Italian'], pt: ['Portugais', 'Portuguese'], nl: ['Néerlandais', 'Dutch'],
    tr: ['Turc', 'Turkish'], ru: ['Russe', 'Russian'], pl: ['Polonais', 'Polish'], ja: ['Japonais', 'Japanese'],
    zh: ['Chinois', 'Chinese'], ko: ['Coréen', 'Korean'], hi: ['Hindi', 'Hindi'], el: ['Grec', 'Greek'],
    sv: ['Suédois', 'Swedish'], da: ['Danois', 'Danish'], no: ['Norvégien', 'Norwegian'], fi: ['Finnois', 'Finnish'],
    ro: ['Roumain', 'Romanian'], he: ['Hébreu', 'Hebrew'], fa: ['Persan', 'Persian'], ur: ['Ourdou', 'Urdu'],
    hu: ['Hongrois', 'Hungarian'], cs: ['Tchèque', 'Czech'], uk: ['Ukrainien', 'Ukrainian'], bg: ['Bulgare', 'Bulgarian'],
    hr: ['Croate', 'Croatian'], sr: ['Serbe', 'Serbian'], sq: ['Albanais', 'Albanian'], ku: ['Kurde', 'Kurdish'],
    th: ['Thaï', 'Thai'], vi: ['Vietnamien', 'Vietnamese'], id: ['Indonésien', 'Indonesian'], ms: ['Malais', 'Malay'],
    ta: ['Tamoul', 'Tamil'], bn: ['Bengali', 'Bengali'], pa: ['Pendjabi', 'Punjabi'], ber: ['Berbère', 'Berber']
  };
  var ALIASES = {
    fra: 'fr', fre: 'fr', eng: 'en', ara: 'ar', spa: 'es', deu: 'de', ger: 'de', ita: 'it', por: 'pt', nld: 'nl', dut: 'nl',
    tur: 'tr', rus: 'ru', pol: 'pl', jpn: 'ja', zho: 'zh', chi: 'zh', kor: 'ko', hin: 'hi', ell: 'el', gre: 'el', swe: 'sv',
    dan: 'da', nor: 'no', nob: 'no', nno: 'no', fin: 'fi', ron: 'ro', rum: 'ro', heb: 'he', fas: 'fa', per: 'fa', urd: 'ur',
    hun: 'hu', ces: 'cs', cze: 'cs', ukr: 'uk', bul: 'bg', hrv: 'hr', srp: 'sr', sqi: 'sq', alb: 'sq', kur: 'ku', tha: 'th',
    vie: 'vi', ind: 'id', msa: 'ms', may: 'ms', tam: 'ta', ben: 'bn', pan: 'pa', kab: 'ber', tzm: 'ber'
  };

  function langName(code, n) {
    var raw = String(code || '').trim();
    var c = raw.toLowerCase().split(/[-_]/)[0];
    if (ALIASES[c]) c = ALIASES[c];
    var l = LANGS[c];
    if (l) return l[I18N.lang === 'en' ? 1 : 0];
    if (raw && raw.length > 3 && raw.toLowerCase() !== 'und') return raw.charAt(0).toUpperCase() + raw.slice(1);
    return T('pb_track', { n: n }) + (raw && c !== 'und' ? ' (' + raw + ')' : '');
  }

  /* ------------------------------------------------------------------ Styles */
  function injectCss() {
    if (document.getElementById('css-playback')) return;
    var s = document.createElement('style');
    s.id = 'css-playback';
    s.textContent = [
      '.pb { position:absolute; inset:0; background:transparent; overflow:hidden; }',
      '.pb .osd, .pb .osd-top { transition:opacity .25s; }',
      '.pb .off { opacity:0; }',
      '.pb-spin { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); display:flex; flex-direction:column; align-items:center; gap:22px; }',
      '.pb-spin .ring { width:110px; height:110px; border-radius:50%; border:10px solid rgba(226,184,90,.2); border-top-color:var(--accent); animation:pbspin 1s linear infinite; }',
      '.pb-spin .txt { font-size:30px; font-weight:700; text-shadow:0 2px 8px #000; }',
      /* public visé au début d'un film / épisode (façon Netflix) */
      '.pb-aud { position:absolute; left:0; top:28px; display:flex; align-items:center; gap:22px; padding:16px 160px 16px 64px; background:linear-gradient(90deg,rgba(0,0,0,.72),rgba(0,0,0,.45) 60%,transparent); transition:opacity .9s, top .4s; z-index:5; }',
      // Barre du haut du lecteur affichée (« Life Player », heure) : le bandeau passe juste en dessous
      '.pb.pb-topon .pb-aud { top:130px; }',
      '.pb-aud.off { opacity:0; }',
      '.pb-aud .bar { width:8px; height:78px; border-radius:2px; }',
      '.pb-aud .age { font-size:44px; font-weight:800; color:#fff; line-height:1.1; }',
      '.pb-aud .warn { font-size:28px; color:rgba(255,255,255,.92); }',
      '@keyframes pbspin { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }',
      /* barre du haut (films / séries) */
      '.pb .osd-top { display:flex; align-items:center; gap:24px; }',
      '.pb .osd-top .ttl { flex:1; min-width:0; }',
      '.pb .osd-top .clk { color:var(--accent); font-size:38px; font-weight:800; }',
      /* barre du bas (films / séries) */
      '.pb-vrow { display:flex; align-items:center; gap:24px; }',
      '.pb-vrow .st { width:56px; font-size:40px; color:var(--accent); text-align:center; }',
      '.pb-vrow .tm { font-size:28px; min-width:120px; }',
      '.pb-vrow .progress { flex:1; height:12px; }',
      '.pb-vrow2 { display:flex; align-items:center; gap:30px; margin-top:16px; font-size:24px; }',
      '.pb-vrow2 .end { color:var(--accent); font-weight:700; }',
      '.pb-vrow2 .hint { color:var(--muted); }',
      '.pb-vrow2 .pos { margin-left:auto; color:var(--muted); }',
      '.pb-seek { position:absolute; left:50%; top:42%; transform:translate(-50%,-50%); background:rgba(26,11,46,.85); border:3px solid var(--accent);',
      '  border-radius:18px; padding:14px 34px; font-size:40px; font-weight:800; color:var(--accent); }',
      /* bandeau direct */
      '.pb-live { display:flex; align-items:center; gap:30px; }',
      '.pb-live .num { min-width:120px; height:100px; padding:0 16px; border-radius:16px; background:var(--accent); color:var(--on-accent); font-size:56px; font-weight:800; display:flex; align-items:center; justify-content:center; }',
      '.pb-live .lg { width:170px; height:100px; flex:0 0 170px; border-radius:12px; background:#0b0e14; display:flex; align-items:center; justify-content:center; overflow:hidden; color:var(--muted); font-size:36px; font-weight:800; }',
      '.pb-live .lg img { max-width:156px; max-height:88px; }',
      '.pb-live .mid { flex:1; min-width:0; }',
      '.pb-live .nm { display:flex; align-items:center; gap:18px; font-size:36px; font-weight:800; }',
      '.pb-live .nm .chip { font-size:20px; background:var(--danger); }',
      '.pb-live .now { display:flex; align-items:baseline; gap:20px; margin-top:10px; font-size:28px; }',
      '.pb-live .now .pt { color:var(--accent); font-weight:700; flex:1; min-width:0; }',
      '.pb-live .now .tr { color:var(--muted); font-size:24px; }',
      '.pb-live .progress { margin-top:12px; }',
      '.pb-live .nx { margin-top:12px; font-size:24px; color:var(--muted); }',
      '.pb-live .clk { color:var(--accent); font-size:52px; font-weight:800; align-self:flex-start; }',
      '.pb-digits { position:absolute; right:60px; top:50px; min-width:200px; padding:16px 34px; border-radius:20px; background:rgba(26,11,46,.9);',
      '  border:3px solid var(--accent); color:var(--accent); font-size:90px; font-weight:800; text-align:center; }',
      /* menu des pistes */
      '.pb-menu { position:absolute; right:60px; top:70px; bottom:70px; width:600px; background:rgba(26,16,41,.96); border:2px solid var(--violet-light);',
      '  border-radius:22px; padding:24px; display:flex; flex-direction:column; }',
      '.pb-menu .mlist { flex:1; overflow:hidden; position:relative; }',
      '.pb-mhead { color:var(--muted); font-size:22px; font-weight:700; text-transform:uppercase; letter-spacing:2px; padding:18px 18px 8px; }',
      '.pb-mrow { display:flex; align-items:center; gap:16px; padding:14px 18px; border-radius:12px; font-size:28px; }',
      '.pb-mrow .ck { width:34px; color:var(--accent); font-weight:800; }',
      '.pb-mrow.dis { color:var(--muted); }',
      '.pb-mrow.focused { background:var(--accent); color:var(--on-accent); }',
      '.pb-mrow.focused .ck { color:var(--on-accent); }',
      /* erreur */
      '.pb-err { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,.55); }',
      '.pb-err .box { width:1000px; background:var(--panel); border:2px solid var(--violet-light); border-radius:24px; padding:44px 50px; text-align:center; }',
      '.pb-err .ic { font-size:80px; color:var(--danger); line-height:1; }',
      '.pb-err .tt { margin-top:18px; font-size:40px; font-weight:800; color:var(--accent); }',
      '.pb-err .ms { margin-top:18px; font-size:28px; line-height:1.45; }',
      '.pb-err .dt { margin-top:12px; font-size:20px; color:var(--muted); word-break:break-all; }',
      '.pb-err .bt { margin-top:36px; display:flex; justify-content:center; }',
      // « Passer l'intro » et compte à rebours « Épisode suivant », en bas à droite
      '.pb-skip { position:absolute; right:80px; bottom:80px; padding:18px 34px; border-radius:18px; font-size:30px; font-weight:800; color:#1a0b2e; background:linear-gradient(180deg,#f8e7b0,#e2b85a 55%,#b07a22); box-shadow:0 12px 34px rgba(0,0,0,.55); }',
      '.pb-upnext { position:absolute; right:80px; bottom:80px; width:680px; padding:30px 34px; border-radius:24px; background:rgba(20,10,32,.95); border:2px solid rgba(226,184,90,.7); box-shadow:0 20px 60px rgba(0,0,0,.7); }',
      '.pb-upnext .t1 { font-size:34px; font-weight:800; color:var(--accent); }',
      '.pb-upnext .t2 { margin-top:8px; font-size:26px; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.pb-upnext .bar { margin-top:18px; height:6px; border-radius:3px; background:rgba(139,92,199,.4); overflow:hidden; }',
      '.pb-upnext .bar > div { height:100%; background:var(--accent); }',
      '.pb-upnext .t3 { margin-top:14px; font-size:22px; color:var(--muted); }',
      /* --- Barres en violet sombre (identité Life Player) --- */
      '.pb-bd { display:inline-block; padding:3px 12px; border-radius:8px; font-size:22px; font-weight:700; background:#3a1a5e; border:2px solid rgba(226,184,90,.28); color:#fff; white-space:nowrap; }',
      'body.lp-diamond .pb-bd:not(.gold) { border-color:rgba(207,198,220,.3); }',
      '.pb-bd.gold { background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); border-color:#f8e7b0; color:var(--on-accent); }',
      '.bds { display:flex; gap:10px; justify-content:flex-end; }',
      '.pb-dec { position:absolute; left:50px; right:50px; bottom:36px; background:rgba(10,4,18,.95); border:2px solid rgba(226,184,90,.28); border-radius:20px; overflow:hidden; }',
      '.pb-dec .top { display:flex; align-items:center; gap:24px; padding:14px 30px; border-bottom:2px solid #24143a; }',
      '.pb-dec .res { color:var(--muted); font-size:24px; }',
      '.pb-dec .no { background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); color:var(--on-accent); font-size:28px; font-weight:800; padding:0 16px; border-radius:10px; }',
      '.pb-dec .nm { flex:1; min-width:0; font-size:40px; font-weight:800; }',
      '.pb-dec .dt { color:var(--accent); font-size:26px; }',
      '.pb-dec .clk { color:var(--accent); font-size:48px; font-weight:800; }',
      '.pb-dec .sec { color:var(--accent); font-size:24px; font-weight:700; vertical-align:top; }',
      '.pb-dec .mid { display:flex; align-items:center; gap:30px; padding:18px 30px; border-bottom:2px solid #24143a; }',
      '.pb-dec .lg { width:220px; height:136px; flex:0 0 220px; border-radius:14px; background:#000; border:3px solid var(--accent); display:flex; align-items:center; justify-content:center; overflow:hidden; color:var(--muted); font-size:40px; font-weight:800; }',
      '.pb-dec .lg img { max-width:196px; max-height:116px; }',
      '.pb-dec .prg { flex:1; min-width:0; }',
      '.pb-dec .row { display:flex; align-items:baseline; gap:20px; font-size:30px; }',
      '.pb-dec .row .h { color:var(--accent); font-weight:700; min-width:96px; }',
      '.pb-dec .row .t { flex:1; min-width:0; }',
      '.pb-dec .row .r { color:var(--muted); font-size:24px; }',
      '.pb-dec .row.nx, .pb-dec .row.nx .h { color:var(--muted); font-weight:400; font-size:28px; }',
      '.pb-dec .bar { height:12px; border-radius:6px; background:#24143a; margin:12px 0; overflow:hidden; }',
      '.pb-dec .bar > div { height:100%; background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); }',
      '.pb-dec .side { display:flex; flex-direction:column; gap:12px; }',
      '.pb-dec .bot { display:flex; align-items:center; gap:34px; padding:10px 30px; font-size:22px; color:var(--muted); }',
      '.pb-dec .bot .sp { flex:1; }',
      '.pb-dec .bot b { color:var(--accent); }',
      '.pb-vtop { position:absolute; left:0; right:0; top:0; display:flex; align-items:flex-start; gap:30px; padding:26px 56px; background:rgba(10,4,18,.92); }',
      '.pb-vtop .bk { font-size:46px; line-height:1; margin-top:4px; }',
      '.pb-vtop .ttlw { flex:1; min-width:0; }',
      '.pb-vtop .ttl { font-size:42px; font-weight:800; }',
      '.pb-vtop .sub { font-size:26px; color:#d8d0e4; margin:4px 0 8px; }',
      '.pb-vtop .bds { justify-content:flex-start; margin-top:6px; }',
      '.pb-vtop .rt { text-align:right; }',
      '.pb-vtop .clk { color:var(--accent); font-size:52px; font-weight:800; line-height:1.1; }',
      '.pb-vtop .end { color:#d8d0e4; font-size:24px; }',
      '.pb-vtop .slp { color:var(--accent); font-size:22px; }',
      '.pb-vbot { position:absolute; left:0; right:0; bottom:0; padding:22px 56px 26px; background:rgba(10,4,18,.92); }',
      '.pb-vbot .prow { display:flex; align-items:center; gap:24px; }',
      '.pb-vbot .tp { color:var(--accent); font-size:30px; font-weight:800; }',
      '.pb-vbot .td { font-size:28px; }',
      '.pb-vbot .tr { color:var(--muted); font-size:24px; }',
      '.pb-vbot .pbar { flex:1; height:12px; border-radius:6px; background:rgba(255,255,255,.2); position:relative; }',
      '.pb-vbot .pbar .fill { height:100%; border-radius:6px; background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); }',
      '.pb-vbot .pbar .knob { position:absolute; top:50%; width:30px; height:30px; margin:-15px 0 0 -15px; border-radius:50%; background:#fff; border:4px solid var(--accent); }',
      '.pb-vbot .btns { display:flex; align-items:center; margin-top:20px; }',
      '.pb-vbot .btns > * + * { margin-left:10px; }',
      '.pb-vbot .btns .sp { flex:1; min-width:0; }',
      '.pb-vbot .vb { flex:0 0 auto; height:72px; padding:0 16px; display:flex; align-items:center; white-space:nowrap; border-radius:16px; border:2px solid rgba(226,184,90,.28); background:rgba(10,4,18,.4); font-size:25px; font-weight:700; color:#fff; }',
      '.pb-vbot .vb .ic { display:flex; align-items:center; color:var(--accent); }',
      '.pb-vbot .vb .ic svg { width:32px; height:32px; fill:none; stroke:currentColor; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }',
      '.pb-vbot .vb .ic svg .f { fill:currentColor; stroke:none; }',
      '.pb-vbot .vb .lb { margin-left:10px; white-space:nowrap; }',
      '.pb-vbot .vb.skip { padding:0 14px; }',
      '.pb-vbot { padding-left:48px; padding-right:48px; }',
      '.pb-vbot .vb.skip .lb { margin-left:6px; font-size:24px; }',
      '.pb-vbot .vb.focused .ic { color:var(--on-accent); }',
      '.pb-vbot .vb.round { width:84px; height:84px; padding:0; justify-content:center; border-radius:50%; background:#3a1a5e; color:var(--accent); }',
      '.pb-vbot .vb.gold { border-color:var(--accent); color:var(--accent); }',
      '.pb-vbot .vb.focused { background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); border-color:#f8e7b0; color:var(--on-accent); }',
      '.pb .pb-menu { background:rgba(10,4,18,.97); border-color:rgba(226,184,90,.28); }',
      /* Barre films / séries épurée (style « streaming ») : dégradés, titre en bas, options en texte */
      '.pb .pb-vtop { align-items:center; gap:0; padding:40px 72px 90px; background:linear-gradient(180deg, rgba(10,4,18,.75), rgba(10,4,18,0)); }',
      '.pb .pb-vtop .bk svg { width:42px; height:42px; fill:none; stroke:#fff; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; display:block; }',
      '.pb .pb-vtop .app { font-size:34px; font-weight:500; margin-left:28px; }',
      '.pb .pb-vtop .sp { flex:1; }',
      '.pb .pb-vtop .clk { color:rgba(255,255,255,.85); font-size:34px; font-weight:600; }',
      '.pb .pb-vbot { left:0; right:0; bottom:0; border:0; border-radius:0; padding:150px 96px 48px; background:linear-gradient(180deg, rgba(10,4,18,0) 0%, rgba(10,4,18,.82) 45%, rgba(10,4,18,.96) 100%); }',
      '.pb .pb-vbot .trow { display:flex; align-items:flex-end; }',
      '.pb .pb-vbot .ttlw { flex:1; min-width:0; }',
      '.pb .pb-vbot .ttl { font-size:60px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.pb .pb-vbot .sub { font-size:32px; color:rgba(255,255,255,.85); margin-top:6px; }',
      '.pb .pb-vbot .meta { display:flex; align-items:center; margin-top:4px; font-size:24px; color:var(--muted); }',
      '.pb .pb-vbot .meta > * + * { margin-left:18px; }',
      '.pb .pb-vbot .meta .bds { display:flex; margin:0; }',
      '.pb .pb-vbot .meta .bds:empty { display:none; }',
      '.pb .pb-vbot .meta .bds:empty + * { margin-left:0; }',
      '.pb .pb-vbot .meta .slp { color:var(--accent); }',
      '.pb .pb-vbot .prow { margin-top:28px; gap:32px; }',
      '.pb .pb-vbot .tp, .pb .pb-vbot .td { color:#fff; font-size:28px; font-weight:500; }',
      '.pb .pb-vbot .pbar { height:6px; border-radius:3px; background:rgba(139,92,199,.55); }',
      '.pb .pb-vbot .pbar .fill { background:var(--accent); border-radius:3px; }',
      '.pb .pb-vbot .pbar .knob { width:28px; height:28px; margin:-14px 0 0 -14px; background:var(--accent); border:0; }',
      '.pb .pb-vbot .btns { margin-top:28px; }',
      '.pb .pb-vbot .btns > * + * { margin-left:12px; }',
      '.pb .pb-vbot .btns > .skip + .round, .pb .pb-vbot .btns > .round + .skip { margin-left:40px; }',
      '.pb .pb-vbot .vb { border:0; background:transparent; height:auto; font-weight:500; font-size:30px; color:#fff; border-radius:14px; }',
      '.pb .pb-vbot .vb .ic { color:#fff; }',
      '.pb .pb-vbot .vb.txt { padding:16px 24px; font-size:32px; }',
      '.pb .pb-vbot .vb.txt .ic svg { width:48px; height:48px; stroke-width:1.8; }',
      '.pb .pb-vbot .vb.txt .lb { margin-left:18px; }',
      '.pb .pb-vbot .vb.txt.focused { background:rgba(226,184,90,.15); color:var(--accent); font-weight:600; }',
      '.pb .pb-vbot .vb.txt.focused .ic { color:var(--accent); }',
      '.pb .pb-vbot .vb.skip { width:100px; height:100px; padding:0; justify-content:center; border-radius:50%; }',
      '.pb .pb-vbot .vb.skip .ic svg { width:68px; height:68px; stroke-width:1.7; }',
      '.pb .pb-vbot .vb.skip.focused { background:transparent; box-shadow:inset 0 0 0 6px var(--accent); }',
      '.pb .pb-vbot .vb.skip.focused .ic { color:var(--accent); }',
      '.pb .pb-vbot .vb.round { width:120px; height:120px; padding:0; justify-content:center; border-radius:50%; background:var(--accent); }',
      '.pb .pb-vbot .vb.round .ic { color:#1a0b2e; }',
      '.pb .pb-vbot .vb.round .ic svg { width:56px; height:56px; }',
      '.pb .pb-vbot .vb.round.focused { background:linear-gradient(180deg,#f8e7b0,#e2b85a); box-shadow:inset 0 0 0 6px #fff; }',
      '.pb .pb-vbot .vb.pill { padding:20px 36px; border:2px solid rgba(255,255,255,.5); background:rgba(26,11,46,.6); border-radius:24px; font-size:32px; }',
      '.pb .pb-vbot .vb.pill .ic svg { width:40px; height:40px; }',
      '.pb .pb-vbot .vb.pill .lb { margin-left:20px; }',
      '.pb .pb-vbot .vb.pill.focused { background:linear-gradient(180deg,#f8e7b0,#e2b85a 50%,#b07a22); border-color:#f8e7b0; color:#1a0b2e; }',
      '.pb .pb-vbot .vb.pill.focused .ic { color:#1a0b2e; }',
      /* Liste des chaînes par-dessus le direct (touche OK) */
      '.pb .pb-chl { position:absolute; left:0; top:0; bottom:0; width:1120px; padding:44px 70px 40px 48px;',
      '  background:linear-gradient(90deg, rgba(10,4,18,.97) 0%, rgba(10,4,18,.9) 70%, rgba(10,4,18,0) 100%); }',
      '.pb .pb-chl .hd { display:flex; align-items:center; }',
      '.pb .pb-chl .hd .pico { margin-right:20px; }',
      '.pb .pb-chl .hd .tt { font-size:44px; font-weight:800; color:var(--accent); flex:1; }',
      '.pb .pb-chl .hd .ct { font-size:28px; color:var(--muted); }',
      '.pb .pb-chl .hp { font-size:24px; color:var(--muted); margin:8px 0 22px; }',
      '.pb .pb-chl .rw { display:flex; align-items:center; height:96px; padding:0 20px; margin-bottom:6px; border-radius:16px; border:2px solid transparent; }',
      '.pb .pb-chl .rw.cur { background:#3a1a5e; border-color:rgba(226,184,90,.55); }',
      '.pb .pb-chl .rw.focused { background:linear-gradient(90deg,#f8e7b0,#e2b85a,#b07a22); border-color:#e2b85a; }',
      '.pb .pb-chl .no { width:90px; font-size:28px; font-weight:800; color:var(--muted); }',
      '.pb .pb-chl .rw.cur .no { color:var(--accent); }',
      '.pb .pb-chl .lg { width:120px; height:78px; border-radius:10px; background:#1e0d36; display:flex; align-items:center; justify-content:center; margin-right:24px; overflow:hidden; font-weight:800; color:var(--accent); }',
      '.pb .pb-chl .lg img { max-width:110px; max-height:70px; }',
      '.pb .pb-chl .tx { flex:1; min-width:0; }',
      '.pb .pb-chl .nm { font-size:32px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.pb .pb-chl .ep { font-size:24px; color:var(--accent); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.pb .pb-chl .now { font-size:20px; font-weight:800; padding:4px 12px; border-radius:8px; background:var(--accent); color:#1a0b2e; margin-left:16px; }',
      '.pb .pb-chl .rw.focused .nm, .pb .pb-chl .rw.focused .no { color:#1a0b2e; }',
      '.pb .pb-chl .rw.focused .ep { color:rgba(26,11,46,.75); }',
      '.pb .pb-chl .rw.focused .now { background:#1a0b2e; color:var(--accent); }',
      /* ---- comme Android : bandeau des chaînes ---- */
      '.pb-dec .top { padding:18px 30px; }',
      '.pb-dec .res { font-size:26px; }',
      '.pb-dec .no { font-size:32px; padding:2px 18px; border-radius:12px; }',
      '.pb-dec .nm { font-size:44px; }',
      '.pb-dec .dt { font-size:28px; }',
      '.pb-dec .clk { font-size:62px; line-height:1; color:#fff; background-image:linear-gradient(180deg,#ffffff 0%,#f1eef4 45%,#c9c2d2 65%,#ffffff 100%); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; -webkit-filter:drop-shadow(0 3px 4px rgba(0,0,0,.8)); filter:drop-shadow(0 3px 4px rgba(0,0,0,.8)); }',
      '.pb-dec .sec { font-size:26px; }',
      '.pb-dec .mid { padding:20px 30px; }',
      '.pb-dec .lg { width:240px; height:148px; flex:0 0 240px; border-radius:14px; }',
      '.pb-dec .lg img { max-width:212px; max-height:124px; }',
      '.pb-dec .row { font-size:32px; }',
      '.pb-dec .row .h { min-width:120px; }',
      '.pb-dec .row .r { font-size:28px; }',
      '.pb-dec .row.nx, .pb-dec .row.nx .h { font-size:30px; }',
      '.pb-dec .bar { height:10px; }',
      '.pb-dec .side .bds { display:flex; justify-content:flex-end; }',
      '.pb-dec .side .bds > * + * { margin-left:12px; }',
      '.pb-dec .pb-bd { font-size:24px; padding:4px 14px; border-radius:10px; }',
      '.pb-dec .bot { padding:16px 30px; font-size:26px; }',
      /* ---- comme Android : ligne d\'infos discrète des films (qualité, codecs, fin) ---- */
      '.pb .pb-vbot .meta .vmeta { font-size:24px; color:var(--muted); }'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------------ État */
  var S = null;

  function alive(s) { return S === s && !s.left; }

  /** Bandeau « 12+ · violence, langage grossier » en haut à gauche pendant 1 minute au début d'un film ou d'un épisode. */
  function showAudience(s, e) {
    if (s.audEl) { s.audEl.remove(); s.audEl = null; }
    clearTimeout(s.audTimer);
    var it = e && e.item;
    if (!it || !window.LPAudience) return;
    var target = it.kind === 'movie' ? it
      : (it.kind === 'episode' && it.seriesId ? { kind: 'series', id: String(it.seriesId).replace(/^series:/, '') } : null);
    if (!target) return;
    var tok = s.token;
    LPAudience.of(target).then(function (a) {
      if (!alive(s) || tok !== s.token || !a || (a.age == null && !(a.warn && a.warn.length))) return;
      var color = a.age == null ? 'var(--accent)' : a.age <= 0 ? '#2e7d32' : a.age < 12 ? '#9e7a10' : a.age < 16 ? '#d96f12' : a.age < 18 ? '#c4441a' : '#b71c1c';
      var txt = [];
      if (a.age != null) txt.push(el('div.age', { text: a.age <= 0 ? T('sh_age_all') : a.age + '+' }));
      if (a.warn && a.warn.length) txt.push(el('div.warn', { text: a.warn.map(function (w) { return T('sh_w_' + w); }).join(', ') }));
      var bar = el('div.bar'); bar.style.background = color;
      var box = el('div.pb-aud', null, [bar, el('div', null, txt)]);
      s.root.appendChild(box);
      s.audEl = box;
      s.audTimer = setTimeout(function () {
        if (s.audEl !== box) return;
        box.classList.add('off');
        setTimeout(function () { box.remove(); if (s.audEl === box) s.audEl = null; }, 1000);
      }, 60000);
    }, function () {});
  }
  function entry() { return S.list[S.index]; }

  function friendlyError(e, codecs) {
    var x = String(e || '').toUpperCase();
    if (/CONNECTION_FAILED/.test(x) && S && !S.live && !S.wasPlaying) return T('pb_err_vod_server');
    if (/CONNECTION|NETWORK|TIMEOUT|STALLED|MEDIA_ERR_2/.test(x)) return T(S && S.wasPlaying ? 'pb_err_network_lost' : 'pb_err_network');
    if (/NOT_SUPPORTED|UNSUPPORTED|INVALID_FORMAT|CODEC|MEDIA_ERR_3|MEDIA_ERR_4/.test(x)) {
      return T('pb_err_format');
    }
    if (/INVALID_URI|INVALID_URL/.test(x)) return T('pb_err_url');
    return T('pb_err_other');
  }

  /* « Poursuivre la lecture » : clé du film (« movie:id ») ou de la série (« series:id ») + épisode */
  function progressKey(e) {
    var it = e && e.item;
    if (!it) return null;
    if (it.kind === 'movie') return { key: App.favKey(it), ep: null };
    if (it.kind === 'episode' && it.seriesId) return { key: it.seriesId, ep: it.id };
    return null;
  }
  function saveProgress(s) {
    if (!s || s.live || !(s.dur > 0)) return;
    var pk = progressKey(s.list[s.index]);
    if (!pk) return;
    var nx = progressKey(s.list[s.index + 1]);
    App.history.save(pk.key, pk.ep, s.pos || 0, s.dur, nx && nx.key === pk.key ? nx.ep : null);
  }

  /* ---------- Langues mémorisées par série (ou par film) : appliquées aux épisodes suivants */
  function trackKey() { var pk = progressKey(S && S.list[S.index]); return pk ? pk.key : null; }
  function saveTrackPref(ch) {
    var key = trackKey(); if (!key) return;
    var all = U.store.get('track_prefs', {}) || {}, p = all[key] || {};
    if (ch.a) p.a = ch.a;
    if (ch.t) { p.t = ch.t; p.off = false; }
    if (ch.off) { delete p.t; p.off = true; }
    delete all[key]; all[key] = p;
    var ks = Object.keys(all); if (ks.length > 200) delete all[ks[0]];
    U.store.set('track_prefs', all);
  }
  /** Une fois la vidéo lancée : applique la langue audio / les sous-titres choisis pour cette série. */
  function applyTrackPref(s) {
    var key = trackKey(); if (!key) return;
    var p = (U.store.get('track_prefs', {}) || {})[key];
    if (!p) return;
    var tr = Player.tracks();
    function find(list, lang) { for (var i = 0; i < list.length; i++) if (lang && list[i].lang === lang) return list[i].index; return null; }
    var a = find(tr.audio, p.a);
    if (a !== null && a !== s.audioSel) { Player.selectTrack('AUDIO', a); s.audioSel = a; }
    if (p.off) { Player.subtitlesOff(true); s.textSel = null; }
    else { var t = find(tr.text, p.t); if (t !== null) { Player.subtitlesOff(false); Player.selectTrack('TEXT', t); s.textSel = t; } }
  }

  /* ---------- « Passer l'intro » (fin apprise par série) et compte à rebours « Épisode suivant » */
  function isEpisode(s) { var e = s.list[s.index]; return !!(e && e.item && e.item.kind === 'episode'); }
  function introEnd(s) { var key = trackKey(); var m = U.store.get('intro_end', {}) || {}; return key ? m[key] || 0 : 0; }
  function saveIntroEnd(ms) {
    var key = trackKey(); if (!key) return;
    var m = U.store.get('intro_end', {}) || {};
    delete m[key]; m[key] = ms;
    var ks = Object.keys(m); if (ks.length > 200) delete m[ks[0]];
    U.store.set('intro_end', m);
  }
  /** Avance manuelle au début d'un épisode : 10 s plus tard sans autre avance, c'est la fin de l'intro. */
  function learnIntro(s) {
    if (!isEpisode(s) || (s.pos || 0) > 300000) return;
    clearTimeout(s.learnTimer);
    s.learnTimer = setTimeout(function () {
      if (!alive(s) || Player.state !== 'playing') return;
      var at = (s.pos || 0) - 10000;
      if (at >= 20000 && at <= 300000) saveIntroEnd(at);
    }, 10000);
  }
  function updateHelpers(s) {
    if (s.live || s.error) { hideSkip(s); return; }
    var ep = isEpisode(s), pos = s.pos || 0, dur = s.dur || 0;
    // Fin d'épisode : compte à rebours de 10 s
    if (ep && !s.upNext && s.index < s.list.length - 1 && s.upNextCancelled !== s.index &&
        !(s.sleep && SLEEPS[s.sleep] < 0) && dur > 120000 && dur - pos > 0 && dur - pos <= 40000) startUpNext(s);
    // Début d'épisode : « Passer l'intro »
    var end = introEnd(s);
    var show = ep && !s.upNext && pos > 5000 && pos < (end ? end - 3000 : 240000) && !osdVisible() && !s.menu;
    if (show && !s.skipEl) { s.skipEl = el('div.pb-skip', { text: T('pb_skip_intro') }); s.root.appendChild(s.skipEl); }
    else if (!show) hideSkip(s);
  }
  function hideSkip(s) { if (s.skipEl) { s.skipEl.remove(); s.skipEl = null; } }
  function skipIntro(s) {
    var end = introEnd(s), pos = s.pos || 0;
    var target = end > pos ? end : pos + 85000;
    Player.seekBy(target - pos);
    s.pos = target;
    hideSkip(s);
    learnIntro(s);
  }
  function startUpNext(s) {
    var next = s.list[s.index + 1] || {};
    var parts = String(next.title || '').split(' · ');
    s.upNext = { left: 10 };
    s.upNextEl = el('div.pb-upnext', null, [
      el('div.t1'), el('div.t2', { text: parts.length > 1 ? parts.slice(1).join(' · ') : (next.title || '') }),
      el('div.bar', null, [el('div')]), el('div.t3', { text: T('pb_upnext_help') })
    ]);
    s.root.appendChild(s.upNextEl);
    hideSkip(s);
    function draw() {
      if (!s.upNextEl) return;
      s.upNextEl.querySelector('.t1').textContent = T('pb_upnext_in', { n: s.upNext.left });
      s.upNextEl.querySelector('.bar > div').style.width = ((10 - s.upNext.left) * 10) + '%';
    }
    draw();
    s.upNextTimer = setInterval(function () {
      if (!alive(s) || !s.upNext) { clearInterval(s.upNextTimer); return; }
      s.upNext.left--;
      draw();
      if (s.upNext.left <= 0) { stopUpNext(s); start(s.index + 1); }
    }, 1000);
  }
  function stopUpNext(s, cancelled) {
    clearInterval(s.upNextTimer);
    if (s.upNextEl) s.upNextEl.remove();
    s.upNextEl = null; s.upNext = null;
    if (cancelled) s.upNextCancelled = s.index;
  }

  function recordEpisode(e, clear) {
    var it = e && e.item;
    if (!it || it.kind !== 'episode' || !it.seriesId) return;
    var m = U.store.get(LAST_KEY, {}) || {};
    delete m[it.seriesId];
    if (!clear) m[it.seriesId] = it.id;
    var keys = Object.keys(m);
    if (keys.length > 300) delete m[keys[0]];
    U.store.set(LAST_KEY, m);
  }

  /* ------------------------------------------------------------------ Bandeaux */
  function osdVisible() { return !S.osd.classList.contains('off'); }

  function showOsd() {
    if (S.menu) return;
    S.osd.classList.remove('off');
    if (S.top) { S.top.classList.remove('off'); if (S.root) S.root.classList.add('pb-topon'); }
    refreshOsd();
    clearInterval(S.secTimer);
    var s0 = S;
    S.secTimer = setInterval(function () { if (alive(s0) && osdVisible()) refreshOsd(); }, S.live ? 1000 : 1000);
    clearTimeout(S.hideTimer);
    S.hideTimer = setTimeout(function () { if (S && !S.left) { if (S.btnIdx >= 0) { S.btnIdx = -1; } hideOsd(); } }, HIDE_MS + (S.live ? 0 : 3000));
  }

  function hideOsd(force) {
    // en pause (films) ou boutons actifs, le bandeau reste affiché
    if (!force && !S.live && (Player.state === 'paused' || S.btnIdx >= 0)) return;
    clearInterval(S.secTimer);
    clearTimeout(S.hideTimer);
    S.osd.classList.add('off');
    if (S.top) S.top.classList.add('off');
    if (S.root) S.root.classList.remove('pb-topon');
  }

  function refreshOsd() {
    if (S.live) refreshLive(); else refreshVod();
  }

  /* ---------- Direct : barre d'infos façon décodeur, en violet sombre */
  function badge(txt, gold) { return el('span.pb-bd' + (gold ? '.gold' : ''), { text: txt }); }
  function shortCodec(c) { return (c || '').replace(/ \(.*\)$/, ''); }
  function quality(h) { return h >= 2000 ? '4K' : h >= 1000 ? 'FHD' : h >= 700 ? 'HD' : h > 0 ? 'SD' : ''; }
  function aspect(w, h) { if (!w || !h) return ''; var r = w / h; return r > 2.2 ? '21:9' : r > 1.6 ? '16:9' : r > 1.2 ? '4:3' : ''; }

  function buildLive(root) {
    S.resEl = el('span.res');
    S.numEl = el('span.no');
    S.nameEl = el('span.nm.ellipsis');
    S.dateEl = el('span.dt');
    S.clockEl = el('span.clk');
    S.secEl = el('span.sec');
    S.logoEl = el('div.lg');
    S.nowStart = el('span.h'); S.nowEl = el('span.t.ellipsis'); S.leftEl = el('span.r');
    S.barEl = el('div', { style: { width: '0%' } });
    S.nxStart = el('span.h'); S.nextEl = el('span.t.ellipsis'); S.nxDur = el('span.r');
    S.badges1 = el('div.bds'); S.badges2 = el('div.bds');
    S.catEl = el('span'); S.rateEl = el('span');
    S.osd = el('div.osd.pb-dec', null, [
      el('div.top', null, [S.resEl, S.numEl, S.nameEl, S.dateEl, el('span', null, [S.clockEl, S.secEl])]),
      el('div.mid', null, [
        S.logoEl,
        el('div.prg', null, [
          el('div.row', null, [S.nowStart, S.nowEl, S.leftEl]),
          el('div.bar', null, [S.barEl]),
          el('div.row.nx', null, [S.nxStart, S.nextEl, S.nxDur])
        ]),
        el('div.side', null, [S.badges1, S.badges2])
      ]),
      el('div.bot', null, [S.catEl, S.rateEl, el('span.sp'),
        el('span', { html: '<b>▲▼</b> ' + T('pb_hint_channel') }), el('span', { html: '<b>OK</b> ' + T('pb_hint_info') }),
        el('span', { html: '<b>CH</b> ' + T('pb_hint_zap') })])
    ]);
    root.appendChild(S.osd);
    S.digitsEl = el('div.pb-digits.hidden');
    root.appendChild(S.digitsEl);
  }

  function liveHeader() {
    var e = entry() || {};
    S.numEl.textContent = String(S.index + 1);
    S.nameEl.textContent = e.title || '';
    S.logoEl.innerHTML = '';
    var initials = (e.title || '?').slice(0, 2).toUpperCase();
    if (e.logo) {
      S.logoEl.appendChild(el('img', { src: e.logo, onerror: function () { if (this.parentNode) this.parentNode.textContent = initials; } }));
    } else S.logoEl.textContent = initials;
    var it = e.item || {}, cat = '';
    try {
      var d = App.state.catalogs.live && App.state.catalogs.live.data;
      if (d && it.cat) d.categories.forEach(function (c) { if (c.id === it.cat) cat = c.name; });
    } catch (x) {}
    S.catEl.textContent = cat;
    S.headerIdx = S.index;
    S.epgRetry = false;
    S.epg = null;
    renderEpg();
    // Guide demandé seulement quand le zapping s'arrête (450 ms sans appui) : touche maintenue = 1 requête
    clearTimeout(S.epgLoadTimer);
    var s = S;
    S.epgLoadTimer = setTimeout(function () { if (alive(s)) loadEpg(); }, 450);
  }

  function loadEpg() {
    var e = entry(), s = S, idx = S.index;
    if (!e || !e.item || !e.item.id) return;
    App.epg(e.item).then(function (list) {
      if (!alive(s) || s.index !== idx) return;
      s.epg = list || [];
      renderEpg();
    }, function () {});
  }

  function renderEpg() {
    var now = Date.now(), list = S.epg || [], cur = null, nxt = null, i;
    for (i = 0; i < list.length; i++) if (list[i].start <= now && list[i].end > now) { cur = list[i]; break; }
    for (i = 0; i < list.length; i++) if (list[i] !== cur && list[i].start > now) { nxt = list[i]; break; }
    if (cur) {
      S.nowStart.textContent = U.hhmm(cur.start);
      S.nowEl.textContent = cur.title || T('pb_now');
      S.leftEl.textContent = T('pb_left', { n: Math.max(0, Math.round((cur.end - now) / 60000)) });
      var pct = Math.max(0, Math.min(100, (now - cur.start) / Math.max(1, cur.end - cur.start) * 100));
      S.barEl.style.width = pct.toFixed(1) + '%';
    } else {
      S.nowStart.textContent = '';
      S.nowEl.textContent = S.epg ? T('pb_no_epg') : '';
      S.leftEl.textContent = '';
      S.barEl.style.width = '0%';
    }
    S.nxStart.textContent = nxt ? U.hhmm(nxt.start) : '';
    S.nextEl.textContent = nxt ? (nxt.title || '') : '';
    S.nxDur.textContent = nxt ? Math.round((nxt.end - nxt.start) / 60000) + ' min' : '';
  }

  function refreshLive() {
    var n = new Date();
    S.clockEl.textContent = U.hhmm(n.getTime());
    S.secEl.textContent = ':' + (n.getSeconds() < 10 ? '0' : '') + n.getSeconds();
    S.dateEl.textContent = T('pb_days').split('|')[n.getDay()] + ' ' + n.getDate() + ' ' + T('pb_months').split('|')[n.getMonth()] + ' ' + n.getFullYear();
    var si = Player.streamInfo();
    S.resEl.textContent = si.width ? si.width + '×' + si.height : '';
    S.badges1.innerHTML = '';
    [aspect(si.width, si.height), si.vcodec, shortCodec(si.acodec)].forEach(function (b) { if (b) S.badges1.appendChild(badge(b)); });
    var q = quality(si.height); if (q) S.badges1.appendChild(badge(q, true));
    S.badges2.innerHTML = '';
    var it = (entry() || {}).item || {};
    if (it.id && App.isFav(it)) S.badges2.appendChild(badge('★ ' + T('pb_fav')));
    if (it.archive) S.badges2.appendChild(badge(T('pb_replay')));
    if (si.tlang) S.badges2.appendChild(badge('ST'));
    var br = Player.bitrate();
    S.rateEl.textContent = br > 0 ? T('pb_bitrate', { n: br.toFixed(1) }) : '';
    if (S.lastEpgAt !== Math.floor(n.getTime() / 15000)) {
      S.lastEpgAt = Math.floor(n.getTime() / 15000);
      renderEpg();
      // guide dépassé (tous les programmes terminés) : on le redemande (App.epg le garde 30 min en cache)
      var list = S.epg;
      if (list && list.length && list[list.length - 1].end <= Date.now() && !S.epgRetry) { S.epgRetry = true; loadEpg(); }
    }
  }
  function zap(delta) {
    var n = S.list.length;
    if (n < 2) { showOsd(); return; }
    S.index = (S.index + delta + n) % n;
    S.params.index = S.index;
    hideError();
    liveHeader();
    showOsd();
    clearTimeout(S.zapTimer);
    var s = S;
    S.zapTimer = setTimeout(function () { if (alive(s)) start(s.index); }, 450);
  }

  /* ---------- Liste des chaînes (OK pendant le direct) : ▲▼ parcourir, OK regarder, Retour fermer.
     Seules les lignes visibles sont dessinées (des milliers de chaînes possibles). */
  var CHL_ROWS = 9;
  function openChannels() {
    hideOsd(true);
    S.chl = { cur: S.index };
    S.chlList = el('div');
    var ic = window.LPIcon ? window.LPIcon.pico('live', 64) : null;
    S.chlEl = el('div.pb-chl', null, [
      el('div.hd', null, [ic, el('div.tt', { text: T('pb_chl_title') }), el('div.ct', { text: String(S.list.length) })]),
      el('div.hp', { text: T('pb_chl_help') }),
      S.chlList
    ]);
    S.root.appendChild(S.chlEl);
    drawChannels();
  }

  function drawChannels() {
    var n = S.list.length, c = S.chl.cur;
    var first = Math.max(0, Math.min(c - 4, n - CHL_ROWS));
    var box = S.chlList, now = Date.now();
    box.innerHTML = '';
    for (var i = first; i < Math.min(n, first + CHL_ROWS); i++) {
      var e = S.list[i] || {}, it = e.item || {};
      var initials = (e.title || '?').slice(0, 2).toUpperCase();
      var lg = el('div.lg');
      if (e.logo) lg.appendChild(el('img', { src: e.logo, onerror: function () { if (this.parentNode) this.parentNode.textContent = '•'; } }));
      else lg.textContent = initials;
      // Programme en cours, seulement s'il est déjà en mémoire (pas de requête par chaîne)
      var prog = '', cache = it.id && App.state.epg[it.id];
      if (cache && cache.list) for (var j = 0; j < cache.list.length; j++) {
        var p = cache.list[j];
        if (p.start <= now && p.end > now) { prog = p.title || ''; break; }
      }
      box.appendChild(el('div.rw' + (i === S.index ? '.cur' : '') + (i === c ? '.focused' : ''), null, [
        el('div.no', { text: String(i + 1) }),
        lg,
        el('div.tx', null, [el('div.nm', { text: e.title || '' }), prog ? el('div.ep', { text: prog }) : null]),
        i === S.index ? el('span.now', { text: T('pb_chl_now') }) : null
      ]));
    }
  }

  function closeChannels() {
    if (S.chlEl) S.chlEl.remove();
    S.chl = null; S.chlEl = null; S.chlList = null;
  }

  function chlKey(k) {
    var n = S.list.length, c = S.chl.cur;
    if (k === 'back' || k === 'left') { closeChannels(); showOsd(); return true; }
    if (k === 'up') c = (c - 1 + n) % n;
    else if (k === 'down') c = (c + 1) % n;
    else if (k === 'chup' || k === 'pageup') c = Math.max(0, c - CHL_ROWS);
    else if (k === 'chdown' || k === 'pagedown') c = Math.min(n - 1, c + CHL_ROWS);
    else if (k === 'enter') {
      closeChannels();
      if (c !== S.index) zap(c - S.index); else showOsd();
      return true;
    } else if (k === 'stop') return false;
    else return true;
    S.chl.cur = c;
    drawChannels();
    return true;
  }

  function typeDigit(d) {
    if (S.digits.length >= 4) S.digits = '';
    S.digits += d;
    S.digitsEl.textContent = S.digits;
    S.digitsEl.classList.remove('hidden');
    clearTimeout(S.digitTimer);
    var s = S;
    S.digitTimer = setTimeout(function () { if (alive(s)) jumpDigits(); }, 1500);
  }

  function cancelDigits() {
    clearTimeout(S.digitTimer);
    S.digits = '';
    S.digitsEl.classList.add('hidden');
  }

  function jumpDigits() {
    var n = parseInt(S.digits, 10);
    cancelDigits();
    if (!n || n < 1 || n > S.list.length) { UI.toast(T('pb_no_channel', { n: isNaN(n) ? '' : n }), 2500); return; }
    if (n - 1 === S.index) { showOsd(); return; }
    zap(n - 1 - S.index);
  }

  /* ---------- Films / séries : barre épurée en violet sombre, 10 options */
  var FORMATS = ['fit', 'zoom', 'stretch'];   // taille de l'image ; la valeur de départ vient des Réglages (pic_size)
  var FMT_KEYS = { fit: 'pb_fmt_fit', zoom: 'pb_fmt_zoom', stretch: 'pb_fmt_stretch' };
  function savedFormat() { var i = FORMATS.indexOf(U.store.get('pic_size', 'fit')); return i < 0 ? 0 : i; }
  var SLEEPS = [0, 30, 60, 120, -1];   // minutes ; -1 = fin de l'épisode

  function buildVod(root) {
    S.titleEl = el('div.ttl.ellipsis');
    S.subEl = el('div.sub');
    S.vbadges = el('div.bds');
    S.clockEl = el('div.clk');
    S.endEl = el('div.end');
    S.sleepEl = el('div.slp');
    // Haut : simple dégradé, retour + nom de l'appli, heure à droite
    S.top = el('div.osd-top.pb-vtop', null, [
      el('span.bk', { html: svg('<path d="M20 12H4M10 6l-6 6 6 6"/>') }),
      el('div.app', { text: 'Life Player' }),
      el('div.sp'),
      S.clockEl
    ]);
    S.posEl = el('div.tp');
    S.durEl = el('div.td');
    S.remEl = el('div.tr');
    S.barEl = el('div.fill', { style: { width: '0%' } });
    S.knob = el('div.knob', { style: { left: '0%' } });
    S.btnRow = el('div.btns');
    S.nextSlot = el('div.nxs');
    // Bas : titre + sous-titre (+ infos discrètes), « Épisode suivant », progression fine, commandes épurées
    S.osd = el('div.osd.pb-vbot', null, [
      el('div.trow', null, [
        el('div.ttlw', null, [S.titleEl, S.subEl, el('div.meta', null, [S.vbadges, S.endEl, S.sleepEl])]),
        S.nextSlot
      ]),
      el('div.prow', null, [S.posEl, el('div.pbar', null, [S.barEl, S.knob]), S.durEl]),
      S.btnRow
    ]);
    S.badge = el('div.badge-center.hidden', { text: '❚❚' });
    S.seekEl = el('div.pb-seek.hidden');
    S.fmt = savedFormat(); Player.setFormat(FORMATS[S.fmt]); S.sleep = 0; S.sleepAt = 0; S.btnIdx = -1;
    root.appendChild(S.top);
    root.appendChild(S.osd);
    root.appendChild(S.badge);
    root.appendChild(S.seekEl);
  }

  /* Icônes dessinées (SVG) : les symboles Unicode s'affichent mal ou en emoji sur certaines télés */
  function svg(d) { return '<svg viewBox="0 0 24 24">' + d + '</svg>'; }
  var VICON = {
    play: svg('<path class="f" d="M7 4.5v15l12.5-7.5z"/>'),
    pause: svg('<rect class="f" x="6" y="4.5" width="4.2" height="15" rx="1.2"/><rect class="f" x="13.8" y="4.5" width="4.2" height="15" rx="1.2"/>'),
    back: svg('<path d="M4.5 12a8 8 0 1 0 2.4-5.7"/><path d="M4.5 3v4.5H9"/><text class="f" x="12.4" y="15.6" font-size="7.6" font-weight="700" text-anchor="middle">10</text>'),
    fwd: svg('<path d="M19.5 12a8 8 0 1 1-2.4-5.7"/><path d="M19.5 3v4.5H15"/><text class="f" x="11.6" y="15.6" font-size="7.6" font-weight="700" text-anchor="middle">30</text>'),
    audio: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
    subs: svg('<path d="M4 5h16v11H10l-4 3.5V16H4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
    format: svg('<path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4"/><rect x="7" y="8" width="10" height="8" rx="1"/>'),
    sleep: svg('<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>'),
    episodes: svg('<path d="M12 4l9 4.5-9 4.5-9-4.5z"/><path d="M3 12.5l9 4.5 9-4.5M3 16l9 4.5 9-4.5"/>'),
    next: svg('<path class="f" d="M4 5v14l10-7z"/><rect class="f" x="16" y="5" width="3.2" height="14" rx="1"/>')
  };

  /** Les boutons : [id, icône, libellé] ; Épisodes et Suivant seulement pour les séries. */
  function vodButtons() {
    var b = [['back', VICON.back, ''], ['play', VICON[Player.state === 'paused' ? 'play' : 'pause'], ''], ['fwd', VICON.fwd, ''], ['sp', '', ''],
      ['audio', VICON.audio, T('pb_audio')], ['subs', VICON.subs, T('pb_subtitles')], ['format', VICON.format, T(FMT_KEYS[FORMATS[S.fmt]])],
      ['sleep', VICON.sleep, S.sleep ? sleepName(S.sleep) : T('pb_sleep')]];
    if (S.list.length > 1) b.push(['episodes', VICON.episodes, T('pb_episodes')]);
    // « Épisode suivant » : affiché au-dessus de la progression, atteint avec ▶ après la dernière option
    if (S.list.length > 1 && S.index < S.list.length - 1) b.push(['next', VICON.next, T('pb_next_ep_btn')]);
    return b;
  }
  function sleepName(i) { return SLEEPS[i] < 0 ? T('pb_sleep_end') : SLEEPS[i] >= 60 ? (SLEEPS[i] / 60) + ' h' : SLEEPS[i] + ' min'; }

  function drawButtons() {
    S.btnRow.innerHTML = '';
    S.nextSlot.innerHTML = '';
    S.btnDefs = vodButtons().filter(function (b) { return b[0] !== 'sp'; });
    var all = vodButtons();
    var k = 0;
    all.forEach(function (b) {
      if (b[0] === 'sp') { S.btnRow.appendChild(el('div.sp')); return; }
      var i = k++;
      var cls = b[0] === 'play' ? '.round' : (b[0] === 'back' || b[0] === 'fwd') ? '.skip' : b[0] === 'next' ? '.pill' : '.txt';
      var node = el('div.vb' + cls + (i === S.btnIdx ? '.focused' : ''), null, [
        el('span.ic', { html: b[1] }), b[2] ? el('span.lb', { text: b[2] }) : null
      ]);
      (b[0] === 'next' ? S.nextSlot : S.btnRow).appendChild(node);
    });
  }

  function vodHeader() {
    var e = entry() || {};
    // « Série · S01E03 · Le col » → titre « Série », sous-titre « S1 · E3 — Le col »
    var parts = String(e.title || '').split(' · ');
    var sub = S.list.length > 1 ? T('pb_ep_of', { i: S.index + 1, n: S.list.length }) : '';
    if (parts.length >= 3) {
      var m = /S(\d+)\s*E(\d+)/i.exec(parts[1]);
      sub = (m ? 'S' + parseInt(m[1], 10) + ' · E' + parseInt(m[2], 10) : parts[1]) + ' — ' + parts.slice(2).join(' · ');
    }
    S.titleEl.textContent = parts.length >= 3 ? parts[0] : (e.title || '');
    S.subEl.textContent = sub;
    S.pos = 0; S.dur = 0;
    refreshVod();
  }

  function refreshVod() {
    var now = Date.now();
    S.clockEl.textContent = U.hhmm(now);
    var pos = S.pos || 0, dur = S.dur || 0;
    S.posEl.textContent = U.duration(pos);
    S.durEl.textContent = dur > 0 ? U.duration(dur) : '--:--';
    var pct = dur > 0 ? Math.min(100, pos / dur * 100).toFixed(2) + '%' : '0%';
    S.barEl.style.width = pct; S.knob.style.left = pct;
    // Comme Android : une seule ligne discrète « FHD · H.264 · AC3 5.1 · Fin à 19:54 · ☾ 30 min »
    var si = Player.streamInfo(), parts = [];
    var q = quality(si.height); if (q) parts.push(q);
    if (si.vcodec) parts.push(si.vcodec);
    if (si.acodec) parts.push(shortCodec(si.acodec) + (si.channels === 6 ? ' 5.1' : si.channels === 8 ? ' 7.1' : si.channels === 2 ? ' 2.0' : ''));
    if (dur > 0) parts.push(T('pb_ends_at', { t: U.hhmm(now + Math.max(0, dur - pos)) }));
    if (S.sleep) parts.push('☾ ' + sleepName(S.sleep));
    S.vbadges.innerHTML = '';
    S.endEl.textContent = '';
    S.sleepEl.textContent = '';
    if (parts.length) S.vbadges.appendChild(el('span.vmeta', { text: parts.join('  ·  ') }));
    drawButtons();
  }

  function seek(deltaMs) {
    // Les appuis sont additionnés et un seul saut part 700 ms après le dernier : 1 requête au serveur
    // au lieu d'une par appui. Le saut vise une position absolue : juste même si un saut précédent est en cours.
    var s = S;
    if (s.seekTarget == null) { s.seekTarget = s.pos || 0; s.seekTotal = 0; }
    s.seekTarget = Math.max(0, s.seekTarget + deltaMs);
    if (s.dur > 0) s.seekTarget = Math.min(s.seekTarget, s.dur);
    s.seekTotal += deltaMs;
    s.pos = s.seekTarget;
    clearTimeout(s.seekSend);
    s.seekSend = setTimeout(function () {
      var tg = s.seekTarget; s.seekTarget = null;
      if (alive(s) && tg != null) { s.seekSentAt = Date.now(); Player.seekTo(tg); }
    }, 700);
    var tot = s.seekTotal;
    s.seekEl.textContent = (tot < 0 ? '−' : '+') + Math.abs(tot / 1000) + ' s';
    s.seekEl.classList.remove('hidden');
    clearTimeout(s.seekTimer);
    s.seekTimer = setTimeout(function () { if (S && S.seekEl) S.seekEl.classList.add('hidden'); }, 1200);
    showOsd();
  }

  function togglePause() {
    if (Player.state === 'paused') Player.resume();
    else if (Player.state === 'playing' || Player.state === 'buffering') Player.pause();
    showOsd();
  }

  function setSleep() {
    S.sleep = (S.sleep + 1) % SLEEPS.length;
    clearTimeout(S.sleepTimer);
    var m = SLEEPS[S.sleep], s = S;
    if (m > 0) S.sleepTimer = setTimeout(function () { if (alive(s)) { Player.stop(); App.back(); } }, m * 60000);
    UI.toast(S.sleep ? T('pb_sleep_now', { t: sleepName(S.sleep) }) : T('pb_sleep_off'), 2500);
  }

  function doButton(id) {
    if (id === 'play') togglePause();
    else if (id === 'back') seek(-10000);
    else if (id === 'fwd') seek(30000);
    else if (id === 'restart') { Player.seekBy(-(S.pos || 0) - 1000); S.pos = 0; showOsd(); }
    else if (id === 'audio' || id === 'subs') { S.btnIdx = -1; openMenu(); return; }
    else if (id === 'format') { S.fmt = (S.fmt + 1) % FORMATS.length; Player.setFormat(FORMATS[S.fmt]); UI.toast(T('pb_fmt_now', { t: T(FMT_KEYS[FORMATS[S.fmt]]) }), 2000); }
    else if (id === 'sleep') setSleep();
    else if (id === 'episodes') { S.btnIdx = -1; openEpisodes(); return; }
    else if (id === 'next') { if (S.index < S.list.length - 1) start(S.index + 1); }
    showOsd();
    refreshVod();
  }

  /** Liste des épisodes dans le panneau de droite (même mécanique que le menu des pistes). */
  function openEpisodes() {
    var rows = [{ head: T('pb_episodes') }];
    S.list.forEach(function (e, i) { rows.push({ type: 'EP', index: i, label: (i + 1) + '. ' + (e.title || ''), sel: i === S.index }); });
    hideOsd(true);
    S.menu = { rows: rows, cur: S.index + 1 };
    S.menuList = el('div.mlist');
    S.menuEl = el('div.pb-menu', null, [S.menuList]);
    S.root.appendChild(S.menuEl);
    drawMenu();
  }
  /* ---------- Menu des pistes */
  function openMenu() {
    var tr = Player.tracks();
    var rows = [{ head: T('pb_audio') }];
    if (!tr.audio.length) rows.push({ dis: true, label: T('pb_no_tracks') });
    tr.audio.forEach(function (a, i) {
      rows.push({ type: 'AUDIO', index: a.index,
        label: langName(a.lang, i + 1) + (a.codec ? ' · ' + a.codec : '') + (a.unsupported ? ' (' + T('pb_unsupported') + ')' : ''),
        sel: S.audioSel === null ? i === 0 : S.audioSel === a.index });
    });
    rows.push({ head: T('pb_subtitles') });
    rows.push({ type: 'OFF', label: T('pb_sub_off'), sel: S.textSel === null });
    tr.text.forEach(function (t, i) {
      rows.push({ type: 'TEXT', index: t.index, label: langName(t.lang, i + 1), sel: S.textSel === t.index });
    });
    var cur = 0;
    for (var i = 0; i < rows.length; i++) if (selectable(rows[i])) { cur = i; if (rows[i].sel) break; }
    // sur la ligne choisie de la première section
    for (var j = 0; j < rows.length; j++) if (selectable(rows[j]) && rows[j].sel) { cur = j; break; }
    hideOsd(true);
    S.menu = { rows: rows, cur: cur };
    S.menuList = el('div.mlist');
    S.menuEl = el('div.pb-menu', null, [S.menuList]);
    S.root.appendChild(S.menuEl);
    drawMenu();
  }

  function selectable(r) { return r && !r.head && !r.dis; }

  function drawMenu() {
    var m = S.menu, list = S.menuList, focusedEl = null;
    list.innerHTML = '';
    var inner = el('div');
    m.rows.forEach(function (r, i) {
      var node;
      if (r.head) node = el('div.pb-mhead', { text: r.head });
      else {
        node = el('div.pb-mrow' + (r.dis ? '.dis' : '') + (i === m.cur ? '.focused' : ''), null, [
          el('span.ck', { text: r.sel ? '✓' : '' }), el('span.ellipsis', { text: r.label })
        ]);
        if (i === m.cur) focusedEl = node;
      }
      inner.appendChild(node);
    });
    list.appendChild(inner);
    if (focusedEl) {
      var top = focusedEl.offsetTop, h = list.clientHeight;
      if (top + focusedEl.offsetHeight > list.scrollTop + h) list.scrollTop = top + focusedEl.offsetHeight - h + 20;
      else if (top < list.scrollTop) list.scrollTop = Math.max(0, top - 60);
    }
  }

  function closeMenu() {
    if (S.menuEl) S.menuEl.remove();
    S.menu = null; S.menuEl = null; S.menuList = null;
    showOsd();
  }

  function menuKey(k) {
    var m = S.menu, i;
    if (k === 'back' || k === 'left') { closeMenu(); return true; }
    if (k === 'up' || k === 'down') {
      var d = k === 'up' ? -1 : 1;
      for (i = m.cur + d; i >= 0 && i < m.rows.length; i += d) if (selectable(m.rows[i])) { m.cur = i; break; }
      drawMenu();
      return true;
    }
    if (k === 'enter') {
      var r = m.rows[m.cur];
      if (!selectable(r)) return true;
      if (r.type === 'EP') { closeMenu(); if (r.index !== S.index) start(r.index); return true; }
      var trs = Player.tracks();
      function langOf(list, idx) { for (var q = 0; q < list.length; q++) if (list[q].index === idx) return list[q].lang || ''; return ''; }
      if (r.type === 'AUDIO') {
        Player.selectTrack('AUDIO', r.index);
        S.audioSel = r.index;
        m.rows.forEach(function (x) { if (x.type === 'AUDIO') x.sel = x === r; });
        saveTrackPref({ a: langOf(trs.audio, r.index) });
      } else {
        if (r.type === 'OFF') { Player.subtitlesOff(true); S.textSel = null; saveTrackPref({ off: true }); }
        else { Player.subtitlesOff(false); Player.selectTrack('TEXT', r.index); S.textSel = r.index; saveTrackPref({ t: langOf(trs.text, r.index) }); }
        m.rows.forEach(function (x) { if (x.type === 'TEXT' || x.type === 'OFF') x.sel = x === r; });
      }
      drawMenu();
      return true;
    }
    if (k === 'stop') return false;
    return true;
  }

  /* ---------- Erreur */
  function showError(msg, detail) {
    S.error = true;
    stopUpNext(S); hideSkip(S);
    S.spin.classList.add('hidden');
    if (S.badge) S.badge.classList.add('hidden');
    if (S.menu) { S.menuEl.remove(); S.menu = null; }
    if (S.chl) closeChannels();
    var retry = UI.button(T('pb_retry'), '↻', { primary: true, onSelect: function () { start(S.index, S.wasPlaying && !S.live ? S.pos : 0); } });
    var back = UI.button(T('back'), '↩', { onSelect: function () { Player.stop(); App.back(); } });
    // Signaler la panne au panel (une fois par vidéo)
    var s = S, idx = S.index, reportBtn = null;
    if (window.Panel && Panel.report) {
      reportBtn = UI.button(T(s.reportedIdx === idx ? 'pb_reported' : 'pb_report'), '⚑', { onSelect: function () {
        if (s.reportedIdx === idx) return;
        s.reportedIdx = idx;
        reportBtn.querySelector('.t').textContent = T('pb_reported');
        var e = s.list[idx] || {}, it = e.item || {};
        var kind = s.live ? 'live' : it.kind === 'episode' ? 'episode' : 'movie';
        var catName = '';
        var cd = App.state.catalogs[s.live ? 'live' : it.kind === 'episode' ? 'series' : 'movie'];
        var catId = it.kind === 'episode' ? it.seriesCat : it.cat;
        if (cd && cd.data && cd.data.categories) cd.data.categories.forEach(function (c) { if (c.id === catId) catName = c.name; });
        var src = App.state.source || {};
        Panel.report(kind, e.title || it.name || '', catName, src.name || src.server || src.url || '', detail ? msg + ' [' + detail + ']' : msg).then(function (r) {
          UI.toast(T(r === 'ok' ? 'pb_report_sent' : r === 'dup' ? 'pb_report_dup' : r === 'too_many' ? 'pb_report_many' : 'pb_report_fail'), 4000);
        });
      } });
      reportBtn.style.marginLeft = '24px';
    }
    back.style.marginLeft = '24px';
    S.errEl.innerHTML = '';
    S.errEl.appendChild(el('div.box', null, [
      el('div.ic', { text: '⚠' }),
      el('div.tt', { text: T('pb_error') }),
      el('div.ms', { text: msg }),
      el('div.bt', null, [retry, back, reportBtn])
    ]));
    S.errEl.classList.remove('hidden');
    S.retryBtn = retry;
    showOsd();
    if (Nav.scope && Nav.scope.contains(S.errEl)) Nav.focus(retry);   // sinon : firstFocus au montage de l'écran
  }

  function hideError() {
    if (!S.error) return;
    S.error = false;
    S.errEl.innerHTML = '';
    S.errEl.classList.add('hidden');
  }

  /* ------------------------------------------------------------------ Lecture */
  /** Catégorie (films / séries) de la vidéo en cours, pour signaler les serveurs hors service dans la liste. */
  function catOf(e) {
    var it = e && e.item;
    if (!it || !window.VodHealth) return null;
    if (it.kind === 'movie' && it.cat) return { kind: 'movie', id: it.cat };
    if (it.kind === 'episode' && it.seriesCat) return { kind: 'series', id: it.seriesCat };
    return null;
  }
  function noteResult(e, ok, err) {
    var c = catOf(e);
    if (!c) return;
    if (ok) { VodHealth.mark(c.kind, c.id, 'ok'); return; }
    if (!/CONNECTION_FAILED/.test(String(err))) return;
    // Le compte répond mais pas la vidéo : c'est le serveur de la catégorie qui est hors service
    var p = App.state.provider;
    if (p && p.check) p.check().then(function () { VodHealth.mark(c.kind, c.id, 'dead'); }, function () {});
  }

  function onState(st) {
    S.spin.classList.toggle('hidden', st !== 'buffering' || S.error);
    if (S.badge) S.badge.classList.toggle('hidden', st !== 'paused');
    if (!S.live) {
      refreshVod();
      if (st === 'paused') { clearTimeout(S.hideTimer); if (!S.menu) { S.osd.classList.remove('off'); S.top.classList.remove('off'); } }
      else if (st === 'playing' && osdVisible()) showOsd();
    }
  }

  function onEnd() {
    if (S.live) { showError(T('pb_err_ended'), ''); return; }
    if (S.dur > 0) S.pos = S.dur;   // vu en entier
    saveProgress(S);
    if (S.sleep && SLEEPS[S.sleep] < 0) { Player.stop(); App.back(); return; }
    var next = S.index + 1;
    if (next < S.list.length) {
      UI.toast(T('pb_next_ep', { t: S.list[next].title || '' }), 3500);
      start(next);
      return;
    }
    recordEpisode(entry(), true);
    Player.stop();
    App.back();
  }

  function start(i, resumeAt) {
    var s = S;
    var e = s.list[i];
    clearTimeout(s.zapTimer);
    if (s.started && s.index !== i) saveProgress(s);   // vidéo précédente (épisode suivant…)
    s.started = true;
    stopUpNext(s); hideSkip(s); clearTimeout(s.learnTimer);
    s.tracksApplied = false;
    s.index = i;
    s.dur = 0; s.pos = 0; s.savedAt = 0;
    // Reprise là où on s'était arrêté (sauf reprise après coupure, déjà donnée)
    if (!s.live && !resumeAt) { var pk = progressKey(e); if (pk) resumeAt = App.history.resumeAt(pk.key, pk.ep); }
    if (s.live && e) App.history.addLive(e.item || (e.kind === 'live' ? e : null));
    s.params.index = i;
    var tok = ++s.token;
    s.noted = false;
    s.wasPlaying = false;
    s.reconnecting = false;
    hideError();
    s.audioSel = null; s.textSel = null;
    if (!s.live) { vodHeader(); showAudience(s, e); }
    else if (s.headerIdx !== i) liveHeader();
    showOsd();
    if (!e || !e.url) { showError(T('pb_err_url'), ''); return; }
    recordEpisode(e, false);
    // Dernière chaîne regardée : reprise en fond de la tuile « TV en direct » de l'accueil
    if (s.live && window.LPLastChannel) LPLastChannel.save(e);
    s.spin.classList.remove('hidden');
    Player.setRect(null);
    Player.play(e.url, {
      onState: function (st) {
        if (!alive(s) || tok !== s.token) return;
        if (st === 'playing' && !s.live && !s.noted) { s.noted = true; noteResult(e, true); }
        if (st === 'playing' && s.reconnecting) { s.reconnecting = false; UI.toast(T('pb_reconnected'), 2500); }
        onState(st);
      },
      onNotice: function (n) {
        if (!alive(s) || tok !== s.token || !n) return;
        if (n.type === 'audio_switch') UI.toast(T('pb_audio_switch', { from: n.from, to: n.to }), 5000);
        else if (n.type === 'audio_bad') UI.toast(T('pb_audio_bad', { codec: n.codec }), 6000);
        else if (n.type === 'engine2') UI.toast(T('pb_engine2'), 3000);
        else if (n.type === 'reconnect') {
          s.wasPlaying = true; s.reconnecting = true;
          UI.toast(T('pb_reconnect', { n: n.attempt, max: n.max }), 4000);
        }
        if (n.type === 'audio_switch') s.audioSel = n.index;
      },
      onTime: function (t) {
        if (!alive(s) || tok !== s.token || s.live) return;
        // Pendant un saut demandé ou en cours, on garde la position visée (le lecteur donne encore l'ancienne)
        if (s.seekTarget != null || Date.now() - (s.seekSentAt || 0) < 1500) { if (t.dur > 0) s.dur = t.dur; return; }
        s.pos = t.pos || 0;
        if (t.dur > 0) s.dur = t.dur;
        // Position notée toutes les 10 s
        if (Date.now() - (s.savedAt || 0) > 10000) { s.savedAt = Date.now(); saveProgress(s); }
        // Langues de la série appliquées une fois la vidéo lancée (les pistes sont alors connues)
        if (!s.tracksApplied && s.pos > 1500) { s.tracksApplied = true; applyTrackPref(s); }
        updateHelpers(s);
        if (osdVisible()) refreshVod();
      },
      onError: function (err, codecs) {
        if (!alive(s) || tok !== s.token) return;
        if (!s.live && !s.wasPlaying) noteResult(e, false, err);
        s.reconnecting = false;
        showError(friendlyError(err, codecs), err + (codecs ? ' · ' + codecs : ''));
      },
      onEnd: function () { if (alive(s) && tok === s.token) onEnd(); }
    }, { live: s.live, resumeAt: resumeAt || 0 });
  }

  function render(params) {
    Player.setFormat(U.store.get('pic_size', 'fit'));   // chaînes en direct comme films : taille choisie dans les Réglages
    injectCss();
    var list = params.list || [];
    var s = S = {
      list: list, index: Math.max(0, Math.min(params.index || 0, list.length - 1)), live: !!params.live, params: params,
      token: 0, left: false, error: false, menu: null, digits: '', epg: null, pos: 0, dur: 0, audioSel: null, textSel: null,
      hideTimer: null, zapTimer: null, digitTimer: null, seekTimer: null, tick: null
    };
    var root = el('div.pb');
    s.root = root;
    if (s.live) buildLive(root); else buildVod(root);
    s.spin = el('div.pb-spin', null, [el('div.ring'), el('div.txt', { text: T('loading') })]);
    root.appendChild(s.spin);
    s.errEl = el('div.pb-err.hidden');
    root.appendChild(s.errEl);

    s.tick = setInterval(function () {
      if (!alive(s)) { clearInterval(s.tick); return; }
      if (osdVisible()) refreshOsd();
    }, 15000);

    start(s.index);
    return root;
  }

  function key(k) {
    if (!S) return false;
    if (S.menu) return menuKey(k);
    if (S.chl) return chlKey(k);

    // Compte à rebours « Épisode suivant » : OK = tout de suite, Retour = annuler
    if (S.upNext) {
      if (k === 'enter') { stopUpNext(S); start(S.index + 1); return true; }
      if (k === 'back') { stopUpNext(S, true); return true; }
    }
    // « Passer l'intro » affiché (barre fermée) : OK saute l'intro
    if (S.skipEl && !S.live && S.btnIdx < 0 && k === 'enter') { skipIntro(S); return true; }

    if (k === 'back') {
      if (S.live && S.digits) { cancelDigits(); return true; }
      if (!S.live && S.btnIdx >= 0) { S.btnIdx = -1; hideOsd(true); return true; }
      Player.stop();
      return false;
    }
    if (k === 'stop') { Player.stop(); App.back(); return true; }

    if (S.live) {
      if (k === 'chup' || k === 'up') { cancelDigits(); zap(-1); return true; }
      if (k === 'chdown' || k === 'down') { cancelDigits(); zap(1); return true; }
      if (k.indexOf('digit') === 0) { typeDigit(k.slice(5)); showOsd(); return true; }
      if (S.error) return false;                  // boutons Réessayer / Retour
      if (k === 'enter' && S.digits) { jumpDigits(); return true; }
      // OK : liste des chaînes ; Info : bandeau de la chaîne
      if (k === 'enter' && S.list.length > 1) { openChannels(); return true; }
      if (k === 'enter' || k === 'info') {
        if (osdVisible()) hideOsd(true); else showOsd();
        return true;
      }
      showOsd();
      return true;
    }

    // Films / séries
    if (S.error) return false;
    // Boutons de la barre actifs : ◀ ▶ pour choisir, OK pour lancer, ▲ ou Retour pour revenir à l'avance rapide
    if (S.btnIdx >= 0) {
      var n = S.btnDefs ? S.btnDefs.length : 0;
      if (k === 'left') { S.btnIdx = Math.max(0, S.btnIdx - 1); drawButtons(); showOsd(); return true; }
      if (k === 'right') { S.btnIdx = Math.min(n - 1, S.btnIdx + 1); drawButtons(); showOsd(); return true; }
      if (k === 'enter') { var id = S.btnDefs[S.btnIdx][0]; doButton(id); return true; }
      // ▲ : d'abord « Épisode suivant » (affiché au-dessus de la barre), puis retour à l'avance rapide ; ▼ revient aux boutons
      var nextIdx = -1;
      for (var bi = 0; bi < n; bi++) if (S.btnDefs[bi][0] === 'next') nextIdx = bi;
      if (k === 'up') {
        S.btnIdx = nextIdx >= 0 && S.btnIdx !== nextIdx ? nextIdx : -1;
        drawButtons(); showOsd(); return true;
      }
      if (k === 'down' && S.btnIdx === nextIdx) { S.btnIdx = 1; drawButtons(); showOsd(); return true; }
    }
    if (k === 'down' || (k === 'enter' && !osdVisible())) { S.btnIdx = 1; showOsd(); refreshVod(); return true; }
    if (k === 'enter' || k === 'playpause') { togglePause(); return true; }
    if (k === 'play') { if (Player.state === 'paused') Player.resume(); showOsd(); return true; }
    if (k === 'pause') { if (Player.state !== 'paused') Player.pause(); showOsd(); return true; }
    if (k === 'left' || k === 'rewind') { seek(-10000); return true; }
    if (k === 'right' || k === 'forward') { seek(30000); learnIntro(S); return true; }
    if (k === 'info') { if (osdVisible()) hideOsd(true); else showOsd(); return true; }
    // CH+ / CH− : épisode suivant / précédent
    if (k === 'chup' && S.index < S.list.length - 1) { start(S.index + 1); return true; }
    if (k === 'chdown' && S.index > 0) { start(S.index - 1); return true; }
    showOsd();
    return true;
  }

  function leave() {
    if (!S) return;
    saveProgress(S);
    stopUpNext(S); clearTimeout(S.learnTimer);
    S.left = true;
    clearTimeout(S.hideTimer); clearTimeout(S.zapTimer); clearTimeout(S.digitTimer); clearTimeout(S.seekTimer); clearTimeout(S.seekSend); clearTimeout(S.epgLoadTimer);
    clearInterval(S.tick); clearInterval(S.secTimer); clearTimeout(S.sleepTimer);
    Player.stop();
  }

  App.register('playback', {
    render: render, key: key, leave: leave,
    firstFocus: function () { return S && S.error ? S.retryBtn : null; }
  });
})();
