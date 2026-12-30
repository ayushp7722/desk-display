let ollieUp = 1;

function ollieAwake(now) {
  const t = +now;
  if (t - senses.loudAt < 20000 || nudge) return true;
  if (senses.cam === 'on') return senses.present || t - senses.left < 30000;
  return active(now) && t / MINUTE % 10 < 6;
}

function fluff(x, y, rx, ry, n, puff, style) {
  oval(x, y, rx, ry, style);
  for (let i = 0; i < n; i++) circ(x + Math.cos(i / n * TAU) * rx * 0.97, y + Math.sin(i / n * TAU) * ry * 0.97, puff, style);
}

function drawOllie(now, age, dt) {
  const t = +now, awake = ollieAwake(now), fur = '#ffffff', dark = '#2b2540';
  ollieUp += ((awake ? 1 : 0) - ollieUp) * (1 - Math.exp(-dt / 450));
  const up = ease(clamp(ollieUp)), down = 1 - up, ink = blend(P.dark, P.paper, down);
  backdrop(rgb(blend('#ffcdbd', '#191b40', down)));
  oval(500, 618, 380, 74, rgb(blend(P.violet, '#2c2a6b', down)));

  const by = 505 + down * 45, swish = Math.sin(t / 700) * up;
  const tail = () => {
    ctx.strokeStyle = fur;
    ctx.lineWidth = 58;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(650, 590);
    ctx.bezierCurveTo(780 - down * 120, 600, 800 + swish * 40 - down * 330, 520 + down * 120, 770 + swish * 60 - down * 400, 440 + down * 185);
    ctx.stroke();
  };
  if (up > 0.5) tail();
  fluff(500, by, 195 + down * 55, 150 - down * 50 + Math.sin(t / (awake ? 1100 : 1700)) * 4, 20, 34, fur);
  if (up > 0.5) for (const s of [-1, 1]) oval(500 + s * 62, 634, 50, 28, fur);
  else tail();

  const hx = 500 - down * 85 + senses.look.x * 14 * up, hy = 335 + down * 185;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(senses.look.x * 0.05 * up - down * 0.12);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 16;
  for (const s of [-1, 1]) for (const [c, points] of [[fur, [[62, -84], [118, -150], [140, -62]]], ['#ffb7c5', [[86, -92], [115, -126], [126, -80]]]]) {
    ctx.fillStyle = ctx.strokeStyle = c;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(s * x, y);
    ctx.closePath();
    ctx.fill();
    if (c === fur) ctx.stroke();
  }
  fluff(0, 0, 150, 120, 18, 28, fur);
  circ(-132, 40, 46, fur);
  circ(132, 40, 46, fur);

  const lidT = t - bud.blink, lid = lidT >= 0 && lidT < 420 ? Math.abs(Math.cos(lidT / 420 * Math.PI)) : 1;
  const open = up * lid, purr = awake && senses.present && senses.face.size > 0.5;
  const wide = t - senses.loudAt < 1500 ? 1 : active(now) ? 0.3 : 0.9;
  for (const s of [-1, 1]) {
    const ex = s * 60, ey = -6, bend = purr ? -1 : 1;
    if (open < 0.18 || purr) {
      arc(ex - 26, ey - bend * 4, ex, ey + bend * 15, ex + 26, ey - bend * 4, 7, dark);
      continue;
    }
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, ey, 34, 34 * open, 0, 0, TAU);
    ctx.fillStyle = dark;
    ctx.fill();
    ctx.clip();
    circ(ex, ey, 30, '#f0a23c');
    oval(ex + senses.look.x * 9, ey + senses.look.y * 6, 9 + 10 * wide, 22, dark);
    circ(ex - 10 + senses.look.x * 9, ey - 11, 6, '#fff');
    ctx.restore();
  }
  ctx.fillStyle = '#ff8fa3';
  ctx.beginPath();
  ctx.roundRect(-12, 10, 24, 14, [4, 4, 12, 12]);
  ctx.fill();
  arc(0, 24, -3, 42, -19, 39, 5, dark);
  arc(0, 24, 3, 42, 19, 39, 5, dark);
  for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) line([[s * 46, 30 + i * 6], [s * 172, 22 + i * 22]], 3, '#cfcbdc');
  if (!awake || purr) for (let i = 0; i < 3; i++) {
    const p = (t / 3000 + i / 3) % 1;
    say(purr ? '♥' : 'z', 150 + p * 70, -110 - p * 120, 30 + p * 26, purr ? rgb(P.coral, 1 - p) : rgb(ink, 1 - p), { font: DISPLAY, align: 'center' });
  }
  ctx.restore();
  sidePanel(now, ink);
}
