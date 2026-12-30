const SCENES = [
  { name: 'Home', draw: drawHome, seconds: 300, buddy: true },
  { name: 'Buddy', draw: drawFace, seconds: 120, buddy: true },
  { name: 'Float', draw: drawFloat, seconds: 60 },
  { name: 'Ollie', draw: drawOllie, seconds: 90, buddy: true },
  { name: 'Sky', draw: drawSky, seconds: 75 },
  { name: 'Flip', draw: drawFlip, seconds: 60 },
  { name: 'Aquarium', draw: drawReef, seconds: 75 },
  { name: 'Campfire', draw: drawFire, seconds: 75 },
  { name: 'Drive', draw: drawDrive, seconds: 75 },
  { name: 'Matchday', draw: drawMatch, seconds: 45, idle: () => !cards().some(m => Math.abs(m.start - Date.now()) < 864e5) },
];
const MATCH = SCENES.findIndex(s => s.name === 'Matchday');
const enabled = i => !settings.off.includes(SCENES[i].name);
const sceneCalled = name => SCENES.findIndex(s => s.name === name);

const $ = id => document.getElementById(id);
let current = 0, since = Date.now(), auto = localStorage.getItem('deskAuto') !== 'off', last = 0, barTimer, lock;

function show(i) {
  if (i < 0 || i === current) return;
  current = i;
  since = Date.now();
}

function neighbour(step, rotating) {
  let i = current;
  do i = (i + step + SCENES.length) % SCENES.length; while (i !== current && (!enabled(i) || rotating && SCENES[i].idle?.()));
  return i;
}

function setAuto(on) {
  auto = on;
  localStorage.setItem('deskAuto', on ? 'on' : 'off');
  $('auto').textContent = `Auto-rotate: ${on ? 'on' : 'off'}`;
}

function choose(i) {
  show(i);
  setAuto(false);
}

function brightness(now) {
  const night = settings.night && (now.getHours() >= 23 || now.getHours() < 7);
  return settings.bright / 100 * (night ? 0.35 : 1);
}

function dim(level) {
  ctx.globalAlpha = 1 - clamp(level);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = 1;
}

function loop(ts) {
  requestAnimationFrame(loop);
  const dt = ts - last, now = new Date();
  if (dt < (here() && active(now) ? 14 : 30)) return;
  last = ts;
  const step = Math.min(dt, 100);
  sense(+now, step);
  tend(now);
  moveBuddy(now, step);
  if (goal && now - goal.at > 8000) goal = null;
  if (auto) {
    if (teamLive() && MATCH >= 0 && enabled(MATCH)) show(MATCH);
    else if (now - since > SCENES[current].seconds * 1000) show(neighbour(1, true));
  }
  const scene = SCENES[current];
  zones = [];
  ctx.save();
  ctx.setTransform(view.u, 0, 0, view.u, view.x, view.y);
  scene.draw(now, Math.max(0, now - since), step);
  ctx.restore();
  ctx.save();
  ctx.setTransform(view.u, 0, 0, view.u, view.x, view.y);
  if (goal && isTeam(goal.match)) {
    zones = [];
    drawGoal(now);
  } else if (!scene.buddy) drawToast(now);
  ctx.restore();
  dim(brightness(now) * Math.min(1, (now - since) / 400));
}

function toggleBar(on) {
  $('bar').hidden = !on;
  clearTimeout(barTimer);
  if (on) barTimer = setTimeout(() => toggleBar(false), 5000);
}

async function goFull() {
  if (document.fullscreenElement) return document.exitFullscreen();
  await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  await screen.orientation?.lock?.('landscape').catch(() => {});
}

async function keepAwake() {
  if (document.hidden || !navigator.wakeLock || (lock && !lock.released)) return;
  lock = await navigator.wakeLock.request('screen').catch(() => null);
}

const refreshScores = poll(loadScores, scoreInterval);
const refreshFixture = poll(loadFixture, () => 30 * MINUTE);
poll(loadTable, () => 30 * MINUTE)();
const refreshWeather = poll(loadWeather, () => 15 * MINUTE);

let startX = 0;
canvas.addEventListener('pointerdown', e => {
  startX = e.clientX;
  keepAwake();
  audio?.resume().catch(() => {});
});
canvas.addEventListener('pointerup', e => {
  const dx = e.clientX - startX, dpr = devicePixelRatio || 1;
  if (Math.abs(dx) > 50) return choose(neighbour(dx < 0 ? 1 : -1));
  const x = (e.clientX * dpr - view.x) / view.u, y = (e.clientY * dpr - view.y) / view.u;
  const hit = zones.findLast(z => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h);
  if (hit) hit.tap();
  else toggleBar($('bar').hidden);
});
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowRight') choose(neighbour(1));
  if (e.key === 'ArrowLeft') choose(neighbour(-1));
});
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopCamera();
    stopMic();
    return;
  }
  keepAwake();
  care.stretch = Date.now();
  openSenses();
  refreshScores();
  refreshWeather();
});

for (const font of ['500 20px Fredoka', '600 20px Fredoka', '700 20px Fredoka', '400 20px Outfit', '500 20px Outfit', '600 20px Outfit', '700 20px Outfit']) document.fonts.load(font);
resize();
keepAwake();
refreshFixture().then(refreshScores);
refreshWeather();
setInterval(() => { if (!document.hidden && [senses.cam, senses.mic].includes('failed')) openSenses(); }, MINUTE);
tell(greeting(new Date()));
requestAnimationFrame(loop);
