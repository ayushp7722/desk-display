const REEF_WATER = [
  [-1, '#0b1040', '#050720'],
  [-0.2, '#1c2470', '#0a0d34'],
  [0, '#ff9a76', '#3f3596'],
  [0.12, '#6fb2ea', '#3550c0'],
  [0.3, '#35a8e4', '#1f55c8'],
  [1, '#38b0ea', '#1a5ad0'],
];
const REEF_CAST = [['#ff7468', '#ffd23f', 60, 0.8], ['#ffd23f', '#ff8a3c', 46, 1.1], ['#8a74ff', '#ff9ccb', 70, 0.6], ['#5ee0c0', '#4a86ff', 36, 1.5], ['#ff9ccb', '#8a74ff', 52, 1]];
const REEF_WEEDS = [[70, 300, 0], [130, 210, 1], [330, 150, 0], [610, 260, 1], [665, 170, 0], [930, 230, 1], [1150, 120, 0], [1420, 150, 1], [1500, 110, 0]];
const reefFish = REEF_CAST.map(([body, fin, r, pace], i) => ({ body, fin, r, pace, i, x: 150 + i * 170, y: 220 + seeded(i + 3) * 260, vx: 0, vy: 0, dir: i % 2 ? 1 : -1, z: 1, tx: 500, ty: 350, next: 0, ate: 0 }));
const reefFood = [];
let reefLoud = 0;

function reefFeed(x, t) {
  for (let i = 0; i < 4 && reefFood.length < 12; i++) reefFood.push({ x: x + Math.random() * 90 - 45, y: view.t + 20 + Math.random() * 50, at: t });
}

function reefWeed(x, base, h, t, style) {
  ctx.fillStyle = style;
  for (let b = -1; b <= 1; b++) {
    const bx = x + b * 26, bh = h * (1 - Math.abs(b) * 0.3 - seeded(x + b) * 0.15), w = 13 + bh / 22;
    const tip = bx + b * 14 + Math.sin(t / 1100 + x + b) * (24 + senses.level * 40), mid = bx + Math.sin(t / 1100 + x + b - 1.1) * 16;
    ctx.beginPath();
    ctx.moveTo(bx - w, base);
    ctx.quadraticCurveTo(mid - w, base - bh * 0.55, tip, base - bh);
    ctx.quadraticCurveTo(mid + w, base - bh * 0.55, bx + w, base);
    ctx.fill();
  }
}

function reefCoral(x, y, s, t, style) {
  for (let i = -2; i <= 2; i++) {
    const len = s * (1 - Math.abs(i) * 0.17);
    ctx.save();
    ctx.translate(x + i * s * 0.1, y);
    ctx.rotate(i * 0.42 + Math.sin(t / 1500 + x + i) * 0.04);
    rr(-s * 0.1, -len, s * 0.2, len, s * 0.1, style);
    circ(0, -len, s * 0.15, style);
    ctx.restore();
  }
}

function reefSwim(f, t, dt, near, scare, sleep) {
  const bite = reefFood.reduce((a, p) => !a || Math.hypot(p.x - f.x, p.y - f.y) < Math.hypot(a.x - f.x, a.y - f.y) ? p : a, null);
  let speed = 60 * f.pace * (1 + senses.groove * 1.5);
  if (scare) speed = 90 + 800 * scare;
  else if (bite) Object.assign(f, { tx: bite.x, ty: bite.y, next: 0 }), speed = 280 * f.pace;
  else if (sleep) Object.assign(f, { tx: 150 + f.i * 185, ty: 566 - f.r }), speed = 50;
  else if (near) Object.assign(f, { tx: 520 + senses.look.x * 240 + Math.cos(f.i * TAU / 5) * 240, ty: 340 + senses.look.y * 80 + Math.sin(f.i * TAU / 5) * 150 }), speed = 120;
  else if (t > f.next) Object.assign(f, { tx: view.l + 110 + Math.random() * (840 - view.l), ty: 160 + Math.random() * 350, next: t + 2500 + Math.random() * 5000 / f.pace });
  const dx = f.tx - f.x, dy = f.ty - f.y, far = Math.hypot(dx, dy) || 1, go = speed * clamp(far / 90), k = 1 - Math.exp(-dt / (scare ? 90 : 450));
  f.vx += (dx / far * go - f.vx) * k;
  f.vy += (dy / far * go - f.vy) * k;
  f.x += f.vx * dt / 1000;
  f.y += f.vy * dt / 1000;
  const face = Math.abs(f.vx) > 14 ? Math.sign(f.vx) : near && !scare ? 0 : Math.sign(f.dir);
  f.dir += (face - f.dir) * (1 - Math.exp(-dt / 260));
  f.z += ((near ? 1.3 : 1) - f.z) * (1 - Math.exp(-dt / 900));
  if (bite && !scare && far < f.r) {
    reefFood.splice(reefFood.indexOf(bite), 1);
    f.ate = t;
  }
}

