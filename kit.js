const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d', { alpha: false });
const VW = 1600, VH = 720, TAU = Math.PI * 2;
const DISPLAY = 'Fredoka, system-ui, sans-serif', BODY = 'Outfit, system-ui, sans-serif';
const P = {
  ink: '#0c0f24', deep: '#171b3d', paper: '#fff4e0', blue: '#4a86ff', royal: '#1d49d6', sky: '#9bd3ff', mint: '#5ee0c0',
  sun: '#ffd23f', peach: '#ffa26b', coral: '#ff7468', pink: '#ff9ccb', violet: '#8a74ff', grey: '#8d93b3', dark: '#101430',
};
const view = { u: 1, x: 0, y: 0, l: 0, t: 0, w: VW, h: VH };

function resize() {
  const dpr = devicePixelRatio || 1;
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  const u = Math.min(canvas.width / VW, canvas.height / VH);
  const x = (canvas.width - VW * u) / 2, y = (canvas.height - VH * u) / 2;
  Object.assign(view, { u, x, y, l: -x / u, t: -y / u, w: canvas.width / u, h: canvas.height / u });
}

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const toRgb = c => Array.isArray(c) ? c : c.match(/\w\w/g).map(h => parseInt(h, 16));
const rgb = (c, a = 1) => `rgba(${toRgb(c).map(Math.round).join()},${a})`;
const blend = (a, b, t) => toRgb(a).map((v, i) => v + (toRgb(b)[i] - v) * t);
const two = n => String(n).padStart(2, '0');
const hours = d => settings.h24 ? two(d.getHours()) : String(d.getHours() % 12 || 12);
const time = d => `${hours(d)}:${two(d.getMinutes())}`;
const longDate = d => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function seeded(n) {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
}

const backdrop = style => { ctx.fillStyle = style; ctx.fillRect(view.l, view.t, view.w, view.h); };

function grad(x0, y0, x1, y1, ...colours) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  colours.forEach((c, i) => g.addColorStop(i / (colours.length - 1), c));
  return g;
}

function rr(x, y, w, h, r, style) {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function oval(x, y, rx, ry, style, turn = 0) {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), turn, 0, TAU);
  ctx.fill();
}
const circ = (x, y, r, style) => oval(x, y, r, r, style);

function line(points, width, style) {
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
}

function say(s, x, y, size, style, { align = 'left', weight = 600, font = BODY, base = 'middle' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.fillStyle = style;
  ctx.fillText(s, x, y);
}

function wrap(s, max, size, weight = 600, font = BODY) {
  ctx.font = `${weight} ${size}px ${font}`;
  const lines = [''];
  for (const word of s.split(' ')) {
    const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (lines.at(-1) && ctx.measureText(longer).width > max) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}

let zones = [];
const zone = (x, y, w, h, tap) => zones.push({ x, y, w, h, tap });

const STROKES = [
  'M50 0A50 50 0 0 1 100 50V110A50 50 0 0 1 0 110V50A50 50 0 0 1 50 0Z',
  'M22 26L60 0V160',
  'M2.7 39.7A48 48 0 0 1 98 48C98 92 4 116 4 160H98',
  'M14.3 25A38 38 0 1 1 50 76A42 42 0 1 1 10.5 132.4',
  'M78 160V0L0 112H100',
  'M90 0H18L9.7 77.9A50 50 0 1 1 4.7 135',
  'M74 0C40 30 0 70 0 110A50 50 0 0 0 100 110A50 50 0 0 0 0 110',
  'M0 0H100L38 160',
  'M50 76A38 38 0 0 1 50 0A38 38 0 0 1 50 76A42 42 0 0 1 50 160A42 42 0 0 1 50 76Z',
  'M26 160C60 130 100 90 100 50A50 50 0 0 0 0 50A50 50 0 0 0 100 50',
].map(d => new Path2D(d));

function numeral(n, cx, cy, h, weight, style) {
  const s = h / 160;
  ctx.save();
  ctx.translate(cx - 50 * s, cy - h / 2);
  ctx.scale(s, s);
  ctx.lineWidth = weight / s;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = style;
  ctx.stroke(STROKES[n]);
  ctx.restore();
}
