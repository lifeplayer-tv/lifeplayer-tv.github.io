// Life Player · site public : menu, lien actif, copie, année, questions dépliables
(function () {
  "use strict";
  const page = document.body.dataset.page || "home";
  document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === page));

  // Menu sur téléphone
  const burger = document.getElementById("siteBurger");
  if (burger) burger.addEventListener("click", () => document.body.classList.toggle("nav-open"));
  document.querySelectorAll(".site-nav a").forEach((a) => a.addEventListener("click", () => document.body.classList.remove("nav-open")));

  // Année du pied de page
  const year = () => document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = I18N.t("f_rights", { y: new Date().getFullYear() }); });
  year();
  document.addEventListener("langchange", year);

  // Bouton « Copier »
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    navigator.clipboard?.writeText(b.dataset.copy);
    b.textContent = I18N.t("copied");
    setTimeout(() => { b.textContent = I18N.t("copy"); }, 1800);
  });

  // Bouton WhatsApp flottant (toutes les pages du site public)
  const WA = "15147074605";
  const wa = document.createElement("a");
  wa.className = "wa-float"; wa.target = "_blank"; wa.rel = "noopener";
  wa.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3Z"/></svg><span class="wa-float-label"></span>';
  const waText = () => {
    wa.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(I18N.t("c2_wa_msg"));
    wa.title = I18N.t("c2_wa_cta"); wa.setAttribute("aria-label", I18N.t("c2_wa_cta"));
    wa.querySelector(".wa-float-label").textContent = I18N.t("wa_float");
  };
  document.body.appendChild(wa);
  waText();
  document.addEventListener("langchange", waText);

  // Durée de l'essai : réglée dans le panel, les textes du site la suivent (7 par défaut, mémorisée pour éviter un saut)
  // Les textes d'origine (site-i18n.js → window.SITE_TEXTS) disent « 7 jours » / « 7 days » : on remplace ce 7.
  const TRIAL_KEYS = ["tr_sub", "pl_7days", "fq5_a"];
  const applyTrial = (d) => {
    if (!(d > 0 && d < 1000) || !window.SITE_TEXTS) return;
    document.querySelectorAll("[data-trial-days]").forEach((el) => { el.textContent = d; });
    const dict = {};
    for (const l in SITE_TEXTS) {
      dict[l] = {};
      for (const k of TRIAL_KEYS) {
        const s = SITE_TEXTS[l][k];
        if (s) dict[l][k] = s.replace(/\b7(?=[  -](jours|days?)\b)/g, d);
      }
    }
    I18N.add(dict);
  };
  try { const saved = +localStorage.getItem("lp_trial_days"); if (saved && saved !== 7) applyTrial(saved); } catch {}
  const cfg = window.LIFE_CONFIG || { url: "https://olxlnhsimhptsadztobg.supabase.co", anonKey: "sb_publishable_m4e4f9yWDgwswfqFZ6e_xA_IeRx8lgk" };
  fetch(cfg.url + "/rest/v1/rpc/public_trial_days", { method: "POST", headers: { "Content-Type": "application/json", apikey: cfg.anonKey, Authorization: "Bearer " + cfg.anonKey }, body: "{}" })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => { if (typeof d === "number") { try { localStorage.setItem("lp_trial_days", d); } catch {} applyTrial(d); } })
    .catch(() => {});

  // En-tête qui se détache du fond au défilement
  const head = document.querySelector(".site-head");
  const onScroll = () => head && head.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
