// Tekent een simpel, strak bandenprofiel (linker- en rechterband samen)
  function drawTireStamp(x, y, angle, trackWidth) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.fillStyle = "#0a0a0a";

    const singleTireWidth = trackWidth * 0.36; // Breedte van 1 band
    const axleGap = trackWidth * 0.28;         // Ruimte tussen linker- en rechterband
    const treadCols = 4;                       // 4 simpele blokken naast elkaar per band
    const groove = 4;                          // Ruimte tussen de profielblokken
    const blockW = (singleTireWidth - groove * (treadCols - 1)) / treadCols;
    const blockH = 14;                         // Hoogte van één profielblok

    // Teken zowel de linkerband (-1) als de rechterband (1)
    [-1, 1].forEach((side) => {
      const tireCenter = side * (axleGap / 2 + singleTireWidth / 2);

      for (let i = 0; i < treadCols; i++) {
        const bx = tireCenter - singleTireWidth / 2 + i * (blockW + groove);
        // Verspring de middelste blokken iets voor een herkenbaar bandenpatroon
        const stagger = i === 1 || i === 2 ? 5 : 0;

        ctx.fillRect(bx, stagger, blockW, blockH);
      }
    });

    ctx.restore();
  }
