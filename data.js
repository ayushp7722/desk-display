const TEAM = '363', TEAM_COLOUR = '144992';
const SOCCER = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const MINUTE = 60000;

const settings = Object.assign(
  { city: '', lat: null, lon: null, theme: 'blue', h24: true, bright: 100, night: true, off: [],
    cam: false, mic: false, sound: true, water: 120, stretch: 50, from: 9, to: 23, hello: false },
  JSON.parse(localStorage.getItem('desk') || '{}'));
const saveSettings = () => localStorage.setItem('desk', JSON.stringify(settings));

let weather = null, matches = [], fixture = null, table = [], goal = null, scoresAt = 0;

async function getJSON(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

async function findCity(name) {
  const { results } = await getJSON('https://geocoding-api.open-meteo.com/v1/search?count=1&name=' + encodeURIComponent(name));
  return results?.[0];
}

async function loadWeather() {
  if (settings.lat === null) { weather = null; return; }
  const { current, daily, hourly } = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${settings.lat}&longitude=${settings.lon}&current=temperature_2m,weather_code,is_day,cloud_cover&hourly=temperature_2m,weather_code,precipitation_probability&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=2&forecast_hours=7`);
  weather = {
    temp: Math.round(current.temperature_2m), code: current.weather_code, day: !!current.is_day, cloud: current.cloud_cover / 100,
    sunrise: new Date(daily.sunrise[0]), sunset: new Date(daily.sunset[0]),
    high: Math.round(daily.temperature_2m_max[0]), low: Math.round(daily.temperature_2m_min[0]),
    hours: hourly.time.map((t, i) => ({ at: new Date(t), temp: Math.round(hourly.temperature_2m[i]), code: hourly.weather_code[i], rain: hourly.precipitation_probability[i] ?? 0 })).slice(1),
  };
}

function skyKind(code, day) {
  if (code <= 1) return day ? 'sun' : 'moon';
  if (code === 2) return day ? 'partly' : 'cloud';
  if (code === 3) return 'cloud';
  if (code <= 48) return 'fog';
  if (code >= 95) return 'storm';
  if (code >= 71 && code <= 77 || code === 85 || code === 86) return 'snow';
  return 'rain';
}
const SKY_WORD = { sun: 'Clear', moon: 'Clear night', partly: 'Partly cloudy', cloud: 'Cloudy', fog: 'Foggy', rain: 'Rain', snow: 'Snow', storm: 'Thunderstorm' };
const skyNow = () => weather ? skyKind(weather.code, weather.day) : null;

function visible(hex) {
  const c = toRgb(hex || '999999');
  const peak = Math.max(...c);
  return peak < 40 ? [170, 170, 180] : c.map(v => Math.min(255, v * Math.max(1, 220 / peak)));
}

function parseMatch(e) {
  const c = e.competitions[0];
  const status = c.status || e.status;
  const side = where => {
    const t = c.competitors.find(x => x.homeAway === where);
    return {
      id: t.team.id,
      abbr: t.team.abbreviation,
      name: t.team.shortDisplayName || t.team.displayName,
      colour: visible(t.team.color || (t.team.id === TEAM && TEAM_COLOUR)),
      kit: toRgb(t.team.color || (t.team.id === TEAM ? TEAM_COLOUR : '3a4066')),
      alt: toRgb(t.team.alternateColor || 'e8ebf5'),
      score: +(t.score?.displayValue ?? t.score ?? 0),
    };
  };
  return {
    id: e.id,
    start: new Date(e.date),
    state: status.type.state,
    clock: status.type.shortDetail,
    league: e.league?.abbreviation || 'Premier League',
    home: side('home'),
    away: side('away'),
    goals: (c.details || []).filter(d => d.scoringPlay && !d.shootout).map(d => ({
      team: d.team.id,
      text: `${d.athletesInvolved?.[0]?.shortName || 'Goal'} ${d.clock.displayValue}${d.ownGoal ? ' (OG)' : d.penaltyKick ? ' (P)' : ''}`,
    })),
  };
}

const isTeam = m => m.home.id === TEAM || m.away.id === TEAM;
const teamLive = () => matches.some(m => isTeam(m) && m.state === 'in');

async function loadFixture() {
  const { events } = await getJSON(`${SOCCER}/all/teams/${TEAM}/schedule?fixture=true`);
  fixture = events.map(parseMatch).filter(m => m.state !== 'post').sort((a, b) => a.start - b.start)[0] || null;
}

async function loadScores() {
  const list = (await getJSON(`${SOCCER}/eng.1/scoreboard`)).events.map(parseMatch);
  const cupTie = fixture && !list.some(m => m.id === fixture.id) && fixture.start - Date.now() < 15 * MINUTE;
  if (cupTie) {
    const { events } = await getJSON(`${SOCCER}/all/scoreboard`);
    const e = events.find(x => x.id === fixture.id);
    if (e) list.push({ ...parseMatch(e), league: fixture.league });
  }
  for (const m of list) {
    const before = matches.find(x => x.id === m.id);
    if (!before || before.state === 'post' || !isTeam(m) || Date.now() - scoresAt > 2 * MINUTE) continue;
    for (const s of ['home', 'away']) {
      if (m[s].score > before[s].score) goal = { match: m, side: m[s], at: Date.now() };
    }
  }
  matches = list;
  scoresAt = Date.now();
}

async function loadTable() {
  const { children } = await getJSON('https://site.api.espn.com/apis/v2/sports/soccer/eng.1/standings');
  table = children[0].standings.entries.map(e => {
    const stat = name => e.stats.find(s => s.name === name).value;
    return { id: e.team.id, rank: stat('rank'), points: stat('points') };
  });
}

function scoreInterval() {
  const next = [...matches, fixture].filter(Boolean), soon = (m, mins) => m.state === 'pre' && m.start - Date.now() < mins * MINUTE;
  if (next.some(m => isTeam(m) && (m.state === 'in' || soon(m, 3)))) return 5000;
  return next.some(m => m.state === 'in' || soon(m, 15)) ? MINUTE : 10 * MINUTE;
}

function cards() {
  const mine = matches.filter(isTeam);
  if (fixture && !mine.some(m => m.id === fixture.id) && !mine.some(m => m.state === 'in')) mine.push(fixture);
  const live = mine.filter(m => m.state === 'in');
  if (live.length) return live;
  const order = { in: 0, pre: 1, post: 2 };
  return [...mine, ...matches.filter(m => !isTeam(m)).sort((a, b) => order[a.state] - order[b.state] || a.start - b.start)];
}

const daysUntil = (d, now) => Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5);

function kickoff(m, now) {
  const days = daysUntil(m.start, now);
  return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : m.start.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function countdown(m, now) {
  const mins = Math.ceil((m.start - now) / MINUTE);
  if (mins <= 0) return 'Kick-off';
  if (mins < 60) return `in ${mins} min`;
  if (mins < 1440) return `in ${Math.floor(mins / 60)} h ${mins % 60} min`;
  return `in ${plural(daysUntil(m.start, now), 'day')}`;
}

const crests = {};
const logo = (id, folder) => `https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/${folder}/${id}.png&w=240&h=240`;

function crest(id) {
  if (!(id in crests)) {
    const img = crests[id] = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => { if (!img.src.includes('/500/')) img.src = logo(id, '500'); };
    img.src = logo(id, '500-dark');
  }
  return crests[id].naturalWidth ? crests[id] : null;
}

function poll(task, interval) {
  let last = -Infinity, busy = false;
  const tick = async force => {
    if (busy || document.hidden || (!force && Date.now() - last < interval())) return;
    busy = true;
    last = Date.now();
    try { await task(); } catch (e) { console.warn(task.name, e); last = Date.now() - interval() + 20000; }
    busy = false;
  };
  setInterval(tick, 2500);
  return () => tick(true);
}
