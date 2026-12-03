<!DOCTYPE html>
<html lang="nl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Hamburger Menu Overgang</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      min-height: 100vh;
      background: #e5e5e5;
      color: #000000;
      font-family: Arial, sans-serif;
    }

    .hamburger-btn {
      position: fixed;
      top: 24px;
      right: 24px;
      z-index: 10000;
      width: 52px;
      height: 52px;
      background: #000000;
      color: #ffffff;
      border: none;
      font-size: 22px;
      font-weight: 800;
      cursor: pointer;
    }

    .menu-drawer {
      position: fixed;
      inset: 0;
      z-index: 9999;
      background: #111111;
      color: #ffffff;
      display: none;
      flex-direction: column;
      justify-content: center;
      padding: 48px;
      gap: 20px;
    }

    .menu-drawer.open {
      display: flex;
    }

    .menu-link {
      color: #ffffff;
      text-decoration: none;
      font-size: clamp(2.5rem, 8vw, 5rem);
      font-weight: 900;
      letter-spacing: -0.03em;
      text-transform: uppercase;
      width: fit-content;
    }

    .menu-link:hover {
      text-decoration: underline;
    }

    #tireCanvas {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      z-index: 2147483647;
      pointer-events: none;
    }
  </style>
</head>
<body>

  <button type="button" class="hamburger-btn" id="hamburgerBtn" aria-label="Menu">☰</button>

  <nav class="menu-drawer" id="menuDrawer">
    <a href="cars/car-1.html" class="menu-link tire-transition">1</a>
    <a href="cars/car-2.html" class="menu-link">2</a>
    <a href="cars/car-3.html" class="menu-link">3</a>
  </nav>

  <canvas id="tireCanvas"></canvas>

  <script>
    (function () {
      const hamburgerBtn = document.getElementById("hamburgerBtn");
      const menuDrawer = document.getElementById("menuDrawer");
      const canvas = document.getElementById("tireCanvas");
      const ctx = canvas.getContext("2d");

      hamburgerBtn.addEventListener("click", function () {
        menuDrawer.classList.toggle("open");
      });

      function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
      resize();
      window.addEventListener("resize", resize);

      function drawTireStamp(x, y, angle, trackWidth) {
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

            ctx.fillStyle = "#222222";
            ctx.fillRect(bx - 1, stagger - 1, blockW + 2, blockH + 2);

            ctx.fillStyle = "#000000";
            ctx.fillRect(bx, stagger, blockW, blockH);
          }
        }

        ctx.restore();
      }

      let isRunning = false;

      function startTireTransition(targetUrl) {
        if (isRunning) return;
        isRunning = true;

        resize();
        canvas.style.pointerEvents = "all";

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

          for (let i = 0; i < tracks.length; i++) {
            const t = tracks[i];
            if (frame < t.delay) {
              active = true;
              continue;
            }
            if (t.distance < t.maxDistance) {
              active = true;
              const subSteps = 3;
              const stepSize = t.speed / subSteps;

              for (let s = 0; s < subSteps; s++) {
                t.x += Math.sin(t.angle) * stepSize;
                t.y += Math.cos(t.angle) * stepSize;
                t.distance += stepSize;
                drawTireStamp(t.x, t.y, -t.angle, t.width);
              }
            }
          }

          if (active) {
            requestAnimationFrame(animate);
          } else {
            ctx.fillStyle = "#000000";
            ctx.fillRect(0, 0, w, h);

            setTimeout(function () {
              window.location.href = targetUrl;
            }, 150);
          }
        }

        requestAnimationFrame(animate);
      }

      document.addEventListener("click", function (e) {
        const link = e.target.closest("a.tire-transition");
        if (!link) return;

        e.preventDefault();
        const target = link.getAttribute("href") || "cars/car-1.html";
        startTireTransition(target);
      });

      window.addEventListener("pageshow", function (e) {
        if (e.persisted) {
          isRunning = false;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          canvas.style.pointerEvents = "none";
        }
      });
    })();
  </script>
</body>
</html>
