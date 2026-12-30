const GLASSES = 8, FOCUS = 25 * MINUTE;
const care = Object.assign({ day: '', glasses: 0, water: Date.now(), stretch: Date.now() }, JSON.parse(localStorage.getItem('deskCare') || '{}'));
const saveCare = () => localStorage.setItem('deskCare', JSON.stringify(care));
care.stretch = Date.now();
let nudge = null, said = null, focus = null, splash = 0, told = null, wasHere = true;

function active(now) {
  const h = now.getHours(), { from, to } = settings;
  return from < to ? h >= from && h < to : from > to ? h >= from || h < to : true;
}
const sitting = now => senses.cam === 'on' ? senses.sat : now - care.stretch;

function tell(text, ms = 7000) {
  said = { text, until: Date.now() + ms };
}

function ask(kind, text) {
  nudge = { kind, text, at: Date.now() };
  chime();
}

function greeting(now) {
  const h = now.getHours();
  return h < 5 ? 'Up late?' : h < 12 ? 'Good morning!' : h < 17 ? 'Good afternoon!' : h < 22 ? 'Good evening!' : 'Getting late!';
}

function drink() {
  care.glasses++;
  care.water = splash = Date.now();
  if (nudge?.kind === 'water') nudge = null;
  saveCare();
  tell(care.glasses >= GLASSES ? `${care.glasses} glasses. Goal reached!` : care.glasses === 1 ? 'Nice! First glass today' : `Nice! ${care.glasses} glasses today`, 5000);
}

function stretched(text = 'Nice stretch!') {
  care.stretch = Date.now();
  senses.sat = 0;
  if (nudge?.kind === 'stretch') nudge = null;
  saveCare();
  tell(text, 5000);
}

function answer() {
  if (!nudge) return;
  if (nudge.kind === 'water') drink();
  else if (nudge.kind === 'stretch') stretched();
  else nudge = null;
}

function toggleFocus() {
  focus = focus ? null : { end: Date.now() + FOCUS };
  tell(focus ? 'Focus time. You got this!' : 'Focus stopped', 4000);
}

function snooze(kind) {
  const back = senses.cam === 'on' ? (settings[kind] - 20) * MINUTE : 0;
  care[kind] = Date.now() - back;
  if (kind === 'stretch') senses.sat = back;
}

function tend(now) {
  const key = now.toDateString();
  if (care.day !== key) {
    Object.assign(care, { day: key, glasses: 0 });
    saveCare();
  }
  if (said && now > said.until) said = null;
  if (focus && now > focus.end) {
    focus = null;
    ask('focus', 'Focus done! Take five');
  }
  const present = here();
  if (present && !wasHere && senses.cam === 'on' && now - senses.left > 20 * MINUTE) tell(`${greeting(now)} Welcome back`);
  wasHere = present;

  if (fixture && fixture.id !== told && fixture.start - now < 15 * MINUTE && fixture.start > now) {
    told = fixture.id;
    tell(`Chelsea kick off ${countdown(fixture, now)}`, MINUTE);
    if (active(now)) chime([523, 659, 784]);
  }

  if (nudge) {
    const gone = senses.cam === 'on' && !senses.present && now - senses.left > 30000;
    if (nudge.kind === 'stretch' && gone) stretched('You moved. Nice!');
    else if (now - nudge.at > 10 * MINUTE) {
      if (nudge.kind !== 'focus') snooze(nudge.kind);
      nudge = null;
    }
    return;
  }
  if (!active(now) || senses.cam === 'on') care.stretch = +now;
  if (!active(now) || !present) return;
  if (settings.water && now - care.water > settings.water * MINUTE) ask('water', 'Water time! Tap me when you’ve had a glass');
  else if (settings.stretch && sitting(now) > settings.stretch * MINUTE) ask('stretch', `${Math.round(sitting(now) / MINUTE)} min sitting. Stand up and stretch!`);
}

function speech() {
  return nudge ? { text: nudge.text, tap: answer } : said ? { text: said.text } : null;
}

function notes(now) {
  const out = [];
  const wet = weather?.hours.find(h => h.rain >= 60);
  if (wet) out.push(`Rain likely around ${time(wet.at)}`);
  if (weather) out.push(now < weather.sunrise ? `Sunrise at ${time(weather.sunrise)}` : now < weather.sunset ? `Sunset at ${time(weather.sunset)}` : `High of ${weather.high}° today`);
  if (fixture) {
    const them = fixture.home.id === TEAM ? fixture.away.name : fixture.home.name;
    out.push(`${them} ${kickoff(fixture, now).toLowerCase()} at ${time(fixture.start)}`);
  }
  if (settings.water) out.push(care.glasses ? `${care.glasses} of ${GLASSES} glasses today` : 'No water yet today');
  if (senses.cam === 'on' && senses.sat > 5 * MINUTE) out.push(`You’ve been here ${Math.round(senses.sat / MINUTE)} min`);
  return out;
}
