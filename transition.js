(function () {
  const canvas = document.createElement("canvas");
  canvas.id = "tireCanvas";
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    zIndex: "2147483647",
    pointerEvents: "none"
  });
  document.body.append(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  const incomingColor = sessionStorage.getItem("tireTransitionColor");
  if (incomingColor) {
    sessionStorage.removeItem("tireTransitionColor");
    const fadeStarted = performance.now();
    const fadeDuration = 650;

    function fadeInDestination(now) {
      const progress = Math.min((now - fadeStarted) / fadeDuration, 1);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1 - progress;
      ctx.fillStyle = incomingColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;

      if (progress < 1) {
        requestAnimationFrame(fadeInDestination);
      }
    }

    ctx.fillStyle = incomingColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    requestAnimationFrame(fadeInDestination);
  }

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
        ctx.fillRect(bx, stagger, blockW, blockH);
      }
    }

    ctx.restore();
  }

  let isRunning = false;

  function startTireTransition(targetUrl, targetColor) {
    if (isRunning) return;
    isRunning = true;

    resize();
    const w = canvas.width;
    const h = canvas.height;
    const diag = Math.hypot(w, h);
    const totalTracks = Math.ceil(w / 60) + 10;
    const tracks = [];

    for (let i = 0; i < totalTracks; i++) {
      const reverse = i % 2 === 1;
      const angle = (reverse ? -Math.PI / 4 : Math.PI / 4) + (Math.random() - 0.5) * 0.3;
      const offset = (i / totalTracks) * (w + h) - h / 2;
      const startX = reverse ? w + 180 - offset * 0.5 : offset - 180;

      tracks.push({
        x: startX,
        y: -180,
        angle: angle,
        width: 240 + Math.random() * 60,
        speed: 45 + Math.random() * 25,
        delay: Math.floor(Math.random() * 25),
        distance: 0,
        maxDistance: diag + 400
      });
    }

    let frame = 0;

    function animate() {
      frame++;
      let active = false;

      for (const track of tracks) {
        if (frame < track.delay) {
          active = true;
          continue;
        }
        if (track.distance < track.maxDistance) {
          active = true;
          const subSteps = 3;
          const stepSize = track.speed / subSteps;

          for (let step = 0; step < subSteps; step++) {
            track.x += Math.sin(track.angle) * stepSize;
            track.y += Math.cos(track.angle) * stepSize;
            track.distance += stepSize;
            drawTireStamp(track.x, track.y, -track.angle, track.width, targetColor);
          }
        }
      }

      if (active) {
        requestAnimationFrame(animate);
      } else {
        ctx.fillStyle = targetColor;
        ctx.fillRect(0, 0, w, h);
        window.setTimeout(function () {
          sessionStorage.setItem("tireTransitionColor", targetColor);
          window.location.href = targetUrl;
        }, 150);
      }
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
    startTireTransition(link.href, link.dataset.transitionColor);
  });

  window.addEventListener("pageshow", function (event) {
    if (event.persisted) {
      isRunning = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  });
})();
