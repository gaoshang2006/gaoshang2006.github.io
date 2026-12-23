(function () {
  "use strict";

  var doc = document;
  var root = doc.documentElement;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var TITLES = {
    zh: "高尚（Liva）— 北京大学 · 理论与应用力学 / 机器人工程",
    en: "Gao Shang (Liva) — Peking University · Mechanics & Robotics"
  };

  /* ---------- 双语文案：原文存在内存里，切换时与 data-en 互换 ---------- */
  var originals = new Map();

  function collect(selector, read, write) {
    var nodes = doc.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (!originals.has(node)) originals.set(node, { read: read(node), write: write(node) });
    }
  }

  function applyLang(lang) {
    var keys = doc.querySelectorAll("[data-en]");
    for (var i = 0; i < keys.length; i++) {
      var el = keys[i];
      if (!originals.has(el)) originals.set(el, el.textContent);
      el.textContent = lang === "en" ? el.getAttribute("data-en") : originals.get(el);
    }

    var labels = doc.querySelectorAll("[data-en-label]");
    for (var j = 0; j < labels.length; j++) {
      var lab = labels[j];
      if (!originals.has(lab)) originals.set(lab, lab.getAttribute("aria-label") || "");
      lab.setAttribute("aria-label", lang === "en" ? lab.getAttribute("data-en-label") : originals.get(lab));
    }

    root.lang = lang === "en" ? "en" : "zh-CN";
    doc.title = TITLES[lang];
    root.dataset.siteLang = lang;

    var buttons = doc.querySelectorAll("[data-lang]");
    for (var k = 0; k < buttons.length; k++) {
      buttons[k].setAttribute("aria-pressed", buttons[k].dataset.lang === lang ? "true" : "false");
    }

    try { localStorage.setItem("lang", lang); } catch (err) { /* 隐私模式下不可用，不影响浏览 */ }
  }

  var stored = "zh";
  try { stored = localStorage.getItem("lang") || "zh"; } catch (err) { /* 忽略 */ }
  applyLang(stored === "en" ? "en" : "zh");

  doc.addEventListener("click", function (event) {
    var btn = event.target.closest ? event.target.closest("[data-lang]") : null;
    if (btn) applyLang(btn.dataset.lang);
  });

  /* ---------- 阅读进度 ---------- */
  var bar = doc.getElementById("progressBar");
  var ticking = false;
  function paintProgress() {
    var limit = doc.body.scrollHeight - window.innerHeight;
    var ratio = limit > 0 ? Math.min(1, Math.max(0, window.scrollY / limit)) : 0;
    bar.style.width = (ratio * 100).toFixed(2) + "%";
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(paintProgress); }
  }, { passive: true });
  paintProgress();

  /* ---------- 章节高亮 ---------- */
  var links = doc.querySelectorAll('.index a[href^="#"]');
  var bySection = new Map();
  for (var i = 0; i < links.length; i++) {
    var target = doc.querySelector(links[i].getAttribute("href"));
    if (target) bySection.set(target, links[i]);
  }
  if ("IntersectionObserver" in window && bySection.size) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = bySection.get(entry.target);
        if (!entry.isIntersecting) { if (link) link.removeAttribute("aria-current"); return; }
        for (var i = 0; i < links.length; i++) links[i].removeAttribute("aria-current");
        if (link) link.setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    bySection.forEach(function (_link, section) { spy.observe(section); });
  }

  /* ---------- 入场动画 ---------- */
  var revealables = doc.querySelectorAll(".project, .tier, .aside-note, .empty, .timeline li, .contact-card");
  for (var r = 0; r < revealables.length; r++) revealables[r].classList.add("reveal");

  if (reduced || !("IntersectionObserver" in window)) {
    doc.body.classList.add("no-motion");
  } else {
    var peek = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        peek.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    for (var q = 0; q < revealables.length; q++) peek.observe(revealables[q]);
  }

  /* ---------- 复制邮箱 ---------- */
  var copyBtn = doc.getElementById("copyMail");
  var copyState = doc.getElementById("copyState");
  var resetTimer;
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var address = (doc.getElementById("mail").textContent || "").trim();
      var say = function (text) {
        copyState.textContent = text;
        clearTimeout(resetTimer);
        resetTimer = setTimeout(function () { copyState.textContent = ""; }, 2600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(address).then(
          function () { say(root.dataset.siteLang === "en" ? "Copied ✓" : "已复制 ✓"); },
          function () { say(root.dataset.siteLang === "en" ? "Press Ctrl+C to copy manually: " + address : "复制失败，请手动选中：" + address); }
        );
      } else {
        say(root.dataset.siteLang === "en" ? "Copy manually: " + address : "浏览器不支持自动复制，请手动选中：" + address);
      }
    });
  }

  /* ---------- 页脚年份 ---------- */
  doc.getElementById("year").textContent = String(new Date().getFullYear());
})();
