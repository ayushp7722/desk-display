const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const onto = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] > 150 ? P.dark : P.paper;
const scoreline = o => o.state === 'pre' ? `${o.home.abbr} ${time(o.start)} ${o.away.abbr}` : `${o.home.abbr} ${o.home.score}–${o.away.score} ${o.away.abbr}${o.state === 'in' ? `  ${o.clock}` : ''}`;

function ticker(others, t) {
  rr(28, 604, 1544, 88, 44, rgb(P.ink, 0.92));
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(52, 604, 1496, 88, 44);
  ctx.clip();
  ctx.font = `600 32px ${BODY}`;
  const widths = others.map(o => ctx.measureText(scoreline(o)).width + 70), total = widths.reduce((a, b) => a + b, 0), scroll = total > 1496;
  let x = scroll ? 52 - (t / 16) % total : 800 - (total - 70) / 2;
  for (let pass = 0; pass < (scroll ? 2 : 1); pass++) others.forEach((o, i) => {
    say(scoreline(o), x, 649, 32, o.state === 'in' ? P.sun : P.paper);
    x += widths[i];
  });
  ctx.restore();
}

function drawMatch(now, age) {
  const t = +now, list = cards();
  if (!list.length) {
    backdrop(P.ink);
    return say(scoresAt ? 'No matches right now' : 'Loading scores', 800, 360, 48, P.grey, { align: 'center' });
  }
  const m = list[Math.floor(age / 9000) % list.length], live = m.state === 'in';
  const clash = far(m.home.kit, m.away.kit) < 150, ours = m.away.id === TEAM;
  const hc = blend(clash && ours ? m.home.alt : m.home.kit, P.ink, 0.1), ac = blend(clash && !ours ? m.away.alt : m.away.kit, P.ink, 0.1);
  backdrop(rgb(ac));
  ctx.fillStyle = rgb(hc);
  ctx.beginPath();
  for (const [x, y] of [[view.l, view.t], [890, view.t], [710, view.t + view.h], [view.l, view.t + view.h]]) ctx.lineTo(x, y);
  ctx.fill();
  for (const [team, x, c] of [[m.home, 280, hc], [m.away, 1320, ac]]) {
    badge(team, x - 120, 84, 240);
    say(team.name, x, 376, 52, onto(c), { font: DISPLAY, align: 'center' });
    m.goals.filter(g => g.team === team.id).slice(-4).forEach((g, i) => say(g.text, x, 432 + i * 38, 28, rgb(onto(c), 0.85), { align: 'center', weight: 500 }));
  }

  rr(540, 110, 520, 340, 60, P.ink);
  if (m.state === 'pre') {
    say(kickoff(m, now), 800, 166, 34, P.grey, { align: 'center' });
    say(time(m.start), 800, 276, 150, P.paper, { font: DISPLAY, weight: 700, align: 'center' });
    say(countdown(m, now), 800, 392, 36, P.sun, { align: 'center' });
  } else {
    const stale = live && Date.now() - scoresAt > MINUTE;
    if (live) {
      rr(700, 140, 200, 54, 27, stale ? P.sun : P.coral);
      if (!stale && t % 1200 < 800) circ(732, 167, 8, P.dark);
      say(stale ? 'No signal' : m.clock, stale ? 800 : 812, 168, 30, P.dark, { align: 'center', weight: 700 });
    } else say('Full time', 800, 166, 34, P.grey, { align: 'center' });
    say(`${m.home.score} – ${m.away.score}`, 800, 290, 170, P.paper, { font: DISPLAY, weight: 700, align: 'center' });
    say(m.league, 800, 400, 30, P.grey, { align: 'center', weight: 500 });
  }
  const others = matches.filter(o => o.id !== m.id);
  if (others.length) ticker(others, t);
}
