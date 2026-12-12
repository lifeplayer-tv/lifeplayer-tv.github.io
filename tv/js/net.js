/* Life Player · réseau. Sur la télé : accès direct (config.xml autorise tous les sites).
   Sur le PC (test) : passage par le petit serveur local /proxy pour contourner la sécurité du navigateur. */
var Net = (function () {
  'use strict';
  var DEV = !U.onTizen() && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

  // Quand le fournisseur refuse (403 / 429 / 509), les demandes secondaires (guide, fiches) sont mises en pause
  // 3 min au lieu d'insister : insister aggrave le blocage de l'adresse IP.
  var pauseUntil = 0;
  function paused() { return Date.now() < pauseUntil; }

  function url(u) { return DEV ? '/proxy?url=' + encodeURIComponent(u) : u; }

  function request(method, u, opts) {
    opts = opts || {};
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open(method, opts.direct ? u : url(u), true);
      x.timeout = opts.timeout || 30000;
      if (opts.headers) Object.keys(opts.headers).forEach(function (h) { x.setRequestHeader(h, opts.headers[h]); });
      x.onload = function () {
        if (x.status >= 200 && x.status < 300) resolve(x.responseText);
        else {
          var err = new Error('HTTP ' + x.status);
          err.status = x.status; err.body = x.responseText;
          if (!opts.direct && (x.status === 403 || x.status === 429 || x.status === 509)) pauseUntil = Date.now() + 3 * 60000;
          reject(err);
        }
      };
      x.onerror = function () { var e = new Error('network'); e.network = true; reject(e); };
      x.ontimeout = function () { var e = new Error('timeout'); e.timeout = true; reject(e); };
      x.send(opts.body || null);
    });
  }

  function text(u, opts) { return request('GET', u, opts); }
  function json(u, opts) { return text(u, opts).then(function (t) { return JSON.parse(t); }); }
  function postJson(u, body, headers) {
    var h = { 'Content-Type': 'application/json' };
    Object.keys(headers || {}).forEach(function (k) { h[k] = headers[k]; });
    return request('POST', u, { headers: h, body: JSON.stringify(body), direct: true }).then(function (t) { return t ? JSON.parse(t) : null; });
  }

  /** Message d'erreur compréhensible */
  function friendly(e) {
    if (!e) return T('err_generic');
    if (e.timeout) return T('err_timeout');
    if (e.network) return T('err_network');
    if (e.status === 401 || e.status === 403) return T('err_blocked_ip');
    if (e.status === 429 || e.status === 509) return T('err_too_many');
    if (e.status === 404) return T('err_notfound');
    if (e.status) return T('err_server');
    // Messages déjà rédigés pour le client : affichés tels quels ; erreurs techniques brutes : message général
    if (e instanceof SyntaxError || e instanceof TypeError || e instanceof RangeError || /^(HTTP |network$|timeout$)/.test(e.message || '')) return T('err_generic');
    return e.message || T('err_generic');
  }

  return { text: text, json: json, postJson: postJson, friendly: friendly, paused: paused, DEV: DEV };
})();
