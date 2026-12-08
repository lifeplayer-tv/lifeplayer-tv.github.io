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
      ac_check: 'Vérifier maintenant', ac_quit: 'Quitter'
    },
    en: {
      ac_required: 'Activation required', ac_blocked: 'Access blocked', ac_code: 'Code refused',
      ac_required_txt: 'The Life Player trial or subscription has ended. Give this information to your reseller to activate this TV.',
      ac_blocked_txt: 'This TV has been blocked. Contact your reseller with the information below.',
      ac_code_txt: 'This TV has been reset. Ask your reseller to reset the code in the panel.',
      ac_auto: 'Checked automatically every 15 seconds: the app unlocks by itself once activated.',
      ac_check: 'Check now', ac_quit: 'Exit'
    }
  });

  function idBox(label, value) {
    return el('div', { style: { background: 'rgba(14,4,24,.75)', border: '2px solid rgba(226,184,90,.4)', borderRadius: '16px', padding: '18px 30px' } }, [
      el('div.accent', { text: label, style: { fontSize: '24px', fontWeight: '700' } }),
      el('div.mono', { text: value, style: { fontSize: '48px', fontWeight: '800', marginTop: '6px' } })]);
  }

  App.register('activation', {
    render: function () {
      var st = Panel.effective(Panel.state.access);
      var title = st === 'blocked' ? 'ac_blocked' : st === 'code_mismatch' ? 'ac_code' : 'ac_required';
      var root = el('div', { style: { position: 'absolute', inset: '0', background: 'linear-gradient(180deg,#1c0730,#0b0612 60%,#000)' } });
      var check = UI.button(T('ac_check'), '⟳', { primary: true, onSelect: function () {
        Panel.hello(App.state.source, function () {}).then(function () { if (!Panel.locked()) App.home(); });
      } });
      var left = el('div', { style: { width: '1000px' } }, [
        el('img', { src: 'img/home_logo.png', style: { height: '170px' } }),
        el('div', { text: T(title), style: { fontSize: '68px', fontWeight: '800', color: 'var(--accent)', marginTop: '20px' } }),
        el('div', { text: T(title + '_txt'), style: { fontSize: '30px', lineHeight: '1.5', marginTop: '16px' } }),
        el('div', { style: { display: 'flex', gap: '24px', marginTop: '34px' } }, [idBox(T('st_mac'), Panel.mac), idBox(T('st_code'), Panel.code)]),
        el('div.muted', { text: T('ac_auto'), style: { fontSize: '24px', marginTop: '26px', lineHeight: '1.4' } }),
        el('div', { style: { display: 'flex', gap: '24px', marginTop: '30px' } }, [check,
          UI.button(T('ac_quit'), '✕', { onSelect: function () { try { tizen.application.getCurrentApplication().exit(); } catch (e) { window.close(); } } })])
      ]);
      root.appendChild(el('div', { style: { position: 'absolute', left: '90px', right: '90px', top: '90px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' } }, [
        left, el('div', { style: { marginTop: '140px' } }, [StateCard(false)])]));
      root.appendChild(el('div.notice', { text: T('notice'), style: { position: 'absolute', left: '160px', right: '160px', bottom: '36px' } }));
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
