const FLIP_MS = 520;
const flips = [];

function flipLeaf(face, x, y, w, h, top, fold, shade) {
  ctx.save();
  ctx.scale(1.06 - fold * 0.06, Math.max(0.01, fold));
  ctx.beginPath();
  ctx.rect(x - 1, top ? y - 1 : 0, w + 2, h / 2 + 1);
  ctx.clip();
  face();
  if (shade) rr(x, y, w, h, h * 0.16, `rgba(8,10,30,${shade})`);
  ctx.restore();
}

function flipCard(i, value, x, y, w, h, colour, ink, size, t, icon) {
  const f = flips[i] ||= { v: '', old: '', at: 0 };
  if (f.v !== value) Object.assign(f, { old: f.v, at: t + (f.v ? 0 : i * 45), v: value });
  const s = (t - f.at) / FLIP_MS, p = clamp(s), a = p * p, fold = Math.cos(a * Math.PI);
  const settle = s > 1 && s < 3 ? Math.exp(1 - s) ** 5 * Math.sin((s - 1) * 13) * h * 0.035 : 0;
  const loud = (t - senses.loudAt) / 500 - i * 0.06, jump = loud > 0 && loud < 3 ? Math.exp(-loud * 2.2) * Math.sin(loud * 8) : 0;
  const grow = 1 + senses.level * 0.04 + jump * 0.05, r = h * 0.16, l = -w / 2, u = -h / 2;
  const face = v => {
    rr(l, u, w, h, r, colour);
    ctx.beginPath();
    ctx.roundRect(l, 0, w, h / 2, [0, 0, r, r]);
    ctx.fillStyle = 'rgba(8,10,30,.12)';
    ctx.fill();
    if (icon && v) return wicon(v, -senses.look.x * 4, 0, h * 0.8);
    ctx.font = `700 ${size}px ${DISPLAY}`;
    say(v, -senses.look.x * 4, size * 0.05, size * Math.min(1, w * 0.8 / ctx.measureText(v).width), ink, { align: 'center', font: DISPLAY, weight: 700 });
  };
  ctx.save();
  ctx.translate(x + w / 2 - senses.look.x * 10, y + h / 2 + settle - jump * h * 0.07 - senses.look.y * 5 + Math.sin(t / 1300 + i * 0.7) * (2 + senses.groove * 7));
  ctx.rotate(jump * 0.04 * (i % 2 ? 1 : -1));
  ctx.scale(grow, grow);
  if (p >= 1 || s < 0) face(s < 0 ? f.old : f.v);
  else {
    flipLeaf(() => face(f.v), l, u, w, h, true, 1, 0);
    flipLeaf(() => face(f.old), l, u, w, h, false, 1, a > 0.5 ? (a - 0.5) * 0.5 : 0);
    if (a < 0.5) flipLeaf(() => face(f.old), l, u, w, h, true, fold, a * 0.7);
    else flipLeaf(() => face(f.v), l, u, w, h, false, -fold, (1 - a) * 0.7);
  }
  for (const [nx, nw, nh] of [[l, w, 0.016], [l, h * 0.035, 0.13], [-l - h * 0.035, h * 0.035, 0.13]]) rr(nx, -h * nh / 2, nw, h * nh, 0, 'rgba(8,10,30,.3)');
  ctx.restore();
}

function drawFlip(now, age, dt) {
  const t = +now, palette = FLOATS[now.getHours() % FLOATS.length], look = senses.look;
  const light = clamp(sunHeight(dayHour(now), weather ? dayHour(weather.sunrise) : 6, weather ? dayHour(weather.sunset) : 18) * 2 + 0.3);
  const field = blend(P.ink, '#2a2f86', light);
  if (age < dt * 2) flips.length = 0;
  backdrop(rgb(field));
  for (let n = 0; n < 7; n++) {
    const drift = t / 9000 + n * 2.4;
    circ(view.l + seeded(n + 2) * view.w + Math.sin(drift) * 70 + look.x * 34, view.t + seeded(n + 11) * view.h + Math.cos(drift * 0.8) * 50 + look.y * 16, 130 + seeded(n + 5) * 150 + senses.level * 30, rgb(n % 2 ? P.violet : P.blue, 0.16));
  }

  const digits = two(+hours(now)) + two(now.getMinutes()), secs = two(now.getSeconds());
  [...digits].forEach((d, i) => flipCard(i, d, 64 + i * 276 + (i > 1 ? 54 : 0), 92, 260, 330, palette[i], P.dark, 300, t));
  const beat = 1 + 0.25 * Math.exp(-(t % 1000) / 180);
  for (const s of [-1, 1]) circ(635 - look.x * 14, 257 + s * 56 - look.y * 5, 17 * beat, P.paper);
  [...secs].forEach((d, i) => flipCard(4 + i, d, 1246 + i * 150, 252, 140, 170, P.paper, P.dark, 150, t));
  drawBuddy(1391 - look.x * 16, 180 - look.y * 5, 70, now);

  const short = (d, part) => d.toLocaleDateString('en-GB', part).toUpperCase(), kind = skyNow();
  const them = fixture && (fixture.home.id === TEAM ? fixture.away : fixture.home), dawn = new Date(now).setHours(24, 0, 0, 0);
  const rows = [
    ['Today', [short(now, { weekday: 'short' }), 160], [String(now.getDate()), 120], [short(now, { month: 'short' }), 160]],
    weather
      ? [`Outside  ·  ${weather.low}° to ${weather.high}°`, [kind, 120, true], [`${weather.temp}°`, 150], [SKY_WORD[kind], 210]]
      : ['Water today', [String(care.glasses), 120], ['of', 150], [String(GLASSES), 210]],
    them
      ? [`Chelsea  ·  ${kickoff(fixture, now)} ${time(fixture.start)}`, [them.abbr, 150], [countdown(fixture, now).replace('in ', ''), 272]]
      : ['Tomorrow', [short(new Date(dawn), { weekday: 'short' }), 150], [span(dawn - now), 272]],
  ];
  let x = 64, i = 6;
  rows.forEach(([title, ...cards], g) => {
    const colour = rgb(blend(field, P.paper, 0.13));
    say(title, x + 6 - look.x * 10, 462 - look.y * 5, 25, rgb(P.paper, 0.62));
    for (const [value, w, icon] of cards) {
      flipCard(i++, value, x, 486, w, 156, colour, palette[(g + 1) % 4], 88, t, icon);
      x += w + 14;
    }
    x += 14;
  });
}
