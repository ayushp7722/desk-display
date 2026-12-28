const TAU = 2 * Math.PI;
const SERIF = 'Georgia, "Noto Serif", serif';
const METAL = {
  gold: ['#fff1c2', '#b8893b', '#f3d58d', '#8a5f22', '#ffe9ae', '#a87a31', '#f0cf83', '#7d541c', '#fff1c2'],
  rose: ['#ffe0cd', '#b06f52', '#eab497', '#7d4530', '#ffd3bb', '#a5644a', '#e3a78a', '#73402c', '#ffe0cd'],
  steel: ['#ffffff', '#80868f', '#d9dde3', '#565b64', '#f4f6f9', '#737983', '#cdd2d9', '#4b5059', '#ffffff'],
  dark: ['#7d828c', '#2b2e35', '#5c616b', '#1d1f25', '#747984', '#282b31', '#565b65', '#1a1c21', '#7d828c'],
};

const layers = new Map();

function layer(name, w, h, paint) {
  w = Math.ceil(w);
  h = Math.ceil(h);
  const key = `${name}/${w}/${h}`, now = performance.now();
  let hit = layers.get(key);
  if (!hit) {
    for (const [k, l] of layers) if (now - l.used > 5000) layers.delete(k);
    const art = document.createElement('canvas');
    art.width = w;
    art.height = h;
    paint(art.getContext('2d'), w, h);
    layers.set(key, hit = { art });
  }
  hit.used = now;
  return hit.art;
}

function stops(g, colours) {
  colours.forEach((c, i) => g.addColorStop(...(Array.isArray(c) ? c : [i / (colours.length - 1), c])));
  return g;
}
const linear = (g, x0, y0, x1, y1, ...c) => stops(g.createLinearGradient(x0, y0, x1, y1), c);
const radial = (g, x, y, r, ...c) => stops(g.createRadialGradient(x, y, 0, x, y, r), c);
const conic = (g, x, y, turn, ...c) => stops(g.createConicGradient((turn - 0.25) * TAU, x, y), c);
const at = (x, y, turn, r) => [x + Math.sin(turn * TAU) * r, y - Math.cos(turn * TAU) * r];

function disc(g, x, y, r, style) {
  g.fillStyle = style;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}

function annulus(g, x, y, outer, inner, style) {
  g.fillStyle = style;
  g.beginPath();
  g.arc(x, y, outer, 0, TAU);
  g.arc(x, y, inner, 0, TAU, true);
  g.fill();
}

function arc(g, x, y, r, width, style, from = 0, to = 1) {
  g.lineCap = 'butt';
  g.lineWidth = width;
  g.strokeStyle = style;
  g.beginPath();
  g.arc(x, y, r, (from - 0.25) * TAU, (to - 0.25) * TAU);
  g.stroke();
}

function spoke(g, x, y, turn, from, to, width, style, cap = 'butt') {
  g.lineCap = cap;
  g.lineWidth = width;
  g.strokeStyle = style;
  g.beginPath();
  g.moveTo(...at(x, y, turn, from));
  g.lineTo(...at(x, y, turn, to));
  g.stroke();
}

function engrave(g, s, x, y, size, style, { font = SERIF, weight = 400, turn = 0, align = 'center' } = {}) {
  g.save();
  g.translate(x, y);
  g.rotate(turn * TAU);
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = style;
  g.fillText(s, 0, 0);
  g.restore();
}

function arcText(g, s, x, y, r, turn, size, style, { flip = false, spacing = 0.12, ...rest } = {}) {
  g.font = `${rest.weight ?? 400} ${size}px ${rest.font ?? SERIF}`;
  const widths = [...s].map(c => g.measureText(c).width + size * spacing);
  const dir = flip ? -1 : 1;
  let a = turn - dir * widths.reduce((p, q) => p + q, 0) / 2 / r / TAU;
  [...s].forEach((c, i) => {
    const step = dir * widths[i] / r / TAU;
    engrave(g, c, ...at(x, y, a + step / 2, r), size, style, { ...rest, turn: a + step / 2 + (flip ? 0.5 : 0) });
    a += step;
  });
}

function rim(g, x, y, outer, inner, metal, turn = 0.1) {
  annulus(g, x, y, outer, inner, conic(g, x, y, turn, ...METAL[metal]));
  const t = (outer - inner) * 0.14;
  arc(g, x, y, outer - t / 2, t, linear(g, x - outer, y - outer, x + outer, y + outer, 'rgba(255,255,255,.85)', 'rgba(0,0,0,.5)'));
  arc(g, x, y, inner + t / 2, t, linear(g, x - outer, y - outer, x + outer, y + outer, 'rgba(0,0,0,.6)', 'rgba(255,255,255,.7)'));
}

function screw(g, x, y, r, turn, blue = true) {
  disc(g, x, y + r * 0.15, r * 1.18, 'rgba(0,0,0,.55)');
  disc(g, x, y, r, linear(g, x - r, y - r, x + r, y + r, ...(blue ? ['#8fb4ff', '#2450c8', '#0c1f63'] : ['#fff', '#9aa0aa', '#4a4e57'])));
  spoke(g, x, y, turn, -r * 0.85, r * 0.85, r * 0.3, 'rgba(0,0,10,.75)');
}

function jewel(g, x, y, r) {
  disc(g, x, y + r * 0.12, r * 1.5, 'rgba(0,0,0,.5)');
  rim(g, x, y, r * 1.42, r * 0.95, 'gold');
  disc(g, x, y, r, radial(g, x - r * 0.2, y + r * 0.3, r * 1.2, '#ff7a9d', '#d4134d', '#5c0620'));
  disc(g, x, y, r * 0.3, '#2a0410');
  g.fillStyle = 'rgba(255,255,255,.75)';
  g.beginPath();
  g.ellipse(x - r * 0.35, y - r * 0.45, r * 0.32, r * 0.16, -0.7, 0, TAU);
  g.fill();
}

// outline: [half width, distance from pivot] pairs from tail to tip, lit from the top left
function pointer(x, y, turn, outline, light, dark, depth = 0) {
  const a = turn * TAU, lit = (Math.cos(a) + Math.sin(a)) * 0.35;
  const half = (side, style) => {
    ctx.fillStyle = style;
    ctx.beginPath();
    ctx.moveTo(-side * 0.4, -outline[0][1]);
    for (const [w, d] of outline) ctx.lineTo(side * w, -d);
    ctx.lineTo(-side * 0.4, -outline.at(-1)[1]);
    ctx.fill();
  };
  for (const pass of depth ? [1, 0] : [0]) {
    ctx.save();
    ctx.translate(x + depth * pass * 0.7, y + depth * pass);
    ctx.rotate(a);
    half(-1, pass ? 'rgba(0,0,0,.4)' : rgb(mix(dark, light, 0.5 + lit)));
    half(1, pass ? 'rgba(0,0,0,.4)' : rgb(mix(dark, light, 0.5 - lit)));
    ctx.restore();
  }
}
