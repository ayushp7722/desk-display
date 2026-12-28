const ZODIAC = [
  'M10 18V8C10 2 3 1 3 6C3 8 4 9 5 9M10 8C10 2 17 1 17 6C17 8 16 9 15 9',
  'M4 2C5 7 8 8 10 8C12 8 15 7 16 2M10 8A5 5 0 1 0 10 18A5 5 0 1 0 10 8',
  'M3 3C7 5 13 5 17 3M3 17C7 15 13 15 17 17M7 4.5V15.5M13 4.5V15.5',
  'M17 6C13 3 7 3 4 6M3 14C7 17 13 17 16 14M4 7.5A2.5 2.5 0 1 0 9 7.5A2.5 2.5 0 1 0 4 7.5M11 12.5A2.5 2.5 0 1 0 16 12.5A2.5 2.5 0 1 0 11 12.5',
  'M3 13A2.5 2.5 0 1 0 8 13A2.5 2.5 0 1 0 3 13M7.5 11.5C6 8 5 3 10 3C15 3 14 8 12.5 11C11 14 12 18 16 16.5',
  'M3 4C5 4 5 5 5 7V15M5 7C5 4 9 4 9 7V15M9 7C9 4 13 4 13 7V14C13 17 15 18 17 18M13 9C16 6 19 9 11 17',
  'M3 17H17M3 13H8C4 9 6 4 10 4C14 4 16 9 12 13H17',
  'M3 4C5 4 5 5 5 7V15M5 7C5 4 9 4 9 7V15M9 7C9 4 13 4 13 7V14C13 17 15 17 17.5 16M15.5 14L17.5 16L15.5 18',
  'M4 17L16 4M10 4H16V10M5 9L12 15',
  'M3 4C6 4 6 7 6 13C6 7 8 4 10.5 4C13 4 12 9 12 13C12 17 9 18 8 18M12 13A3 3 0 1 1 15 16C13 16 12 14 12 13',
  'M3 8L6 5L9 8L12 5L15 8L17.5 5.5M3 15L6 12L9 15L12 12L15 15L17.5 12.5',
  'M5 3C9 7 9 13 5 17M15 3C11 7 11 13 15 17M4 10H16',
].map(d => new Path2D(d));
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const J2000 = Date.UTC(2000, 0, 1, 12);
const GOLD = ['#fff1c2', '#d9ac5c', '#f7dc9a', '#a5742c'];

function sunLongitude(d) {
  const days = (d - J2000) / 864e5, g = (357.529 + 0.98560028 * days) * Math.PI / 180;
  return (280.459 + 0.98564736 * days + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) % 360;
}

function stars(g, w, h, count, seed) {
  for (let i = 0; i < count; i++) {
    const s = seeded(i + seed), tint = seeded(i + seed + 0.3);
    disc(g, seeded(i * 1.3 + seed) * w, seeded(i * 2.1 + seed + 7) * h, h * (0.0007 + s ** 6 * 0.0032), `rgba(${tint < 0.2 ? '255,214,170' : tint > 0.75 ? '176,204,255' : '255,255,255'},${0.25 + s * 0.7})`);
  }
}

function moonArt(now) {
  const hour = Math.floor(now / 36e5);
  if (moon?.hour !== hour) moon = { hour, art: buildMoon(((now - NEW_MOON) / 864e5 / LUNATION) % 1) };
  return moon.art;
}

