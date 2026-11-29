(function (ns) {
  'use strict';

  const { randRange, randInt, randChoice, clamp, easing, buildPolygonPath, withZoneClip } = ns.geometry;
  const { pickContrastColor } = ns.palettes;

  const GLYPH_POOL = ['A', 'B', 'E', 'G', 'H', 'K', 'M', 'O', 'R', 'S', 'X', 'Z', '0', '3', '5', '7', '+', '×', '//'];
  const SCRAMBLE_CHARS = '{}[]<>/\\|+=-_.~^!*():'.split('');

  function pickCharSubset(minCount, maxCount) {
    const copy = [...SCRAMBLE_CHARS];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, randInt(minCount, maxCount));
  }

  /**
   * Generate interior motifs and bold structural lines for a grid-aligned zone.
   */
  function generateZoneFeatures(zone, palette, options = {}) {
    const { isKinetic = false, allowStripes = true, allowSine = true, allowChecker = true, allowScramble = true } = options;
    const features = [];
    const fill = zone.color;

    // 1. Primary interior motif: pick ONE focal treatment so zones stay clean and uncrowded
    const motifPool = ['nestedShape', 'quarterArc', 'arcs', 'sun', 'thickLines', 'dashedLines', 'dotGrid', 'glyphs', 'circuitDiagram'];
    if (allowStripes) motifPool.push('stripes');
    if (allowSine) motifPool.push('sineWaves');
    if (allowChecker) motifPool.push('checkerboard');
    if (allowScramble) motifPool.push('charScramble');

    const primaryMotif = randChoice(motifPool);

    if (primaryMotif === 'nestedShape') {
      const shapeType = randChoice(['circle', 'semicircle', 'rect', 'triangle']);
      features.push({
        type: 'nestedShape',
        shapeType,
        color: pickContrastColor(palette, fill, { includeGround: true, minContrast: 1.85 }),
        relX: randChoice([0.3, 0.5, 0.7]),
        relY: randChoice([0.3, 0.5, 0.7]),
        relSize: randRange(0.32, 0.58),
        rotation: randChoice([0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]),
      });
    } else if (primaryMotif === 'quarterArc') {
      features.push({
        type: 'quarterArc',
        color: pickContrastColor(palette, fill, {
          preferAccent: Math.random() < 0.35,
          includeGround: true,
          minContrast: 1.85,
        }),
        corner: randInt(0, 3),
        radiusScale: randRange(0.55, 0.92),
      });
    } else if (primaryMotif === 'arcs') {
      features.push({
        type: 'arcs',
        color: pickContrastColor(palette, fill, {
          preferAccent: Math.random() < 0.35,
          includeGround: true,
          minContrast: 1.85,
        }),
        variant: randChoice(['concentric', 'sweep', 'opposing']),
        count: randInt(2, 4),
        corner: randInt(0, 3),
        startAngle: randChoice([0, Math.PI * 0.25, Math.PI * 0.5, Math.PI, Math.PI * 1.5]),
        sweepAngle: randChoice([Math.PI * 0.5, Math.PI * 0.75, Math.PI, Math.PI * 1.35]),
        lineWidthNorm: randRange(0.014, 0.032),
        rotSpeed: isKinetic ? randChoice([-1, 1]) * randRange(0.08, 0.18) : 0,
      });
    } else if (primaryMotif === 'sun') {
      features.push({
        type: 'sun',
        color: pickContrastColor(palette, fill, {
          preferAccent: Math.random() < 0.45,
          includeGround: true,
          minContrast: 1.85,
        }),
        relX: randChoice([0.28, 0.5, 0.72]),
        relY: randChoice([0.28, 0.5, 0.72]),
        coreScale: randRange(0.14, 0.22),
        rayScale: randRange(0.36, 0.52),
        rayCount: randChoice([8, 10, 12, 16]),
        lineWidthNorm: randRange(0.018, 0.036),
        rotSpeed: isKinetic ? randChoice([-1, 1]) * randRange(0.06, 0.14) : 0,
      });
    } else if (primaryMotif === 'thickLines') {
      features.push({
        type: 'thickLines',
        color: pickContrastColor(palette, fill, {
          preferAccent: Math.random() < 0.3,
          includeGround: true,
          minContrast: 1.9,
        }),
        variant: randChoice(['doubleRule', 'lBracket', 'crossRule', 'singleHeavy']),
        thicknessNorm: randRange(0.022, 0.044),
        horizontal: Math.random() < 0.5,
        posNorm: randChoice([0.28, 0.5, 0.72]),
      });
    } else if (primaryMotif === 'stripes') {
      features.push({
        type: 'stripes',
        color: pickContrastColor(palette, fill, {
          includeGround: true,
          minContrast: 1.85,
        }),
        angleDeg: randChoice([0, 90, 45, -45]),
        barWidthNorm: randRange(0.022, 0.038),
        gapNorm: randRange(0.028, 0.048),
        bandCoverage: randRange(0.42, 0.78),
        bandOffset: randRange(-0.15, 0.15),
        driftSpeed: isKinetic ? randChoice([-1, 1]) * randRange(0.01, 0.02) : 0,
      });
    } else if (primaryMotif === 'sineWaves') {
      features.push({
        type: 'sineWaves',
        color: pickContrastColor(palette, fill, {
          preferAccent: Math.random() < 0.45,
          includeGround: true,
          minContrast: 1.9,
        }),
        count: randInt(1, 3),
        amplitudeNorm: randRange(0.022, 0.046),
        cycles: randRange(1.5, 3.2),
        lineWidthNorm: randRange(0.01, 0.022),
        spacingNorm: randRange(0.03, 0.052),
        angleDeg: randChoice([0, 0, 90]),
        phaseOffset: randRange(0, Math.PI * 2),
        phaseSpeed: isKinetic ? randChoice([-1, 1]) * randRange(0.65, 1.2) : 0,
      });
    } else if (primaryMotif === 'checkerboard') {
      features.push({
        type: 'checkerboard',
        color: pickContrastColor(palette, fill, {
          includeGround: true,
          minContrast: 1.85,
        }),
        cols: randInt(4, 7),
        coverage: randChoice([0.5, 0.75, 1.0]),
        anchorCorner: randInt(0, 3),
      });
    } else if (primaryMotif === 'dashedLines') {
      features.push({
        type: 'dashedLines',
        color: pickContrastColor(palette, fill, {
          preferAccent: Math.random() < 0.35,
          includeGround: true,
          minContrast: 1.9,
        }),
        count: randInt(1, 3),
        horizontal: Math.random() < 0.5,
        thicknessNorm: randRange(0.012, 0.026),
        dashLenNorm: randRange(0.03, 0.06),
        gapLenNorm: randRange(0.02, 0.045),
        spacingNorm: randRange(0.05, 0.09),
        driftSpeed: isKinetic ? randChoice([-1, 1]) * randRange(0.015, 0.03) : 0,
      });
    } else if (primaryMotif === 'dotGrid') {
      features.push({
        type: 'dotGrid',
        color: pickContrastColor(palette, fill, {
          preferAccent: Math.random() < 0.3,
          includeGround: true,
          minContrast: 1.85,
        }),
        cols: randInt(4, 6),
        rows: randInt(3, 5),
        dotScale: randRange(0.22, 0.34),
      });
    } else if (primaryMotif === 'glyphs') {
      const monumental = Math.random() < 0.6;
      const text = monumental
        ? randChoice(GLYPH_POOL)
        : Array.from({ length: randInt(2, 3) }, () => randChoice(GLYPH_POOL)).join('');
      features.push({
        type: 'glyphs',
        color: pickContrastColor(palette, fill, {
          preferAccent: Math.random() < 0.3,
          includeGround: true,
          minContrast: 1.9,
        }),
        text,
        monumental,
        relX: monumental ? randChoice([0.35, 0.5, 0.65]) : randChoice([0.35, 0.5]),
        relY: monumental ? randChoice([0.45, 0.55, 0.7]) : randChoice([0.35, 0.5, 0.65]),
        rotation: monumental ? randChoice([0, 0, -Math.PI * 0.5, Math.PI * 0.5]) : 0,
      });
    } else if (primaryMotif === 'circuitDiagram') {
      const preset = randChoice([
        'logicChain',
        'icBus',
        'combinationalTree',
        'srLatch',
        'dFlipFlop',
        'halfAdder',
        'mux2to1',
        'shiftRegister',
      ]);
      const wireColor = pickContrastColor(palette, fill, {
        preferAccent: Math.random() < 0.3,
        includeGround: true,
        minContrast: 1.9,
      });
      features.push({
        type: 'circuitDiagram',
        preset,
        gateKind: randChoice(['and', 'or', 'xor', 'nand']),
        secondGateKind: randChoice(['and', 'or', 'nor', 'xor']),
        latchKind: randChoice(['nand', 'nor']),
        muxInputs: randChoice([2, 4]),
        stages: randChoice([2, 3]),
        pins: randInt(3, 4),
        color: wireColor,
        bgColor: fill,
      });
    } else if (primaryMotif === 'charScramble') {
      const subset = pickCharSubset(4, 9);
      const gridCols = 48;
      const gridRows = 36;
      const rows = [];
      for (let r = 0; r < gridRows; r++) {
        let line = '';
        for (let c = 0; c < gridCols; c++) {
          line += randChoice(subset);
        }
        rows.push(line);
      }
      features.push({
        type: 'charScramble',
        color: pickContrastColor(palette, fill, {
          preferAccent: Math.random() < 0.25,
          includeGround: true,
          minContrast: 1.85,
        }),
        cellSizeNorm: randRange(0.022, 0.034),
        rows,
      });
    }

    // 2. Standalone bold architectural bar intersecting or anchoring the zone (50% chance)
    const structuralBars = [];
    if (Math.random() < 0.5) {
      const barColor = pickContrastColor(palette, fill, {
        preferAccent: Math.random() < 0.35,
        includeGround: false,
        minContrast: 1.75,
      });
      structuralBars.push({
        color: barColor,
        horizontal: Math.random() < 0.5,
        thicknessNorm: randRange(0.018, 0.038),
        posNorm: randChoice([0.0, 0.33, 0.5, 0.67, 1.0]),
        spanStart: randRange(-0.06, 0.1),
        spanEnd: randRange(0.9, 1.06),
      });
    }

    return { features, structuralBars };
  }

  function drawNestedShape(ctx, feature, bounds, w, h, revealP) {
    const bx = bounds.minX * w;
    const by = bounds.minY * h;
    const bw = bounds.width * w;
    const bh = bounds.height * h;
    const cx = bx + bw * feature.relX;
    const cy = by + bh * feature.relY;
    const size = Math.min(bw, bh) * feature.relSize * easing.easeOutCubic(revealP);

    if (size <= 0.5) return;

    ctx.save();
    ctx.fillStyle = feature.color;
    ctx.translate(cx, cy);
    ctx.rotate(feature.rotation);

    if (feature.shapeType === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (feature.shapeType === 'semicircle') {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.55, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    } else if (feature.shapeType === 'rect') {
      ctx.fillRect(-size * 0.6, -size * 0.36, size * 1.2, size * 0.72);
    } else {
      ctx.beginPath();
      ctx.moveTo(-size * 0.55, size * 0.45);
      ctx.lineTo(0, -size * 0.55);
      ctx.lineTo(size * 0.55, size * 0.45);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function drawQuarterArc(ctx, feature, bounds, w, h, revealP) {
    const bx = bounds.minX * w;
    const by = bounds.minY * h;
    const bw = bounds.width * w;
    const bh = bounds.height * h;
    const r = Math.min(bw, bh) * feature.radiusScale * easing.easeOutCubic(revealP);
    if (r <= 1) return;

    const corners = [
      [bx, by, 0, Math.PI * 0.5],
      [bx + bw, by, Math.PI * 0.5, Math.PI],
      [bx + bw, by + bh, Math.PI, Math.PI * 1.5],
      [bx, by + bh, Math.PI * 1.5, Math.PI * 2],
    ];
    const [cx, cy, a0, a1] = corners[feature.corner % 4];

    ctx.save();
    ctx.fillStyle = feature.color;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, a0, a1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawThickLines(ctx, feature, bounds, w, h, revealP) {
    const minDim = Math.min(w, h);
    const thickness = Math.max(6, feature.thicknessNorm * minDim);
    const p = easing.easeOutCubic(revealP);
    const bx = bounds.minX * w;
    const by = bounds.minY * h;
    const bw = bounds.width * w;
    const bh = bounds.height * h;

    ctx.save();
    ctx.fillStyle = feature.color;

    if (feature.variant === 'singleHeavy') {
      if (feature.horizontal) {
        const y = by + bh * feature.posNorm - thickness * 0.5;
        ctx.fillRect(bx, y, bw * p, thickness);
      } else {
        const x = bx + bw * feature.posNorm - thickness * 0.5;
        ctx.fillRect(x, by, thickness, bh * p);
      }
    } else if (feature.variant === 'doubleRule') {
      const offset = thickness * 1.4;
      if (feature.horizontal) {
        const cy = by + bh * feature.posNorm;
        ctx.fillRect(bx, cy - offset - thickness * 0.5, bw * p, thickness);
        ctx.fillRect(bx, cy + offset - thickness * 0.5, bw * p, thickness);
      } else {
        const cx = bx + bw * feature.posNorm;
        ctx.fillRect(cx - offset - thickness * 0.5, by, thickness, bh * p);
        ctx.fillRect(cx + offset - thickness * 0.5, by, thickness, bh * p);
      }
    } else if (feature.variant === 'lBracket') {
      const armW = bw * 0.65 * p;
      const armH = bh * 0.65 * p;
      const padX = bw * 0.16;
      const padY = bh * 0.16;
      ctx.fillRect(bx + padX, by + padY, armW, thickness);
      ctx.fillRect(bx + padX, by + padY, thickness, armH);
    } else {
      // crossRule
      const cy = by + bh * feature.posNorm - thickness * 0.5;
      const cx = bx + bw * (1 - feature.posNorm) - thickness * 0.5;
      ctx.fillRect(bx, cy, bw * p, thickness);
      ctx.fillRect(cx, by, thickness, bh * p);
    }

    ctx.restore();
  }

  function drawStripeSet(ctx, feature, bounds, w, h, simSec, revealP) {
    const minDim = Math.min(w, h);
    const barW = Math.max(5, feature.barWidthNorm * minDim);
    const gap = Math.max(7, feature.gapNorm * minDim);
    const step = barW + gap;

    const cx = bounds.cx * w;
    const cy = bounds.cy * h;
    const bw = bounds.width * w;
    const bh = bounds.height * h;
    const diag = Math.hypot(bw, bh) * 1.1;

    const driftPx = ((feature.driftSpeed * simSec * minDim) % step + step) % step;
    const bandHalf = diag * 0.5 * feature.bandCoverage * easing.easeOutCubic(revealP);
    const centerShift = feature.bandOffset * diag * 0.5;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((feature.angleDeg * Math.PI) / 180);
    ctx.fillStyle = feature.color;

    const start = -bandHalf + centerShift - step;
    const end = bandHalf + centerShift + step;

    for (let x = start; x <= end; x += step) {
      const drawX = x + driftPx;
      ctx.fillRect(drawX, -diag * 0.6, barW, diag * 1.2);
    }

    ctx.restore();
  }

  function drawSineWaves(ctx, feature, bounds, w, h, simSec, revealP) {
    const minDim = Math.min(w, h);
    const bw = bounds.width * w;
    const bh = bounds.height * h;
    const cx = bounds.cx * w;
    const cy = bounds.cy * h;
    const span = Math.hypot(bw, bh) * 1.1;

    const amp = feature.amplitudeNorm * minDim * easing.easeOutCubic(revealP);
    const lineW = Math.max(3, feature.lineWidthNorm * minDim);
    const spacing = Math.max(lineW * 2.0, feature.spacingNorm * minDim);
    const phase = feature.phaseOffset + feature.phaseSpeed * simSec;
    const halfCount = (feature.count - 1) * 0.5;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((feature.angleDeg * Math.PI) / 180);
    ctx.strokeStyle = feature.color;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const samples = 72;
    const xStart = -span * 0.5;

    for (let i = 0; i < feature.count; i++) {
      const yBase = (i - halfCount) * spacing;
      ctx.beginPath();
      for (let s = 0; s <= samples; s++) {
        const t = s / samples;
        const x = xStart + t * span;
        const y = yBase + Math.sin(t * Math.PI * 2 * feature.cycles + phase) * amp;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawStructuralBar(ctx, bar, bounds, w, h, revealP) {
    const minDim = Math.min(w, h);
    const thickness = Math.max(6, bar.thicknessNorm * minDim);
    const p = easing.easeOutCubic(revealP);

    ctx.save();
    ctx.fillStyle = bar.color;

    if (bar.horizontal) {
      const x0 = (bounds.minX + bounds.width * bar.spanStart) * w;
      const fullW = bounds.width * (bar.spanEnd - bar.spanStart) * w;
      const y = (bounds.minY + bounds.height * bar.posNorm) * h - thickness * 0.5;
      ctx.fillRect(x0, y, fullW * p, thickness);
    } else {
      const y0 = (bounds.minY + bounds.height * bar.spanStart) * h;
      const fullH = bounds.height * (bar.spanEnd - bar.spanStart) * h;
      const x = (bounds.minX + bounds.width * bar.posNorm) * w - thickness * 0.5;
      ctx.fillRect(x, y0, thickness, fullH * p);
    }

    ctx.restore();
  }

  function drawCheckerboard(ctx, feature, bounds, w, h, revealP) {
    const bx = bounds.minX * w;
    const by = bounds.minY * h;
    const bw = bounds.width * w;
    const bh = bounds.height * h;
    const p = easing.easeOutCubic(revealP);

    const areaW = bw * feature.coverage;
    const areaH = bh * feature.coverage;
    const cellSize = Math.max(8, areaW / feature.cols);
    const rows = Math.ceil(areaH / cellSize);

    const startX = feature.anchorCorner === 1 || feature.anchorCorner === 2 ? bx + bw - areaW : bx;
    const startY = feature.anchorCorner === 2 || feature.anchorCorner === 3 ? by + bh - areaH : by;

    ctx.save();
    ctx.fillStyle = feature.color;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < feature.cols; c++) {
        if ((r + c) % 2 === 0) {
          const s = cellSize * p;
          const offset = (cellSize - s) * 0.5;
          ctx.fillRect(startX + c * cellSize + offset, startY + r * cellSize + offset, s, s);
        }
      }
    }
    ctx.restore();
  }

  function drawDashedLines(ctx, feature, bounds, w, h, simSec, revealP) {
    const minDim = Math.min(w, h);
    const bx = bounds.minX * w;
    const by = bounds.minY * h;
    const bw = bounds.width * w;
    const bh = bounds.height * h;
    const p = easing.easeOutCubic(revealP);

    const lineW = Math.max(4, feature.thicknessNorm * minDim);
    const dashLen = Math.max(10, feature.dashLenNorm * minDim);
    const gapLen = Math.max(8, feature.gapLenNorm * minDim);
    const spacing = Math.max(lineW * 2.2, feature.spacingNorm * minDim);
    const halfCount = (feature.count - 1) * 0.5;

    ctx.save();
    ctx.strokeStyle = feature.color;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'butt';
    ctx.setLineDash([dashLen, gapLen]);
    ctx.lineDashOffset = -(feature.driftSpeed * simSec * minDim);

    for (let i = 0; i < feature.count; i++) {
      const offset = (i - halfCount) * spacing;
      ctx.beginPath();
      if (feature.horizontal) {
        const y = by + bh * 0.5 + offset;
        ctx.moveTo(bx, y);
        ctx.lineTo(bx + bw * p, y);
      } else {
        const x = bx + bw * 0.5 + offset;
        ctx.moveTo(x, by);
        ctx.lineTo(x, by + bh * p);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawDotGrid(ctx, feature, bounds, w, h, revealP) {
    const bx = bounds.minX * w;
    const by = bounds.minY * h;
    const bw = bounds.width * w;
    const bh = bounds.height * h;
    const p = easing.easeOutCubic(revealP);

    const padX = bw * 0.14;
    const padY = bh * 0.14;
    const innerW = bw - padX * 2;
    const innerH = bh - padY * 2;
    const stepX = feature.cols > 1 ? innerW / (feature.cols - 1) : 0;
    const stepY = feature.rows > 1 ? innerH / (feature.rows - 1) : 0;
    const radius = Math.max(2.5, Math.min(stepX || innerW, stepY || innerH) * feature.dotScale * p);

    ctx.save();
    ctx.fillStyle = feature.color;
    for (let r = 0; r < feature.rows; r++) {
      for (let c = 0; c < feature.cols; c++) {
        const cx = bx + padX + c * stepX;
        const cy = by + padY + r * stepY;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawGlyphs(ctx, feature, bounds, w, h, revealP) {
    const bx = bounds.minX * w;
    const by = bounds.minY * h;
    const bw = bounds.width * w;
    const bh = bounds.height * h;
    const p = easing.easeOutCubic(revealP);

    const baseDim = Math.min(bw, bh);
    const fontSize = Math.max(24, baseDim * (feature.monumental ? 0.88 : 0.34) * p);
    const cx = bx + bw * feature.relX;
    const cy = by + bh * feature.relY;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(feature.rotation);
    ctx.fillStyle = feature.color;
    ctx.font = `800 ${fontSize}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(feature.text, 0, 0);
    ctx.restore();
  }

  function drawLogicGate(ctx, kind, cx, cy, unit, bgColor) {
    const gw = unit * 1.35;
    const gh = unit * 1.15;
    const r = gh * 0.5;
    const bubR = Math.max(3, ctx.lineWidth * 1.15);
    ctx.fillStyle = bgColor;

    if (kind === 'and' || kind === 'nand') {
      ctx.beginPath();
      ctx.moveTo(cx - gw * 0.42, cy - r);
      ctx.lineTo(cx + gw * 0.08, cy - r);
      ctx.arc(cx + gw * 0.08, cy, r, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.lineTo(cx - gw * 0.42, cy + r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      let outX = cx + gw * 0.08 + r;
      if (kind === 'nand') {
        ctx.beginPath();
        ctx.arc(outX + bubR, cy, bubR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        outX += bubR * 2;
      }

      return {
        in1: [cx - gw * 0.42, cy - r * 0.46],
        in2: [cx - gw * 0.42, cy + r * 0.46],
        out: [outX, cy],
      };
    }

    if (kind === 'or' || kind === 'nor' || kind === 'xor') {
      const shieldShift = kind === 'xor' ? gw * 0.13 : 0;
      if (kind === 'xor') {
        ctx.beginPath();
        ctx.moveTo(cx - gw * 0.55, cy - r);
        ctx.quadraticCurveTo(cx - gw * 0.28, cy, cx - gw * 0.55, cy + r);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.moveTo(cx - gw * 0.45 + shieldShift * 0.4, cy - r);
      ctx.quadraticCurveTo(cx + gw * 0.14, cy - r, cx + gw * 0.52, cy);
      ctx.quadraticCurveTo(cx + gw * 0.14, cy + r, cx - gw * 0.45 + shieldShift * 0.4, cy + r);
      ctx.quadraticCurveTo(cx - gw * 0.18 + shieldShift * 0.4, cy, cx - gw * 0.45 + shieldShift * 0.4, cy - r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      let outX = cx + gw * 0.52;
      if (kind === 'nor') {
        ctx.beginPath();
        ctx.arc(outX + bubR, cy, bubR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        outX += bubR * 2;
      }

      const inX = kind === 'xor' ? cx - gw * 0.44 : cx - gw * 0.34;
      return {
        in1: [inX, cy - r * 0.46],
        in2: [inX, cy + r * 0.46],
        out: [outX, cy],
      };
    }

    // NOT gate
    const s = unit * 0.95;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.48, cy - s * 0.46);
    ctx.lineTo(cx + s * 0.42, cy);
    ctx.lineTo(cx - s * 0.48, cy + s * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx + s * 0.42 + bubR, cy, bubR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    return {
      in1: [cx - s * 0.48, cy],
      out: [cx + s * 0.42 + bubR * 2, cy],
    };
  }

  function drawCircuitDiagram(ctx, feature, bounds, w, h, revealP) {
    const minDim = Math.min(w, h);
    const bx = bounds.minX * w;
    const by = bounds.minY * h;
    const bw = bounds.width * w;
    const bh = bounds.height * h;
    const p = easing.easeOutCubic(revealP);

    const lineW = Math.max(2.2, minDim * 0.0055);
    const padR = Math.max(3.8, lineW * 1.55);
    const unit = Math.min(bw, bh) * 0.15;

    ctx.save();
    ctx.strokeStyle = feature.color;
    ctx.fillStyle = feature.color;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = p;

    const drawPad = (x, y, style) => {
      ctx.beginPath();
      ctx.arc(x, y, padR, 0, Math.PI * 2);
      if (style === 'solid') {
        ctx.fillStyle = feature.color;
        ctx.fill();
      } else {
        ctx.fillStyle = feature.bgColor;
        ctx.fill();
        ctx.stroke();
      }
    };

    const strokeWire = (pts) => {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
        else ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.stroke();
    };

    if (feature.preset === 'logicChain') {
      // Stage 1: 2-input gate -> Stage 2: NOT inverter -> Output + tapped branch
      const g1 = drawLogicGate(ctx, feature.gateKind, bx + bw * 0.38, by + bh * 0.48, unit, feature.bgColor);
      const g2 = drawLogicGate(ctx, 'not', bx + bw * 0.68, by + bh * 0.48, unit * 0.9, feature.bgColor);

      const inX = bx + bw * 0.13;
      const in1Y = by + bh * 0.30;
      const in2Y = by + bh * 0.66;
      const midInX = (inX + g1.in1[0]) * 0.5;

      strokeWire([[inX, in1Y], [midInX, in1Y], [midInX, g1.in1[1]], g1.in1], 'in');
      strokeWire([[inX, in2Y], [midInX, in2Y], [midInX, g1.in2[1]], g1.in2], 'in');
      drawPad(inX, in1Y, 'hollow', 'in');
      drawPad(inX, in2Y, 'hollow', 'in');

      // Stage 1 -> Stage 2 + branch tap
      strokeWire([g1.out, g2.in1]);
      const tapX = (g1.out[0] + g2.in1[0]) * 0.5;
      const tapY = g1.out[1];
      const tapOutY = by + bh * 0.76;
      const tapEndX = bx + bw * 0.85;
      strokeWire([[tapX, tapY], [tapX, tapOutY], [tapEndX, tapOutY]], 'out');
      drawPad(tapX, tapY, 'solid');
      drawPad(tapEndX, tapOutY, 'hollow', 'out');

      // Stage 2 -> Main output
      const outX = bx + bw * 0.88;
      strokeWire([g2.out, [outX, g2.out[1]]], 'out');
      drawPad(outX, g2.out[1], 'hollow', 'out');
    } else if (feature.preset === 'combinationalTree') {
      // Two input gates feeding a final combiner gate
      const gTop = drawLogicGate(ctx, feature.gateKind, bx + bw * 0.36, by + bh * 0.30, unit * 0.85, feature.bgColor);
      const gBot = drawLogicGate(ctx, feature.secondGateKind, bx + bw * 0.36, by + bh * 0.70, unit * 0.85, feature.bgColor);
      const gOut = drawLogicGate(ctx, feature.gateKind === 'and' ? 'or' : 'and', bx + bw * 0.68, by + bh * 0.50, unit * 0.9, feature.bgColor);

      const inX = bx + bw * 0.12;
      for (const pin of [gTop.in1, gTop.in2, gBot.in1, gBot.in2]) {
        strokeWire([[inX, pin[1]], pin], 'in');
        drawPad(inX, pin[1], 'hollow', 'in');
      }

      const routeX = (gTop.out[0] + gOut.in1[0]) * 0.5;
      strokeWire([gTop.out, [routeX, gTop.out[1]], [routeX, gOut.in1[1]], gOut.in1]);
      strokeWire([gBot.out, [routeX, gBot.out[1]], [routeX, gOut.in2[1]], gOut.in2]);

      const outX = bx + bw * 0.89;
      strokeWire([gOut.out, [outX, gOut.out[1]]], 'out');
      drawPad(outX, gOut.out[1], 'solid', 'out');
    } else if (feature.preset === 'srLatch') {
      // Cross-coupled SR Latch (NAND or NOR)
      const gTop = drawLogicGate(ctx, feature.latchKind, bx + bw * 0.50, by + bh * 0.28, unit * 0.9, feature.bgColor);
      const gBot = drawLogicGate(ctx, feature.latchKind, bx + bw * 0.50, by + bh * 0.72, unit * 0.9, feature.bgColor);

      const inX = bx + bw * 0.14;
      const outX = bx + bw * 0.86;
      strokeWire([[inX, gTop.in1[1]], gTop.in1], 'in');
      strokeWire([[inX, gBot.in2[1]], gBot.in2], 'in');
      drawPad(inX, gTop.in1[1], 'hollow', 'in');
      drawPad(inX, gBot.in2[1], 'hollow', 'in');

      strokeWire([gTop.out, [outX, gTop.out[1]]], 'out');
      strokeWire([gBot.out, [outX, gBot.out[1]]], 'out');
      drawPad(outX, gTop.out[1], 'hollow', 'out');
      drawPad(outX, gBot.out[1], 'hollow', 'out');

      // Cross-coupled feedback loops
      const tapTopX = gTop.out[0] + unit * 0.35;
      const tapBotX = gBot.out[0] + unit * 0.55;
      const fbLeftTopX = gTop.in2[0] - unit * 0.35;
      const fbLeftBotX = gBot.in1[0] - unit * 0.55;
      const midY1 = by + bh * 0.45;
      const midY2 = by + bh * 0.55;

      strokeWire([[tapTopX, gTop.out[1]], [tapTopX, midY1], [fbLeftBotX, midY2], [fbLeftBotX, gBot.in1[1]], gBot.in1]);
      strokeWire([[tapBotX, gBot.out[1]], [tapBotX, midY2], [fbLeftTopX, midY1], [fbLeftTopX, gTop.in2[1]], gTop.in2]);
      drawPad(tapTopX, gTop.out[1], 'solid');
      drawPad(tapBotX, gBot.out[1], 'solid');
    } else if (feature.preset === 'dFlipFlop') {
      // Clocked D-Flip-Flop with D, CLK notch, Q, Q-bar, SET/RST
      const cx = bx + bw * 0.50;
      const cy = by + bh * 0.50;
      const boxW = unit * 1.9;
      const boxH = unit * 2.1;
      const x0 = cx - boxW * 0.5;
      const y0 = cy - boxH * 0.5;
      const bubR = Math.max(3, lineW * 1.15);

      const dY = y0 + boxH * 0.28;
      const clkY = y0 + boxH * 0.72;
      const qY = y0 + boxH * 0.28;
      const qBarY = y0 + boxH * 0.72;
      const inX = bx + bw * 0.14;
      const outX = bx + bw * 0.86;
      const topPadY = by + bh * 0.13;
      const botPadY = by + bh * 0.87;

      // Wires
      strokeWire([[inX, dY], [x0, dY]], 'in');
      strokeWire([[inX, clkY], [x0, clkY]], 'in');
      strokeWire([[x0 + boxW, qY], [outX, qY]], 'out');
      strokeWire([[x0 + boxW + bubR * 2, qBarY], [outX, qBarY]], 'out');
      strokeWire([[cx, topPadY], [cx, y0]]);
      strokeWire([[cx, y0 + boxH], [cx, botPadY]]);

      drawPad(inX, dY, 'hollow', 'in');
      drawPad(inX, clkY, 'solid', 'in');
      drawPad(outX, qY, 'hollow', 'out');
      drawPad(outX, qBarY, 'hollow', 'out');
      drawPad(cx, topPadY, 'hollow');
      drawPad(cx, botPadY, 'hollow');

      // Flip-flop body
      ctx.fillStyle = feature.bgColor;
      ctx.fillRect(x0, y0, boxW, boxH);
      ctx.strokeRect(x0, y0, boxW, boxH);

      // Clock edge triangle
      const triSize = unit * 0.26;
      ctx.beginPath();
      ctx.moveTo(x0, clkY - triSize);
      ctx.lineTo(x0 + triSize * 1.2, clkY);
      ctx.lineTo(x0, clkY + triSize);
      ctx.stroke();

      // Q-bar inversion bubble
      ctx.beginPath();
      ctx.arc(x0 + boxW + bubR, qBarY, bubR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (feature.preset === 'halfAdder') {
      // Half Adder: XOR (SUM) + AND (CARRY) sharing A & B inputs
      const gSum = drawLogicGate(ctx, 'xor', bx + bw * 0.56, by + bh * 0.31, unit * 0.9, feature.bgColor);
      const gCarry = drawLogicGate(ctx, 'and', bx + bw * 0.56, by + bh * 0.69, unit * 0.9, feature.bgColor);

      const inX = bx + bw * 0.14;
      const outX = bx + bw * 0.88;
      const busAX = bx + bw * 0.28;
      const busBX = bx + bw * 0.36;

      // Input A splits to Sum.in1 & Carry.in1
      strokeWire([[inX, gSum.in1[1]], gSum.in1], 'in');
      strokeWire([[busAX, gSum.in1[1]], [busAX, gCarry.in1[1]], gCarry.in1], 'in');
      drawPad(inX, gSum.in1[1], 'hollow', 'in');
      drawPad(busAX, gSum.in1[1], 'solid', 'in');

      // Input B splits to Carry.in2 & Sum.in2
      strokeWire([[inX, gCarry.in2[1]], gCarry.in2], 'in');
      strokeWire([[busBX, gCarry.in2[1]], [busBX, gSum.in2[1]], gSum.in2], 'in');
      drawPad(inX, gCarry.in2[1], 'hollow', 'in');
      drawPad(busBX, gCarry.in2[1], 'solid', 'in');

      // SUM & CARRY outputs
      strokeWire([gSum.out, [outX, gSum.out[1]]], 'out');
      strokeWire([gCarry.out, [outX, gCarry.out[1]]], 'out');
      drawPad(outX, gSum.out[1], 'solid', 'out');
      drawPad(outX, gCarry.out[1], 'hollow', 'out');
    } else if (feature.preset === 'mux2to1') {
      // 2-to-1 or 4-to-1 Multiplexer trapezoid
      const cx = bx + bw * 0.52;
      const cy = by + bh * 0.46;
      const muxW = unit * 1.4;
      const muxH = unit * 2.2;
      const x0 = cx - muxW * 0.5;
      const x1 = cx + muxW * 0.5;
      const y0 = cy - muxH * 0.5;
      const y1 = cy + muxH * 0.5;
      const taper = muxH * 0.18;

      const inCount = feature.muxInputs || 2;
      const inX = bx + bw * 0.14;
      const outX = bx + bw * 0.88;
      const selY = by + bh * 0.86;

      for (let i = 0; i < inCount; i++) {
        const t = (i + 1) / (inCount + 1);
        const iy = y0 + t * muxH;
        strokeWire([[inX, iy], [x0, iy]], 'in');
        drawPad(inX, iy, 'hollow', 'in');
      }

      // Select line entering bottom sloped edge
      strokeWire([[cx, selY], [cx, y1 - taper * 0.5]], 'in');
      drawPad(cx, selY, 'solid', 'in');

      // Output line
      strokeWire([[x1, cy], [outX, cy]], 'out');
      drawPad(outX, cy, 'hollow', 'out');

      // Trapezoid body
      ctx.fillStyle = feature.bgColor;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y0 + taper);
      ctx.lineTo(x1, y1 - taper);
      ctx.lineTo(x0, y1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (feature.preset === 'shiftRegister') {
      // 2- or 3-stage serial shift register with shared CLK rail
      const stages = feature.stages || 3;
      const boxW = unit * 1.05;
      const boxH = unit * 1.25;
      const gap = unit * 0.55;
      const totalW = stages * boxW + (stages - 1) * gap;
      const startX = bx + bw * 0.5 - totalW * 0.5;
      const cy = by + bh * 0.44;
      const y0 = cy - boxH * 0.5;
      const dY = y0 + boxH * 0.32;
      const clkY = y0 + boxH * 0.72;
      const clkBusY = by + bh * 0.78;
      const inX = bx + bw * 0.10;
      const outX = bx + bw * 0.90;

      // Serial data input & output + inter-stage links
      strokeWire([[inX, dY], [startX, dY]], 'in');
      drawPad(inX, dY, 'hollow', 'in');

      const lastRight = startX + totalW;
      strokeWire([[lastRight, dY], [outX, dY]], 'out');
      drawPad(outX, dY, 'solid', 'out');

      // Shared CLK rail
      const clkInX = bx + bw * 0.14;
      const lastClkX = startX + (stages - 1) * (boxW + gap) - gap * 0.35;
      strokeWire([[clkInX, clkBusY], [lastClkX, clkBusY]], 'in');
      drawPad(clkInX, clkBusY, 'solid', 'in');

      for (let s = 0; s < stages; s++) {
        const sx = startX + s * (boxW + gap);
        if (s > 0) {
          strokeWire([[sx - gap, dY], [sx, dY]]);
        }

        // Tap from CLK bus into stage clock pin
        const tapX = sx - gap * 0.35;
        strokeWire([[tapX, clkBusY], [tapX, clkY], [sx, clkY]], 'in');
        if (s < stages - 1) {
          drawPad(tapX, clkBusY, 'solid', 'in');
        }

        // Stage box
        ctx.fillStyle = feature.bgColor;
        ctx.fillRect(sx, y0, boxW, boxH);
        ctx.strokeRect(sx, y0, boxW, boxH);

        // Clock notch
        const tri = unit * 0.18;
        ctx.beginPath();
        ctx.moveTo(sx, clkY - tri);
        ctx.lineTo(sx + tri * 1.1, clkY);
        ctx.lineTo(sx, clkY + tri);
        ctx.stroke();
      }
    } else {
      // icBus: IC package with every pin routed cleanly to terminal pads/rails
      const cx = bx + bw * 0.50;
      const cy = by + bh * 0.50;
      const chipW = unit * 2.1;
      const chipH = unit * 1.35;
      const x0 = cx - chipW * 0.5;
      const y0 = cy - chipH * 0.5;
      const pinCount = feature.pins || 3;

      for (let i = 0; i < pinCount; i++) {
        const t = (i + 1) / (pinCount + 1);
        const px = x0 + t * chipW;
        const spreadX = bx + bw * (0.20 + t * 0.60);
        const topPadY = by + bh * 0.16;
        const botPadY = by + bh * 0.84;
        const topElbowY = y0 - unit * 0.35;
        const botElbowY = y0 + chipH + unit * 0.35;

        strokeWire([[px, y0], [px, topElbowY], [spreadX, topElbowY], [spreadX, topPadY]], 'in');
        drawPad(spreadX, topPadY, i === 0 ? 'solid' : 'hollow', 'in');

        strokeWire([[px, y0 + chipH], [px, botElbowY], [spreadX, botElbowY], [spreadX, botPadY]], 'out');
        drawPad(spreadX, botPadY, i === pinCount - 1 ? 'solid' : 'hollow', 'out');
      }

      ctx.fillStyle = feature.bgColor;
      ctx.fillRect(x0, y0, chipW, chipH);
      ctx.strokeRect(x0, y0, chipW, chipH);

      // Pin-1 orientation dot
      ctx.fillStyle = feature.color;
      ctx.beginPath();
      ctx.arc(x0 + unit * 0.28, y0 + unit * 0.28, Math.max(2, lineW * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawArcs(ctx, feature, bounds, w, h, simSec, revealP) {
    const minDim = Math.min(w, h);
    const bx = bounds.minX * w;
    const by = bounds.minY * h;
    const bw = bounds.width * w;
    const bh = bounds.height * h;
    const p = easing.easeOutCubic(revealP);
    const lineW = Math.max(4, feature.lineWidthNorm * minDim);

    ctx.save();
    ctx.strokeStyle = feature.color;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'butt';

    if (feature.variant === 'concentric') {
      const corners = [
        [bx, by, 0, Math.PI * 0.5],
        [bx + bw, by, Math.PI * 0.5, Math.PI],
        [bx + bw, by + bh, Math.PI, Math.PI * 1.5],
        [bx, by + bh, Math.PI * 1.5, Math.PI * 2],
      ];
      const [cx, cy, a0, a1] = corners[feature.corner % 4];
      const maxR = Math.min(bw, bh) * 0.88;
      const step = maxR / (feature.count + 0.5);
      for (let i = 1; i <= feature.count; i++) {
        const r = step * i * p;
        if (r <= lineW) continue;
        ctx.beginPath();
        ctx.arc(cx, cy, r, a0, a0 + (a1 - a0) * p);
        ctx.stroke();
      }
    } else if (feature.variant === 'opposing') {
      const r = Math.min(bw, bh) * 0.48 * p;
      if (r > lineW) {
        const c1x = bx + bw * 0.25;
        const c1y = by + bh * 0.25;
        const c2x = bx + bw * 0.75;
        const c2y = by + bh * 0.75;
        const rot = feature.rotSpeed * simSec;
        ctx.beginPath();
        ctx.arc(c1x, c1y, r, rot, rot + Math.PI * p);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(c2x, c2y, r, Math.PI + rot, Math.PI + rot + Math.PI * p);
        ctx.stroke();
      }
    } else {
      // sweep: bold open sweeping arc centered in the zone
      const cx = bx + bw * 0.5;
      const cy = by + bh * 0.5;
      const r = Math.min(bw, bh) * 0.36;
      const a0 = feature.startAngle + feature.rotSpeed * simSec;
      const a1 = a0 + feature.sweepAngle * p;
      if (r > lineW) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, a0, a1);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawSun(ctx, feature, bounds, w, h, simSec, revealP) {
    const minDim = Math.min(w, h);
    const bx = bounds.minX * w;
    const by = bounds.minY * h;
    const bw = bounds.width * w;
    const bh = bounds.height * h;
    const p = easing.easeOutCubic(revealP);

    const baseDim = Math.min(bw, bh);
    const cx = bx + bw * feature.relX;
    const cy = by + bh * feature.relY;
    const coreR = baseDim * feature.coreScale * p;
    const outerR = Math.hypot(bw, bh) * p;
    const lineW = Math.max(6, feature.lineWidthNorm * minDim);
    const rot = feature.rotSpeed * simSec;

    if (coreR <= 1) return;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = feature.color;
    ctx.strokeStyle = feature.color;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'butt';

    // Radial rays drawn from the sun's center to the clipped edges of the zone
    for (let i = 0; i < feature.rayCount; i++) {
      const angle = (i / feature.rayCount) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cos * outerR, sin * outerR);
      ctx.stroke();
    }

    // Solid center circle
    ctx.beginPath();
    ctx.arc(0, 0, coreR, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawCharScramble(ctx, feature, bounds, w, h, revealP) {
    const minDim = Math.min(w, h);
    const bx = bounds.minX * w;
    const by = bounds.minY * h;
    const bw = bounds.width * w;
    const bh = bounds.height * h;
    const p = easing.easeOutCubic(revealP);

    const cellSize = Math.max(12, feature.cellSizeNorm * minDim);
    const fontSize = Math.max(11, cellSize * 0.78);
    const cols = Math.ceil(bw / cellSize) + 1;
    const rowCount = Math.ceil(bh / cellSize) + 1;
    const sourceRows = feature.rows.length;
    const sourceCols = feature.rows[0].length;

    ctx.save();
    ctx.fillStyle = feature.color;
    ctx.globalAlpha = p * 0.9;
    ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let r = 0; r < rowCount; r++) {
      const line = feature.rows[r % sourceRows];
      const y = by + (r + 0.5) * cellSize;
      for (let c = 0; c < cols; c++) {
        const x = bx + (c + 0.5) * cellSize;
        ctx.fillText(line[c % sourceCols], x, y);
      }
    }

    ctx.restore();
  }

  function renderZone(ctx, zone, w, h, simMs) {
    const rawP = clamp((simMs - zone.createdAt) / zone.transitionDuration, 0, 1);
    const easedP = easing.easeInOutQuart(rawP);
    const detailP = clamp((rawP - 0.18) / 0.82, 0, 1);
    const simSec = simMs * 0.001;

    ctx.save();

    if (zone.transitionType === 'fade') {
      ctx.globalAlpha = easedP;
    } else if (zone.transitionType === 'slide') {
      const tx = zone.slideOffset[0] * w * (1 - easedP);
      const ty = zone.slideOffset[1] * h * (1 - easedP);
      ctx.translate(tx, ty);
    } else if (zone.transitionType === 'wipe') {
      const b = zone.bounds;
      const pad = 4;
      const bx = b.minX * w - pad;
      const by = b.minY * h - pad;
      const bw = b.width * w + pad * 2;
      const bh = b.height * h + pad * 2;
      ctx.beginPath();
      if (zone.wipeDir === 'right') {
        ctx.rect(bx, by, bw * easedP, bh);
      } else if (zone.wipeDir === 'left') {
        ctx.rect(bx + bw * (1 - easedP), by, bw * easedP, bh);
      } else if (zone.wipeDir === 'down') {
        ctx.rect(bx, by, bw, bh * easedP);
      } else {
        ctx.rect(bx, by + bh * (1 - easedP), bw, bh * easedP);
      }
      ctx.clip();
    }

    ctx.fillStyle = zone.color;
    buildPolygonPath(ctx, zone.vertices, w, h);
    ctx.fill();

    if (detailP > 0.01 && zone.features.length > 0) {
      withZoneClip(ctx, zone, w, h, () => {
        for (const feature of zone.features) {
          if (feature.type === 'nestedShape') {
            drawNestedShape(ctx, feature, zone.bounds, w, h, detailP);
          } else if (feature.type === 'quarterArc') {
            drawQuarterArc(ctx, feature, zone.bounds, w, h, detailP);
          } else if (feature.type === 'arcs') {
            drawArcs(ctx, feature, zone.bounds, w, h, simSec, detailP);
          } else if (feature.type === 'sun') {
            drawSun(ctx, feature, zone.bounds, w, h, simSec, detailP);
          } else if (feature.type === 'thickLines') {
            drawThickLines(ctx, feature, zone.bounds, w, h, detailP);
          } else if (feature.type === 'stripes') {
            drawStripeSet(ctx, feature, zone.bounds, w, h, simSec, detailP);
          } else if (feature.type === 'sineWaves') {
            drawSineWaves(ctx, feature, zone.bounds, w, h, simSec, detailP);
          } else if (feature.type === 'checkerboard') {
            drawCheckerboard(ctx, feature, zone.bounds, w, h, detailP);
          } else if (feature.type === 'dashedLines') {
            drawDashedLines(ctx, feature, zone.bounds, w, h, simSec, detailP);
          } else if (feature.type === 'dotGrid') {
            drawDotGrid(ctx, feature, zone.bounds, w, h, detailP);
          } else if (feature.type === 'glyphs') {
            drawGlyphs(ctx, feature, zone.bounds, w, h, detailP);
          } else if (feature.type === 'circuitDiagram') {
            drawCircuitDiagram(ctx, feature, zone.bounds, w, h, detailP);
          } else if (feature.type === 'charScramble') {
            drawCharScramble(ctx, feature, zone.bounds, w, h, detailP);
          }
        }
      });
    }

    if (detailP > 0.01 && zone.structuralBars.length > 0) {
      for (const bar of zone.structuralBars) {
        drawStructuralBar(ctx, bar, zone.bounds, w, h, detailP);
      }
    }

    ctx.restore();
  }

  ns.renderers = {
    generateZoneFeatures,
    renderZone,
  };
})(window.Collage = window.Collage || {});
