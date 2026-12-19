/* Life Player · fournisseurs IPTV : codes Xtream et listes M3U.
   Un lien M3U de type get.php?username=…&password=… est lu via l'API Xtream (bien plus léger). */
var Api = (function () {
  'use strict';

  function normServer(s) {
    s = String(s || '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
    return s;
  }

  /** get.php?username=…&password=… → codes Xtream */
  function xtreamFromM3u(url) {
    var m = String(url || '').trim().match(/^(https?:\/\/[^/?#]+)(\/[^?#]*)?\?(.*)$/i);
    if (!m || !/get\.php$/i.test(m[2] || '')) return null;
    var q = {};
    m[3].split('&').forEach(function (p) {
      var i = p.indexOf('=');
      if (i > 0) { try { q[decodeURIComponent(p.slice(0, i))] = decodeURIComponent(p.slice(i + 1)); } catch (e) {} }
    });
    if (!q.username || !q.password) return null;
    return { type: 'xtream', server: m[1], user: q.username, pass: q.password };
  }

  function resolve(source) {
    if (!source) return null;
    if (source.type === 'm3u') return xtreamFromM3u(source.url) || source;
    return source;
  }

  /* ================================================================ Xtream */
  function Xtream(src) {
    var server = normServer(src.server), user = String(src.user).trim(), pass = String(src.pass).trim();
    function api(action, extra) {
      var u = server + '/player_api.php?username=' + encodeURIComponent(user) + '&password=' + encodeURIComponent(pass);
      return action ? u + '&action=' + action + (extra || '') : u;
    }
    var liveFormat = U.store.get('live_format', 'ts');

    // Infos du compte : une seule demande pour 60 s (connexion + date d'expiration + contrôles après un échec de lecture)
    var infoP = null, infoAt = 0;
    function info() {
      if (infoP && Date.now() - infoAt < 60000) return infoP;
      infoAt = Date.now();
      infoP = Net.json(api());
      infoP.catch(function () { infoP = null; });
      return infoP;
    }

    this.check = function () {
      return info().then(function (r) {
        if (!r || !r.user_info) throw new Error(T('api_not_xtream'));
        if (String(r.user_info.auth) !== '1') throw new Error(T('api_rejected'));
        // Compte reconnu mais inutilisable : on dit pourquoi (suspendu, expiré)
        var st = String(r.user_info.status || '').toLowerCase();
        if (st === 'banned' || st === 'disabled') throw new Error(T('api_blocked'));
        if (st === 'expired') {
          var ex = parseInt(r.user_info.exp_date, 10);
          throw new Error(ex > 0 ? T('api_expired_on', { date: U.dateStr(ex * 1000) }) : T('api_expired'));
        }
        return r;
      });
    };

    this.expiry = function () {
      return info().then(function (r) {
        var e = r && r.user_info && r.user_info.exp_date;
        if (!e || e === 'null') return T('api_unlimited');
        return U.dateStr(Number(e) * 1000);
      });
    };

    this.load = function (kind) {
      var acts = { live: ['get_live_categories', 'get_live_streams'], movie: ['get_vod_categories', 'get_vod_streams'], series: ['get_series_categories', 'get_series'] }[kind];
      return Promise.all([Net.json(api(acts[0]), { timeout: 60000 }), Net.json(api(acts[1]), { timeout: 120000 })]).then(function (res) {
        var cats = (res[0] || []).map(function (c) { return { id: String(c.category_id), name: c.category_name || '—' }; });
        var items = (res[1] || []).map(function (s) {
          if (kind === 'live') {
            var ext = liveFormat === 'm3u8' ? 'm3u8' : 'ts';
            return { id: String(s.stream_id), name: s.name || '', logo: s.stream_icon || '', cat: String(s.category_id), kind: 'live',
              url: server + '/live/' + user + '/' + pass + '/' + s.stream_id + '.' + ext,
              archive: String(s.tv_archive) === '1' ? (Number(s.tv_archive_duration) || 1) : 0 };
          }
          var o;
          if (kind === 'movie') {
            o = { id: String(s.stream_id), name: s.name || '', logo: s.stream_icon || '', cat: String(s.category_id), kind: 'movie',
              url: server + '/movie/' + user + '/' + pass + '/' + s.stream_id + '.' + (s.container_extension || 'mp4'), rating: s.rating, added: +s.added || 0 };
          } else {
            o = { id: String(s.series_id), name: s.name || '', logo: s.cover || '', cat: String(s.category_id), kind: 'series', rating: s.rating, added: +(s.last_modified || s.added) || 0 };
          }
          // Numéro TMDB, si le fournisseur le met dans la liste : sert à afficher l'âge conseillé sur les affiches de la Recherche
          var tm = String(s.tmdb || s.tmdb_id || '').trim();
          if (/^\d{1,9}$/.test(tm) && +tm > 0) o.tmdb = tm;
          return o;
        });
        return { categories: cats, items: items };
      });
    };

    this.shortEpg = function (ch) {
      return Net.json(api('get_short_epg', '&stream_id=' + encodeURIComponent(ch.id) + '&limit=8')).then(function (r) {
        return ((r && r.epg_listings) || []).map(function (e) {
          return { title: U.b64decode(e.title), desc: U.b64decode(e.description),
            start: Number(e.start_timestamp) * 1000, end: Number(e.stop_timestamp || e.end_timestamp) * 1000 };
        }).sort(function (a, b) { return a.start - b.start; });
      });
    };

    this.details = function (item) {
      var act = item.kind === 'movie' ? 'get_vod_info&vod_id=' : 'get_series_info&series_id=';
      return Net.json(api(null) + '&action=' + act + encodeURIComponent(item.id)).then(function (r) {
        var i = (r && r.info) || {};
        function pick() { for (var a = 0; a < arguments.length; a++) { var v = String(i[arguments[a]] == null ? '' : i[arguments[a]]).trim(); if (v && v !== 'null') return v; } return ''; }
        var backdrop = Array.isArray(i.backdrop_path) ? i.backdrop_path[0] : i.backdrop_path;
        var details = { plot: pick('plot', 'description'), genre: pick('genre'), release: pick('releasedate', 'releaseDate', 'release_date', 'year'),
          rating: pick('rating'), duration: pick('duration'), cast: pick('cast', 'actors'), director: pick('director'),
          age: pick('age', 'mpaa_rating', 'rating_mpaa', 'certification', 'classification', 'content_rating', 'pg'),
          tmdb: pick('tmdb_id', 'tmdb'),
          backdrop: /^https?:/.test(backdrop || '') ? backdrop : '' };
        if (item.kind === 'series') {
          var eps = [];
          var seasons = (r && r.episodes) || {};
          Object.keys(seasons).forEach(function (sk) {
            (seasons[sk] || []).forEach(function (e, idx) {
              var info = e.info || {};
              eps.push({ id: String(e.id), title: e.title || '', season: Number(sk) || Number(e.season) || 1,
                number: Number(e.episode_num) || idx + 1, plot: info.plot || '', duration: info.duration || '',
                image: /^https?:/.test(info.movie_image || '') ? info.movie_image : '',
                url: server + '/series/' + user + '/' + pass + '/' + e.id + '.' + (e.container_extension || 'mp4') });
            });
          });
          eps.sort(function (a, b) { return a.season - b.season || a.number - b.number; });
          details.episodes = eps;
        }
        return details;
      });
    };
  }

  /* ================================================================== M3U */
  // Titre d'une ligne #EXTINF : tout ce qui suit la premiere virgule hors des guillemets des attributs
  // (un titre peut contenir des virgules : « Film, Le (2012) »).
  function extinfTitle(l) {
    var q = false;
    for (var i = 0; i < l.length; i++) {
      var c = l.charAt(i);
      if (c === '"') q = !q;
      else if (c === ',' && !q) return l.slice(i + 1).trim();
    }
    return '';
  }

  function M3u(src) {
    var parsed = null;
    function parse() {
      if (parsed) return Promise.resolve(parsed);
      return Net.text(src.url, { timeout: 180000 }).then(function (txt) {
        var res = { live: { categories: [], items: [] }, movie: { categories: [], items: [] }, series: { categories: [], items: [] } };
        var seen = { live: {}, movie: {}, series: {} };
        var lines = txt.split(/\r?\n/), info = null;
        for (var i = 0; i < lines.length; i++) {
          var l = lines[i].trim();
          if (!l) continue;
          if (l.indexOf('#EXTINF') === 0) {
            var a = {};
            l.replace(/([\w-]+)="([^"]*)"/g, function (_, k, v) { a[k.toLowerCase()] = v; });
            info = { name: extinfTitle(l) || a['tvg-name'] || '—', logo: a['tvg-logo'] || '', group: a['group-title'] || T('api_no_category'), epg: a['tvg-id'] || '' };
          } else if (l.charAt(0) !== '#' && info) {
            var kind = /\/movie\//.test(l) ? 'movie' : /\/series\//.test(l) ? 'movie' : 'live';
            var bucket = res[kind];
            if (!seen[kind][info.group]) { seen[kind][info.group] = true; bucket.categories.push({ id: info.group, name: info.group }); }
            bucket.items.push({ id: l, name: info.name, logo: info.logo, cat: info.group, kind: kind, url: l, epgId: info.epg, archive: 0 });
            info = null;
          }
        }
        parsed = res;
        return res;
      });
    }
    this.check = function () {
      return parse().then(function (r) { if (!r.live.items.length && !r.movie.items.length) throw new Error(T('api_empty_m3u')); });
    };
    this.expiry = function () { return Promise.resolve(null); };
    this.load = function (kind) { return parse().then(function (r) { return r[kind]; }); };
    this.shortEpg = function () { return Promise.resolve([]); };
    this.details = function () { return Promise.resolve({ episodes: [] }); };
  }

  function provider(source) {
    var s = resolve(source);
    if (!s) return null;
    return s.type === 'xtream' ? new Xtream(s) : new M3u(s);
  }

  /** Nom court affiché (le serveur, jamais les identifiants). */
  function label(source) {
    if (!source) return '—';
    if (source.name) return source.name;            // nom choisi par le client
    var raw = source.type === 'xtream' ? source.server : source.url;
    var m = String(raw || '').match(/^(?:https?:\/\/)?([^/:?#]+)/i);
    return m ? m[1] : '—';
  }

  I18N.add({
    fr: {
      api_not_xtream: 'Cette adresse ne correspond pas à un abonnement TV. Vérifiez l\'adresse du serveur donnée par votre fournisseur.',
      api_rejected: 'Identifiant ou mot de passe incorrect, ou abonnement expiré. Vérifiez vos codes ou contactez votre fournisseur.',
      api_blocked: 'Ce compte a été suspendu par votre fournisseur. Contactez-le pour le réactiver.',
      api_expired: 'L\'abonnement de cette playlist a expiré. Contactez votre fournisseur pour le renouveler.',
      api_expired_on: 'L\'abonnement de cette playlist a expiré le {date}. Contactez votre fournisseur pour le renouveler.',
      api_unlimited: 'illimitée',
      api_no_category: 'Sans catégorie',
      api_empty_m3u: 'Aucune chaîne trouvée avec ce lien. Vérifiez le lien donné par votre fournisseur.'
    },
    en: {
      api_not_xtream: 'This address isn\'t a TV subscription. Check the server address your provider gave you.',
      api_rejected: 'Wrong username or password, or expired subscription. Check your codes or contact your provider.',
      api_blocked: 'This account has been suspended by your provider. Contact them to reactivate it.',
      api_expired: 'This playlist\'s subscription has expired. Contact your provider to renew it.',
      api_expired_on: 'This playlist\'s subscription expired on {date}. Contact your provider to renew it.',
      api_unlimited: 'unlimited',
      api_no_category: 'No category',
      api_empty_m3u: 'No channel found with this link. Check the link your provider gave you.'
    }
  });

  return { provider: provider, resolve: resolve, label: label };
})();
