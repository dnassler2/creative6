(function (ns) {
  'use strict';

  const { randRange, randChoice, createGridZoneGeometry } = ns.geometry;
  const { pickZoneColor, pickNextPalette } = ns.palettes;
  const { generateZoneFeatures, renderZone } = ns.renderers;

  const MAX_ZONES = 7;
  const MAX_KINETIC_ZONES = 2;
  const MAX_STRIPE_ZONES = 1;
  const MAX_CHECKER_ZONES = 1;
  const MAX_SCRAMBLE_ZONES = 1;
  const MAX_SINE_ZONES = 2;
  const CYCLE_MIN_MS = 4200;
  const CYCLE_MAX_MS = 5800;
  const AUTO_RESET_MIN_MS = 14000;
  const AUTO_RESET_MAX_MS = 20000;

  const state = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    dpr: 1,
    palette: null,
    gridSize: 3,
    zones: [],
    paused: false,
    autoMode: true,
    simMs: 0,
    lastRafMs: 0,
    nextLayerAtMs: 0,
    autoResetAtMs: 0,
    lastSlotKey: null,
    lastColor: null,
    rafId: null,
    onPaletteChange: null,
  };

  function scheduleNextLayer() {
    state.nextLayerAtMs = state.simMs + randRange(CYCLE_MIN_MS, CYCLE_MAX_MS);
  }

  function scheduleAutoReset() {
    state.autoResetAtMs = state.simMs + randRange(AUTO_RESET_MIN_MS, AUTO_RESET_MAX_MS);
  }

  function countFeatureType(type) {
    let count = 0;
    for (const z of state.zones) {
      if (z.features.some((f) => f.type === type)) count++;
    }
    return count;
  }

  function enforceKineticCap() {
    const kineticZones = state.zones.filter((z) => z.isKinetic);
    while (kineticZones.length > MAX_KINETIC_ZONES) {
      const oldest = kineticZones.shift();
      oldest.isKinetic = false;
      for (const f of oldest.features) {
        if (f.driftSpeed) f.driftSpeed = 0;
        if (f.phaseSpeed) f.phaseSpeed = 0;
      }
    }
  }

  function addNextZone(options = {}) {
    const { instant = false } = options;
    const aspect = state.width / Math.max(1, state.height);
    const kind = randChoice(['rect', 'square', 'triangle']);

    const geom = createGridZoneGeometry(kind, state.gridSize, aspect, state.lastSlotKey);
    state.lastSlotKey = geom.slotKey;

    const color = pickZoneColor(state.palette, state.lastColor);
    state.lastColor = color;

    const isKinetic = Math.random() < 0.55;
    const allowStripes = countFeatureType('stripes') < MAX_STRIPE_ZONES;
    const allowChecker = countFeatureType('checkerboard') < MAX_CHECKER_ZONES;
    const allowScramble = countFeatureType('charScramble') < MAX_SCRAMBLE_ZONES;
    const allowSine = countFeatureType('sineWaves') < MAX_SINE_ZONES;

    const transitionType = randChoice(['wipe', 'slide', 'fade']);
    const slideOffset = randChoice([
      [-0.14, 0],
      [0.14, 0],
      [0, -0.14],
      [0, 0.14],
    ]);

    const zone = {
      id: Date.now() + Math.random(),
      kind: geom.kind,
      vertices: geom.vertices,
      bounds: geom.bounds,
      color,
      isKinetic,
      transitionType,
      wipeDir: randChoice(['right', 'left', 'down', 'up']),
      slideOffset,
      createdAt: instant ? state.simMs - 1200 : state.simMs,
      transitionDuration: instant ? 1 : randRange(850, 1200),
      features: [],
      structuralBars: [],
    };

    const generated = generateZoneFeatures(zone, state.palette, {
      isKinetic,
      allowStripes,
      allowChecker,
      allowScramble,
      allowSine,
    });
    zone.features = generated.features;
    zone.structuralBars = generated.structuralBars;

    state.zones.push(zone);
    if (state.zones.length > MAX_ZONES) {
      state.zones.shift();
    }

    enforceKineticCap();
    scheduleNextLayer();
  }

  function seedComposition() {
    state.zones = [];
    state.simMs = 0;
    state.lastColor = null;
    state.lastSlotKey = null;
    state.gridSize = randChoice([3, 4]);

    for (let i = 0; i < 3; i++) {
      addNextZone({ instant: true });
    }

    scheduleNextLayer();
  }

  function resize() {
    if (!state.canvas || !state.ctx) return;
    state.dpr = window.devicePixelRatio || 1;
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.canvas.width = Math.floor(state.width * state.dpr);
    state.canvas.height = Math.floor(state.height * state.dpr);
    state.ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }

  function renderFrame() {
    const { ctx, width, height, palette } = state;
    if (!ctx || !palette) return;

    ctx.fillStyle = palette.ground;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < state.zones.length; i++) {
      renderZone(ctx, state.zones[i], width, height, state.simMs);
    }
  }

  function tick(nowMs) {
    if (!state.lastRafMs) state.lastRafMs = nowMs;
    const dt = Math.min(100, nowMs - state.lastRafMs);
    state.lastRafMs = nowMs;

    if (!state.paused) {
      state.simMs += dt;
      if (state.simMs >= state.nextLayerAtMs) {
        if (state.autoMode && state.simMs >= state.autoResetAtMs) {
          resetWithNewPalette();
          if (state.onPaletteChange) {
            state.onPaletteChange(state.palette);
          }
        } else {
          addNextZone();
        }
      }
    }

    renderFrame();
    state.rafId = window.requestAnimationFrame(tick);
  }

  function init(canvasEl, options = {}) {
    state.canvas = canvasEl;
    state.ctx = canvasEl.getContext('2d');
    state.palette = pickNextPalette(null);
    state.onPaletteChange = options.onPaletteChange || null;

    resize();
    seedComposition();
    if (state.autoMode) scheduleAutoReset();

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 60);
    });

    state.rafId = window.requestAnimationFrame(tick);
  }

  function resetComposition() {
    seedComposition();
    if (state.autoMode) scheduleAutoReset();
    renderFrame();
    return state.palette;
  }

  function resetWithNewPalette() {
    state.palette = pickNextPalette(state.palette, false);
    seedComposition();
    if (state.autoMode) scheduleAutoReset();
    renderFrame();
    return state.palette;
  }

  function cyclePalette() {
    state.palette = pickNextPalette(state.palette, true);
    seedComposition();
    if (state.autoMode) scheduleAutoReset();
    renderFrame();
    return state.palette;
  }

  function toggleAutoMode() {
    state.autoMode = !state.autoMode;
    if (state.autoMode) {
      scheduleAutoReset();
    }
    return state.autoMode;
  }

  function togglePause() {
    state.paused = !state.paused;
    return state.paused;
  }

  function savePNG() {
    if (!state.canvas) return;
    renderFrame();
    const link = document.createElement('a');
    const slug = state.palette ? state.palette.id : 'collage';
    link.download = `modernist-${slug}-${Date.now()}.png`;
    link.href = state.canvas.toDataURL('image/png');
    link.click();
  }

  ns.engine = {
    init,
    addNextZone,
    resetComposition,
    resetWithNewPalette,
    cyclePalette,
    toggleAutoMode,
    togglePause,
    savePNG,
    getState: () => state,
  };
})(window.Collage = window.Collage || {});
