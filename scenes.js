const THEMES = {
  blue: [[90, 170, 255], [20, 70, 235]],
  amber: [[255, 200, 60], [255, 110, 0]],
  green: [[150, 255, 120], [0, 190, 90]],
  red: [[255, 120, 90], [225, 20, 40]],
  white: [[255, 255, 255], [170, 180, 200]],
};
const WHITE = [235, 238, 245], GREY = [125, 132, 148], DIM = [44, 48, 58], LIVE = [255, 60, 60];
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const themed = t => mix(...THEMES[settings.theme], t);
const two = n => String(n).padStart(2, '0');
const hours = d => settings.h24 ? two(d.getHours()) : String(d.getHours() % 12 || 12);
const time = d => `${hours(d)}:${two(d.getMinutes())}`;
const rainy = () => weather && (weather.code >= 51 && weather.code <= 67 || weather.code >= 80 && weather.code !== 85 && weather.code !== 86);

const ICONS = {
  sun: ['..Y..Y..', '........', '..YYYY.Y', 'Y.YYYY..', '..YYYY.Y', '........', '..Y..Y..'],
  moon: ['..WWW...', '.WWW....', '.WW.....', '.WW.....', '.WWW..W.', '..WWWW..', '........'],
  cloud: ['........', '...GG...', '..GGGG..', '.GGGGGG.', 'GGGGGGGG', 'GGGGGGGG', '........'],
  rain: ['...GG...', '.GGGGGG.', 'GGGGGGGG', '........', 'B..B..B.', '..B..B..', 'B..B..B.'],
  snow: ['...GG...', '.GGGGGG.', 'GGGGGGGG', '........', 'W..W..W.', '........', '..W..W..'],
};
const INK = { Y: [255, 205, 50], W: WHITE, G: [160, 170, 190], B: [70, 150, 255] };

function weatherIcon() {
  const c = weather.code;
  if (c <= 1) return weather.day ? 'sun' : 'moon';
  if (c <= 48) return 'cloud';
  return rainy() ? 'rain' : 'snow';
}

function drawClock(now) {
  text(ox + 4, oy + 1, `${DAYS[now.getDay()]} ${now.getDate()} ${MONTHS[now.getMonth()]}`, GREY);
  if (weather) {
    const label = `${weather.temp}°`;
    const x = ox + 124 - textWidth(label);
    text(x, oy + 1, label, WHITE);
    sprite(ICONS[weatherIcon()], x - 11, oy + 1, INK);
  }
  const s = time(now);
  big(ox + Math.round((VW - bigWidth(s, 7)) / 2), oy + 12, s, 7, themed);
  for (let i = 0; i < 60; i++) {
    dot(ox + 5 + i * 2, oy + 53, i <= now.getSeconds() ? themed(i / 60) : DIM);
    if (i % 5 === 0) dot(ox + 5 + i * 2, oy + 54, i <= now.getSeconds() ? themed(i / 60) : DIM);
  }
}

function drawCrest(team, x, y) {
  const d = crest(team.id);
  if (!d) {
    box(x + 4, y + 3, 16, 12, team.colour);
    for (let i = 0; i < 8; i++) box(x + 4 + i, y + 15 + i, 16 - i * 2, 1, team.colour);
    return;
  }
  for (let j = 0; j < CREST; j++) for (let i = 0; i < CREST; i++) {
    const k = (j * CREST + i) * 4;
    if (d[k + 3] > 100) dot(x + i, y + j, [d[k], d[k + 1], d[k + 2]]);
  }
}

const daysUntil = (d, now) => Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5);

function kickoff(m, now) {
  const days = daysUntil(m.start, now);
  return days === 0 ? 'TODAY' : days === 1 ? 'TOMORROW' : `${DAYS[m.start.getDay()]} ${m.start.getDate()} ${MONTHS[m.start.getMonth()]}`;
}

function countdown(m, now) {
  const mins = Math.ceil((m.start - now) / MINUTE);
  if (mins <= 0) return 'KICK-OFF';
  if (mins < 60) return `IN ${mins} MIN`;
  if (mins < 1440) return `IN ${Math.floor(mins / 60)}H ${mins % 60}M`;
  const days = daysUntil(m.start, now);
  return `IN ${days} DAY${days > 1 ? 'S' : ''}`;
}

const label = team => textWidth(team.abbr) > 30 ? team.abbr.slice(0, 4) : team.abbr;

