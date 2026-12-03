document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("tireCanvas");
  const ctx = canvas.getContext("2d");

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  // Tekent één enkele band op positie (x, y) onder een bepaalde hoek
  function drawTireStamp(x, y, angle, width) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const treadBlocks = 5;
    const gap = 4;
    const blockWidth = (width - gap * (treadBlocks - 1)) / treadBlocks;
    const stepLength = 22;

    ctx.fillStyle = "#0a0a0a"; // Diep rubber-zwart

    for (let i = 0; i < treadBlocks; i++) {
      const bx = -width / 2 + i * (blockWidth + gap);
      
      // Schuin profiel voor een rauwe, agressieve bandenlook
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + blockWidth, -4);
      ctx.lineTo(bx + blockWidth, stepLength - 4);
      ctx.lineTo(bx, stepLength);
      ctx.closePath();
      ctx.fill();
    }

    // Subtiele rubber-slijtage/spetters rondom de band
    ctx.fillStyle = "rgba(10, 10, 10, 0.7)";
    for (let j = 0; j < 4; j++) {
      const rx = (Math.random() - 0.5) * (width * 1.15);
      const ry = (Math.random() - 0.5) * stepLength;
      ctx.fillRect(rx, ry, Math.random() * 6 + 2, Math.random() * 6 + 2);
    }

    ctx.restore();
  }

  function startTireTransition(targetUrl) {
    canvas.style.pointerEvents = "all";
    const w = canvas.width;
    const h = canvas.height;
    const diag = Math.hypot(w, h);

    // Aantal sporen afhankelijk van schermbreedte zodat het scherm 100% zwart wordt
    const totalTracks = Math.ceil(w / 75) + 6;
    const tracks = [];

    for (let i = 0; i < totalTracks; i++) {
      // Wissel af tussen schuin van linksboven naar rechtsonder en omgekeerd
      const reverse = i % 2 === 1;
      const baseAngle = reverse ? -Math.PI / 4 : Math.PI / 4;
      const angle = baseAngle + (Math.random() - 0.5) * 0.25;

      // Spreid de startposities over de volledige breedte en hoogte van het scherm
      const offset = (i / totalTracks) * (w + h) - h / 2;
      const startX = reverse ? w + 150 - offset * 0.5 : offset - 150;
      const startY = -150;

      tracks.push({
        x: startX,
        y: startY,
        angle: angle,
        width: 110 + Math.random() * 40, // Brede race-/straatbanden
        speed: 55 + Math.random() * 35,  // Hoge snelheid
        delay: Math.floor(Math.random() * 18), // Staggered start (niet alles tegelijk)
        distance: 0,
        maxDistance: diag + 400
      });
    }

    let frame = 0;

    function animate() {
      frame++;
      let allDone = true;

      tracks.forEach((t) => {
        if (frame < t.delay) {
          allDone = false;
          return;
        }

        if (t.distance < t.maxDistance) {
          allDone = false;
          // Teken in kleine stapjes per frame voor een doorlopend spoor zonder gaten
          const subSteps = 4;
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
        // Zorg dat het allerlaatste stukje 100% egaal zwart is voor de redirect
        ctx.fillStyle = "#0a0a0a";
        ctx.fillRect(0, 0, w, h);
        
        setTimeout(() => {
          window.location.href = targetUrl;
        }, 120);
      }
    }

    requestAnimationFrame(animate);
  }

  // Koppel de overgang aan alle links met class "tire-transition"
  document.querySelectorAll("a.tire-transition").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const target = link.getAttribute("href");
      startTireTransition(target);
    });
  });

  // Fix voor de browser 'Terug'-knop (bfcache), zodat het scherm niet zwart blijft als je teruggaat
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.style.pointerEvents = "none";
    }
  });
});
