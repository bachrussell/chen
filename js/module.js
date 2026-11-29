/* 子页面：视口内播放短预览，完整动画只在打开卡片时加载。 */
(function () {
  "use strict";

  var M = window.__MANIFEST__;
  var cardsGrid = document.getElementById("cards-grid");
  var moduleTitle = document.getElementById("module-title");
  var moduleDesc = document.getElementById("module-desc");
  var moduleCount = document.getElementById("module-count");
  var topbar = document.querySelector(".topbar");
  var tabs = document.querySelectorAll(".module-tab");
  if (!M || !M.chapters || !M.chapters.length) {
    moduleDesc.textContent = "未能接入动画目录，请刷新页面后重试。";
    return;
  }

  var currentModule = M.chapters[0].id;
  var tagMode = null;
  var form = document.querySelector(".directory-search");
  var topics = document.getElementById("topics");
  var recent = document.getElementById("recent");
  var softwareEntries = document.getElementById("software-entries");
  var catalog = new Map();
  var chapters = Object.create(null);
  var tagIndex = Object.create(null);
  var thumbnails = window.__THUMBNAILS__ || {};
  var previewLoops = window.__PREVIEW_LOOPS__ || {};
  var visiblePreviews = new Map();
  var playingPreviews = new Map();
  var failedPreviews = new Set();
  var previewTimer;
  var maxPlaying = 6;
  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  var observer = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!cardsGrid.contains(entry.target)) return;
      if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
        visiblePreviews.set(entry.target, entry.intersectionRatio);
      } else {
        visiblePreviews.delete(entry.target);
      }
    });
    updatePreviews();
  }, { threshold: 0.35 }) : null;
  var colors = ["#3d5a80", "#745e88", "#bc7658", "#527f71", "#777249", "#5c7180"];

  function stopPreview(thumb, image) {
    image.remove();
    image.removeAttribute("src");
    playingPreviews.delete(thumb);
  }

  function startPreview(thumb) {
    var image = document.createElement("img");
    image.className = "card-preview-loop";
    image.alt = "";
    image.decoding = "async";
    image.addEventListener("load", function () {
      image.classList.add("is-loaded");
    }, { once: true });
    image.addEventListener("error", function () {
      if (playingPreviews.get(thumb) !== image) return;
      failedPreviews.add(thumb.dataset.loop);
      stopPreview(thumb, image);
      updatePreviews();
    }, { once: true });
    playingPreviews.set(thumb, image);
    thumb.appendChild(image);
    image.src = thumb.dataset.loop;
  }

  function updatePreviews() {
    clearTimeout(previewTimer);
    var selected = document.hidden || (reducedMotion && reducedMotion.matches) ? [] : Array.from(visiblePreviews)
      .filter(function (entry) { return !failedPreviews.has(entry[0].dataset.loop); })
      .sort(function (a, b) { return b[1] - a[1]; })
      .slice(0, maxPlaying)
      .map(function (entry) { return entry[0]; });
    playingPreviews.forEach(function (image, thumb) {
      if (!selected.includes(thumb)) stopPreview(thumb, image);
    });
    var pending = selected.filter(function (thumb) { return !playingPreviews.has(thumb); });
    if (pending.length) {
      // 快速滚过的卡片不发起动态资源请求。
      previewTimer = setTimeout(function () {
        if (!document.hidden && !(reducedMotion && reducedMotion.matches)) pending.forEach(startPreview);
      }, 180);
    }
  }

  if (observer) {
    document.addEventListener("visibilitychange", updatePreviews);
    if (reducedMotion && reducedMotion.addEventListener) reducedMotion.addEventListener("change", updatePreviews);
  }

  M.chapters.forEach(function (chapter) {
    chapters[chapter.id] = chapter;
    chapter.figures.forEach(function (item) {
      catalog.set(buildPath(chapter.id, item.file), { chapterId: chapter.id, chapterName: chapter.name, item: item });
      (item.tags || []).forEach(function (tag) {
        if (!tagIndex[tag]) tagIndex[tag] = [];
        tagIndex[tag].push({ chapterId: chapter.id, chapterName: chapter.name, item: item });
      });
    });
  });

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function buildPath(chapterId, file) {
    return "../animations/" + encodeURIComponent(chapterId) + "/" + encodeURIComponent(file);
  }

  function thumbnailHTML(item, index, chapterId) {
    var path = thumbnails[chapterId + "/" + item.file];
    var fallback = '<div class="thumbnail-placeholder"><span class="card-number">' +
      esc(item.figNo || String(index + 1)) + '</span><span class="thumbnail-hint">点击打开动画</span></div>';
    if (!path) return fallback;
    return fallback + '<img class="card-preview" src="../' + esc(path) +
      '" width="800" height="450" alt="' + esc(item.title) + ' 预览" decoding="async" loading="' +
      (index < 3 ? 'eager' : 'lazy') + '" fetchpriority="' + (index === 0 ? 'high' : 'auto') + '">';
  }

  function createCard(item, index, chapterId, chapterName) {
    var card = document.createElement("article");
    card.className = "animation-card";
    card.setAttribute("role", "listitem");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", "打开动画：" + item.title);
    card.dataset.path = buildPath(chapterId, item.file);
    card.dataset.title = item.title;
    var chapter = chapters[chapterId];
    card.style.setProperty("--thumb-color", colors[((chapter && chapter.number || 1) - 1) % colors.length]);
    var tags = (item.tags || []).map(function (tag) {
      return '<button type="button" class="tag" data-tag="' + esc(tag) + '">' + esc(tag) + '</button>';
    }).join("");
    card.innerHTML = '<div class="card-thumbnail">' + thumbnailHTML(item, index, chapterId) + '</div>' +
      '<div class="card-body">' +
      (tagMode && chapterName ? '<span class="fig-no">' + esc(chapterName) + '</span>' : '') +
      (item.figNo ? '<span class="fig-no">' + esc(item.figNo) + '</span>' : '') +
      '<h3 class="card-title"><a class="card-link" href="' + esc(card.dataset.path) +
      '" target="_blank" rel="noopener noreferrer">' + esc(item.title) + '</a></h3>' +
      '<p class="card-desc">' + esc(item.desc || "") + '</p>' +
      '<div class="card-tags">' + tags + '</div></div>';
    var loop = previewLoops[chapterId + "/" + item.file];
    if (loop) card.firstElementChild.dataset.loop = "../" + loop;
    return card;
  }

  function renderEntries(entries) {
    if (observer) {
      observer.disconnect();
      visiblePreviews.clear();
      updatePreviews();
    }
    var fragment = document.createDocumentFragment();
    entries.forEach(function (entry, index) {
      fragment.appendChild(createCard(entry.item, index, entry.chapterId, entry.chapterName));
    });
    cardsGrid.replaceChildren(fragment);
    if (observer) {
      cardsGrid.querySelectorAll(".card-thumbnail[data-loop]").forEach(function (thumb) {
        observer.observe(thumb);
      });
    }
    if (!entries.length) {
      cardsGrid.innerHTML = '<div class="empty-state"><p>' +
        (tagMode ? '没有匹配的动画，换个关键词试试。' : '这里暂时没有匹配的动画。') + '</p></div>';
    }
  }

  function updateTabs(moduleKey) {
    tabs.forEach(function (tab) {
      var active = tab.dataset.module === moduleKey;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  function scrollToTop() {
    var root = document.documentElement;
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    void root.offsetHeight;
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    } catch (e) {
      window.scrollTo(0, 0);
    }
    root.scrollTop = 0;
    document.body.scrollTop = 0;
    root.style.scrollBehavior = prev;
  }

  function navigate(key, value, moduleKey) {
    var url = new URL(location.href);
    ["q", "tag", "topic"].forEach(function (filter) {
      url.searchParams.delete(filter);
    });
    if (value) url.searchParams.set(key, value);
    url.hash = moduleKey || currentModule;
    if (url.href !== location.href) history.pushState(null, "", url);
    restoreModule();
    scrollToTop();
    requestAnimationFrame(function () {
      if (window.scrollY > 0) scrollToTop();
    });
  }

  function restoreModule() {
    var id = location.hash.slice(1);
    currentModule = chapters[id] ? id : M.chapters[0].id;
    var chapter = chapters[currentModule];
    var params = new URLSearchParams(location.search);
    var query = (params.get("q") || "").trim();
    var tag = params.get("tag");
    var topic = params.get("topic");
    var entries = Array.from(catalog.values());
    tagMode = query || tag;
    form.elements.q.value = query;
    softwareEntries.hidden = currentModule !== "others" || Boolean(tagMode || topic);
    topics.replaceChildren();
    topbar.classList.toggle("tag-mode", Boolean(tagMode || topic));
    updateTabs(tagMode ? null : currentModule);
    moduleTitle.textContent = chapter.name;
    if (query) {
      moduleTitle.textContent = "搜索结果";
      var terms = query.toLowerCase().split(/\s+/);
      entries = entries.filter(function (entry) {
        var item = entry.item;
        var content = [entry.chapterName, item.title, item.desc, item.file].concat(item.tags || []).join(" ").toLowerCase();
        return terms.every(function (term) { return content.includes(term); });
      });
    } else if (tag) {
      moduleTitle.textContent = "标签：" + tag;
      entries = tagIndex[tag] || [];
    } else {
      entries = entries.filter(function (entry) { return entry.chapterId === currentModule; });
      if (entries.length >= 10) {
        var counts = new Map();
        entries.forEach(function (entry) {
          entry.item.tags.forEach(function (name) { counts.set(name, (counts.get(name) || 0) + 1); });
        });
        Array.from(counts).sort(function (a,b) { return b[1]-a[1]; }).slice(0,6).forEach(function (pair) {
          var button = document.createElement("button");
          button.className = "topic-button";
          button.textContent = pair[0] + " · " + pair[1];
          button.setAttribute("aria-pressed", String(topic === pair[0]));
          button.onclick = function () { navigate("topic", topic === pair[0] ? "" : pair[0]); };
          topics.appendChild(button);
        });
      }
      if (topic) entries = entries.filter(function (entry) { return entry.item.tags.includes(topic); });
    }
    moduleDesc.textContent = currentModule === "others" ? "补充练习和物理课堂工具。" : chapter.sub;
    if (tagMode || topic) {
      moduleDesc.textContent = (query || topic || tag) + " · " + entries.length + " 个动画 ";
      var clear = document.createElement("button");
      clear.type = "button";
      clear.className = "tag-clear";
      clear.textContent = "清除筛选";
      moduleDesc.appendChild(clear);
    }
    if (moduleCount) moduleCount.textContent = entries.length;
    renderEntries(entries);
  }

  function recentPaths() {
    try {
      return JSON.parse(localStorage.getItem("physics-recent") || "[]").filter(function (path) { return catalog.has(path); }).slice(0,3);
    } catch (error) { return []; }
  }

  function showRecent() {
    var paths = recentPaths();
    recent.hidden = !paths.length;
    recent.textContent = "最近打开";
    paths.forEach(function (path) {
      var link = document.createElement("a");
      link.href = path;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = catalog.get(path).item.title;
      link.onclick = function () { remember(path); };
      recent.appendChild(link);
    });
  }

  function remember(path) {
    var paths = [path].concat(recentPaths().filter(function (old) { return old !== path; })).slice(0,3);
    try { localStorage.setItem("physics-recent", JSON.stringify(paths)); } catch (error) { return; }
    showRecent();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    navigate("q", form.elements.q.value.trim());
  });
  showRecent();
  // 列表只保留一组事件处理器，标签搜索或切换无需逐卡绑定。
  cardsGrid.addEventListener("click", function (event) {
    var tag = event.target.closest(".tag");
    if (tag) { navigate("tag", tag.dataset.tag); window.scrollTo(0,0); return; }

    var card = event.target.closest(".animation-card");
    if (card) remember(card.dataset.path);
    if (card && !event.target.closest("a")) window.open(card.dataset.path, "_blank", "noopener,noreferrer");
  });
  cardsGrid.addEventListener("keydown", function (event) {
    if ((event.key === "Enter" || event.key === " ") && event.target.classList.contains("animation-card")) {
      event.preventDefault();
      var card = event.target;
      remember(card.dataset.path);
      window.open(card.dataset.path, "_blank", "noopener,noreferrer");
    }
  });
  cardsGrid.addEventListener("error", function (event) {
    if (event.target.classList.contains("card-preview")) event.target.remove();
  }, true);
  moduleDesc.addEventListener("click", function (event) {
    if (event.target.closest(".tag-clear")) navigate("", "");
  });
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () { navigate("", "", tab.dataset.module); });
  });

  window.addEventListener("hashchange", restoreModule);
  window.addEventListener("popstate", restoreModule);
  restoreModule();
})();

