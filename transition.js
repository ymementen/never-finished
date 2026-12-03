<!DOCTYPE html>
<html lang="nl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Overgang naar Car 1</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: #f4f4f4;
      font-family: Arial, sans-serif;
    }

    a.tire-transition {
      display: inline-block;
      padding: 16px 28px;
      background: #111111;
      color: #ffffff;
      text-decoration: none;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      cursor: pointer;
    }

    #tireCanvas {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      z-index: 99999;
      pointer-events: none;
    }
  </style>
</head>
<body>

  <a href="cars/car-1.html" class="tire-transition">BEKIJK CAR 1</a>

  <canvas id="tireCanvas"></canvas>

  <script>
    document.addEventListener("DOMContentLoaded", () => {
      const canvas = document.getElementById("tireCanvas");
      const ctx = canvas.getContext("2d");
      let isTransitioning = false;

      function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
      window.addEventListener("resize", resize);
      resize();

      function drawTireStamp(x, y, angle, trackWidth) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);

        ctx.fillStyle = "#0a0a0a";

        const singleTireWidth = trackWidth * 0.36;
        const axleGap = trackWidth * 0.28;
        const treadCols = 4;
        const groove = 4;
        const blockW = (singleTireWidth - groove * (treadCols - 1)) / treadCols;
        const blockH = 14;

        [-1, 1].forEach((side) => {
          const tireCenter = side * (axleGap / 2 + singleTireWidth / 2);

          for (let i = 0; i < treadCols; i++) {
            const bx = tireCenter - singleTireWidth / 2 + i * (blockW + groove);
            const stagger = i === 1 || i === 2 ? 5 : 0;

            ctx.fillRect(bx, stagger, blockW, blockH);
          }
        });

        ctx.restore();
      }

      function startTireTransition(targetUrl) {
        if (isTransitioning) return;
        isTransitioning = true;

        canvas.style.pointerEvents = "all";
        const w = canvas.width;
        const h = canvas.height;
        const diag = Math.hypot(w, h);

        const totalTracks = Math.ceil(w / 75) + 6;
        const tracks = [];

        for (let i = 0; i < totalTracks; i++) {
          const reverse = i % 2 === 1;
          const baseAngle = reverse ? -Math.PI / 4 : Math.PI / 4;
          const angle = baseAngle + (Math.random() - 0.5) * 0.25;

          const offset = (i / totalTracks) * (w + h) - h / 2;
          const startX = reverse ? w + 150 - offset * 0.5 : offset - 150;
          const startY = -150;

          tracks.push({
            x: startX,
            y: startY,
            angle: angle,
            width: 220 + Math.random() * 50,
            speed: 65 + Math.random() * 35,
            delay: Math.floor(Math.random() * 14),
            distance: 0,
            maxDistance: diag + 350
          });
        }

        let frame = 0;
        let redirected = false;

        function goToPage() {
          if (redirected) return;
          redirected = true;
          ctx.fillStyle = "#0a0a0a";
          ctx.fillRect(0, 0, w, h);
          window.location.assign(targetUrl);
        }

        // Harde garantie dat hij na max 1.1 seconde altijd naar cars/car-1.html gaat
        setTimeout(goToPage, 1100);

        function animate() {
          if (redirected) return;
          frame++;
          let allDone = true;

          tracks.forEach((t) => {
            if (frame < t.delay) {
              allDone = false;
              return;
            }

            if (t.distance < t.maxDistance) {
              allDone = false;
              const subSteps = 3;
              const stepSize = t.speed / subSteps;

              for (let s = 0; s < subSteps; s++) {
                t.x += Math.sin(t.angle) * stepSize;
                t.y += Math.cos(t.angle) * stepSize;
                t.distance += stepSize;
                drawTireStamp(t.x, t.y, -t.angle, t.width);
              }
            }
          });

          if (!allDone) {
            requestAnimationFrame(animate);
          } else {
            goToPage();
          }
        }

        requestAnimationFrame(animate);
      }

      document.querySelectorAll("a.tire-transition").forEach((link) => {
        link.addEventListener("click", (e) => {
          e.preventDefault();
          const target = link.getAttribute("href") || "cars/car-1.html";
          startTireTransition(target);
        });
      });

      window.addEventListener("pageshow", (event) => {
        if (event.persisted) {
          isTransitioning = false;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          canvas.style.pointerEvents = "none";
        }
      });
    });
  </script>
</body>
</html>
