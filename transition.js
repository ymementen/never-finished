(function () {
  const canvas = document.createElement("canvas");
  canvas.id = "tireCanvas";
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    zIndex: "2147483646",
    pointerEvents: "none"
  });
  document.body.append(canvas);

  const carCanvas = document.createElement("canvas");
  Object.assign(carCanvas.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    zIndex: "2147483647",
    pointerEvents: "none"
  });
  document.body.append(carCanvas);

  const ctx = canvas.getContext("2d");
  const carCtx = carCanvas.getContext("2d");
  if (!ctx || !carCtx) return;

  const TRANSITION_KEY = "tire-transition-to:";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let pixelRatio = 1;
  let incomingColor = null;
  let isRunning = false;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    for (const layer of [canvas, carCanvas]) {
      layer.width = Math.round(w * pixelRatio);
      layer.height = Math.round(h * pixelRatio);
    }
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    carCtx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    if (incomingColor) {
      ctx.fillStyle = incomingColor;
      ctx.fillRect(0, 0, w, h);
    }
  }
  resize();
  window.addEventListener("resize", resize);

  function drawTireStamp(x, y, angle, trackWidth, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const singleTireWidth = trackWidth * 0.36;
    const axleGap = trackWidth * 0.28;
    const treadCols = 4;
    const groove = 4;
    const blockW = (singleTireWidth - groove * (treadCols - 1)) / treadCols;
    const blockH = 16;

    for (const side of [-1, 1]) {
      const tireCenter = side * (axleGap / 2 + singleTireWidth / 2);

      for (let i = 0; i < treadCols; i++) {
        const bx = tireCenter - singleTireWidth / 2 + i * (blockW + groove);
        const stagger = (i === 1 || i === 2) ? 6 : 0;

        ctx.fillStyle = color;
        ctx.fillRect(bx - 1, stagger - 1, blockW + 2, blockH + 2);

        ctx.fillRect(bx, stagger, blockW, blockH);
      }
    }

    ctx.restore();
  }

  function drawCar(track, distance, color) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    carCtx.clearRect(0, 0, w, h);

    const x = track.startX + Math.sin(track.angle) * distance;
    const y = track.startY + Math.cos(track.angle) * distance;
    if (x < -70 || x > w + 70 || y < -90 || y > h + 90) return;

    const body = color.toLowerCase() === "#000000" ? "#f5f5f5" : "#151515";
    const glass = body === "#151515" ? "#8de8ff" : "#252525";
    carCtx.save();
    carCtx.translate(x, y);
    carCtx.rotate(-track.angle);

    carCtx.fillStyle = "#080808";
    for (const side of [-1, 1]) {
      carCtx.fillRect(side * 13 - 3, -23, 6, 14);
      carCtx.fillRect(side * 13 - 3, 12, 6, 14);
    }

    carCtx.fillStyle = body;
    carCtx.beginPath();
    carCtx.moveTo(-9, -31);
    carCtx.quadraticCurveTo(0, -37, 9, -31);
    carCtx.lineTo(15, -12);
    carCtx.lineTo(16, 20);
    carCtx.quadraticCurveTo(15, 30, 8, 33);
    carCtx.lineTo(-8, 33);
    carCtx.quadraticCurveTo(-15, 30, -16, 20);
    carCtx.lineTo(-15, -12);
    carCtx.closePath();
    carCtx.fill();

    carCtx.fillStyle = glass;
    carCtx.beginPath();
    carCtx.moveTo(-9, -20);
    carCtx.lineTo(9, -20);
    carCtx.lineTo(12, -6);
    carCtx.lineTo(-12, -6);
    carCtx.closePath();
    carCtx.fill();
    carCtx.beginPath();
    carCtx.moveTo(-12, 2);
    carCtx.lineTo(12, 2);
    carCtx.lineTo(10, 14);
    carCtx.lineTo(-10, 14);
    carCtx.closePath();
    carCtx.fill();

    carCtx.shadowColor = "rgba(255, 236, 150, 0.9)";
    carCtx.shadowBlur = 12;
    carCtx.fillStyle = "#fff2ad";
    carCtx.fillRect(-11, 28, 6, 3);
    carCtx.fillRect(5, 28, 6, 3);
    carCtx.shadowBlur = 0;
    carCtx.fillStyle = "#ff4040";
    carCtx.fillRect(-10, -31, 5, 3);
    carCtx.fillRect(5, -31, 5, 3);
    carCtx.restore();
  }

  function smooth(t) {
    return t * t * (3 - 2 * t);
  }

  function revealIncomingTransition() {
    const key = TRANSITION_KEY + window.location.href;
    incomingColor = sessionStorage.getItem(key);
    if (!incomingColor) return;
    sessionStorage.removeItem(key);
    if (reduceMotion.matches) {
      incomingColor = null;
      canvas.remove();
      return;
    }

    ctx.fillStyle = incomingColor;
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    canvas.style.opacity = "1";
    canvas.style.transition = "opacity 900ms cubic-bezier(0.22, 1, 0.36, 1)";

    const reveal = () => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        canvas.style.opacity = "0";
        window.setTimeout(() => {
          incomingColor = null;
          canvas.remove();
        }, 950);
      }));
    };
    if (document.readyState === "complete") reveal();
    else window.addEventListener("load", reveal, { once: true });
  }
  revealIncomingTransition();

  function startTireTransition(targetUrl, color) {
    if (isRunning) return;
    isRunning = true;
    if (reduceMotion.matches) {
      window.location.assign(targetUrl);
      return;
    }

    resize();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const diag = Math.hypot(w, h);
    const totalTracks = Math.ceil(w / 60) + 10;
    const tracks = [];

    for (let i = 0; i < totalTracks; i++) {
      const reverse = i % 2 === 1;
      const angle = (reverse ? -Math.PI / 4 : Math.PI / 4) + (Math.random() - 0.5) * 0.3;
      const offset = (i / totalTracks) * (w + h) - h / 2;
      const startX = reverse ? w + 180 - offset * 0.5 : offset - 180;

      tracks.push({
        startX,
        startY: -180,
        angle,
        width: 240 + Math.random() * 60,
        delay: Math.random() * 140,
        duration: 1320 + Math.random() * 160,
        drawnDistance: 0,
        maxDistance: diag + 400
      });
    }

    const leadCar = tracks[Math.floor(tracks.length / 2)];
    const startTime = performance.now();
    const stampGap = 16;

    function animate(now) {
      let active = false;
      let leadDistance = 0;

      for (const track of tracks) {
        const progress = Math.min(1, Math.max(0, (now - startTime - track.delay) / track.duration));
        const distance = track.maxDistance * smooth(progress);
        while (track.drawnDistance + stampGap <= distance) {
          track.drawnDistance += stampGap;
          const x = track.startX + Math.sin(track.angle) * track.drawnDistance;
          const y = track.startY + Math.cos(track.angle) * track.drawnDistance;
          drawTireStamp(x, y, -track.angle, track.width, color);
        }
        if (progress < 1) active = true;
        if (track === leadCar) leadDistance = distance;
      }

      drawCar(leadCar, leadDistance, color);

      if (active) {
        requestAnimationFrame(animate);
        return;
      }

      const key = TRANSITION_KEY + new URL(targetUrl, window.location.href).href;
      sessionStorage.setItem(key, color);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
      window.location.assign(targetUrl);
    }

    requestAnimationFrame(animate);
  }

  document.addEventListener("click", function (event) {
    const link = event.target.closest("a.tire-transition");
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        link.target && link.target !== "_self" || link.hasAttribute("download")) {
      return;
    }

    event.preventDefault();
    startTireTransition(link.href, link.dataset.transitionColor || "#000000");
  });

  window.addEventListener("pageshow", function (event) {
    if (!event.persisted) return;
    isRunning = false;
    carCanvas.remove();
    canvas.style.transition = "none";
    canvas.style.opacity = "1";
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  });
})();
