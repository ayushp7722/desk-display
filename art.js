const FISH = [
  { rows: ['...OOOO...', 'O.OOWOOO..', 'OOOOWOOOK.', 'OOOOWOOOOO', 'OOOOWOOOO.', 'O.OOWOOO..', '...OOOO...'], ink: { O: [255, 120, 30], W: WHITE, K: [10, 10, 14] } },
  { rows: ['T..TTT.', 'TTTTTKT', 'T..TTT.'], ink: { T: [70, 225, 215], K: [10, 10, 14] } },
  { rows: ['....YY...', '...YYY...', '..YYPYY..', 'Y.YYPYYY.', 'YYYYPYKYY', 'Y.YYPYYY.', '..YYPYY..', '...YYY...', '....YY...'], ink: { Y: [255, 215, 70], P: [140, 70, 220], K: [10, 10, 14] } },
  { rows: ['M..MMM..', 'MMMMMMKM', 'M..MMM..'], ink: { M: [255, 90, 160], K: [10, 10, 14] } },
];
const CRAB = ['R......R', 'RR.KK.RR', '.RRRRRR.', '..RRRR..', '.R.RR.R.'];

const clockText = now => text(ox + 4, oy + 2, time(now), WHITE);
const sized = (o, make) => o && o.w === W && o.h === H ? o : { w: W, h: H, ...make() };
const starfield = (n, height) => Array.from({ length: n }, () => [Math.random() * W, Math.random() * height, Math.random() * 6]);
const drawStars = (stars, now) => stars.forEach(([x, y, p]) => dot(x, y, scale(WHITE, 0.45 + 0.35 * Math.sin(now / 900 + p))));

let sea;

function drawAquarium(now) {
  sea = sized(sea, () => ({
    fish: Array.from({ length: 9 }, (_, i) => ({ kind: FISH[i % 4], x: Math.random() * W, y: 11 + Math.random() * (H - 32), v: (0.1 + Math.random() * 0.22) * (Math.random() < 0.5 ? -1 : 1), p: Math.random() * 6 })),
    bubbles: Array.from({ length: 14 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 0.12 + Math.random() * 0.2 })),
    weed: Array.from({ length: 13 }, () => ({ x: Math.random() * W, h: 7 + Math.random() * 17, p: Math.random() * 6, c: Math.random() < 0.5 ? [40, 170, 90] : [90, 190, 70] })),
  }));
  const sand = H - 6;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ray = Math.max(0, Math.sin((x + y * 0.6) / 11 + now / 4000)) ** 4 * (1 - y / H) * 0.6;
    dot(x, y, mix(mix([10, 80, 150], [5, 22, 66], y / H), [90, 190, 230], ray));
  }
  for (const w of sea.weed) for (let i = 0; i < w.h; i++) {
    box(w.x + Math.sin(now / 900 + w.p + i / 4) * i / 7, sand - i, 2, 1, scale(w.c, 0.55 + i / w.h * 0.5));
  }
  for (let x = 0; x < W; x++) {
    const y = sand + Math.round(Math.sin(x / 9) * 1.2);
    for (let j = y; j < H; j++) dot(x, j, (x * 7 + j * 13) % 11 ? [205, 170, 105] : [165, 130, 75]);
  }
  const walk = (now / 260) % (2 * W), cx = walk < W ? walk : 2 * W - walk;
  sprite(CRAB, cx - 4, sand - 4 + (Math.floor(now / 300) % 2), { R: [235, 70, 50], K: WHITE });
  for (const f of sea.fish) {
    f.x += f.v;
    if (f.x > W + 12 || f.x < -12) { f.v *= -1; f.y = 11 + Math.random() * (H - 32); }
    sprite(f.kind.rows, f.x - 5, f.y + Math.sin(now / 1100 + f.p) * 1.8, f.kind.ink, f.v < 0);
  }
  for (const b of sea.bubbles) {
    b.y -= b.v;
    if (b.y < 0) { b.y = sand; b.x = Math.random() * W; }
    dot(b.x + Math.sin(b.y / 4) * 1.5, b.y, [175, 225, 250]);
  }
  clockText(now);
}

