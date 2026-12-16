/* Life Player · lecteur vidéo.
   Sur la télé : AVPlay (lecteur Samsung, gère TS, HLS, MP4, MKV…). Sur le PC (test) : balise <video>.
   Interface commune : Player.play(url, {onState, onTime, onError, onEnd, onNotice}, {live}), pause, resume, stop, seek, rect…

   Robustesse :
   1. Son non pris en charge par la télé (DTS…) : passage automatique sur une autre piste audio du film.
   2. Format refusé par AVPlay : nouvel essai avec le second lecteur de la télé (balise <video>).
   3. Coupure réseau en cours de lecture (erreur ou chargement bloqué) : reconnexion automatique
      (3 essais, 2 s / 4 s / 8 s) et reprise à l'endroit atteint.
   4. describe() : codecs du flux (« vidéo H.265 · son DTS · MKV ») pour les messages d'erreur. */
var Player = (function () {
  'use strict';
  var av = (typeof webapis !== 'undefined' && webapis.avplay) ? webapis.avplay : null;
  var objEl = document.getElementById('av-player');
  var vidEl = document.getElementById('html-player');
  var cb = {};
  var state = 'idle';        // idle | buffering | playing | paused
  var currentUrl = null;
  var rect = null;            // null = plein écran
  var ses = null;             // session de lecture en cours
  var sid = 0;                // identifiant du moteur ouvert (ignore les rappels d'un moteur fermé)

  var MAX_RETRIES = 3;
  var STALL_MS = 30000;       // chargement bloqué plus longtemps que ça après le début = coupure
  // Chaînes en direct : image bloquée 5 s = relance (jusqu'à 5 fois de suite, 1 s après la coupure)
  var LIVE_STALL_MS = 5000, LIVE_MAX_RETRIES = 5;
  function maxRetries() { return ses && ses.live ? LIVE_MAX_RETRIES : MAX_RETRIES; }
  var watchTimer = null;
  // Sons que cette génération de télés Samsung ne décode pas
  var BAD_AUDIO = /DTS|TRUEHD|MLP/i;

  function emit(name, a, b) { if (cb[name]) try { cb[name](a, b); } catch (e) {} }
  function setState(s) { state = s; emit('onState', s); }

  var fmt = 'fit';            // taille de l'image en plein écran : fit (image entière) | zoom (plein écran, bords rognés) | stretch (étirée)

  /** Largeur et hauteur de la vidéo en cours (AVPlay), ou null si inconnues. */
  function videoSize() {
    try {
      var v = (av.getCurrentStreamInfo() || []).filter(function (t) { return t.type === 'VIDEO'; })[0];
      var x = v ? extraOf(v) : {}, w = +x.Width || +x.width, h = +x.Height || +x.height;
      return w > 0 && h > 0 ? { w: w, h: h } : null;
    } catch (e) { return null; }
  }

  function applyRect() {
    var r = rect || { x: 0, y: 0, w: 1920, h: 1080 };
    var mode = rect ? 'fit' : fmt;     // vignette (aperçu) : toujours l'image entière
    var useAv = av && !(ses && ses.html);
    var elx = useAv ? objEl : vidEl;
    elx.style.left = r.x + 'px'; elx.style.top = r.y + 'px'; elx.style.width = r.w + 'px'; elx.style.height = r.h + 'px';
    if (!useAv) { vidEl.style.objectFit = mode === 'zoom' ? 'cover' : mode === 'stretch' ? 'fill' : 'contain'; return; }
    var d = r, method = mode === 'fit' ? 'PLAYER_DISPLAY_MODE_LETTER_BOX' : 'PLAYER_DISPLAY_MODE_FULL_SCREEN';
    if (mode === 'zoom') {
      // Plein écran sans déformer : la vidéo est agrandie jusqu'à couvrir l'écran, les bords qui dépassent sont coupés
      var s = videoSize();
      if (s) {
        var k = Math.max(r.w / s.w, r.h / s.h), w = Math.round(s.w * k), h = Math.round(s.h * k);
        d = { x: r.x - Math.round((w - r.w) / 2), y: r.y - Math.round((h - r.h) / 2), w: w, h: h };
      } else method = 'PLAYER_DISPLAY_MODE_LETTER_BOX';
    }
    try { av.setDisplayMethod(method); } catch (e) {}
    try { av.setDisplayRect(d.x, d.y, d.w, d.h); } catch (e) {
      try { av.setDisplayMethod('PLAYER_DISPLAY_MODE_LETTER_BOX'); av.setDisplayRect(r.x, r.y, r.w, r.h); } catch (e2) {}
    }
  }

  /** Zone d'affichage : {x,y,w,h} en pixels 1920×1080, ou null pour le plein écran. */
  function setRect(r) { rect = r; applyRect(); }

  /* ------------------------------------------------------------------ Codecs */
  var CODECS = [
    [/^(H264|AVC|AVC1|X264)/, 'H.264'], [/^(HEVC|HVC1|HEV1|H265|X265)/, 'H.265'], [/^VP9|VP09/, 'VP9'], [/^VP8/, 'VP8'],
    [/^(AV1|AV01)/, 'AV1'], [/^(MPEG2|MP2V|MPG2)/, 'MPEG-2'], [/^(XVID|DIVX|DX50|MP4V|FMP4|MPEG4)/, 'MPEG-4 / DivX'],
    [/^(WVC1|VC1|WMV)/, 'VC-1 / WMV'], [/DTS/, 'DTS'], [/^(E-?AC-?3|EC-3|DDP)/, 'E-AC3 (Dolby Digital Plus)'],
    [/^(AC-?3|A52|DD)/, 'AC3 (Dolby Digital)'], [/TRUEHD|MLP/, 'Dolby TrueHD'], [/^(AAC|MP4A)/, 'AAC'],
    [/^(MP3|MPGA|MP2|MPA)/, 'MP3'], [/OPUS/, 'Opus'], [/VORBIS/, 'Vorbis'], [/FLAC/, 'FLAC'], [/PCM|LPCM/, 'PCM']
  ];
  function codecName(fourCC) {
    // La télé écrit « audio/x-eac3 », « video/x-h265 » ; d'autres sources « A_DTS », « hvc1 »…
    var x = String(fourCC || '').toUpperCase().replace(/^(AUDIO|VIDEO|TEXT)\//, '').replace(/^X-/, '').replace(/^[AV]_/, '').replace(/\s+/g, '');
    if (!x) return '';
    for (var i = 0; i < CODECS.length; i++) if (CODECS[i][0].test(x)) return CODECS[i][1];
    return x;
  }
  function extraOf(t) { try { return JSON.parse(t.extra_info || '{}') || {}; } catch (e) { return {}; } }
  function fourccOf(t) { var x = extraOf(t); return x.fourCC || x.fourcc || x.codec || ''; }

  /** Description courte des codecs du flux ouvert, ex. « vidéo H.265 · son DTS · MKV ». */
  function describe() {
    var parts = [], video = '', audio = '';
    if (av && ses && !ses.html) {
      try {
        (av.getCurrentStreamInfo() || []).forEach(function (t) {
          var n = codecName(fourccOf(t));
          if (!n) return;
          if (t.type === 'VIDEO') {
            var x = extraOf(t), w = Number(x.Width || x.width), h = Number(x.Height || x.height);
            video = T('pl_video') + ' ' + n + (w && h ? ' ' + w + '×' + h : '');
          }
          if (t.type === 'AUDIO') audio = T('pl_audio') + ' ' + n;
        });
      } catch (e) {}
    }
    if (video) parts.push(video);
    if (audio) parts.push(audio);
    var m = /\.(\w{2,4})(?:\?|$)/.exec(currentUrl || '');
    if (m) parts.push(m[1].toUpperCase());
    return parts.join(' · ');
  }

  /** Infos du flux ouvert pour les barres : taille, codecs, canaux, langues. */
  function streamInfo() {
    var r = { width: 0, height: 0, vcodec: '', acodec: '', channels: 0, alang: '', tlang: '' };
    if (av && ses && !ses.html) {
      try {
        (av.getCurrentStreamInfo() || []).forEach(function (t) {
          var x = extraOf(t);
          if (t.type === 'VIDEO') { r.width = Number(x.Width || x.width) || 0; r.height = Number(x.Height || x.height) || 0; r.vcodec = codecName(fourccOf(t)); }
          if (t.type === 'AUDIO') { r.acodec = codecName(fourccOf(t)); r.channels = Number(x.channels) || 0; r.alang = x.language || ''; }
          if (t.type === 'TEXT') r.tlang = x.track_lang || x.language || '';
        });
      } catch (e) {}
    } else if (vidEl) {
      r.width = vidEl.videoWidth || 0; r.height = vidEl.videoHeight || 0;
    }
    return r;
  }
  /** Débit actuel du flux en Mb/s (0 si la télé ne le donne pas). */
  function bitrate() {
    if (!useAvSafe()) return 0;
    try { var b = Number(av.getStreamingProperty('CURRENT_BANDWIDTH')); return b > 0 ? b / 1000000 : 0; } catch (e) { return 0; }
  }
  function useAvSafe() { return av && !(ses && ses.html); }
  /** Taille de l'image en plein écran : 'fit' (image entière), 'zoom' (plein écran, bords rognés) ou 'stretch' (étirée). */
  function setFormat(mode) {
    fmt = mode === 'zoom' || mode === 'stretch' ? mode : 'fit';
    if (state !== 'idle' || ses) applyRect();
  }
  function getFormat() { return fmt; }

  /* ------------------------------------------------------------------ 1. Piste audio de secours */
  function fixAudio() {
    if (!av) return;
    try {
      var cur = (av.getCurrentStreamInfo() || []).filter(function (t) { return t.type === 'AUDIO'; })[0];
      if (!cur || !BAD_AUDIO.test(fourccOf(cur))) return;
      var curLang = extraOf(cur).language || '';
      var good = (av.getTotalTrackInfo() || []).filter(function (t) { return t.type === 'AUDIO' && !BAD_AUDIO.test(fourccOf(t)); });
      var pick = good.filter(function (t) { return curLang && extraOf(t).language === curLang; })[0] || good[0];
      var bad = codecName(fourccOf(cur));
      if (pick) {
        av.setSelectTrack('AUDIO', pick.index);
        emit('onNotice', { type: 'audio_switch', from: bad, to: codecName(fourccOf(pick)), index: pick.index });
      } else {
        emit('onNotice', { type: 'audio_bad', codec: bad });
      }
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ Moteurs */
  function closeEngines() {
    sid++;
    clearTimeout(ses && ses.stallTimer);
    clearTimeout(ses && ses.retryTimer);
    if (av) {
      try { av.stop(); } catch (e) {}
      try { av.close(); } catch (e) {}
      objEl.style.display = 'none';
    }
    vidEl.onplaying = vidEl.onwaiting = vidEl.ontimeupdate = vidEl.onended = vidEl.onerror = vidEl.onloadedmetadata = null;
    try { vidEl.pause(); vidEl.removeAttribute('src'); vidEl.load(); } catch (e) {}
    vidEl.style.display = 'none';
  }

  function stop() {
    closeEngines();
    clearInterval(watchTimer);
    currentUrl = null;
    ses = null;
    setState('idle');
  }

  function play(url, callbacks, opts) {
    // Même chaîne déjà en cours (ex. aperçu de l'accueil repris par l'écran Direct) : on garde le flux
    // au lieu de le couper et le rouvrir (2 connexions en 1 s, refusées sur un abonnement à 1 connexion).
    if (opts && opts.live && ses && ses.live && url === currentUrl && (state === 'playing' || state === 'buffering')) {
      cb = callbacks || {};
      applyRect();
      setTimeout(function () { if (currentUrl === url) emit('onState', state); }, 0);
      return;
    }
    stop();
    cb = callbacks || {};
    currentUrl = url;
    ses = { url: url, live: !!(opts && opts.live), html: !av, retries: 0, played: false, pos: 0,
      resumeAt: (opts && opts.resumeAt) || 0, okSince: 0,
      stallTimer: null, retryTimer: null, progAt: 0 };
    setState('buffering');
    startEngine();
    // Chaîne : image figée sans signal de chargement (le temps n'avance plus) = coupure, on relance
    if (ses.live) {
      var mine = ses;
      watchTimer = setInterval(function () {
        if (ses !== mine) { clearInterval(watchTimer); return; }
        // En pause ou en chargement : le compte repart de zéro à la reprise
        if (state !== 'playing') { if (ses.progAt) ses.progAt = Date.now(); return; }
        if (ses.played && ses.progAt && Date.now() - ses.progAt > LIVE_STALL_MS) { ses.progAt = 0; handleError('NETWORK_STALLED'); }
      }, 1000);
    }
  }

  function startEngine() {
    if (!ses) return;
    if (av && !ses.html) openAv(); else openHtml();
  }

  function onProgress(posMs) {
    if (!ses) return;
    if (posMs > 0) {
      if (!ses.played) { ses.played = true; ses.okSince = posMs; ses.progAt = Date.now(); }
      if (posMs !== ses.pos) ses.progAt = Date.now();
      ses.pos = posMs;
      // Une minute de lecture sans souci depuis la dernière reconnexion : compteur remis à zéro
      if (ses.retries && posMs - ses.okSince > 60000) ses.retries = 0;
    }
  }

  function bufferingStarted(my) {
    if (!ses || !ses.played) return;
    clearTimeout(ses.stallTimer);
    ses.stallTimer = setTimeout(function () { if (my === sid) handleError('NETWORK_STALLED'); }, ses.live ? LIVE_STALL_MS : STALL_MS);
  }
  function bufferingEnded() { if (ses) clearTimeout(ses.stallTimer); }

  function openAv() {
    var my = ++sid, url = ses.url;
    objEl.style.display = 'block';
    try {
      av.open(url);
      av.setListener({
        onbufferingstart: function () { if (my !== sid) return; setState('buffering'); bufferingStarted(my); },
        onbufferingcomplete: function () { if (my !== sid) return; bufferingEnded(); if (state !== 'paused') setState('playing'); },
        oncurrentplaytime: function (t) { if (my !== sid) return; onProgress(t); emit('onTime', { pos: t, dur: safeDuration() }); },
        onstreamcompleted: function () { if (my !== sid) return; if (ses && ses.live) { handleError('NETWORK_STALLED'); return; } setState('idle'); emit('onEnd'); },
        onerror: function (e) { if (my === sid) handleError(String(e)); },
        onevent: function () {}
      });
      applyRect();
      try { av.setStreamingProperty('ADAPTIVE_INFO', 'BITRATES=AUTO'); } catch (e) {}
      av.prepareAsync(function () {
        if (my !== sid) return;
        applyRect();
        fixAudio();
        var go = function () { if (my !== sid) return; try { av.play(); } catch (e) {} setState('playing'); };
        if (ses.resumeAt > 0 && !ses.live) {
          var at = ses.resumeAt; ses.resumeAt = 0;
          try { av.seekTo(Math.floor(at), go, go); } catch (e) { go(); }
        } else go();
      }, function (e) { if (my === sid) handleError(String(e)); });
    } catch (e) {
      handleError(String(e));
    }
  }

  function openHtml() {
    var my = ++sid;
    vidEl.style.display = 'block';
    applyRect();
    vidEl.onplaying = function () { if (my !== sid) return; bufferingEnded(); setState('playing'); };
    vidEl.onwaiting = function () { if (my !== sid) return; setState('buffering'); bufferingStarted(my); };
    vidEl.ontimeupdate = function () {
      if (my !== sid) return;
      onProgress(vidEl.currentTime * 1000);
      emit('onTime', { pos: vidEl.currentTime * 1000, dur: (vidEl.duration || 0) * 1000 });
    };
    vidEl.onended = function () { if (my !== sid) return; if (ses && ses.live) { handleError('NETWORK_STALLED'); return; } setState('idle'); emit('onEnd'); };
    vidEl.onerror = function () { if (my === sid) handleError('MEDIA_ERR_' + (vidEl.error ? vidEl.error.code : '?')); };
    vidEl.onloadedmetadata = function () {
      if (my !== sid || !ses || !(ses.resumeAt > 0) || ses.live) return;
      try { vidEl.currentTime = ses.resumeAt / 1000; } catch (e) {}
      ses.resumeAt = 0;
    };
    vidEl.src = ses.url;
    var p = vidEl.play();
    if (p && p.catch) p.catch(function () {});
  }

  /* ------------------------------------------------------------------ 2 + 3. Erreurs : autre lecteur, reconnexion */
  function isFormatError(x) { return /NOT_SUPPORTED|UNSUPPORTED|INVALID_FORMAT|CODEC|MEDIA_ERR_3|MEDIA_ERR_4/.test(x); }
  function isNetworkError(x) { return /CONNECTION|NETWORK|TIMEOUT|STALLED|MEDIA_ERR_2/.test(x); }

  function handleError(err) {
    if (!ses) return;
    var x = String(err || '').toUpperCase();
    // 2. AVPlay refuse le format : essai avec le second lecteur de la télé
    if (av && !ses.html && !ses.played && isFormatError(x)) {
      var info = describe();
      ses.html = true;
      closeEngines();
      emit('onNotice', { type: 'engine2', info: info });
      ses.firstError = { err: String(err), info: info };
      openHtml();
      return;
    }
    // 3. Coupure en cours de lecture : reconnexion et reprise
    if (ses.played && isNetworkError(x) && ses.retries < maxRetries()) {
      ses.retries++;
      var n = ses.retries;
      ses.resumeAt = ses.live ? 0 : ses.pos;
      ses.okSince = ses.pos;
      ses.played = false;
      ses.wasPlaying = true;
      closeEngines();
      setState('buffering');
      emit('onNotice', { type: 'reconnect', attempt: n, max: maxRetries() });
      ses.retryTimer = setTimeout(function () { if (ses && currentUrl === ses.url) startEngine(); }, ses.live ? 1000 : 2000 * Math.pow(2, n - 1));
      return;
    }
    // Pendant une reconnexion, l'échec d'ouverture compte comme un nouvel essai
    if (ses.wasPlaying && !ses.played && isNetworkError(x) && ses.retries < maxRetries()) {
      ses.played = true;
      handleError(err);
      return;
    }
    var detail = describe();
    if (ses.firstError) { err = ses.firstError.err; detail = ses.firstError.info || detail; }
    clearTimeout(ses.stallTimer);
    setState('idle');
    emit('onError', String(err), detail);
  }

  function safeDuration() { try { return (av && !(ses && ses.html)) ? av.getDuration() : (vidEl.duration || 0) * 1000; } catch (e) { return 0; } }
  function position() { try { return (av && !(ses && ses.html)) ? av.getCurrentTime() : vidEl.currentTime * 1000; } catch (e) { return 0; } }
  function useAv() { return av && !(ses && ses.html); }

  function pause() {
    if (state !== 'playing' && state !== 'buffering') return;
    try { if (useAv()) av.pause(); else vidEl.pause(); } catch (e) {}
    if (ses) clearTimeout(ses.stallTimer);
    setState('paused');
  }
  function resume() {
    if (state !== 'paused') return;
    try { if (useAv()) av.play(); else vidEl.play(); } catch (e) {}
    setState('playing');
  }
  function toggle() { if (state === 'paused') resume(); else pause(); }

  /** Avance / recule de deltaMs (films et séries). */
  function seekBy(deltaMs) {
    var target = Math.max(0, position() + deltaMs);
    var dur = safeDuration();
    if (dur > 0) target = Math.min(target, dur - 2000);
    try {
      if (useAv()) av.seekTo(Math.floor(target), function () {}, function () {});
      else vidEl.currentTime = target / 1000;
    } catch (e) {}
  }

  /** Va à la position absolue targetMs (films et séries). */
  function seekTo(targetMs) {
    var target = Math.max(0, targetMs);
    var dur = safeDuration();
    if (dur > 0) target = Math.min(target, dur - 2000);
    try {
      if (useAv()) av.seekTo(Math.floor(target), function () {}, function () {});
      else vidEl.currentTime = target / 1000;
    } catch (e) {}
  }

  /** Pistes audio et sous-titres (AVPlay uniquement). */
  function tracks() {
    if (!useAv()) return { audio: [], text: [] };
    var res = { audio: [], text: [] };
    try {
      (av.getTotalTrackInfo() || []).forEach(function (t) {
        var extra = extraOf(t);
        var lang = extra.language || extra.track_lang || '';
        var codec = codecName(fourccOf(t));
        if (t.type === 'AUDIO') res.audio.push({ index: t.index, lang: lang, extra: extra, codec: codec, unsupported: BAD_AUDIO.test(fourccOf(t)) });
        if (t.type === 'TEXT') res.text.push({ index: t.index, lang: lang, extra: extra });
      });
    } catch (e) {}
    return res;
  }
  function selectTrack(type, index) { try { if (useAv()) av.setSelectTrack(type, index); } catch (e) {} }
  function subtitlesOff(off) { try { if (useAv()) av.setSilentSubtitle(!!off); } catch (e) {} }

  // La télé suspend l'appli (touche Home) : on arrête proprement la vidéo
  document.addEventListener('visibilitychange', function () {
    if (!useAv()) return;
    if (document.hidden && state !== 'idle') { try { av.suspend(); } catch (e) {} }
    else if (!document.hidden && currentUrl) { try { av.restore(); } catch (e) {} }
  });

  if (typeof I18N !== 'undefined') I18N.add({ fr: { pl_video: 'vidéo', pl_audio: 'son' }, en: { pl_video: 'video', pl_audio: 'audio' } });

  return { play: play, stop: stop, pause: pause, resume: resume, toggle: toggle, seekBy: seekBy, seekTo: seekTo, setRect: setRect,
    position: position, duration: safeDuration, tracks: tracks, selectTrack: selectTrack, subtitlesOff: subtitlesOff,
    describe: describe, codecName: codecName, streamInfo: streamInfo, bitrate: bitrate, setFormat: setFormat, getFormat: getFormat,
    _simulate: function (err) { handleError(err); },   // tests : simuler une panne (coupure, format refusé)
    get state() { return state; }, get url() { return currentUrl; }, native: !!av };
})();
