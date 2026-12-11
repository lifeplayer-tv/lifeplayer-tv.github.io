/* Life Player · écran « Ajouter votre playlist » : formulaire à gauche, état de la télé + QR code à droite. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      su_title: 'Ajouter votre playlist', su_title_add: 'Ajouter une autre playlist', su_cancel: 'Annuler',
      su_help: 'Entrez les codes ou le lien fournis par votre fournisseur IPTV, ou envoyez-les depuis votre téléphone avec le QR code.',
      su_xtream: 'Code Xtream', su_m3u: 'Lien M3U',
      su_server: 'Serveur (ex. http://exemple.com:8080)', su_user: 'Identifiant', su_pass: 'Mot de passe',
      su_url: 'Lien de la liste M3U', su_epg: 'Lien du guide TV (XMLTV, facultatif)', su_name: 'Nom de la playlist (facultatif, ex. : Salon)',
      su_connect: 'Se connecter', su_connecting: 'Connexion…', su_missing: 'Remplissez tous les champs.',
      st_title: 'État de cette télé', st_mac: 'Adresse MAC', st_code: 'Code appareil', st_access: 'Accès Life Player',
      st_playlist: 'Playlist', st_none: 'aucune', st_scan: 'Scannez avec le téléphone',
      st_scan_help: 'pour voir cet état et envoyer votre playlist',
      st_checked: 'Vérifié', st_checking: 'en cours…', st_offline: 'hors connexion'
    },
    en: {
      su_title: 'Add your playlist', su_title_add: 'Add another playlist', su_cancel: 'Cancel',
      su_help: 'Enter the codes or link from your IPTV provider, or send them from your phone with the QR code.',
      su_xtream: 'Xtream code', su_m3u: 'M3U link',
      su_server: 'Server (e.g. http://example.com:8080)', su_user: 'Username', su_pass: 'Password',
      su_url: 'M3U playlist link', su_epg: 'TV guide link (XMLTV, optional)', su_name: 'Playlist name (optional, e.g. Living room)',
      su_connect: 'Connect', su_connecting: 'Connecting…', su_missing: 'Please fill in all fields.',
      st_title: 'This TV\'s status', st_mac: 'MAC address', st_code: 'Device code', st_access: 'Life Player access',
      st_playlist: 'Playlist', st_none: 'none', st_scan: 'Scan with your phone',
      st_scan_help: 'to see this status and send your playlist',
      st_checked: 'Checked', st_checking: 'in progress…', st_offline: 'offline'
    }
  });

  /** Carte « État de cette télé » (réutilisée par l'écran d'activation) */
  window.StateCard = function (showIds) {
    // Comme DeviceStateCard d'Android : libellé 240 px à gauche, valeur à droite
    function row(label, valueEl) {
      return el('div', { style: { display: 'flex', alignItems: 'center', padding: '17px 0' } }, [
        el('span.muted', { text: label, style: { fontSize: '26px', width: '240px', flex: '0 0 240px' } }),
        el('div', { style: { flex: '1', display: 'flex', justifyContent: 'flex-end', minWidth: '0' } }, [valueEl])
      ]);
    }
    function val(text, style) {
      var o = { fontSize: '26px', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' };
      for (var k in style || {}) o[k] = style[k];
      return el('span', { text: text, style: o });
    }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    var s = App.state.source;
    var st = Panel.effective(Panel.state.access);
    var rgb = st === 'active' ? '94,227,155' : st === 'trial' ? '226,184,90' : st ? '255,107,107' : '160,150,176';
    var access = el('span', { text: Panel.label(), style: { color: 'rgb(' + rgb + ')', background: 'rgba(' + rgb + ',.15)', borderRadius: '999px', padding: '6px 20px', fontWeight: '700', fontSize: '24px', whiteSpace: 'nowrap' } });
    var at = Panel.state.checkedAt, d = new Date(at);
    var checked = Panel.state.checking ? T('st_checking') : !at ? T('st_offline') : pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    return el('div.panel', { style: { width: showIds ? '680px' : '660px', padding: '40px', borderRadius: '32px', flex: '0 0 auto' } }, [
      el('div', { text: T('st_title'), style: { fontSize: '34px', fontWeight: '700', marginBottom: '10px' } }),
      showIds ? row(T('st_mac'), val(Panel.mac, { fontSize: '28px', fontWeight: '700', fontFamily: 'monospace' })) : null,
      showIds ? row(T('st_code'), val(Panel.code, { fontSize: '32px', fontWeight: '700', fontFamily: 'monospace', color: 'var(--accent)' })) : null,
      row(T('st_access'), access),
      row(T('st_playlist'), val(s ? (s.type === 'xtream' ? 'Xtream · ' : 'M3U · ') + Api.label(s) : T('st_none'), s ? null : { color: 'var(--muted)' })),
      row(T('st_checked'), val(checked, { fontWeight: '400', color: !at && !Panel.state.checking ? 'var(--danger)' : '#fff' })),
      el('div', { style: { height: '2px', background: '#2f1f48', margin: '20px 0' } }),
      el('div', { style: { display: 'flex', gap: '28px', alignItems: 'center' } }, [
        UI.qr(Panel.siteUrl(), 236),
        el('div', null, [
          el('div', { text: T('st_scan'), style: { fontSize: '30px', fontWeight: '700', lineHeight: '46px' } }),
          el('div.muted', { text: T('st_scan_help'), style: { fontSize: '26px', margin: '10px 0', lineHeight: '34px' } }),
          el('div.accent', { text: Panel.siteLabel, style: { fontSize: '24px', lineHeight: '30px' } })
        ])
      ])
    ]);
  };

  App.register('setup', {
    render: function (params) {
      var mode = 'xtream';
      // Ajout d'une playlist supplémentaire (depuis Réglages) : Annuler / Retour reviennent aux Réglages
      var adding = !!(params && params.adding && App.state.source);
      // Champs comme les OutlinedTextField d'Android : fond transparent, contour fin, or au focus
      if (!document.getElementById('su-css')) {
        var css = document.createElement('style'); css.id = 'su-css';
        css.textContent = '.su-screen .field { height:112px; padding:0 30px; border-radius:8px; border:2px solid #938f99; background:transparent; font-size:32px; color:#fff; }' +
          '.su-screen .field::placeholder { color:#cac4d0; }' +
          '.su-screen .field.focused { border:4px solid var(--accent); padding:0 28px; }' +
          'body.lp-diamond .su-screen .field { background:transparent; border-color:#938f99; }' +
          'body.lp-diamond .su-screen .field.focused { border-color:#e2b85a; }' +
          // Onglets = TvButton d'Android : sans contour, violet si choisi, texte gris sinon, or au focus
          '.su-screen .tab, body.lp-diamond .su-screen .tab { background:transparent !important; border:0 !important; border-radius:20px; padding:20px 32px; font-size:32px; font-weight:400; color:#a096b0 !important; box-shadow:none !important; }' +
          '.su-screen .tab.selected, body.lp-diamond .su-screen .tab.selected { background:#4a1f73 !important; color:#fff !important; font-weight:600; }' +
          '.su-screen .tab.focused, body.lp-diamond .su-screen .tab.focused { background:#e2b85a !important; color:#1a0b2e !important; border:0 !important; }' +
          'body.lp-diamond .su-screen .tab:after { display:none !important; }' +
          // Boutons = ActionButton d'Android : 24 px d'arrondi, médaillon sombre pour ▶, grossit au focus
          '.su-screen .btn { padding:22px 40px; border-radius:24px; font-size:32px; gap:20px; border:2px solid rgba(226,184,90,.28); background:#1a0b2e; transition:transform .12s; }' +
          '.su-screen .btn .ic { font-size:36px; }' +
          '.su-screen .btn.primary, .su-screen .btn.focused { background:linear-gradient(180deg,#f8e7b0 0%,#e2b85a 48%,#f2ad25 52%,#b07a22 100%); border:2px solid #f8e7b0; color:#1a0b2e; }' +
          '.su-screen .btn.focused { transform:scale(1.08); border:6px solid #fff; padding:18px 36px; }' +
          '.su-screen .btn.ic-play .ic { width:56px; height:56px; border-radius:50%; background:#1a0b2e; color:#e2b85a; display:inline-flex; align-items:center; justify-content:center; font-size:26px; padding-left:4px; box-sizing:border-box; }' +
          '.su-screen .btn.primary { padding-top:14px; padding-bottom:14px; }' +
          '.su-screen .btn.primary.focused { padding:10px 36px; }';
        document.head.appendChild(css);
      }
      var root = el('div.su-screen', { style: { position: 'absolute', inset: '0', background: 'linear-gradient(180deg,#1c0730,#0b0612 60%,#000)' } });
      var form = el('div', { style: { width: '1040px', flex: '0 0 auto' } });
      var msg = el('div', { style: { fontSize: '30px', minHeight: '40px', marginTop: '20px' } });

      function field(ph, type) {
        var i = el('input.field.focusable', { type: type || 'text', placeholder: ph, autocomplete: 'off' });
        i.addEventListener('select', function () { i.focus(); });
        return i;
      }
      var fServer = field(T('su_server'), 'url'), fUser = field(T('su_user')), fPass = field(T('su_pass'), 'password');
      var fUrl = field(T('su_url'), 'url'), fEpg = field(T('su_epg'), 'url');
      var fName = field(T('su_name'));                // nom affiché à la place de l'adresse (facultatif)

      var tabs = el('div', { style: { display: 'flex', gap: '16px', marginTop: '20px' } });
      var fields = el('div');
      function drawFields() {
        tabs.innerHTML = '';
        tabs.appendChild(UI.tab('', T('su_xtream'), null, mode === 'xtream', function () { mode = 'xtream'; drawFields(); }));
        tabs.appendChild(UI.tab('', T('su_m3u'), null, mode === 'm3u', function () { mode = 'm3u'; drawFields(); }));
        fields.innerHTML = '';
        if (mode === 'xtream') {
          fields.appendChild(el('div', { style: { marginTop: '38px' } }, [fServer]));
          fields.appendChild(el('div', { style: { display: 'flex', gap: '20px', marginTop: '38px' } }, [
            el('div', { style: { flex: '1' } }, [fUser]), el('div', { style: { flex: '1' } }, [fPass])]));
        } else {
          fields.appendChild(el('div', { style: { marginTop: '38px' } }, [fUrl]));
          fields.appendChild(el('div', { style: { marginTop: '38px' } }, [fEpg]));
        }
        fields.appendChild(el('div', { style: { marginTop: '38px' } }, [fName]));
        Nav.setScope(root, U.$all('.tab', tabs)[mode === 'xtream' ? 0 : 1]);
      }

      var busy = false;
      var connectBtn = UI.button(T('su_connect'), '▶', { primary: true, onSelect: function () {
        if (busy) return;
        var src;
        if (mode === 'xtream') {
          if (!fServer.value.trim() || !fUser.value.trim() || !fPass.value.trim()) { msg.className = 'danger'; msg.textContent = T('su_missing'); return; }
          src = { type: 'xtream', server: fServer.value.trim(), user: fUser.value.trim(), pass: fPass.value.trim() };
        } else {
          if (!/^https?:\/\//i.test(fUrl.value.trim())) { msg.className = 'danger'; msg.textContent = T('su_missing'); return; }
          src = { type: 'm3u', url: fUrl.value.trim(), epg: fEpg.value.trim() || null };
        }
        if (fName.value.trim()) src.name = fName.value.trim().slice(0, 40);
        busy = true; msg.className = 'accent'; msg.textContent = T('su_connecting');
        App.connect(src).catch(function (e) { busy = false; msg.className = 'danger'; msg.textContent = Net.friendly(e); });
      } });

      form.appendChild(el('div', { style: { display: 'flex', alignItems: 'center', gap: '12px' } }, [
        el('img', { src: 'img/logo_mark.png', style: { height: '56px' } }), el('img', { src: 'img/logo_word.png', alt: 'Life Player', style: { height: '30px' } })]));
      form.appendChild(el('div.lux-title', { text: T(adding ? 'su_title_add' : 'su_title'), style: { fontSize: '52px', fontWeight: '700', marginTop: '20px', lineHeight: '1.2', display: 'inline-block' } }));
      form.appendChild(el('div.muted', { text: T('su_help'), style: { fontSize: '28px', lineHeight: '40px', marginTop: '20px' } }));
      connectBtn.className += ' ic-play';
      form.appendChild(tabs);
      form.appendChild(fields);
      var btnRow = el('div', { style: { marginTop: '20px', display: 'flex', gap: '24px' } }, [connectBtn]);
      if (adding) btnRow.appendChild(UI.button(T('su_cancel'), '✕', { onSelect: function () { App.back(); } }));
      form.appendChild(btnRow);
      form.appendChild(msg);

      // Comme Android : formulaire de 1040 px + carte d'état de 680 px, centrés ensemble
      root.appendChild(el('div', { style: { position: 'absolute', left: '0', right: '0', top: '0', bottom: '80px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '80px' } }, [
        form, StateCard(true)]));
      root.appendChild(el('div.notice', { text: T('notice'), style: { position: 'absolute', left: '60px', right: '60px', bottom: '28px' } }));

      setTimeout(drawFields, 0);
      this._root = root;
      return root;
    },
    refresh: function () {
      // la carte d'état suit le panel (accès, essai…)
      var card = this._root && this._root.querySelector('.panel');
      if (card) { var n = StateCard(true); card.parentNode.replaceChild(n, card); }
    }
  });
})();