function drawAstro(now) {
  const w = canvas.width, h = canvas.height, u = Math.min(h, w / 2.1), cx = w / 2, cy = h / 2, r = u * 0.485;
  const clock = d => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  const rise = weather ? clock(weather.sunrise) : 6, set = weather ? clock(weather.sunset) : 18;
  const turn24 = t => (t / 24 + 0.5) % 1;
  const phase = ((now - NEW_MOON) / 864e5 / LUNATION) % 1, sun = turn24(clock(now)), L = sunLongitude(now);
  const min = turns(now)[1];

  ctx.drawImage(layer('heavens', w, h, g => {
    g.fillStyle = radial(g, cx, cy, w * 0.6, '#16286a', [0.5, '#0a1440'], '#03061a');
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = seeded(i + 40) * w, y = seeded(i + 80) * h, s = u * (0.15 + seeded(i + 3) * 0.25);
      disc(g, x, y, s, radial(g, x, y, s, i % 2 ? 'rgba(90,120,255,.1)' : 'rgba(180,90,220,.07)', 'rgba(0,0,0,0)'));
    }
    stars(g, w, h, 900, 11);
    g.lineWidth = Math.max(1, u * 0.0015);
    for (let k = 1; k < 9; k++) arc(g, cx, cy, r + k * u * 0.09, Math.max(1, u * 0.0012), 'rgba(230,190,110,.2)');
    for (let i = 0; i < 72; i++) spoke(g, cx, cy, i / 72, r, w, Math.max(1, u * 0.001), `rgba(230,190,110,${i % 6 ? 0.07 : 0.2})`);
    for (let c = 0; c < 10; c++) {
      const side = c % 2 ? 1 : -1, bx = cx + side * u * (0.6 + seeded(c + 5) * 0.4), by = h * (c % 4 < 2 ? 0.05 + seeded(c + 9) * 0.1 : 0.86 + seeded(c + 9) * 0.07);
      const points = Array.from({ length: 5 }, (_, i) => [bx + (seeded(c * 7 + i) - 0.5) * u * 0.26, by + (seeded(c * 11 + i + 60) - 0.5) * u * 0.11]);
      points.sort((a, b) => a[0] - b[0]);
      g.strokeStyle = 'rgba(247,220,154,.45)';
      g.beginPath();
      points.forEach(p => g.lineTo(...p));
      g.stroke();
      points.forEach(([x, y], i) => {
        g.fillStyle = '#ffe9b0';
        g.beginPath();
        for (let k = 0; k < 8; k++) g.lineTo(...at(x, y, k / 8, u * (k % 2 ? 0.0022 : 0.006 + (i % 3) * 0.0025)));
        g.fill();
      });
    }
    g.lineWidth = u * 0.003;
    for (const inset of [0.018, 0.03]) {
      g.strokeStyle = linear(g, 0, 0, w, h, ...GOLD, '#fff1c2');
      g.strokeRect(u * inset, u * inset, w - 2 * u * inset, h - 2 * u * inset);
    }
    for (const x of [u * 0.024, w - u * 0.024]) for (const y of [u * 0.024, h - u * 0.024]) {
      rim(g, x, y, u * 0.05, u * 0.03, 'gold');
      disc(g, x, y, u * 0.03, '#0a1440');
      for (let i = 0; i < 8; i++) spoke(g, x, y, i / 8, u * 0.008, u * 0.028, u * 0.004, '#f7dc9a');
    }
  }), 0, 0);

  ctx.drawImage(layer(`astro-${rise.toFixed(1)}-${set.toFixed(1)}`, w, h, g => {
    disc(g, cx + u * 0.008, cy + u * 0.014, r * 1.01, 'rgba(0,0,0,.5)');
    rim(g, cx, cy, r, r * 0.965, 'gold');
    annulus(g, cx, cy, r * 0.965, r * 0.83, radial(g, cx, cy, r, [0.8, '#101f5c'], [0.9, '#1d3590'], '#0a1442'));
    for (let i = 0; i < 120; i++) spoke(g, cx, cy, i / 120, r * (i % 5 ? 0.948 : 0.935), r * 0.962, u * (i % 10 ? 0.0014 : 0.003), '#f7dc9a');
    for (let t = 1; t <= 24; t++) engrave(g, String(t), ...at(cx, cy, turn24(t), r * 0.885), r * 0.075, '#ffe9b0', { turn: turn24(t), weight: 700 });
    rim(g, cx, cy, r * 0.84, r * 0.815, 'gold', 0.3);

    const sky = [];
    for (let i = 0; i <= 96; i++) {
      const t = (i / 4 + 12) % 24, edge = Math.min((t - rise + 24) % 24, (set - t + 24) % 24);
      const inside = t > rise && t < set, near = Math.min(Math.abs(t - rise), Math.abs(t - set));
      const c = inside ? mix([255, 176, 96], [74, 156, 236], Math.min(1, edge / 1.8)) : mix([214, 92, 82], [12, 16, 52], Math.min(1, Math.min(near, 24 - near) / 1.7));
      sky.push([i / 96, rgb(c)]);
    }
    disc(g, cx, cy, r * 0.815, conic(g, cx, cy, 0, ...sky));
    disc(g, cx, cy, r * 0.815, radial(g, cx, cy, r * 0.815, 'rgba(255,255,255,.18)', [0.5, 'rgba(0,0,0,0)'], 'rgba(0,0,20,.45)'));
    const day = set - rise;
    for (let i = 0; i < 24; i++) {
      const t = i < 12 ? rise + day * i / 12 : set + (24 - day) * (i - 12) / 12;
      const main = i % 6 === 0;
      g.strokeStyle = main ? '#fff1c2' : 'rgba(247,220,154,.6)';
      g.lineWidth = u * (main ? 0.004 : 0.0018);
      g.beginPath();
      for (let k = 0; k <= 12; k++) g.lineTo(...at(cx, cy, turn24(t) + Math.sin(k / 12 * Math.PI) * 0.018, r * (0.56 + k / 12 * 0.255)));
      g.stroke();
    }
    arcText(g, 'SUNRISE', cx, cy, r * 0.765, turn24(rise) + 0.055, r * 0.042, '#1b1230', { weight: 700 });
    arcText(g, 'SUNSET', cx, cy, r * 0.765, turn24(set) - 0.055, r * 0.042, '#1b1230', { weight: 700 });
  }), 0, 0);

  const ringR = r * 0.68;
  const zodiac = layer('zodiac', ringR * 2, ringR * 2, (g, s) => {
    const c = s / 2;
    rim(g, c, c, c * 0.99, c * 0.94, 'gold');
    annulus(g, c, c, c * 0.94, c * 0.68, radial(g, c, c, c, [0.68, '#1a1142'], [0.82, '#33206e'], '#150d38'));
    rim(g, c, c, c * 0.7, c * 0.66, 'gold', 0.4);
    for (let i = 0; i < 72; i++) spoke(g, c, c, i / 72, c * 0.89, c * 0.94, u * 0.0016, '#f7dc9a');
    ZODIAC.forEach((p, i) => {
      spoke(g, c, c, -i / 12, c * 0.7, c * 0.94, u * 0.003, '#f7dc9a');
      const [x, y] = at(c, c, -(i + 0.5) / 12, c * 0.8), k = c * 0.0088;
      g.save();
      g.translate(x, y);
      g.rotate(-(i + 0.5) / 12 * TAU);
      g.scale(k, k);
      g.translate(-10, -10);
      g.lineWidth = 1.7;
      g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = '#ffe9b0';
      g.stroke(p);
      g.restore();
    });
  });
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((sun + L / 360) * TAU);
  ctx.drawImage(zodiac, -ringR, -ringR);
  ctx.restore();

  ctx.drawImage(layer('earth', ringR * 1.4, ringR * 1.4, (g, s) => {
    const c = s / 2, R = ringR * 0.66;
    disc(g, c, c, R, radial(g, c, c, R, '#22408f', '#081036'));
    for (let i = 0; i < 48; i++) {
      g.strokeStyle = 'rgba(247,220,154,.34)';
      g.lineWidth = Math.max(1, u * 0.0014);
      g.beginPath();
      g.arc(...at(c, c, i / 48, R * 0.5), R * 0.48, 0, TAU);
      g.stroke();
    }
  }), cx - ringR * 0.7, cy - ringR * 0.7);

  const lune = sun - phase, light = [255, 240, 190], dark = [142, 96, 34];
  pointer(cx, cy, lune, [[u * 0.003, -r * 0.16], [u * 0.004, r * 0.5]], [240, 244, 255], [120, 130, 158], u * 0.008);
  const [mx, my] = at(cx, cy, lune, r * 0.56);
  const ball = r * 0.075;
  disc(ctx, mx + ball * 0.15, my + ball * 0.25, ball * 1.12, 'rgba(0,0,0,.45)');
  rim(ctx, mx, my, ball * 1.16, ball * 0.96, 'steel');
  disc(ctx, mx, my, ball, '#05070f');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(moonArt(now), mx - ball, my - ball, ball * 2, ball * 2);

  pointer(cx, cy, sun, [[u * 0.012, -r * 0.2], [u * 0.004, -r * 0.05], [u * 0.005, r * 0.72], [u * 0.012, r * 0.755], [0, r * 0.83]], light, dark, u * 0.01);
  const [sx, sy] = at(cx, cy, sun, r * 0.56), s = r * 0.1;
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath();
  for (let i = 0; i < 32; i++) ctx.lineTo(...at(sx + s * 0.1, sy + s * 0.16, sun + i / 32, s * (i % 2 ? 0.72 : 1.18)));
  ctx.fill();
  ctx.fillStyle = conic(ctx, sx, sy, 0.1, ...METAL.gold);
  ctx.beginPath();
  for (let i = 0; i < 32; i++) ctx.lineTo(...at(sx, sy, sun + i / 32, s * (i % 2 ? 0.72 : i % 4 ? 1.02 : 1.22)));
  ctx.fill();
  disc(ctx, sx, sy, s * 0.68, radial(ctx, sx - s * 0.2, sy - s * 0.2, s * 0.9, '#fffbe0', '#ffc84a', '#b56a12'));

  pointer(cx, cy, min, [[u * 0.007, -r * 0.14], [u * 0.004, 0], [u * 0.005, r * 0.6], [u * 0.014, r * 0.66], [u * 0.004, r * 0.72], [0, r * 0.94]], [255, 255, 255], [128, 138, 160], u * 0.012);
  rim(ctx, cx, cy, r * 0.06, r * 0.02, 'gold');
  jewel(ctx, cx, cy, r * 0.02);

  const lx = cx - u * 0.79, size = u * 0.36;
  disc(ctx, lx, cy - u * 0.09, size * 0.56, 'rgba(3,6,26,.8)');
  rim(ctx, lx, cy - u * 0.09, size * 0.58, size * 0.53, 'gold');
  ctx.drawImage(moonArt(now), lx - size / 2, cy - u * 0.09 - size / 2, size, size);
  engrave(ctx, PHASES[Math.round(phase * 8) % 8], lx, cy + u * 0.2, u * 0.052, '#ffe9b0');
  const full = Math.round(((1.5 - phase) % 1) * LUNATION);
  engrave(ctx, full ? `Full in ${full} day${full > 1 ? 's' : ''}` : 'Full today', lx, cy + u * 0.27, u * 0.038, '#b9c3ea');

  const rx = cx + u * 0.79;
  engrave(ctx, time(now), rx, cy - u * 0.12, u * 0.17, linear(ctx, 0, -u * 0.08, 0, u * 0.08, ...GOLD));
  engrave(ctx, now.toLocaleDateString('en-GB', { weekday: 'long' }), rx, cy + u * 0.01, u * 0.05, '#ffe9b0');
  engrave(ctx, now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }), rx, cy + u * 0.075, u * 0.042, '#b9c3ea');
  engrave(ctx, `Sun in ${SIGNS[Math.floor(L / 30)]}`, rx, cy + u * 0.2, u * 0.042, '#ffe9b0');
  if (weather) engrave(ctx, `${time(weather.sunrise)}  –  ${time(weather.sunset)}`, rx, cy + u * 0.265, u * 0.038, '#b9c3ea');
}

