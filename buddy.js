const PAIR = { blue: ['#4a86ff', '#ffd23f'], amber: ['#ffc23c', '#3558e8'], green: ['#45d6ac', '#ffb3d6'], red: ['#ff6b5e', '#ffe9c7'], white: ['#fff4e0', '#4a7cf5'] };
const FACE = {
  happy: { open: 1, smile: 0.7 },
  party: { joy: 1, smile: 1, gape: 0.9, brow: 0.5 },
  groove: { joy: 1, smile: 0.9, brow: 0.3 },
  sad: { open: 0.85, smile: -0.7, brow: 0.4, worry: 1 },
  shock: { open: 1.35, gape: 1, brow: 1 },
  thirsty: { open: 0.95, smile: -0.15, gape: 0.5, brow: 0.3, worry: 0.8 },
  alert: { open: 1.15, smile: 0.5, gape: 0.3, brow: 0.5 },
  focus: { open: 0.7, smile: 0.25, brow: -0.9 },
  curious: { open: 1.25, smile: 0.4, gape: 0.18, brow: 0.8 },
  sleepy: { open: 0.38, smile: 0.2 },
  asleep: { smile: 0.25 },
};
const FEATURES = ['open', 'smile', 'gape', 'brow', 'joy', 'worry'];
const CONFETTI = [P.sun, P.coral, P.mint, P.pink, P.sky];
const bud = { mood: 'happy', at: 0, open: 1, smile: 0.7, gape: 0, brow: 0, joy: 0, worry: 0, blink: 0, next: 0 };
const pair = () => PAIR[settings.theme] || PAIR.blue;

function feel(now) {
  if (goal && now - goal.at < 8000 && isTeam(goal.match)) return goal.side.id === TEAM ? 'party' : 'sad';
  if (now - senses.loudAt < 1300) return 'shock';
  if (nudge) return nudge.kind === 'water' ? 'thirsty' : 'alert';
  const away = senses.cam === 'on' && !senses.present;
  if (away ? now - senses.left > 2 * MINUTE : senses.cam !== 'on' && !active(now)) return 'asleep';
  if (said) return 'alert';
  if (!active(now) && senses.groove < 0.2) return 'sleepy';
  if (focus) return 'focus';
  if (senses.groove > 0.32) return 'groove';
  return senses.present && senses.face.size > 0.5 ? 'curious' : 'happy';
}

function moveBuddy(now, dt) {
  const t = +now, mood = feel(now), k = 1 - Math.exp(-dt / 110);
  if (mood !== bud.mood) Object.assign(bud, { mood, at: t });
  for (const key of FEATURES) bud[key] += ((FACE[mood][key] ?? 0) - bud[key]) * k;
  if (t > bud.next) Object.assign(bud, { blink: t, next: t + 1800 + Math.random() * 4200 });
}

function drop(x, y, s, style) {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.bezierCurveTo(x + s * 0.9, y - s * 0.1, x + s * 0.75, y + s * 0.75, x, y + s * 0.75);
  ctx.bezierCurveTo(x - s * 0.75, y + s * 0.75, x - s * 0.9, y - s * 0.1, x, y - s);
  ctx.fill();
}

