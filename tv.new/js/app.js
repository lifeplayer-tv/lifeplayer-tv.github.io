/* Life Player · cœur de l'appli : écrans, touches de la télécommande, catalogues, favoris, panel. */
var App = (function () {
  'use strict';
  var screens = {};            // nom → { render(params) → élément, key?(k) → bool, leave?() }
  var stack = [];              // historique { name, params, focus }
  var cur = null;              // écran affiché { name, params, def, el }
  var keyStack = [];           // gestionnaires prioritaires (fenêtres)

  var state = {
    source: U.store.get('source', null),
    provider: null,
    catalogs: {},              // live|movie|series → { loading, data, error, promise }
    favorites: [],
    epg: {},                   // id chaîne → { at, list }
    details: {},
    expiry: null
  };
  state.provider = Api.provider(state.source);

  /* Favoris rangés PAR PLAYLIST (les radios favorites restent communes, clé à part). */
  function favStoreKey(src) {
    if (!src) return null;
    var id = src.type === 'xtream' ? 'x|' + String(src.server || '').replace(/\/+$/, '') + '|' + src.user : 'm|' + src.url;
    var h = 0;
    for (var i = 0; i < id.length; i++) { h = ((h << 5) - h + id.charCodeAt(i)) | 0; }
    return 'favorites_' + (h >>> 0).toString(16);
  }
  function loadFavorites() {
    var key = favStoreKey(state.source);
    if (!key) return [];
    // Anciennes versions : une seule liste, confiée à la playlist en cours
    var old = U.store.get('favorites', null);
    if (old && !U.store.get(key, null)) { U.store.set(key, old); U.store.del('favorites'); }
    return U.store.get(key, []) || [];
  }
  function saveFavorites() {
    favLen = -1;   // index des favoris à refaire
    var key = favStoreKey(state.source);
    if (key) U.store.set(key, state.favorites);
  }
  state.favorites = loadFavorites();

  /* ------------------------------------------------------------------ Écrans */
  function register(name, def) { screens[name] = def; }

  function show(entry) {
    if (cur && cur.def.leave) try { cur.def.leave(); } catch (e) {}
    var root = U.$('#screen');
    root.innerHTML = '';
    U.$('#overlay').innerHTML = '';
    keyStack = [];
    var def = screens[entry.name], node;
    try {
      node = def.render(entry.params || {}, entry);
      if (!node) throw new Error('écran vide');
    } catch (e) {
      // Un écran qui plante au dessin : retour à l'accueil plutôt qu'un écran noir
      try { console.error('écran ' + entry.name, e); } catch (x) {}
      cur = null;
      var back = state.source ? 'home' : 'setup';
      if (entry.name !== back && screens[back]) { stack = []; UI.toast(T('app_screen_error'), 4000); show({ name: back }); return; }
      def = { key: function () { return false; } };
      node = U.el('div', { text: T('app_screen_error'), style: { padding: '200px 160px', fontSize: '40px', color: '#fff' } });
    }
    root.appendChild(node);
    cur = { name: entry.name, params: entry.params, def: def, el: node, entry: entry };
    applyTheme();
    Nav.setScope(node, entry.focus || (def.firstFocus ? def.firstFocus() : null));
  }

  /* Thème : 0 = « Noir & Or », 1 = « Diamant améthyste » (comme Android ; l'accueil garde toujours Noir & Or),
     2 = « Noir & Bleu électrique » (partout, accueil et logo compris ; couleurs converties au démarrage, voir util.js) */
  function theme() { var v = U.store.get('ui_theme', 0); return v === 2 || v === 3 ? v : 0; }
  /** Option Diamant (matelassé en pointes de diamant), valable avec le violet comme avec le bleu ; l'accueil n'en a pas */
  function diamond() { return !!U.store.get('lp_diamond', false); }
  function setDiamond(on) { U.store.set('lp_diamond', !!on); applyTheme(); }
  function zellige3d() { return !!U.store.get('lp_zellige3d', false); }
  function setZellige3d(on) { U.store.set('lp_zellige3d', !!on); }
  function applyTheme() {
    // Dégradés argent / graphite des icônes du thème Diamant (ajoutés ici : index.html installé sur la télé ne change pas)
    if (!document.getElementById('lpSilver')) {
      var d = document.createElement('div');
      d.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
        '<linearGradient id="lpSilver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#d4cedc"/><stop offset=".7" stop-color="#8e879a"/><stop offset="1" stop-color="#e9e5ee"/></linearGradient>' +
        '<radialGradient id="lpGraphite"><stop offset="0" stop-color="#3a3042"/><stop offset="1" stop-color="#141018"/></radialGradient></defs></svg>';
      document.body.insertBefore(d.firstChild, document.body.firstChild);
    }
    document.body.classList.toggle('lp-diamond', diamond() && !(cur && cur.name === 'home'));
    document.body.classList.toggle('lp-blue', theme() === 2);
    document.body.classList.toggle('lp-zellige', theme() === 3);
  }
  function setTheme(v) {
    if (v === 1) { U.store.set('lp_diamond', true); v = 0; }
    v = v === 2 || v === 3 ? v : 0;
    var was = theme();
    U.store.set('ui_theme', v);
    // Le thème bleu est appliqué au démarrage : on relance l'interface (en revenant aux Réglages) pour l'activer ou le retirer
    if (was !== v) { try { sessionStorage.setItem('lpOpenSettings', '1'); } catch (e) {} location.reload(); return; }
    applyTheme();
  }

  /** Ouvre un écran (replace = remplace l'écran actuel dans l'historique) */
  function go(name, params, replace) {
    if (cur && !replace) stack.push({ name: cur.name, params: cur.params, state: cur.def.saveState ? cur.def.saveState() : null });
    show({ name: name, params: params || {} });
  }

  function back() {
    var prev = stack.pop();
    if (!prev) { askExit(); return; }
    if (cur && cur.def.leave) try { cur.def.leave(); } catch (e) {}
    cur = null;
    var e = { name: prev.name, params: prev.params || {}, restore: prev.state };
    show(e);
  }

  function home() { stack = []; if (cur && cur.def.leave) try { cur.def.leave(); } catch (e) {} cur = null; show({ name: 'home', params: {} }); }

  /** Ferme l'appli. Chaque étape est protégée : un lecteur qui refuse de s'arrêter ou une API
      absente ne doit jamais empêcher la sortie. Si la télé ne ferme pas, on masque l'appli. */
  function exitApp() {
    try { Player.stop(); } catch (e) {}
    var app = null;
    try { app = tizen.application.getCurrentApplication(); } catch (e) {}
    try { if (app) { app.exit(); return; } } catch (e) {}
    try { if (app) { app.hide(); return; } } catch (e) {}
    try { window.close(); } catch (e) {}
  }

  function askExit() {
    UI.confirm(T('app_exit_q'), T('app_exit'), exitApp, { logo: true, sub: T('app_exit_sub') });
  }

  /* ------------------------------------------------------------------ Touches */
  var KEYS = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'enter', 10009: 'back', 8: 'back', 27: 'back',
    415: 'play', 19: 'pause', 10252: 'playpause', 413: 'stop', 412: 'rewind', 417: 'forward',
    427: 'chup', 428: 'chdown', 33: 'pageup', 34: 'pagedown', 457: 'info', 10073: 'chlist',
    403: 'red', 404: 'green', 405: 'yellow', 406: 'blue' };
  for (var d = 0; d <= 9; d++) { KEYS[48 + d] = 'digit' + d; KEYS[96 + d] = 'digit' + d; }

  function registerTvKeys() {
    try {
      var wanted = ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'MediaRewind', 'MediaFastForward',
        'ChannelUp', 'ChannelDown', 'Info', 'ChannelList', 'ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue',
        '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
      wanted.forEach(function (k) { try { tizen.tvinputdevice.registerKey(k); } catch (e) {} });
    } catch (e) { /* pas sur une télé */ }
  }

  function dispatch(k) {
    for (var i = keyStack.length - 1; i >= 0; i--) if (keyStack[i](k)) return;
    if (cur && cur.def.key && cur.def.key(k)) return;
    if (Nav.handle(k)) return;
    if (k === 'back') back();
  }

  // OK : appui court = choisir, appui long (0,6 s) = favori
  var okDown = 0, okLong = false, okTimer = null;
  document.addEventListener('keydown', function (ev) {
    // Scène de démarrage : n'importe quelle touche la passe
    if (introOn) { ev.preventDefault(); if (KEYS[ev.keyCode] === 'back' || KEYS[ev.keyCode] === 'enter') { okDown = 0; } endIntro(); return; }
    // Champ de saisie actif : le clavier de la télé gère les touches ; « Terminé » / Retour le referme
    var a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) {
      if (ev.keyCode === 65376 || ev.keyCode === 65385 || ev.keyCode === 10009 || ev.keyCode === 13 || ev.keyCode === 27 ||
          ((ev.keyCode === 38 || ev.keyCode === 40) && !U.onTizen())) {
        ev.preventDefault();
        a.blur();
        if (ev.keyCode === 38 || ev.keyCode === 40) dispatch(ev.keyCode === 38 ? 'up' : 'down');
      }
      return;
    }
    var k = KEYS[ev.keyCode];
    if (!k) return;
    ev.preventDefault();
    if (k === 'enter') {
      if (okDown) return;              // répétition de la touche maintenue
      okDown = Date.now(); okLong = false;
      okTimer = setTimeout(function () { okLong = true; dispatch('long'); }, 600);
      return;
    }
    dispatch(k);
  });
  document.addEventListener('keyup', function (ev) {
    if (KEYS[ev.keyCode] !== 'enter') return;
    clearTimeout(okTimer);
    if (okDown && !okLong) dispatch('enter');
    okDown = 0;
  });

  function pushKeys(fn) { keyStack.push(fn); }
  function popKeys() { keyStack.pop(); }

  /* ------------------------------------------------------------------ Catalogues */
  /* Listes gardées sur la télé (IndexedDB : trop grosses pour le stockage habituel).
     L'appli s'ouvre tout de suite sur la dernière liste connue ; au-delà de 12 h, mise à jour discrète en arrière-plan.
     Moins de requêtes chez le fournisseur = moins de risque d'être bloqué. */
  var CACHE_FRESH = 12 * 3600000;
  var Cache = (function () {
    var dbp = null;
    function db() {
      if (dbp) return dbp;
      dbp = new Promise(function (resolve, reject) {
        try {
          var r = window.indexedDB.open('lifeplayer', 1);
          r.onupgradeneeded = function () { r.result.createObjectStore('catalogs'); };
          r.onsuccess = function () { resolve(r.result); };
          r.onerror = function () { reject(r.error); };
        } catch (e) { reject(e); }
      });
      return dbp;
    }
    function get(key) {
      return db().then(function (d) {
        return new Promise(function (resolve) {
          var q = d.transaction('catalogs', 'readonly').objectStore('catalogs').get(key);
          q.onsuccess = function () { resolve(q.result || null); };
          q.onerror = function () { resolve(null); };
        });
      }).catch(function () { return null; });
    }
    function put(key, value) {
      return db().then(function (d) {
        try { d.transaction('catalogs', 'readwrite').objectStore('catalogs').put(value, key); } catch (e) {}
      }).catch(function () {});
    }
    function del(prefix) {
      return db().then(function (d) {
        try {
          var st = d.transaction('catalogs', 'readwrite').objectStore('catalogs');
          ['live', 'movie', 'series'].forEach(function (k) { st.delete(prefix + k); });
        } catch (e) {}
      }).catch(function () {});
    }
    return { get: get, put: put, del: del };
  })();
  function cachePrefix() { var k = favStoreKey(state.source); return k ? 'cat_' + k.slice(10) + '_' : null; }
  var forceReload = {}, inflight = {};

  function catalog(kind) {
    var c = state.catalogs[kind];
    if (c && (c.data || c.loading)) return c.promise;
    c = state.catalogs[kind] = { loading: true };
    var prov = state.provider, prefix = cachePrefix(), key = prefix ? prefix + kind : null;
    var force = !!forceReload[kind];
    delete forceReload[kind];
    function fromProvider() {
      // Un téléchargement du même catalogue déjà en cours (ex. « Recharger » pendant le chargement) : on attend celui-là
      var fk = (key || '') + '|' + kind;
      if (inflight[fk] && inflight[fk].prov === prov) return inflight[fk].p;
      var p = prov.load(kind).then(function (data) {
        if (inflight[fk] && inflight[fk].p === p) delete inflight[fk];
        if (key && data && data.items && data.items.length) Cache.put(key, { at: Date.now(), data: data });
        return data;
      }, function (e) { if (inflight[fk] && inflight[fk].p === p) delete inflight[fk]; throw e; });
      inflight[fk] = { prov: prov, p: p };
      return p;
    }
    var cached = key && !force ? Cache.get(key) : Promise.resolve(null);
    c.promise = cached.then(function (hit) {
      if (hit && hit.data && hit.data.items && hit.data.items.length) {
        if (Date.now() - hit.at > CACHE_FRESH) {
          // Ancienne : on l'affiche et on la met à jour discrètement (elle reste si le fournisseur ne répond pas)
          fromProvider().then(function (data) {
            if (state.catalogs[kind] !== c || state.provider !== prov || !data || !data.items || !data.items.length) return;
            // La liste à jour remplace l'ancienne partout : écrans ouverts ensuite ET écran de liste affiché maintenant
            c.data = data; c.promise = Promise.resolve(data);
            refreshListScreen(kind);
          }, function () {});
        }
        return hit.data;
      }
      return fromProvider().catch(function (e) {
        // Fournisseur injoignable après « Recharger » : on se rabat sur la dernière liste gardée
        if (!force || !key) throw e;
        return Cache.get(key).then(function (old) { if (old && old.data) return old.data; throw e; });
      });
    }).then(function (data) {
      c.loading = false; c.data = data; return data;
    }, function (e) {
      c.loading = false; c.error = Net.friendly(e); delete state.catalogs[kind]; throw e;
    });
    return c.promise;
  }

  /** Réaffiche l'écran de liste en cours (même position) quand sa liste vient d'être mise à jour en arrière-plan. */
  function refreshListScreen(kind) {
    // Pas pendant une fenêtre ouverte (elle serait effacée) : la liste à jour servira à la prochaine ouverture
    if (!cur || !cur.def || U.$('#overlay').children.length) return;
    var n = cur.name, p = cur.params || {};
    var uses = kind === 'live' ? (n === 'live' || n === 'guide' || n === 'replay')
      : (n === 'vod' && (p.kind === 'series' ? 'series' : 'movie') === kind);
    if (!uses) return;
    var st = null;
    try { st = cur.def.saveState ? cur.def.saveState() : null; } catch (e) {}
    show({ name: n, params: p, restore: st });
  }

  /** force = « Recharger » : nouvelles listes demandées au fournisseur (sinon les listes gardées servent). */
  function reloadAll(force) {
    state.catalogs = {}; state.epg = {}; state.details = {}; epgPending = {}; epgFailAt = {};
    epgQ.splice(0).forEach(function (j) { j.rej(DROPPED); });   // demandes de guide de l'ancienne liste abandonnées
    epgQ.splice(0).forEach(function (j) { j.rej(DROPPED); });
    if (force) forceReload = { live: true, movie: true, series: true };
  }

  // Guide : une seule demande à la fois par chaîne, échec retenu 5 min, rien demandé pendant une pause fournisseur
  /** Garde au plus max entrées (les plus anciennes ajoutées partent d'abord) : la mémoire de la télé est limitée. */
  function trim(m, max) {
    var ks = Object.keys(m);
    for (var i = 0; i < ks.length - max; i++) delete m[ks[i]];
  }
  var epgPending = {}, epgFailAt = {};
  /* Plafond commun à tous les écrans : 2 demandes de guide à la fois, 150 ms entre deux, file de 12 au plus
     (la plus récente passe d'abord ; les plus anciennes sont abandonnées, sans compter comme un échec). */
  var EPG_MAX = 2, epgRun = 0, epgQ = [], DROPPED = { dropped: true };
  function epgLimited(fn) {
    return new Promise(function (res, rej) {
      epgQ.push({ fn: fn, res: res, rej: rej });
      if (epgQ.length > 12) epgQ.shift().rej(DROPPED);
      epgNext();
    });
  }
  function epgNext() {
    while (epgRun < EPG_MAX && epgQ.length) epgRunJob(epgQ.pop());
  }
  function epgRunJob(j) {
    epgRun++;
    function end() { epgRun--; setTimeout(epgNext, 150); }
    var r;
    try { r = j.fn(); } catch (e) { r = Promise.reject(e); }
    r.then(function (v) { end(); j.res(v); }, function (e) { end(); j.rej(e); });
  }
  function epg(ch) {
    var e = state.epg[ch.id];
    if (e && Date.now() - e.at < 30 * 60000) return Promise.resolve(e.list);
    if (epgPending[ch.id]) return epgPending[ch.id];
    if (Date.now() - (epgFailAt[ch.id] || 0) < 5 * 60000 || Net.paused()) return Promise.resolve(e ? e.list : []);
    var prov = state.provider;
    var p = epgLimited(function () { return prov.shortEpg(ch); }).then(function (list) {
      delete epgPending[ch.id]; delete epgFailAt[ch.id];
      state.epg[ch.id] = { at: Date.now(), list: list }; trim(state.epg, 400); return list;
    }, function (err) { delete epgPending[ch.id]; if (err !== DROPPED) epgFailAt[ch.id] = Date.now(); return e ? e.list : []; });
    epgPending[ch.id] = p;
    return p;
  }

  function details(item) {
    var k = item.kind + ':' + item.id;
    if (state.details[k]) return Promise.resolve(state.details[k]);
    return state.provider.details(item).then(function (d) { state.details[k] = d; trim(state.details, 60); return d; });
  }

  /* ------------------------------------------------------------------ Favoris */
  function favKey(item) { return item.kind + ':' + item.id; }
  // Index des favoris (recherche directe au lieu de parcourir la liste pour chacun des 150 000 films)
  var favIdx = {}, favRef = null, favLen = -1;
  function favMap() {
    var f = state.favorites;
    if (f !== favRef || f.length !== favLen) {
      favIdx = {};
      for (var i = 0; i < f.length; i++) favIdx[f[i]] = true;
      favRef = f; favLen = f.length;
    }
    return favIdx;
  }
  function isFav(item) { return favMap()[item.kind + ':' + item.id] === true; }
  function toggleFav(item) {
    var k = favKey(item), i = state.favorites.indexOf(k);
    if (i >= 0) state.favorites.splice(i, 1); else state.favorites.push(k);
    favLen = -1;
    saveFavorites();
    UI.toast(i >= 0 ? T('app_fav_removed', { name: item.name }) : T('app_fav_added', { name: item.name }), 2000);
    return i < 0;
  }

  /* ------------------------------------------------------------------ Historique (propre à chaque playlist)
     Chaînes récemment regardées + « Poursuivre la lecture » des films et séries. */
  function histKey(name) {
    var k = favStoreKey(state.source);
    return k ? name + '_' + k.slice(10) : null;
  }
  var histMemo = { k: null, v: null };
  var History = {
    /** Identifiants des chaînes récentes, la plus récente d'abord. */
    recentLive: function () { var k = histKey('recent_live'); return (k && U.store.get(k, [])) || []; },
    addLive: function (item) {
      var k = histKey('recent_live'); if (!k || !item || !item.id) return;
      var ids = History.recentLive().filter(function (x) { return x !== item.id; });
      ids.unshift(item.id);
      U.store.set(k, ids.slice(0, 30));
    },
    /** clé « movie:id » / « series:id » → { ep, pos, dur, at } */
    // Gardé en mémoire : la grille des films le consulte pour chaque affiche à chaque flèche
    all: function () {
      var k = histKey('progress'); if (!k) return {};
      if (histMemo.k !== k) histMemo = { k: k, v: U.store.get(k, {}) || {} };
      return histMemo.v;
    },
    get: function (key) { return History.all()[key] || null; },
    /** Position notée ; vu presque en entier : retiré (série : passe à l'épisode suivant, au début). */
    save: function (key, epId, pos, dur, nextEpId) {
      var k = histKey('progress'); if (!k || !key || !(dur > 0)) return;
      var m = History.all(), now = Date.now();
      var done = pos >= dur * 0.95 || dur - pos < 90000;
      if (done && nextEpId) m[key] = { ep: nextEpId, pos: 0, dur: 0, at: now };
      else if (done) delete m[key];
      else if (pos < 20000) { if (m[key] && m[key].ep === (epId || null)) return; m[key] = { ep: epId || null, pos: 0, dur: dur, at: now }; }
      else m[key] = { ep: epId || null, pos: pos, dur: dur, at: now };
      // On garde les 40 plus récents
      var keys = Object.keys(m).sort(function (a, b) { return m[b].at - m[a].at; });
      keys.slice(40).forEach(function (x) { delete m[x]; });
      U.store.set(k, m);
      histMemo = { k: k, v: m };
    },
    /** Position de reprise (ms) d'un film ou d'un épisode précis. */
    resumeAt: function (key, epId) {
      var p = History.get(key);
      return p && (p.ep || null) === (epId || null) ? p.pos || 0 : 0;
    }
  };

  /* ------------------------------------------------------------------ Abonnement */
  /* Plusieurs playlists : liste enregistrée sur la télé, la playlist active reste dans « source » */
  var MAX_PLAYLISTS = 5;
  state.playlists = U.store.get('playlists', null) || (state.source ? [state.source] : []);

  function samePl(a, b) {
    if (!a || !b || a.type !== b.type) return false;
    if (a.type === 'xtream') return a.server === b.server && a.user === b.user && a.pass === b.pass;
    return a.url === b.url;
  }
  function savePlaylists() { U.store.set('playlists', state.playlists); }

  function rememberPlaylist(src) {
    for (var i = 0; i < state.playlists.length; i++) {
      if (samePl(state.playlists[i], src)) { state.playlists[i] = src; savePlaylists(); return; }
    }
    if (state.playlists.length >= MAX_PLAYLISTS) {
      // Liste pleine : la plus ancienne (hors celle en cours) laisse sa place
      var drop = 0;
      for (var j = 0; j < state.playlists.length; j++) if (!samePl(state.playlists[j], state.source)) { drop = j; break; }
      state.playlists.splice(drop, 1);
    }
    state.playlists.push(src);
    savePlaylists();
  }

  /** Met à jour la playlist active (ex. nouveau nom) dans la liste enregistrée. */
  function updateCurrent(src) {
    state.source = src;
    U.store.set('source', src);
    for (var i = 0; i < state.playlists.length; i++) if (samePl(state.playlists[i], src)) state.playlists[i] = src;
    savePlaylists();
  }

  /** shouldApply() faux = bascule annulée entre-temps : on ne change rien. */
  function connect(source, shouldApply) {
    var p = Api.provider(source);
    return p.check().then(function () {
      if (shouldApply && !shouldApply()) return;
      rememberPlaylist(source);
      state.source = source; state.provider = p;
      U.store.set('source', source);
      state.favorites = loadFavorites();   // les favoris suivent la playlist
      reloadAll();
      state.expiry = null;
      p.expiry().then(function (e) { state.expiry = e; }, function () {});
      Panel.hello(state.source, function () {});
      home();
    });
  }

  /** Retire une playlist ; si c'était celle en cours, on passe à la suivante (ou à l'écran de connexion). */
  /** Renomme une playlist enregistrée (vide = afficher son adresse) ; met à jour la playlist en cours si c'est elle. */
  function renamePlaylist(pl, name) {
    var v = String(name || '').trim().slice(0, 40);
    function apply(x) { if (v) x.name = v; else delete x.name; }
    for (var i = 0; i < state.playlists.length; i++) if (samePl(state.playlists[i], pl)) apply(state.playlists[i]);
    if (state.source && samePl(state.source, pl)) { apply(state.source); U.store.set('source', state.source); }
    savePlaylists();
  }

  function removePlaylist(src) {
    state.playlists = state.playlists.filter(function (x) { return !samePl(x, src); });
    savePlaylists();
    if (!samePl(src, state.source)) return Promise.resolve();
    var next = state.playlists[0];
    if (!next) { clearCurrent(); return Promise.resolve(); }
    switchPlaylist(next);
    return Promise.resolve();
  }

  /**
   * Bascule d'une playlist à l'autre, sans redémarrer : fenêtre « Connexion à … », puis, en cas d'échec,
   * la raison en clair et « Vous restez sur … » (Réessayer / OK). Retour annule.
   */
  var switching = null;
  function switchPlaylist(pl) {
    if (switching || samePl(pl, state.source)) return;
    var name = Api.label(pl), prevName = state.source ? Api.label(state.source) : null;
    var ov = U.$('#overlay');
    var prevScope = Nav.scope, prevFocus = Nav.current;
    var bg = U.el('div.dialog-bg'), box = U.el('div.dialog', { style: { textAlign: 'center', maxWidth: '1000px' } });
    bg.appendChild(box); ov.appendChild(bg);
    var token = {}; switching = token;
    function line(text, css) { return U.el('div', { text: text, style: css }); }
    function close(restore) {
      if (switching === token) switching = null;
      if (bg.parentNode) bg.remove();
      popKeys();
      if (restore) Nav.setScope(prevScope, prevFocus);
    }
    function loading() {
      box.innerHTML = '';
      box.appendChild(line(T('sw_title'), { fontSize: '24px', color: 'var(--muted)', marginBottom: '10px' }));
      box.appendChild(window.LPLoader ? LPLoader(T('sw_connecting', { n: name }), 'live') : line(T('sw_connecting', { n: name }), { fontSize: '32px' }));
      box.appendChild(line(T('sw_help'), { fontSize: '22px', color: 'var(--muted)', margin: '16px 0 28px', lineHeight: '1.4' }));
      var cancel = UI.button(T('cancel'), '✕', { onSelect: function () { close(true); } });
      box.appendChild(U.el('div', { style: { display: 'flex', justifyContent: 'center' } }, [cancel]));
      Nav.setScope(bg, cancel);
    }
    function failed(msg) {
      box.innerHTML = '';
      box.appendChild(line('⚠', { fontSize: '56px', color: 'var(--danger)' }));
      box.appendChild(line(T('sw_failed', { n: name }), { fontSize: '36px', fontWeight: '800', color: 'var(--accent)', margin: '6px 0 14px' }));
      box.appendChild(line(msg, { fontSize: '28px', lineHeight: '1.45' }));
      if (prevName) box.appendChild(line(T('sw_stay', { n: prevName }), { fontSize: '24px', color: 'var(--muted)', marginTop: '14px' }));
      var retry = UI.button(T('sw_retry'), '↻', { primary: true, onSelect: attempt });
      var ok = UI.button(T('ok'), '✓', { onSelect: function () { close(true); } });
      ok.style.marginLeft = '24px';   // pas de « gap » flex sur les télés 2018
      box.appendChild(U.el('div', { style: { display: 'flex', justifyContent: 'center', marginTop: '30px' } }, [retry, ok]));
      Nav.setScope(bg, retry);
    }
    function attempt() {
      loading();
      connect(pl, function () { return switching === token; }).then(function () {
        if (switching !== token) return;
        close(false);                       // connect() a déjà affiché l'accueil de la nouvelle playlist
        UI.toast(T('sw_done', { n: name }), 3000);
      }, function (e) {
        if (switching !== token) return;
        failed(Net.friendly(e));
      });
    }
    pushKeys(function (k) { if (k === 'back') { close(true); return true; } return false; });
    attempt();
  }

  function clearCurrent() {
    var oldPrefix = cachePrefix(); if (oldPrefix) Cache.del(oldPrefix);   // listes gardées de cette playlist
    state.source = null; state.provider = null; reloadAll();
    state.favorites = [];
    U.store.del('source');
    stack = []; cur = null;
    show({ name: 'setup' });
  }

  function logout() { if (state.source) removePlaylist(state.source); else clearCurrent(); }

  /* ------------------------------------------------------------------ Panel d'activation */
  /** Ordres du panel : modifier (replace) ou supprimer (delete) une playlist enregistrée ; introuvable = ignoré. */
  function applyPlaylistCmds(cmds) {
    cmds.forEach(function (c) {
      var old = null;
      for (var i = 0; i < state.playlists.length; i++) if (samePl(state.playlists[i], c.match)) { old = state.playlists[i]; break; }
      if (!old) return;
      var wasCurrent = samePl(old, state.source);
      if (c.op === 'delete') { removePlaylist(old); return; }
      if (c.op !== 'replace' || !c['new']) return;
      var n = c['new'];
      var src = n.type === 'xtream' ? { type: 'xtream', server: n.server, user: n.user, pass: n.pass } : { type: 'm3u', url: n.url, epg: n.epg || null };
      if (n.name || old.name) src.name = n.name || old.name;
      state.playlists = state.playlists.filter(function (x) { return x === old || !samePl(x, src); })
        .map(function (x) { return x === old ? src : x; });
      savePlaylists();
      // Playlist en cours : on s'y reconnecte avec la nouvelle adresse (fenêtre de bascule habituelle)
      if (wasCurrent && samePl(src, state.source)) updateCurrent(src);
      else if (wasCurrent && !switching) switchPlaylist(src);
    });
  }

  function panelLoop() {
    // Le contrôle suivant est toujours programmé, même si celui-ci échoue ou plante (sinon plus aucun contrôle d'activation)
    var scheduled = false;
    function again() {
      if (scheduled) return; scheduled = true;
      // 15 s en attente d'activation ou de playlist ; sinon 4 à 6 min au hasard (charge du panel faible et étalée)
      setTimeout(panelLoop, (Panel.locked() || !state.source) ? 15000 : 240000 + Math.floor(Math.random() * 120000));
    }
    var p;
    try {
      p = Panel.hello(state.source, function (src) {
        // Playlist envoyée depuis le site : même fenêtre de bascule (ou connexion directe s'il n'y en a pas encore)
        if (state.source && !switching) switchPlaylist(src);
        else { UI.toast(T('app_playlist_received'), 4000); connect(src).catch(function (e) { UI.toast(Net.friendly(e), 5000); }); }
      }, applyPlaylistCmds);
    } catch (e) { again(); return; }
    Promise.resolve(p).then(function () {
      if (Panel.locked() && (!cur || cur.name !== 'activation')) { Player.stop(); stack = []; cur = null; show({ name: 'activation' }); }
      else if (!Panel.locked() && cur && cur.name === 'activation') { stack = []; cur = null; show({ name: welcomeWanted() ? 'welcome' : state.source ? 'home' : 'setup' }); }
      // Licence activée pendant la bienvenue : on passe directement à l'appli
      else if (cur && cur.name === 'welcome' && !Panel.inTrial()) welcomeDone();
      if (cur && cur.def.refresh) cur.def.refresh();
    }).catch(function (e) { try { console.warn('panel', e); } catch (x) {} }).then(again, again);
  }

  /* ------------------------------------------------------------------ Bienvenue (licence et essai) */
  // Affichée à chaque ouverture pendant l'essai ; « Commencer l'essai » la ferme jusqu'à la prochaine ouverture
  var welcomeClosed = false;
  function welcomeWanted() { return !welcomeClosed && Panel.inTrial(); }
  function welcomeDone() {
    welcomeClosed = true;
    stack = []; if (cur && cur.def.leave) try { cur.def.leave(); } catch (e) {} cur = null;
    show({ name: Panel.locked() ? 'activation' : state.source ? 'home' : 'setup' });
  }

  /* ------------------------------------------------------------------ Démarrage */
  function fitToWindow() {
    if (U.onTizen()) return;
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    var st = U.$('#stage'); st.style.transform = 'scale(' + s + ')';
    document.documentElement.style.width = document.body.style.width = (1920 * s) + 'px';
    document.documentElement.style.height = document.body.style.height = (1080 * s) + 'px';
  }

  /* Scène de démarrage : logo animé ~3 s, l'écran d'accueil se prépare dessous */
  // 3,6 s comptées depuis l'ouverture de l'appli (et non depuis la fin du chargement de l'interface)
  var introOn = !!document.getElementById('intro'), introTimer = null, introPct = 0,
    introT0 = Date.now() - (window.performance && performance.now ? performance.now() : 0);
  function endIntro() {
    if (!introOn) return;
    introOn = false; clearTimeout(introTimer);
    var el = U.$('#intro'); if (!el) return;
    el.className = 'out';
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 650);
  }
  function scheduleIntroEnd() {
    if (!introOn) return;
    // fin après 3,6 s, mais pas avant que la barre de chargement ait atteint 100 % (6 s au plus)
    function tryEnd() {
      if (introPct < 100 && Date.now() - introT0 < 6000) { introTimer = setTimeout(tryEnd, 100); return; }
      introTimer = setTimeout(endIntro, introPct < 100 ? 0 : 250);
    }
    introTimer = setTimeout(tryEnd, Math.max(0, 3600 - (Date.now() - introT0)));
  }

  /** Empêche l'économiseur d'écran / la veille de la télé tant que l'appli est au premier plan. */
  function keepAwake() {
    try {
      webapis.appcommon.setScreenSaver(webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF,
        function () {}, function () {});
    } catch (e) { /* pas sur une télé */ }
  }

  function start() {
    registerTvKeys();
    keepAwake();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) keepAwake(); });
    setInterval(keepAwake, 10 * 60 * 1000);
    fitToWindow(); window.addEventListener('resize', fitToWindow);
    I18N.init(function () {
      document.documentElement.lang = I18N.lang;
      var tag = U.$('#intro-tag'); if (tag) tag.textContent = T('app_intro_tag');
    // Pourcentage de la barre de chargement, au rythme du remplissage (CSS : 2,6 s à partir de 0,7 s)
    var bar = U.$('#intro .intro-bar');
    if (bar) {
      var pc = bar.querySelector('.intro-pct');
      if (!pc) { pc = document.createElement('div'); pc.className = 'intro-pct'; bar.appendChild(pc); }
      // lu sur le remplissage lui-même (clip-path animé « inset(0 X% 0 0) ») pour que le chiffre suive exactement la barre
      var fill = bar.firstElementChild;
      (function tick() {
        var cp = '', m = null;
        try { var cs = getComputedStyle(fill); cp = cs.clipPath || cs.webkitClipPath || ''; } catch (e) {}
        m = /inset\(\s*[\d.]+px\s+([\d.]+)%/.exec(cp);
        var pct = m ? 100 - parseFloat(m[1]) : (/inset\(\s*0(px)?\s+0(px)?/.test(cp) ? 100 : 0);
        introPct = pct; pc.textContent = Math.round(pct) + '%';
        if (introOn && pct < 100) (window.requestAnimationFrame || function (f) { setTimeout(f, 40); })(tick);
      })();
    } else introPct = 100;
      scheduleIntroEnd();
      // Relance après un changement de thème bleu : pas d'écran de bienvenue, retour direct dans Réglages › Thème
      var backToTheme = false; try { backToTheme = sessionStorage.getItem('lpOpenSettings') === '1'; sessionStorage.removeItem('lpOpenSettings'); } catch (e) {}
      if (backToTheme) welcomeClosed = true;
      show({ name: Panel.locked() ? 'activation' : welcomeWanted() ? 'welcome' : (state.source ? 'home' : 'setup') });
      if (backToTheme && cur && cur.name === 'home') go('settings', { section: 'theme' });
      panelLoop();
      if (state.provider) state.provider.expiry().then(function (e) { state.expiry = e; if (cur && cur.def.refresh) cur.def.refresh(); }, function () {});
    });
  }

  I18N.add({
    fr: {
      app_exit_q: 'Quitter Life Player ?', app_exit: 'Quitter', app_exit_sub: 'Vos chaînes, films et séries vous attendent.',
      app_fav_added: '★ {name} ajouté aux favoris', app_fav_removed: '{name} retiré des favoris',
      app_playlist_received: 'Nouvelle playlist reçue depuis le site : chargement…',
      app_screen_error: 'Cet écran n\'a pas pu s\'afficher. Retour à l\'accueil.',
      app_intro_tag: 'Votre lecteur multimédia, tout simplement intelligent'
    },
    en: {
      app_exit_q: 'Exit Life Player?', app_exit: 'Exit', app_exit_sub: 'Your channels, movies and series will be waiting for you.',
      app_fav_added: '★ {name} added to favorites', app_fav_removed: '{name} removed from favorites',
      app_playlist_received: 'New playlist received from the website: loading…',
      app_screen_error: 'This screen could not be shown. Back to home.',
      app_intro_tag: 'Your multimedia player, simply clever'
    }
  });

  return { register: register, go: go, back: back, home: home, exit: exitApp, welcomeDone: welcomeDone, askExit: askExit, start: start, state: state, catalog: catalog, epg: epg,
    details: details, isFav: isFav, toggleFav: toggleFav, favKey: favKey, history: History, connect: connect, logout: logout, reloadAll: reloadAll,
    removePlaylist: removePlaylist, renamePlaylist: renamePlaylist, samePlaylist: samePl, switchPlaylist: switchPlaylist, saveFavorites: saveFavorites, updateCurrent: updateCurrent, MAX_PLAYLISTS: MAX_PLAYLISTS,
    pushKeys: pushKeys, popKeys: popKeys, theme: theme, setTheme: setTheme, diamond: diamond, setDiamond: setDiamond, zellige3d: zellige3d, setZellige3d: setZellige3d, get current() { return cur; } };
})();
