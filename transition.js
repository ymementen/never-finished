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

  const TRANSITION_KEY = "tire-transition-to:";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let incomingColor = null;
  let isRunning = false;
  let finishing = false;
  let targetUrl = "";
  let targetColor = "";

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (incomingColor) {
      ctx.fillStyle = incomingColor;
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }
  resize();

  // Canvas leeg en klaar voor de volgende transitie (blijft in de pagina staan)
  function resetCanvas() {
    if (isRunning) return;
    incomingColor = null;
    if (!canvas.isConnected) document.body.append(canvas);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    canvas.style.transition = "none";
    canvas.style.opacity = "1";
  }

  function drawTireStamp(x, y, angle, trackWidth, color) {
    const tireWidth = trackWidth * 0.36;
    const axleGap = trackWidth * 0.28;
    const columns = 4;
    const groove = 4;
    const blockWidth = (tireWidth - groove * (columns - 1)) / columns;
    const blockHeight = 20;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();

    for (const side of [-1, 1]) {
      const tireCenter = side * (axleGap / 2 + tireWidth / 2);
      for (let column = 0; column < columns; column++) {
        const blockX = tireCenter - tireWidth / 2 + column * (blockWidth + groove);
        const stagger = column === 1 || column === 2 ? 6 : 0;
        ctx.rect(blockX, stagger, blockWidth, blockHeight);
      }
    }

    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function navigateWithCover() {
    if (finishing) return;
    finishing = true;

    const cover = document.createElement("div");
    cover.className = "tire-transition-cover";
    Object.assign(cover.style, {
      position: "fixed",
      inset: "0",
      zIndex: "2147483647",
      pointerEvents: "none",
      backgroundColor: targetColor,
      opacity: "0",
      transition: "opacity 280ms cubic-bezier(0.22, 1, 0.36, 1)"
    });
    document.body.append(cover);

    let navigated = false;
    const navigate = () => {
      if (navigated) return;
      navigated = true;
      const key = TRANSITION_KEY + new URL(targetUrl, window.location.href).href;
      sessionStorage.setItem(key, targetColor);
      window.location.assign(targetUrl);
    };

    cover.addEventListener("transitionend", event => {
      if (event.propertyName === "opacity") navigate();
    }, { once: true });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      cover.style.opacity = "1";
    }));
    window.setTimeout(navigate, 450);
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
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    canvas.style.opacity = "1";
    canvas.style.transition = "opacity 700ms cubic-bezier(0.22, 1, 0.36, 1)";

    const reveal = () => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        canvas.style.opacity = "0";
        window.setTimeout(resetCanvas, 750);   // was: canvas.remove()
      }));
    };
    if (document.readyState === "complete") reveal();
    else window.addEventListener("load", reveal, { once: true });
  }

  revealIncomingTransition();

  function startTireTransition(url, color) {
    if (isRunning) return;
    if (reduceMotion.matches) {
      window.location.assign(url);
      return;
    }

    isRunning = true;
    targetUrl = url;
    targetColor = color;
    incomingColor = null;
    if (!canvas.isConnected) document.body.append(canvas);
    canvas.style.transition = "none";
    canvas.style.opacity = "1";
    resize();

    const width = window.innerWidth;
    const height = window.innerHeight;
    const maxDistance = Math.hypot(width, height) + 400;
    const totalTracks = Math.ceil(width / 72) + 8;
    const stampGap = 18;
    const tracks = [];

    for (let i = 0; i < totalTracks; i++) {
      const reverse = i % 2 === 1;
      const angle = reverse ? -Math.PI / 4 : Math.PI / 4;
      const offset = (i / totalTracks) * (width + height) - height / 2;
      tracks.push({
        x: reverse ? width + 180 - offset * 0.5 : offset - 180,
        y: -180,
        angle,
        width: 260,
        delay: (i / totalTracks) * 100,
        duration: 1650,
        distance: 0
      });
    }

    const startTime = performance.now();
    function animate(now) {
      let active = false;

      for (const track of tracks) {
        const progress = Math.min(1, Math.max(0, (now - startTime - track.delay) / track.duration));
        const eased = progress * progress * (3 - 2 * progress);
        const distance = maxDistance * eased;
        while (track.distance + stampGap <= distance) {
          track.distance += stampGap;
          const x = track.x + Math.sin(track.angle) * track.distance;
          const y = track.y + Math.cos(track.angle) * track.distance;
          drawTireStamp(x, y, -track.angle, track.width, targetColor);
        }
        if (progress < 1) active = true;
      }

      if (active) requestAnimationFrame(animate);
      else navigateWithCover();
    }

    requestAnimationFrame(animate);
  }

  window.addEventListener("resize", () => {
    resize();
    if (isRunning) navigateWithCover();
  });

  document.addEventListener("click", event => {
    const link = event.target.closest("a.tire-transition");
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        link.target && link.target !== "_self" || link.hasAttribute("download")) {
      return;
    }

    event.preventDefault();
    startTireTransition(link.href, link.dataset.transitionColor || "#000000");
  });

  // Terug-knop (pagina komt uit het geheugen): alles resetten
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    isRunning = false;
    finishing = false;
    document.querySelectorAll(".tire-transition-cover").forEach(cover => cover.remove());
    resetCanvas();
  });
})();
