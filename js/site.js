/* fibersprung.com: small shared behavior.
   The menu, the header that hides on phones, the Talk to us button, and the live chat loader. */
(function () {
  "use strict";

  /* Live chat (tawk.to). The ID from the tawk.to widget code, as "property/widget"
     (the two parts of the embed address after embed.tawk.to/).
     Set: the Talk to us button goes and the widget loads. Empty: the button stands in for chat.
     The widget's color is not set here. tawk.to takes it from its dashboard
     (Chat Widget, Widget Appearance): set it to black, #000000. */
  var TAWK_ID = "6afe0c39ca4ab43cc757a9bd/1k7o5vg9c";

  var root = document.documentElement;
  var header = document.querySelector(".site-header");
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("site-nav");
  var talk = document.querySelector("[data-talk]");
  var narrow = window.matchMedia("(max-width: 1023px)");

  /* Mobile menu: a plain disclosure. Escape closes it and returns focus. */
  var menuIsOpen = function () { return !!btn && btn.getAttribute("aria-expanded") === "true"; };
  var setMenu = function (open) {
    nav.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Close menu" : "Menu");
  };
  if (btn && nav) {
    btn.addEventListener("click", function () { setMenu(!menuIsOpen()); });
    window.matchMedia("(min-width: 1024px)").addEventListener("change", function () { setMenu(false); });
  }

  /* Talk to us: a button that opens the phones and the email in a small panel.
     Escape or Close shuts it and returns focus to the button. A press outside shuts it. */
  var talkBtn = null;
  var talkPanel = null;
  var talkIsOpen = function () { return !!talkPanel && !talkPanel.hidden; };
  var setTalk = function (open, refocus) {
    talkPanel.hidden = !open;
    talkBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) { talk.classList.remove("is-away"); talkPanel.focus(); }
    else if (refocus) { talkBtn.focus(); }
  };
  if (talk && TAWK_ID) {
    talk.remove();
    talk = null;
  } else if (talk) {
    talkBtn = talk.querySelector(".talk__btn");
    talkPanel = talk.querySelector(".talk__panel");
    talkBtn.addEventListener("click", function () { setTalk(!talkIsOpen(), false); });
    talk.querySelector(".talk__close").addEventListener("click", function () { setTalk(false, true); });
    document.addEventListener("pointerdown", function (e) {
      if (talkIsOpen() && !talk.contains(e.target)) { setTalk(false, false); }
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") { return; }
    if (talkIsOpen()) { setTalk(false, true); }
    else if (menuIsOpen()) { setMenu(false); btn.focus(); }
  });

  /* On scroll, once per frame:
     1. Under 1024 px the header slides away on the way down and returns on the way up.
        It stays while the menu is open, and until its own height has scrolled off.
     2. The Talk to us button steps aside while it would sit on a form's send button. */
  var sends = document.querySelectorAll('form button[type="submit"]');
  var lastY = Math.max(0, window.scrollY);
  var queued = false;
  var showHeader = function (show) { root.classList.toggle("header-hidden", !show); };
  var meets = function (a, b) {
    var gap = 12;
    return b.width > 0 && a.left - gap < b.right && a.right + gap > b.left && a.top - gap < b.bottom && a.bottom + gap > b.top;
  };
  var onFrame = function () {
    queued = false;
    var y = Math.max(0, window.scrollY);
    if (header) {
      if (!narrow.matches || menuIsOpen() || y < header.offsetHeight) { showHeader(true); }
      else if (y > lastY + 4) { showHeader(false); }
      else if (y < lastY - 4) { showHeader(true); }
    }
    if (Math.abs(y - lastY) > 4) { lastY = y; }
    if (talkBtn && sends.length && !talkIsOpen()) {
      var box = talkBtn.getBoundingClientRect();
      var away = false;
      sends.forEach(function (send) { if (meets(box, send.getBoundingClientRect())) { away = true; } });
      talk.classList.toggle("is-away", away);
    }
  };
  var queue = function () {
    if (!queued) { queued = true; window.requestAnimationFrame(onFrame); }
  };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue, { passive: true });
  if (header) { header.addEventListener("focusin", function () { showHeader(true); }); }
  queue();

  /* Live chat. The widget loads once the page has finished loading and the browser is idle,
     or on the first scroll, tap or key press if that comes first. Never during page load. */
  if (TAWK_ID) {
    /* The "Start a live chat" rows stay hidden until chat is connected. */
    document.querySelectorAll("[data-chat-row]").forEach(function (el) { el.hidden = false; });
    var loaded = false;
    var load = function () {
      if (loaded) { return; }
      loaded = true;
      window.Tawk_API = window.Tawk_API || {};
      window.Tawk_LoadStart = new Date();
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://embed.tawk.to/" + TAWK_ID;
      s.charset = "UTF-8";
      s.setAttribute("crossorigin", "*");
      document.head.appendChild(s);
    };
    ["scroll", "pointerdown", "keydown"].forEach(function (type) {
      window.addEventListener(type, load, { once: true, passive: true });
    });
    var whenIdle = function () {
      if (window.requestIdleCallback) { window.requestIdleCallback(load, { timeout: 3000 }); }
      else { window.setTimeout(load, 1); }
    };
    if (document.readyState === "complete") { whenIdle(); }
    else { window.addEventListener("load", whenIdle, { once: true }); }
    document.querySelectorAll("[data-chat]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        load();
        var tries = 0;
        var open = function () {
          if (window.Tawk_API && typeof window.Tawk_API.maximize === "function") { window.Tawk_API.maximize(); }
          else if (tries++ < 40) { window.setTimeout(open, 150); }
        };
        open();
      });
    });
  }
})();

