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

  // En-tête qui se détache du fond au défilement
  const head = document.querySelector(".site-head");
  const onScroll = () => head && head.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