let camp;
const FLAME = [[0, 0, 0], [90, 14, 6], [190, 42, 8], [245, 105, 16], [255, 185, 50], [255, 245, 190]];
const FW = 21, FH = 25;

function drawCamp(now) {
  camp = sized(camp, () => ({
    stars: starfield(45, H * 0.6),
    trees: Array.from({ length: 17 }, (_, i) => ({ x: i * W / 16 + Math.random() * 5 - 2, h: 17 + Math.random() * 17, far: i % 2 })).sort((a, b) => b.far - a.far),
    heat: new Float32Array(FW * FH),
    sparks: [],
  }));
  const ground = H - 9, fx = W >> 1;
  for (let y = 0; y < H; y++) box(0, y, W, 1, mix([5, 9, 34], [34, 44, 88], y / H));
  drawStars(camp.stars, now);
  for (const t of camp.trees) {
    const c = t.far ? [16, 36, 48] : [8, 20, 24];
    for (let i = 0; i < t.h; i++) {
      const half = Math.floor(((i % 7) + 1) * 0.45 + i * 0.2);
      box(t.x - half, ground - t.h + i, half * 2 + 1, 1, c);
    }
  }
  const flicker = 0.85 + 0.15 * Math.sin(now / 90) * Math.sin(now / 237);
  for (let y = ground; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - fx, (y - ground) * 3);
    dot(x, y, mix([14, 22, 20], [170, 85, 30], Math.max(0, 1 - d / 46) * flicker));
  }
  const tx = fx - 42;
  for (let i = 0; i < 15; i++) {
    box(tx - i, ground - 15 + i, i * 2 + 1, 1, mix([200, 110, 50], [120, 55, 35], i / 15));
    if (i > 4) box(tx - Math.floor((i - 4) / 3), ground - 15 + i, Math.floor((i - 4) / 3) * 2 + 1, 1, [40, 20, 20]);
  }

  const heat = camp.heat;
  for (let x = 0; x < FW; x++) heat[(FH - 1) * FW + x] = Math.max(0, 1 - ((x - (FW >> 1)) / 8) ** 2) * (0.85 + Math.random() * 0.15);
  for (let y = 0; y < FH - 1; y++) for (let x = 0; x < FW; x++) {
    const from = Math.max(0, Math.min(FW - 1, x + Math.floor(Math.random() * 3) - 1));
    heat[y * FW + x] = Math.max(0, heat[(y + 1) * FW + from] - Math.random() * (0.05 + Math.abs(x - (FW >> 1)) * 0.014));
  }
  heat.forEach((v, i) => {
    if (v < 0.12) return;
    const s = v * (FLAME.length - 1), k = Math.min(FLAME.length - 2, Math.floor(s));
    dot(fx - (FW >> 1) + i % FW, ground - FH + 2 + Math.floor(i / FW), mix(FLAME[k], FLAME[k + 1], s - k));
  });
  box(fx - 8, ground + 1, 17, 2, [74, 38, 22]);
  box(fx - 6, ground + 3, 13, 1, [44, 24, 18]);
  if (Math.random() < 0.09) camp.sparks.push({ x: fx + Math.random() * 8 - 4, y: ground - 14, life: 1 });
  camp.sparks = camp.sparks.filter(s => (s.life -= 0.014) > 0);
  for (const s of camp.sparks) {
    s.y -= 0.35;
    s.x += Math.sin(s.y / 3) * 0.3;
    dot(s.x, s.y, scale([255, 160, 50], s.life));
  }
  clockText(now);
}

const CAR = ['....KKKKKKKK....', '...KBBBBBBBBK...', '..KBBBBBBBBBBK..', '.PPPPPPPPPPPPPP.', 'PPPPPPPPPPPPPPPP', 'PRRRPPWWWWPPRRRP', 'PPPPPPPPPPPPPPPP', '.KKK........KKK.'];
const CAR_INK = { K: [16, 12, 26], B: [70, 100, 170], P: [200, 40, 95], R: [255, 65, 50], W: [240, 235, 215] };
let drive;