/* Motion (Nov 29): scroll reveals and count-up numbers. Runs only when the visitor allows motion.
   Elements on screen at load are left alone, so nothing flashes and LCP is untouched. */
(function () {
  if (!("IntersectionObserver" in window)) { return; }
  if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) { return; }
  var main = document.getElementById("main");
  if (!main) { return; }
  var sel = [".section:not(.hero):not(.layers) .rule-head",
             ".section:not(.hero):not(.layers) .lede",
             ".section:not(.hero):not(.layers) figure:not(.bendart)",
             ".ledger__row", ".range__list > li", ".fcard", ".tcard", ".compare table",
             ".sheet__price", ".field__item"].join(",");
  var els = [].slice.call(main.querySelectorAll(sel)).filter(function (el) {
    return !el.closest(".hero, .layers, .who, .talk, [data-reveal-skip]");
  });
  var vh = window.innerHeight;
  var groups = new Map();
  els.forEach(function (el) {
    var r = el.getBoundingClientRect();
    if (r.top < vh && r.bottom > 0) { return; }
    var list = groups.get(el.parentNode) || [];
    list.push(el); groups.set(el.parentNode, list);
    el.setAttribute("data-reveal", "");
  });
  groups.forEach(function (list) {
    list.forEach(function (el, i) { el.style.setProperty("--d", Math.min(i * 0.08, 0.4) + "s"); });
  });
  document.documentElement.classList.add("motion");

  function countUp(el) {
    var m = /^(\D*)([\d,]+)(.*)$/.exec(el.textContent);
    if (!m) { return; }
    var end = parseInt(m[2].replace(/,/g, ""), 10), comma = m[2].indexOf(",") > -1, t0 = null;
    if (!end) { return; }
    el.setAttribute("aria-label", el.textContent);
    function fmt(n) { var s = String(n); return comma ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : s; }
    function step(now) {
      if (t0 === null) { t0 = now; }
      var p = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - p, 3);
      el.textContent = m[1] + fmt(Math.round(end * e)) + m[3];
      if (p < 1) { requestAnimationFrame(step); } else { el.removeAttribute("aria-label"); }
    }
    el.textContent = m[1] + fmt(0) + m[3];
    requestAnimationFrame(step);
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) { return; }
      var el = en.target;
      el.classList.add("is-in");
      el.querySelectorAll(".ledger__num").forEach(countUp);
      io.unobserve(el);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  main.querySelectorAll("[data-reveal]").forEach(function (el) { io.observe(el); });
})();

/* X-ray floor (Nov 29): a lens that follows the mouse, or a split line to drag on touch screens.
   The lens eases toward the pointer; the range input drives it from the keyboard. */
