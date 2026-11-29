/* 首页：目录计数、滚动揭示、章节导航高亮、三个问题切换。 */
(function () {
  "use strict";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 目录计数 */
  var M = window.__MANIFEST__;
  if (M && M.chapters) {
    var total = M.total != null ? M.total : M.chapters.reduce(function (n, c) { return n + c.figures.length; }, 0);
    document.querySelectorAll("[data-total]").forEach(function (el) { el.textContent = String(total); });
    var counts = Object.create(null);
    M.chapters.forEach(function (c) { counts[c.id] = c.figures.length; });
    document.querySelectorAll("[data-count]").forEach(function (el) {
      var n = counts[el.getAttribute("data-count")];
      if (n != null) el.textContent = String(n);
    });
  }

  /* 滚动揭示：JS 失效时内容始终可见 */
  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if (reduced || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else {
    document.body.classList.add("reveal-armed");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
    setTimeout(function () { reveals.forEach(function (el) { el.classList.add("in"); }); }, 1800);
  }

  /* 顶栏当前章节 */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll("[data-nav] a[href^='#']"));
  var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    var navIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = "#" + entry.target.id;
        navLinks.forEach(function (a) { a.classList.toggle("is-current", a.getAttribute("href") === id); });
      });
    }, { rootMargin: "-32% 0px -58% 0px" });
    sections.forEach(function (s) { navIo.observe(s); });
  }

  /* 三个问题：可点、可键盘切换 */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".q-tab"));
  var panel = document.getElementById("q-panel");
  if (tabs.length && panel) {
    var frame = document.getElementById("q-frame");
    var image = document.getElementById("q-image");
    var countEl = document.getElementById("q-count");
    var metaEl = document.getElementById("q-meta");
    var titleEl = document.getElementById("q-title");
    var descEl = document.getElementById("q-desc");
    var linkEl = document.getElementById("q-link");
    var paramsEl = document.getElementById("q-params");
    var progressEl = document.getElementById("q-progress");
    var swapToken = 0;
    var swapTimer = 0;

    function setImage(src, alt) {
      if (!frame || !image) return;
      if (reduced) {
        image.src = src;
        image.alt = alt;
        frame.classList.remove("is-swapping");
        return;
      }
      var token = ++swapToken;
      frame.classList.add("is-swapping");
      clearTimeout(swapTimer);
      var loader = new Image();
      var finish = function () {
        if (token !== swapToken) return;
        image.src = src;
        image.alt = alt;
        requestAnimationFrame(function () { frame.classList.remove("is-swapping"); });
      };
      loader.onload = finish;
      loader.onerror = finish;
      loader.src = src;
      swapTimer = setTimeout(finish, 700);
    }

    function activate(index, moveFocus) {
      var tab = tabs[index];
      if (!tab) return;
      tabs.forEach(function (t, i) {
        var active = i === index;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
        t.tabIndex = active ? 0 : -1;
      });
      panel.setAttribute("aria-labelledby", tab.id);
      if (countEl) countEl.textContent = "Q.0" + (index + 1) + " / 0" + tabs.length;
      if (metaEl) metaEl.textContent = tab.dataset.meta || "";
      if (titleEl) titleEl.textContent = tab.dataset.title || "";
      if (descEl) descEl.textContent = tab.dataset.desc || "";
      if (linkEl && tab.dataset.href) linkEl.href = tab.dataset.href;
      if (paramsEl) {
        paramsEl.replaceChildren();
        (tab.dataset.params || "").split("|").filter(Boolean).forEach(function (name) {
          var span = document.createElement("span");
          span.textContent = name;
          paramsEl.appendChild(span);
        });
      }
      if (progressEl) progressEl.style.width = (((index + 1) / tabs.length) * 100).toFixed(3) + "%";
      setImage(tab.dataset.src, tab.dataset.alt || tab.dataset.title || "");
      if (moveFocus) tab.focus();
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () { activate(index, false); });
      tab.addEventListener("keydown", function (event) {
        var next = -1;
        if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % tabs.length;
        else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        else return;
        event.preventDefault();
        activate(next, true);
      });
    });
  }
})();
