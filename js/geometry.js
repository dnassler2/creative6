(function (ns) {
  'use strict';

  const randRange = (min, max) => min + Math.random() * (max - min);
  const randInt = (min, max) => Math.floor(randRange(min, max + 1));
  const randChoice = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

  const easing = {
    easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
    easeInOutQuart: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
    easeOutExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  };

  function computeBounds(vertices) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [x, y] of vertices) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    return {
      minX,
      minY,
      maxX,
      maxY,
      width: maxX - minX,
      height: maxY - minY,
      cx: (minX + maxX) * 0.5,
      cy: (minY + maxY) * 0.5,
    };
  }

  /**
   * Generate a blocking zone (square, rectangle, or right triangle)
   * snapped to a 3x3 or 4x4 grid, covering ~20%–45% of the viewport.
   */
  function createGridZoneGeometry(kind, gridSize, viewportAspect, lastSlotKey) {
    const segs = gridSize === 4 ? 4 : 3;
    const totalCells = segs * segs;

    // Candidate (spanC, spanR) pairs that yield ~20%–45% viewport area
    let candidates = [];
    if (segs === 3) {
      if (kind === 'triangle') {
        // Triangle area = 0.5 * spanC * spanR / 9 -> target 4..8 cell-box
        candidates = [[2, 2], [2, 3], [3, 2]];
      } else if (kind === 'square') {
        candidates = [[1, 2], [2, 2], [2, 1]];
      } else {
        // Rectangle: 2..4 cells out of 9 (22%..44%)
        candidates = [[1, 2], [2, 1], [1, 3], [3, 1], [2, 2]];
      }
    } else {
      // 4x4 grid (16 cells): 20%–45% is ~3.2..7.2 cells
      if (kind === 'triangle') {
        // Triangle area = 0.5 * spanC * spanR / 16 -> target 7..12 cell-box
        candidates = [[3, 3], [3, 4], [4, 3], [2, 4], [4, 2]];
      } else if (kind === 'square') {
        candidates = [[2, 2], [2, 3], [3, 2]];
      } else {
        // Rectangle: 4..7 cells out of 16 (25%..43.75%)
        candidates = [[2, 2], [1, 4], [4, 1], [2, 3], [3, 2]];
      }
    }

    // For 'square', pick the candidate whose visual aspect is closest to 1:1
    let spanC;
    let spanR;
    if (kind === 'square') {
      const aspect = Math.max(0.5, viewportAspect || 1.5);
      candidates.sort((a, b) => {
        const errA = Math.abs((a[0] * aspect) / a[1] - 1);
        const errB = Math.abs((b[0] * aspect) / b[1] - 1);
        return errA - errB;
      });
      [spanC, spanR] = candidates[0];
    } else {
      [spanC, spanR] = randChoice(candidates);
    }

    // Pick a grid cell origin (col, row) avoiding immediate repeat
    let col = randInt(0, segs - spanC);
    let row = randInt(0, segs - spanR);
    let slotKey = `${col},${row},${spanC},${spanR},${kind}`;
    for (let attempt = 0; attempt < 4 && slotKey === lastSlotKey; attempt++) {
      col = randInt(0, segs - spanC);
      row = randInt(0, segs - spanR);
      slotKey = `${col},${row},${spanC},${spanR},${kind}`;
    }

    const x0 = col / segs;
    const y0 = row / segs;
    const x1 = (col + spanC) / segs;
    const y1 = (row + spanR) / segs;

    let vertices;
    if (kind === 'triangle') {
      const corner = randInt(0, 3);
      if (corner === 0) {
        vertices = [[x0, y0], [x1, y0], [x0, y1]];
      } else if (corner === 1) {
        vertices = [[x0, y0], [x1, y0], [x1, y1]];
      } else if (corner === 2) {
        vertices = [[x1, y0], [x1, y1], [x0, y1]];
      } else {
        vertices = [[x0, y0], [x1, y1], [x0, y1]];
      }
    } else {
      vertices = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ];
    }

    return {
      kind,
      slotKey,
      gridCell: { col, row, spanC, spanR, segs, totalCells },
      vertices,
      bounds: computeBounds(vertices),
    };
  }

  function buildPolygonPath(ctx, vertices, w, h) {
    ctx.beginPath();
    for (let i = 0; i < vertices.length; i++) {
      const x = vertices[i][0] * w;
      const y = vertices[i][1] * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function withZoneClip(ctx, zone, w, h, drawFn) {
    ctx.save();
    buildPolygonPath(ctx, zone.vertices, w, h);
    ctx.clip();
    drawFn();
    ctx.restore();
  }

  ns.geometry = {
    randRange,
    randInt,
    randChoice,
    clamp,
    easing,
    createGridZoneGeometry,
    buildPolygonPath,
    withZoneClip,
  };
})(window.Collage = window.Collage || {});