function drawFootball(now, t) {
  const list = cards();
  if (!list.length) {
    centre(oy + 24, scoresAt ? 'NO MATCHES' : 'LOADING SCORES', GREY);
    return;
  }
  const index = Math.floor(t / 8000) % list.length;
  const m = list[index];
  const live = m.state === 'in';
  const stale = live && Date.now() - scoresAt > 2 * MINUTE;

  const heading = stale ? 'NO SIGNAL' : live ? m.clock : m.state === 'post' ? 'FULL TIME' : kickoff(m, now);
  const headingColour = stale ? INK.Y : live ? LIVE : GREY;
  centre(oy + 1, heading, headingColour);
  if (live && !stale && now.getMilliseconds() < 600) box(ox + Math.round((VW - textWidth(heading)) / 2) - 7, oy + 3, 3, 3, LIVE);

  drawCrest(m.home, ox + 4, oy + 9);
  drawCrest(m.away, ox + 100, oy + 9);
  for (const [team, x] of [[m.home, 16], [m.away, 112]]) {
    const s = label(team);
    text(ox + x - (textWidth(s) >> 1), oy + 36, s, team.colour);
  }

  if (m.state === 'pre') {
    const s = time(m.start);
    big(ox + Math.round((VW - bigWidth(s, 4)) / 2), oy + 13, s, 4, () => WHITE);
    centre(oy + 36, countdown(m, now), GREY);
  } else {
    const s = `${m.home.score}-${m.away.score}`;
    big(ox + Math.round((VW - bigWidth(s, 5)) / 2), oy + 11, s, 5, () => WHITE);
  }

  const parts = m.goals.length
    ? m.goals.map(g => [g.text, g.team === m.home.id ? m.home.colour : m.away.colour])
    : [[m.league, GREY]];
  drawTicker(parts, t, oy + 48);
  if (list.length > 1 && parts.length === 1 && !m.goals.length) {
    const x = ox + ((VW - list.length * 3) >> 1);
    list.forEach((_, i) => dot(x + i * 3, oy + 45, i === index ? WHITE : DIM));
  }
}

function drawTicker(parts, t, y) {
  const gap = 10;
  const width = parts.reduce((n, [s]) => n + textWidth(s) + gap, 0);
  const fits = width - gap <= VW;
  let x = fits ? ox + ((VW - width + gap) >> 1) : -(Math.floor(t / 45) % width);
  do {
    for (const [s, c] of parts) {
      text(x, y, s, c);
      x += textWidth(s) + gap;
    }
  } while (!fits && x < W);
}

function drawGoal() {
  const { match, side, at } = goal;
  const t = Date.now() - at;
  const lit = Math.floor(t / 250) % 2;
  if (t < 2500 && lit) box(0, 0, W, H, scale(side.colour, 0.75));
  centre(oy + 6, 'GOAL!', t < 2500 && lit ? WHITE : side.colour, 3);
  centre(oy + 33, `${match.home.abbr} ${match.home.score}-${match.away.score} ${match.away.abbr}`, WHITE);
  const scorer = match.goals.filter(g => g.team === side.id).at(-1);
  centre(oy + 45, scorer && textWidth(scorer.text) <= VW ? scorer.text : side.name, WHITE);
}

let pong;
function serve(dir) {
  return { x: W / 2, y: H / 2, vx: dir * 0.9, vy: (Math.random() - 0.5) * 1.2 };
}

function drawPong(now) {
  const h = now.getHours(), min = now.getMinutes(), PAD = 11;
  if (!pong || pong.w !== W || pong.h !== H) {
    pong = { w: W, h: H, hour: h, min, l: H / 2, r: H / 2, aim: Math.random() * 8 - 4, ball: serve(1) };
  }
  const p = pong, b = p.ball;
  const loser = h !== p.hour ? 'r' : min !== p.min ? 'l' : null;
  b.x += b.vx;
  b.y += b.vy;
  if (b.y < 1 || b.y > H - 3) { b.vy *= -1; b.y = Math.max(1, Math.min(H - 3, b.y)); }

  const side = b.vx < 0 ? 'l' : 'r';
  const goalX = side === 'l' ? 5 : W - 7;
  const steps = Math.max(0, (goalX - b.x) / b.vx);
  const span = H - 4;
  let y = ((b.y - 1 + b.vy * steps) % (2 * span) + 2 * span) % (2 * span);
  y = 1 + (y > span ? 2 * span - y : y);
  const target = side === loser ? (y > H / 2 ? y - 16 : y + 16) : y + p.aim;
  p[side] += Math.max(-1.1, Math.min(1.1, target - p[side]));
  p[side] = Math.max(PAD / 2, Math.min(H - PAD / 2, p[side]));

  const reached = side === 'l' ? b.x <= goalX : b.x >= goalX;
  if (reached && side !== loser && Math.abs(goalX - b.x) < 2) {
    b.vx *= -1;
    b.vy = Math.max(-0.9, Math.min(0.9, -p.aim * 0.16 + (Math.random() - 0.5) * 0.4));
    p.aim = Math.random() * 8 - 4;
  }
  if (b.x < -2 || b.x > W + 2) {
    p.hour = h;
    p.min = min;
    p.ball = serve(b.x < 0 ? 1 : -1);
  }

  for (let i = 1; i < H; i += 4) box(W >> 1, i, 1, 2, DIM);
  const hh = settings.h24 ? two(p.hour) : String(p.hour % 12 || 12);
  big((W >> 1) - 7 - bigWidth(hh, 4), 4, hh, 4, themed);
  big((W >> 1) + 8, 4, two(p.min), 4, themed);
  box(3, Math.round(p.l - PAD / 2), 2, PAD, WHITE);
  box(W - 5, Math.round(p.r - PAD / 2), 2, PAD, WHITE);
  box(Math.round(p.ball.x), Math.round(p.ball.y), 2, 2, WHITE);
}

