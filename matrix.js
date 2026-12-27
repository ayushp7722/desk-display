const VW = 128, VH = 56;
const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d', { alpha: false });
const small = document.createElement('canvas');
const sctx = small.getContext('2d');
let W, H, cell, ox, oy, frame, mask, left, top_;

function resize() {
  const dpr = devicePixelRatio || 1;
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  cell = Math.max(1, Math.floor(Math.min(canvas.width / VW, canvas.height / VH)));
  W = Math.floor(canvas.width / cell);
  H = Math.floor(canvas.height / cell);
  ox = (W - VW) >> 1;
  oy = (H - VH) >> 1;
  left = (canvas.width - W * cell) >> 1;
  top_ = (canvas.height - H * cell) >> 1;
  small.width = W;
  small.height = H;
  frame = sctx.createImageData(W, H);

  const tile = document.createElement('canvas');
  tile.width = tile.height = cell;
  const t = tile.getContext('2d');
  t.fillRect(0, 0, cell, cell);
  t.globalCompositeOperation = 'destination-out';
  t.beginPath();
  t.arc(cell / 2, cell / 2, cell * 0.43, 0, 7);
  t.fill();
  mask = ctx.createPattern(tile, 'repeat');
}

function clear() {
  const d = frame.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 13; d[i + 1] = 14; d[i + 2] = 18; d[i + 3] = 255;
  }
}

function present() {
  sctx.putImageData(frame, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, left, top_, W * cell, H * cell);
  ctx.save();
  ctx.translate(left, top_);
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, W * cell, H * cell);
  ctx.restore();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.22;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(small, left, top_, W * cell, H * cell);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

function dim(brightness) {
  ctx.globalAlpha = 1 - brightness;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = 1;
}

function dot(x, y, c) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  frame.data[i] = c[0]; frame.data[i + 1] = c[1]; frame.data[i + 2] = c[2];
}

function box(x, y, w, h, c) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c);
}

function sprite(rows, x, y, ink, flip) {
  rows.forEach((row, j) => [...row].forEach((k, i) => ink[k] && dot(x + (flip ? row.length - 1 - i : i), y + j, ink[k])));
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const scale = (c, k) => c.map(v => Math.min(255, v * k));

const FONT = ('0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649552250 0005030000 001C224100 0041221C00 082A1C2A08 08083E0808 0050300000 0808080808 0060600000 2010080402 ' +
  '3E5149453E 00427F4000 4261514946 2141454B31 1814127F10 2745454539 3C4A494930 0171090503 3649494936 064949291E 0036360000 0056360000 0008142241 1414141414 4122140800 0201510906 ' +
  '324979413E 7E1111117E 7F49494936 3E41414122 7F4141221C 7F49494941 7F09090101 3E41415132 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F0204027F 7F0408107F 3E4141413E ' +
  '7F09090906 3E4151215E 7F09192946 4649494931 01017F0101 3F4040403F 1F2040201F 7F2018207F 6314081463 0304780403 6151494543')
  .split(' ').map(glyph);
const DEGREE = glyph('0006090906');

function glyph(hex) {
  const cols = hex.match(/../g).map(h => parseInt(h, 16));
  while (cols.length && !cols[0]) cols.shift();
  while (cols.length && !cols.at(-1)) cols.pop();
  return cols.length ? cols : [0, 0];
}

const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const glyphOf = ch => ch === '°' ? DEGREE : FONT[ch.charCodeAt(0) - 32] || FONT[31];
const textWidth = s => [...plain(s)].reduce((n, ch) => n + glyphOf(ch).length + 1, -1);

function text(x, y, s, c, size = 1) {
  for (const ch of plain(s)) {
    const g = glyphOf(ch);
    g.forEach((bits, i) => {
      for (let j = 0; j < 7; j++) if (bits >> j & 1) box(x + i * size, y + j * size, size, size, c);
    });
    x += (g.length + 1) * size;
  }
}

const centre = (y, s, c, size = 1) => text(ox + Math.round((VW - textWidth(s) * size) / 2), y, s, c, size);

const DIGITS = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71111', '75757', '75717'];

function bigWidth(s, size) {
  return [...s].reduce((n, ch) => n + (ch === ':' ? size : size * 3), 0) + (s.length - 1) * Math.ceil(size / 2);
}

function big(x, y, s, size, colour) {
  for (const ch of s) {
    if (ch === ':') {
      box(x, y + size, size, size, colour(0.3));
      box(x, y + size * 3, size, size, colour(0.7));
    } else if (ch === '-') {
      box(x, y + size * 2, size * 3, size, colour(0.5));
    } else if (ch !== ' ') {
      for (let r = 0; r < 5 * size; r++) {
        const bits = +DIGITS[ch][Math.floor(r / size)];
        for (let k = 0; k < 3; k++) if (bits >> (2 - k) & 1) box(x + k * size, y + r, size, 1, colour(r / (5 * size)));
      }
    }
    x += (ch === ':' ? size : size * 3) + Math.ceil(size / 2);
  }
}
