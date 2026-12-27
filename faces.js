const inkOn = (style, x, y, r) => {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
};

function ring(cx, cy, r, width, fraction, colour, from = 0, span = 1) {
  const a = (from - 0.25) * 2 * Math.PI;
  ctx.lineCap = 'round';
  ctx.lineWidth = width;
  for (const [part, alpha] of [[1, 0.2], [fraction, 1]]) {
    ctx.strokeStyle = rgb(colour, alpha);
    ctx.beginPath();
    ctx.arc(cx, cy, r, a, a + Math.max(part, 0.0001) * span * 2 * Math.PI);
    ctx.stroke();
  }
}

function drawRings(now) {
  const w = canvas.width, h = canvas.height, cx = w * 0.235, cy = h / 2;
  const [hour, min, sec] = turns(now);
  [[sec, [255, 120, 90]], [min, [255, 200, 70]], [hour, [150, 110, 255]]].forEach(([t, c], i) => {
    ring(cx, cy, h * (0.4 - i * 0.105), h * 0.082, t, c);
  });
  vectorTime(time(now), w * 0.715, h * 0.42, Math.min(h * 0.28, w * 0.12), h * 0.032, '#fff');
  caption(withWeather(longDate(now)), w * 0.715, h * 0.72, h * 0.055, '#a9afbb');
}

function drawSweep(now) {
  const w = canvas.width, h = canvas.height, cx = w / 2, cy = h / 2;
  const [hour, min] = turns(now);
  const theme = THEMES[settings.theme];
  const calm = Math.min(1, 520 / theme[0].reduce((a, b) => a + b));
  const [bright, deep] = theme.map(c => scale(c, calm));
  const g = ctx.createConicGradient((min - 0.25) * 2 * Math.PI, cx, cy);
  g.addColorStop(0, rgb(scale(deep, 0.1)));
  g.addColorStop(0.45, rgb(scale(deep, 0.5)));
  g.addColorStop(0.8, rgb(deep));
  g.addColorStop(1, rgb(bright));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    inkOn('rgba(255,255,255,.9)', cx + Math.sin(a) * h * 0.43, cy - Math.cos(a) * h * 0.43, h * (i % 3 ? 0.007 : 0.013));
  }
  hand(cx, cy, hour, 0, h * 0.23, h * 0.03, '#fff');
  hand(cx, cy, min, 0, h * 0.39, h * 0.016, '#fff');
  inkOn('#fff', cx, cy, h * 0.026);
  inkOn(rgb(deep), cx, cy, h * 0.01);
  caption(DAYS[now.getDay()], w * 0.09, cy, h * 0.075, '#fff', { weight: 600 });
  caption(String(now.getDate()), w * 0.91, cy, h * 0.075, '#fff', { weight: 600 });
}

function drawLines(now) {
  const w = canvas.width, h = canvas.height;
  const weight = Math.min(h * 0.27, w * 0.12), pad = weight / 2 + h * 0.04;
  const gap = weight + w * 0.012;
  const shares = [0, 1, 2, 3].map(i => 1 + 0.22 * Math.sin(now / 3800 + i * 1.9));
  const room = w - 2 * pad - 3 * gap, sum = shares.reduce((a, b) => a + b);
  let x = pad;
  [...(two(+hours(now)) + two(now.getMinutes()))].forEach((d, i) => {
    const width = room * shares[i] / sum;
    const path = new Path2D();
    path.addPath(STROKES[d], new DOMMatrix([width / 100, 0, 0, (h - 2 * pad) / 160, x, pad]));
    ctx.lineCap = ctx.lineJoin = 'round';
    for (let k = 0; k < 7; k++) {
      ctx.lineWidth = weight * (1 - k * 0.145);
      ctx.strokeStyle = k % 2 ? '#000' : rgb(i < 2 ? themed(k / 9) : mix(themed(k / 9), WHITE, 0.6));
      ctx.stroke(path);
    }
    x += width + gap;
  });
}

const zones = {};

function zoned(now, zone) {
  if (!zone) return now;
  const minute = Math.floor(now / MINUTE);
  if (zones[zone]?.minute !== minute) {
    const shift = new Date(now.toLocaleString('en-US', { timeZone: zone })) - Math.floor(now / 1000) * 1000;
    zones[zone] = { minute, shift };
  }
  return new Date(+now + zones[zone].shift);
}

