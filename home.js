function senseChips(x, y) {
  const tint = rgb(P.dark, 0.12);
  if (senses.cam === 'on') {
    rr(x, y, 172, 44, 22, tint);
    oval(x + 30, y + 22, 13, 9, '#fff');
    circ(x + 30 + senses.look.x * 4, y + 22, 5.5, P.dark);
    say(senses.present ? 'Sees you' : 'Looking', x + 54, y + 23, 24, P.dark);
    x += 184;
  }
  if (senses.mic !== 'on') return;
  rr(x, y, 92, 44, 22, tint);
  for (let i = 0; i < 5; i++) {
    const h = 6 + 24 * clamp(senses.level * 1.6 - i * 0.14) * (0.6 + 0.4 * Math.sin(Date.now() / 90 + i * 1.7));
    rr(x + 20 + i * 11, y + 22 - h / 2, 6, h, 3, P.dark);
  }
}

function waterTile(x, y, t) {
  rr(x, y, 300, 320, 44, P.mint);
  say('Water', x + 32, y + 52, 34, P.dark, { font: DISPLAY });
  say(String(care.glasses), x + 30, y + 146, 124, P.dark, { font: DISPLAY, weight: 700 });
  say(`of ${GLASSES}`, x + 44 + ctx.measureText(String(care.glasses)).width, y + 172, 32, rgb(P.dark, 0.6));
  for (let i = 0; i < GLASSES; i++) {
    const fresh = i === care.glasses - 1 ? clamp(1 - (t - splash) / 500) : 0;
    drop(x + 44 + i * 30.3, y + 236 - fresh * 14, 13, i < care.glasses ? P.royal : rgb(P.dark, 0.16));
  }
  const due = care.water + settings.water * MINUTE - t;
  say(!settings.water ? 'Tap when you drink' : due <= 0 ? 'Time for a glass!' : `Next in ${span(due)}`, x + 32, y + 284, 26, rgb(P.dark, 0.7), { weight: 500 });
  zone(x, y, 300, 320, drink);
}

function focusTile(x, y, t) {
  const left = focus ? Math.max(0, focus.end - t) : FOCUS;
  rr(x, y, 300, 320, 44, P.coral);
  say('Focus', x + 32, y + 52, 34, P.dark, { font: DISPLAY });
  if (focus) say(`${Math.floor(left / MINUTE)}:${two(Math.floor(left / 1000) % 60)}`, x + 30, y + 150, 100, P.dark, { font: DISPLAY, weight: 700 });
  else {
    say('25', x + 30, y + 146, 124, P.dark, { font: DISPLAY, weight: 700 });
    say('min', x + 44 + ctx.measureText('25').width, y + 172, 32, rgb(P.dark, 0.6));
  }
  rr(x + 32, y + 226, 236, 16, 8, rgb(P.dark, 0.16));
  if (focus) rr(x + 32, y + 226, 236 * (1 - left / FOCUS), 16, 8, P.dark);
  say(focus ? 'Tap to stop' : 'Tap to start', x + 32, y + 284, 26, rgb(P.dark, 0.7), { weight: 500 });
  zone(x, y, 300, 320, toggleFocus);
}

function weatherTile(x, y) {
  const night = weather && !weather.day, tone = night ? P.paper : P.dark;
  rr(x, y, 444, 322, 44, night ? '#4c46b8' : P.sky);
  zone(x, y, 444, 322, () => show(sceneCalled('Sky')));
  if (!weather) {
    say('Weather', x + 32, y + 52, 34, tone, { font: DISPLAY });
    wrap('Add your city in Settings to see the forecast', 360, 30, 500).forEach((l, i) => say(l, x + 32, y + 130 + i * 40, 30, rgb(tone, 0.7), { weight: 500 }));
    return;
  }
  wicon(skyNow(), x + 88, y + 92, 124);
  say(`${weather.temp}°`, x + 168, y + 94, 112, tone, { font: DISPLAY, weight: 700 });
  say(`${SKY_WORD[skyNow()]}  ·  ${weather.low}° to ${weather.high}°`, x + 32, y + 184, 27, rgb(tone, 0.75), { weight: 500 });
  weather.hours.slice(0, 5).forEach((h, i) => {
    const cx = x + 62 + i * 80;
    say(hourName(h.at), cx, y + 228, 22, rgb(tone, 0.65), { align: 'center', weight: 500 });
    wicon(skyKind(h.code, h.at > weather.sunrise && h.at < weather.sunset), cx, y + 262, 40);
    say(h.rain >= 40 ? `${h.rain}%` : `${h.temp}°`, cx, y + 297, 24, tone, { align: 'center' });
  });
}

function matchTile(x, y, now) {
  const m = cards().find(isTeam), row = table.find(r => r.id === TEAM), cx = x + 222;
  rr(x, y, 444, 322, 44, P.royal);
  zone(x, y, 444, 322, () => show(sceneCalled('Matchday')));
  say('Chelsea', x + 32, y + 52, 34, P.paper, { font: DISPLAY });
  if (row) say(`${ordinal(row.rank)}  ·  ${row.points} pts`, x + 412, y + 53, 26, rgb(P.paper, 0.75), { align: 'right', weight: 500 });
  if (!m) return say(scoresAt ? 'No match coming up' : 'Loading fixtures', x + 32, y + 170, 30, rgb(P.paper, 0.7), { weight: 500 });
  badge(m.home, x + 30, y + 96, 108);
  badge(m.away, x + 306, y + 96, 108);
  say(m.home.abbr, x + 84, y + 232, 26, P.paper, { align: 'center' });
  say(m.away.abbr, x + 360, y + 232, 26, P.paper, { align: 'center' });
  if (m.state === 'pre') {
    say(time(m.start), cx, y + 140, 62, P.paper, { font: DISPLAY, weight: 700, align: 'center' });
    say(kickoff(m, now), cx, y + 192, 26, rgb(P.paper, 0.75), { align: 'center', weight: 500 });
    say(countdown(m, now), cx, y + 282, 28, P.sun, { align: 'center' });
    return;
  }
  say(`${m.home.score} – ${m.away.score}`, cx, y + 146, 84, P.paper, { font: DISPLAY, weight: 700, align: 'center' });
  if (m.state === 'in') {
    rr(cx - 70, y + 260, 140, 42, 21, P.coral);
    say(m.clock, cx, y + 282, 26, P.dark, { align: 'center', weight: 700 });
  } else say('Full time', cx, y + 282, 28, rgb(P.paper, 0.75), { align: 'center', weight: 500 });
}

function drawHome(now) {
  const t = +now, [body, field] = pair(), list = notes(now);
  backdrop(P.ink);
  rr(28, 28, 440, 664, 48, field);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(28, 28, 440, 664, 48);
  ctx.clip();
  aura(248, 436, 150, blend(body, P.paper, 0.6));
  ctx.restore();
  drawBuddy(248, 436, 150, now, toRgb(P.dark));
  zone(28, 28, 440, 664, poke);
  const msg = speech() || (list.length ? { text: list[Math.floor(t / 8000) % list.length] } : null);
  if (msg) bubble(msg, 248, 226, 400, 30);
  senseChips(56, 624);

  say(time(now), 798, 150, 250, P.paper, { font: DISPLAY, weight: 700, align: 'center' });
  say(longDate(now), 798, 304, 44, P.grey, { weight: 500, align: 'center' });
  waterTile(488, 372, t);
  focusTile(808, 372, t);
  weatherTile(1128, 28);
  matchTile(1128, 370, now);
}
