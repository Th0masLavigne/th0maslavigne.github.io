// Course pages on phones. A formula written inline ($…$) is never broken by MathJax 3:
// when it is wider than its paragraph, the whole page became wider than the screen
// and slid sideways under the thumb. Such a formula gets its own horizontal scroll
// (class mw-math-large, see meca-widgets.css), like the tables. Checked again when
// the width of the window changes (rotation of the phone).
(function () {
  function check() {
    var main = document.getElementById("quarto-document-content");
    if (!main) return;
    main.querySelectorAll("mjx-container:not([display=true])").forEach(function (m) {
      m.classList.remove("mw-math-large");
      var box = m.parentElement;
      while (box && getComputedStyle(box).display === "inline") box = box.parentElement;
      if (box && m.getBoundingClientRect().width > box.clientWidth + 1) m.classList.add("mw-math-large");
    });
  }
  function start() {
    var mj = window.MathJax;
    if (!mj || !mj.startup || !mj.startup.promise) return setTimeout(start, 300);
    mj.startup.promise.then(check);
    var w = window.innerWidth, t;
    window.addEventListener("resize", function () {
      if (window.innerWidth === w) return;    // the address bar of the phone only changed the height
      w = window.innerWidth; clearTimeout(t); t = setTimeout(check, 200);
    });
  }
  start();
})();