function drawDrive(now) {
  drive = sized(drive, () => ({ stars: starfield(26, H * 0.3) }));
  const horizon = Math.round(H * 0.6), cx = W >> 1, R = 18;
  for (let y = 0; y < horizon; y++) {
    const t = y / horizon;
    box(0, y, W, 1, t < 0.6 ? mix([18, 8, 52], [130, 28, 120], t / 0.6) : mix([130, 28, 120], [255, 110, 90], (t - 0.6) / 0.4));
  }
  drawStars(drive.stars, now);
  for (let y = -R; y <= R; y++) {
    const row = horizon - 11 + y;
    if (row >= horizon) continue;
    const half = Math.floor(Math.sqrt(R * R - y * y));
    box(cx - half, row, half * 2 + 1, 1, y > -5 && (y + 4) % 4 === 0 ? [120, 26, 112] : mix([255, 225, 90], [255, 60, 130], (y + R) / (2 * R)));
  }
  for (let x = 0; x < W; x++) {
    const d = Math.abs(x - cx) / cx;
    const peak = Math.max(0, d - 0.28) * 17 * (0.75 + 0.25 * Math.sin(x / 4)) + (d > 0.28 ? Math.abs(Math.sin(x / 7)) * 4 : 0);
    box(x, horizon - Math.floor(peak), 1, Math.floor(peak), [38, 16, 66]);
  }
  box(0, horizon, W, H - horizon, [18, 7, 38]);
  const line = [225, 50, 180];
  for (let y = horizon; y < H; y++) {
    const depth = (y - horizon + 1) / (H - horizon);
    for (let k = -14; k <= 14; k++) if (Math.abs(k) > 1) dot(cx + k * (3 + depth * 17), y, scale(line, 0.3 + depth * 0.6));
    const road = 4 + depth * 24;
    box(cx - road, y, road * 2, 1, [26, 22, 40]);
    if ((1 / depth * 2.4 + now / 260) % 2 < 1) box(cx, y, depth > 0.6 ? 2 : 1, 1, [250, 220, 120]);
  }
  for (let k = 0; k < 7; k++) {
    const z = (k + (now / 700) % 1) / 7, y = horizon + z * z * (H - horizon);
    const road = 4 + (y - horizon + 1) / (H - horizon) * 24;
    box(0, y, cx - road, 1, scale(line, 0.3 + z * 0.6));
    box(cx + road, y, W, 1, scale(line, 0.3 + z * 0.6));
  }
  sprite(CAR, cx - 8 + Math.round(Math.sin(now / 2300) * 5), H - 11 + (Math.floor(now / 170) % 2 ? 0 : -0.5), CAR_INK);
  clockText(now);
}

const CAT = [
  '..O....O..................',
  '..OO..OO......OOOOOO......',
  '..OOOOOO....OODOODOOOO....',
  '.OOODDOOO..OOODOODOODOOO..',
  '.OKKOOKKOOOOOODOODOODOOO..',
  '.OOOPPOOOOOOOODOODOOOOOOO.',
  '.WWWWWWWOOOOOOOOOOOOOOOOO.',
  '..WWWWWOOOOOOOOOOOOOOOOOO.',
  '...WWWWWWOOOOOOOOOOOOOOOO.',
];
const CAT_INK = { O: [240, 150, 60], D: [185, 95, 35], K: [135, 65, 30], P: [255, 130, 140], W: [255, 238, 215] };
let room;

