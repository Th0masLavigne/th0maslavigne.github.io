/* =====================================================================
   Course pages: progress bar of the chapters, PDF buttons, printing
   ---------------------------------------------------------------------
   1. Chapters 01 → 07: a row of seven small pictures under the title
      (images/cartes/1.svg …), the current one highlighted.
      New chapter → add a line to CH and a picture N.svg.
   2. « PDF » button next to the title. Chapters: the course notes
      ../pdf/mecencli-cours-complet.pdf or mecencli-en-cours-complet.pdf
      (LaTeX, see ../poly/), opened at the right chapter (POLY). Problem sets:
      ../pdf/mecencli-td….pdf, statement and solution, from the same LaTeX texts.
      When the file does not exist (local preview), the print window of the browser opens instead.
   3. ?pdf in the address prepares the page itself for printing (the PDFs of the site no longer come from there):
      ?pdf=cours   answers of the questions shown
      ?pdf=enonce  problem set without its solutions
      ?pdf=corrige problem set with its solutions
   Styles: meca-visuels.css (screen), meca-print.css (paper).
   ===================================================================== */
(function () {
  "use strict";
  const CH = [
    ["01-introduction", "Introduction", "Introduction"],
    ["02-contraintes", "Contraintes", "Stresses"],
    ["03-deformations", "Déformations", "Strains"],
    ["04-petites-transformations", "Petites transformations", "Small transformations"],
    ["05-probleme-mecanique", "Problème mécanique", "Mechanical problem"],
    ["06-comportement", "Comportement", "Constitutive laws"],
    ["07-croissance-remodelage", "Croissance", "Growth"]
  ];
  // where the chapters are in the course notes (pdf/mecencli-cours-complet.pdf, made in ../poly/)
  const POLY = { an: "maths", gl: "glossaire" };
  CH.forEach(function (c, i) { POLY[c[0].slice(0, 2)] = "chapitre-" + (i + 1); });
  const SITE = "https://th0maslavigne.github.io/teaching/mecencli/";
  const css = document.querySelector('link[href*="meca-widgets.css"]');
  const root = css ? css.href.replace(/assets\/meca-widgets\.css.*$/, "") : "";
  const rest = location.pathname.split("/mecencli/").pop();
  const isEn = /^en\//.test(rest);
  const page = (rest.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";
  const isTd = /^td\d/.test(page);
  const T = function (fr, en) { return isEn ? en : fr; };
  const mode = new URLSearchParams(location.search).get("pdf");
  const el = function (tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };

  /* ---------- 1. progress bar ---------- */
  function steps(header) {
    const n = CH.findIndex(function (c) { return c[0] === page; });
    if (n < 0) return;
    const nav = el("nav", "etapes-cours");
    nav.setAttribute("aria-label", T("Chapitres du cours", "Chapters of the course"));
    CH.forEach(function (c, i) {
      const name = (i + 1) + ". " + T(c[1], c[2]);
      const a = el(i === n ? "span" : "a", i < n ? "fait" : i === n ? "ici" : "");
      if (i === n) a.setAttribute("aria-current", "page"); else a.href = c[0] + ".html";
      a.title = name;
      const im = el("img"); im.src = root + "images/cartes/" + (i + 1) + ".svg"; im.alt = "";
      a.appendChild(im); a.appendChild(el("span", "nom", name));
      nav.appendChild(a);
    });
    header.insertAdjacentElement("afterend", nav);
  }

  /* ---------- 2. PDF buttons ---------- */
  function pdfLink(file, label) {
    const a = el("a", "bouton-pdf", label);
    a.href = root + "pdf/mecencli-" + (isEn ? "en-" : "") + file + ".pdf";
    a.setAttribute("download", "");
    return a;
  }
  function polyLink() {
    const a = el("a", "bouton-pdf", T("PDF du cours", "Course PDF"));
    a.href = root + "pdf/mecencli-" + (isEn ? "en-" : "") + "cours-complet.pdf#nameddest=" + (POLY[page.slice(0, 2)] || "chapitre-1");
    a.target = "_blank"; a.rel = "noopener";
    a.title = T("Polycopié : tout le cours, avec les calculs détaillés pas à pas", "Course notes: the whole course, with the calculations step by step");
    return a;
  }
  function fallback(a) {
    a.addEventListener("click", function (e) {
      if (a.dataset.ok) return;
      e.preventDefault();
      fetch(a.href, { method: "HEAD" }).then(function (r) {
        if (!r.ok) throw 0;
        a.dataset.ok = "1"; a.click();
      }).catch(function () {
        if (a.classList.contains("bouton-pdf")) { window.print(); return; }
        let m = document.querySelector(".pdf-absent");
        if (!m) { m = el("p", "pdf-absent"); m.setAttribute("role", "status"); a.closest(".telecharger").insertAdjacentElement("afterend", m); }
        m.textContent = T("Ce PDF est fabriqué à la publication du site. En local : teaching/mecencli/poly/outils/compiler.sh (cours, TD) ou teaching/mecencli/tools/export_pdf.py (diaporamas).",
          "This PDF is made when the site is published. Locally: teaching/mecencli/poly/outils/compiler.sh (course, problem sets) or teaching/mecencli/tools/export_pdf.py (slides).");
      });
    });
  }
  function buttons(header) {
    if (!/^(index|labo|playground)$/.test(page)) {
      const box = el("div", "boutons-pdf");
      if (isTd) {
        box.appendChild(pdfLink(page, T("PDF énoncé", "PDF problem set")));
        box.appendChild(pdfLink(page + "-corrige", T("PDF corrigé", "PDF with solutions")));
      } else box.appendChild(polyLink());
      header.querySelector("h1.title").insertAdjacentElement("afterend", box);
    }
    document.querySelectorAll('.bouton-pdf, .telecharger a[href*="pdf/"]').forEach(fallback);
  }

  /* ---------- 3. printing ---------- */
  function printing(header) {
    if (isTd) document.body.classList.add("page-td");
    // the tabs are printed one after the other, each with its title
    document.querySelectorAll(".panel-tabset").forEach(function (t) {
      t.querySelectorAll(":scope > .nav-tabs .nav-link").forEach(function (l) {
        const p = document.getElementById(l.getAttribute("aria-controls"));
        if (p) p.insertAdjacentElement("afterbegin", el("p", "titre-onglet", l.textContent.trim()));
      });
    });
    document.querySelectorAll(".callout-title-container").forEach(function (c) {
      if (/^(Astuce|Tip|Note)?\s*Solution/i.test(c.textContent.trim())) c.closest(".callout").classList.add("solution");
    });
    const h1 = document.querySelector("#title-block-header h1.title"), name = h1 ? h1.textContent.trim() : document.title;
    const note = el("p", "note-pdf"), url = SITE + rest.replace(/\?.*$/, "");
    note.append(T("Figures interactives et version à jour : ", "Interactive figures and latest version: "));
    const a = el("a", "", url.replace("https://", "")); a.href = url; note.appendChild(a);
    header.insertAdjacentElement("afterend", note);
    const q = function (s) { return '"' + s.replace(/["\\]/g, "") + '"'; };
    const st = el("style");
    st.textContent = "@page { @bottom-left { content: " + q("MECENCLI · " + name) + "; } @bottom-center { content: " + q("Thomas Lavigne · CC BY-NC-SA 4.0") + "; } }";
    document.head.appendChild(st);
    if (!mode) return;
    document.documentElement.classList.add("pdf", "pdf-" + mode);
    window.MW.printState();                       // step-by-step figures: last step
    document.querySelectorAll("img[loading=lazy]").forEach(function (i) { i.loading = "eager"; });
    if (mode !== "enonce") {                      // answers of the questions
      setTimeout(function () {                    // once mw-td.js has drawn them
        document.querySelectorAll(".qcm .td-ghost, .td-rep .td-ghost").forEach(function (b) { b.click(); });
      }, 500);
    }
  }

  const header = document.getElementById("title-block-header");
  if (!header || !root) return;
  printing(header); steps(header); buttons(header);
})();