const tubes = [];

function drawNixie(now) {
  const w = canvas.width, h = canvas.height, u = Math.min(h, w / 2.14);
  const tw = u * 0.29, th = u * 0.76, top = h * 0.5 - u * 0.465, shelf = top + th * 0.985;
  const xs = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((k, i) => w / 2 + k * u * 0.305 + ((i >> 1) - 1) * u * 0.1);
  const digits = hours(now).padStart(2, ' ') + two(now.getMinutes()) + two(now.getSeconds());

  ctx.drawImage(layer('mantel', w, h, g => {
    g.fillStyle = linear(g, 0, 0, 0, shelf, '#120a07', '#2a150c');
    g.fillRect(0, 0, w, h);
    for (const x of xs) {
      g.fillStyle = radial(g, x, top + th * 0.5, u * 0.5, 'rgba(255,110,30,.2)', 'rgba(255,90,20,0)');
      g.fillRect(0, 0, w, h);
    }
    const gw = 900, gh = 170, wood = document.createElement('canvas');
    wood.width = gw;
    wood.height = gh;
    const t = wood.getContext('2d'), img = t.createImageData(gw, gh);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const warp = noise(x * 0.006, y * 0.03) * 9 + noise(x * 0.02, y * 0.05 + 30) * 1.5;
      const band = 0.5 + 0.5 * Math.sin(y * 0.16 + warp * 2.4), fine = noise(x * 0.05, y * 1.6 + 90);
      const k = 0.35 + band * 0.4 + fine * 0.35;
      img.data.set([118 * k, 62 * k, 32 * k, 255], (y * gw + x) * 4);
    }
    t.putImageData(img, 0, 0);
    const edge = shelf - u * 0.05;
    g.drawImage(wood, 0, edge, w, h - edge);
    g.fillStyle = linear(g, 0, edge, 0, h, 'rgba(255,190,120,.25)', [0.12, 'rgba(0,0,0,0)'], 'rgba(0,0,0,.65)');
    g.fillRect(0, edge, w, h - edge);
    const strip = shelf + u * 0.085;
    g.fillStyle = linear(g, 0, strip, 0, strip + u * 0.02, '#fff1c2', '#c9973f', '#5b3a12');
    g.fillRect(0, strip, w, u * 0.016);
    g.fillStyle = 'rgba(0,0,0,.45)';
    g.fillRect(0, strip + u * 0.016, w, u * 0.012);
    for (const x of xs) {
      g.fillStyle = radial(g, x, shelf, tw, 'rgba(255,140,50,.45)', 'rgba(255,110,30,0)');
      g.fillRect(x - tw, edge, tw * 2, h - edge);
      for (const [rx, ry, dy, style] of [[0.6, 0.125, 0.012, 'rgba(0,0,0,.6)'], [0.56, 0.115, 0, linear(g, x - tw * 0.56, 0, x + tw * 0.56, 0, '#5b3a12', '#ffe9ae', '#a87a31', '#fff1c2', '#8a5f22', '#e9c46f', '#4d3010')], [0.5, 0.095, -0.008, '#120b08']]) {
        g.fillStyle = style;
        g.beginPath();
        g.ellipse(x, shelf + dy * u, tw * rx, tw * ry, 0, 0, TAU);
        g.fill();
      }
    }
    [xs[0] - u * 0.19, (xs[1] + xs[2]) / 2, (xs[3] + xs[4]) / 2, xs[5] + u * 0.19].forEach((x, i) => screw(g, x, shelf + u * 0.02, u * 0.011, 0.1 + i * 0.12, false));
  }), 0, 0);

  const glass = g => {
    g.beginPath();
    g.moveTo(tw * 0.05, th * 0.98);
    g.lineTo(tw * 0.05, th * 0.24);
    g.bezierCurveTo(tw * 0.05, th * 0.09, tw * 0.3, th * 0.075, tw * 0.44, th * 0.06);
    g.bezierCurveTo(tw * 0.47, th * 0.05, tw * 0.47, th * 0.01, tw * 0.5, th * 0.005);
    g.bezierCurveTo(tw * 0.53, th * 0.01, tw * 0.53, th * 0.05, tw * 0.56, th * 0.06);
    g.bezierCurveTo(tw * 0.7, th * 0.075, tw * 0.95, th * 0.09, tw * 0.95, th * 0.24);
    g.lineTo(tw * 0.95, th * 0.98);
    g.quadraticCurveTo(tw / 2, th * 1.02, tw * 0.05, th * 0.98);
  };
  const size = th * 0.5, mid = th * 0.52;
  const wire = (g, n, x, y, width, style) => {
    const s = size / 160, slim = s * 0.74, path = new Path2D();
    path.addPath(STROKES[n], new DOMMatrix([slim, 0, 0, s, x - 50 * slim, y - size / 2]));
    g.lineWidth = width;
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = style;
    g.stroke(path);
  };
  const back = layer('tube', tw, th * 1.03, g => {
    g.save();
    glass(g);
    g.fillStyle = linear(g, 0, 0, tw, 0, 'rgba(70,40,26,.75)', 'rgba(18,10,8,.72)', 'rgba(26,14,10,.7)', 'rgba(60,34,22,.75)');
    g.fill();
    g.clip();
    for (const x of [0.17, 0.83]) spoke(g, tw * x, th * 0.55, 0, -th * 0.36, th * 0.36, tw * 0.018, '#8d8178');
    for (const y of [0.2, 0.845]) {
      g.fillStyle = linear(g, tw * 0.12, 0, tw * 0.88, 0, '#6d655c', '#e8e0d2', '#a69c8d', '#5a5249');
      g.beginPath();
      g.ellipse(tw / 2, th * y, tw * 0.38, th * 0.014, 0, 0, TAU);
      g.fill();
    }
    for (let i = 0; i < 9; i++) spoke(g, tw * (0.2 + i * 0.075), th * 0.92, 0, -th * 0.07, th * 0.07, tw * 0.01, '#a59a8d');
    g.fillStyle = 'rgba(190,200,215,.18)';
    g.beginPath();
    g.ellipse(tw / 2, th * 0.115, tw * 0.3, th * 0.035, 0, 0, TAU);
    g.fill();
    for (const n of [1, 6, 2, 7, 5, 0, 4, 9, 8, 3]) wire(g, n, tw / 2 + (n % 3 - 1) * tw * 0.008, mid + (n % 4 - 1.5) * th * 0.003, tw * 0.02, 'rgba(120,92,74,.42)');
    g.restore();
  });
  const mesh = layer('mesh', tw, th * 1.03, g => {
    glass(g);
    g.clip();
    g.strokeStyle = 'rgba(200,170,140,.16)';
    g.lineWidth = Math.max(1, tw * 0.004);
    const c = tw * 0.032;
    for (let row = 0; row * c * 1.5 < th * 0.62; row++) for (let col = 0; col * c * 1.732 < tw * 0.68; col++) {
      const x = tw * 0.17 + (col + (row % 2) / 2) * c * 1.732, y = th * 0.215 + row * c * 1.5;
      g.beginPath();
      for (let k = 0; k < 6; k++) g.lineTo(...at(x, y, k / 6, c));
      g.closePath();
      g.stroke();
    }
    glass(g);
    g.lineWidth = tw * 0.022;
    g.strokeStyle = linear(g, 0, 0, tw, 0, 'rgba(255,240,225,.6)', 'rgba(255,220,190,.12)', 'rgba(255,220,190,.1)', 'rgba(255,240,225,.45)');
    g.stroke();
    g.fillStyle = linear(g, tw * 0.09, 0, tw * 0.25, 0, 'rgba(255,255,255,.3)', 'rgba(255,255,255,.03)');
    g.beginPath();
    g.roundRect(tw * 0.1, th * 0.2, tw * 0.11, th * 0.62, tw * 0.05);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.16)';
    g.beginPath();
    g.roundRect(tw * 0.86, th * 0.24, tw * 0.03, th * 0.52, tw * 0.015);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.4)';
    g.beginPath();
    g.ellipse(tw * 0.27, th * 0.135, tw * 0.1, th * 0.012, -0.45, 0, TAU);
    g.fill();
  });
  const lit = n => layer(`lit-${n}`, tw * 2, th * 1.03, (g, s) => {
    g.globalCompositeOperation = 'lighter';
    disc(g, s / 2, mid, tw, radial(g, s / 2, mid, tw, 'rgba(255,100,25,.34)', [0.5, 'rgba(255,80,15,.12)'], 'rgba(255,70,10,0)'));
    g.shadowColor = '#ff5a10';
    for (const blur of [0.2, 0.08]) {
      g.shadowBlur = tw * blur;
      wire(g, n, s / 2, mid, tw * 0.05, 'rgba(255,96,24,.75)');
    }
    g.shadowBlur = 0;
    g.globalCompositeOperation = 'source-over';
    wire(g, n, s / 2, mid, tw * 0.043, '#ff8a3a');
    wire(g, n, s / 2, mid, tw * 0.018, '#ffe3b0');
  });

  [...digits].forEach((d, i) => {
    const x = xs[i] - tw / 2;
    const s = tubes[i] ||= { now: d, was: d, at: 0 };
    if (s.now !== d) Object.assign(s, { was: s.now, now: d, at: +now });
    const t = Math.min(1, (now - s.at) / 220), hum = 0.96 + 0.04 * Math.sin(now / 90 + i * 2);
    ctx.drawImage(back, x, top);
    ctx.globalCompositeOperation = 'lighter';
    for (const [digit, k] of [[s.was, 1 - t], [s.now, t]]) {
      if (k <= 0 || digit === ' ') continue;
      const art = lit(+digit);
      ctx.globalAlpha = k * hum;
      ctx.drawImage(art, x - tw / 2, top);
      ctx.save();
      ctx.globalAlpha = k * 0.16;
      ctx.translate(0, shelf + u * 0.02);
      ctx.scale(1, -0.42);
      ctx.drawImage(art, x - tw / 2, -th * 0.86);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(mesh, x, top);
  });
  const on = 0.55 + 0.45 * Math.cos(now / 1000 * TAU);
  for (const i of [1, 3]) for (const y of [0.42, 0.62]) {
    const x = (xs[i] + xs[i + 1]) / 2, cy = top + th * y;
    disc(ctx, x, cy, u * 0.05, radial(ctx, x, cy, u * 0.05, `rgba(255,110,30,${0.5 * on})`, 'rgba(255,90,20,0)'));
    rim(ctx, x, cy, u * 0.0165, u * 0.012, 'gold');
    disc(ctx, x, cy, u * 0.012, radial(ctx, x, cy, u * 0.012, `rgba(255,236,190,${0.3 + 0.7 * on})`, `rgba(255,120,40,${0.3 + 0.7 * on})`));
  }
}

