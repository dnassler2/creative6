(function (ns) {
  'use strict';

  const HUD_IDLE_MS = 2600;

  document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('collage-canvas');
    const hud = document.getElementById('hud');
    const btnPalette = document.getElementById('btn-palette');
    const paletteSwatch = document.getElementById('palette-swatch');
    const labelPalette = document.getElementById('label-palette');
    const btnNext = document.getElementById('btn-next');
    const btnNewSet = document.getElementById('btn-new-set');
    const btnReset = document.getElementById('btn-reset');
    const btnAuto = document.getElementById('btn-auto');
    const btnToggle = document.getElementById('btn-toggle');
    const btnSave = document.getElementById('btn-save');
    const iconPause = document.getElementById('icon-pause');
    const iconPlay = document.getElementById('icon-play');
    const labelToggle = document.getElementById('label-toggle');

    function syncPaletteUI(palette) {
      if (!palette) return;
      labelPalette.textContent = palette.name;
      paletteSwatch.style.background = `linear-gradient(135deg, ${palette.primaries[0]} 50%, ${palette.accent} 50%)`;
    }

    ns.engine.init(canvas, { onPaletteChange: syncPaletteUI });

    let idleTimer = null;
    let hudHovered = false;

    function showHud() {
      hud.classList.remove('hud-hidden');
      document.body.classList.remove('cursor-hidden');
      window.clearTimeout(idleTimer);
      if (!hudHovered) {
        idleTimer = window.setTimeout(() => {
          hud.classList.add('hud-hidden');
          document.body.classList.add('cursor-hidden');
        }, HUD_IDLE_MS);
      }
    }

    function syncAutoUI(isAuto) {
      btnAuto.setAttribute('aria-pressed', String(isAuto));
      btnAuto.classList.toggle('is-active', isAuto);
    }

    function syncPauseUI(isPaused) {
      btnToggle.setAttribute('aria-pressed', String(isPaused));
      iconPause.classList.toggle('is-hidden', isPaused);
      iconPlay.classList.toggle('is-hidden', !isPaused);
      labelToggle.textContent = isPaused ? 'Play' : 'Pause';
    }

    syncPaletteUI(ns.engine.getState().palette);
    syncAutoUI(ns.engine.getState().autoMode);

    btnPalette.addEventListener('click', () => {
      const next = ns.engine.cyclePalette();
      syncPaletteUI(next);
      showHud();
    });

    btnNext.addEventListener('click', () => {
      ns.engine.addNextZone();
      showHud();
    });

    btnNewSet.addEventListener('click', () => {
      ns.engine.resetComposition();
      showHud();
    });

    btnReset.addEventListener('click', () => {
      const next = ns.engine.resetWithNewPalette();
      syncPaletteUI(next);
      showHud();
    });

    btnAuto.addEventListener('click', () => {
      const isAuto = ns.engine.toggleAutoMode();
      syncAutoUI(isAuto);
      showHud();
    });

    btnToggle.addEventListener('click', () => {
      const paused = ns.engine.togglePause();
      syncPauseUI(paused);
      showHud();
    });

    btnSave.addEventListener('click', () => {
      ns.engine.savePNG();
      showHud();
    });

    hud.addEventListener('mouseenter', () => {
      hudHovered = true;
      window.clearTimeout(idleTimer);
      hud.classList.remove('hud-hidden');
    });

    hud.addEventListener('mouseleave', () => {
      hudHovered = false;
      showHud();
    });

    window.addEventListener('mousemove', showHud, { passive: true });
    window.addEventListener('touchstart', showHud, { passive: true });

    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (e.code === 'Space') {
        e.preventDefault();
        const paused = ns.engine.togglePause();
        syncPauseUI(paused);
        showHud();
      } else if (key === 'p') {
        const next = ns.engine.cyclePalette();
        syncPaletteUI(next);
        showHud();
      } else if (key === 'n') {
        ns.engine.addNextZone();
        showHud();
      } else if (key === 'c') {
        ns.engine.resetComposition();
        showHud();
      } else if (key === 'r') {
        const next = ns.engine.resetWithNewPalette();
        syncPaletteUI(next);
        showHud();
      } else if (key === 'a') {
        const isAuto = ns.engine.toggleAutoMode();
        syncAutoUI(isAuto);
        showHud();
      } else if (key === 's') {
        e.preventDefault();
        ns.engine.savePNG();
        showHud();
      }
    });

    showHud();
  });
})(window.Collage = window.Collage || {});
