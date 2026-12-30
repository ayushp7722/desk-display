const DRIVE_LOOP = 480000;
let driveDist = 0, driveSpeed = 200, driveHonk = 0;

const driveRise = (x, k, p, q) => {
  const a = (x + driveDist * k) * TAU / (DRIVE_LOOP * k);
  return Math.sin(a * p + 1) * 0.6 + Math.sin(a * q) * 0.4;
};

function driveLand(base, swell, k, p, q, style) {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.moveTo(view.l, view.t + view.h);
  for (let x = view.l; x <= view.l + view.w + 20; x += 20) ctx.lineTo(x, base - swell * driveRise(x, k, p, q));
  ctx.lineTo(view.l + view.w + 20, view.t + view.h);
  ctx.fill();
}

// every layer's speed and spacing divide DRIVE_LOOP, so the wrap of driveDist is invisible
function drivePass(k, gap, pad, fn) {
  const kinds = Math.round(DRIVE_LOOP * k / gap), off = driveDist * k;
  for (let j = Math.floor((off + view.l - pad) / gap); j * gap - off < view.l + view.w + pad; j++) fn(j * gap - off, (j % kinds + kinds) % kinds);
}

function drivePeak(x, base, w, h, style) {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.moveTo(x - w, base);
  ctx.lineTo(x - w * 0.14, base - h * 0.88);
  ctx.quadraticCurveTo(x, base - h, x + w * 0.14, base - h * 0.88);
  ctx.lineTo(x + w, base);
  ctx.fill();
}

function driveCar(x, y, now, hop, hump, dark) {
  const t = +now, paint = pair()[1], shade = rgb(blend(paint, P.dark, 0.3)), chrome = '#ece6f7', spin = driveDist * TAU / 200;
  const lift = s => 13 * Math.exp(-(((hump - s * 100) / 50) ** 2));
  const bob = Math.sin(t / 240) * 2.5 + Math.sin(t / 70) * senses.level * 3, sway = Math.sin(t / 230) * 0.045 * senses.groove;
  oval(x, y + 3, 212 - hop, 13, 'rgba(8,10,30,.25)');
  for (let n = 0; n < 4; n++) {
    const p = (t / 1100 + n / 4) % 1;
    circ(x - 222 - p * 150, y - 46 - hop - p * 56, 8 + p * 24, rgb(P.paper, (1 - p) * 0.5));
  }
  ctx.save();
  ctx.translate(x, y - hop);
  ctx.scale(1.2, 1.2);
  ctx.save();
  ctx.translate(0, -bob - (lift(1) + lift(-1)) / 2);
  ctx.rotate(sway + (lift(-1) - lift(1)) / 260 - hop * 0.0016);
  if (dark) {
    ctx.fillStyle = grad(160, 0, 640, 0, rgb(P.sun, dark * 0.5), rgb(P.sun, 0));
    ctx.beginPath();
    for (const [px, py] of [[160, -88], [640, -150], [640, 20], [160, -70]]) ctx.lineTo(px, py);
    ctx.fill();
  }
  line([[-138, -106], [-150 - driveSpeed / 14 + Math.sin(t / 130) * 4, -186]], 4, shade);
  circ(-150 - driveSpeed / 14 + Math.sin(t / 130) * 4, -186, 9, P.coral);
  line([[-102, -108], [-94, -222]], 13, shade);
  line([[100, -108], [72, -222]], 13, shade);
  rr(-124, -240, 218, 26, 13, P.paper);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-300, -500, 600, 392);
  ctx.clip();
  drawBuddy(-8, -150, 48, now);
  ctx.restore();
  rr(-174, -112, 348, 84, [40, 50, 32, 32], paint);
  rr(-174, -62, 348, 12, 6, 'rgba(255,255,255,.28)');
  oval(-70, -98, 64, 6, 'rgba(255,255,255,.3)');
  rr(16, -90, 26, 7, 3.5, shade);
  rr(-184, -54, 34, 18, 9, chrome);
  rr(150, -54, 34, 18, 9, chrome);
  rr(-176, -96, 10, 26, 5, P.coral);
  circ(158, -84, 14, dark ? '#fff3b0' : chrome);
  for (const s of [-1, 1]) circ(s * 100, -34, 43, shade);
  ctx.restore();
  for (const s of [-1, 1]) {
    const wy = -33 - lift(s);
    circ(s * 100, wy, 33, '#1c1f3f');
    circ(s * 100, wy, 16, chrome);
    for (let n = 0; n < 3; n++) circ(s * 100 + Math.cos(spin + n * TAU / 3) * 9, wy + Math.sin(spin + n * TAU / 3) * 9, 3.5, '#1c1f3f');
  }
  ctx.restore();
}

