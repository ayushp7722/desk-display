function cloudShape(x, y, s, style) {
  rr(x - s * 0.5, y, s, s * 0.3, s * 0.15, style);
  circ(x - s * 0.16, y + s * 0.02, s * 0.24, style);
  circ(x + s * 0.17, y + s * 0.07, s * 0.18, style);
}

function wicon(kind, x, y, s, cloud = '#fff') {
  const part = kind === 'partly';
  if (kind === 'sun' || part) {
    const sx = part ? x + s * 0.17 : x, sy = part ? y - s * 0.13 : y, r = s * (part ? 0.19 : 0.25);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU;
      line([[sx + Math.cos(a) * r * 1.45, sy + Math.sin(a) * r * 1.45], [sx + Math.cos(a) * r * 1.85, sy + Math.sin(a) * r * 1.85]], s * 0.07, '#ffb703');
    }
    circ(sx, sy, r, '#ffb703');
  }
  if (kind === 'moon') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - s, y - s, s * 2, s * 2);
    ctx.arc(x + s * 0.16, y - s * 0.1, s * 0.27, 0, TAU, true);
    ctx.clip();
    circ(x, y, s * 0.36, '#ffe9a8');
    ctx.restore();
  }
  if (kind === 'fog') for (let i = 0; i < 3; i++) line([[x - s * (0.4 - i * 0.06), y - s * 0.22 + i * s * 0.22], [x + s * (0.4 - (2 - i) * 0.06), y - s * 0.22 + i * s * 0.22]], s * 0.09, cloud);
  if (kind === 'sun' || kind === 'moon' || kind === 'fog') return;
  const wet = !part && kind !== 'cloud', cy = wet ? y - s * 0.22 : y - s * 0.06;
  cloudShape(x - (part ? s * 0.06 : 0), cy, s * 0.86, cloud);
  for (let i = -1; wet && i <= 1; i++) {
    const px = x + i * s * 0.24, py = y + s * 0.26;
    if (kind === 'snow') circ(px, py + (i ? 0 : s * 0.1), s * 0.055, cloud);
    else if (kind === 'rain' || i) line([[px + s * 0.04, py - s * 0.07], [px - s * 0.04, py + s * 0.1]], s * 0.07, '#2f6bff');
    else {
      ctx.fillStyle = '#ffb703';
      ctx.beginPath();
      for (const [dx, dy] of [[0.06, -0.14], [-0.1, 0.06], [-0.01, 0.06], [-0.06, 0.24], [0.11, 0], [0.02, 0]]) ctx.lineTo(px + dx * s, py + dy * s);
      ctx.fill();
    }
  }
}

function badge(team, x, y, s) {
  const img = crest(team.id);
  if (img) return ctx.drawImage(img, x, y, s, s);
  circ(x + s / 2, y + s / 2, s * 0.42, rgb(team.colour));
  say(team.abbr, x + s / 2, y + s / 2, s * 0.26, P.dark, { align: 'center', font: DISPLAY });
}

const ordinal = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
const hourName = d => settings.h24 ? two(d.getHours()) : `${d.getHours() % 12 || 12}${d.getHours() < 12 ? 'am' : 'pm'}`;
const span = ms => ms >= 3600000 ? `${Math.floor(ms / 3600000)} h ${Math.floor(ms % 3600000 / MINUTE)} min` : `${Math.max(1, Math.round(ms / MINUTE))} min`;