const PLANETS = [
  ['Mercury', 0.13, 0.013, 252.25, 4.0923388, [[150, 140, 132], [96, 90, 86]]],
  ['Venus', 0.19, 0.02, 181.98, 1.6021305, [[244, 220, 166], [206, 160, 96]]],
  ['Earth', 0.265, 0.022, 100.46, 0.9856474, [[70, 130, 226], [44, 88, 170]]],
  ['Mars', 0.345, 0.017, 355.43, 0.524033, [[218, 112, 66], [150, 66, 40]]],
  ['Jupiter', 0.54, 0.056, 34.35, 0.0830853, [[238, 212, 176], [178, 122, 82]]],
  ['Saturn', 0.69, 0.045, 50.08, 0.0334442, [[240, 216, 160], [196, 160, 104]]],
  ['Uranus', 0.83, 0.031, 314.05, 0.0117258, [[176, 232, 236], [120, 196, 210]]],
  ['Neptune', 0.965, 0.03, 304.35, 0.005981, [[88, 130, 250], [44, 74, 190]]],
];

function planetArt(name, colours) {
  return layer(`planet-${name}`, 180, 180, g => {
    const img = g.createImageData(180, 180), gas = ['Jupiter', 'Saturn', 'Uranus', 'Neptune'].includes(name);
    for (let y = 0; y < 180; y++) for (let x = 0; x < 180; x++) {
      const nx = (x - 89.5) / 88, ny = (y - 89.5) / 88, d = Math.hypot(nx, ny);
      if (d > 1) continue;
      const nz = Math.sqrt(1 - d * d), lon = Math.atan2(nx, nz) * 2.2 + 5, lat = Math.asin(ny) * 3 + 6;
      const rough = noise(lon * 1.1, lat * 1.1) * 0.75 + noise(lon * 4, lat * 4) * 0.25;
      let c;
      if (gas) {
        const wave = Math.sin(lat * (name === 'Jupiter' ? 7 : 5) + noise(lon * 2.4, lat * 5) * (name === 'Jupiter' ? 1.8 : 0.5));
        c = mix(...colours, 0.5 + 0.5 * wave * (name === 'Uranus' ? 0.25 : 1));
        const spot = Math.hypot((nx - 0.28) / 0.24, (ny - 0.34) / 0.13);
        if (name === 'Jupiter' && spot < 1) c = mix([204, 84, 52], c, spot ** 3);
      } else c = mix(...colours, rough);
      if (name === 'Earth') {
        if (rough > 0.52) c = mix([74, 140, 74], [176, 150, 96], Math.min(1, (rough - 0.52) * 6));
        const cloud = noise(lon * 1.6 + 30, lat * 2.6 + 12);
        if (cloud > 0.58) c = mix(c, [255, 255, 255], Math.min(0.9, (cloud - 0.58) * 5));
        if (Math.abs(ny) > 0.9) c = [240, 246, 255];
      }
      const k = 0.55 + 0.5 * nz;
      img.data.set([...scale(c, k), 255 * Math.min(1, (1 - d) * 88)], (y * 180 + x) * 4);
    }
    g.putImageData(img, 0, 0);
  });
}

