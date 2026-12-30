const POKES = ['Hi!', 'Hehe', 'That tickles!', 'Boop!'];

function poke() {
  if (nudge) answer();
  else tell(POKES[Math.floor(Math.random() * POKES.length)], 2500);
}

function bubble(msg, cx, bottom, max, size = 34) {
  const lines = wrap(msg.text, max - 64, size);
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 64, h = lines.length * size * 1.25 + 36;
  const x = cx - w / 2, y = bottom - h - 18;
  rr(x, y, w, h, 30, P.paper);
  ctx.beginPath();
  ctx.moveTo(cx - 16, y + h - 2);
  ctx.lineTo(cx + 16, y + h - 2);
  ctx.lineTo(cx, y + h + 18);
  ctx.fill();
  lines.forEach((l, i) => say(l, cx, y + 18 + size * 0.625 + i * size * 1.25, size, P.dark, { align: 'center' }));
  if (msg.tap) zone(x, y, w, h + 18, msg.tap);
}

function aura(cx, cy, r, colour) {
  for (let i = 3; i > 0; i--) circ(cx, cy, r * (1.08 + i * 0.2 + senses.level * 0.3 * i), rgb(colour, 0.08 + senses.level * 0.1));
}

function drawToast(now) {
  const msg = speech();
  if (!msg) return;
  const lines = wrap(msg.text, 640, 30);
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 150, h = Math.max(96, lines.length * 36 + 28), x = 800 - w / 2;
  rr(x, 10, w, h, 48, rgb(P.ink, 0.94));
  drawBuddy(x + 58, 14 + h / 2, 32, now);
  lines.forEach((l, i) => say(l, x + 112, 10 + h / 2 + (i - (lines.length - 1) / 2) * 36, 30, P.paper));
  zone(x, 10, w, h, poke);
}

function drawGoal(now) {
  const { match, side, at } = goal, t = now - at, ours = side.id === TEAM;
  const pop = ease(clamp(t / 350));
  backdrop(ours ? P.royal : P.ink);
  for (let i = 0; i < 40 && ours; i++) {
    const fall = (t / 2600 + seeded(i)) % 1;
    rr(view.l + seeded(i + 50) * view.w, view.t + fall * (view.h + 40) - 20, 14, 26, 6, CONFETTI[i % 5]);
  }
  drawBuddy(330, 400, 190, now);
  say(ours ? 'GOAL!' : 'Goal', 620, 250, 230 * (0.7 + pop * 0.3), ours ? P.sun : P.grey, { font: DISPLAY, weight: 700 });
  say(`${match.home.name} ${match.home.score} – ${match.away.score} ${match.away.name}`, 626, 420, 64, P.paper, { font: DISPLAY });
  const scorer = match.goals.filter(g => g.team === side.id).at(-1);
  say(scorer ? scorer.text : side.name, 626, 500, 44, rgb(P.paper, 0.8), { weight: 500 });
}
