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
      pb_fmt_fit: 'Image entière', pb_fmt_full: 'Plein écran', pb_fmt_now: 'Format : {t}', pb_sleep: 'Veille', pb_sleep_end: 'Fin de l\'épisode',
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
      pb_fmt_fit: 'Fit', pb_fmt_full: 'Full screen', pb_fmt_now: 'Format: {t}', pb_sleep: 'Sleep', pb_sleep_end: 'End of episode',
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
      '.pb-bd { display:inline-block; padding:3px 12px; border-radius:8px; font-size:22px; font-weight:700; background:#3a1a5e; border:2px solid #8b5cc7; color:#fff; white-space:nowrap; }',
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
      '.pb .pb-vbot .meta { display:flex; align-items:center; margin-top:10px; font-size:22px; color:var(--muted); }',
      '.pb .pb-vbot .meta > * + * { margin-left:18px; }',
      '.pb .pb-vbot .meta .bds { display:flex; margin:0; }',
      '.pb .pb-vbot .meta .bds:empty { display:none; }',
      '.pb .pb-vbot .meta .bds:empty + * { margin-left:0; }',
      '.pb .pb-vbot .meta .slp { color:var(--accent); }',
      '.pb .pb-vbot .prow { margin-top:30px; gap:30px; }',
      '.pb .pb-vbot .tp, .pb .pb-vbot .td { color:#fff; font-size:28px; font-weight:500; }',
      '.pb .pb-vbot .pbar { height:6px; border-radius:3px; background:rgba(139,92,199,.55); }',
      '.pb .pb-vbot .pbar .fill { background:var(--accent); border-radius:3px; }',
      '.pb .pb-vbot .pbar .knob { width:28px; height:28px; margin:-14px 0 0 -14px; background:var(--accent); border:0; }',
      '.pb .pb-vbot .btns { margin-top:26px; }',
      '.pb .pb-vbot .btns > * + * { margin-left:14px; }',
      '.pb .pb-vbot .vb { border:0; background:transparent; height:auto; font-weight:500; font-size:30px; color:#fff; border-radius:14px; }',
      '.pb .pb-vbot .vb .ic { color:#fff; }',
      '.pb .pb-vbot .vb.txt { padding:12px 22px; }',
      '.pb .pb-vbot .vb.txt .ic svg { width:44px; height:44px; stroke-width:1.8; }',
      '.pb .pb-vbot .vb.txt .lb { margin-left:16px; }',
      '.pb .pb-vbot .vb.txt.focused { background:rgba(226,184,90,.16); color:var(--accent); }',
      '.pb .pb-vbot .vb.txt.focused .ic { color:var(--accent); }',
      '.pb .pb-vbot .vb.skip { width:96px; height:96px; padding:0; justify-content:center; border-radius:50%; }',
      '.pb .pb-vbot .vb.skip .ic svg { width:64px; height:64px; stroke-width:1.7; }',
      '.pb .pb-vbot .vb.skip.focused { background:transparent; box-shadow:0 0 0 4px var(--accent); }',
      '.pb .pb-vbot .vb.skip.focused .ic { color:var(--accent); }',
      '.pb .pb-vbot .vb.round { width:116px; height:116px; padding:0; justify-content:center; border-radius:50%; background:var(--accent); }',
      '.pb .pb-vbot .vb.round .ic { color:#1a0b2e; }',
      '.pb .pb-vbot .vb.round .ic svg { width:48px; height:48px; }',
      '.pb .pb-vbot .vb.round.focused { background:#f8e7b0; box-shadow:0 0 0 5px #fff; }',
      '.pb .pb-vbot .vb.pill { padding:16px 30px; border:2px solid rgba(255,255,255,.45); background:rgba(26,11,46,.6); border-radius:18px; }',
      '.pb .pb-vbot .vb.pill .ic svg { width:36px; height:36px; }',
      '.pb .pb-vbot .vb.pill .lb { margin-left:16px; }',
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
      '.pb .pb-chl .rw.focused .now { background:#1a0b2e; color:var(--accent); }'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------------ État */
  var S = null;

  function alive(s) { return S === s && !s.left; }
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
    var next = s.list[s.index + 1] || 