function drawCat(now) {
  room = sized(room, () => ({
    stars: starfield(400, H),
    drops: Array.from({ length: 40 }, () => [Math.random() * W, Math.random() * H, 0.5 + Math.random() * 0.4]),
  }));
  const wx = (W >> 1) - 5, wy = oy + 4, ww = 62, wh = 31, sill = wy + wh + 11;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const lamp = Math.max(0, 1 - Math.hypot(x - ox - 20, y - oy - 26) / 50);
    dot(x, y, mix(y > sill ? [58, 34, 28] : [38, 30, 52], [225, 145, 75], lamp * 0.55));
  }
  box(wx - 2, wy - 2, ww + 4, wh + 4, [120, 78, 52]);
  for (let y = 0; y < wh; y++) box(wx, wy + y, ww, 1, mix([10, 16, 52], [48, 58, 112], y / wh));
  const inside = (x, y) => x >= wx && x < wx + ww && y >= wy && y < wy + wh;
  if (rainy()) for (const d of room.drops) {
    d[1] = (d[1] + d[2]) % H;
    if (inside(d[0], d[1])) box(d[0], d[1], 1, 2, [120, 165, 225]);
  } else {
    drawStars(room.stars.filter(([x, y]) => inside(x, y)).slice(0, 24), now);
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y < 28) dot(wx + ww - 12 + x, wy + 9 + y, [245, 238, 205]);
  }
  box(wx + (ww >> 1) - 1, wy, 2, wh, [120, 78, 52]);
  box(0, sill, W, 3, [135, 88, 58]);
  box(0, sill + 3, W, 1, [80, 50, 36]);

  box(ox + 19, sill - 13, 2, 13, [90, 70, 60]);
  for (let i = 0; i < 9; i++) box(ox + 16 - (i >> 1), sill - 22 + i, 8 + (i >> 1) * 2, 1, [255, 215, 130]);
  box(ox + 15, sill - 1, 10, 1, [90, 70, 60]);

  const cx = wx + 14, breath = Math.sin(now / 1300) > 0 ? 1 : 0;
  sprite(CAT.slice(0, 5), cx, sill - 9 - breath, CAT_INK);
  if (breath) sprite([CAT[4]], cx, sill - 5, CAT_INK);
  sprite(CAT.slice(5), cx, sill - 4, CAT_INK);
  const flick = now % 7000 < 700 ? Math.floor(now / 170) % 2 : 0;
  box(cx + 24, sill - 2, 5, 2, CAT_INK.O);
  box(cx + 28, sill - 4 - flick, 2, 3 + flick, CAT_INK.D);
  for (let i = 0; i < 3; i++) {
    const t = (now / 3600 + i / 3) % 1;
    const x = cx - 1 - t * 8 + Math.sin(t * 9) * 1.5, y = sill - 11 - t * 18;
    sprite(t < 0.5 ? ['ZZZZ', '..Z.', '.Z..', 'ZZZZ'] : ['ZZZZZ', '...Z.', '..Z..', '.Z...', 'ZZZZZ'], x, y, { Z: scale(WHITE, 1 - t * 0.6) });
  }
  clockText(now);
}

function drawTable(now, t) {
  if (!table.length) {
    centre(oy + 24, 'LOADING TABLE', GREY);
    return;
  }
  const pages = Math.ceil(table.length / 5);
  const first = Math.floor(table.findIndex(r => r.id === TEAM) / 5);
  const page = (Math.max(0, first) + Math.floor(t / 7000)) % pages;
  const right = (s, x, y, c) => text(ox + x - textWidth(s), y, s, c);
  text(ox + 20, oy + 1, 'TEAM', GREY);
  right('P', 72, oy + 1, GREY);
  right('GD', 98, oy + 1, GREY);
  right('PTS', 124, oy + 1, GREY);
  table.slice(page * 5, page * 5 + 5).forEach((r, i) => {
    const y = oy + 11 + i * 9, mine = r.id === TEAM;
    if (mine) box(ox, y - 1, VW, 9, [18, 56, 150]);
    if (r.zone) box(ox, y - 1, 2, 9, r.zone);
    const c = mine ? WHITE : [195, 200, 212];
    right(String(r.rank), 16, y, mine ? WHITE : GREY);
    text(ox + 20, y, r.abbr, c);
    right(String(r.played), 72, y, c);
    right((r.gd > 0 ? '+' : '') + r.gd, 98, y, c);
    right(String(r.points), 124, y, WHITE);
  });
}