let city;
const SKY = [[0, [5, 7, 30], [52, 38, 105]], [5, [10, 12, 45], [90, 40, 80]], [7, [60, 110, 190], [250, 160, 100]], [10, [40, 120, 215], [130, 190, 240]],
  [16, [50, 115, 205], [160, 195, 230]], [18, [60, 40, 110], [250, 110, 60]], [20, [8, 8, 38], [75, 42, 115]], [24, [5, 7, 30], [52, 38, 105]]];

function buildCity() {
  const make = (min, max, colour) => {
    const list = [];
    for (let x = -2; x < W;) {
      const w = 6 + Math.floor(Math.random() * 9), h = min + Math.floor(Math.random() * (max - min));
      const windows = [];
      for (let j = 2; j < h - 1; j += 3) for (let i = 1; i < w - 1; i += 2) windows.push({ i, j, on: Math.random() < 0.45 });
      list.push({ x, w, h, colour, windows });
      x += w + (Math.random() < 0.3 ? 1 : 0);
    }
    return list;
  };
  return {
    w: W, h: H,
    back: make(H * 0.3, H * 0.62, 0.6),
    front: make(H * 0.12, H * 0.42, 1),
    stars: Array.from({ length: 40 }, () => [Math.random() * W, Math.random() * H * 0.55, Math.random() * 6]),
    drops: Array.from({ length: 60 }, () => [Math.random() * W, Math.random() * H, 0.8 + Math.random() * 0.6]),
  };
}

function drawCity(now) {
  if (!city || city.w !== W || city.h !== H) city = buildCity();
  const hour = now.getHours() + now.getMinutes() / 60;
  const i = SKY.findLastIndex(s => s[0] <= hour);
  const [a, b] = [SKY[i], SKY[i + 1]];
  const t = (hour - a[0]) / (b[0] - a[0]);
  const top = mix(a[1], b[1], t), low = mix(a[2], b[2], t);
  const dark = hour < 6 || hour > 18.5;
  const wet = rainy();
  for (let y = 0; y < H; y++) box(0, y, W, 1, scale(mix(top, low, y / H), wet ? 0.6 : 1));

  if (dark && !wet) {
    for (const [x, y, p] of city.stars) dot(x, y, scale(WHITE, 0.45 + 0.35 * Math.sin(now / 900 + p)));
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
      if (x * x + y * y < 20 && (x - 3) ** 2 + (y + 1) ** 2 >= 14) dot(W - 22 + x, 9 + y, [245, 240, 205]);
    }
  } else if (!dark && !wet) {
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y < 20) dot(W - 22 + x, 9 + y, [255, 225, 110]);
  }

  const wall = dark ? [10, 11, 20] : [62, 74, 104];
  for (const row of [city.back, city.front]) for (const bl of row) {
    const y = H - Math.floor(bl.h);
    box(bl.x, y, bl.w, bl.h, row === city.back ? mix(wall, low, 0.22) : wall);
    for (const w of bl.windows) {
      if (Math.random() < 0.0002) w.on = !w.on;
      if (w.on) dot(bl.x + w.i, y + w.j, dark ? [255, 205, 100] : [150, 175, 205]);
    }
  }
  if (wet) for (const d of city.drops) {
    d[1] = (d[1] + d[2]) % H;
    box(d[0], d[1], 1, 2, [120, 160, 220]);
  }
  text(ox + 4, oy + 2, time(now), WHITE);
}

let life;
function seedLife() {
  return { w: W, h: H, gen: 0, seen: [], age: Uint8Array.from({ length: W * H }, () => Math.random() < 0.28 ? 1 : 0) };
}

function drawLife(now, t) {
  if (!life || life.w !== W || life.h !== H) life = seedLife();
  const step = Math.floor(t / 130);
  if (step !== life.step) {
    life.step = step;
    const next = new Uint8Array(W * H);
    let alive = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let n = 0;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
        if ((i || j) && life.age[((y + j + H) % H) * W + (x + i + W) % W]) n++;
      }
      const a = life.age[y * W + x];
      if (n === 3 || (a && n === 2)) { next[y * W + x] = Math.min(250, a + 1); alive++; }
    }
    life.age = next;
    life.seen = [...life.seen.slice(-11), alive];
    if (++life.gen > 900 || (life.seen.length === 12 && new Set(life.seen).size < 3)) life = seedLife();
  }
  for (let i = 0; i < life.age.length; i++) {
    const a = life.age[i];
    if (a) dot(i % W, i / W, a < 3 ? WHITE : themed(Math.min(1, a / 40)));
  }
}
