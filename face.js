let dusk = 0;

function sidePanel(now, ink) {
  const tone = rgb(ink), soft = rgb(ink, 0.75), msg = speech(), list = notes(now);
  if (msg) bubble(msg, 1190, 190, 620, 38);
  else if (weather) say(`${weather.temp}°  ${SKY_WORD[skyNow()]}${settings.city ? `  ·  ${settings.city}` : ''}`, 1190, 120, 40, soft, { weight: 500, align: 'center' });
  say(time(now), 1190, 350, 236, tone, { font: DISPLAY, weight: 700, align: 'center' });
  say(longDate(now), 1190, 500, 46, soft, { weight: 500, align: 'center' });
  if (list.length) say(list[Math.floor(now / 8000) % list.length], 1190, 590, 36, soft, { weight: 500, align: 'center' });
}

function drawFace(now, age, dt) {
  const [body, field] = pair(), resting = bud.mood === 'asleep' || bud.mood === 'sleepy';
  dusk += ((resting ? 1 : 0) - dusk) * (1 - Math.exp(-dt / 900));
  const ink = blend(P.dark, P.paper, dusk);
  backdrop(rgb(blend(field, P.ink, dusk)));
  aura(500, 400, 232, blend(body, P.paper, 0.5 + dusk * 0.3));
  drawBuddy(500, 400, 232, now, ink);
  zone(240, 130, 520, 560, poke);
  sidePanel(now, ink);
}