function reefDraw(f, t, shade, dim, scare, sleep) {
  const r = f.r * f.z, a = Math.abs(f.dir), front = 1 - a, sgn = f.dir < 0 ? -1 : 1, beat = t / (sleep ? 700 : 170 - senses.groove * 60) + f.i * 2;
  const body = rgb(blend(f.body, shade, dim)), fin = rgb(blend(f.fin, shade, dim)), bob = Math.sin(t / 900 + f.i) * 6 + Math.sin(t / 150 + f.i) * senses.groove * 10;
  ctx.save();
  ctx.translate(f.x - senses.look.x * 16 * f.z, f.y + bob);
  ctx.rotate(clamp(f.vy / 300, -0.35, 0.35) * sgn + Math.sin(t / 300 + f.i) * senses.groove * 0.15);
  ctx.scale(sgn, 1);
  for (const s of [-1, 1]) oval(-r * (1.28 + Math.sin(beat) * 0.06) * a, s * r * 0.25, r * 0.5 * a, r * 0.27, fin, s * (0.6 + Math.sin(beat) * 0.22));
  oval(-r * 0.12 * a, -r * 0.8, r * 0.44, r * 0.3, fin, -0.25 * a);
  oval(0, 0, r * (1 + 0.18 * a), r * 0.95, body);
  oval(r * 0.1 * a, r * 0.4, r * 0.7, r * 0.4, 'rgba(255,255,255,.2)');
  for (const s of [-1, 1]) oval(s * r * 1.02 * front - r * 0.25 * a, r * 0.34, r * 0.27, r * 0.15, fin, s * front * (0.6 + Math.sin(beat * 0.6) * 0.3) + a * (0.5 + Math.sin(beat * 0.6) * 0.4));

  const er = r * (scare ? 0.38 : 0.33), ey = -r * 0.14, shut = sleep || (t + f.i * 977) % 4300 < 130;
  for (const [x, w] of [[r * lerp(-0.4, 0.5, a), 1], [r * lerp(0.4, 1.1, a), front]]) {
    if (w < 0.15) continue;
    oval(x, ey + er * 1.3, er * 0.5 * w, er * 0.26, 'rgba(255,70,120,.35)');
    if (shut) {
      arc(x - er * 0.7 * w, ey, x, ey + er * 0.55, x + er * 0.7 * w, ey, r * 0.07, P.dark);
      continue;
    }
    const pr = er * (scare ? 0.36 : 0.64), px = x + sgn * senses.look.x * er * 0.32 * w, py = ey + senses.look.y * er * 0.32;
    oval(x, ey, er * w, er, '#fff');
    oval(px, py, pr * w, pr, P.dark);
    circ(px - sgn * pr * 0.35 * w, py - pr * 0.35, pr * 0.32, '#fff');
  }
  const gulp = scare || t - f.ate < 450, my = r * 0.34;
  if (a > 0.5 || gulp) oval(r * 1.02 * a, my, r * 0.08, r * (gulp ? 0.13 : 0.05), '#3b1530');
  else arc(-r * 0.14, my, 0, my + r * 0.15, r * 0.14, my, r * 0.06, P.dark);
  ctx.restore();
  if (sleep) {
    const p = (t / 3200 + f.i * 0.37) % 1;
    say('z', f.x + r * (0.5 + p * 0.5), f.y - r * (1.1 + p * 0.9), r * (0.35 + p * 0.3), rgb(P.paper, 1 - p), { font: DISPLAY, align: 'center' });
  }
}

