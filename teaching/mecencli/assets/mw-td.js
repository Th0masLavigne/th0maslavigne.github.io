/* =====================================================================
   Interactive exercises (« Je m'entraîne » pages) — QCM and numeric answers
   ---------------------------------------------------------------------
   Multiple choice: a div .qcm with a task list; [x] marks the right
   answer(s). One right answer → radio buttons, several → checkboxes.
   An optional div .explication is shown after « Vérifier ».

       ::: {.qcm}
       Quelle est l'unité d'une contrainte ?

       - [ ] le newton
       - [x] le pascal

       ::: {.explication}
       Une force par unité de surface : N/m² = Pa.
       :::
       :::

   Numeric answer (inline): an empty span .rep with the expected value v,
   the tolerance tol (relative "2%" by default, or absolute "0.01") and the
   unit u (optional, shown after the box). Comma or point are accepted.

       $\sigma =$ []{.rep v="50" tol="2%" u="MPa"}

   Toolbar: an empty div .td-outils is replaced by « Tout vérifier »,
   « Montrer les réponses », « Recommencer » and the score of the page.
   Needs mw-core.js (MW.T, MW.DEC) and is loaded on every course page.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW, T = MW.T;
  const items = [];          // {check(), reveal(), reset(), ok()}

  const SUP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+" };
  function parse(str) {
    const s = String(str).trim().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/g, function (c) { return SUP[c]; })
      .replace(/[\s  ]/g, "").replace(/[−–]/g, "-").replace(",", ".")
      .replace(/[×x*]10\^?([-+]?\d+)/, "e$1");
    return /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s) ? parseFloat(s) : NaN;
  }
  /* Displayed answer: as few significant digits as possible (from 3), but
     enough for the displayed value to be accepted by its own tolerance. */
  function show(x, tol) {
    const a = Math.abs(x), sci = a !== 0 && (a >= 1e6 || a < 1e-3);
    let s = "";
    for (let p = 3; p <= 12; p++) {
      if (sci) {
        const m = x.toExponential(p - 1).split("e");
        const ex = String(parseInt(m[1], 10)).replace(/[-0-9]/g, function (c) { return c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c]; });
        s = String(Number(m[0])) + " × 10" + ex;
      } else s = String(Number(x.toPrecision(p)));
      if (Math.abs(parse(s) - x) <= 0.5 * (tol || 0)) break;
    }
    return s.replace(".", MW.DEC).replace(/^-/, "−");
  }
  function score() {
    const n = items.length, k = items.filter(function (it) { return it.ok(); }).length;
    document.querySelectorAll(".td-score").forEach(function (e) { e.textContent = T("Score : ", "Score: ") + k + " / " + n; });
  }

  /* ---------- multiple choice ---------- */
  function setupQcm(box, idx) {
    const list = box.querySelector("ul.task-list");
    if (!list) return;
    const lis = Array.prototype.slice.call(list.children);
    const right = lis.map(function (li) { const c = li.querySelector("input"); return !!(c && c.checked); });
    const single = right.filter(Boolean).length === 1;
    lis.forEach(function (li) {
      const inp = li.querySelector("input");
      if (!inp) return;
      inp.checked = false; inp.disabled = false; inp.removeAttribute("checked");
      if (single) { inp.type = "radio"; inp.name = "qcm-" + idx; }
      inp.addEventListener("change", function () { box.classList.remove("done"); lis.forEach(function (l) { l.classList.remove("good", "bad", "missed"); }); fb.textContent = ""; });
    });
    const expl = box.querySelector(".explication");
    if (expl) expl.hidden = true;
    const fb = MW.U.h("span", { class: "td-feedback", role: "status" });
    const bOk = MW.U.h("button", { class: "mw-btn", type: "button", text: T("Vérifier", "Check") });
    const bShow = MW.U.h("button", { class: "mw-btn td-ghost", type: "button", text: T("Voir la réponse", "Show the answer") });
    box.appendChild(MW.U.h("div", { class: "td-row" }, [bOk, bShow, fb]));
    let solved = false;
    const it = {
      check: function () {
        const chosen = lis.map(function (li) { const c = li.querySelector("input"); return !!(c && c.checked); });
        if (!chosen.some(Boolean)) { fb.textContent = T("Choisissez une réponse.", "Pick an answer."); fb.className = "td-feedback"; return; }
        let good = true;
        lis.forEach(function (li, i) {
          li.classList.remove("good", "bad", "missed");
          if (chosen[i] && right[i]) li.classList.add("good");
          else if (chosen[i] && !right[i]) { li.classList.add("bad"); good = false; }
          else if (!chosen[i] && right[i]) { good = false; }
        });
        solved = good;
        fb.textContent = good ? T("Juste !", "Correct!") : (single ? T("Pas tout à fait : réessayez, ou lisez l'explication.", "Not quite: try again, or read the explanation.")
                                                                  : T("Pas tout à fait : il y a " + right.filter(Boolean).length + " bonnes réponses.", "Not quite: there are " + right.filter(Boolean).length + " right answers."));
        fb.className = "td-feedback " + (good ? "good" : "bad");
        if (expl && good) expl.hidden = false;
        box.classList.add("done");
        score();
      },
      reveal: function () {
        lis.forEach(function (li, i) { const c = li.querySelector("input"); if (c) c.checked = right[i]; li.classList.remove("bad"); li.classList.toggle("good", right[i]); });
        if (expl) expl.hidden = false;
        fb.textContent = T("Réponse affichée.", "Answer shown."); fb.className = "td-feedback";
        box.classList.add("done");
      },
      reset: function () {
        lis.forEach(function (li) { const c = li.querySelector("input"); if (c) c.checked = false; li.classList.remove("good", "bad", "missed"); });
        if (expl) expl.hidden = true;
        fb.textContent = ""; solved = false; box.classList.remove("done"); score();
      },
      ok: function () { return solved; }
    };
    bOk.addEventListener("click", it.check);
    bShow.addEventListener("click", it.reveal);
    items.push(it);
  }

  /* ---------- numeric answer ---------- */
  function setupRep(span) {
    const v = parse(span.getAttribute("data-v"));
    if (!isFinite(v)) { span.textContent = "[?]"; return; }
    const tolS = span.getAttribute("data-tol") || "2%";
    const tol = /%$/.test(tolS) ? Math.abs(v) * parseFloat(tolS) / 100 : Math.abs(parse(tolS));
    const unit = span.getAttribute("data-u") || "";
    const inp = MW.U.h("input", { class: "td-in", type: "text", inputmode: "decimal", autocomplete: "off", spellcheck: "false", "aria-label": T("votre réponse", "your answer") });
    const btn = MW.U.h("button", { class: "td-mini", type: "button", title: T("Vérifier", "Check"), text: "✓" });
    const eye = MW.U.h("button", { class: "td-mini td-ghost", type: "button", title: T("Voir la réponse", "Show the answer"), text: "?" });
    const msg = MW.U.h("span", { class: "td-msg", role: "status" });
    span.innerHTML = "";
    span.classList.add("td-rep");
    span.appendChild(inp);
    if (unit) span.appendChild(MW.U.h("span", { class: "td-unit", text: unit }));
    span.appendChild(btn); span.appendChild(eye); span.appendChild(msg);
    let solved = false;
    const it = {
      check: function () {
        const x = parse(inp.value);
        span.classList.remove("good", "bad");
        if (inp.value.trim() === "") { msg.textContent = ""; return; }
        if (!isFinite(x)) { msg.textContent = T("nombre ?", "number?"); span.classList.add("bad"); return; }
        solved = Math.abs(x - v) <= Math.max(tol, 1e-12);
        span.classList.add(solved ? "good" : "bad");
        if (solved) msg.textContent = "✓";
        else if (v !== 0 && x !== 0 && Math.sign(x) !== Math.sign(v) && Math.abs(Math.abs(x) - Math.abs(v)) <= tol) msg.textContent = T("✗ signe ?", "✗ sign?");
        else if (v !== 0 && x !== 0 && Math.abs(Math.log10(Math.abs(x / v)) - Math.round(Math.log10(Math.abs(x / v)))) < 0.01 && Math.round(Math.log10(Math.abs(x / v))) !== 0) msg.textContent = T("✗ puissance de 10 ? (unités)", "✗ power of 10? (units)");
        else msg.textContent = "✗";
        score();
      },
      reveal: function () { inp.value = show(v, tol); span.classList.remove("bad"); span.classList.add("good", "shown"); msg.textContent = ""; },
      reset: function () { inp.value = ""; span.classList.remove("good", "bad", "shown"); msg.textContent = ""; solved = false; score(); },
      ok: function () { return solved; }
    };
    btn.addEventListener("click", it.check);
    eye.addEventListener("click", it.reveal);
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") it.check(); });
    inp.addEventListener("change", it.check);
    items.push(it);
  }

  /* ---------- toolbar ---------- */
  function setupTools(div) {
    const mk = function (fr, en, fn, cls) { const b = MW.U.h("button", { class: "mw-btn " + (cls || ""), type: "button", text: T(fr, en) }); b.addEventListener("click", fn); return b; };
    div.appendChild(mk("Tout vérifier", "Check all", function () { items.forEach(function (it) { it.check(); }); }));
    div.appendChild(mk("Montrer toutes les réponses", "Show all answers", function () {
      items.forEach(function (it) { it.reveal(); });
      document.querySelectorAll(".callout.callout-titled .callout-collapse.collapse:not(.show)").forEach(function (c) { c.classList.add("show"); });
    }, "td-ghost"));
    div.appendChild(mk("Recommencer", "Start again", function () { items.forEach(function (it) { it.reset(); }); }, "td-ghost"));
    div.appendChild(MW.U.h("span", { class: "td-score" }));
  }

  function start() {
    document.querySelectorAll("div.qcm").forEach(setupQcm);
    document.querySelectorAll("span.rep").forEach(setupRep);
    document.querySelectorAll("div.td-outils").forEach(setupTools);
    if (items.length) score();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else setTimeout(start, 0);
})();
