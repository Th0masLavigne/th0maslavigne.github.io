/* =====================================================================
   Meca-widgets — CORE (load this file first)
   ---------------------------------------------------------------------
   How it works
   • In a .qmd page, write an empty (or captioned) div:

         ::: {.meca widget="contraintes-2d"}
         Optional caption in Markdown, shown under the figure.
         :::

     Pandoc turns `widget="…"` into `data-widget="…"`. Every other
     attribute (e.g. `facette="oui"`) is passed to the widget as an option.
   • Each widget lives in its own file (mw-<name>.js) and registers itself
     with   MW.register("name", function (root, opts, U) { … }).
   • This file only provides helpers (U) and starts the widgets once the
     page is loaded.

   Helpers (U):
     U.h(tag, attrs, children)       → HTML element
     U.s(tag, attrs, parent)         → SVG element
     U.fm("σ_xx + \\vec{T}")         → HTML string for math-like text
     U.svgText(parent, x, y, "σ_xx") → SVG label with subscripts
     U.matrix(rows, cols, opts)      → animated matrix (see below)
     U.drag(handle, svg, onMove)     → pointer drag in SVG coordinates
     U.tween(ms, onStep, onEnd)      → small animation helper
     U.arrow(parent, cls, color)     → SVG arrow with .set(x1,y1,x2,y2)
     U.frame(root, title, hint)      → standard widget frame
   ===================================================================== */
