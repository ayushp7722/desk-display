const SCENES = [
  { name: 'LED clock', group: 'Clocks', draw: drawClock, seconds: 45 },
  { name: 'Football', group: 'Football', draw: drawFootball, seconds: 40 },
  { name: 'Dial', group: 'Clocks', draw: drawDial, seconds: 60, smooth: true },
  { name: 'Dashboard', group: 'Clocks', draw: drawDashboard, seconds: 60, smooth: true },
  { name: 'City', group: 'Pixel art', draw: drawCity, seconds: 40 },
  { name: 'Flip clock', group: 'Clocks', draw: drawFlip, seconds: 60, smooth: true },
  { name: 'Classic', group: 'Clocks', draw: drawClassic, seconds: 60, smooth: true },
  { name: 'Aquarium', group: 'Pixel art', draw: drawAquarium, seconds: 45 },
  { name: 'Moon', group: 'Clocks', draw: drawMoon, seconds: 60, smooth: true },
  { name: 'League table', group: 'Football', draw: drawTable, seconds: 28 },
  { name: 'Float', group: 'Clocks', draw: drawFloat, seconds: 60, smooth: true },
  { name: 'Movement', group: 'Clocks', draw: drawMovement, seconds: 75, smooth: true },
  { name: 'Campfire', group: 'Pixel art', draw: drawCamp, seconds: 45 },
  { name: 'Daylight', group: 'Clocks', draw: drawDaylight, seconds: 60, smooth: true },
  { name: 'Chronograph', group: 'Clocks', draw: drawChrono, seconds: 75, smooth: true },
  { name: 'Sunset drive', group: 'Pixel art', draw: drawDrive, seconds: 45 },
  { name: 'Nixie tubes', group: 'Clocks', draw: drawNixie, seconds: 75, smooth: true },
  { name: 'Pong clock', group: 'Clocks', draw: drawPong, seconds: 45 },
  { name: 'Astronomical', group: 'Clocks', draw: drawAstro, seconds: 75, smooth: true },
  { name: 'Aurora', group: 'Clocks', draw: drawAurora, seconds: 60, smooth: true },
  { name: 'Orrery', group: 'Clocks', draw: drawOrrery, seconds: 75, smooth: true },
  { name: 'Sleepy cat', group: 'Pixel art', draw: drawCat, seconds: 45 },
  { name: 'Stardust', group: 'Clocks', draw: drawStardust, seconds: 75, smooth: true },
  { name: 'Big Ben', group: 'Clocks', draw: drawBigBen, seconds: 75, smooth: true },
];
const FOOTBALL = SCENES.findIndex(s => s.draw === drawFootball);
const enabled = i => !settings.off.includes(SCENES[i].name);

const $ = id => document.getElementById(id);
let current = 0, since = Date.now(), auto = localStorage.getItem('deskAuto') !== 'off', lastFrame = 0, barTimer, lock;

function show(i) {
  current = i;
  since = Date.now();
}

function neighbour(step) {
  let i = current;
  do i = (i + step + SCENES.length) % SCENES.length; while (i !== current && !enabled(i));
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

function loop(ts) {
  requestAnimationFrame(loop);
  if (ts - lastFrame < 32) return;
  lastFrame = ts;
  const now = new Date();
  if (auto) {
    if (teamLive() && enabled(FOOTBALL)) { if (current !== FOOTBALL) show(FOOTBALL); }
    else if (now - since > SCENES[current].seconds * 1000) show(neighbour(1));
  }
  const scene = SCENES[current];
  if (goal && now - goal.at > 8000) goal = null;
  const celebrate = goal && (current === FOOTBALL || isTeam(goal.match));
  if (scene.smooth && !celebrate) {
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    scene.draw(now, now - since);
    ctx.restore();
  } else {
    clear();
    if (celebrate) drawGoal();
    else scene.draw(now, now - since);
    present();
  }
  dim(brightness(now) * (celebrate ? 1 : Math.min(1, (now - since) / 500)));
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
poll(loadTable, () => matches.some(m => m.state === 'in') ? 5 * MINUTE : 30 * MINUTE)();
const refreshWeather = poll(loadWeather, () => 15 * MINUTE);

let startX = 0;
canvas.addEventListener('pointerdown', e => { startX = e.clientX; keepAwake(); });
canvas.addEventListener('pointerup', e => {
  const dx = e.clientX - startX;
  if (Math.abs(dx) > 50) choose(neighbour(dx < 0 ? 1 : -1));
  else toggleBar($('bar').hidden);
});
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowRight') choose(neighbour(1));
  if (e.key === 'ArrowLeft') choose(neighbour(-1));
});
$('bar').addEventListener('click', () => toggleBar(true));
$('prev').onclick = () => choose(neighbour(-1));
$('next').onclick = () => choose(neighbour(1));
$('auto').onclick = () => { since = Date.now(); setAuto(!auto); };
$('full').onclick = goFull;
$('full').hidden = matchMedia('(display-mode: fullscreen)').matches;
document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });

for (const group of new Set(SCENES.map(s => s.group))) {
  const heading = document.createElement('h2');
  heading.textContent = group;
  const grid = document.createElement('div');
  grid.className = 'grid';
  SCENES.forEach((s, i) => {
    if (s.group !== group) return;
    const tile = document.createElement('div');
    const open = document.createElement('button');
    const tick = document.createElement('input');
    open.textContent = s.name;
    open.onclick = () => { choose(i); $('picker').close(); };
    tick.type = 'checkbox';
    tick.checked = enabled(i);
    tick.setAttribute('aria-label', `Include ${s.name} in rotation`);
    tick.onchange = () => {
      settings.off = tick.checked ? settings.off.filter(n => n !== s.name) : [...settings.off, s.name];
      saveSettings();
    };
    tile.append(open, tick);
    grid.append(tile);
  });
  $('scenes').append(heading, grid);
}
$('screens').onclick = () => $('picker').showModal();
$('closePicker').onclick = () => $('picker').close();

$('settings').onclick = () => {
  for (const id of ['city', 'theme', 'bright']) $(id).value = settings[id];
  for (const id of ['h24', 'night']) $(id).checked = settings[id];
  $('cityStatus').textContent = '';
  $('panel').showModal();
};
$('save').onclick = async e => {
  e.preventDefault();
  const name = $('city').value.trim();
  if (name !== settings.city) {
    let place = null;
    try {
      place = name ? await findCity(name) : null;
    } catch {
      $('cityStatus').textContent = "Couldn't look up the city. Check the connection and try again.";
      return;
    }
    if (name && !place) {
      $('cityStatus').textContent = `No city called "${name}" found. Check the spelling.`;
      return;
    }
    Object.assign(settings, { city: place?.name ?? '', lat: place?.latitude ?? null, lon: place?.longitude ?? null });
  }
  Object.assign(settings, { theme: $('theme').value, bright: +$('bright').value, h24: $('h24').checked, night: $('night').checked });
  saveSettings();
  refreshWeather();
  $('panel').close();
};

addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  keepAwake();
  refreshScores();
  refreshWeather();
});

resize();
setAuto(auto);
keepAwake();
refreshFixture().then(refreshScores);
refreshWeather();
requestAnimationFrame(loop);
