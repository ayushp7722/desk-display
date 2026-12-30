const FIRE_X = 1080, FIRE_Y = 612;
const FIRE_PINES = [[-170, 380], [-50, 280], [700, 330], [1300, 420], [1400, 330], [1500, 470], [1590, 380], [1710, 430]];
const FIRE_LAYERS = ['#ff5a4a', '#ff9a3c', P.sun, '#fff4c2'];
let fireHeat = 0.6, fireTap = 0;

function firePine(x, base, h, lean) {
  for (let k = 0; k < 3; k++) {
    const half = h * 0.32 * (0.5 + k * 0.25), low = base - h * (0.5 - k * 0.22), r = h * 0.035;
    ctx.moveTo(x, low);
    ctx.arcTo(x - half, low, x + lean * (1 - k * 0.3), base - h * (1 - k * 0.24), r);
    ctx.arcTo(x + lean * (1 - k * 0.3), base - h * (1 - k * 0.24), x + half, low, r);
    ctx.arcTo(x + half, low, x, low, r);
    ctx.closePath();
  }
}

function fireWoods(style, add) {
  ctx.fillStyle = style;
  ctx.beginPath();
  add();
  ctx.fill();
}

function fireTongue(x, w, h, lean, style) {
  const y = FIRE_Y - 8;
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.bezierCurveTo(x - w * 1.15, y - h * 0.45, x + lean * 0.35 - w * 0.2, y - h * 0.6, x + lean, y - h);
  ctx.bezierCurveTo(x + lean * 0.5 + w * 0.4, y - h * 0.55, x + w * 1.15, y - h * 0.4, x + w, y);
  ctx.bezierCurveTo(x + w * 0.8, y + w * 0.55, x - w * 0.8, y + w * 0.55, x - w, y);
  ctx.fill();
}

function fireOwl(x, y, t, awake, shade) {
  const lidT = t - bud.blink, open = awake && !(lidT >= 0 && lidT < 200);
  oval(x, y, 30, 36, rgb(blend('#a9765a', P.ink, shade)));
  oval(x, y + 12, 19, 20, rgb(blend('#f1d3a6', P.ink, shade)));
  for (const s of [-1, 1]) {
    drop(x + s * 20, y - 30, 9, rgb(blend('#a9765a', P.ink, shade)));
    if (open) {
      circ(x + s * 12, y - 10, 11, P.paper);
      circ(x + s * 12 + senses.look.x * 5, y - 10 + senses.look.y * 4, 5.5, P.dark);
    } else arc(x + s * 12 - 8, y - 11, x + s * 12, y - 4, x + s * 12 + 8, y - 11, 3.5, P.dark);
  }
  drop(x, y + 1, 5, P.sun);
}