(function () {
  "use strict";

  const registry = {};
  const MW = (window.MW = window.MW || {});
  MW.register = function (name, fn) { registry[name] = fn; };

  const SVGNS = "http://www.w3.org/2000/svg";
  const U = (MW.U = {});

  /* ---------- DOM helpers ---------- */
  U.h = function (tag, attrs, children) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === "html") e.innerHTML = attrs[k];
      else if (k === "text") e.textContent = attrs[k];
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    }
    if (children) (Array.isArray(children) ? children : [children]).forEach(function (c) {
      if (c == null) return;
      e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return e;
  };
  U.s = function (tag, attrs, parent) {
    const e = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  U.attr = function (root, name, dflt) {
    const v = root.getAttribute("data-" + name) ?? root.getAttribute(name);
    return v === null || v === undefined ? dflt : v;
  };
  U.yes = function (v) { return v === true || v === "oui" || v === "true" || v === "yes" || v === "1"; };

  /* ---------- math-like text ----------
     "σ_xx", "σ_{I}", "λ_x^2", "\vec{T}", "\tens{σ}", "\frac{a}{b}"  */
  const LETTER = "A-Za-zα-ωΑ-Ωϕφψℓ∂";
  const RE_SUB1 = new RegExp("([" + LETTER + "])_\\{([^}]*)\\}", "g");
  const RE_SUB2 = new RegExp("([" + LETTER + "])_([A-Za-z0-9ℓ]+)", "g");
  // radical drawn as a small SVG + a bar over the radicand (independent of the font)
  const RAD = '<svg viewBox="0 0 12 24" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M0.5 14 L3.5 12 L7 23 L11 1 L12 1" fill="none" stroke="currentColor" stroke-width="1.3" vector-effect="non-scaling-stroke"/></svg>';
  function inner(str) {
    let s = String(str);
    // 1) \vec{…}, \tens{…}
    s = s.replace(/\\(vec|tens)\{([^{}]*)\}(?:_\{([^}]*)\}|_([A-Za-z0-9ℓ]+))?/g, function (_, kind, a, s1, s2) {
      const sub = s1 || s2;
      const body = /^[A-Za-zα-ωΑ-Ω]$/.test(a) ? "<i>" + a + "</i>" : inner(a);
      return '<span class="mw-' + kind + '">' + body + "</span>" + (sub ? "<sub>" + sub + "</sub>" : "");
    });
    // 2) \sqrt{…}
    s = s.replace(/\\sqrt\{([^{}]*)\}/g, function (_, a) {
      return '<span class="mw-sqrt">' + RAD + '<span class="mw-rad">' + inner(a) + "</span></span>";
    });
    // 3) indices and exponents
    s = s.replace(RE_SUB1, "<i>$1</i><sub>$2</sub>");
    s = s.replace(RE_SUB2, "<i>$1</i><sub>$2</sub>");
    s = s.replace(/\^\{([^}]*)\}/g, "<sup>$1</sup>");
    s = s.replace(/\^([0-9A-Za-z−\-]+)/g, "<sup>$1</sup>");
    // 4) \frac{…}{…} (its two parts are already converted)
    s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, function (_, a, b) {
      return '<span class="mw-frac"><span>' + a + "</span><span>" + b + "</span></span>";
    });
    return s;
  }
  U.fm = function (str) { return '<span class="mw-m">' + inner(str) + "</span>"; };

  /* SVG label: "σ_xx", "T", with optional vector arrow (vec: true) */
  U.svgText = function (parent, x, y, str, opts) {
    opts = opts || {};
    const t = U.s("text", { x: x, y: y, "text-anchor": opts.anchor || "middle", "dominant-baseline": "middle", class: opts.cls || "" }, parent);
    if (opts.color) t.style.fill = opts.color;
    U.setSvgText(t, str);
    if (opts.vec) {
      const a = U.s("path", { class: "vecmark", fill: "none", "stroke-width": 1.2 }, parent);
      a.style.stroke = opts.color || "var(--mw-ink)";
      t._vec = a;
      U.placeVecMark(t);
    }
    return t;
  };
  U.setSvgText = function (t, str) {
    while (t.firstChild) t.removeChild(t.firstChild);
    const parts = String(str).split(/(_\{[^}]*\}|_[A-Za-z0-9]+|\^[0-9]+)/);
    parts.forEach(function (p) {
      if (!p) return;
      if (p[0] === "_") {
        const sub = p[1] === "{" ? p.slice(2, -1) : p.slice(1);
        U.s("tspan", { "baseline-shift": "sub", "font-size": "70%", "font-style": "normal" }, t).textContent = sub;
        U.s("tspan", { "font-size": "1" }, t).textContent = " ";
      } else if (p[0] === "^") {
        U.s("tspan", { "baseline-shift": "super", "font-size": "70%" }, t).textContent = p.slice(1);
      } else {
        // single letters (variables) in italics, words and symbols upright
        p.split(/([A-Za-zα-ωΑ-Ωℓ]+)/).forEach(function (q) {
          if (!q) return;
          const it = /^[A-Za-zα-ωΑ-Ωℓ]$/.test(q);
          U.s("tspan", { "font-style": it ? "italic" : "normal" }, t).textContent = q;
        });
      }
    });
    if (t._vec) U.placeVecMark(t);
  };
  U.placeVecMark = function (t) {
    if (!t._vec) return;
    let b;
    try { b = t.getBBox(); } catch (e) { return; }
    if (!b || !b.width) { pendingVec(t); return; }
    let first = b.width;
    try { if (t.firstChild && t.firstChild.getComputedTextLength) first = t.firstChild.getComputedTextLength(); } catch (e) { /* keep bbox */ }
    const x1 = b.x + 1, x2 = b.x + Math.max(first, 7), y = b.y - 1;
    t._vec.setAttribute("d", "M" + x1 + "," + y + " L" + x2 + "," + y + " M" + (x2 - 3) + "," + (y - 2.5) + " L" + x2 + "," + y + " L" + (x2 - 3) + "," + (y + 2.5));
  };
  /* labels inside a hidden block (collapsed callout, tab…) cannot be measured:
     place their arrow mark when the drawing becomes visible */
  const pending = new Set();
  let observer = null;
  function pendingVec(t) {
    pending.add(t);
    const svg = t.ownerSVGElement;
    if (!svg || !("IntersectionObserver" in window)) return;
    if (!observer) observer = new IntersectionObserver(function (entries) {
      if (!entries.some(function (e) { return e.isIntersecting; })) return;
      const list = Array.from(pending); pending.clear();
      list.forEach(function (x) { U.placeVecMark(x); });
    });
    if (!svg._mwObserved) { svg._mwObserved = true; observer.observe(svg); }
  }
  U.moveSvgText = function (t, x, y) {
    t.setAttribute("x", x); t.setAttribute("y", y);
    if (t._vec) U.placeVecMark(t);
  };

  /* ---------- arrows in SVG ---------- */
  U.defs = function (svg) {
    if (svg._defs) return svg._defs;
    const d = U.s("defs", null, svg);
    const pat = U.s("pattern", { id: "mw-hatch", width: 7, height: 7, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, d);
    U.s("line", { x1: 0, y1: 0, x2: 0, y2: 7, class: "hatch-line" }, pat);
    svg._defs = d;
    return d;
  };
  /* An arrow = line + filled head; .set(x1,y1,x2,y2) ; .color(c) ; .hide() */
  U.arrow = function (parent, cls, color) {
    const g = U.s("g", { class: "mw-arrow" }, parent);
    const line = U.s("path", { class: "arrow " + (cls || "") }, g);
    const head = U.s("path", {}, g);
    const api = {
      g: g, line: line, head: head,
      color: function (c) { line.style.stroke = c; head.style.fill = c; return api; },
      set: function (x1, y1, x2, y2, opts) {
        const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
        if (L < 2) { g.style.display = "none"; return api; }
        g.style.display = "";
        const hs = Math.min((opts && opts.head) || 10, L * 0.6), ux = dx / L, uy = dy / L;
        const bx = x2 - ux * hs, by = y2 - uy * hs;
        line.setAttribute("d", "M" + x1 + "," + y1 + " L" + bx + "," + by);
        const w = hs * 0.45;
        head.setAttribute("d", "M" + x2 + "," + y2 + " L" + (bx - uy * w) + "," + (by + ux * w) + " L" + (bx + uy * w) + "," + (by - ux * w) + " Z");
        return api;
      },
      hide: function () { g.style.display = "none"; return api; },
      show: function (v) { g.style.display = v === false ? "none" : ""; return api; }
    };
    if (color) api.color(color);
    return api;
  };

  /* Draggable round handle (big invisible hit area + visible dot) */
  U.handle = function (parent, color) {
    const g = U.s("g", { class: "handle", tabindex: 0 }, parent);
    U.s("circle", { r: 16, class: "hit" }, g);
    const dot = U.s("circle", { r: 6, class: "dot" }, g);
    dot.style.fill = color || "var(--mw-hl)";
    const api = {
      g: g,
      at: function (x, y) { g.setAttribute("transform", "translate(" + x + "," + y + ")"); api.x = x; api.y = y; return api; },
      ring: function () { const r = U.s("circle", { r: 8, class: "hint-ring" }, g); setTimeout(function () { r.remove(); }, 9000); return api; }
    };
    return api;
  };

  /* Pointer drag: onMove(p, evt) with p = {x, y} in SVG user coordinates */
  U.svgPoint = function (svg, evt) {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    const m = svg.getScreenCTM();
    return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
  };
  U.drag = function (el, svg, onMove, onStart, onEnd) {
    el.style.touchAction = "none";
    el.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      if (onStart) onStart(U.svgPoint(svg, e), e);
      const move = function (ev) { onMove(U.svgPoint(svg, ev), ev); };
      const up = function (ev) {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
        if (onEnd) onEnd(U.svgPoint(svg, ev), ev);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    });
  };

  /* ---------- animation ---------- */
  U.ease = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  U.tween = function (ms, step, done, linear) {   // linear = true: no easing (e.g. a time axis)
    const t0 = performance.now();
    let stop = false;
    function f(now) {
      if (stop) return;
      const t = Math.min(1, (now - t0) / ms);
      step(linear ? t : U.ease(t));
      if (t < 1) requestAnimationFrame(f); else if (done) done();
    }
    requestAnimationFrame(f);
    return { cancel: function () { stop = true; } };
  };
  U.wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  U.reduceMotion = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };

  /* Fly a small label from one element to another (inside container `box`) */
  U.fly = function (box, fromEl, toEl, html, color, ms) {
    ms = ms || 700;
    return new Promise(function (resolve) {
      if (U.reduceMotion()) { resolve(); return; }
      const rb = box.getBoundingClientRect(), r1 = fromEl.getBoundingClientRect(), r2 = toEl.getBoundingClientRect();
      const f = U.h("div", { class: "mw-fly", html: html });
      if (color) f.style.color = color;
      box.appendChild(f);
      const w = f.offsetWidth, hh = f.offsetHeight;
      const x1 = r1.left - rb.left + r1.width / 2 - w / 2, y1 = r1.top - rb.top + r1.height / 2 - hh / 2;
      const x2 = r2.left - rb.left + r2.width / 2 - w / 2, y2 = r2.top - rb.top + r2.height / 2 - hh / 2;
      f.style.left = x1 + "px"; f.style.top = y1 + "px";
      f.getBoundingClientRect();
      f.style.transform = "translate(" + (x2 - x1) + "px," + (y2 - y1) + "px)";
      setTimeout(function () { f.style.opacity = "0"; }, ms - 120);
      setTimeout(function () { f.remove(); resolve(); }, ms + 150);
    });
  };

  /* ---------- animated matrix ----------
     const M = U.matrix(2, 2, {label: "\\tens{σ}", small: false, paren: false});
     M.set(i, j, {html: U.fm("σ_xx"), state: "pos", badge: "> 0", title: "…"});
     M.cell(i, j) → element ; M.el → whole block (label + matrix)        */
  U.matrix = function (rows, cols, opts) {
    opts = opts || {};
    const wrap = U.h("span", { class: "mw-eq" });
    if (opts.label) {
      wrap.appendChild(U.h("span", { class: "mw-matlabel", html: U.fm(opts.label) }));
      wrap.appendChild(U.h("span", { class: "mw-op", text: "=" }));
    }
    if (opts.prefix) wrap.appendChild(U.h("span", { class: "mw-matlabel", html: opts.prefix }));
    const grid = U.h("span", { class: "mw-mat" + (opts.small ? " small" : "") + (opts.paren ? " paren" : "") });
    grid.style.gridTemplateColumns = "repeat(" + cols + ", auto)";
    wrap.appendChild(grid);
    const cells = [];
    for (let i = 0; i < rows; i++) {
      cells.push([]);
      for (let j = 0; j < cols; j++) {
        const c = U.h("span", { class: "mw-cell", "data-state": "zero" });
        const main = U.h("span", { class: "mw-cmain", html: "0" });
        const badge = U.h("span", { class: "mw-badge" });
        c.appendChild(main); c.appendChild(badge);
        c._main = main; c._badge = badge; c._html = "0";
        grid.appendChild(c);
        cells[i].push(c);
      }
    }
    return {
      el: wrap, grid: grid, cells: cells,
      cell: function (i, j) { return cells[i][j]; },
      set: function (i, j, o) {
        const c = cells[i][j];
        if (o.html !== undefined && o.html !== c._html) {
          c._main.innerHTML = o.html; c._html = o.html;
          if (!o.quiet) { c.classList.remove("flip"); void c.offsetWidth; c.classList.add("flip"); }
        }
        if (o.state !== undefined) c.setAttribute("data-state", o.state);
        if (o.badge !== undefined) c._badge.textContent = o.badge;
        if (o.title !== undefined) c.title = o.title;
      },
      pulse: function (i, j) { const c = cells[i][j]; c.classList.remove("pulse"); void c.offsetWidth; c.classList.add("pulse"); }
    };
  };

  /* Column vector = matrix with one column */
  U.column = function (n, opts) { return U.matrix(n, 1, Object.assign({ small: true, paren: true }, opts || {})); };

  /* ---------- standard frame ----------
     returns {box, body, draw, panel, foot, status, toast, svg(viewBox)} */
  U.frame = function (root, title, hint) {
    const caption = Array.prototype.slice.call(root.childNodes);
    root.innerHTML = "";
    root.classList.add("mw");
    const head = U.h("div", { class: "mw-head" }, [
      U.h("span", { class: "mw-title", html: title }),
      hint ? U.h("span", { class: "mw-hint", html: hint }) : null
    ]);
    const body = U.h("div", { class: "mw-body" });
    const draw = U.h("div", { class: "mw-draw" });
    const panel = U.h("div", { class: "mw-panel" });
    const foot = U.h("div", { class: "mw-foot" });
    body.appendChild(draw); body.appendChild(panel);
    root.appendChild(head); root.appendChild(body); root.appendChild(foot);
    root.style.position = "relative";
    const cap = U.h("div", { class: "mw-caption" });
    caption.forEach(function (n) { if (!(n.classList && n.classList.contains("mw-noscript"))) cap.appendChild(n); });
    if (cap.textContent.trim()) root.appendChild(cap);
    const F = { box: root, head: head, body: body, draw: draw, panel: panel, foot: foot };
    F.svg = function (w, h) {
      const svg = U.s("svg", { viewBox: "0 0 " + w + " " + h, role: "img" }, draw);
      U.defs(svg);
      return svg;
    };
    F.status = function (parent) { const st = U.h("div", { class: "mw-status" }); (parent || panel).appendChild(st); return st; };
    F.toast = function (parent) {
      const t = U.h("div", { class: "mw-toast" });
      (parent || panel).appendChild(t);
      let timer = null;
      return function (html, ms) {
        t.innerHTML = html; t.classList.add("show");
        clearTimeout(timer);
        timer = setTimeout(function () { t.classList.remove("show"); }, ms || 4000);
      };
    };
    F.buttons = function (parent, list) {
      const row = U.h("div", { class: "mw-btns" });
      list.forEach(function (b) {
        const e = U.h("button", { class: "mw-btn", type: "button", html: b.label, title: b.title || "" });
        e.addEventListener("click", function () { b.click(e); });
        b.el = e; row.appendChild(e);
      });
      (parent || foot).appendChild(row);
      return row;
    };
    return F;
  };

  /* Display helpers for a scalar component (no numbers shown!)
     state(v, kind): kind "normal" → pos/neg, "shear" → shear, otherwise "on" */
  U.EPS = 0.04;
  U.isZero = function (v, eps) { return Math.abs(v) < (eps || U.EPS); };
  U.signBadge = function (v) { return v > 0 ? "> 0" : "< 0"; };

  /* ---------- French typography ----------
     On French pages (<html lang="fr">), the texts written by the widgets get
     non-breaking spaces before : ; ? ! » and after «, so that a line never
     starts with a punctuation mark. Normal spaces can be used in the code.  */
  const FRENCH = /^fr/i.test(document.documentElement.lang || "");
  function frenchText(node) {
    if (node.nodeType === 3) {
      const v = node.nodeValue;
      const w = v.replace(/ ([:»])/g, "\u00A0$1").replace(/ ([;?!])/g, "\u202F$1").replace(/« /g, "«\u00A0");
      if (w !== v) node.nodeValue = w;
    } else if (node.nodeType === 1) {
      for (let c = node.firstChild; c; c = c.nextSibling) frenchText(c);
    }
  }
  U.frenchTypo = function (root) {
    if (!FRENCH || !("MutationObserver" in window)) return;
    frenchText(root);
    new MutationObserver(function (records) {
      records.forEach(function (r) {
        if (r.type === "characterData") frenchText(r.target);
        else r.addedNodes.forEach(frenchText);
      });
    }).observe(root, { subtree: true, childList: true, characterData: true });
  };

  /* ---------- start ---------- */
  function start() {
    document.querySelectorAll("div.meca").forEach(function (root) {
      if (root._mwDone) return;
      const name = U.attr(root, "widget", "");
      const fn = registry[name];
      if (!fn) {
        root.insertAdjacentHTML("afterbegin", '<p class="mw-noscript">Figure interactive « ' + name + " » introuvable.</p>");
        return;
      }
      root._mwDone = true;
      const opts = {};
      Array.prototype.forEach.call(root.attributes, function (a) { opts[a.name.replace(/^data-/, "")] = a.value; });
      try { fn(root, opts, U); U.frenchTypo(root); } catch (err) {
        console.error("[meca-widgets] " + name, err);
        root.insertAdjacentHTML("beforeend", '<p class="mw-noscript">Erreur dans la figure « ' + name + " ».</p>");
      }
    });
  }
  MW.start = start;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else setTimeout(start, 0);
})();
