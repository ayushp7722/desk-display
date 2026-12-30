const FLOATS = [
  ['#ff5d73', '#ff9f43', '#ffd166', '#ff7ab8'],
  ['#4f8cff', '#22d3ee', '#7c6cff', '#38bdf8'],
  ['#34d399', '#a3e635', '#2dd4bf', '#facc15'],
  ['#c084fc', '#f472b6', '#818cf8', '#fb7185'],
];
const floated = [];

function drawFloat(now) {
  const t = +now, size = 400, palette = FLOATS[now.getHours() % FLOATS.length];
  backdrop(rgb(blend(palette[1], '#000', 0.93)));
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.92;
  [...(two(+hours(now)) + two(now.getMinutes()))].forEach((d, i) => {
    const f = floated[i] ||= { d, at: 0 };
    if (f.d !== d) Object.assign(f, { d, at: t });
    const s = (t - f.at) / 700, pop = (s >= 0 && s < 3 ? 1 + 0.2 * Math.exp(-s * 5) * Math.cos(s * 12) : 1) + senses.level * 0.05;
    const sway = t / 2600 + i * 1.7, depth = i % 2 ? 1 : 1.9;
    ctx.save();
    ctx.translate(800 + (i - 1.5) * size * 0.7 + (i < 2 ? -1 : 1) * size * 0.04 + Math.sin(sway * 0.7) * 6 - senses.look.x * 12 * depth, 326 + Math.sin(sway) * 16 - senses.look.y * 6 * depth);
    ctx.rotate(Math.sin(sway * 0.8) * 0.025);
    ctx.scale(pop, pop);
    numeral(+d, 0, 0, size, size * 0.3, palette[i]);
    ctx.restore();
  });
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  say(longDate(now), 60, 668, 34, rgb(P.paper, 0.6), { weight: 500 });
  if (weather) say(`${weather.temp}°  ${SKY_WORD[skyNow()]}`, 1540, 668, 34, rgb(P.paper, 0.6), { weight: 500, align: 'right' });
}
