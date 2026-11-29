/* 首页实验台与动画预览。 */
(function () {
  "use strict";

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const tau = 2 * Math.PI;
  const colors = {
    blue: "#2452e6",
    orange: "#c84b24",
    ink: "#263954",
    axis: "#8197ba",
    trace: "#a2b6e4",
    pale: "#d0daf4",
    white: "#fbfcff"
  };

  function line(ctx, x1, y1, x2, y2, color, width = 1) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function dot(ctx, x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function curve(ctx, left, right, ordinate, color, width = 2) {
    ctx.beginPath();
    ctx.moveTo(left, ordinate(left));
    for (let x = left + 3; x < right; x += 3) ctx.lineTo(x, ordinate(x));
    ctx.lineTo(right, ordinate(right));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function label(ctx, text, x, y, { align = "left", formula = false, color = colors.ink } = {}) {
    ctx.font = formula
      ? "italic 17px Cambria, Georgia, serif"
      : '13px "Microsoft YaHei", "PingFang SC", system-ui, sans-serif';
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function marker(ctx, x, y, color = colors.orange) {
    dot(ctx, x, y, 8, colors.white);
    dot(ctx, x, y, 5.5, color);
  }

  function axes(ctx, left, top, right, bottom, zero, horizontalLabel) {
    line(ctx, left, bottom, left, top, colors.axis);
    line(ctx, left, zero, right, zero, colors.axis);
    line(ctx, left, top, left - 3, top + 5, colors.axis);
    line(ctx, left, top, left + 3, top + 5, colors.axis);
    line(ctx, right, zero, right - 5, zero - 3, colors.axis);
    line(ctx, right, zero, right - 5, zero + 3, colors.axis);
    label(ctx, "y", left - 9, top + 3, { align: "right", formula: true });
    label(ctx, horizontalLabel, right + 4, zero + 15, { formula: true });
  }

  function drawOrbit(ctx, w, h, phase, angularSpeed) {
    const cx = w * 0.241;
    const cy = h * 0.55;
    const r = Math.min(w * 0.158, h * 0.271);
    const start = w * 0.493;
    const end = w * 0.934;
    const angle = phase % tau;
    const px = cx + r * Math.cos(angle);
    const py = cy - r * Math.sin(angle);
    const cursor = start + (end - start) * angle / tau;
    const tick = Math.min(7, r * 0.09);

    label(ctx, "周期 " + (tau / angularSpeed).toFixed(2) + " s", w * 0.067, 30);
    label(ctx, "y = A sin(ωt)", w * 0.937, 31, { align: "right", formula: true });
    line(ctx, cx - r - tick * 2, cy, cx + r + tick * 2, cy, colors.axis);
    line(ctx, cx, cy - r - tick * 2, cx, cy + r + tick * 2, colors.axis);
    axes(ctx, start, cy - r - 18, end + 4, cy + r + 13, cy, "t");

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, tau);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = colors.axis;
    ctx.stroke();
    for (let n = 0; n < 16; n++) {
      const theta = n * tau / 16;
      const x = Math.cos(theta);
      const y = Math.sin(theta);
      line(ctx, cx + r * x, cy + r * y, cx + (r + tick) * x, cy + (r + tick) * y, colors.axis);
    }
    for (let n = 20; n > 0; n--) {
      const theta = angle - n * 0.059;
      ctx.globalAlpha = 0.22 + (20 - n) * 0.032;
      dot(ctx, cx + r * Math.cos(theta), cy - r * Math.sin(theta), tick * 0.43, colors.blue);
    }
    ctx.globalAlpha = 1;
    line(ctx, cx, cy, px, py, colors.blue, 1.5);
    dot(ctx, cx, cy, 2.8, colors.axis);

    ctx.setLineDash([4, 5]);
    line(ctx, px, py, cursor, py, colors.orange, 1.25);
    line(ctx, cursor, py, cursor, cy + r + 12, colors.trace);
    ctx.setLineDash([]);
    curve(ctx, start, end, x => cy - r * Math.sin((x - start) / (end - start) * tau), colors.blue, 2.6);
    marker(ctx, px, py, colors.blue);
    marker(ctx, cursor, py);

    label(ctx, "匀速圆周运动", cx, h - 16, { align: "center" });
    label(ctx, "竖直投影的位移–时间图像", (start + end) / 2, h - 16, { align: "center" });
  }

  const waveSpeed = 4;
  const waveSpan = 12;

  function drawWave(ctx, w, h, phase, frequency) {
    const left = w * 0.105;
    const right = w * 0.933;
    const center = h * 0.54;
    const amplitude = h * 0.265;
    const width = right - left;
    const selected = left + width * 6 / 15;
    const wavelength = waveSpeed / frequency;
    const wavenumber = tau / wavelength;
    const ordinate = (x, offset = 0) => {
      const distance = (x - left) / width * waveSpan;
      return center - amplitude * Math.sin(wavenumber * distance - phase + offset);
    };
    const py = ordinate(selected);

    label(ctx, "波速 " + waveSpeed + " m/s · 波长 " + wavelength.toFixed(1) + " m", w * 0.067, 30);
    label(ctx, "y = A sin(kx − ωt)", w * 0.937, 31, { align: "right", formula: true });
    axes(ctx, left, center - amplitude - 14, right + 3, center + amplitude + 13, center, "x");
    curve(ctx, left, right, x => ordinate(x, 0.75), colors.trace, 1.2);
    ctx.setLineDash([4, 5]);
    line(ctx, selected, center - amplitude - 8, selected, center + amplitude + 8, colors.orange);
    ctx.setLineDash([]);
    curve(ctx, left, right, ordinate, colors.blue, 2.6);
    for (let i = 0; i <= 15; i++) {
      const x = left + width * i / 15;
      dot(ctx, x, ordinate(x), 2.8, colors.blue);
    }
    marker(ctx, selected, py);
    label(ctx, "橙色质点只在竖直方向振动", selected, h - 16, { align: "center" });
  }

  const gravity = 9.8;
  const dropHeight = 10;
  const flightTime = Math.sqrt(2 * dropHeight / gravity);
  const projectileLoop = flightTime + 0.32;

  function drawProjectile(ctx, w, h, elapsed, speed) {
    const left = w * 0.155;
    const right = w * 0.921;
    const top = h * 0.254;
    const ground = h * 0.818;
    const xScale = (right - left) / (14 * flightTime);
    const yScale = (ground - top) / dropHeight;
    const time = Math.min(elapsed, flightTime);
    const toX = t => left + xScale * speed * t;
    const toY = t => top + yScale * gravity * t * t / 2;
    const px = toX(time);
    const py = toY(time);

    label(ctx, "平抛与自由落体", w * 0.067, 30);
    label(ctx, "x = v₀t,  y = ½gt²", w * 0.937, 31, { align: "right", formula: true });
    // 物体从同一高度出发，y 轴向下。
    line(ctx, left, top, right + 5, top, colors.axis);
    line(ctx, left, top, left, ground + 10, colors.axis);
    line(ctx, right + 5, top, right, top - 3, colors.axis);
    line(ctx, right + 5, top, right, top + 3, colors.axis);
    line(ctx, left, ground + 10, left - 3, ground + 5, colors.axis);
    line(ctx, left, ground + 10, left + 3, ground + 5, colors.axis);
    label(ctx, "x", right + 9, top + 4, { formula: true });
    label(ctx, "y", left - 12, ground + 12, { formula: true });
    line(ctx, left, ground, right + 5, ground, colors.axis);
    ctx.setLineDash([4, 5]);
    line(ctx, left, py, px, py, colors.orange, 1.25);
    line(ctx, px, top, px, py, colors.trace);
    ctx.setLineDash([]);
    curve(ctx, left, toX(flightTime), x => toY((x - left) / (xScale * speed)), colors.blue, 2.6);
    for (let i = 0; i <= 6; i++) {
      const sample = i * flightTime / 6;
      dot(ctx, toX(sample), toY(sample), 3, colors.blue);
    }
    marker(ctx, left, py);
    marker(ctx, px, py, colors.blue);
    label(ctx, "同一时刻，两球的下落高度相同", (left + right) / 2, h - 15, { align: "center" });
  }

  function initLab() {
    const lab = document.querySelector(".lab");
    if (!lab) return;
    const canvas = lab.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const stage = lab.querySelector(".lab-stage");
    const modes = lab.querySelector(".lab-modes");
    const controls = lab.querySelector(".lab-interaction");
    const status = lab.querySelector("[data-lab-status]");
    const play = lab.querySelector(".play-toggle");
    const playLabel = lab.querySelector("[data-play-label]");
    const parameter = lab.querySelector("#parameter");
    const name = lab.querySelector("[data-parameter-name]");
    const value = lab.querySelector("#parameter-value");
    const full = lab.querySelector(".lab-full");

    const scenes = {
      orbit: {
        draw: drawOrbit, advance: speed => speed, period: tau, phase: 0.92,
        name: "角速度", unit: "rad/s", min: 0.5, max: 4, step: 0.1, value: 1.6,
        file: "用圆周运动的投影理解简谐运动.html",
        description: "圆周运动质点的竖直投影随时间作简谐运动，橙点在位移–时间曲线上标记当前位移。"
      },
      wave: {
        draw: drawWave, advance: frequency => frequency * tau, period: tau, phase: 0.48,
        name: "频率", unit: "Hz", min: 0.2, max: 2, step: 0.1, value: 0.6,
        file: "机械波实验室：从波的形成到干涉.html",
        description: "简谐波以 4 m/s 向右传播。提高频率，波长缩短。橙色质点在固定的水平位置上下振动。"
      },
      projectile: {
        draw: drawProjectile, advance: () => 1, period: projectileLoop, phase: 0.82,
        name: "初速度", unit: "m/s", min: 3, max: 14, step: 0.5, value: 9,
        file: "探究平抛运动的水平分运动.html",
        description: "平抛小球沿抛物线运动，同一时刻，自由落体小球和它下落的高度相同。"
      }
    };

    let scene = scenes.orbit;
    let playing = !motion.matches;
    let visible = true;
    let frame = 0;
    let lastTime = null;
    let width = 0;
    let height = 0;

    function draw() {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      scene.draw(ctx, width, height, scene.phase, scene.value);
    }

    function resize() {
      width = stage.clientWidth;
      height = stage.clientHeight;
      if (!width || !height) return;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      draw();
    }

    function tick(now) {
      const elapsed = lastTime === null ? 0 : Math.min((now - lastTime) / 1000, 0.064);
      lastTime = now;
      scene.phase = (scene.phase + elapsed * scene.advance(scene.value)) % scene.period;
      draw();
      frame = requestAnimationFrame(tick);
    }

    function syncPlayback() {
      const running = playing && visible && !document.hidden;
      play.classList.toggle("is-playing", playing);
      playLabel.textContent = playing ? "暂停" : "播放";
      status.classList.toggle("is-running", running);
      status.textContent = running ? "运行中" : "已暂停";
      if (running && !frame) frame = requestAnimationFrame(tick);
      if (!running && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        lastTime = null;
      }
    }

    function showParameter() {
      const reading = scene.value.toFixed(1);
      value.textContent = reading + " " + scene.unit;
      parameter.setAttribute("aria-valuetext", value.textContent);
    }

    function select(button) {
      scene = scenes[button.dataset.mode];
      for (const mode of modes.querySelectorAll("button")) {
        mode.setAttribute("aria-pressed", String(mode === button));
      }
      name.textContent = scene.name;
      parameter.min = scene.min;
      parameter.max = scene.max;
      parameter.step = scene.step;
      parameter.value = scene.value;
      showParameter();
      full.href = (lab.dataset.animationRoot || "animations/mechanics/") + encodeURIComponent(scene.file);
      canvas.setAttribute("aria-label", scene.description);
      draw();
    }

    modes.addEventListener("click", event => {
      const button = event.target.closest("button[data-mode]");
      if (button) select(button);
    });
    parameter.addEventListener("input", () => {
      scene.value = parameter.valueAsNumber;
      showParameter();
      draw();
    });
    play.addEventListener("click", () => {
      playing = !playing;
      syncPlayback();
    });
    document.addEventListener("visibilitychange", syncPlayback);
    motion.addEventListener("change", event => {
      if (event.matches) {
        playing = false;
        syncPlayback();
      }
    });

    lab.querySelector(".lab-fallback").hidden = true;
    for (const element of [modes, controls, status, canvas]) element.hidden = false;
    select(modes.querySelector("[aria-pressed='true']"));
    resize();
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(stage);
    else window.addEventListener("resize", resize, { passive: true });
    if ("IntersectionObserver" in window) {
      const rect = stage.getBoundingClientRect();
      visible = rect.bottom > 0 && rect.top < window.innerHeight;
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncPlayback();
      }).observe(stage);
    }
    syncPlayback();
  }

  function initPreviews() {
    const showcase = document.querySelector(".showcase");
    if (!showcase) return;
    const stills = window.__THUMBNAILS__ || {};
    const loops = window.__PREVIEW_LOOPS__ || {};
    let active = null;

    function stop() {
      if (!active) return;
      active.image.remove();
      active = null;
    }

    for (const card of showcase.querySelectorAll(".preview-card")) {
      const key = card.getAttribute("href").replace(/^animations\//, "");
      const media = card.querySelector(".preview-media");
      const still = media.querySelector("img");
      if (stills[key]) still.src = stills[key];
      if (!loops[key]) continue;
      showcase.classList.add("has-previews");

      function start() {
        if (motion.matches || document.hidden || active?.card === card) return;
        stop();
        const image = new Image();
        image.className = "preview-loop";
        image.alt = "";
        image.setAttribute("aria-hidden", "true");
        image.addEventListener("load", () => image.classList.add("is-loaded"), { once: true });
        image.addEventListener("error", () => {
          if (active?.image === image) stop();
        }, { once: true });
        active = { card, image };
        media.appendChild(image);
        image.src = loops[key];
      }

      let hovered = false;
      function stopIfIdle() {
        if (!hovered && !card.matches(":focus-visible") && active?.card === card) stop();
      }
      card.addEventListener("pointerenter", event => {
        if (event.pointerType !== "mouse") return;
        hovered = true;
        start();
      });
      card.addEventListener("pointerleave", () => {
        hovered = false;
        stopIfIdle();
      });
      card.addEventListener("focus", () => {
        if (card.matches(":focus-visible")) start();
      });
      card.addEventListener("blur", stopIfIdle);
    }
    motion.addEventListener("change", event => {
      if (event.matches) stop();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
    });
  }

  function prefetchCatalogOnIntent() {
    let warmed = false;
    let timer = null;
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;

    function warm() {
      if (warmed || !/^https?:$/.test(location.protocol)) return;
      if (connection && (connection.saveData || /^(slow-)?2g$/.test(connection.effectiveType))) return;
      const probe = document.createElement("link");
      if (!probe.relList?.supports?.("prefetch")) return;
      warmed = true;
      // 目录只预取界面资源，不提前打开任何动画文件。
      for (const path of ["modules/index.html", "css/module.css", "js/module.js"]) {
        const link = document.createElement("link");
        link.rel = "prefetch";
        link.href = path;
        document.head.appendChild(link);
      }
    }

    for (const card of document.querySelectorAll('.mod-card[href^="modules/index.html"]')) {
      card.addEventListener("focus", warm);
      card.addEventListener("pointerenter", event => {
        if (event.pointerType === "touch" || warmed) return;
        clearTimeout(timer);
        timer = setTimeout(warm, 100);
      }, { passive: true });
      card.addEventListener("pointerleave", () => clearTimeout(timer), { passive: true });
    }
  }

  initLab();
  initPreviews();
  prefetchCatalogOnIntent();
})();
