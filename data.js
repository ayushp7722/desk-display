const TEAM = '363', TEAM_COLOUR = '144992';
const SOCCER = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const MINUTE = 60000;

const settings = Object.assign(
  { city: '', lat: null, lon: null, theme: 'blue', h24: true, bright: 100, night: true, off: [] },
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
  const { current, daily } = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${settings.lat}&longitude=${settings.lon}&current=temperature_2m,weather_code,is_day&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`);
  weather = { temp: Math.round(current.temperature_2m), code: current.weather_code, day: !!current.is_day, sunrise: new Date(daily.sunrise[0]), sunset: new Date(daily.sunset[0]), high: Math.round(daily.temperature_2m_max[0]), low: Math.round(daily.temperature_2m_min[0]) };
}

function visible(hex) {
  const c = (hex || '999999').match(/../g).map(h => parseInt(h, 16));
  const peak = Math.max(...c);
  return peak < 40 ? [170, 170, 180] : scale(c, Math.max(1, 220 / peak));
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
    if (!before || before.state === 'post') continue;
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
    return {
      id: e.team.id,
      abbr: e.team.abbreviation,
      zone: e.note && visible(e.note.color.replace(/#/g, '')),
      rank: stat('rank'),
      played: stat('gamesPlayed'),
      gd: stat('pointDifferential'),
      points: stat('points'),
    };
  }).sort((a, b) => a.rank - b.rank);
}

function scoreInterval() {
  if (matches.some(m => m.state === 'in')) return 20000;
  const next = [...matches, fixture].filter(m => m?.state === 'pre').map(m => m.start - Date.now());
  return next.some(t => t < 10 * MINUTE) ? MINUTE : 10 * MINUTE;
}

function cards() {
  const mine = matches.filter(isTeam);
  if (fixture && !mine.some(m => m.id === fixture.id) && !mine.some(m => m.state === 'in')) mine.push(fixture);
  const live = mine.filter(m => m.state === 'in');
  if (live.length) return live;
  const order = { in: 0, pre: 1, post: 2 };
  return [...mine, ...matches.filter(m => !isTeam(m)).sort((a, b) => order[a.state] - order[b.state] || a.start - b.start)];
}

const crests = {};
const CREST = 24;

function crest(id) {
  if (!(id in crests)) {
    crests[id] = null;
    loadCrest(id, '500-dark').catch(() => loadCrest(id, '500')).catch(() => {});
  }
  return crests[id];
}

async function loadCrest(id, folder) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = `https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/${folder}/${id}.png&w=${CREST * 2}&h=${CREST * 2}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = c.height = CREST;
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, CREST, CREST);
  crests[id] = g.getImageData(0, 0, CREST, CREST).data;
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
  setInterval(tick, 5000);
  return () => tick(true);
}