function drawWorld(now) {
  const w = canvas.width, h = canvas.height, r = Math.min(h * 0.24, w * 0.108), cy = h * 0.4;
  const places = [[settings.city || 'Here'], ['London', 'Europe/London'], ['New York', 'America/New_York'], ['Tokyo', 'Asia/Tokyo']];
  places.forEach(([name, zone], i) => {
    const t = zoned(now, zone), cx = w * (0.14 + i * 0.24);
    const day = t.getHours() >= 6 && t.getHours() < 18;
    const ink = day ? '#15171c' : '#fff';
    inkOn(day ? '#f1eee6' : '#20232b', cx, cy, r);
    for (let k = 0; k < 12; k++) hand(cx, cy, k / 12, r * (k % 3 ? 0.87 : 0.8), r * 0.91, r * (k % 3 ? 0.018 : 0.035), ink);
    const [hour, min, sec] = turns(t);
    hand(cx, cy, hour, 0, r * 0.5, r * 0.07, ink);
    hand(cx, cy, min, 0, r * 0.76, r * 0.045, ink);
    hand(cx, cy, sec, -r * 0.12, r * 0.82, r * 0.018, '#ff8a3d');
    inkOn('#ff8a3d', cx, cy, r * 0.045);
    caption(name, cx, h * 0.755, h * 0.062, '#fff', { weight: 600 });
    const shift = Math.round((t - now) / (15 * MINUTE)) / 4;
    const days = daysUntil(t, now);
    const when = days ? (days > 0 ? 'Tomorrow' : 'Yesterday') : 'Today';
    caption(i ? `${time(t)}  ·  ${shift > 0 ? '+' : shift < 0 ? '−' : ''}${Math.abs(shift)}h` : time(t), cx, h * 0.835, h * 0.05, '#a9afbb');
    caption(when, cx, h * 0.905, h * 0.042, '#7d8494');
  });
}

const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

