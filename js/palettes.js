(function (ns) {
  'use strict';

  const PALETTES = [
    {
      id: 'swiss-paper',
      name: 'Swiss Paper',
      ground: '#F4F0E8',
      primaries: ['#D14933', '#1D3557', '#E09F3E', '#1E1E1C'],
      accent: '#2A9D8F',
    },
    {
      id: 'kyoto-charcoal',
      name: 'Kyoto Charcoal',
      ground: '#1A1D21',
      primaries: ['#EDE8DF', '#386150', '#C95D42', '#D4A344'],
      accent: '#6BA3BE',
    },
    {
      id: 'palm-springs',
      name: 'Palm Springs',
      ground: '#F7F3EB',
      primaries: ['#E06D53', '#2B6E78', '#E9B44C', '#2C2A29'],
      accent: '#3A86FF',
    },
    {
      id: 'bauhaus-ink',
      name: 'Bauhaus Ink',
      ground: '#151517',
      primaries: ['#F2EDE2', '#26468B', '#D6453A', '#E3A72F'],
      accent: '#76A88D',
    },
    {
      id: 'nordic-linen',
      name: 'Nordic Linen',
      ground: '#ECEAE2',
      primaries: ['#3A5343', '#B85233', '#223347', '#C9B99B'],
      accent: '#E09F24',
    },
    {
      id: 'terracotta-night',
      name: 'Terracotta Night',
      ground: '#22242A',
      primaries: ['#DFD8CC', '#BD5B43', '#4E7A74', '#C49A45'],
      accent: '#E86A58',
    },
    {
      id: 'monochrome',
      name: 'Black & White',
      ground: '#F5F5F3',
      primaries: ['#121212', '#1C1C1C'],
      accent: '#0A0A0A',
    },
    {
      id: 'bw-grey',
      name: 'B&W + Grey',
      ground: '#F2F2F0',
      primaries: ['#141414', '#5A5D61', '#9CA0A5', '#CFD1D4'],
      accent: '#0B0B0C',
    },
    {
      id: 'blues-bw',
      name: 'Blues + B&W',
      ground: '#F4F6F9',
      primaries: ['#111317', '#132A5E', '#1D4ED8', '#60A5FA'],
      accent: '#93C5FD',
    },
  ];

  function hexLuminance(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  }

  function contrastRatio(hexA, hexB) {
    const l1 = hexLuminance(hexA);
    const l2 = hexLuminance(hexB);
    const bright = Math.max(l1, l2);
    const dark = Math.min(l1, l2);
    return (bright + 0.05) / (dark + 0.05);
  }

  function pickZoneColor(palette, avoidColor) {
    const pool = [...palette.primaries];
    if (Math.random() < 0.2) {
      pool.push(palette.accent);
    }
    const nonGround = pool.filter((c) => c !== palette.ground);
    const filtered = nonGround.filter((c) => c !== avoidColor);
    const source = filtered.length > 0 ? filtered : nonGround.length > 0 ? nonGround : pool;
    return source[Math.floor(Math.random() * source.length)];
  }

  function pickContrastColor(palette, againstColor, options = {}) {
    const { preferAccent = false, includeGround = true, minContrast = 1.6 } = options;
    if (preferAccent && palette.accent !== againstColor && contrastRatio(palette.accent, againstColor) >= minContrast) {
      return palette.accent;
    }

    const candidates = [
      ...(includeGround ? [palette.ground] : []),
      ...palette.primaries,
      palette.accent,
    ].filter((c) => c !== againstColor);

    const strong = candidates.filter((c) => contrastRatio(c, againstColor) >= minContrast);
    const pool = strong.length > 0 ? strong : candidates;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function pickNextPalette(current, sequential = false) {
    if (!current) return PALETTES[0];
    if (sequential) {
      const idx = PALETTES.findIndex((p) => p.id === current.id);
      return PALETTES[(idx + 1) % PALETTES.length];
    }
    const others = PALETTES.filter((p) => p.id !== current.id);
    return others[Math.floor(Math.random() * others.length)];
  }

  ns.palettes = {
    list: PALETTES,
    contrastRatio,
    pickZoneColor,
    pickContrastColor,
    pickNextPalette,
  };
})(window.Collage = window.Collage || {});