function arc(x0, y0, cx, cy, x1, y1, width, style) {
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

function drawBuddy(cx, cy, r, now, tone = toRgb(P.paper)) {
  const t = +now, m = bud.mood, age = t - bud.at, body = pair()[0], ink = P.dark;
  const shade = rgb(blend(body, P.dark, 0.28));
  const breath = Math.sin(t / (m === 'asleep' ? 1600 : 950));
  let hop = 0, lean = 0, arms = 0;
  if (m === 'party') { hop = Math.abs(Math.sin(t / 170)) * 0.22; arms = 1; }
  else if (m === 'groove') { hop = Math.abs(Math.sin(t / 230)) * 0.06; lean = Math.sin(t / 460) * 0.08; arms = 0.6; }
  else if (m === 'shock') { hop = Math.sin(clamp(age / 420) * Math.PI) * 0.2; arms = 1; }
  else if (m === 'curious') lean = 0.07;
  else if (m === 'thirsty' || m === 'alert') { hop = Math.abs(Math.sin(t / 300)) * (age < 2500 ? 0.07 : 0.015); arms = m === 'alert' ? 0.5 : 0; }
  const sx = 1 + breath * 0.015 + senses.level * 0.03, sy = 0.93 - breath * 0.015;

  oval(cx, cy + r * 0.95, r * (0.82 - hop * 1.2), r * 0.085, 'rgba(8,10,30,.18)');
  ctx.save();
  ctx.translate(cx, cy - hop * r);
  ctx.rotate(lean);
  for (const s of [-1, 1]) {
    oval(s * r * 0.42, r * 0.9 + hop * r * 0.35, r * 0.2, r * 0.1, shade);
    oval(s * r * (0.96 + arms * 0.08), r * (0.22 - arms * 0.5), r * 0.1, r * 0.2, shade, s * (0.45 + arms * 1.5));
  }

  const dry = settings.water ? clamp((t - care.water) / (settings.water * MINUTE)) : 0;
  const wilt = m === 'asleep' ? 0.5 : dry * 0.75, perk = clamp(1 - (t - splash) / 900);
  const tx = r * (0.06 + wilt * 0.3), ty = -r * (sy + 0.3 - wilt * 0.2 + perk * 0.1), leaf = r * 0.15;
  arc(0, -r * sy + r * 0.06, 0, ty, tx, ty, r * 0.05, '#2f9e62');
  for (const [a, c] of [[Math.PI + 0.5 - wilt * 1.1, '#3ecf7c'], [-0.5 + wilt * 1.1, '#34b96c']]) {
    oval(tx + Math.cos(a) * leaf, ty + Math.sin(a) * leaf, leaf, leaf * 0.52, c, a);
  }
  if (perk) drop(tx, ty - r * (0.2 + perk * 0.6), r * 0.08, P.sky);

  oval(0, 0, r * sx, r * sy, body);
  oval(-r * 0.4, -r * 0.5, r * 0.3, r * 0.15, 'rgba(255,255,255,.2)', -0.6);

  const fx = senses.look.x * r * 0.07, fy = senses.look.y * r * 0.045 - r * 0.06;
  const lidT = t - bud.blink, lid = lidT >= 0 && lidT < 160 ? Math.abs(Math.cos(lidT / 160 * Math.PI)) : 1;
  const open = Math.max(0, bud.open) * lid, wide = r * 0.2, tall = r * 0.25;
  for (const s of [-1, 1]) {
    const ex = fx + s * r * 0.36, ey = fy - r * 0.08;
    oval(fx + s * r * 0.62, fy + r * 0.2, r * 0.13, r * 0.08, rgb(P.coral, 0.45));
    if (Math.abs(bud.brow) > 0.12) {
      const by = ey - r * (0.38 + Math.max(0, bud.brow) * 0.08), a = s * (Math.min(0, bud.brow) * 0.35 + bud.worry * 0.36), l = r * 0.13;
      line([[ex - Math.cos(a) * l, by - Math.sin(a) * l], [ex + Math.cos(a) * l, by + Math.sin(a) * l]], r * 0.05, rgb(ink, clamp(Math.abs(bud.brow) * 1.5)));
    }
    if (bud.joy > 0.5 || open < 0.14) {
      const up = bud.joy > 0.5 ? -1 : 1;
      arc(ex - wide * 0.8, ey - up * tall * 0.15, ex, ey + up * tall * 0.6, ex + wide * 0.8, ey - up * tall * 0.15, r * 0.055, ink);
      continue;
    }
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, ey, wide, tall * Math.min(open, 1.4), 0, 0, TAU);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.clip();
    const big = r * (m === 'shock' ? 0.095 : m === 'curious' || m === 'thirsty' ? 0.155 : 0.135);
    const px = ex + senses.look.x * wide * 0.42, py = ey + senses.look.y * tall * 0.38;
    circ(px, py, big, ink);
    circ(px - big * 0.35, py - big * 0.4, big * 0.32, '#fff');
    circ(px + big * 0.3, py + big * 0.35, big * 0.14, 'rgba(255,255,255,.7)');
    ctx.restore();
  }

  const my = fy + r * 0.3;
  if (bud.gape > 0.12) {
    const grin = bud.smile > 0.6, pant = m === 'thirsty' ? Math.sin(t / 170) * 0.12 : 0;
    const mw = r * (0.12 + 0.05 * Math.max(0, bud.smile)), mh = r * (0.2 * bud.gape + pant * 0.1 + senses.level * 0.03);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(fx, grin ? my - mh * 0.3 : my + mh * 0.3, grin ? mw * 1.7 : mw, grin ? mh * 1.5 : mh, 0, 0, grin ? Math.PI : TAU);
    ctx.closePath();
    ctx.fillStyle = '#3b1530';
    ctx.fill();
    ctx.clip();
    oval(fx, my + mh * 1.15, mw * 0.9, mh * 0.7 * clamp((bud.gape - 0.3) / 0.3), P.coral);
    ctx.restore();
  } else {
    const bend = bud.smile * r * 0.13;
    arc(fx - r * 0.16, my - bend * 0.3, fx, my + bend, fx + r * 0.16, my - bend * 0.3, r * 0.05, ink);
  }

  if (m === 'thirsty') drop(fx + r * 0.66, fy - r * (0.5 - (t / 1400 % 1) * 0.3), r * 0.07, P.sky);
  if (m === 'shock') for (const a of [-0.5, 0, 0.5]) line([[Math.sin(a) * r * 1.12, -Math.cos(a) * r * 1.12], [Math.sin(a) * r * 1.28, -Math.cos(a) * r * 1.28]], r * 0.04, rgb(tone));
  if (m === 'party') for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU + t / 900, d = r * (1.2 + 0.22 * Math.sin(t / 210 + i * 2));
    circ(Math.cos(a) * d, Math.sin(a) * d * 0.9, r * 0.045, CONFETTI[i % 5]);
  }
  if (m === 'asleep' || m === 'groove') for (let i = 0; i < 3; i++) {
    const p = (t / (m === 'asleep' ? 3200 : 1900) + i / 3) % 1, side = m === 'asleep' ? 1 : i % 2 ? 1 : -1;
    say(m === 'asleep' ? 'z' : '♪', side * r * (0.8 + p * 0.45), -r * (0.7 + p * 0.75), r * (0.16 + p * 0.14), rgb(tone, 1 - p), { font: DISPLAY, align: 'center' });
  }
  ctx.restore();
}
