/* Life Player · « Activation requise » : essai terminé, abonnement expiré ou télé bloquée. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      ac_required: 'Activation requise', ac_blocked: 'Accès bloqué', ac_code: 'Code refusé',
      ac_required_txt: 'La période d\'essai ou l\'abonnement Life Player est terminé. Donnez ces informations à votre revendeur pour activer cette télé.',
      ac_blocked_txt: 'Cette télé a été bloquée. Contactez votre revendeur avec les informations ci-dessous.',
      ac_code_txt: 'Cette télé a été réinitialisée. Demandez à votre revendeur de réinitialiser le code dans le panel.',
      ac_auto: 'Vérification automatique toutes les 15 secondes : l\'appli se débloque toute seule après l\'activation.',
      ac_check: 'Vérifier maintenant', ac_quit: 'Quitter', ac_checking: 'Vérification…'
    },
    en: {
      ac_required: 'Activation required', ac_blocked: 'Access blocked', ac_code: 'Code refused',
      ac_required_txt: 'The Life Player trial or subscription has ended. Give this information to your reseller to activate this TV.',
      ac_blocked_txt: 'This TV has been blocked. Contact your reseller with the information below.',
      ac_code_txt: 'This TV has been reset. Ask your reseller to reset the code in the panel.',
      ac_auto: 'Checked automatically every 15 seconds: the app unlocks by itself once activated.',
      ac_check: 'Check now', ac_quit: 'Exit', ac_checking: 'Checking…'
    }
  });

  function idBox(label, value) {
    return el('div', { style: { background: 'rgba(14,4,24,.7)', border: '2px solid rgba(226,184,90,.42)', borderRadius: '24px', padding: '22px 36px' } }, [
      el('div.accent', { text: label, style: { fontSize: '26px', fontWeight: '600' } }),
      el('div.mono', { text: value, style: { fontSize: '48px', fontWeight: '700', marginTop: '4px', color: '#fff' } })]);
  }

  App.register('activation', {
    render: function () {
      var st = Panel.effective(Panel.state.access);
      var title = st === 'blocked' ? 'ac_blocked' : st === 'code_mismatch' ? 'ac_code' : 'ac_required';
      var root = el('div', { style: { position: 'absolute', inset: '0', background: 'linear-gradient(180deg,#1c0730,#0b0612 60%,#000)' } });
      var check = UI.button(T('ac_check'), '⟳', { primary: true, onSelect: function () {
        Panel.hello(App.state.source, function () {}).then(function () { if (!Panel.locked()) App.home(); });
      } });
      // Comme Android : colonne de 1080 px + carte d'état de 660 px, centrées ensemble
      var left = el('div', { style: { width: '1080px' } }, [
        el('img', { src: 'img/home_logo.png', style: { height: '180px', display: 'block' } }),
        el('div.lux-title', { text: T(title), style: { fontSize: '68px', fontWeight: '800', marginTop: '28px', lineHeight: '1.2', display: 'inline-block' } }),
        el('div', { text: T(title + '_txt'), style: { fontSize: '34px', lineHeight: '50px', marginTop: '28px', color: 'rgba(255,255,255,.9)' } }),
        el('div', { style: { display: 'flex', gap: '28px', marginTop: '28px' } }, [idBox(T('st_mac'), Panel.mac), idBox(T('st_code'), Panel.code)]),
        el('div.muted', { text: T(Panel.state.checking ? 'ac_checking' : 'ac_auto'), style: { fontSize: '28px', marginTop: '28px', lineHeight: '1.4' } }),
        el('div', { style: { display: 'flex', gap: '24px', marginTop: '28px' } }, [check,
          UI.button(T('ac_quit'), '✕', { onSelect: function () { App.exit(); } })])
      ]);
      root.appendChild(el('div', { style: { position: 'absolute', left: '0', right: '0', top: '0', bottom: '80px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '80px' } }, [
        left, StateCard(false)]));
      root.appendChild(el('div.notice', { text: T('notice'), style: { position: 'absolute', left: '60px', right: '60px', bottom: '28px' } }));
      this._check = check;
      return root;
    },
    firstFocus: function () { return this._check; },
    key: function (k) {
      if (k === 'back') { try { tizen.application.getCurrentApplication().hide(); } catch (e) {} return true; }
      return false;
    }
  });
})();

/* Life Player · Bienvenue : à chaque ouverture pendant l'essai, licence par télé et démarche d'activation. */
(function () {
  'use strict';
  var el = U.el;

  I18N.add({
    fr: {
      wc_kicker: 'Bienvenue', wc_title: 'Activez Life Player<br>sur cette télé',
      wc_lead: 'Life Player fonctionne avec une <b>licence par télé</b>. Vous pouvez l\'utiliser gratuitement pendant {n} jours, le temps de l\'acheter.',
      wc_days: 'jours', wc_day: 'jour', wc_until: 'Essai gratuit jusqu\'au {date}', wc_ndays: 'Essai gratuit de {n} jours',
      wc_after: 'Après cette date, l\'appli reste bloquée tant que la licence n\'est pas activée.',
      wc_s1: 'Notez le code de cette télé', wc_s1b: 'Adresse MAC et code appareil, à droite de l\'écran',
      wc_s2: 'Achetez la licence sur {site} ou chez votre revendeur', wc_s2b: 'Scannez le QR code, ou donnez ces deux codes à votre revendeur',
      wc_s3: 'Votre télé se débloque toute seule', wc_s3b: 'Pas besoin de redémarrer : l\'activation est vérifiée automatiquement',
      wc_start: 'Commencer l\'essai gratuit', wc_have: 'J\'ai déjà une licence', wc_checking: 'Vérification…',
      wc_not_active: 'Cette télé n\'est pas encore activée. Après l\'achat, l\'activation peut prendre quelques minutes.',
      wc_card_k: 'Activer cette télé', wc_card_t: 'Scannez avec votre téléphone',
      wc_card_h: 'La page d\'activation s\'ouvre avec le code de cette télé déjà rempli',
      wc_reseller: 'Vous passez par un revendeur ? <b>Donnez-lui ces deux codes.</b>',
      wc_mac: 'Adresse MAC', wc_code: 'Code appareil', wc_k_choose: 'Choisir', wc_k_ok: 'Valider',
      wc_foot: 'Ces codes restent dans Réglages › Compte et playlists'
    },
    en: {
      wc_kicker: 'Welcome', wc_title: 'Activate Life Player<br>on this TV',
      wc_lead: 'Life Player works with <b>one licence per TV</b>. You can use it for free for {n} days while you buy it.',
      wc_days: 'days', wc_day: 'day', wc_until: 'Free trial until {date}', wc_ndays: '{n}-day free trial',
      wc_after: 'After this date, the app stays locked until the licence is activated.',
      wc_s1: 'Note this TV\'s code', wc_s1b: 'MAC address and device code, on the right of the screen',
      wc_s2: 'Buy the licence on {site} or from your reseller', wc_s2b: 'Scan the QR code, or give these two codes to your reseller',
      wc_s3: 'Your TV unlocks by itself', wc_s3b: 'No need to restart: activation is checked automatically',
      wc_start: 'Start the free trial', wc_have: 'I already have a licence', wc_checking: 'Checking…',
      wc_not_active: 'This TV is not activated yet. After purchase, activation can take a few minutes.',
      wc_card_k: 'Activate this TV', wc_card_t: 'Scan with your phone',
      wc_card_h: 'The activation page opens with this TV\'s code already filled in',
      wc_reseller: 'Buying from a reseller? <b>Give them these two codes.</b>',
      wc_mac: 'MAC address', wc_code: 'Device code', wc_k_choose: 'Choose', wc_k_ok: 'Confirm',
      wc_foot: 'These codes stay in Settings › Account and playlists'
    }
  });

  var CSS = [
    '.wc{position:absolute;inset:0;overflow:hidden;color:#f6eedd;background:radial-gradient(1300px 760px at 80% -12%,rgba(139,92,199,.28),transparent 60%),radial-gradient(1000px 640px at 5% 115%,rgba(226,184,90,.10),transparent 60%),#0b0612}',
    '.wc .k{font-size:20px;letter-spacing:3px;text-transform:uppercase;color:#e2b85a;font-weight:700}',
    '.wc-logo{position:absolute;left:80px;top:22px;display:flex;align-items:center;gap:14px}.wc-logo img{height:74px}.wc-logo .w{height:34px}',
    '.wc-left{position:absolute;left:80px;top:132px;width:1060px}',
    '.wc h1{font-size:56px;font-weight:800;line-height:1.08;letter-spacing:-1px;margin:14px 0 0}',
    '.wc-lead{font-size:26px;color:#d9cfc0;margin-top:14px;line-height:1.45}.wc-lead b{color:#e2b85a}',
    '.wc-trial{display:flex;align-items:center;gap:36px;margin-top:28px;padding:24px 34px;border-radius:26px;background:linear-gradient(120deg,#2a1745,#1a1029 60%,#24163a);border:1px solid rgba(226,184,90,.4)}',
    '.wc-ring{width:150px;height:150px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 34px rgba(226,184,90,.3)}',
    '.wc-ring>div{width:122px;height:122px;border-radius:50%;background:#1d1130;display:flex;flex-direction:column;align-items:center;justify-content:center}',
    '.wc-ring b{font-size:56px;line-height:1;color:#e2b85a}.wc-ring small{font-size:18px;color:#b4a99c;margin-top:2px}',
    '.wc-trial .t{font-size:34px;font-weight:700}.wc-trial .d{font-size:23px;color:#b4a99c;margin-top:8px;line-height:1.4}',
    '.wc-days{display:flex;gap:8px;margin-top:16px}.wc-days i{width:58px;height:10px;border-radius:5px;background:#e2b85a}.wc-days i.l{background:rgba(255,255,255,.12)}',
    '.wc-steps{margin-top:28px}.wc-st{display:flex;align-items:center;gap:26px;margin-bottom:16px}',
    '.wc-st .n{width:60px;height:60px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:800;color:#e2b85a;border:2px solid #e2b85a;background:rgba(226,184,90,.08)}',
    '.wc-st .h{font-size:28px;font-weight:700}.wc-st .p{font-size:22px;color:#b4a99c;margin-top:4px}',
    '.wc-msg{font-size:23px;color:#e2b85a;margin-top:6px;min-height:30px}',
    '.wc-acts{display:flex;gap:22px;margin-top:10px}',
    '.wc-card{position:absolute;right:90px;top:120px;width:610px;padding:36px 48px;border-radius:30px;background:linear-gradient(180deg,#221438,#160d24);border:1px solid rgba(226,184,90,.35);box-shadow:0 30px 80px rgba(0,0,0,.55);text-align:center}',
    '.wc-card h2{font-size:34px;font-weight:800;margin:10px 0 0}.wc-card p{font-size:22px;color:#b4a99c;margin:12px 0 0;line-height:1.4}',
    '.wc-qr{width:250px;height:250px;margin:24px auto 0;border-radius:20px;background:#fff;padding:14px;box-sizing:border-box;display:flex;align-items:center;justify-content:center}',
    '.wc-qr img,.wc-qr canvas,.wc-qr>*{width:222px!important;height:222px!important}',
    '.wc-site{margin-top:24px;font-size:28px;font-weight:800;color:#e2b85a}',
    '.wc-id{margin-top:12px;padding:12px 14px;border-radius:18px;background:rgba(255,255,255,.04);border:1px solid rgba(226,184,90,.16)}',
    '.wc-id span{display:block;font-size:18px;color:#b4a99c;text-transform:uppercase;letter-spacing:2px}.wc-id b{display:block;font-size:30px;margin-top:8px;font-family:Consolas,monospace;letter-spacing:2px}',
    '.wc-or{margin-top:22px;font-size:21px;color:#b4a99c;line-height:1.35}.wc-or b{color:#f6eedd}',
    '.wc-foot{position:absolute;left:0;right:0;bottom:0;height:66px;display:flex;align-items:center;gap:44px;padding:0 70px;border-top:1px solid rgba(226,184,90,.16);font-size:21px;color:#b4a99c}',
    '.wc-foot b{display:inline-block;padding:3px 12px;border-radius:8px;background:#231536;color:#f6eedd;margin-right:10px;font-size:19px}'
  ].join('\n');
  function injectCss() {
    if (document.getElementById('wc-css')) return;
    var s = document.createElement('style'); s.id = 'wc-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  function html(tag, cls, h) { var e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = U.themeColors(h); return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  App.register('welcome', {
    render: function () {
      injectCss();
      var a = Panel.state.access, now = Date.now();
      var expMs = a && a.expires ? a.expires * 1000 : null;
      var left = expMs ? Math.max(0, Math.ceil((expMs - now) / 86400000)) : 7;
      var total = Math.max(7, left);
      var site = Panel.siteLabel;
      var root = el('div.wc');
      var logo = el('div.wc-logo', null, [el('img', { src: 'img/logo_mark.png' }), el('img.w', { src: 'img/logo_word.png' })]);

      var ring = el('div.wc-ring', { style: { background: 'conic-gradient(#e2b85a 0 ' + Math.round(100 * left / total) + '%,rgba(255,255,255,.08) 0)' } },
        [html('div', '', '<b>' + left + '</b><small>' + esc(T(left > 1 ? 'wc_days' : 'wc_day')) + '</small>')]);
      var bars = el('div.wc-days');
      for (var i = 0; i < Math.min(total, 14); i++) bars.appendChild(el('i' + (i < left ? '' : '.l')));
      var trial = el('div.wc-trial', null, [ring, el('div', null, [
        el('div.t', { text: expMs ? T('wc_until', { date: U.dateStr(expMs) }) : T('wc_ndays', { n: total }) }),
        el('div.d', { text: T('wc_after') }), bars])]);
      function step(n, h, p) { return el('div.wc-st', null, [el('div.n', { text: String(n) }), el('div', null, [el('div.h', { text: h }), el('div.p', { text: p })])]); }
      var msg = el('div.wc-msg');
      var start = UI.button(T('wc_start'), '▶', { primary: true, onSelect: function () { App.welcomeDone(); } });
      var have = UI.button(T('wc_have'), '✓', { onSelect: function () {
        msg.textContent = T('wc_checking');
        Promise.resolve(Panel.hello(App.state.source, function () {})).then(function () {
          if (!Panel.inTrial()) App.welcomeDone(); else msg.textContent = T('wc_not_active');
        }, function () { msg.textContent = T('wc_not_active'); });
      } });
      root.appendChild(logo);
      root.appendChild(el('div.wc-left', null, [
        el('div.k', { text: T('wc_kicker') }),
        html('h1', '', T('wc_title')),
        html('div', 'wc-lead', T('wc_lead', { n: total })),
        trial,
        el('div.wc-steps', null, [step(1, T('wc_s1'), T('wc_s1b')), step(2, T('wc_s2', { site: site }), T('wc_s2b')), step(3, T('wc_s3'), T('wc_s3b'))]),
        msg,
        el('div.wc-acts', null, [start, have])
      ]));
      var qrBox = el('div.wc-qr'); var q = UI.qr(Panel.activationUrl(), 222); if (q) qrBox.appendChild(q);
      root.appendChild(el('div.wc-card', null, [
        el('div.k', { text: T('wc_card_k') }), el('h2', { text: T('wc_card_t') }), el('p', { text: T('wc_card_h') }),
        qrBox, el('div.wc-site', { text: site + '/activation' }),
        html('div', 'wc-id', '<span>' + esc(T('wc_mac')) + '</span><b>' + esc(Panel.mac) + '</b>'),
        html('div', 'wc-id', '<span>' + esc(T('wc_code')) + '</span><b style="color:#e2b85a">' + esc(Panel.code.slice(0, 3) + ' ' + Panel.code.slice(3)) + '</b>'),
        html('div', 'wc-or', T('wc_reseller'))
      ]));
      root.appendChild(html('div', 'wc-foot', '<div><b>◄ ►</b>' + esc(T('wc_k_choose')) + '</div><div><b>OK</b>' + esc(T('wc_k_ok')) +
        '</div><div style="margin-left:auto">' + esc(T('wc_foot')) + '</div>'));
      this._start = start;
      return root;
    },
    firstFocus: function () { return this._start; },
    key: function (k) {
      if (k === 'back') { App.welcomeDone(); return true; }
      return false;
    }
  });
})();