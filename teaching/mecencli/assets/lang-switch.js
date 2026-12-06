/* =====================================================================
   FR ⇄ EN switch of the MECENCLI course pages
   ---------------------------------------------------------------------
   The English page has the same file name as the French one, in en/:
       teaching/mecencli/02-contraintes.html  ⇄  teaching/mecencli/en/02-contraintes.html
   A two-button toggle with flags [FR | EN] is placed at the top of the
   left sidebar; the current language is highlighted, the other one links
   to the same page in the other language.
   Flags are inline SVG (flag emojis are not drawn on Windows).
   ===================================================================== */
(function () {
  "use strict";
  const FLAG = {
    fr: '<svg viewBox="0 0 3 2" aria-hidden="true">' +
        '<rect width="1" height="2" fill="#002654"/><rect x="1" width="1" height="2" fill="#fff"/>' +
        '<rect x="2" width="1" height="2" fill="#CE1126"/></svg>',
    en: '<svg viewBox="0 0 60 30" aria-hidden="true">' +
        '<clipPath id="mw-uk-s"><path d="M0,0v30h60v-30z"/></clipPath>' +
        '<clipPath id="mw-uk-t"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath>' +
        '<g clip-path="url(#mw-uk-s)"><path d="M0,0v30h60v-30z" fill="#012169"/>' +
        '<path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/>' +
        '<path d="M0,0L60,30M60,0L0,30" clip-path="url(#mw-uk-t)" stroke="#C8102E" stroke-width="4"/>' +
        '<path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/>' +
        '<path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></g></svg>'
  };

  function start() {
    const path = window.location.pathname;
    const k = path.indexOf("/mecencli/");
    if (k < 0) return;
    const head = path.slice(0, k + 10), rest = path.slice(k + 10);
    const isEn = /^en(\/|$)/.test(rest);
    const other = isEn ? head + rest.replace(/^en\/?/, "") : head + "en/" + rest;

    const nav = document.createElement("nav");
    nav.className = "lang-switch";
    nav.setAttribute("aria-label", isEn ? "Language" : "Langue");
    ["fr", "en"].forEach(function (lang) {
      const current = (lang === "en") === isEn;
      const el = document.createElement(current ? "span" : "a");
      el.setAttribute("lang", lang);
      if (current) {
        el.setAttribute("aria-current", "page");
      } else {
        el.href = other + window.location.hash;
        el.setAttribute("hreflang", lang);
        el.title = lang === "en" ? "English version of this page" : "Version française de cette page";
      }
      el.innerHTML = FLAG[lang] + "<span>" + lang.toUpperCase() + "</span>";
      nav.appendChild(el);
    });

    // top of the left sidebar; fallback: under the page title
    const menu = document.querySelector("#quarto-sidebar .sidebar-menu-container");
    if (menu) { menu.parentNode.insertBefore(nav, menu); return; }
    const title = document.querySelector("#title-block-header .quarto-title") || document.querySelector("main h1");
    if (title) title.appendChild(nav);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