function drawClassic(now) {
  const w = canvas.width, h = canvas.height, cx = w / 2, cy = h / 2, r = h * 0.46;
  const back = ctx.createRadialGradient(cx, cy, r, cx, cy, w * 0.6);
  back.addColorStop(0, rgb(scale(themed(1), 0.34)));
  back.addColorStop(1, rgb(scale(themed(1), 0.1)));
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, w, h);
  inkOn('#c9a86a', cx, cy, r);
  const face = ctx.createRadialGradient(cx, cy - r * 0.3, 0, cx, cy, r);
  face.addColorStop(0, '#fffdf5');
  face.addColorStop(1, '#eee5cf');
  inkOn(face, cx, cy, r * 0.975);
  const ink = '#1c2333';
  for (let i = 0; i < 60; i++) hand(cx, cy, i / 60, r * (i % 5 ? 0.92 : 0.89), r * 0.94, r * (i % 5 ? 0.006 : 0.014), ink);
  ROMAN.forEach((s, i) => {
    if (i === 6) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(i * Math.PI / 6);
    ctx.translate(0, -r * 0.76);
    if (i > 3 && i < 9) ctx.rotate(Math.PI);
    ctx.font = `500 ${r * 0.155}px Georgia, "Noto Serif", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    ctx.fillText(s, 0, 0);
    ctx.restore();
  });
  const [hour, min, sec] = turns(now), sy = cy + r * 0.52, sr = r * 0.23;
  ctx.strokeStyle = '#b9ab8b';
  ctx.lineWidth = r * 0.007;
  ctx.beginPath();
  ctx.arc(cx, sy, sr, 0, 7);
  ctx.stroke();
  for (let i = 0; i < 12; i++) hand(cx, sy, i / 12, sr * 0.82, sr * 0.93, r * 0.007, ink);
  hand(cx, sy, sec, -sr * 0.2, sr * 0.78, r * 0.011, '#a8322a');
  inkOn('#a8322a', cx, sy, r * 0.018);

  ctx.shadowColor = 'rgba(40,30,10,.35)';
  ctx.shadowBlur = h * 0.012;
  ctx.shadowOffsetY = h * 0.006;
  for (const [turn, len, wide] of [[hour, 0.5, 0.05], [min, 0.8, 0.036]]) {
    const a = turn * 2 * Math.PI;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = '#1d3f8f';
    ctx.beginPath();
    ctx.moveTo(-r * wide * 0.45, r * 0.12);
    ctx.lineTo(-r * wide, -r * len * 0.62);
    ctx.lineTo(0, -r * len);
    ctx.lineTo(r * wide, -r * len * 0.62);
    ctx.lineTo(r * wide * 0.45, r * 0.12);
    ctx.fill();
    ctx.restore();
  }
  ctx.shadowColor = 'transparent';
  inkOn('#c9a86a', cx, cy, r * 0.04);

  caption(now.toLocaleDateString('en-GB', { weekday: 'long' }), w * 0.135, h * 0.45, h * 0.062, '#fff', { weight: 600 });
  caption(now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }), w * 0.135, h * 0.54, h * 0.052, 'rgba(255,255,255,.72)');
  if (weather) {
    caption(`${weather.temp}°`, w * 0.865, h * 0.45, h * 0.085, '#fff', { weight: 600 });
    caption(settings.city, w * 0.865, h * 0.54, h * 0.052, 'rgba(255,255,255,.72)');
  }
}

const LUNATION = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const PHASES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
const MOON = 380;
let moon;

function seeded(n) {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
}

function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const at = (a, b) => seeded(a * 1.7 + b * 57.3);
  const s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
}

function buildMoon(phase) {
  const art = document.createElement('canvas');
  art.width = art.height = MOON;
  const g = art.getContext('2d'), img = g.createImageData(MOON, MOON), R = MOON / 2;
  const craters = Array.from({ length: 70 }, (_, i) => [seeded(i + 1) * 1.8 - 0.9, seeded(i + 101) * 1.8 - 0.9, 0.02 + seeded(i + 201) ** 3 * 0.11]);
  const lx = Math.sin(phase * 2 * Math.PI), lz = -Math.cos(phase * 2 * Math.PI);
  for (let y = 0; y < MOON; y++) for (let x = 0; x < MOON; x++) {
    const nx = (x - R + 0.5) / R, ny = (y - R + 0.5) / R, d = Math.hypot(nx, ny);
    if (d >= 1) continue;
    const nz = Math.sqrt(1 - d * d);
    const seas = noise(nx * 1.9 + 9, ny * 1.9 + 4) * 0.65 + noise(nx * 5 + 3, ny * 5 + 8) * 0.35;
    let shade = 0.88 - 0.36 * Math.max(0, Math.min(1, (seas - 0.44) / 0.2)) + (noise(nx * 13 + 40, ny * 13 + 40) - 0.5) * 0.12;
    for (const [cx, cy, cr] of craters) {
      const k = Math.hypot(nx - cx, ny - cy) / cr;
      if (k < 1.6) shade += 0.07 * Math.exp(-(((k - 1) / 0.22) ** 2)) - 0.08 * Math.max(0, 1 - k * k);
    }
    const lit = Math.max(0, Math.min(1, (nx * lx + nz * lz) * 1.9 + 0.04));
    const v = shade * (lit * (0.72 + 0.28 * nz) + 0.035) * 255;
    const i = (y * MOON + x) * 4;
    img.data.set([v, v * 0.98, v * 0.93, 255 * Math.min(1, (1 - d) * R)], i);
  }
  g.putImageData(img, 0, 0);
  return art;
}

function drawMoon(now) {
  const w = canvas.width, h = canvas.height;
  const phase = ((now - NEW_MOON) / 864e5 / LUNATION) % 1;
  const hour = Math.floor(now / 36e5);
  if (moon?.hour !== hour) moon = { hour, art: buildMoon(phase) };
  for (let i = 0; i < 90; i++) {
    inkOn(`rgba(255,255,255,${0.35 + 0.3 * Math.sin(now / 1400 + i)})`, seeded(i + 300) * w, seeded(i + 400) * h, h * (0.0012 + seeded(i + 500) * 0.0022));
  }
  const size = h * 0.8, cx = w * 0.27;
  inkOn('#000', cx, h / 2, size / 2);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(moon.art, cx - size / 2, (h - size) / 2, size, size);
  const full = Math.round(((1.5 - phase) % 1) * LUNATION);
  const x = w * 0.71;
  vectorTime(time(now), x, h * 0.37, Math.min(h * 0.29, w * 0.125), h * 0.028, '#fff');
  caption(PHASES[Math.round(phase * 8) % 8], x, h * 0.66, h * 0.07, '#f3ecd8', { weight: 600 });
  caption(`${Math.round((1 - Math.cos(phase * 2 * Math.PI)) * 50)}% lit   ·   ${full ? `Full in ${full} day${full > 1 ? 's' : ''}` : 'Full today'}`, x, h * 0.755, h * 0.05, '#a9afbb');
}

function drawBloom(now) {
  const w = canvas.width, h = canvas.height;
  const breath = (1 - Math.cos(now / 4000 * Math.PI)) / 2;
  const r = h * (0.13 + breath * 0.1), reach = h * (0.03 + breath * 0.2);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + now / 9000 + breath * 0.9;
    const x = w / 2 + Math.cos(a) * reach, y = h / 2 + Math.sin(a) * reach;
    const c = mix(THEMES[settings.theme][0], i % 2 ? [40, 220, 190] : THEMES[settings.theme][1], 0.6);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgb(c, 0.2));
    g.addColorStop(0.92, rgb(c, 0.5));
    g.addColorStop(1, rgb(c, 0));
    inkOn(g, x, y, r);
  }
  ctx.restore();
  const s = time(now), [hh, mm] = s.split(':');
  const size = Math.min(h * 0.31, w * 0.135);
  vectorTime(hh, w * 0.15, h / 2, size, h * 0.03, '#fff');
  vectorTime(mm, w * 0.85, h / 2, size, h * 0.03, '#fff');
}

let battery;
navigator.getBattery?.().then(b => { battery = b; });

function gauge(cx, cy, r, fraction, colour, value, name) {
  ring(cx, cy, r, r * 0.14, Math.max(0, Math.min(1, fraction)), colour, 0.625, 0.75);
  caption(value, cx, cy - r * 0.03, r * (value.length > 5 ? 0.38 : 0.5), '#fff', { weight: 600 });
  caption(name, cx, cy + r * 0.8, r * 0.24, '#a9afbb', { weight: 600 });
}

function drawDashboard(now) {
  const w = canvas.width, h = canvas.height;
  const left = w * 0.29, r = h * 0.165;
  vectorTime(time(now), left, h * 0.36, Math.min(h * 0.32, w * 0.135), h * 0.036, rgb(themed(0)));
  caption(longDate(now), left, h * 0.63, h * 0.062, '#fff', { weight: 600 });
  const m = cards()[0];
  if (m && isTeam(m)) {
    const line = m.state === 'pre' ? `${m.home.name} v ${m.away.name}` : `${m.home.name} ${m.home.score}–${m.away.score} ${m.away.name}`;
    const day = kickoff(m, now);
    const when = m.state === 'in' ? m.clock : m.state === 'post' ? 'Full time' : `${day.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase())}, ${time(m.start)}`;
    caption(line, left, h * 0.77, h * 0.056, rgb(visible(TEAM_COLOUR)), { weight: 600 });
    caption(when, left, h * 0.845, h * 0.048, m.state === 'in' ? rgb(LIVE) : '#a9afbb');
  }
  const day = (now - new Date(now).setHours(0, 0, 0, 0)) / 864e5;
  const spots = [[w * 0.68, h * 0.28], [w * 0.87, h * 0.28], [w * 0.68, h * 0.74], [w * 0.87, h * 0.74]];
  gauge(...spots[0], r, day, [255, 170, 70], `${Math.floor(day * 100)}%`, 'Day');
  gauge(...spots[1], r, now.getSeconds() / 60, [150, 120, 255], two(now.getSeconds()), 'Seconds');
  if (weather) {
    gauge(...spots[2], r, (weather.temp - weather.low) / (weather.high - weather.low || 1), [70, 200, 255], `${weather.temp}°`, `${weather.low}° – ${weather.high}°`);
  } else gauge(...spots[2], r, 0, [70, 200, 255], '–', 'No city');
  if (battery) gauge(...spots[3], r, battery.level, battery.level > 0.2 ? [90, 220, 130] : LIVE, `${Math.round(battery.level * 100)}%`, battery.charging ? 'Charging' : 'Battery');
  else gauge(...spots[3], r, now.getMinutes() / 60, [90, 220, 130], two(now.getMinutes()), 'Minutes');
}

const UNITS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty'];

function minuteWords(m) {
  if (!m) return 'o’clock';
  if (m < 10) return `oh ${UNITS[m]}`;
  return m < 20 ? UNITS[m] : TENS[Math.floor(m / 10)] + (m % 10 ? `-${UNITS[m % 10]}` : '');
}

function drawWords(now) {
  const w = canvas.width, h = canvas.height, hour = now.getHours(), x = w * 0.07;
  const line = (s, y, weight, style) => {
    let size = h * 0.35;
    ctx.font = `${weight} ${size}px system-ui, sans-serif`;
    size *= Math.min(1, w * 0.86 / ctx.measureText(s).width);
    caption(s, x, y, size, style, { align: 'left', weight });
  };
  line(UNITS[hour % 12], h * 0.27, 800, rgb(themed(0)));
  line(minuteWords(now.getMinutes()), h * 0.6, 300, '#fff');
  const part = hour < 5 || hour >= 21 ? 'at night' : hour < 12 ? 'in the morning' : hour < 17 ? 'in the afternoon' : 'in the evening';
  caption(`${part}   ·   ${withWeather(longDate(now))}`, x, h * 0.87, h * 0.055, '#a9afbb', { align: 'left' });
}
