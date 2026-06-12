function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[r, g, b].map((v) => clamp(v).toString(16).padStart(2, '0')).join('')}`;
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      default: h = ((r - g) / d + 4) / 6; break;
    }
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }

  return {
    r: (r + m) * 255,
    g: (g + m) * 255,
    b: (b + m) * 255,
  };
}

function hslToHex(h, s, l) {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

function hexToHsl(hex) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsl(r, g, b);
}

function rotateHue(hex, degrees) {
  const { h, s, l } = hexToHsl(hex);
  return hslToHex(h + degrees, s, l);
}

function adjustLightness(hex, delta) {
  const { h, s, l } = hexToHsl(hex);
  return hslToHex(h, s, Math.max(0, Math.min(100, l + delta)));
}

export function getColorSuggestions(hex) {
  const { h, s, l } = hexToHsl(hex);

  return [
    {
      name: 'Complementary',
      colors: [rotateHue(hex, 180)],
    },
    {
      name: 'Analogous',
      colors: [rotateHue(hex, -30), rotateHue(hex, 30)],
    },
    {
      name: 'Triadic',
      colors: [rotateHue(hex, 120), rotateHue(hex, 240)],
    },
    {
      name: 'Split complementary',
      colors: [rotateHue(hex, 150), rotateHue(hex, 210)],
    },
    {
      name: 'Tetradic',
      colors: [rotateHue(hex, 90), rotateHue(hex, 180), rotateHue(hex, 270)],
    },
    {
      name: 'Monochromatic',
      colors: [adjustLightness(hex, 25), adjustLightness(hex, -25)],
    },
    {
      name: 'Shades',
      colors: [
        hslToHex(h, s, Math.max(5, l - 35)),
        hslToHex(h, s, Math.min(95, l + 35)),
      ],
    },
  ];
}

export function normalizeHex(value) {
  if (!value) return '#000000';
  let v = value.trim().toLowerCase();
  if (!v.startsWith('#')) v = `#${v}`;
  if (/^#[0-9a-f]{3}$/.test(v)) {
    v = `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  }
  if (!/^#[0-9a-f]{6}$/.test(v)) return '#000000';
  return v;
}