(function () {
  var fig = document.querySelector(".xray");
  if (!fig) { return; }
  var stage = fig.querySelector(".xray__stage"), range = fig.querySelector(".xray__range");
  var lens = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var calm = !window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
  var x = 62, y = 60, tx = 62, ty = 60, raf = 0;
  fig.classList.add("is-live");
  if (!lens) { fig.classList.add("is-split"); x = tx = 50; range.value = 50; }
  function paint() { fig.style.setProperty("--x", x.toFixed(2) + "%"); fig.style.setProperty("--y", y.toFixed(2) + "%"); }
  function tick() {
    raf = 0;
    var k = calm ? 1 : 0.18;
    x += (tx - x) * k; y += (ty - y) * k;
    paint();
    if (Math.abs(tx - x) > 0.05 || Math.abs(ty - y) > 0.05) { raf = requestAnimationFrame(tick); }
  }
  function go(nx, ny) { tx = Math.max(0, Math.min(100, nx)); if (ny !== undefined) { ty = Math.max(0, Math.min(100, ny)); } if (!raf) { raf = requestAnimationFrame(tick); } }
  function at(e) { var r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]; }
  paint();
  if (lens) {
    stage.addEventListener("pointermove", function (e) { var p = at(e); go(p[0], p[1]); });
    stage.addEventListener("pointerleave", function () { go(62, 60); });
  } else {
    var dragging = false, sx = 0, sy = 0, decided = false;
    stage.addEventListener("pointerdown", function (e) { dragging = true; decided = false; sx = e.clientX; sy = e.clientY; });
    stage.addEventListener("pointermove", function (e) {
      if (!dragging) { return; }
      if (!decided) {
        var dx = Math.abs(e.clientX - sx), dy = Math.abs(e.clientY - sy);
        if (dx < 6 && dy < 6) { return; }
        decided = true; if (dy > dx) { dragging = false; return; }
      }
      go(at(e)[0]); range.value = Math.round(tx);
    });
    ["pointerup", "pointercancel"].forEach(function (t) { stage.addEventListener(t, function () { dragging = false; }); });
    stage.addEventListener("click", function (e) { go(at(e)[0]); range.value = Math.round(tx); });
  }
  range.addEventListener("input", function () { go(+range.value, lens ? 55 : undefined); });
  if (!calm && "IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) { return; }
      seen.disconnect();
      x = lens ? 22 : 15; paint(); go(lens ? 62 : 50, lens ? 60 : undefined);
    }, { threshold: 0.5 });
    seen.observe(stage);
  }
})();
/* Nov 29: Choose your floor. On desktop the large photo shows the row you point at or tab to; while the
   pointer is elsewhere, it follows the row passing the middle of the screen as you scroll. */
(function () {
  var view = document.querySelector(".range__view");
  if (!view) { return; }
  var rows = [].slice.call(document.querySelectorAll(".range [data-view]"));
  var shots = [].slice.call(view.querySelectorAll("[data-shot]"));
  var chip = view.querySelector(".range__chip"), cap = view.querySelector(".range__cap");
  var lists = document.querySelector(".range__lists"), hovering = false, current = null;
  function set(row) {
    if (row === current) { return; }
    current = row;
    rows.forEach(function (r) { r.classList.toggle("is-active", r === row); });
    shots.forEach(function (s) {
      var on = s.getAttribute("data-shot") === row.getAttribute("data-view");
      s.classList.toggle("is-on", on);
      if (on) { cap.textContent = s.getAttribute("data-cap"); }
    });
    chip.textContent = row.getAttribute("data-name");
  }
  rows.forEach(function (r) {
    r.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { set(r); } });
    r.addEventListener("focusin", function () { set(r); });
  });
  lists.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { hovering = true; } });
  lists.addEventListener("pointerleave", function () { hovering = false; });
  set(rows[0]);
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (en) {
      if (hovering) { return; }
      en.forEach(function (e) { if (e.isIntersecting) { set(e.target); } });
    }, { rootMargin: "-48% 0px -51% 0px" });
    rows.forEach(function (r) { io.observe(r); });
  }
})();
/* Nov 29: Products photo galleries. Thumbnails swap the large photo; the hidden photos stay out of the
   accessibility tree. */
(function () {
  [].forEach.call(document.querySelectorAll("[data-gallery]"), function (g) {
    var shots = g.querySelectorAll(".gal__shot"), thumbs = g.querySelectorAll(".gal__thumb");
    [].forEach.call(thumbs, function (t, i) {
      t.addEventListener("click", function () {
        [].forEach.call(shots, function (s, j) {
          s.classList.toggle("is-on", i === j);
          if (i === j) { s.removeAttribute("aria-hidden"); } else { s.setAttribute("aria-hidden", "true"); }
        });
        [].forEach.call(thumbs, function (u, j) { u.setAttribute("aria-pressed", i === j ? "true" : "false"); });
      });
    });
  });
})();
/* Nov 29: a 1 / 3 counter on each gallery's large image, kept in step with the thumbnails. */
(function () {
  [].forEach.call(document.querySelectorAll("[data-gallery]"), function (g) {
    var thumbs = g.querySelectorAll(".gal__thumb"), stage = g.querySelector(".gal__stage");
    if (thumbs.length < 2 || !stage) { return; }
    var c = document.createElement("span");
    c.className = "gal__count"; c.setAttribute("aria-hidden", "true");
    c.textContent = "1 / " + thumbs.length;
    stage.appendChild(c);
    [].forEach.call(thumbs, function (t, i) {
      t.addEventListener("click", function () { c.textContent = (i + 1) + " / " + thumbs.length; });
    });
  });
})();