function drawOrrery(now) {
  const w = canvas.width, h = canvas.height, u = Math.min(h, w / 2.1), cx = w / 2, cy = h * 0.52;
  const R = u * 1.02, tilt = 0.39;
  const wind = Math.min(1, (now % MINUTE) / 7000), back = -365.25 * (1 - wind) ** 3;
  const days = (now - J2000) / 864e5 + back;

  ctx.drawImage(layer('space', w, h, g => {
    g.fillStyle = radial(g, cx, cy, w * 0.62, '#2a1a3c', [0.35, '#120f2c'], '#03040c');
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      const x = seeded(i + 21) * w, y = seeded(i + 61) * h, s = u * (0.12 + seeded(i + 2) * 0.3);
      disc(g, x, y, s, radial(g, x, y, s, ['rgba(70,90,220,.09)', 'rgba(170,60,150,.07)', 'rgba(40,140,170,.06)'][i % 3], 'rgba(0,0,0,0)'));
    }
    stars(g, w, h, 1300, 3);
    g.save();
    g.translate(cx, cy);
    g.scale(1, tilt);
    for (const [name, d] of PLANETS) {
      const r = R * d;
      arc(g, 0, u * 0.012, r, u * 0.006, 'rgba(0,0,0,.5)');
      arc(g, 0, 0, r, u * 0.0055, conic(g, 0, 0, 0.1, ...METAL.gold));
      const n = d > 0.5 ? 180 : 72;
      for (let i = 0; i < n; i++) spoke(g, 0, 0, i / n, r - u * (i % 6 ? 0.007 : 0.013), r, Math.max(1, u * 0.0016), 'rgba(247,220,154,.55)');
      if (name === 'Neptune') arc(g, 0, 0, r + u * 0.03, u * 0.002, 'rgba(247,220,154,.5)');
    }
    g.restore();
  }), 0, 0);

  for (let i = 0; i < 170; i++) {
    const a = seeded(i + 700) * TAU - now / 240000 * (1 + seeded(i)), d = R * (0.415 + seeded(i + 900) * 0.05);
    disc(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d * tilt, u * (0.0012 + seeded(i + 50) * 0.0018), '#b9a68a');
  }

  const bodies = PLANETS.map(([name, d, size, start, speed, colours]) => {
    const a = (start + speed * days) * Math.PI / 180;
    return { name, d, colours, x: cx + Math.cos(a) * d * R, y: cy - Math.sin(a) * d * R * tilt, r: size * u * (1 - Math.sin(a) * 0.18) };
  }).sort((a, b) => a.y - b.y);

  for (const b of bodies) {
    ctx.lineCap = 'round';
    for (const [width, style] of [[0.006, 'rgba(60,36,10,.9)'], [0.003, '#e9c46f']]) {
      ctx.lineWidth = u * width;
      ctx.strokeStyle = style;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  const planet = ({ name, d, x, y, r, colours }) => {
    const away = Math.atan2((y - cy) / tilt, x - cx);
    const saturn = front => {
      for (const [k, width, style] of [[1.45, 0.24, 'rgba(206,176,120,.9)'], [1.78, 0.26, 'rgba(240,214,160,.92)'], [2.08, 0.1, 'rgba(180,150,104,.8)']]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.32);
        ctx.scale(1, 0.34);
        arc(ctx, 0, 0, r * k, r * width, style, front ? 0.25 : 0.75, front ? 0.75 : 1.25);
        ctx.restore();
      }
    };
    if (name === 'Saturn') saturn(false);
    const halo = r * 1.5;
    disc(ctx, x, y, halo, radial(ctx, x, y, halo, [0.6, rgb(colours[0], 0.4)], rgb(colours[0], 0)));
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(planetArt(name, colours), x - r, y - r, r * 2, r * 2);
    const lx = x - Math.cos(away) * r * 0.75, ly = y - Math.sin(away) * r * 0.6;
    disc(ctx, x, y, r * 1.01, radial(ctx, lx, ly, r * 1.75, 'rgba(255,240,210,.18)', [0.45, 'rgba(0,0,0,.1)'], [0.8, 'rgba(0,0,8,.72)'], 'rgba(0,0,8,.9)'));
    if (name === 'Saturn') saturn(true);
    if (name === 'Earth') {
      const m = now / 2600;
      disc(ctx, x + Math.cos(m) * r * 1.9, y + Math.sin(m) * r * 0.8, r * 0.24, '#d9dce4');
    }
    if (d > 0.2) engrave(ctx, name, x, y + (y < cy ? -1 : 1) * (r * (name === 'Saturn' ? 1.3 : 1) + u * 0.026), u * 0.026, 'rgba(255,233,176,.85)');
  };
  bodies.filter(b => b.y < cy).forEach(planet);

  const sr = u * 0.066;
  ctx.globalCompositeOperation = 'lighter';
  for (const [k, alpha] of [[6, 0.28], [3, 0.4], [1.7, 0.7]]) disc(ctx, cx, cy, sr * k, radial(ctx, cx, cy, sr * k, `rgba(255,190,90,${alpha})`, 'rgba(255,110,30,0)'));
  for (let i = 0; i < 40; i++) {
    const len = 1.25 + 0.3 * Math.sin(now / 700 + i * 2.4) + 0.2 * Math.sin(now / 430 + i * 5.1);
    spoke(ctx, cx, cy, i / 40 + now / 90000, sr * 0.9, sr * len, sr * 0.09, 'rgba(255,170,70,.35)', 'round');
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(layer('sun', 220, 220, g => {
    const img = g.createImageData(220, 220);
    for (let y = 0; y < 220; y++) for (let x = 0; x < 220; x++) {
      const nx = (x - 109.5) / 108, ny = (y - 109.5) / 108, d = Math.hypot(nx, ny);
      if (d > 1) continue;
      const n = noise(nx * 9 + 20, ny * 9 + 20) * 0.5 + noise(nx * 20 + 50, ny * 20 + 50) * 0.5, k = Math.sqrt(1 - d * d);
      img.data.set([255, 130 + 110 * k * (0.7 + n * 0.5), 40 + 150 * k * n, 255 * Math.min(1, (1 - d) * 108)], (y * 220 + x) * 4);
    }
    g.putImageData(img, 0, 0);
  }), cx - sr, cy - sr, sr * 2, sr * 2);
  bodies.filter(b => b.y >= cy).forEach(planet);

  const pad = u * 0.06;
  engrave(ctx, time(now), w / 2 - u * 1.05 + pad, u * 0.13, u * 0.17, linear(ctx, 0, -u * 0.08, 0, u * 0.08, ...GOLD), { align: 'left' });
  engrave(ctx, now.toLocaleDateString('en-GB', { weekday: 'long' }), w / 2 + u * 1.05 - pad, u * 0.09, u * 0.05, '#ffe9b0', { align: 'right' });
  engrave(ctx, now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }), w / 2 + u * 1.05 - pad, u * 0.155, u * 0.042, '#b9c3ea', { align: 'right' });
}

const GRAINS = 4600;
const GRIT = Array.from({ length: GRAINS }, (_, i) => [seeded(i) * 900, seeded(i + 77) * TAU, 1.5 + (i % 9 === 0 ? 2.2 : seeded(i + 33) * 1.8)]);
let dust;

function grainTargets(s, w, h) {
  const cols = 480, rows = 200, plate = document.createElement('canvas');
  plate.width = cols;
  plate.height = rows;
  const g = plate.getContext('2d', { willReadFrequently: true });
  engrave(g, s, cols / 2, rows / 2, 178, '#fff', { font: 'system-ui, sans-serif', weight: 700 });
  const px = g.getImageData(0, 0, cols, rows).data, points = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (px[(y * cols + x) * 4 + 3] > 130) points.push([x, y]);
  const k = Math.min(w * 0.8 / cols, h * 0.86 / rows);
  return Array.from({ length: GRAINS }, (_, i) => {
    const [x, y] = points[Math.floor(seeded(i + 0.5) * points.length)];
    return [w / 2 + (x + seeded(i + 1.5) - cols / 2) * k, h / 2 + (y + seeded(i + 2.5) - rows / 2) * k];
  });
}

