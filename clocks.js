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

const rgb = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`;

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

function vectorTime(s, cx, cy, h, weight, style) {
  const digit = h * 0.625 + weight, gap = h * 0.14, colon = weight * 1.6;
  const width = [...s].reduce((n, ch) => n + (ch === ':' ? colon : digit) + gap, -gap);
  let x = cx - width / 2;
  for (const ch of s) {
    if (ch === ':') {
      ctx.fillStyle = style;
      for (const y of [-0.2, 0.2]) {
        ctx.beginPath();
        ctx.arc(x + colon / 2, cy + y * h, weight * 0.75, 0, 7);
        ctx.fill();
      }
    } else numeral(+ch, x + digit / 2, cy, h, weight, style);
    x += (ch === ':' ? colon : digit) + gap;
  }
}

function caption(s, x, y, size, style, { align = 'center', weight = 500 } = {}) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = style;
  ctx.fillText(s, x, y);
}

const longDate = d => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const withWeather = s => weather ? `${s}   ·   ${weather.temp}°` : s;

function turns(d) {
  const sec = d.getSeconds() + d.getMilliseconds() / 1000, min = d.getMinutes() + sec / 60;
  return [(d.getHours() % 12 + min / 60) / 12, min / 60, sec / 60];
}

function hand(cx, cy, turn, from, to, width, style) {
  const a = turn * 2 * Math.PI;
  ctx.lineCap = 'round';
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(cx + Math.sin(a) * from, cy - Math.cos(a) * from);
  ctx.lineTo(cx + Math.sin(a) * to, cy - Math.cos(a) * to);
  ctx.stroke();
}

function drawDial(now) {
  const w = canvas.width, h = canvas.height, cx = w / 2, cy = h / 2;
  const edge = (angle, inset) => {
    const dx = Math.sin(angle), dy = -Math.cos(angle);
    const k = Math.min((cx - inset) / Math.abs(dx || 1e-9), (cy - inset) / Math.abs(dy || 1e-9));
    return [cx + dx * k, cy + dy * k];
  };
  const pad = h * 0.045;
  ctx.lineCap = 'round';
  for (let i = 0; i < 60; i++) {
    const angle = i * Math.PI / 30, hour = i % 5 === 0;
    const [x, y] = edge(angle, pad);
    const len = h * (hour ? 0.055 : 0.035);
    ctx.strokeStyle = hour ? '#fff' : '#5b606c';
    ctx.lineWidth = h * (hour ? 0.013 : 0.007);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.sin(angle) * len, y + Math.cos(angle) * len);
    ctx.stroke();
    if (hour) caption(String(i / 5 || 12), ...edge(angle, h * 0.175), h * 0.13, '#fff', { weight: 600 });
  }
  caption(DAYS[now.getDay()], cx + h * 0.4, cy, h * 0.065, rgb(themed(0)), { weight: 600 });
  caption(String(now.getDate()), cx + h * 0.52, cy, h * 0.065, '#fff', { weight: 600 });
  if (weather) caption(`${weather.temp}°`, cx - h * 0.46, cy, h * 0.065, '#fff', { weight: 600 });

  const [hour, min, sec] = turns(now);
  for (const [turn, len] of [[hour, 0.24], [min, 0.37]]) {
    hand(cx, cy, turn, 0, h * 0.07, h * 0.012, '#fff');
    hand(cx, cy, turn, h * 0.07, h * len, h * 0.034, '#fff');
  }
  const accent = rgb(themed(0.35));
  hand(cx, cy, sec, -h * 0.06, h * 0.42, h * 0.008, accent);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(cx, cy, h * 0.018, 0, 7);
  ctx.fill();
}

const flips = [];

function drawFlip(now) {
  const w = canvas.width, h = canvas.height;
  const cardH = Math.min(h * 0.7, w * 0.3), cardW = cardH * 0.7, gap = cardH * 0.05, middle = cardH * 0.18;
  const total = cardW * 4 + gap * 2 + middle;
  const y = h * 0.45 - cardH / 2;
  const digits = two(+hours(now)) + two(now.getMinutes());

  const half = (n, x, top, fold = 1) => {
    ctx.save();
    ctx.translate(x, y + cardH / 2);
    ctx.scale(1, fold);
    ctx.beginPath();
    ctx.rect(0, top ? -cardH / 2 : 0, cardW, cardH / 2);
    ctx.clip();
    const g = ctx.createLinearGradient(0, -cardH / 2, 0, cardH / 2);
    g.addColorStop(0, '#32353d');
    g.addColorStop(0.5, '#23252b');
    g.addColorStop(0.5, '#2b2e35');
    g.addColorStop(1, '#1c1e23');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(0, -cardH / 2, cardW, cardH, cardH * 0.08);
    ctx.fill();
    numeral(n, cardW / 2, 0, cardH * 0.56, cardH * 0.09, '#f3f1ea');
    ctx.fillStyle = `rgba(0,0,0,${(1 - fold) * 0.6})`;
    ctx.fillRect(0, -cardH / 2, cardW, cardH);
    ctx.restore();
  };

  [...digits].forEach((d, i) => {
    const f = flips[i] ||= { now: +d, was: +d, at: 0 };
    if (f.now !== +d) Object.assign(f, { was: f.now, now: +d, at: +now });
    const x = (w - total) / 2 + i * cardW + (i > 0 ? gap : 0) + (i > 1 ? middle - gap : 0) + (i > 2 ? gap : 0);
    const t = Math.min(1, (now - f.at) / 600);
    half(f.now, x, true);
    half(t < 1 ? f.was : f.now, x, false);
    if (t < 0.5) half(f.was, x, true, Math.cos(t * Math.PI));
    else if (t < 1) half(f.now, x, false, -Math.cos(t * Math.PI));
    ctx.fillStyle = '#000';
    ctx.fillRect(x, y + cardH / 2 - h * 0.004, cardW, h * 0.008);
  });
  caption(withWeather(longDate(now)), w / 2, h * 0.9, h * 0.06, '#a9afbb');
}

const FLOATS = [
  ['#ff5d73', '#ff9f43', '#ffd166', '#ff7ab8'],
  ['#4f8cff', '#22d3ee', '#7c6cff', '#38bdf8'],
  ['#34d399', '#a3e635', '#2dd4bf', '#facc15'],
  ['#c084fc', '#f472b6', '#818cf8', '#fb7185'],
];

function drawFloat(now) {
  const w = canvas.width, h = canvas.height;
  const size = Math.min(h * 0.66, w * 0.3), weight = size * 0.3, step = size * 0.7;
  const palette = FLOATS[now.getHours() % FLOATS.length];
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.9;
  [...(two(+hours(now)) + two(now.getMinutes()))].forEach((d, i) => {
    const x = w / 2 + (i - 1.5) * step + (i < 2 ? -1 : 1) * size * 0.04;
    const sway = now / 2600 + i * 1.7;
    ctx.save();
    ctx.translate(x + Math.sin(sway * 0.7) * h * 0.008, h / 2 + Math.sin(sway) * h * 0.022);
    ctx.rotate(Math.sin(sway * 0.8) * 0.025);
    numeral(+d, 0, 0, size, weight, palette[i]);
    ctx.restore();
  });
}

const blobs = document.createElement('canvas');
blobs.width = 160;
blobs.height = 72;
const bctx = blobs.getContext('2d');
const AURORA = [[20, 90, 255], [0, 200, 170], [120, 50, 230], [0, 140, 210], [210, 50, 150]];

function drawAurora(now) {
  const w = canvas.width, h = canvas.height;
  bctx.globalCompositeOperation = 'source-over';
  bctx.fillStyle = '#03040c';
  bctx.fillRect(0, 0, 160, 72);
  bctx.globalCompositeOperation = 'lighter';
  AURORA.forEach((c, i) => {
    const t = now / 9000 + i * 2.1;
    const x = 80 + Math.sin(t * 0.9 + i) * 72, y = 40 + Math.cos(t * 1.1) * 30, r = 60 + Math.sin(t * 1.3) * 12;
    const g = bctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgb(c, 0.55));
    g.addColorStop(0.5, rgb(c, 0.18));
    g.addColorStop(1, rgb(c, 0));
    bctx.fillStyle = g;
    bctx.fillRect(0, 0, 160, 72);
  });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(blobs, 0, 0, w, h);
  vectorTime(time(now), w / 2, h * 0.45, Math.min(h * 0.44, w * 0.2), h * 0.03, '#fff');
  caption(withWeather(longDate(now)), w / 2, h * 0.83, h * 0.065, 'rgba(255,255,255,.85)');
}

const DAYLIGHT = [
  [-1, [3, 5, 22], [16, 18, 52]],
  [-0.25, [16, 18, 58], [92, 52, 112]],
  [0, [42, 62, 128], [255, 138, 84]],
  [0.3, [44, 112, 198], [178, 204, 226]],
  [1, [26, 104, 206], [112, 182, 238]],
];

function drawDaylight(now) {
  const w = canvas.width, h = canvas.height;
  const hour = d => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  const rise = weather ? hour(weather.sunrise) : 6, set = weather ? hour(weather.sunset) : 18;
  const day = set - rise, noon = rise + day / 2;
  const altitude = t => {
    const off = Math.abs((t - noon + 36) % 24 - 12);
    return off < day / 2 ? Math.cos(off / day * Math.PI) : -Math.sin((off - day / 2) / (24 - day) * Math.PI);
  };
  const a = altitude(hour(now));
  const i = Math.min(DAYLIGHT.length - 2, DAYLIGHT.findLastIndex(s => s[0] <= a));
  const k = (a - DAYLIGHT[i][0]) / (DAYLIGHT[i + 1][0] - DAYLIGHT[i][0]);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, rgb(mix(DAYLIGHT[i][1], DAYLIGHT[i + 1][1], k)));
  sky.addColorStop(1, rgb(mix(DAYLIGHT[i][2], DAYLIGHT[i + 1][2], k)));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const point = t => [((t - noon + 36) % 24) / 24 * w, h * (0.46 - 0.34 * Math.cos((t - noon) / 12 * Math.PI))];
  const horizon = point(rise)[1];
  ctx.lineWidth = h * 0.006;
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath();
  for (let n = 0; n <= 120; n++) {
    const t = noon - 12 + Math.min(n / 5, 23.999);
    ctx.lineTo(...point((t + 24) % 24));
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.fillRect(0, horizon, w, h - horizon);

  const [sx, sy] = point(hour(now));
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, h * 0.3);
  glow.addColorStop(0, a > 0 ? 'rgba(255,240,190,.75)' : 'rgba(170,190,255,.3)');
  glow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = a > 0 ? '#fff6d6' : '#c9d3ff';
  ctx.beginPath();
  ctx.arc(sx, sy, h * 0.032, 0, 7);
  ctx.fill();

  vectorTime(time(now), w / 2, h * 0.67, Math.min(h * 0.24, w * 0.12), h * 0.026, '#fff');
  if (weather) {
    caption(`Sunrise ${time(weather.sunrise)}`, w * 0.06, h * 0.92, h * 0.055, '#fff', { align: 'left' });
    caption(`Sunset ${time(weather.sunset)}`, w * 0.94, h * 0.92, h * 0.055, '#fff', { align: 'right' });
  }
  caption(longDate(now), w / 2, h * 0.92, h * 0.055, '#fff');
}
