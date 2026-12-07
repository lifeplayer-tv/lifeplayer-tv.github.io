// Life Player : textes du site en français et en anglais.
// Langue : choix enregistré, sinon celle du navigateur (français → FR, autre → EN).
(function () {
  const DICT = {
    fr: {
      // Commun
      panel: "Panel",
      mac: "Adresse MAC",
      code: "Code appareil",
      playlist_type: "Type de playlist",
      m3u_link: "Lien M3U",
      xtream_codes: "Codes Xtream",
      epg_optional: "Lien du guide TV (facultatif)",
      server: "Serveur",
      user: "Identifiant",
      pass: "Mot de passe",
      not_configured: "Le site n'est pas encore configuré (config.js).",
      net_error: "Connexion impossible. Vérifiez votre connexion Internet, puis réessayez.",
      c_err_server: "Le service est momentanément indisponible. Réessayez dans quelques minutes.",
      never: "jamais",
      just_now: "à l'instant",
      ago_min: "il y a {n} min",
      ago_h: "il y a {n} h",
      ago_d: "il y a {n} j",
      notice_html: "<b>Life Player est uniquement un lecteur multimédia.</b> Il ne fournit, n'héberge ni ne vend aucune chaîne, aucun film ni aucun contenu. Vous êtes seul responsable des playlists que vous ajoutez et de leur légalité ; Life Player n'est pas responsable de leur contenu.",
      notice_panel_html: "<b>Life Player est uniquement un lecteur multimédia.</b> Il ne fournit, n'héberge ni ne vend aucun contenu. Les revendeurs et les utilisateurs sont seuls responsables des playlists qu'ils ajoutent ; Life Player n'est pas responsable de leur contenu.",
      st_active: "Actif",
      st_trial: "Essai",
      st_expired: "Expiré",
      st_blocked: "Bloqué",
      lifetime: "À vie",
      one_year: "1 an",

      // Page client
      c_title: "Envoyer ma playlist",
      c_reseller: "Espace revendeur",
      c_intro: "Votre télé reçoit la liste toute seule, en quelques minutes au plus, même si vous n'êtes pas chez vous.",
      c_step1_html: "Ouvrez <b>Life Player</b> sur la télé : la <b>MAC</b> et le <b>code appareil</b> sont affichés sur l'accueil.",
      c_step2: "Recopiez-les ci-dessous, puis collez votre lien ou vos codes.",
      c_send: "Ajouter à ma télé",
      c_pl_name: "Nom de la playlist (facultatif)",
      c_pl_name_ph: "Ex. : Salon, Abonnement famille",
      c_sending: "Envoi…",
      c_tv_access: "Accès Life Player",
      c_tv_playlist: "Playlists sur la télé",
      c_current: "en cours",
      c_add_title: "Ajouter une playlist",
      c_none_yet: "aucune pour l'instant",
      c_seen: "Télé vue {ago}",
      c_prefilled: "La nouvelle playlist s'ajoute à celles de la télé (jusqu'à 5) et devient la playlist en cours.",
      c_active_until: "Actif jusqu'au {date}",
      c_trial_until: "Essai jusqu'au {date}",
      c_expired: "Expiré : contactez votre revendeur",
      c_blocked: "Bloqué : contactez votre revendeur",
      c_err_mac: "Adresse MAC incomplète : 12 caractères, comme sur la télé.",
      c_err_code: "Le code appareil fait 6 chiffres.",
      c_err_url: "Collez un lien qui commence par http:// ou https://",
      c_err_xtream: "Remplissez le serveur, l'identifiant et le mot de passe.",
      c_sent: "✓ Ajoutée ! La télé l'ajoute à ses playlists en quelques minutes au plus (Life Player doit être ouvert ; le fermer puis le rouvrir accélère la réception).",
      c_err_bad_code: "MAC ou code appareil incorrect. Ouvrez Life Player sur la télé pour les voir.",
      c_err_locked: "Trop de codes incorrects pour cette télé. Par sécurité, réessayez dans 15 minutes.",

      // Panel : connexion
      l_title: "Connexion",
      l_signup_title: "Créer un compte",
      l_help: "Espace administrateur et revendeurs.",
      l_signup_help: "Le tout premier compte créé devient l'administrateur. Les suivants sont des revendeurs à valider.",
      l_email: "E-mail",
      l_login: "Se connecter",
      l_signup: "Créer mon compte",
      l_to_signup: "Pas encore de compte ? Créer un compte revendeur",
      l_to_login: "J'ai déjà un compte : me connecter",
      l_created: "Compte créé. Confirmez votre adresse avec le lien reçu par e-mail, puis connectez-vous.",
      l_bad: "E-mail ou mot de passe incorrect.",
      l_unconfirmed: "Adresse e-mail pas encore confirmée : ouvrez le lien reçu par e-mail.",
      l_no_profile: "Profil introuvable. Le script SQL a-t-il bien été lancé ?",
      l_how: "Comment ça marche",
      l_how1_html: "Le client ouvre <b>Life Player</b> : la télé affiche sa <b>MAC</b> et son <b>code appareil</b>.",
      l_how2_html: "Vous <b>activez la MAC</b> pour 1 an ou à vie, avec vos crédits.",
      l_how3_html: "Vous envoyez la <b>playlist</b> depuis le panel, ou le client le fait depuis la page client.",
      l_how_trial: "Chaque nouvelle télé a d'abord une période d'essai gratuite.",
      l_client_page: "Page client : envoyer une playlist →",
      logout: "Se déconnecter",

      // Panel : compte
      w_title: "Compte en attente",
      w_pending: "L'administrateur doit valider votre compte revendeur. Revenez plus tard.",
      w_disabled: "Ce compte a été désactivé par l'administrateur.",
      r_admin: "Admin",
      r_reseller: "Revendeur",
      r_pending: "En attente",
      r_disabled: "Désactivé",
      credit1: "{n} crédit",
      creditN: "{n} crédits",

      // Panel : onglets et tableaux
      t_devices: "Appareils",
      t_activate: "Activer une télé",
      t_resellers: "Revendeurs",
      t_history: "Historique",
      t_settings: "Réglages",
      s_tvs: "Télés",
      s_active: "Actives",
      s_trial: "En essai",
      s_expired: "Expirées / bloquées",
      s_credits: "Mes crédits",
      search: "Rechercher une MAC, une note…",
      f_all: "Tous les statuts",
      f_active: "Actifs",
      f_trial: "En essai",
      f_expired: "Expirés",
      f_blocked: "Bloqués",
      refresh: "⟳ Actualiser",
      h_status: "Statut",
      h_expires: "Expire",
      h_seen: "Vu",
      h_playlist: "Playlist",
      h_reseller: "Revendeur",
      h_actions: "Actions",
      devices_empty: "Aucune télé pour l'instant. Elles apparaissent dès que Life Player est ouvert, ou quand vous en activez une.",
      none_on_tv: "aucune sur la télé",
      sent_waiting: "⏳ envoyée : {p}",
      a_year: "+1 an",
      a_lifetime: "À vie",
      a_playlist: "Playlists",
      a_note: "Note",
      a_block: "Bloquer",
      a_unblock: "Débloquer",
      a_code: "Code",
      a_code_tip: "À utiliser si la télé a été réinitialisée",
      a_delete: "Suppr.",
      q_activate: "Activer {mac} {plan} ?",
      q_activate_cost: "Activer {mac} {plan} pour {cost} ?",
      plan_year: "pour 1 an",
      plan_lifetime: "à vie",
      q_block: "Bloquer {mac} ? La télé affichera « Accès bloqué ».",
      q_unblock: "Débloquer {mac} ?",
      q_note: "Note (nom du client, chambre…)",
      q_code: "Réinitialiser le code de {mac} ?\nÀ faire seulement si la télé affiche « Code refusé » après une réinitialisation.",
      q_delete: "Supprimer {mac} ? Son activation et sa playlist seront perdues. Action définitive.",

      // Panel : fenêtre playlist
      pl_title: "Playlists de",
      pl_on_tv: "Sur la télé",
      pl_add_title: "Ajouter une playlist",
      pl_add_help: "Elle s'ajoute à celles de la télé (jusqu'à 5) et devient la playlist en cours.",
      pl_epg: "Guide TV (facultatif)",
      pl_send: "Ajouter à la télé",
      pl_remove: "Annuler l'envoi",
      pl_close: "Fermer",
      pl_sent: "Ajoutée. La télé l'ajoute à ses playlists dans moins d'une minute.",
      pl_q_remove: "Annuler la playlist envoyée que la télé n'a pas encore reçue ?",

      // Panel : activer
      act_help: "La MAC est affichée sur l'accueil de Life Player. Une télé déjà activée est prolongée.",
      act_plan: "Formule",
      act_btn: "Activer",
      act_free: "Admin : activation gratuite.",
      act_cost: "Coût : {cost} · il vous en reste {left}.",
      act_bad_mac: "MAC incomplète (12 caractères).",
      act_done_life: "✓ {mac} activée à vie. La télé le voit dans moins d'une minute.",
      act_done_until: "✓ {mac} activée jusqu'au {date}. La télé le voit dans moins d'une minute.",

      // Panel : revendeurs
      res_help: "Un revendeur crée son compte depuis cette page, puis vous le validez et lui donnez des crédits.",
      res_role: "Rôle",
      res_credits: "Crédits",
      res_tvs: "Télés",
      res_created: "Créé le",
      res_you: "Vous",
      res_approve: "Valider",
      res_add: "+ Crédits",
      res_remove: "− Crédits",
      res_disable: "Désactiver",
      res_q_disable: "Désactiver {email} ? Il ne pourra plus se connecter au panel.",
      res_q_add: "Combien de crédits ajouter ?",
      res_q_remove: "Combien de crédits retirer ?",

      // Panel : historique et réglages
      hist_title: "Historique des activations",
      hist_date: "Date",
      hist_plan: "Formule",
      hist_by: "Par",
      hist_empty: "Aucune activation pour l'instant.",
      t_reports: "Pannes signalées",
      rep_title: "Pannes signalées depuis les télés",
      rep_help: "Quand une chaîne ou une vidéo ne se lit pas, le client peut la signaler depuis l'écran d'erreur. Transmettez-les à votre fournisseur, puis marquez-les traitées.",
      rep_show_done: "Afficher aussi les pannes traitées",
      rep_what: "Chaîne / vidéo", rep_category: "Catégorie", rep_playlist: "Playlist", rep_reason: "Erreur affichée",
      rep_k_live: "Chaîne en direct", rep_k_movie: "Film", rep_k_episode: "Épisode",
      rep_mark_done: "Traitée", rep_reopen: "Rouvrir",
      rep_empty: "Aucune panne signalée.",
      rep_not_ready: "Les signalements seront disponibles après la mise à jour de la base (migration 5).",
      set_trial: "Jours d'essai gratuits pour une nouvelle télé",
      set_year: "Crédits pour 1 an",
      set_life: "Crédits pour un accès à vie",
      set_save: "Enregistrer",
      set_saved: "Enregistré.",
    },

    en: {
      panel: "Panel",
      mac: "MAC address",
      code: "Device code",
      playlist_type: "Playlist type",
      m3u_link: "M3U link",
      xtream_codes: "Xtream codes",
      epg_optional: "TV guide link (optional)",
      server: "Server",
      user: "Username",
      pass: "Password",
      not_configured: "This site is not configured yet (config.js).",
      net_error: "Cannot connect. Check your Internet connection, then try again.",
      c_err_server: "The service is temporarily unavailable. Try again in a few minutes.",
      never: "never",
      just_now: "just now",
      ago_min: "{n} min ago",
      ago_h: "{n} h ago",
      ago_d: "{n} d ago",
      notice_html: "<b>Life Player is only a media player.</b> It does not provide, host or sell any channel, movie or content. You alone are responsible for the playlists you add and for their legality; Life Player is not responsible for their content.",
      notice_panel_html: "<b>Life Player is only a media player.</b> It does not provide, host or sell any content. Resellers and users alone are responsible for the playlists they add; Life Player is not responsible for their content.",
      st_active: "Active",
      st_trial: "Trial",
      st_expired: "Expired",
      st_blocked: "Blocked",
      lifetime: "Lifetime",
      one_year: "1 year",

      c_title: "Send my playlist",
      c_reseller: "Reseller area",
      c_intro: "Your TV receives the playlist by itself within a few minutes, even when you are away from home.",
      c_step1_html: "Open <b>Life Player</b> on the TV: the <b>MAC</b> and the <b>device code</b> are shown on the home screen.",
      c_step2: "Copy them below, then paste your link or your codes.",
      c_send: "Add to my TV",
      c_pl_name: "Playlist name (optional)",
      c_pl_name_ph: "E.g. Living room, Family plan",
      c_sending: "Sending…",
      c_tv_access: "Life Player access",
      c_tv_playlist: "Playlists on the TV",
      c_current: "current",
      c_add_title: "Add a playlist",
      c_none_yet: "none yet",
      c_seen: "TV seen {ago}",
      c_prefilled: "The new playlist is added to the TV's playlists (up to 5) and becomes the current one.",
      c_active_until: "Active until {date}",
      c_trial_until: "Trial until {date}",
      c_expired: "Expired: contact your reseller",
      c_blocked: "Blocked: contact your reseller",
      c_err_mac: "Incomplete MAC address: 12 characters, as shown on the TV.",
      c_err_code: "The device code has 6 digits.",
      c_err_url: "Paste a link starting with http:// or https://",
      c_err_xtream: "Fill in the server, username and password.",
      c_sent: "✓ Added! The TV adds it to its playlists within a few minutes (Life Player must be open; closing and reopening it speeds things up).",
      c_err_bad_code: "Wrong MAC or device code. Open Life Player on the TV to see them.",
      c_err_locked: "Too many wrong codes for this TV. For security, please try again in 15 minutes.",

      l_title: "Sign in",
      l_signup_title: "Create an account",
      l_help: "Administrator and reseller area.",
      l_signup_help: "The very first account becomes the administrator. The next ones are resellers awaiting approval.",
      l_email: "Email",
      l_login: "Sign in",
      l_signup: "Create my account",
      l_to_signup: "No account yet? Create a reseller account",
      l_to_login: "I already have an account: sign in",
      l_created: "Account created. Confirm your address with the link sent by email, then sign in.",
      l_bad: "Wrong email or password.",
      l_unconfirmed: "Email address not confirmed yet: open the link sent by email.",
      l_no_profile: "Profile not found. Was the SQL script run?",
      l_how: "How it works",
      l_how1_html: "The customer opens <b>Life Player</b>: the TV shows its <b>MAC</b> and <b>device code</b>.",
      l_how2_html: "You <b>activate the MAC</b> for 1 year or for life, using your credits.",
      l_how3_html: "You send the <b>playlist</b> from the panel, or the customer does it from the customer page.",
      l_how_trial: "Every new TV first gets a free trial period.",
      l_client_page: "Customer page: send a playlist →",
      logout: "Sign out",

      w_title: "Account pending",
      w_pending: "The administrator must approve your reseller account. Please come back later.",
      w_disabled: "This account has been disabled by the administrator.",
      r_admin: "Admin",
      r_reseller: "Reseller",
      r_pending: "Pending",
      r_disabled: "Disabled",
      credit1: "{n} credit",
      creditN: "{n} credits",

      t_devices: "Devices",
      t_activate: "Activate a TV",
      t_resellers: "Resellers",
      t_history: "History",
      t_settings: "Settings",
      s_tvs: "TVs",
      s_active: "Active",
      s_trial: "On trial",
      s_expired: "Expired / blocked",
      s_credits: "My credits",
      search: "Search a MAC, a note…",
      f_all: "All statuses",
      f_active: "Active",
      f_trial: "On trial",
      f_expired: "Expired",
      f_blocked: "Blocked",
      refresh: "⟳ Refresh",
      h_status: "Status",
      h_expires: "Expires",
      h_seen: "Seen",
      h_playlist: "Playlist",
      h_reseller: "Reseller",
      h_actions: "Actions",
      devices_empty: "No TV yet. They appear as soon as Life Player is opened, or when you activate one.",
      none_on_tv: "none on the TV",
      sent_waiting: "⏳ sent: {p}",
      a_year: "+1 year",
      a_lifetime: "Lifetime",
      a_playlist: "Playlists",
      a_note: "Note",
      a_block: "Block",
      a_unblock: "Unblock",
      a_code: "Code",
      a_code_tip: "Use this if the TV was reset",
      a_delete: "Delete",
      q_activate: "Activate {mac} {plan}?",
      q_activate_cost: "Activate {mac} {plan} for {cost}?",
      plan_year: "for 1 year",
      plan_lifetime: "for life",
      q_block: "Block {mac}? The TV will show “Access blocked”.",
      q_unblock: "Unblock {mac}?",
      q_note: "Note (customer name, room…)",
      q_code: "Reset the code of {mac}?\nOnly do this if the TV shows “Code refused” after a reset.",
      q_delete: "Delete {mac}? Its activation and playlist will be lost. This cannot be undone.",

      pl_title: "Playlists of",
      pl_on_tv: "On the TV",
      pl_add_title: "Add a playlist",
      pl_add_help: "It is added to the TV's playlists (up to 5) and becomes the current one.",
      pl_epg: "TV guide (optional)",
      pl_send: "Add to the TV",
      pl_remove: "Cancel sending",
      pl_close: "Close",
      pl_sent: "Added. The TV adds it to its playlists in less than a minute.",
      pl_q_remove: "Cancel the playlist sent that the TV has not received yet?",

      act_help: "The MAC is shown on the Life Player home screen. A TV that is already active is extended.",
      act_plan: "Plan",
      act_btn: "Activate",
      act_free: "Admin: free activation.",
      act_cost: "Cost: {cost} · you have {left} left.",
      act_bad_mac: "Incomplete MAC (12 characters).",
      act_done_life: "✓ {mac} activated for life. The TV sees it in less than a minute.",
      act_done_until: "✓ {mac} activated until {date}. The TV sees it in less than a minute.",

      res_help: "A reseller creates an account from this page, then you approve it and give it credits.",
      res_role: "Role",
      res_credits: "Credits",
      res_tvs: "TVs",
      res_created: "Created",
      res_you: "You",
      res_approve: "Approve",
      res_add: "+ Credits",
      res_remove: "− Credits",
      res_disable: "Disable",
      res_q_disable: "Disable {email}? They will no longer be able to sign in to the panel.",
      res_q_add: "How many credits to add?",
      res_q_remove: "How many credits to remove?",

      hist_title: "Activation history",
      hist_date: "Date",
      hist_plan: "Plan",
      hist_by: "By",
      hist_empty: "No activation yet.",
      t_reports: "Reported problems",
      rep_title: "Problems reported from the TVs",
      rep_help: "When a channel or a video doesn't play, the customer can report it from the error screen. Pass them on to your provider, then mark them as handled.",
      rep_show_done: "Also show handled problems",
      rep_what: "Channel / video", rep_category: "Category", rep_playlist: "Playlist", rep_reason: "Error shown",
      rep_k_live: "Live channel", rep_k_movie: "Movie", rep_k_episode: "Episode",
      rep_mark_done: "Handled", rep_reopen: "Reopen",
      rep_empty: "No problem reported.",
      rep_not_ready: "Reports will be available after the database update (migration 5).",
      set_trial: "Free trial days for a new TV",
      set_year: "Credits for 1 year",
      set_life: "Credits for lifetime access",
      set_save: "Save",
      set_saved: "Saved.",
    },
  };

  // Messages d'erreur renvoyés par la base (en français) → anglais
  const SERVER_EN = {
    "MAC ou code appareil incorrect. Ouvrez Life Player sur la télé pour les voir.": "Wrong MAC or device code. Open Life Player on the TV to see them.",
    "MAC ou code appareil incomplet": "Incomplete MAC or device code",
    "Adresse MAC invalide": "Invalid MAC address",
    "Adresse MAC invalide (format AA:BB:CC:DD:EE:FF)": "Invalid MAC address (format AA:BB:CC:DD:EE:FF)",
    "Playlist incomplète": "Incomplete playlist",
    "Compte non autorisé": "Account not allowed",
    "Formule inconnue": "Unknown plan",
    "Crédits insuffisants": "Not enough credits",
    "Appareil non autorisé": "Device not allowed",
    "Réservé à l'admin": "Administrator only",
    "Impossible de modifier votre propre compte": "You cannot change your own account",
    "Rôle inconnu": "Unknown role",
  };

  let lang = (() => {
    try {
      const saved = localStorage.getItem("lp_lang");
      if (saved === "fr" || saved === "en") return saved;
    } catch {}
    return (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en";
  })();

  function t(key, vars) {
    let s = (DICT[lang] && DICT[lang][key]) ?? DICT.fr[key] ?? key;
    if (vars) for (const k in vars) s = s.split("{" + k + "}").join(vars[k]);
    return s;
  }

  function apply(root) {
    const r = root || document;
    document.documentElement.lang = lang;
    r.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    r.querySelectorAll("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
    r.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    r.querySelectorAll("[data-i18n-title]").forEach((el) => { el.title = t(el.dataset.i18nTitle); });
    document.querySelectorAll(".lang button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
  }

  function setLang(l) {
    lang = l;
    try { localStorage.setItem("lp_lang", l); } catch {}
    apply();
    document.dispatchEvent(new Event("langchange"));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest(".lang button");
    if (b) setLang(b.dataset.lang);
  });

  window.I18N = {
    t,
    apply,
    setLang,
    get lang() { return lang; },
    locale() { return lang === "fr" ? "fr-FR" : "en-GB"; },
    credits(n) { return t(n > 1 ? "creditN" : "credit1", { n }); },
    ago(ms) {
      if (!ms) return t("never");
      const m = Math.round((Date.now() - ms) / 60000);
      if (m < 2) return t("just_now");
      if (m < 60) return t("ago_min", { n: m });
      if (m < 1440) return t("ago_h", { n: Math.round(m / 60) });
      return t("ago_d", { n: Math.round(m / 1440) });
    },
    /** Ajoute des textes (ex. ceux du panel, dans admin-i18n.js) : { fr: {...}, en: {...} } */
    add(dict, serverEn) {
      for (const l in dict) Object.assign(DICT[l] || (DICT[l] = {}), dict[l]);
      if (serverEn) Object.assign(SERVER_EN, serverEn);
      apply();
    },
    serverError(msg) { return lang === "en" ? (SERVER_EN[msg] || msg) : msg; },
    /** Vrai si le message vient du panel et est rédigé pour le client (sinon : erreur technique à ne pas montrer). */
    isServerMessage(msg) { return Object.prototype.hasOwnProperty.call(SERVER_EN, msg); },
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => apply());
  else apply();
})();
