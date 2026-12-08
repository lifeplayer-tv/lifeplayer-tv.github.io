/* Life Player · outils communs (compatibles télés Samsung 2018+ : pas de ?. ni ??) */
var U = (function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /** Crée un élément : el('div.cls#id', {attrs}, [enfants | texte]) */
  function el(tag, attrs, children) {
    var m = tag.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
    var node = document.createElement((m && m[1]) || 'div');
    if (m && m[2]) {
      m[2].replace(/([.#])([\w-]+)/g, function (_, k, v) {
        if (k === '.') node.classList.add(v); else node.id = v;
      });
    }
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'text') node.textContent = v;
        else if (k === 'html') node.innerHTML = v;
        else if (k === 'style' && typeof v === 'object') Object.keys(v).forEach(function (s) {
          // Télés Samsung (navigateur ancien) : « inset » et « gap » des flex ne sont pas compris
          if (s === 'inset') { node.style.top = node.style.right = node.style.bottom = node.style.left = v[s]; }
          else if (s === 'gap') { node.style.gap = v[s]; node.setAttribute('data-gap', v[s]); }
          else node.style[s] = v[s];
        });
        else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : v);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return node;
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /** « NL| Law & Order » → { title: 'Law & Order', tag: 'NL' } (préfixe de langue ou de pays des fournisseurs). */
  // « NL| », « |FR| », « [EN] », « 4K-FR | » : tout code court suivi de | ] ) ; avec « - » ou « : », seulement un code de langue connu
  var TITLE_PIPE = /^\s*[\|\[\(]?\s*([A-Z0-9]{2,4}(?:[ \-][A-Z0-9]{2,4})?)\s*[\|\]\)]+\s*/;
  // « FR - TF1 », et aussi avec la qualité : « FR 4K- TF1 » (étiquette « FR 4K »)
  var TITLE_DASH = /^\s*(([A-Z]{2,6})(?:\s+(?:4K|8K|UHD|FHD|HD|SD|HEVC|H265))?)\s*[:\-–]\s+/;
  var LANGS = ' FR EN NL AR DE ES IT PT TR UK US BE CA MA DZ TN PL RU SE NO DK FI GR RO IN KR JP CN VF VO VOST VOSTFR MULTI SC LAT ';
  function splitTitle(name) {
    var s = String(name || ''), m = TITLE_PIPE.exec(s);
    if (!m) { m = TITLE_DASH.exec(s); if (m && LANGS.indexOf(' ' + m[2] + ' ') < 0) m = null; }
    if (!m || s.length - m[0].length < 2) return { title: s.trim(), tag: '' };
    return { title: s.slice(m[0].length).trim(), tag: m[1].replace(/\s+/g, ' ') };
  }
  /** 151841 → « 151 841 » */
  function fmtInt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm(ms) { var d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function dateStr(ms) {
    var d = new Date(ms);
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function duration(ms) {
    if (!ms || ms < 0) return '0:00';
    var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return h > 0 ? h + ':' + pad(m) + ':' + pad(r) : m + ':' + pad(r);
  }
  function b64decode(s) {
    try { return decodeURIComponent(escape(atob(s))); } catch (e) { return s || ''; }
  }

  /* ---------- Stockage local ---------- */
  var store = {
    get: function (k, def) {
      try { var v = localStorage.getItem('lp_' + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
    },
    set: function (k, v) {
      try { localStorage.setItem('lp_' + k, JSON.stringify(v)); } catch (e) { /* plein ou interdit */ }
    },
    del: function (k) { try { localStorage.removeItem('lp_' + k); } catch (e) {} }
  };

  /* ---------- SHA-256 (pour l'identifiant d'appareil) ---------- */
  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var maxWord = Math.pow(2, 32), result = '', words = [], i, j;
    var asciiBitLength = ascii.length * 8;
    var hash = [], k = [], primeCounter = 0, isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    hash = hash.slice(0, 8);
    ascii = unescape(encodeURIComponent(ascii));
    asciiBitLength = ascii.length * 8;
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) {
      j = ascii.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((asciiBitLength / maxWord) | 0);
    words[words.length] = (asciiBitLength);
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), oldHash = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
        var temp1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] +
          (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var temp2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; result += ((b < 16) ? 0 : '') + b.toString(16); }
    return result;
  }

  function onTizen() { return typeof tizen !== 'undefined' || typeof webapis !== 'undefined'; }

  /* ---------- Espacement « gap » des flex sur les télés qui ne le comprennent pas (navigateur avant Chrome 84) ---------- */
  var flexGapOk = (function () {
    var d = document.createElement('div');
    d.style.display = 'flex'; d.style.flexDirection = 'column'; d.style.rowGap = '1px'; d.style.position = 'absolute';
    d.appendChild(document.createElement('div')); d.appendChild(document.createElement('div'));
    document.documentElement.appendChild(d);
    var ok = d.scrollHeight === 1;
    d.parentNode.removeChild(d);
    return ok;
  })();
  if (!flexGapOk) document.documentElement.classList.add('nogap');

  function applyGap(node) {
    var g = node.getAttribute('data-gap');
    if (!g) return;
    var dir = getComputedStyle(node).flexDirection;
    var wrap = getComputedStyle(node).flexWrap === 'wrap';
    var kids = Array.prototype.filter.call(node.children, function (c) { return getComputedStyle(c).position !== 'absolute'; });
    kids.forEach(function (c, i) {
      if (wrap) { c.style.marginRight = g; c.style.marginBottom = g; return; }
      if (dir.indexOf('column') === 0) c.style.marginTop = i ? g : '';
      else c.style.marginLeft = i ? g : '';
    });
  }
  /** Adapte une feuille de style pour les télés : « inset » → top/right/bottom/left ; « gap » des flex → marges */
  function fixCss(css) {
    css = css.replace(/inset\s*:\s*0(px)?\s*(;|(?=}))/g, 'top:0;right:0;bottom:0;left:0;');
    if (flexGapOk) return css;
    var extra = [];
    css.replace(/([^{}]+)\{([^{}]*)\}/g, function (all, sel, body) {
      if (!/display\s*:\s*(inline-)?flex/.test(body)) return all;
      var g = body.match(/(?:^|;|\s)gap\s*:\s*([^;]+)/);
      if (!g) return all;
      var v = g[1].trim().split(/\s+/)[0];
      var column = /flex-direction\s*:\s*column/.test(body);
      var wrap = /flex-wrap\s*:\s*wrap/.test(body);
      sel.split(',').forEach(function (s) {
        s = s.trim(); if (!s) return;
        if (wrap) extra.push('.nogap ' + s + ' > * { margin-right:' + v + '; margin-bottom:' + v + '; }');
        else extra.push('.nogap ' + s + ' > * + * { margin-' + (column ? 'top' : 'left') + ':' + v + '; }');
      });
      return all;
    });
    return css + '\n' + extra.join('\n');
  }
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes, function (n) {
          if (n.tagName === 'STYLE' && !n.hasAttribute('data-fixed')) { n.setAttribute('data-fixed', ''); n.textContent = fixCss(n.textContent); }
        });
      });
    }).observe(document.head, { childList: true });
  }

  if (!flexGapOk && typeof MutationObserver !== 'undefined') {
    new MutationObserver(function (muts) {
      var seen = [];
      muts.forEach(function (m) {
        var t = m.target;
        if (t.nodeType === 1 && t.hasAttribute('data-gap') && seen.indexOf(t) < 0) seen.push(t);
        Array.prototype.forEach.call(m.addedNodes, function (n) {
          if (n.nodeType !== 1) return;
          if (n.hasAttribute('data-gap')) seen.push(n);
          Array.prototype.forEach.call(n.querySelectorAll('[data-gap]'), function (x) { seen.push(x); });
        });
      });
      seen.forEach(applyGap);
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  /* ---------- Pictos dessinés (les polices des télés n'ont pas tous les symboles ni les émojis) ---------- */
  var S_ = ' fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
  var F_ = ' fill="currentColor"';
  var ICONS = {
    '⏻': '<path d="M12 3v8"' + S_ + '/><path d="M6.6 6.5a8 8 0 1 0 10.8 0"' + S_ + '/>',
    '⟳': '<path d="M20 12a8 8 0 1 1-2.3-5.7"' + S_ + '/><path d="M20 4v5h-5"' + S_ + '/>',
    '↻': '<path d="M20 12a8 8 0 1 1-2.3-5.7"' + S_ + '/><path d="M20 4v5h-5"' + S_ + '/>',
    '⇄': '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"' + S_ + '/>',
    '↩': '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"' + S_ + '/>',
    '⚙': '<path' + F_ + ' fill-rule="evenodd" d="M19.1 12.9c.1-.3.1-.6.1-.9s0-.6-.1-.9l2-1.6c.2-.1.2-.4.1-.6l-1.9-3.3c-.1-.2-.4-.3-.6-.2l-2.4 1c-.5-.4-1-.7-1.6-.9l-.4-2.6c0-.2-.2-.4-.5-.4h-3.8c-.2 0-.4.2-.5.4l-.4 2.6c-.6.2-1.1.6-1.6.9l-2.4-1c-.2-.1-.5 0-.6.2L2.7 8.9c-.1.2-.1.5.1.6l2 1.6c0 .3-.1.6-.1.9s0 .6.1.9l-2 1.6c-.2.1-.2.4-.1.6l1.9 3.3c.1.2.4.3.6.2l2.4-1c.5.4 1 .7 1.6.9l.4 2.6c0 .2.2.4.5.4h3.8c.2 0 .4-.2.5-.4l.4-2.6c.6-.2 1.1-.6 1.6-.9l2.4 1c.2.1.5 0 .6-.2l1.9-3.3c.1-.2.1-.5-.1-.6l-2-1.6zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/>',
    '⚠': '<path d="M12 3l10 17H2z"' + S_ + '/><path d="M12 10v4M12 17v.3"' + S_ + '/>',
    'ℹ': '<circle cx="12" cy="12" r="9"' + S_ + '/><path d="M12 11v6M12 7.5v.3"' + S_ + '/>',
    'ⓘ': '<circle cx="12" cy="12" r="9"' + S_ + '/><path d="M12 11v6M12 7.5v.3"' + S_ + '/>',
    '🌐': '<circle cx="12" cy="12" r="9"' + S_ + '/><ellipse cx="12" cy="12" rx="4" ry="9"' + S_ + '/><path d="M3.5 9h17M3.5 15h17"' + S_ + '/>',
    '🎞': '<rect x="3" y="4" width="18" height="16" rx="2"' + S_ + '/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"' + S_ + '/>',
    '🎬': '<path d="M3 10h18v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"' + S_ + '/><path d="M3 10l1-5h16.5l-1 5M9 5l-2 5M15 5l-2 5"' + S_ + '/>',
    '👤': '<circle cx="12" cy="8" r="4"' + F_ + '/><path d="M4 21a8 8 0 0 1 16 0z"' + F_ + '/>',
    '📺': '<rect x="2.5" y="6.5" width="19" height="13" rx="2"' + S_ + '/><path d="M8 2.5l4 4 4-4M8 22h8"' + S_ + '/>',
    '🔍': '<circle cx="10.5" cy="10.5" r="6.5"' + S_ + '/><path d="M15.5 15.5L21 21"' + S_ + '/>',
    '🗑': '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"' + S_ + '/>',
    '✎': '<path d="M4 20l1-5L15 5l4 4L9 19z"' + S_ + '/>',
    '☰': '<path d="M4 6h16M4 12h16M4 18h16"' + S_ + '/>',
    '⏸': '<rect x="6" y="5" width="4" height="14" rx="1"' + F_ + '/><rect x="14" y="5" width="4" height="14" rx="1"' + F_ + '/>',
    '♪': '<path d="M9 18V5l10-2v13"' + S_ + '/><circle cx="6.5" cy="18" r="2.5"' + F_ + '/><circle cx="16.5" cy="16" r="2.5"' + F_ + '/>',
    '☾': '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"' + F_ + '/>',
    '♡': '<path d="M12 20s-7.5-4.6-9.2-9.1C1.5 7.5 3.7 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.7 1.2-1.6 2.8-2.7 4.8-2.7 3.5 0 5.7 3 4.4 6.4C19.5 15.4 12 20 12 20z"' + S_ + '/>',
    '♥': '<path d="M12 20s-7.5-4.6-9.2-9.1C1.5 7.5 3.7 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.7 1.2-1.6 2.8-2.7 4.8-2.7 3.5 0 5.7 3 4.4 6.4C19.5 15.4 12 20 12 20z"' + F_ + '/>',
    '▦': '<rect x="3" y="4" width="18" height="16" rx="2"' + S_ + '/><path d="M3 9.5h18M3 14.5h18M9 4v16"' + S_ + '/>'
  };
  var iconRe = new RegExp('(' + Object.keys(ICONS).map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')️?', 'g');
  var iconTest = new RegExp(iconRe.source);
  function iconHtml(g) {
    return '<span class="ico"><svg viewBox="0 0 24 24" width="100%" height="100%">' + ICONS[g] + '</svg></span>';
  }
  /** Remplace les symboles connus d'un nœud texte par leurs pictos dessinés. */
  function iconizeText(t) {
    var p = t.parentNode;
    if (!p || !iconTest.test(t.data)) return;
    var tag = p.nodeName;
    if (tag === 'STYLE' || tag === 'SCRIPT' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'TITLE' || p.namespaceURI === 'http://www.w3.org/2000/svg') return;
    var frag = document.createDocumentFragment(), last = 0, m;
    iconRe.lastIndex = 0;
    while ((m = iconRe.exec(t.data))) {
      if (m.index > last) frag.appendChild(document.createTextNode(t.data.slice(last, m.index)));
      var s = document.createElement('span');
      s.innerHTML = iconHtml(m[1]);
      frag.appendChild(s.firstChild);
      last = m.index + m[0].length;
    }
    if (last < t.data.length) frag.appendChild(document.createTextNode(t.data.slice(last)));
    p.replaceChild(frag, t);
  }
  function iconize(node) {
    if (!node) return;
    if (node.nodeType === 3) { iconizeText(node); return; }
    if (node.nodeType !== 1 || !iconTest.test(node.textContent || '')) return;
    var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null, false), list = [], n;
    while ((n = walker.nextNode())) list.push(n);
    list.forEach(iconizeText);
  }
  if (typeof MutationObserver !== 'undefined') {
    var startIcons = function () {
      iconize(document.body);
      new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          if (m.type === 'characterData') iconizeText(m.target);
          else Array.prototype.forEach.call(m.addedNodes, iconize);
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    if (document.body) startIcons(); else document.addEventListener('DOMContentLoaded', startIcons);
  }

  return { splitTitle: splitTitle, fmtInt: fmtInt, iconize: iconize, iconHtml: iconHtml, fixCss: fixCss, flexGapOk: flexGapOk, $: $, $all: $all, el: el, esc: esc, pad: pad, hhmm: hhmm, dateStr: dateStr, duration: duration,
    b64decode: b64decode, store: store, sha256: sha256, onTizen: onTizen };
})();