function drawDrive(now, age, dt) {
  const t = +now, rise = weather ? dayHour(weather.sunrise) : 6, set = weather ? dayHour(weather.sunset) : 18;
  const alt = sunHeight(dayHour(now), rise, set), kind = skyNow(), wet = kind === 'rain' || kind === 'storm';
  const grey = weather ? wet || kind === 'snow' ? 0.75 : weather.cloud * 0.5 : 0, dark = clamp(0.2 - alt * 3), glow = clamp(1 - Math.abs(alt) * 3);
  const i = Math.min(SKIES.length - 2, SKIES.findLastIndex(s => s[0] <= alt)), k = (alt - SKIES[i][0]) / (SKIES[i + 1][0] - SKIES[i][0]);
  const top = mute(blend(SKIES[i][1], SKIES[i + 1][1], k), grey), low = mute(blend(SKIES[i][2], SKIES[i + 1][2], k), grey);
  const [peak, spur, far, wall, roof, pane, hill, trunk, leaf, light, pine, verge, pole, lamp, road, bumpy, bush] = [
    '#7a78d8', '#9a94ee', '#45b7b0', P.paper, P.coral, P.blue, '#3fb873', '#7a5a4a', '#2f9a62', '#62cf86', '#2a8a6a', '#69c97f', '#565a86', P.paper, '#3d4170', '#5a5f96', '#2f9a62',
  ].map(c => rgb(mute(blend(blend(c, low, 0.15 + glow * 0.3), P.ink, dark * 0.68), grey * 0.5)));
  const jolt = Math.min(t - senses.loudAt, t - driveHonk), hop = jolt >= 0 && jolt < 600 ? Math.sin(jolt / 600 * Math.PI) * 54 : 0;
  driveSpeed += ((active(now) ? 200 : 130) + senses.groove * 340 + senses.level * 90 - driveSpeed) * (1 - Math.exp(-dt / 700));
  driveDist = (driveDist + driveSpeed * dt / 1000) % DRIVE_LOOP;

  backdrop(grad(0, view.t, 0, 560, rgb(top), rgb(low)));
  for (let n = 0; n < 70 && dark; n++) {
    circ(view.l + seeded(n + 1) * view.w, view.t + seeded(n + 90) * 440, 1.5 + seeded(n + 40) * 2.2, rgb(P.paper, dark * (1 - grey) * (0.45 + 0.4 * Math.sin(t / 900 + n))));
  }
  if (alt > -0.15) {
    const sy = 470 - alt * (alt < 0 ? 1100 : 350), r = lerp(150, 64, clamp(alt * 2));
    circ(1210, sy, r * 1.5, rgb('#ffe9a8', 0.13 * (1 - grey)));
    circ(1210, sy, r * 1.24, rgb('#ffe9a8', 0.2 * (1 - grey)));
    circ(1210, sy, r, rgb(blend('#ff7a4d', '#ffd86b', clamp(alt * 3)), 1 - grey));
  } else wicon('moon', 1210, 330 + alt * 200, 190);
  const cover = weather ? 0.2 + weather.cloud * 0.8 + (wet ? 1 : 0) : 0.35;
  const puff = rgb(blend(blend(blend('#ffffff', low, glow * 0.3), '#aab2c5', grey), '#2c3252', dark), 0.92);
  drivePass(0.05, 400, 300, (x, n) => {
    if (seeded(n + 5) < cover) cloudShape(x + seeded(n + 6) * 160, 34 + seeded(n + 7) * 44, 150 + seeded(n + 3) * 120, puff);
  });

  drivePass(0.05, 300, 260, (x, n) => {
    const h = 80 + seeded(n + 11) * 90;
    drivePeak(x, 520, h * 1.5, h, peak);
    drivePeak(x + h * 0.5, 520, h * 0.9, h * 0.62, spur);
  });
  driveLand(506, 30, 0.15, 67, 173, far);
  drivePass(0.15, 900, 540, (x, n) => {
    const hx = x + seeded(n + 8) * 500, hy = 512 - 30 * driveRise(hx, 0.15, 67, 173);
    rr(hx - 17, hy - 24, 34, 30, 4, wall);
    drivePeak(hx, hy - 20, 26, 20, roof);
    rr(hx - 5, hy - 14, 10, 11, 2, dark ? rgb(P.sun, 0.3 + dark * 0.7) : pane);
  });
  driveLand(552, 24, 0.4, 151, 409, hill);
  drivePass(0.4, 240, 170, (x, n) => {
    if (seeded(n) < 0.3) return;
    const tx = x + seeded(n + 2) * 120, ty = 560 - 24 * driveRise(tx, 0.4, 151, 409), s = 30 + seeded(n + 4) * 26;
    rr(tx - 4, ty - s, 8, s, 4, trunk);
    if (n % 3) circ(tx, ty - s * 1.3, s * 0.7, n % 2 ? leaf : light);
    else drivePeak(tx, ty - s * 0.5, s * 0.6, s * 1.7, pine);
  });

  ctx.fillStyle = verge;
  ctx.fillRect(view.l, 578, view.w, view.t + view.h - 578);
  drivePass(1, 800, 140, (x, n) => {
    rr(x - 5, 436, 10, 160, 5, pole);
    rr(x - 5, 436, 52, 10, 5, pole);
    if (dark) circ(x + 44, 452, 64, rgb(P.sun, dark * 0.14));
    circ(x + 44, 452, 10, dark ? '#fff3b0' : lamp);
  });
  ctx.fillStyle = road;
  ctx.fillRect(view.l, 594, view.w, 86);
  drivePass(1, 160, 90, x => rr(x, 626, 84, 7, 3.5, rgb(P.paper, 0.7 - dark * 0.3)));
  const cx = 1070 + senses.look.x * 40;
  let hump = 9999;
  drivePass(1, 2400, 300, x => {
    rr(x - 50, 652, 100, 18, 9, bumpy);
    if (Math.abs(x - cx) < 300) hump = x - cx;
  });
  driveCar(cx, 664, now, hop, hump, dark);
  zone(cx - 210, 380, 420, 290, () => { driveHonk = Date.now(); chime([392, 392]); });
  if (t - driveHonk < 800) say('beep!', cx + 170, 350 - (t - driveHonk) / 16, 44, rgb(P.paper, 1 - (t - driveHonk) / 800), { font: DISPLAY, align: 'center' });

  ctx.fillStyle = bush;
  ctx.fillRect(view.l, 684, view.w, view.t + view.h - 684);
  drivePass(1.5, 450, 120, (x, n) => {
    circ(x, 722, 30 + seeded(n) * 18, bush);
    circ(x + 44, 726, 26, hill);
    circ(x + 20, 700, 5, n % 2 ? roof : lamp);
  });
  const rush = clamp((driveSpeed - 260) / 200) * 0.4;
  for (let n = 0; n < 7 && rush; n++) {
    const x = view.l + view.w - (t * (1.2 + seeded(n) * 0.6) + seeded(n + 3) * 2000) % (view.w + 300), y = 300 + seeded(n + 13) * 330;
    line([[x, y], [x + 150, y]], 4, rgb(P.paper, rush));
  }
  for (let n = 0; n < 100 && (wet || kind === 'snow'); n++) {
    const fall = kind === 'snow' ? 0.06 : 0.55, y = (t * fall * (0.8 + seeded(n + 5) * 0.5) + seeded(n + 9) * 900) % 780 - 40;
    const x = view.l + seeded(n) * (view.w + 400) - y * 0.5;
    if (kind === 'snow') circ(x + Math.sin(t / 700 + n) * 14, y, 3 + seeded(n + 2) * 3, rgb(P.paper, 0.8));
    else line([[x, y], [x - 14, y + 26]], 3, rgb('#bcd4ff', 0.5));
  }
  if (kind === 'storm' && t % 6400 < 110) backdrop('rgba(255,255,255,.3)');

  const lines = [weather && `${weather.temp}°  ${SKY_WORD[kind]}`, ...notes(now)].filter(Boolean);
  say(time(now), 60, 238, 204, P.paper, { font: DISPLAY, weight: 700 });
  say(longDate(now), 68, 352, 42, rgb(P.paper, 0.9), { weight: 500 });
  if (lines.length) say(lines[Math.floor(t / 8000) % lines.length], 68, 404, 34, rgb(P.paper, 0.75), { weight: 500 });
}
