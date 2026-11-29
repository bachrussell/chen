/* 深空背景：全站共用。生成一层固定星空，缓慢漂移与闪烁。 */
(function () {
  if (window.__spaceBg) return;
  window.__spaceBg = true;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canvas = document.createElement('canvas');
  canvas.className = 'space-bg';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);

  var ctx = canvas.getContext('2d');
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var w = 0, h = 0, stars = [], bright = [];
  var start = performance.now();

  function build() {
    w = Math.floor(window.innerWidth * dpr);
    h = Math.floor(window.innerHeight * dpr);
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';

    var count = Math.round((window.innerWidth * window.innerHeight) / 5200);
    count = Math.max(120, Math.min(420, count));
    stars = [];
    for (var i = 0; i < count; i++) {
      var z = 0.25 + Math.random() * 0.95;
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: (0.4 + Math.random() * 1.0) * z * dpr * 0.95,
        a: 0.24 + Math.random() * 0.62,
        z: z,
        phase: Math.random() * Math.PI * 2,
        speed: 0.35 + Math.random() * 0.9,
        warm: Math.random() < 0.09
      });
    }
    bright = [];
    for (var j = 0; j < 5; j++) {
      bright.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: (1.5 + Math.random() * 1.4) * dpr,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function draw(now) {
    var t = ((now || start) - start) / 1000;
    ctx.clearRect(0, 0, w, h);

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      if (!reduce) {
        s.y += s.z * 0.055 * dpr;
        s.x += s.z * 0.012 * dpr;
        if (s.y > h + 6) { s.y = -6; s.x = Math.random() * w; }
        if (s.x > w + 6) s.x = -6;
      }
      var alpha = s.a * (0.62 + 0.38 * Math.sin(t * s.speed + s.phase));
      ctx.beginPath();
      ctx.fillStyle = s.warm
        ? 'rgba(255,198,140,' + alpha + ')'
        : 'rgba(198,224,255,' + alpha + ')';
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (var k = 0; k < bright.length; k++) {
      var b = bright[k];
      var ba = 0.55 + 0.35 * Math.sin(t * 0.8 + b.phase);
      var g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 9);
      g.addColorStop(0, 'rgba(210,235,255,' + ba + ')');
      g.addColorStop(0.35, 'rgba(150,200,255,' + ba * 0.18 + ')');
      g.addColorStop(1, 'rgba(150,200,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(240,248,255,' + ba + ')';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!reduce) requestAnimationFrame(draw);
  }

  build();
  draw();
  window.addEventListener('resize', function () {
    build();
    if (reduce) draw();
  });
})();