function drawStardust(now, age) {
  const w = canvas.width, h = canvas.height, s = time(now);
  if (dust?.w !== w || dust?.h !== h || age < dust.age) {
    const scatter = Array.from({ length: GRAINS }, (_, i) => {
      const a = seeded(i + 9) * TAU, d = w * (0.15 + seeded(i + 19) * 0.5);
      return [w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d * 0.5];
    });
    dust = { w, h, s, from: scatter, to: grainTargets(s, w, h), at: +now };
  }
  if (dust.s !== s) Object.assign(dust, { s, from: dust.to, to: grainTargets(s, w, h), at: +now });
  dust.age = age;

  ctx.fillStyle = '#03030b';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(layer('deep', w, h, g => stars(g, w, h, 900, 31)), 0, 0);
  const galaxy = layer('galaxy', 1100, 1100, g => {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 240; i++) {
      const t = i / 240, a = t * 9 + (i % 2) * Math.PI, d = 60 + t * 460, x = 550 + Math.cos(a) * d, y = 550 + Math.sin(a) * d, r = 50 + t * 80;
      disc(g, x, y, r, radial(g, x, y, r, i % 3 ? 'rgba(60,80,220,.07)' : 'rgba(210,60,160,.06)', 'rgba(0,0,0,0)'));
    }
    for (let i = 0; i < 11000; i++) {
      const t = seeded(i + 1.1) ** 0.75, a = t * 9 + (i % 2) * Math.PI + (seeded(i + 2.2) + seeded(i + 3.3) - 1) * (0.9 - t * 0.3), d = 15 + t * 510;
      const tint = mix([255, 214, 160], i % 5 ? [130, 160, 255] : [255, 120, 190], Math.min(1, t * 1.7));
      g.fillStyle = rgb(tint, 0.15 + seeded(i + 4.4) * 0.6);
      const size = 0.8 + seeded(i + 5.5) ** 5 * 3;
      g.fillRect(550 + Math.cos(a) * d, 550 + Math.sin(a) * d, size, size);
    }
    disc(g, 550, 550, 170, radial(g, 550, 550, 170, 'rgba(255,220,170,.7)', [0.3, 'rgba(255,170,110,.25)'], 'rgba(255,120,80,0)'));
  });
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-0.16);
  ctx.scale(w * 1.12 / 1100, w * 0.5 / 1100);
  ctx.rotate(now / 42000 % TAU);
  ctx.globalAlpha = 0.85;
  ctx.drawImage(galaxy, -550, -550);
  ctx.restore();

  const unit = h / 720, since = now - dust.at;
  ctx.globalAlpha = Math.max(0, Math.min(1, (since - 1800) / 1500));
  ctx.drawImage(layer(`glow-${s}`, w, h, g => {
    const k = Math.min(w * 0.8 / 480, h * 0.86 / 200);
    g.shadowColor = 'rgba(255,170,110,.8)';
    g.shadowBlur = h * 0.05;
    engrave(g, s, w / 2, h / 2, 178 * k, linear(g, -w * 0.3, 0, w * 0.3, 0, 'rgba(255,200,140,.34)', 'rgba(255,150,190,.3)', 'rgba(150,180,255,.36)'), { font: 'system-ui, sans-serif', weight: 700 });
  }), 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'lighter';
  for (let tone = 0; tone < 7; tone++) {
    ctx.fillStyle = rgb(mix([255, 226, 176], tone % 2 ? [150, 190, 255] : [255, 176, 226], tone / 7), 0.85);
    for (let i = tone; i < GRAINS; i += 7) {
      const t = Math.max(0, Math.min(1, (since - GRIT[i][0]) / 2300)), k = t * t * (3 - 2 * t);
      const loft = Math.sin(t * Math.PI) * h * 0.24, spin = GRIT[i][1] + t * 5;
      const [ax, ay] = dust.from[i], [bx, by] = dust.to[i], drift = now / 1100 + i;
      const size = GRIT[i][2] * unit;
      ctx.fillRect(ax + (bx - ax) * k + Math.cos(spin) * loft + Math.sin(drift) * 1.6 * unit, ay + (by - ay) * k + Math.sin(spin) * loft + Math.cos(drift * 0.8) * 1.6 * unit, size, size);
    }
  }
  const spark = layer('spark', 64, 64, g => {
    disc(g, 32, 32, 32, radial(g, 32, 32, 32, 'rgba(255,240,215,.9)', [0.14, 'rgba(255,200,150,.35)'], 'rgba(255,150,120,0)'));
  });
  for (let i = 0; i < 90; i++) {
    const glow = Math.max(0, Math.sin(now / 900 + i * 2.7));
    if (since < 3300 || glow < 0.1) continue;
    const [x, y] = dust.to[i * 31], r = h * 0.03 * glow;
    ctx.drawImage(spark, x - r, y - r, r * 2, r * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
  caption(withWeather(longDate(now)), w / 2, h * 0.93, h * 0.045, 'rgba(255,255,255,.75)');
}

const SKIES = {
  day: { sky: ['#2f6fb5', '#7fb2dc', '#d9e6ec'], stone: ['#8d744c', '#e2c894', '#a88a5a'], far: '#7d95ab', near: '#53687c', opal: ['#fffdf2', '#ece4cc'], lit: 0.12 },
  dusk: { sky: ['#141a4a', '#6d3a73', '#ff9a5c'], stone: ['#4f3524', '#c08a52', '#6b4a30'], far: '#4b2f58', near: '#241a38', opal: ['#fffbe2', '#ffd98a'], lit: 0.55 },
  night: { sky: ['#02040f', '#0a1436', '#27305e'], stone: ['#33231a', '#a87440', '#4a3222'], far: '#141c3c', near: '#080c1e', opal: ['#fffbe2', '#ffd98a'], lit: 0.7 },
};

function drawBigBen(now) {
  const w = canvas.width, h = canvas.height, u = Math.min(h, w / 2.1), cx = w / 2, cy = h * 0.47, r = u * 0.36;
  const hr = now.getHours(), mood = hr >= 7 && hr < 16 ? 'day' : hr >= 20 || hr < 5 ? 'night' : 'dusk';
  const p = SKIES[mood], half = u * 0.47;

  ctx.drawImage(layer(`london-${mood}`, w, h, g => {
    g.fillStyle = linear(g, 0, 0, 0, h * 0.86, ...p.sky);
    g.fillRect(0, 0, w, h);
    if (mood !== 'day') stars(g, w, h * 0.55, mood === 'night' ? 500 : 140, 5);
    const lamps = (x, y, bw, bh, seed) => {
      const s = u * 0.011;
      for (let i = 0; i * s * 1.9 < bw - s * 2; i++) for (let j = 0; j * s * 2.2 < bh - s * 3; j++) {
        if (seeded(seed + i * 3.7 + j * 9.1) < p.lit * 0.8) {
          g.fillStyle = `rgba(255,${200 + seeded(i + j) * 40},130,${0.45 + seeded(i * 5 + j) * 0.5})`;
          g.fillRect(x + s + i * s * 1.9, y + s * 1.5 + j * s * 2.2, s * 0.8, s * 1.1);
        }
      }
    };
    const ground = h * 0.86;
    for (let i = 0; i < 26; i++) {
      const x = i * w / 25 - u * 0.05, bw = u * (0.06 + seeded(i + 8) * 0.07), bh = u * (0.08 + seeded(i + 70) * 0.2);
      g.fillStyle = p.far;
      g.fillRect(x, ground - bh, bw, bh);
      lamps(x, ground - bh, bw, bh, i * 31);
    }
    const ex = cx + u * 0.82, ey = h * 0.55, er = u * 0.2;
    g.strokeStyle = p.near;
    g.lineWidth = u * 0.01;
    g.beginPath();
    g.moveTo(ex - er * 0.55, ground);
    g.lineTo(ex, ey);
    g.lineTo(ex + er * 0.55, ground);
    g.stroke();
    for (let i = 0; i < 32; i++) spoke(g, ex, ey, i / 32, 0, er, Math.max(1, u * 0.001), mood === 'day' ? 'rgba(60,80,100,.5)' : 'rgba(190,150,220,.35)');
    arc(g, ex, ey, er, u * 0.008, mood === 'day' ? '#eef3f6' : '#c86bff');
    arc(g, ex, ey, er * 0.94, u * 0.002, mood === 'day' ? '#eef3f6' : '#c86bff');
    for (let i = 0; i < 32; i++) {
      const [x, y] = at(ex, ey, i / 32, er * 1.06);
      disc(g, x, y, u * 0.0075, mood === 'day' ? '#f7fafc' : '#ffd9ff');
    }
    disc(g, ex, ey, u * 0.013, p.near);

    const px = cx - u * 1.12, pw = u * 0.68, py = ground - u * 0.2;
    g.fillStyle = p.near;
    g.fillRect(px, py, pw, u * 0.2);
    for (let i = 0; i <= 16; i++) {
      const x = px + i * pw / 16, tall = i % 4 ? 0.035 : 0.085;
      g.beginPath();
      g.moveTo(x - u * 0.008, py);
      g.lineTo(x, py - u * tall);
      g.lineTo(x + u * 0.008, py);
      g.fill();
    }
    g.fillRect(px + u * 0.05, py - u * 0.2, u * 0.13, u * 0.21);
    for (const x of [0.05, 0.095, 0.135, 0.18]) {
      g.beginPath();
      g.moveTo(px + u * (x - 0.012), py - u * 0.19);
      g.lineTo(px + u * x, py - u * 0.27);
      g.lineTo(px + u * (x + 0.012), py - u * 0.19);
      g.fill();
    }
    lamps(px, py, pw, u * 0.2, 5);
    lamps(px + u * 0.05, py - u * 0.2, u * 0.13, u * 0.2, 77);

    g.fillStyle = linear(g, 0, ground, 0, h, p.near, mix2(p.sky[2], p.near));
    g.fillRect(0, ground, w, h - ground);
    g.save();
    g.beginPath();
    g.rect(0, ground, w, h - ground);
    g.clip();
    g.globalAlpha = 0.45;
    g.translate(0, ground * 2);
    g.scale(1, -1);
    g.drawImage(g.canvas, 0, 0);
    g.restore();
    for (let i = 0; i < 130; i++) {
      g.fillStyle = `rgba(255,${190 + (i % 3) * 25},${130 + (i % 4) * 25},${0.05 + seeded(i) * 0.2})`;
      g.fillRect(seeded(i + 4) * w, ground + seeded(i + 14) * (h - ground), u * (0.02 + seeded(i + 24) * 0.07), Math.max(1, u * 0.002));
    }
    for (let x = 0; x < w; x += u * 0.13) {
      const glow = u * 0.035;
      g.fillStyle = p.near;
      g.fillRect(x, ground - u * 0.05, u * 0.004, u * 0.05);
      if (mood !== 'day') disc(g, x + u * 0.002, ground - u * 0.052, glow, radial(g, x + u * 0.002, ground - u * 0.052, glow, '#fff3cf', [0.15, 'rgba(255,200,110,.6)'], 'rgba(255,170,70,0)'));
    }
  }), 0, 0);

  const cloud = layer(`cloud-${mood}`, u * 0.8, u * 0.2, (g, cw, ch) => {
    for (let i = 0; i < 90; i++) {
      const t = seeded(i + 3), x = cw * (0.12 + t * 0.76), s = ch * (0.06 + (0.08 + seeded(i + 60) * 0.18) * Math.sin(t * Math.PI)), y = ch * (0.72 - seeded(i + 30) * 0.42 * Math.sin(t * Math.PI));
      disc(g, x, y, s, radial(g, x, y - s * 0.3, s, mood === 'day' ? 'rgba(255,255,255,.3)' : mood === 'dusk' ? 'rgba(236,150,160,.17)' : 'rgba(110,130,190,.12)', 'rgba(255,255,255,0)'));
    }
  });
  if (mood !== 'day') {
    const s = u * 0.15;
    disc(ctx, cx - u * 0.8, h * 0.2, s * 1.7, radial(ctx, cx - u * 0.8, h * 0.2, s * 1.7, 'rgba(210,220,255,.3)', 'rgba(210,220,255,0)'));
    ctx.drawImage(moonArt(now), cx - u * 0.8 - s / 2, h * 0.2 - s / 2, s, s);
  }
  for (let i = 0; i < 5; i++) {
    const x = ((seeded(i + 6) * 1.6 + now / (190000 + i * 40000)) % 1.6 - 0.35) * w;
    ctx.drawImage(cloud, x, h * (0.05 + seeded(i + 16) * 0.28));
  }

  ctx.drawImage(layer(`tower-${mood}`, w, h, g => paintTower(g, w, h, u, cx, cy, r, half, p, mood)), 0, 0);

  const [hour, min] = turns(now);
  if (mood !== 'day') {
    ctx.globalCompositeOperation = 'lighter';
    disc(ctx, cx, cy, r * 1.5, radial(ctx, cx, cy, r * 1.5, 'rgba(255,200,110,.1)', [0.6, 'rgba(255,190,90,.08)'], 'rgba(255,170,70,0)'));
    ctx.globalCompositeOperation = 'source-over';
  }
  const iron = [[70, 96, 160], [16, 26, 62]];
  pointer(cx, cy, hour, [[r * 0.035, -r * 0.2], [r * 0.05, -r * 0.14], [r * 0.03, 0], [r * 0.045, r * 0.3], [r * 0.03, r * 0.42], [r * 0.075, r * 0.47], [0, r * 0.64]], ...iron, u * 0.012);
  pointer(cx, cy, min, [[r * 0.045, -r * 0.3], [r * 0.045, -r * 0.2], [r * 0.018, -r * 0.08], [r * 0.028, r * 0.2], [r * 0.012, r * 0.9], [0, r * 0.93]], ...iron, u * 0.014);
  rim(ctx, cx, cy, r * 0.065, r * 0.03, 'gold');
  disc(ctx, cx, cy, r * 0.032, '#101a3e');

  if (weather && (rainy() || weather.code >= 71)) {
    const snow = !rainy();
    ctx.strokeStyle = 'rgba(190,210,240,.4)';
    ctx.lineWidth = Math.max(1, u * 0.002);
    ctx.beginPath();
    for (let i = 0; i < 170; i++) {
      const fall = snow ? 9000 + seeded(i) * 6000 : 700 + seeded(i) * 400;
      const y = ((now / fall + seeded(i + 90)) % 1) * h, x = seeded(i + 190) * w + (snow ? Math.sin(now / 1500 + i) * u * 0.02 : 0);
      if (snow) disc(ctx, x, y, u * (0.002 + seeded(i + 9) * 0.004), 'rgba(255,255,255,.85)');
      else {
        ctx.moveTo(x, y);
        ctx.lineTo(x - u * 0.006, y + u * 0.035);
      }
    }
    ctx.stroke();
  }
}

const mix2 = (...hex) => rgb(mix(...hex.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))), 0.55));

