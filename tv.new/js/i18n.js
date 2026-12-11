/* Life Player · français / anglais.
   Chaque écran ajoute ses propres textes avec I18N.add({ fr: {...}, en: {...} }).
   Langue : choix enregistré (auto / fr / en) ; auto = langue de la télé. */
var I18N = (function () {
  'use strict';
  var DICT = { fr: {}, en: {} };
  var lang = 'fr';

  function add(d) {
    ['fr', 'en'].forEach(function (l) {
      Object.keys(d[l] || {}).forEach(function (k) { DICT[l][k] = d[l][k]; });
    });
  }

  function t(key, vars) {
    var s = DICT[lang][key];
    if (s === undefined) s = DICT.fr[key];
    if (s === undefined) s = key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  }

  function systemLang(cb) {
    var nav = (navigator.language || 'fr').toLowerCase();
    try {
      if (typeof tizen !== 'undefined' && tizen.systeminfo) {
        tizen.systeminfo.getPropertyValue('LOCALE', function (l) {
          cb(String(l.language || nav).toLowerCase().indexOf('fr') === 0 ? 'fr' : 'en');
        }, function () { cb(nav.indexOf('fr') === 0 ? 'fr' : 'en'); });
        return;
      }
    } catch (e) { /* pas sur une télé */ }
    cb(nav.indexOf('fr') === 0 ? 'fr' : 'en');
  }

  /** Applique la langue enregistrée (« auto » = celle de la télé). */
  function init(cb) {
    var choice = U.store.get('lang', 'auto');
    if (choice === 'fr' || choice === 'en') { lang = choice; cb(); return; }
    systemLang(function (l) { lang = l; cb(); });
  }

  function choice() { return U.store.get('lang', 'auto'); }
  function setChoice(c) { U.store.set('lang', c); }

  add({
    fr: {
      err_generic: 'Connexion impossible. Vérifiez votre connexion Internet, puis réessayez.',
      err_timeout: 'Le serveur de votre abonnement met trop de temps à répondre. Patientez une minute, puis réessayez.',
      err_network: 'Impossible de joindre le serveur de votre abonnement. Vérifiez votre connexion Internet et l\'adresse saisie.',
      err_denied: 'Votre fournisseur refuse l\'accès : identifiant ou mot de passe incorrect, ou abonnement expiré.',
      err_blocked_ip: 'Le serveur de votre abonnement refuse l\'accès pour le moment, souvent après trop d\'essais. Patientez une heure, puis réessayez. Si cela continue, contactez votre fournisseur.',
      err_server: 'Le serveur de votre abonnement ne répond pas correctement pour le moment. Réessayez dans quelques minutes. Si cela continue, contactez votre fournisseur.',
      err_too_many: 'Trop de connexions sur votre abonnement en ce moment. S\'il est ouvert sur un autre appareil, arrêtez-le, puis patientez quelques minutes avant de réessayer.',
      sw_title: 'Changement de playlist', sw_connecting: 'Connexion à « {n} »…',
      sw_help: 'Pas besoin de redémarrer : les chaînes, films et séries de cette playlist se chargent tout de suite.',
      sw_failed: 'Impossible d\'ouvrir « {n} »', sw_stay: 'Vous restez sur « {n} ».', sw_retry: 'Réessayer', sw_done: '✓ Playlist « {n} » activée',
      err_notfound: 'Introuvable chez votre fournisseur. Vérifiez l\'adresse saisie.',
      loading: 'Chargement…',
      back: 'Retour',
      ok: 'OK',
      cancel: 'Annuler',
      lifetime: 'À vie',
      notice: 'Life Player est uniquement un lecteur multimédia : il ne fournit, n\'héberge ni ne vend aucune chaîne, aucun film ni aucun contenu. Vous êtes seul responsable des playlists que vous ajoutez ; Life Player n\'est pas responsable de leur contenu.'
    },
    en: {
      err_generic: 'Can\'t connect. Check your Internet connection, then try again.',
      err_timeout: 'Your subscription\'s server is taking too long to answer. Wait a minute, then try again.',
      err_network: 'Can\'t reach your subscription\'s server. Check your Internet connection and the address you entered.',
      err_denied: 'Your provider refuses access: wrong username or password, or expired subscription.',
      err_blocked_ip: 'Your subscription\'s server is refusing access for now, often after too many attempts. Wait an hour, then try again. If it keeps happening, contact your provider.',
      err_server: 'Your subscription\'s server isn\'t responding properly right now. Try again in a few minutes. If it keeps happening, contact your provider.',
      err_too_many: 'Too many connections on your subscription right now. If it\'s open on another device, stop it, then wait a few minutes before trying again.',
      sw_title: 'Switching playlist', sw_connecting: 'Connecting to “{n}”…',
      sw_help: 'No need to restart: this playlist\'s channels, movies and series load right away.',
      sw_failed: 'Cannot open “{n}”', sw_stay: 'You stay on “{n}”.', sw_retry: 'Try again', sw_done: '✓ Playlist “{n}” activated',
      err_notfound: 'Not found at your provider. Check the address you entered.',
      loading: 'Loading…',
      back: 'Back',
      ok: 'OK',
      cancel: 'Cancel',
      lifetime: 'Lifetime',
      notice: 'Life Player is only a media player: it does not provide, host or sell any channel, movie or content. You alone are responsible for the playlists you add; Life Player is not responsible for their content.'
    }
  });

  return { add: add, t: t, init: init, choice: choice, setChoice: setChoice, get lang() { return lang; } };
})();
var T = I18N.t;
