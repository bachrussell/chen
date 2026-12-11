window.createHomeBackground = (canvas, hero, reduced) => {
  const ctx = canvas.getContext('2d', {alpha: false});
  const point = {x: .68, y: .42};
  const target = {...point};
  let overridePause;
  let timer = 0;
  let lastPaint = 0;
  let elapsed = 0;
  let size;

  function fillBackground(width, height, color, x, y) {
    const background = ctx.createLinearGradient(width * .93, 0, width * .36, height);
    background.addColorStop(0, '#111e33');
    background.addColorStop(1, '#080e19');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    const radius = Math.max(width * .48, height * .79);
    const ambient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    ambient.addColorStop(0, color);
    ambient.addColorStop(1, 'transparent');
    ctx.fillStyle = ambient;
    ctx.fillRect(0, 0, width, height);
  }

  function softGlow(x, y, radiusX, radiusY, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radiusX, radiusY);
    const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    wash.addColorStop(0, color);
    wash.addColorStop(.48, color.slice(0, 7) + '29');
    wash.addColorStop(1, 'transparent');
    ctx.fillStyle = wash;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function ambient(width, height, time) {
    const x = (point.x + Math.sin(time * .40) * .066) * width;
    const y = (point.y + Math.cos(time * .34) * .072) * height;
    fillBackground(width, height, '#33547343', x, y);
    softGlow(x, y, width * .56, height * .90, '#385a7c51');
    softGlow(width * (.83 + (point.x - .68) * .33), height * (.29 + (point.y - .42) * .3),
      width * .48, height * .54, '#59516c3a');
  }

  const isPlaying = () => !(overridePause ?? reduced.matches);

  function paint() {
    if (!size) return;
    const {width, height, scale} = size;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ambient(width, height, elapsed / 1000);
  }

  function tick(now) {
    timer = 0;
    if (!isPlaying() || document.hidden) return;
    const delta = lastPaint ? now - lastPaint : 34;
    if (delta >= 32) {
      lastPaint = now;
      elapsed += Math.min(delta, 65);
      point.x += (target.x - point.x) * .22;
      point.y += (target.y - point.y) * .22;
      paint();
    }
    timer = requestAnimationFrame(tick);
  }

  function schedule() {
    if (timer) cancelAnimationFrame(timer);
    timer = 0;
    lastPaint = 0;
    if (isPlaying() && !document.hidden) timer = requestAnimationFrame(tick);
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 1.65, Math.sqrt(2000000 / (width * height)));
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    size = {width, height, scale};
    paint();
  }

  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const rect = canvas.getBoundingClientRect();
    target.x = (event.clientX - rect.left) / rect.width;
    target.y = (event.clientY - rect.top) / rect.height;
  }, {passive: true});
  hero.addEventListener('pointerleave', () => {
    target.x = .68;
    target.y = .42;
  });

  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', () => {
    overridePause = undefined;
    schedule();
    controller.onChange?.(isPlaying());
  });
  const controller = {
    get playing() { return isPlaying(); },
    toggle() {
      overridePause = isPlaying();
      schedule();
      controller.onChange?.(isPlaying());
    },
    onChange: null
  };
  resize();
  schedule();
  return controller;
};

