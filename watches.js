const TOOTH = 0.0078;
const TRAIN = (() => {
  const arbors = [{ teeth: 72, x: 0.76, y: 0.03 }];
  for (const [teeth, from, degrees] of [[44, 0, 154], [56, 1, 206], [40, 2, 154], [84, 3, 206], [36, 4, 310], [60, 4, 235], [40, 4, 58], [52, 4, 128], [32, 0, 250], [48, 0, 302], [44, 0, 66]]) {
    const last = arbors[from], a = degrees * Math.PI / 180, d = (last.teeth + teeth) * TOOTH / 2;
    arbors.push({ teeth, x: last.x + Math.cos(a) * d, y: last.y + Math.sin(a) * d, from, meet: a });
  }
  return arbors;
})();
const gearPaths = new Map();

function gearPath(teeth, u, spokes) {
  const key = `${teeth}/${u}/${spokes}`;
  if (gearPaths.has(key)) return gearPaths.get(key);
  const p = new Path2D(), m = TOOTH * u, r = teeth * m / 2, root = r - m * 1.1, tip = r + m * 0.85;
  for (let i = 0; i < teeth; i++) {
    for (const [off, d] of [[-0.29, root], [-0.12, tip], [0.12, tip], [0.29, root]]) {
      const a = (i + off) / teeth * TAU;
      p.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
  }
  p.closePath();
  const outer = root - m * 2.4, inner = r * 0.27, bar = r * 0.055;
  for (let i = 0; i < spokes; i++) {
    const from = i / spokes * TAU, to = (i + 1) / spokes * TAU;
    p.moveTo(Math.cos(from + bar / outer) * outer, Math.sin(from + bar / outer) * outer);
    p.arc(0, 0, outer, from + bar / outer, to - bar / outer);
    p.arc(0, 0, inner, to - bar / inner, from + bar / inner, true);
    p.closePath();
  }
  gearPaths.set(key, p);
  return p;
}

function drawGear(x, y, a, path, metal, depth) {
  ctx.save();
  ctx.translate(x + depth * 0.7, y + depth);
  ctx.rotate(a);
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.fill(path, 'evenodd');
  ctx.restore();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = conic(ctx, 0, 0, 0.1 - a / TAU, ...METAL[metal]);
  ctx.fill(path, 'evenodd');
  ctx.lineWidth = Math.max(1, depth * 0.12);
  ctx.strokeStyle = 'rgba(40,20,0,.55)';
  ctx.stroke(path);
  ctx.restore();
}

function perlage(g, w, h, u) {
  g.fillStyle = '#3b3e46';
  g.fillRect(0, 0, w, h);
  const r = u * 0.03, step = r * 1.45;
  for (let row = 0; row * step * 0.9 < h + r; row++) {
    for (let x = row % 2 ? step / 2 : 0; x < w + r; x += step) {
      const y = row * step * 0.9;
      disc(g, x, y, r, conic(g, x, y, 0.1, '#6b6f79', '#393c44', '#5f636d', '#33363d', '#6e727c', '#383b42', '#5b5f69', '#32353c', '#6b6f79'));
      arc(g, x, y, r, 1, 'rgba(0,0,0,.35)');
    }
  }
}

function bridge(g, points, width, u) {
  const trace = (w, style, dx = 0, dy = 0) => {
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = w;
    g.strokeStyle = style;
    g.beginPath();
    points.forEach(([x, y]) => g.lineTo(x + dx, y + dy));
    g.stroke();
  };
  trace(width * 1.04, 'rgba(0,0,0,.5)', u * 0.008, u * 0.014);
  const [x0, y0] = points[0], [x1, y1] = points.at(-1);
  trace(width, linear(g, x0, y0 - width, x1, y1 + width, '#fff6d8', '#c79a4c', '#ffe9b0', '#8a5f22'));
  const step = u * 0.03;
  const tile = document.createElement('canvas');
  tile.width = Math.max(2, Math.round(step));
  tile.height = 4;
  const t = tile.getContext('2d');
  t.fillStyle = linear(t, 0, 0, tile.width, 0, '#8d929d', '#eef0f4', '#b4b8c1', '#7d828d');
  t.fillRect(0, 0, tile.width, 4);
  const pattern = g.createPattern(tile, 'repeat');
  pattern.setTransform(new DOMMatrix().rotate(35));
  trace(width - u * 0.012, pattern);
}

function drawMovement(now) {
  const w = canvas.width, h = canvas.height, u = Math.min(h, w / 2.1), cx = w / 2, cy = h / 2;
  const spots = TRAIN.map(a => [cx + a.x * u, cy + a.y * u]);
  const [hour, min, sec] = turns(now);

  ctx.drawImage(layer('plate', w, h, g => {
    perlage(g, w, h, u);
    spots.forEach(([x, y], i) => {
      const r = TRAIN[i].teeth * TOOTH * u / 2 + u * 0.02;
      disc(g, x, y, r, radial(g, x, y, r, 'rgba(8,9,12,.5)', [0.9, 'rgba(8,9,12,.75)'], 'rgba(8,9,12,.2)'));
      arc(g, x, y, r, u * 0.004, linear(g, x - r, y - r, x + r, y + r, 'rgba(0,0,0,.8)', 'rgba(255,255,255,.5)'));
    });
    g.fillStyle = radial(g, cx, cy, w * 0.62, 'rgba(0,0,0,0)', [0.55, 'rgba(0,0,0,.15)'], 'rgba(0,0,0,.8)');
    g.fillRect(0, 0, w, h);
  }), 0, 0);

  const angles = [sec * TAU], metals = ['gold', 'rose', 'gold', 'steel', 'gold', 'rose', 'steel', 'steel', 'rose', 'steel', 'rose', 'steel'];
  TRAIN.forEach(({ teeth, from, meet }, i) => {
    if (i) angles[i] = meet + Math.PI + Math.PI / teeth - (angles[from] - meet) * TRAIN[from].teeth / teeth;
    drawGear(...spots[i], angles[i], gearPath(teeth, u, i === 4 ? 6 : 5), metals[i], u * (0.008 + (i % 2) * 0.006));
  });

  ctx.drawImage(layer('bridges', w, h, g => {
    const [bx, by] = spots[4], br = u * 0.2;
    disc(g, bx + u * 0.006, by + u * 0.01, br, 'rgba(0,0,0,.5)');
    rim(g, bx, by, br, br * 0.9, 'gold');
    disc(g, bx, by, br * 0.9, '#14161b');
    g.lineWidth = u * 0.0042;
    g.strokeStyle = conic(g, bx, by, 0.1, ...METAL.steel);
    g.beginPath();
    for (let t = 0; t <= 1; t += 0.0015) g.lineTo(...at(bx, by, t * 13, br * (0.24 + 0.64 * t ** 0.8)));
    g.stroke();
    rim(g, bx, by, br * 0.24, br * 0.1, 'gold');
    const feet = [[cx + u * 0.46, cy + u * 0.45], [cx - u * 0.36, cy + u * 0.46]];
    bridge(g, [feet[0], ...spots.slice(1, 4), feet[1]], u * 0.07, u);
    for (const [x, y] of spots.slice(5)) {
      const foot = [x + (x < cx ? 0.1 : -0.1) * u, y < cy ? cy - u * 0.47 : cy + u * 0.47];
      bridge(g, [foot, [x, y]], u * 0.055, u);
      feet.push(foot);
    }
    feet.forEach(([x, y], i) => screw(g, x, y, u * 0.018, 0.07 + i * 0.13));
    [...spots.slice(1, 4), ...spots.slice(5)].forEach(([x, y]) => jewel(g, x, y, u * 0.016));

    const r = u * 0.45;
    disc(g, cx, cy, r, 'rgba(6,7,11,.5)');
    disc(g, cx + u * 0.006, cy + u * 0.01, r * 1.02, 'rgba(0,0,0,.25)');
    rim(g, cx, cy, r * 1.05, r, 'rose');
    annulus(g, cx, cy, r, r * 0.74, conic(g, cx, cy, 0.1, '#2b3040', '#10131b', '#232836', '#0c0f16', '#2b3040', '#10131b', '#232836', '#0c0f16', '#2b3040'));
    rim(g, cx, cy, r * 0.755, r * 0.735, 'rose');
    for (let i = 0; i < 60; i++) spoke(g, cx, cy, i / 60, r * (i % 5 ? 0.955 : 0.94), r * 0.985, u * (i % 5 ? 0.0018 : 0.005), i % 5 ? '#c9cdd6' : '#ffd9c2');
    ROMAN.forEach((s, i) => {
      const [x, y] = at(cx, cy, i / 12, r * 0.845), turn = i / 12 + (i > 3 && i < 9 ? 0.5 : 0);
      engrave(g, s, x + u * 0.002, y + u * 0.004, r * 0.16, 'rgba(0,0,0,.8)', { turn, weight: 700 });
      engrave(g, s, x, y, r * 0.16, linear(g, 0, -r * 0.08, 0, r * 0.08, '#fff3ea', '#e2a184', '#ffdcc8'), { turn, weight: 700 });
    });
  }), 0, 0);

  drawTourbillon(...spots[0], u, sec, now);

  const light = [255, 228, 208], dark = [140, 78, 56];
  const outline = (len, wide) => [[wide * 0.35, -0.07 * u], [wide * 0.3, 0.02 * u], [wide, len * 0.62], [0, len]];
  for (const [turn, len, wide] of [[hour, 0.25 * u, 0.024 * u], [min, 0.385 * u, 0.018 * u]]) {
    pointer(cx, cy, turn, outline(len, wide), light, dark, u * 0.012);
    pointer(cx, cy, turn, [[0, len * 0.3], [wide * 0.5, len * 0.62], [0, len * 0.86]], [255, 255, 250], [214, 224, 232]);
  }
  rim(ctx, cx, cy, u * 0.028, u * 0.012, 'rose');
  jewel(ctx, cx, cy, u * 0.01);
}

function drawTourbillon(x, y, u, sec, now) {
  const swing = Math.sin(now / 1000 * TAU * 1.25), r = u * 0.15;
  disc(ctx, x, y, r * 1.36, 'rgba(6,7,10,.72)');

  ctx.lineWidth = u * 0.0022;
  ctx.strokeStyle = '#8fb0ff';
  ctx.beginPath();
  for (let t = 0; t <= 1; t += 0.006) ctx.lineTo(...at(x, y, t * (6 + swing * 0.55), r * (0.12 + 0.5 * t * (1 + swing * 0.07 * Math.sin(t * Math.PI)))));
  ctx.stroke();

  const spin = swing * 0.6;
  arc(ctx, x + u * 0.004, y + u * 0.008, r * 0.86, r * 0.12, 'rgba(0,0,0,.45)');
  annulus(ctx, x, y, r * 0.92, r * 0.8, conic(ctx, x, y, 0.1, ...METAL.gold));
  for (let i = 0; i < 2; i++) spoke(ctx, x, y, spin + i / 2, 0, r * 0.82, r * 0.07, i ? '#d9ac5c' : '#f3d58d');
  for (let i = 0; i < 12; i++) disc(ctx, ...at(x, y, spin + (i + 0.5) / 12, r * 0.95), r * 0.045, '#ffe9ae');

  for (let i = 0; i < 3; i++) {
    const turn = sec + i / 3, k = i ? 0 : 1;
    pointer(x, y, turn, [[r * 0.07, 0], [r * 0.035, r * 0.6], [r * 0.09, r * 1.02], [r * 0.05, r * 1.3], [0, r * (1.32 + k * 0.1)]], k ? [150, 185, 255] : [250, 252, 255], k ? [14, 40, 130] : [92, 98, 110], u * 0.008);
    screwAt(x, y, turn, r * 1.1, r * 0.055);
  }
  jewel(ctx, x, y, r * 0.11);
  ctx.drawImage(layer('seconds', r * 3.4, r * 3.4, (g, s) => {
    const c = s / 2;
    rim(g, c, c, r * 1.68, r * 1.44, 'dark');
    for (let i = 0; i < 60; i++) spoke(g, c, c, i / 60, r * (i % 5 ? 1.54 : 1.49), r * 1.63, r * (i % 5 ? 0.012 : 0.03), '#f4e3c0');
  }), x - r * 1.7, y - r * 1.7);
}

function screwAt(x, y, turn, d, r) {
  const [sx, sy] = at(x, y, turn, d);
  disc(ctx, sx, sy, r, '#3566e0');
  spoke(ctx, sx, sy, turn + 0.1, -r * 0.8, r * 0.8, r * 0.3, '#08143f');
}

function sunburst(g, x, y, r, light, mid, dark) {
  disc(g, x, y, r, conic(g, x, y, 0.08, light, dark, mid, dark, light, dark, mid, dark, light));
  for (let i = 0; i < 720; i++) spoke(g, x, y, i / 720, r * 0.04, r, Math.max(1, r * 0.004), `rgba(${i % 2 ? '255,255,255' : '0,0,20'},${0.02 + seeded(i) * 0.07})`);
  disc(g, x, y, r, radial(g, x, y, r, 'rgba(255,255,255,.14)', [0.55, 'rgba(0,0,0,0)'], 'rgba(0,0,10,.6)'));
}

function subdial(g, x, y, r, count, marks) {
  disc(g, x, y, r * 1.04, 'rgba(0,0,0,.45)');
  disc(g, x, y, r, radial(g, x, y, r, '#0b1638', '#050a1e'));
  for (let k = r * 0.08; k < r * 0.62; k += r * 0.035) arc(g, x, y, k, Math.max(1, r * 0.012), 'rgba(130,165,255,.24)');
  rim(g, x, y, r * 1.05, r * 0.98, 'steel');
  for (let i = 0; i < count; i++) spoke(g, x, y, i / count, r * 0.84, r * 0.95, r * 0.022, '#dfe6f7');
  for (const [s, turn] of marks) engrave(g, s, ...at(x, y, turn, r * 0.7), r * 0.21, '#fff', { font: 'system-ui, sans-serif', weight: 600 });
}

function bigGauge(x, y, r, name, min, max, step, value, reading) {
  const turnOf = v => 0.625 + 0.75 * Math.max(0, Math.min(1, (v - min) / (max - min)));
  ctx.drawImage(layer(`gauge-${name}-${reading}`, r * 2.3, r * 2.3, (g, s) => {
    const c = s / 2;
    disc(g, c + r * 0.03, c + r * 0.06, r * 1.06, 'rgba(0,0,0,.5)');
    rim(g, c, c, r * 1.06, r * 0.9, 'steel');
    disc(g, c, c, r * 0.9, radial(g, c, c * 0.8, r, '#262a33', '#0a0b0f'));
    arc(g, c, c, r * 0.83, r * 0.035, '#3b6bff', 0.625, 1.375);
    for (let v = min; v <= max + 0.001; v += step / 5) spoke(g, c, c, turnOf(v), r * 0.74, r * 0.81, r * 0.012, '#aab2c4');
    for (let v = min; v <= max; v += step) {
      spoke(g, c, c, turnOf(v), r * 0.68, r * 0.81, r * 0.028, '#fff');
      engrave(g, String(v), ...at(c, c, turnOf(v), r * 0.54), r * 0.15, '#e9edf6', { font: 'system-ui, sans-serif', weight: 600 });
    }
    engrave(g, name, c, c + r * 0.23, r * 0.105, '#8f98ad', { font: 'system-ui, sans-serif', weight: 600 });
    engrave(g, reading, c, c + r * 0.62, r * 0.2, '#fff', { font: 'system-ui, sans-serif', weight: 700 });
  }), x - r * 1.15, y - r * 1.15);
  pointer(x, y, turnOf(value), [[r * 0.035, -r * 0.16], [r * 0.03, 0], [0, r * 0.76]], [255, 130, 110], [190, 24, 20], r * 0.04);
  disc(ctx, x, y, r * 0.085, linear(ctx, x - r * 0.08, y - r * 0.08, x + r * 0.08, y + r * 0.08, '#fff', '#5a5f69'));
}

function drawChrono(now) {
  const w = canvas.width, h = canvas.height, u = Math.min(h, w / 2.1), cx = w / 2, cy = h / 2, r = u * 0.48;
  const [hour, min, sec] = turns(now);
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const sans = { font: 'system-ui, sans-serif', weight: 600 };
  const small = r * 0.19, reach = r * 0.37;
  const month = (now.getMonth() + (now.getDate() - 1) / days) / 12, week = now.getDay() / 7, date = now.getDate() / 31;

  ctx.drawImage(layer('chrono', w, h, g => {
    const c = Math.max(3, Math.round(u * 0.011));
    const tile = document.createElement('canvas');
    tile.width = tile.height = c * 4;
    const t = tile.getContext('2d');
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const over = (row + col) % 4 < 2, x = col * c, y = row * c;
      t.fillStyle = over ? linear(t, x, y, x + c, y, '#1d1f25', '#3d414b', '#1d1f25') : linear(t, x, y, x, y + c, '#0b0c0f', '#1b1d22', '#0b0c0f');
      t.fillRect(x, y, c, c);
    }
    g.fillStyle = g.createPattern(tile, 'repeat');
    g.fillRect(0, 0, w, h);
    g.fillStyle = radial(g, cx, cy, w * 0.6, 'rgba(120,150,255,.16)', [0.5, 'rgba(0,0,0,.25)'], 'rgba(0,0,0,.85)');
    g.fillRect(0, 0, w, h);

    const sw = r * 0.56;
    g.fillStyle = linear(g, cx - sw, 0, cx + sw, 0, '#0a1230', '#1a2c6b', '#22388a', '#1a2c6b', '#0a1230');
    g.fillRect(cx - sw, 0, sw * 2, h);
    for (const side of [-1, 1]) {
      g.setLineDash([u * 0.018, u * 0.01]);
      g.lineWidth = u * 0.005;
      g.strokeStyle = '#e8ecf8';
      g.beginPath();
      g.moveTo(cx + side * sw * 0.88, 0);
      g.lineTo(cx + side * sw * 0.88, h);
      g.stroke();
      g.setLineDash([]);
      for (const end of [-1, 1]) {
        g.fillStyle = linear(g, cx + side * sw, 0, cx + side * sw * 1.44, 0, '#f7f9fb', '#8b919b', '#dfe3e8', '#5a5f69');
        g.beginPath();
        g.moveTo(cx + side * sw * 1.02, cy + end * u * 0.52);
        g.lineTo(cx + side * sw * 1.3, cy + end * u * 0.52);
        g.lineTo(cx + side * sw * 1.44, cy + end * r * 0.55);
        g.lineTo(cx + side * sw * 1.02, cy + end * r * 0.55);
        g.fill();
      }
    }
    for (const [turn, long] of [[0.17, 1.13], [0.25, 1.16], [0.33, 1.13]]) {
      g.save();
      g.translate(cx, cy);
      g.rotate((turn - 0.25) * TAU);
      const half = r * (turn === 0.25 ? 0.085 : 0.06);
      g.fillStyle = linear(g, 0, -half, 0, half, '#4b5059', '#fff', '#9ca2ac', '#e6e9ed', '#3d4149');
      g.fillRect(r * 0.95, -half * 0.55, r * 0.1, half * 1.1);
      g.beginPath();
      g.roundRect(r * 1.035, -half, r * (long - 1.035), half * 2, r * 0.015);
      g.fill();
      if (turn === 0.25) for (let i = -5; i <= 5; i++) {
        g.fillStyle = 'rgba(0,0,0,.45)';
        g.fillRect(r * 1.045, i * half * 0.18 - 1, r * 0.105, Math.max(1, half * 0.06));
      }
      g.restore();
    }

    disc(g, cx + r * 0.02, cy + r * 0.035, r * 1.01, 'rgba(0,0,0,.5)');
    rim(g, cx, cy, r, r * 0.945, 'steel');
    annulus(g, cx, cy, r * 0.945, r * 0.8, conic(g, cx, cy, 0.1, '#3357c4', '#0a1540', '#1d3a96', '#070f30', '#3357c4', '#0a1540', '#1d3a96', '#070f30', '#3357c4'));
    for (const speed of [400, 300, 240, 200, 180, 160, 140, 120, 110, 100, 90, 80, 70, 65, 60]) {
      engrave(g, String(speed), ...at(cx, cy, 60 / speed, r * 0.86), r * 0.056, '#f2f5ff', { ...sans, turn: 60 / speed });
      disc(g, ...at(cx, cy, 60 / speed, r * 0.918), r * 0.008, '#f2f5ff');
    }
    arcText(g, 'TACHYMETER', cx, cy, r * 0.87, 0.072, r * 0.042, '#f2f5ff', { ...sans, spacing: 0.08 });
    rim(g, cx, cy, r * 0.81, r * 0.775, 'steel', 0.35);

    const face = r * 0.775;
    sunburst(g, cx, cy, face, '#4d78f0', '#2149bf', '#0b1f6b');
    for (let i = 0; i < 300; i++) spoke(g, cx, cy, i / 300, face * (i % 5 ? 0.965 : 0.94), face * 0.985, Math.max(1, r * (i % 5 ? 0.002 : 0.005)), '#dfe7ff');
    for (let i = 0; i < 12; i++) {
      if (i % 3 === 0 && i) continue;
      const wide = r * (i ? 0.02 : 0.018);
      for (const off of i ? [0] : [-0.0065, 0.0065]) {
        spoke(g, cx + r * 0.006, cy + r * 0.01, i / 12 + off, face * 0.76, face * 0.92, wide * 2, 'rgba(0,0,0,.45)');
        spoke(g, cx, cy, i / 12 + off, face * 0.76, face * 0.92, wide * 2, '#f7f9fc');
        spoke(g, cx, cy, i / 12 + off, face * 0.765, face * 0.915, wide * 1.3, '#8c94a3');
        spoke(g, cx, cy, i / 12 + off, face * 0.775, face * 0.905, wide * 0.95, '#e9fff2');
      }
    }
    engrave(g, 'CHRONOGRAPH', cx, cy - face * 0.44, r * 0.05, '#fff', sans);
    engrave(g, 'Perpetual calendar', cx, cy - face * 0.36, r * 0.043, '#cfdcff', { font: SERIF });
    subdial(g, cx - reach, cy, small, 7, DAYS.map((d, i) => [d[0], i / 7]));
    subdial(g, cx + reach, cy, small, 12, [['J', 0], ['A', 0.25], ['J', 0.5], ['O', 0.75]]);
    subdial(g, cx, cy + reach, small, 31, [[31, 0], [8, 8 / 31], [16, 16 / 31], [23, 23 / 31]].map(([n, turn]) => [String(n), turn]));
  }), 0, 0);

  for (const [x, y, turn] of [[cx - reach, cy, week], [cx + reach, cy, month], [cx, cy + reach, date]]) {
    pointer(x, y, turn, [[small * 0.05, -small * 0.2], [small * 0.05, 0], [small * 0.03, small * 0.5], [0, small * 0.82]], [255, 255, 255], [150, 158, 172], r * 0.01);
    disc(ctx, x, y, small * 0.09, '#e6eaf2');
  }

  const steel = [[255, 255, 255], [104, 112, 126]];
  for (const [turn, len, wide] of [[hour, 0.44, 0.036], [min, 0.69, 0.028]]) {
    const L = len * r, W = wide * r;
    pointer(cx, cy, turn, [[W * 0.5, -r * 0.09], [W * 0.5, r * 0.08], [W, r * 0.12], [W, L * 0.93], [0, L]], ...steel, r * 0.022);
    pointer(cx, cy, turn, [[W * 0.6, r * 0.14], [W * 0.6, L * 0.9]], [238, 255, 245], [205, 240, 220]);
  }
  pointer(cx, cy, sec, [[r * 0.022, -r * 0.2], [r * 0.022, -r * 0.11], [r * 0.007, -r * 0.08], [r * 0.005, r * 0.74]], [255, 96, 80], [205, 24, 24], r * 0.03);
  disc(ctx, cx, cy, r * 0.036, '#e02a22');
  rim(ctx, cx, cy, r * 0.024, r * 0.006, 'steel');

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.775, 0, TAU);
  ctx.clip();
  ctx.fillStyle = linear(ctx, cx - r, cy - r, cx + r * 0.1, cy + r * 0.2, 'rgba(255,255,255,.2)', [0.55, 'rgba(255,255,255,.05)'], [0.56, 'rgba(255,255,255,0)'], 'rgba(255,255,255,0)');
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  const start = new Date(now.getFullYear(), 0, 1), year = (now - start) / (new Date(now.getFullYear() + 1, 0, 1) - start) * 100;
  if (weather) bigGauge(cx - u * 0.83, cy, u * 0.21, 'OUTSIDE °C', -10, 50, 10, weather.temp, `${weather.temp}°`);
  else bigGauge(cx - u * 0.83, cy, u * 0.21, 'MONTH %', 0, 100, 20, now.getDate() / days * 100, `${Math.round(now.getDate() / days * 100)}%`);
  if (battery) bigGauge(cx + u * 0.83, cy, u * 0.21, battery.charging ? 'CHARGING %' : 'BATTERY %', 0, 100, 20, battery.level * 100, `${Math.round(battery.level * 100)}%`);
  else bigGauge(cx + u * 0.83, cy, u * 0.21, 'YEAR %', 0, 100, 20, year, `${Math.floor(year)}%`);
}
