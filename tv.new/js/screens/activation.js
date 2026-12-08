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
          UI.button(T('ac_quit'), '✕', { onSelect: function () { try { tizen.application.getCurrentApplication().exit(); } catch (e) { window.close(); } } })])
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
