/* 动画库的专题导航、搜索与预览。专题标识用于网址和预览索引，目录名用于动画文件链接。 */
(function () {
  "use strict";

  var M = window.__MANIFEST__;
  var THUMBS = window.__THUMBNAILS__ || {};
  var LOOPS = window.__PREVIEW_LOOPS__ || {};
  var updatedAt = window.__ANIMATION_UPDATES__ || {};
  var nameOrder = new Intl.Collator("zh-CN-u-co-pinyin", { numeric: true });
  var recentWindow = 7 * 24 * 60 * 60 * 1000;
  var body = document.body;
  var thumbBase = body.getAttribute("data-thumb-base") || "";
  var animBase = body.getAttribute("data-anim-base") || "动画/";
  var simpleLabels = body.hasAttribute("data-simple-catalogue-labels");
  var animationTarget = body.hasAttribute("data-desktop") ? "_self" : "_blank";

  var sideNav = document.getElementById("chapters");
  var entriesEl = document.getElementById("entries");
  var emptyEl = document.getElementById("empty");
  var topicsEl = document.getElementById("topics");
  var countEl = document.getElementById("count");
  var scopeEl = document.getElementById("scope");
  var titleEl = document.getElementById("module-title");
  var descEl = document.getElementById("module-desc");
  var hintEl = document.getElementById("hint");
  var form = document.getElementById("search");
  var qInput = document.getElementById("q");
  var sortSelect = document.getElementById("animation-sort");

  if (!M || !M.chapters || !M.chapters.length || !entriesEl) return;

  var chapters = Object.create(null);
  var tagIndex = Object.create(null);
  var catalog = [];
  var bookTopics = ["课本", "教师用书", "课标", "辅导书"];
  M.chapters.forEach(function (chapter) {
    chapters[chapter.id] = chapter;
    chapter.figures.forEach(function (item) {
      if (chapter.id === "others") {
        var name = item.title || item.file;
        var bookTopic = /教师用书/.test(name) ? "教师用书" :
          /课程标准|课标/.test(name) ? "课标" :
          /^物理(?:选择性)?必修/.test(name) ? "课本" : "辅导书";
        item.tags = (item.tags || []).filter(function (tag) { return bookTopics.indexOf(tag) === -1; });
        item.tags.unshift(bookTopic);
      }
      var timestamp = Date.parse(updatedAt[chapter.id + "/" + item.file]);
      var entry = { chapterId: chapter.id, chapterName: chapter.name, item: item, updated: timestamp || 0 };
      catalog.push(entry);
      (item.tags || []).forEach(function (tag) {
        if (!tagIndex[tag]) tagIndex[tag] = [];
        tagIndex[tag].push(entry);
      });
    });
  });

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function pad(n) { return String(n).padStart(2, "0"); }
  function animPath(entry) {
    var folder = chapters[entry.chapterId].folder;
    return animBase + encodeURIComponent(folder) + "/" + encodeURIComponent(entry.item.file);
  }
  function asset(path) {
    if (!path) return "";
    return thumbBase + path;
  }

  /* ── 章节导航 ── */
  if (sideNav) {
    M.chapters.forEach(function (chapter, i) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "chapter-tab";
      button.dataset.module = chapter.id;
      button.innerHTML = simpleLabels ? esc(chapter.name) :
        '<span class="chapter-no">' + pad(i + 1) + "</span>" +
        '<span class="chapter-name">' + esc(chapter.name) + "</span>" +
        '<span class="chapter-count">' + pad(chapter.figures.length) + "</span>";
      button.addEventListener("click", function () { navigate("", "", chapter.id, false); });
      sideNav.appendChild(button);
    });
  }
  var tabs = sideNav ? Array.prototype.slice.call(sideNav.querySelectorAll(".chapter-tab")) : [];

  function applyScrollTop() {
    var root = document.documentElement;
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    void root.offsetHeight;
    try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }
    catch (e) { window.scrollTo(0, 0); }
    root.scrollTop = 0;
    document.body.scrollTop = 0;
    root.style.scrollBehavior = prev;
  }
  function scrollToTop() {
    applyScrollTop();
    requestAnimationFrame(function () { if (window.scrollY > 0) applyScrollTop(); });
  }

  function navigate(key, value, moduleKey, replace) {
    var url = new URL(location.href);
    ["q", "tag", "topic"].forEach(function (p) { url.searchParams.delete(p); });
    if (key && value) url.searchParams.set(key, value);
    url.hash = moduleKey || (location.hash.slice(1) || M.chapters[0].id);
    if (url.href !== location.href) {
      if (replace) history.replaceState(null, "", url);
      else history.pushState(null, "", url);
    }
    render();
    if (!replace) scrollToTop();
  }

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (qInput) navigate("q", qInput.value.trim(), "", false);
    });
  }
  if (sortSelect) {
    sortSelect.addEventListener("change", function () {
      var url = new URL(location.href);
      if (sortSelect.value === "name") url.searchParams.set("sort", "name");
      else url.searchParams.delete("sort");
      if (url.href !== location.href) history.pushState(null, "", url);
      render();
    });
  }
  /* 边打边筛：输入停顿 360ms 后原地更新，不写历史 */
  if (qInput) {
    var typingTimer = null;
    qInput.addEventListener("input", function () {
      clearTimeout(typingTimer);
      typingTimer = setTimeout(function () {
        navigate("q", qInput.value.trim(), "", true);
      }, 360);
    });
  }
  if (entriesEl) {
    entriesEl.addEventListener("click", function (event) {
      var tag = event.target.closest(".tag");
      if (!tag) return;
      event.preventDefault();
      if (location.hash.slice(1) === "others" && bookTopics.indexOf(tag.dataset.tag) !== -1) {
        navigate("topic", tag.dataset.tag, "others", false);
      } else {
        navigate("tag", tag.dataset.tag, "", false);
      }
    });
  }

  /* ── 动态预览：停留视口才加载，同屏最多 6 张 ── */
  var playingPreviews = new Map();
  var failedPreviews = new Set();
  var previewTimer = null;
  var maxPlaying = 6;
  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");

  function scheduleUpdate() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(updatePreviews, 180);
  }
  function stopPreview(shot, image) {
    image.removeAttribute("src");
    image.remove();
    playingPreviews.delete(shot);
  }
  function startPreview(shot) {
    var image = document.createElement("img");
    image.className = "entry-loop";
    image.alt = "";
    image.decoding = "async";
    image.addEventListener("load", function () { image.classList.add("is-loaded"); }, { once: true });
    image.addEventListener("error", function () {
      if (playingPreviews.get(shot) !== image) return;
      failedPreviews.add(shot.dataset.loop);
      stopPreview(shot, image);
      updatePreviews();
    }, { once: true });
    playingPreviews.set(shot, image);
    shot.appendChild(image);
    image.src = shot.dataset.loop;
  }
  function updatePreviews() {
    var selected = [];
    if (!document.hidden && !(reducedMotion && reducedMotion.matches)) {
      var candidates = [];
      entriesEl.querySelectorAll(".entry-shot[data-loop]").forEach(function (shot) {
        var rect = shot.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight && !failedPreviews.has(shot.dataset.loop)) {
          candidates.push({ shot: shot, top: rect.top });
        }
      });
      candidates.sort(function (a, b) { return b.top - a.top; });
      selected = candidates.slice(0, maxPlaying).map(function (c) { return c.shot; });
    }
    playingPreviews.forEach(function (image, shot) {
      if (selected.indexOf(shot) === -1) stopPreview(shot, image);
    });
    selected.forEach(function (shot) {
      if (!playingPreviews.has(shot)) startPreview(shot);
    });
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  document.addEventListener("visibilitychange", function () {
    clearTimeout(previewTimer);
    updatePreviews();
  });
  if (reducedMotion && reducedMotion.addEventListener) reducedMotion.addEventListener("change", updatePreviews);

  function entryHTML(entry, index, showChapter, now) {
    var item = entry.item;
    var src = THUMBS[entry.chapterId + "/" + item.file];
    var loop = LOOPS[entry.chapterId + "/" + item.file];
    var shot = src
      ? '<img class="entry-cover" src="' + esc(asset(src)) + '" alt="' + esc(item.title) + ' 画面" loading="lazy" decoding="async">'
      : '<span class="placeholder">' +
        (simpleLabels ? "" : "<b>" + esc(item.figNo || "—") + "</b>") +
        "<i>暂无预览 · 点击打开</i></span>";
    var tags = (item.tags || []).slice(0, 4).map(function (tag) {
      return '<span class="tag" data-tag="' + esc(tag) + '">' + esc(tag) + "</span>";
    }).join("");
    var recent = entry.updated > 0 && entry.updated <= now && now - entry.updated < recentWindow;
    var updateBadge = recent ? '<span class="entry-recent">最近更新</span>' : "";
    var chapterLabel = showChapter ? '<span class="entry-chapter">' + esc(entry.chapterName) + "</span>" : "";
    var meta = simpleLabels ? "" :
      '<span class="entry-fig">' + esc(item.figNo || pad(index + 1)) + "</span>" + chapterLabel +
      '<span class="entry-arrow" aria-hidden="true">↗</span>';
    return '<a class="entry" role="listitem" href="' + esc(animPath(entry)) + '" target="' + animationTarget + '" rel="noopener noreferrer" data-index="' + pad(index + 1) + '">' +
      '<div class="entry-shot"' + (loop ? ' data-loop="' + esc(asset(loop)) + '"' : "") + ">" + shot + "</div>" +
      '<div class="entry-body">' +
      (meta ? '<div class="entry-top">' + meta + "</div>" : "") +
      '<h3 class="entry-title">' + esc(item.title) + "</h3>" +
      updateBadge +
      (!simpleLabels && item.desc ? '<p class="entry-desc">' + esc(item.desc) + "</p>" : "") +
      (tags ? '<div class="entry-tags">' + tags + "</div>" : "") +
      "</div></a>";
  }

  function render() {
    var params = new URLSearchParams(location.search);
    var query = (params.get("q") || "").trim();
    var tag = params.get("tag");
    var topic = params.get("topic");
    var sort = params.get("sort") === "name" ? "name" : "updated";
    var moduleId = chapters[location.hash.slice(1)] ? location.hash.slice(1) : M.chapters[0].id;
    var chapter = chapters[moduleId];
    var filtering = Boolean(query || tag || topic);
    var entries = catalog.slice();

    if (qInput && qInput.value !== query) qInput.value = query;
    if (sortSelect) sortSelect.value = sort;
    tabs.forEach(function (tab) {
      var active = !query && !tag && (!topic || moduleId === "others") && tab.dataset.module === moduleId;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-pressed", active ? "true" : "false");
    });

    if (query) {
      var terms = query.toLowerCase().split(/\s+/);
      entries = entries.filter(function (entry) {
        var text = [entry.chapterName, entry.item.title, entry.item.desc, entry.item.file]
          .concat(entry.item.tags || []).join(" ").toLowerCase();
        return terms.every(function (term) { return text.indexOf(term) !== -1; });
      });
    } else if (tag) {
      entries = (tagIndex[tag] || []).slice();
    } else {
      entries = entries.filter(function (entry) { return entry.chapterId === moduleId; });
      if (topic) entries = entries.filter(function (entry) { return (entry.item.tags || []).indexOf(topic) !== -1; });
    }

    entries.sort(function (a, b) {
      var dateOrder = sort === "updated" ? b.updated - a.updated : 0;
      return dateOrder || nameOrder.compare(a.item.title, b.item.title);
    });

    if (titleEl) {
      if (query) titleEl.textContent = "搜索：" + query;
      else if (tag) titleEl.textContent = tag;
      else titleEl.textContent = chapter.name;
    }
    if (descEl) {
      if (query) descEl.textContent = simpleLabels ? "" : "共 " + entries.length + " 个动画匹配「" + query + "」";
      else if (tag) descEl.textContent = simpleLabels ? "" : "标签「" + tag + "」· 共 " + entries.length + " 个动画";
      else if (topic) descEl.textContent = chapter.name + " · " + topic + (simpleLabels ? "" : " · " + entries.length + " 个动画");
      else descEl.textContent = chapter.sub || "";
    }
    if (countEl) countEl.textContent = entries.length;
    if (scopeEl) scopeEl.textContent = "／ " + (query ? "搜索" : tag ? "标签" : topic ? topic : chapter.name);
    if (hintEl) {
      hintEl.textContent = filtering
        ? "点标签继续筛选；清空搜索框再回车，回到章节目录。"
        : "点击卡片直接进入实验；点标签可以继续筛选同类问题。";
    }

    if (topicsEl) {
      topicsEl.replaceChildren();
      if (moduleId === "others" && !query && !tag) {
        bookTopics.forEach(function (name) {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "topic-button";
          button.textContent = name;
          button.setAttribute("aria-pressed", topic === name ? "true" : "false");
          button.addEventListener("click", function () { navigate("topic", name, "others", false); });
          topicsEl.appendChild(button);
        });
      } else if (!filtering && entries.length >= 10) {
        var counts = Object.create(null);
        entries.forEach(function (entry) {
          (entry.item.tags || []).forEach(function (name) { counts[name] = (counts[name] || 0) + 1; });
        });
        Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 6).forEach(function (name) {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "topic-button";
          button.textContent = name + " · " + counts[name];
          button.setAttribute("aria-pressed", topic === name ? "true" : "false");
          button.addEventListener("click", function () { navigate("topic", name, "", false); });
          topicsEl.appendChild(button);
        });
      }
      if (topic || tag || query) {
        var clear = document.createElement("button");
        clear.type = "button";
        clear.className = "topic-button topic-clear";
        clear.textContent = "清除筛选 ×";
        clear.addEventListener("click", function () { navigate("", "", "", false); });
        topicsEl.appendChild(clear);
      }
    }

    clearTimeout(previewTimer);
    playingPreviews.forEach(function (image, shot) { stopPreview(shot, image); });
    var now = Date.now();
    entriesEl.innerHTML = entries.map(function (entry, index) {
      return entryHTML(entry, index, filtering, now);
    }).join("");
    scheduleUpdate();
    if (emptyEl) emptyEl.hidden = entries.length > 0;
  }

  window.addEventListener("hashchange", function () { render(); scrollToTop(); });
  window.addEventListener("popstate", render);
  render();

  /* 侧栏总数与首页保持同一份清单 */
  var totalEls = document.querySelectorAll("[data-total]");
  if (totalEls.length) {
    var total = M.total != null ? M.total : catalog.length;
    totalEls.forEach(function (el) { el.textContent = String(total); });
  }

  /* ── 左侧/顶部进度脊 ── */
  var rail = document.querySelector(".rail");
  if (rail) {
    var ticking = false;
    function progress() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(100, Math.max(0, window.scrollY / max * 100)) : 0;
      rail.style.setProperty("--p", p.toFixed(2));
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(progress); }
    }, { passive: true });
    window.addEventListener("resize", progress, { passive: true });
    progress();
  }
})();