function paintTower(g, w, h, u, cx, cy, r, half, p, mood) {
  const [shade, light, mid] = p.stone, gold = linear(g, cx - half, 0, cx + half, h, ...GOLD, '#fff1c2');
  g.fillStyle = linear(g, cx - half, 0, cx + half, 0, shade, light, mid, light, shade);
  g.fillRect(cx - half, 0, half * 2, h);
  for (let y = 0; y < h; y += u * 0.026) {
    for (let x = cx - half, k = 0; x < cx + half; k++) {
      const len = u * (0.035 + seeded(k + y) * 0.03);
      g.fillStyle = `rgba(${seeded(k * 3 + y) > 0.5 ? '255,235,200' : '20,10,5'},${0.03 + seeded(k + y * 2) * 0.09})`;
      g.fillRect(x, y, Math.min(len, cx + half - x), u * 0.024);
      x += len;
    }
  }
  for (const side of [-1, 1]) {
    const x = cx + side * (half - u * 0.028);
    for (const [dx, wide] of [[0, 0.056], [-side * 0.05, 0.03]]) {
      const px = x + dx * u;
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.fillRect(px - wide * u / 2 + u * 0.004, 0, wide * u, h);
      g.fillStyle = linear(g, px - wide * u / 2, 0, px + wide * u / 2, 0, shade, light, mid, shade);
      g.fillRect(px - wide * u / 2, 0, wide * u, h);
      for (let y = u * 0.01; y < h; y += u * 0.12) {
        g.fillStyle = 'rgba(15,8,4,.5)';
        g.beginPath();
        g.moveTo(px - wide * u * 0.24, y + u * 0.1);
        g.lineTo(px - wide * u * 0.24, y + u * 0.03);
        g.quadraticCurveTo(px - wide * u * 0.2, y + u * 0.012, px, y);
        g.quadraticCurveTo(px + wide * u * 0.2, y + u * 0.012, px + wide * u * 0.24, y + u * 0.03);
        g.lineTo(px + wide * u * 0.24, y + u * 0.1);
        g.fill();
        g.fillStyle = gold;
        g.fillRect(px - wide * u / 2, y + u * 0.107, wide * u, u * 0.004);
      }
    }
  }

  const box = r * 1.075;
  g.fillStyle = 'rgba(0,0,0,.5)';
  g.fillRect(cx - box - u * 0.012, cy - box - u * 0.012, box * 2 + u * 0.024, box * 2 + u * 0.024);
  g.fillStyle = gold;
  g.fillRect(cx - box, cy - box, box * 2, box * 2);
  g.fillStyle = linear(g, cx - box, cy - box, cx + box, cy + box, '#28458f', '#0d1b4a');
  g.fillRect(cx - box * 0.975, cy - box * 0.975, box * 1.95, box * 1.95);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = cx + sx * box * 0.8, y = cy + sy * box * 0.8;
    g.strokeStyle = gold;
    for (const [d, width] of [[0.15, 0.005], [0.115, 0.0025]]) arc(g, x, y, r * d, u * width, gold);
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = at(x, y, i / 4 + 0.125, r * 0.062);
      arc(g, ax, ay, r * 0.045, u * 0.003, gold);
    }
    disc(g, x, y, r * 0.026, '#f7dc9a');
    for (const [dx, dy] of [[-0.02, 0.27], [0.27, -0.02], [0.13, 0.17], [0.17, 0.13]]) disc(g, x - sx * r * dx * 0.9, y - sy * r * dy * 0.2, r * 0.012, '#f7dc9a');
  }

  disc(g, cx, cy, r * 1.045, conic(g, cx, cy, 0.1, ...METAL.gold));
  disc(g, cx, cy, r * 1.015, '#14245c');
  for (let i = 0; i < 120; i++) disc(g, ...at(cx, cy, i / 120, r * 1.03), r * 0.0065, '#fff1c2');
  disc(g, cx, cy, r, radial(g, cx, cy, r, p.opal[0], [0.6, p.opal[0]], p.opal[1]));

  const navy = '#1a2c6b', bar = (from, to, count, width, shift = 0) => {
    for (let i = 0; i < count; i++) spoke(g, cx, cy, (i + shift) / count, r * from, r * to, u * width, navy);
  };
  for (const [d, width] of [[0.985, 0.006], [0.9, 0.0045], [0.875, 0.002], [0.64, 0.0055], [0.61, 0.002], [0.4, 0.0028], [0.2, 0.004], [0.13, 0.002]]) arc(g, cx, cy, r * d, u * width, navy);
  bar(0.9, 0.985, 60, 0.0028);
  for (let i = 0; i < 60; i++) {
    const [x, y] = at(cx, cy, (i + 0.5) / 60, r * 0.9425);
    g.save();
    g.translate(x, y);
    g.rotate((i + 0.5) / 60 * TAU + Math.PI / 4);
    g.strokeStyle = navy;
    g.lineWidth = u * 0.0014;
    g.strokeRect(-r * 0.022, -r * 0.022, r * 0.044, r * 0.044);
    g.restore();
  }
  bar(0.64, 0.875, 12, 0.0045, 0.5);
  for (let i = 0; i < 12; i++) {
    const turn = i / 12;
    g.save();
    g.translate(cx, cy);
    g.rotate(turn * TAU);
    g.translate(0, -r * 0.757);
    g.scale(0.78, 1);
    engrave(g, ROMAN[i], 0, r * 0.008, r * 0.185, navy, { weight: 700 });
    g.restore();
    disc(g, ...at(cx, cy, turn + 1 / 24, r * 0.83), r * 0.014, navy);
    disc(g, ...at(cx, cy, turn + 1 / 24, r * 0.68), r * 0.014, navy);
  }
  g.strokeStyle = navy;
  g.lineWidth = u * 0.0022;
  for (let i = 0; i < 24; i++) {
    const a = i / 24;
    g.beginPath();
    g.moveTo(...at(cx, cy, a, r * 0.2));
    g.quadraticCurveTo(...at(cx, cy, a + 1 / 60, r * 0.42), ...at(cx, cy, a + 1 / 48, r * 0.61));
    g.quadraticCurveTo(...at(cx, cy, a + 1 / 24 - 1 / 60 + 1 / 60, r * 0.42), ...at(cx, cy, a + 1 / 24, r * 0.2));
    g.stroke();
    arc(g, ...at(cx, cy, a, r * 0.555), r * 0.04, u * 0.0018, navy);
    arc(g, ...at(cx, cy, a + 1 / 48, r * 0.33), r * 0.026, u * 0.0016, navy);
  }
  for (let i = 0; i < 12; i++) arc(g, ...at(cx, cy, i / 12, r * 0.165), r * 0.034, u * 0.0016, navy);

  const band = cy + box + u * 0.012;
  g.fillStyle = gold;
  g.fillRect(cx - half * 0.87, band, half * 1.74, u * 0.052);
  g.fillStyle = '#14245c';
  g.fillRect(cx - half * 0.87, band + u * 0.004, half * 1.74, u * 0.044);
  engrave(g, 'DOMINE · SALVAM · FAC · REGINAM · NOSTRAM · VICTORIAM · PRIMAM', cx, band + u * 0.027, u * 0.0205, '#ffe9b0', { weight: 700 });
  for (let i = 0; i < 11; i++) {
    const x = cx + (i - 5) * half * 0.158, y = band + u * 0.062, aw = half * 0.06;
    g.fillStyle = mood === 'day' ? 'rgba(20,12,6,.7)' : linear(g, 0, y, 0, y + u * 0.12, '#ffcf7a', '#7a3d12');
    g.beginPath();
    g.moveTo(x - aw, h);
    g.lineTo(x - aw, y + u * 0.03);
    g.quadraticCurveTo(x - aw * 0.8, y + u * 0.01, x, y);
    g.quadraticCurveTo(x + aw * 0.8, y + u * 0.01, x + aw, y + u * 0.03);
    g.lineTo(x + aw, h);
    g.fill();
    g.strokeStyle = gold;
    g.lineWidth = u * 0.0025;
    g.stroke();
  }
  const head = cy - box - u * 0.012;
  g.fillStyle = gold;
  g.fillRect(cx - half * 0.87, head - u * 0.008, half * 1.74, u * 0.006);
  for (let i = 0; i < 13; i++) {
    const x = cx + (i - 6) * half * 0.135, y = head - u * 0.014;
    g.fillStyle = i % 2 ? '#f4f0e4' : '#1d3278';
    g.beginPath();
    g.moveTo(x - u * 0.018, y - u * 0.045);
    g.lineTo(x + u * 0.018, y - u * 0.045);
    g.lineTo(x + u * 0.018, y - u * 0.018);
    g.quadraticCurveTo(x + u * 0.014, y - u * 0.004, x, y);
    g.quadraticCurveTo(x - u * 0.014, y - u * 0.004, x - u * 0.018, y - u * 0.018);
    g.fill();
    g.strokeStyle = gold;
    g.lineWidth = u * 0.0022;
    g.stroke();
    g.fillStyle = i % 2 ? '#c2272d' : '#f7dc9a';
    g.fillRect(x - u * 0.0025, y - u * 0.04, u * 0.005, u * 0.03);
    g.fillRect(x - u * 0.012, y - u * 0.029, u * 0.024, u * 0.005);
  }
  if (mood !== 'day') {
    g.fillStyle = linear(g, 0, 0, 0, h, 'rgba(0,0,20,.45)', 'rgba(255,170,80,.02)');
    g.globalCompositeOperation = 'source-atop';
    g.fillRect(cx - half, 0, half * 2, Math.max(0, head - u * 0.07));
  }
}
