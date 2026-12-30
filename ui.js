const FIELDS = ['theme', 'bright', 'water', 'stretch', 'from', 'to'], TICKS = ['h24', 'night', 'cam', 'mic', 'sound'];
const SENSE_NOTE = { blocked: 'is blocked. Allow it in this site’s permissions, then tick it again.', failed: 'couldn’t start. Check the connection and try again.' };

$('bar').addEventListener('click', () => toggleBar(true));
$('prev').onclick = () => choose(neighbour(-1));
$('next').onclick = () => choose(neighbour(1));
$('auto').onclick = () => { since = Date.now(); setAuto(!auto); };
$('full').onclick = goFull;
$('full').hidden = matchMedia('(display-mode: fullscreen)').matches;
document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });
setAuto(auto);

SCENES.forEach((s, i) => {
  const tile = document.createElement('div'), open = document.createElement('button'), tick = document.createElement('input');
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
  $('scenes').append(tile);
});
$('screens').onclick = () => $('picker').showModal();
$('closePicker').onclick = () => $('picker').close();

for (const id of ['from', 'to']) {
  for (let h = 0; h < 24; h++) $(id).append(new Option(`${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`, h));
}

$('settings').onclick = () => {
  for (const id of ['city', ...FIELDS]) $(id).value = settings[id];
  for (const id of TICKS) $(id).checked = settings[id];
  $('cityStatus').textContent = '';
  $('senseStatus').textContent = [['Camera', senses.cam], ['Microphone', senses.mic]].filter(([, s]) => SENSE_NOTE[s]).map(([n, s]) => `${n} ${SENSE_NOTE[s]}`).join(' ');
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
  for (const id of FIELDS) settings[id] = id === 'theme' ? $(id).value : +$(id).value;
  for (const id of TICKS) settings[id] = $(id).checked;
  saveSettings();
  refreshWeather();
  settings.cam ? startCamera() : stopCamera();
  settings.mic ? startMic() : stopMic();
  $('panel').close();
};

function welcome(allow) {
  Object.assign(settings, { hello: true, cam: allow, mic: allow });
  saveSettings();
  $('hello').close();
  openSenses();
}
$('helloYes').onclick = () => welcome(true);
$('helloNo').onclick = () => welcome(false);
if (settings.hello) openSenses();
else $('hello').showModal();