function drawReef(now, age, dt) {
  const t = +now, rise = weather ? dayHour(weather.sunrise) : 6, set = weather ? dayHour(weather.sunset) : 18;
  const alt = sunHeight(dayHour(now), rise, set), kind = skyNow(), grey = weather ? weather.cloud * 0.4 : 0, dark = clamp(0.2 - alt * 3);
  const i = Math.min(REEF_WATER.length - 2, REEF_WATER.findLastIndex(s => s[0] <= alt)), k = (alt - REEF_WATER[i][0]) / (REEF_WATER[i + 1][0] - REEF_WATER[i][0]);
  const top = mute(blend(REEF_WATER[i][1], REEF_WATER[i + 1][1], k), grey), low = mute(blend(REEF_WATER[i][2], REEF_WATER[i + 1][2], k), grey);
  const dim = 0.1 + dark * 0.32, tone = c => rgb(blend(c, low, dim + 0.1)), lx = senses.look.x, floor = view.t + view.h;
  backdrop(grad(0, view.t, 0, 640, rgb(top), rgb(low)));

  ctx.fillStyle = rgb(blend('#ffffff', '#bcd0ff', dark), (0.1 - dark * 0.05) * (1 - grey));
  for (let n = 0; n < 4; n++) {
    const x = view.l + (n + 0.4) * view.w / 4 + Math.sin(t / 4000 + n * 2) * 50 - lx * 30, w = 70 + seeded(n + 11) * 90;
    ctx.beginPath();
    ctx.moveTo(x, view.t);
    ctx.lineTo(x + w, view.t);
    ctx.lineTo(x + w * 2.4 - 220, 620);
    ctx.lineTo(x - w * 0.6 - 220, 620);
    ctx.fill();
  }
  for (let n = 0; n < 2; n++) {
    ctx.fillStyle = `rgba(255,255,255,${0.14 + n * 0.1})`;
    ctx.beginPath();
    ctx.moveTo(view.l, view.t);
    for (let x = view.l; x <= view.l + view.w + 40; x += 40) ctx.lineTo(x, view.t + 34 - n * 16 + Math.sin(x / 130 + t / (700 - n * 250) + n * 2) * (7 + senses.level * 16));
    ctx.lineTo(view.l + view.w, view.t);
    ctx.fill();
  }
  for (let n = 0; n < 18; n++) {
    const x = view.l + (seeded(n + 50) * view.w + t / (90 + n * 7)) % view.w, y = 90 + seeded(n + 70) * 470 + Math.sin(t / 2300 + n) * 24;
    circ(x - lx * 8, y, 2.5 + seeded(n + 60) * 3, rgb(blend(P.paper, P.mint, dark), 0.12 + dark * 0.3 * (0.6 + 0.4 * Math.sin(t / 600 + n * 3))));
  }

  ridge(578, 30, 340, 120, rgb(blend('#ffab8a', top, 0.35 + dark * 0.45)));
  REEF_WEEDS.forEach(([x, h, front], n) => front || reefWeed(x - lx * 8, 600, h, t, tone(n % 2 ? '#2fb98a' : '#2a9d8f')));
  oval(480 - lx * 10, 600, 120, 62, tone('#6a5fb0'));
  oval(1290 - lx * 10, 606, 150, 56, tone('#6a5fb0'));
  reefCoral(455 - lx * 10, 560, 120, t, tone(P.coral));
  reefCoral(1300 - lx * 10, 566, 100, t, tone(P.pink));
  reefCoral(800 - lx * 10, 610, 90, t, tone(P.peach));

  const near = senses.present && senses.face.size > 0.5, scare = clamp(1 - (t - senses.loudAt) / 1600);
  const sleep = dark > 0.9 && !near && !scare && senses.groove < 0.2 && !reefFood.length;
  if (senses.loudAt !== reefLoud) {
    reefLoud = senses.loudAt;
    if (scare) for (const f of reefFish) Object.assign(f, { tx: f.x < 500 ? view.l + 80 + f.i * 45 : 760 + f.i * 45, ty: 400 + seeded(f.i + t) * 130, next: t + 2600 });
  }
  for (const f of reefFish) {
    reefSwim(f, t, dt, near, scare, sleep);
    reefDraw(f, t, low, dim, scare, sleep);
  }

  ridge(626, 20, 210, 77, rgb(blend('#ffe2a4', top, 0.06 + dark * 0.7)));
  REEF_WEEDS.forEach(([x, h, front]) => front && reefWeed(x - lx * 20, floor + 10, h + 120, t, tone('#3ecf7c')));
  for (let n = 0; n < 7; n++) circ(view.l + seeded(n + 31) * view.w - lx * 20, 668 + seeded(n + 32) * 40, 9 + seeded(n + 33) * 9, tone(n % 2 ? P.pink : P.paper));

  for (const p of reefFood) {
    p.y = Math.min(604, p.y + dt * 0.05);
    circ(p.x + Math.sin(t / 400 + p.at + p.x) * 6, p.y, 8, P.peach);
  }
  while (reefFood.length && t - reefFood[0].at > 25000) reefFood.shift();
  for (let n = 0; n < 14; n++) {
    const r = 5 + seeded(n + 2) * 13, y = floor - (t * (0.03 + seeded(n + 4) * 0.05) + seeded(n + 6) * 900) % (view.h + 60);
    const x = view.l + seeded(n + 8) * view.w + Math.sin(t / 600 + n) * (8 + senses.level * 30) - lx * 20;
    circ(x, y, r, 'rgba(255,255,255,.2)');
    circ(x - r * 0.35, y - r * 0.35, r * 0.28, 'rgba(255,255,255,.55)');
  }

  const lines = notes(now), col = (960 - view.l) / 5;
  if (weather && kind) lines.unshift(`${weather.temp}°  ${SKY_WORD[kind]}`);
  say(time(now), 1540, 260, 190, P.paper, { font: DISPLAY, weight: 700, align: 'right' });
  say(longDate(now), 1534, 392, 40, rgb(P.paper, 0.9), { weight: 500, align: 'right' });
  if (lines.length) say(lines[Math.floor(t / 8000) % lines.length], 1534, 444, 32, rgb(P.paper, 0.7), { weight: 500, align: 'right' });
  for (let n = 0; n < 5; n++) zone(view.l + n * col, view.t, col, view.h, () => reefFeed(view.l + (n + 0.5) * col, t));
}
