/* Life Player · panel d'activation (même base Supabase que l'appli Android).
   Identifiant de la télé : MAC au format AA:BB:… et code à 6 chiffres, dérivés de l'identifiant Samsung (DUID). */
var Panel = (function () {
  'use strict';
  var CFG = {
    url: 'https://olxlnhsimhptsadztobg.supabase.co',
    key: 'sb_publishable_m4e4f9yWDgwswfqFZ6e_xA_IeRx8lgk',
    site: 'https://lifeplayertv.com',
    mirror: 'https://lifeplayer-tv.github.io'   // secours (même contenu) si le serveur ne répond pas
  };
  var VERSION = 'Life Player Samsung';
  try { VERSION += ' ' + tizen.application.getCurrentApplication().appInfo.version; } catch (e) {}

  function deviceSeed() {
    try { if (typeof webapis !== 'undefined' && webapis.productinfo) return 'tizen:' + webapis.productinfo.getDuid(); } catch (e) {}
    var s = U.store.get('device_seed', null);           // sur le PC (test) : identifiant aléatoire gardé
    if (!s) { s = 'web:' + Date.now() + ':' + Math.random(); U.store.set('device_seed', s); }
    return s;
  }

  var seed = deviceSeed();
  var h = U.sha256(seed + ':life-mac');
  var mac = [0, 2, 4, 6, 8, 10].map(function (i) { return h.substr(i, 2).toUpperCase(); }).join(':');
  var ch = U.sha256(seed + ':life-code');
  var code = ('000000' + (parseInt(ch.substr(0, 6), 16) % 1000000)).slice(-6);

  var state = {
    access: U.store.get('access', null),   // { status, expires, lifetime }
    checkedAt: 0,
    checking: false
  };

  function effective(a) {
    if (!a) return null;
    if ((a.status === 'trial' || a.status === 'active') && !a.lifetime && a.expires && a.expires * 1000 < Date.now()) return 'expired';
    return a.status;
  }
  function locked() { var s = effective(state.access); return s === 'expired' || s === 'blocked' || s === 'code_mismatch'; }

  function label() {
    var a = state.access, s = effective(a);
    if (!a) return T('pn_checking');
    var d = a.expires ? U.dateStr(a.expires * 1000) : '';
    if (s === 'active') return a.lifetime ? T('lifetime') : T('pn_until', { date: d });
    if (s === 'trial') return T('pn_trial_until', { date: d });
    if (s === 'blocked') return T('pn_blocked');
    if (s === 'code_mismatch') return T('pn_code_refused');
    return d ? T('pn_expired_on', { date: d }) : T('pn_expired');
  }

  function playlistJson(src) {
    if (!src) return {};
    var o = src.type === 'xtream' ? { type: 'xtream', server: src.server, user: src.user, pass: src.pass } : { type: 'm3u', url: src.url, epg: src.epg || null };
    if (src.name) o.name = src.name;
    return o;
  }

  /** Interroge le panel. onPlaylist(source) est appelé si une nouvelle playlist a été envoyée depuis le site,
      onCmds(ordres) s'il y a de nouveaux ordres sur les playlists enregistrées (modifier / supprimer). */
  function hello(currentSource, onPlaylist, onCmds) {
    if (state.checking) return Promise.resolve();
    state.checking = true;
    probe();
    // Playlist en cours + toutes celles enregistrées (le panel affiche la liste)
    var cur = playlistJson(currentSource);
    var all = window.App && App.state && App.state.playlists;
    if (currentSource && all && all.length) cur.list = all.map(playlistJson);
    var current = JSON.stringify(cur);
    var changed = current !== U.store.get('reported_playlist', null);
    var body = { p_mac: mac, p_code: code, p_version: VERSION };
    if (changed) body.p_tv_playlist = JSON.parse(current);
    return Net.postJson(CFG.url + '/rest/v1/rpc/device_hello', body, { apikey: CFG.key, Authorization: 'Bearer ' + CFG.key })
      .then(function (r) {
        if (!r || r.status === 'rate_limited') return;
        if (changed && r.status !== 'code_mismatch') U.store.set('reported_playlist', current);
        state.access = { status: r.status, expires: r.expires || null, lifetime: !!r.lifetime };
        state.checkedAt = Date.now();
        U.store.set('access', state.access);
        var p = r.playlist, at = r.playlist_at || 0;
        if (p && at > U.store.get('panel_playlist_at', 0) && !locked()) {
          U.store.set('panel_playlist_at', at);
          var src = p.type === 'xtream' ? { type: 'xtream', server: p.server, user: p.user, pass: p.pass } : { type: 'm3u', url: p.url, epg: p.epg || null };
          var base = function (s) { if (!s) return ''; var c = JSON.parse(JSON.stringify(s)); delete c.name; return JSON.stringify(c); };
          var name = (p.name && String(p.name).trim()) || null;
          if (base(src) !== base(currentSource)) { if (name) src.name = name; onPlaylist(src); }
          else if (currentSource && name && name !== currentSource.name) { currentSource.name = name; U.store.set('source', currentSource); }
        }
        // Ordres du panel sur les playlists : chacun n'est appliqué qu'une fois
        var done = U.store.get('panel_cmd_id', 0);
        var cmds = (r.pl_cmds || []).filter(function (c) { return c && c.id > done && c.match; })
          .sort(function (a, b) { return a.id - b.id; });
        if (cmds.length) {
          U.store.set('panel_cmd_id', cmds[cmds.length - 1].id);
          if (onCmds) onCmds(cmds);
        }
      })
      .catch(function () { /* hors connexion : on garde le dernier accès connu */ })
      .then(function () { state.checking = false; });
  }

  /** Signale une vidéo en panne. Résultat : 'ok', 'dup', 'too_many' ou 'error'. */
  function report(kind, title, category, playlist, reason) {
    var body = { p_mac: mac, p_code: code, p_kind: kind, p_title: String(title || '').slice(0, 200),
      p_category: category || null, p_playlist: playlist || null, p_reason: reason ? String(reason).slice(0, 300) : null };
    return Net.postJson(CFG.url + '/rest/v1/rpc/device_report', body, { apikey: CFG.key, Authorization: 'Bearer ' + CFG.key })
      .then(function (r) {
        if (r && r.dup) return 'dup';
        if (r && r.ok) return 'ok';
        return r && r.error === 'too_many' ? 'too_many' : 'error';
      }, function () { return 'error'; });
  }

  /* Site en ligne pour le QR code : le serveur, ou GitHub Pages s'il ne répond pas (revérifié au plus chaque minute). */
  var useMirror = false, probedAt = 0;
  function currentSite() { return useMirror ? CFG.mirror : CFG.site; }
  function probe() {
    if (Date.now() - probedAt < 60000) return;
    probedAt = Date.now();
    try {
      var x = new XMLHttpRequest();
      x.open('HEAD', CFG.site + '/update.json?t=' + Date.now(), true);
      x.timeout = 8000;
      x.onload = function () { useMirror = !(x.status >= 200 && x.status < 400); };
      x.onerror = x.ontimeout = function () { useMirror = true; };
      x.send();
    } catch (e) {}
  }
  probe();
  function siteUrl() { probe(); return currentSite() + '/#mac=' + mac + '&code=' + code; }
  /** Page d'activation du site, MAC et code déjà remplis (après « # », jamais envoyés au serveur). */
  function activationUrl() { probe(); return currentSite() + '/activation.html#mac=' + mac + '&code=' + code; }
  /** Écran de bienvenue : pendant l'essai, ou tant que le panel n'a jamais répondu. */
  function inTrial() { return !state.access || effective(state.access) === 'trial'; }

  I18N.add({
    fr: {
      pn_checking: 'vérification…', pn_until: 'jusqu\'au {date}', pn_trial_until: 'Essai jusqu\'au {date}',
      pn_blocked: 'Bloqué', pn_code_refused: 'Code refusé', pn_expired_on: 'Expiré le {date}', pn_expired: 'Expiré'
    },
    en: {
      pn_checking: 'checking…', pn_until: 'until {date}', pn_trial_until: 'Trial until {date}',
      pn_blocked: 'Blocked', pn_code_refused: 'Code refused', pn_expired_on: 'Expired on {date}', pn_expired: 'Expired'
    }
  });

  return { mac: mac, code: code, state: state, hello: hello, report: report, locked: locked, label: label, effective: effective,
    siteUrl: siteUrl, probe: probe, activationUrl: activationUrl, inTrial: inTrial,
    get siteLabel() { return currentSite().replace(/^https?:\/\//, ''); } };
})();