function drawFire(now, age, dt) {
  const t = +now, rise = weather ? dayHour(weather.sunrise) : 6, set = weather ? dayHour(weather.sunset) : 18;
  const alt = sunHeight(dayHour(now), rise, set), kind = skyNow(), wet = kind === 'rain' || kind === 'storm';
  const grey = weather ? wet || kind === 'snow' ? 0.7 : weather.cloud * 0.4 : 0, dark = clamp(0.2 - alt * 3), night = dark * 0.82;
  const i = Math.min(SKIES.length - 2, SKIES.findLastIndex(s => s[0] <= alt)), k = (alt - SKIES[i][0]) / (SKIES[i + 1][0] - SKIES[i][0]);
  const top = mute(blend(SKIES[i][1], SKIES[i + 1][1], k), grey), low = mute(blend(SKIES[i][2], SKIES[i + 1][2], k), grey);
  const tint = (c, n = night) => rgb(blend(mute(blend(c, low, 0.1), grey * 0.5), '#0d1236', n));
  const spark = t - Math.max(senses.loudAt, fireTap), flare = clamp(1 - spark / 2600);
  const want = (active(now) ? 0.62 : 0.16) * (wet ? 0.8 : 1) + senses.level * 0.55 + senses.groove * 0.3 + flare * 0.5;
  fireHeat += (Math.min(want, 1.1) - fireHeat) * (1 - Math.exp(-dt / 260));
  const heat = fireHeat * (1 + Math.sin(t / 230) * senses.groove * 0.22), flick = 1 + Math.sin(t / 130) * 0.04 + Math.sin(t / 47) * 0.02;
  const lean = Math.sin(t / 900) * 10 + Math.sin(t / 310) * senses.level * 70 - senses.look.x * 16, wind = Math.sin(t / 1700);

  backdrop(grad(0, view.t, 0, 520, rgb(top), rgb(low)));
  for (let n = 0; n < 70 && dark; n++) {
    circ(view.l + seeded(n + 1) * view.w, view.t + seeded(n + 90) * 420, 1.5 + seeded(n + 40) * 2.2, rgb(P.paper, dark * (1 - grey) * (0.45 + 0.4 * Math.sin(t / 900 + n))));
  }
  if (alt > -0.12) {
    const sy = 400 - alt * 230;
    circ(860, sy, 96, rgb('#ffe9a8', 0.16 * (1 - grey)));
    circ(860, sy, 68, rgb('#ffe9a8', 0.22 * (1 - grey)));
    circ(860, sy, 46, rgb(blend('#ff9d5c', '#ffd86b', clamp(alt * 3))));
  } else wicon('moon', 860, 330 + alt * 150 + Math.sin(t / 4000) * 5, 140);
  const count = weather ? Math.round(1 + weather.cloud * 6 + (wet ? 2 : 0)) : 2;
  for (let n = 0; n < count; n++) {
    cloudShape((seeded(n) * 2300 + t / (60 + n * 17)) % 2300 - 300 + view.l, 20 + seeded(n + 7) * 70, 130 + seeded(n + 3) * 90, rgb(blend(blend('#ffffff', '#aab2c5', grey), '#2c3252', dark), 0.9));
  }

  ridge(478, 40, 300, 110, tint('#9be0b4', night * 0.8));
  fireWoods(tint('#4fb88c'), () => {
    for (let x = view.l - 20, n = 0; x < view.l + view.w + 40; x += 44 + seeded(n) * 36, n++) firePine(x, 556, 78 + seeded(n + 50) * 52, wind * 3);
  });
  ridge(528, 24, 380, 130, tint('#6fce8e'));
  for (const [x] of FIRE_PINES) rr(x - 9, 520, 18, 90, 6, tint('#7a5a4a'));
  fireWoods(tint('#1f8a66'), () => FIRE_PINES.forEach(([x, h], n) => firePine(x, 590, h, Math.sin(t / 1700 + n) * h * 0.022)));
  fireOwl(1304, 392, t, dark > 0.3 || spark < 4000 || senses.present && senses.face.size > 0.5, night * 0.5);
  ridge(590, 14, 520, 190, tint('#45ad6c'));

  ctx.lineJoin = 'round';
  ctx.lineWidth = 12;
  for (const [c, points] of [[tint(P.coral, night * 0.6), [[318, 612], [430, 452], [542, 612]]], [tint('#7a2f4a', night * 0.4), [[392, 612], [430, 540], [468, 612]]]]) {
    ctx.fillStyle = ctx.strokeStyle = c;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  circ(430, 588, 30, rgb(P.sun, dark * (0.2 + 0.06 * Math.sin(t / 800))));
  circ(430, 588, 11, rgb(P.sun, dark));

  const glow = clamp(heat * 1.2) * flick, warm = 0.35 + dark * 0.65;
  oval(1010, 640, 430, 62, tint('#f0c98a', night * 0.9));
  for (const [s, a] of [[1, 0.2], [0.5, 0.3]]) oval(FIRE_X, FIRE_Y + 22, 520 * s * glow, 74 * s * glow, rgb('#ff8a3c', a * warm));
  for (const [s, a] of [[1, 0.08], [0.5, 0.14]]) circ(FIRE_X, FIRE_Y - 70, 380 * s * glow, rgb('#ffa45c', a * warm));
  for (let n = 0; n < 7; n++) oval(FIRE_X + Math.cos(n / 6 * Math.PI) * 96, FIRE_Y + 14 + Math.sin(n / 6 * Math.PI) * 20, 24, 16, tint('#b9b4c9', night * 0.55));
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(FIRE_X, FIRE_Y);
    ctx.rotate(s * 0.2);
    rr(-78, -14, 156, 28, 14, tint('#8a5a3c', night * 0.5));
    circ(s * 66, 0, 9, tint('#d9a273', night * 0.5));
    ctx.restore();
  }
  const toss = clamp((t - fireTap) / 450);
  if (toss < 1) rr(FIRE_X + 190 * (1 - toss) - 40, FIRE_Y - 20 - Math.sin(toss * Math.PI) * 190, 80, 24, 12, '#8a5a3c');
  for (let n = 0; n < 5; n++) oval(FIRE_X - 52 + n * 26, FIRE_Y - 6 + (n % 2) * 6, 17, 9, rgb(blend(P.coral, P.sun, 0.5 + 0.5 * Math.sin(t / 420 + n * 1.9)), 0.9));

  for (let n = 0; n < 5; n++) {
    const p = (t / 5200 + n / 5) % 1;
    circ(FIRE_X + lean * p * 2 + Math.sin(t / 1300 + n * 2) * 26 * p, FIRE_Y - 150 - p * 330, 16 + p * 44, rgb(P.paper, (1 - p) * p * (wet ? 0.5 : 0.3) * (1 - dark * 0.8)));
  }
  FIRE_LAYERS.forEach((c, l) => {
    const s = 1 - l * 0.22;
    for (const [dx, tall] of [[-50, 0.62], [50, 0.56], [0, 1]]) {
      const beat = 0.74 + 0.2 * Math.sin(t / (170 + l * 31) + dx + l) + 0.1 * Math.sin(t / 71 + dx * 2) + senses.groove * 0.25 * Math.sin(t / 230 + dx);
      const h = 370 * heat * s * tall * beat;
      fireTongue(FIRE_X + dx * s, (58 - Math.abs(dx) * 0.4) * s * (0.6 + heat * 0.6), h, (lean + Math.sin(t / 260 + dx + l * 0.8) * 16) * h / 280, c);
    }
  });
  for (let n = 0; n < 3; n++) {
    const p = (t / 1100 + n / 3) % 1, y = FIRE_Y - 350 * heat * (0.75 + p * 0.55);
    drop(FIRE_X + lean * heat * (1 + p) + Math.sin(n * 2.4 + t / 500) * 18, y, 15 * (1 - p) * clamp(heat * 1.4), FIRE_LAYERS[1]);
  }
  for (let n = 0; n < 16; n++) {
    const p = (t / (2600 + seeded(n) * 2200) + seeded(n + 5)) % 1;
    circ(FIRE_X + (seeded(n + 9) - 0.5) * 90 + (Math.sin(t / 600 + n) * 22 + lean) * p, FIRE_Y - 50 - p * (240 + heat * 200), 1.5 + (1 - p) * 4, rgb(blend(P.sun, P.coral, p), (1 - p) * clamp(heat * 1.5 + 0.3)));
  }
  for (let n = 0; n < 22 && spark < 1700; n++) {
    const a = -Math.PI / 2 + (seeded(n * 3 + 1) - 0.5) * 2, v = 280 + seeded(n + 2) * 330, s = spark / 1000;
    circ(FIRE_X + Math.cos(a) * v * s, FIRE_Y - 120 + Math.sin(a) * v * s + 330 * s * s, 3 + seeded(n + 4) * 4, rgb(n % 3 ? P.sun : P.paper, 1 - spark / 1700));
  }

  const snooze = bud.mood === 'asleep' ? 46 : Math.sin(t / 700) * 5, mx = FIRE_X - 104, my = FIRE_Y - 92 + snooze;
  line([[916, 566], [mx, my]], 6, '#8a5a3c');
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(-0.35);
  rr(-15, -12, 30, 24, 9, rgb(blend('#fff7ea', '#d98f55', clamp(heat * 1.1 - 0.5))));
  ctx.restore();
  drawBuddy(868, 548, 66, now);
  oval(868, 548, 66, 62, rgb('#ff8a3c', 0.16 * glow * warm));

  for (let n = 0; n < 10 && dark; n++) {
    const x = 180 + seeded(n + 11) * 1300 + Math.sin(t / (2300 + n * 190) + n) * 60 + senses.look.x * 50, y = 470 + seeded(n + 21) * 150 + Math.cos(t / (1900 + n * 230) + n) * 34;
    const a = dark * clamp(0.55 + 0.6 * Math.sin(t / 620 + n * 1.7));
    circ(x, y, 11, rgb('#d9ff7a', a * 0.22));
    circ(x, y, 4, rgb('#eaff9a', a));
  }
  for (let n = 0; n < 100 && (wet || kind === 'snow'); n++) {
    const fall = kind === 'snow' ? 0.05 : 0.5, x = view.l + seeded(n) * (view.w + 200), y = (t * fall * (0.8 + seeded(n + 5) * 0.5) + seeded(n + 9) * 900) % 760 - 40;
    if (kind === 'snow') circ(x + Math.sin(t / 700 + n) * 14, y, 3 + seeded(n + 2) * 3, rgb(P.paper, 0.8));
    else line([[x - y * 0.18, y], [x - y * 0.18 - 5, y + 26]], 3, rgb('#bcd4ff', 0.5));
  }

  const lines = notes(now), note = lines[Math.floor(t / 9000) % lines.length];
  say(time(now), 60, 232, 200, P.paper, { font: DISPLAY, weight: 700 });
  say(longDate(now), 68, 352, 40, rgb(P.paper, 0.9), { weight: 500 });
  say([weather && `${weather.temp}°  ${SKY_WORD[kind]}`, note].filter(Boolean).join('  ·  '), 68, 400, 30, rgb(P.paper, 0.75), { weight: 500 });
  zone(FIRE_X - 100, FIRE_Y - 220, 200, 250, () => { fireTap = Date.now(); });
}
