const SKIES = [
  [-1, '#04061c', '#10143a'],
  [-0.25, '#101440', '#5a3470'],
  [0, '#2a3e80', '#ff8a54'],
  [0.3, '#2c70c6', '#b2cce2'],
  [1, '#1a68ce', '#70b6ee'],
];
const dayHour = d => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
const mute = (c, g) => c.map(v => v + ((c[0] + c[1] + c[2]) / 3 - v) * g);

function sunHeight(h, rise, set) {
  const day = set - rise, off = Math.abs((h - (rise + set) / 2 + 36) % 24 - 12);
  return off < day / 2 ? Math.cos(off / day * Math.PI) : -Math.sin((off - day / 2) / (24 - day) * Math.PI);
}

function ridge(base, swell, a, b, style) {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.moveTo(view.l, view.t + view.h);
  for (let x = view.l; x <= view.l + view.w + 20; x += 20) ctx.lineTo(x, base - swell * (Math.sin(x / a + 1) * 0.6 + Math.sin(x / b) * 0.4));
  ctx.lineTo(view.l + view.w, view.t + view.h);
  ctx.fill();
}

function drawSky(now) {
  const t = +now, rise = weather ? dayHour(weather.sunrise) : 6, set = weather ? dayHour(weather.sunset) : 18, h = dayHour(now);
  const alt = sunHeight(h, rise, set), kind = skyNow(), wet = kind === 'rain' || kind === 'storm';
  const grey = weather ? wet || kind === 'snow' ? 0.75 : weather.cloud * 0.5 : 0, dark = clamp(0.2 - alt * 3);
  const i = Math.min(SKIES.length - 2, SKIES.findLastIndex(s => s[0] <= alt)), k = (alt - SKIES[i][0]) / (SKIES[i + 1][0] - SKIES[i][0]);
  const top = mute(blend(SKIES[i][1], SKIES[i + 1][1], k), grey), low = mute(blend(SKIES[i][2], SKIES[i + 1][2], k), grey);
  backdrop(grad(0, view.t, 0, 470, rgb(top), rgb(low)));

  for (let n = 0; n < 80 && dark; n++) {
    circ(view.l + seeded(n + 1) * view.w, view.t + seeded(n + 90) * 380, 1.5 + seeded(n + 40) * 2.2, rgb(P.paper, dark * (1 - grey) * (0.45 + 0.4 * Math.sin(t / 900 + n))));
  }
  const noon = (rise + set) / 2, sx = (h - noon + 36) % 24 / 24 * VW, sy = 420 - alt * 310;
  for (let m = rise; m <= set; m += 0.25) circ((m - noon + 12) / 24 * VW, 420 - sunHeight(m, rise, set) * 310, 3, rgb(P.paper, 0.28));
  if (alt > -0.12) {
    circ(sx, sy, 92, rgb('#ffe9a8', 0.16 * (1 - grey)));
    circ(sx, sy, 66, rgb('#ffe9a8', 0.22 * (1 - grey)));
    circ(sx, sy, 44, rgb(blend('#ff9d5c', '#ffd86b', clamp(alt * 3))));
  } else wicon('moon', (h - noon + 24) % 24 / 24 * VW, 420 + alt * 310, 150);

  const count = weather ? Math.round(2 + weather.cloud * 7 + (wet ? 3 : 0)) : 3;
  const puff = rgb(blend(blend('#ffffff', '#aab2c5', grey), '#2c3252', dark), 0.92);
  for (let n = 0; n < count; n++) {
    const size = 170 + seeded(n + 3) * 170;
    cloudShape((seeded(n) * 2100 + t / (70 + n * 17)) % 2100 - 250, 60 + seeded(n + 7) * 230, size, puff);
  }
  for (let n = 0; n < 3 && alt > 0.05 && !wet; n++) {
    const bx = (t / 38 + n * 520) % 1900 - 150, by = 150 + n * 46 + Math.sin(t / 900 + n) * 18, flap = Math.sin(t / 150 + n) * 8;
    arc(bx - 16, by - flap, bx - 6, by - 6, bx, by, 3.5, rgb(P.dark, 0.6));
    arc(bx, by, bx + 6, by - 6, bx + 16, by - flap, 3.5, rgb(P.dark, 0.6));
  }
  for (let n = 0; n < 110 && (wet || kind === 'snow'); n++) {
    const fall = kind === 'snow' ? 0.05 : 0.5, x = view.l + seeded(n) * (view.w + 200), y = (t * fall * (0.8 + seeded(n + 5) * 0.5) + seeded(n + 9) * 900) % 760 - 40;
    if (kind === 'snow') circ(x + Math.sin(t / 700 + n) * 14, y, 3 + seeded(n + 2) * 3, rgb(P.paper, 0.8));
    else line([[x - y * 0.18, y], [x - y * 0.18 - 5, y + 26]], 3, rgb('#bcd4ff', 0.5));
  }
  if (kind === 'storm' && t % 6400 < 110) backdrop('rgba(255,255,255,.3)');

  ridge(470, 46, 300, 110, rgb(blend(low, '#1a2548', 0.55 + dark * 0.2)));
  const land = blend(low, P.ink, 0.86);
  for (let n = 0; n < 16; n++) {
    const bw = 34 + seeded(n + 20) * 40, bh = 40 + seeded(n + 30) * 110, bx = 860 + n * 44, base = 500;
    rr(bx, base - bh, bw, bh + 40, 6, rgb(land));
    for (let wy = base - bh + 12; wy < base - 8; wy += 22) for (let wx = bx + 8; wx < bx + bw - 12; wx += 16) {
      const lit = seeded(wx * 3.1 + wy * 7.7 + Math.floor(t / 20000 + seeded(wx + wy) * 9)) < 0.3 + dark * 0.35;
      if (lit) rr(wx, wy, 8, 11, 2, rgb(P.sun, 0.25 + dark * 0.75));
    }
  }
  ridge(520, 30, 420, 150, rgb(land));

  say(time(now), 64, 600, 190, P.paper, { font: DISPLAY, weight: 700 });
  if (weather) {
    say(`${weather.temp}°`, 1536, 578, 112, P.paper, { font: DISPLAY, weight: 700, align: 'right' });
    say(`${SKY_WORD[kind]}  ·  ${weather.low}° to ${weather.high}°`, 1536, 648, 32, rgb(P.paper, 0.8), { weight: 500, align: 'right' });
    say(`${longDate(now)}  ·  ${alt > 0 ? `Sunset ${time(weather.sunset)}` : `Sunrise ${time(weather.sunrise)}`}`, 1536, 690, 28, rgb(P.paper, 0.6), { weight: 500, align: 'right' });
  } else say(longDate(now), 1536, 640, 40, rgb(P.paper, 0.8), { weight: 500, align: 'right' });
}
