/* render.js — 读 manifest.js 在首页更新各模块动画数量徽标 */
(function () {
  var M = window.__MANIFEST__;
  if (!M) { console.warn('[render] 未找到 manifest.js'); return; }

  /* 首页：更新各模块卡片数量徽标 */
  if (document.body.getAttribute('data-home')) {
    document.querySelectorAll('.mod-card[data-module]').forEach(function (card) {
      var id = card.getAttribute('data-module');
      for (var j = 0; j < M.chapters.length; j++) {
        if (M.chapters[j].id === id) {
          var badge = card.querySelector('.count-badge');
          if (badge) badge.textContent = M.chapters[j].figures.length + ' 个动画';
          break;
        }
      }
    });
    var totalEl = document.getElementById('total-count');
    if (totalEl) {
      totalEl.textContent = M.total;
      document.getElementById('total-count-line')?.removeAttribute('hidden');
    }
  }
})();
