import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export const leagues = {
  hcssf: 'HC SSF Conquerors of Wraeclast',
  softcore: 'Conquerors of Wraeclast'
};
const dir = new URL('../site/data/', import.meta.url);
export function snapshot(entries, at = new Date().toISOString()) {
  if (!Array.isArray(entries) || !entries.length) throw new Error('Ladder sem entradas');
  // Keep enough candidates for both level filters even when the first 40 are level 100.
  const ordered = entries.slice().sort((a,b) => a.rank - b.rank);
  const candidates = new Map();
  for (const e of [...ordered.slice(0,40),
    ...ordered.filter(e => e.character?.level >= 100).slice(0,40),
    ...ordered.filter(e => e.character?.level < 100).slice(0,40),
    ...ordered.filter(e => !e.dead && e.character?.level >= 100).slice(0,40),
    ...ordered.filter(e => !e.dead && e.character?.level < 100).slice(0,40)]) candidates.set(e.rank,e);
  const racers = [...candidates.values()].sort((a,b) => a.rank - b.rank).map(e => ({
    rank: e.rank, id: e.character?.id || e.character?.name,
    name: e.character?.name, class: e.character?.class || 'Exile',
    level: e.character?.level, xp: e.character?.experience,
    dead: !!e.dead, sacrificed: !!e.sacrificed, account: e.account?.name || '',
    twitch: /^[a-zA-Z0-9_]{1,25}$/.test(e.account?.twitch?.name || '') ? e.account.twitch.name : ''
  }));
  if (racers.some(r => !r.id || !r.name || !Number.isInteger(r.rank) ||
    !Number.isInteger(r.level) || r.level < 1 || r.level > 100 ||
    !Number.isFinite(r.xp) || r.xp < 0)) throw new Error('Ladder inválida');
  return { at, racers };
}
export async function collect(id, league) {
  const file = new URL(id + '.json', dir);
  let data = { league, snapshots: [] };
  try {
    data = JSON.parse(await readFile(file, 'utf8'));
    if (data.league !== league || !Array.isArray(data.snapshots)) throw new Error('Histórico inválido');
  } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const response = await fetch('https://pathofexile2.com/internal-api/content/game-ladder/id/' +
    encodeURIComponent(league), {
    headers: { Accept: 'application/json', 'User-Agent': 'WraeclastRaceMonitor/3.0' },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const current = snapshot((await response.json())?.context?.ladder?.entries);
  const last = data.snapshots.at(-1);
  if (last && Date.parse(current.at) - Date.parse(last.at) < 480000) data.snapshots.pop();
  data.snapshots.push(current);
  // Retain up to seven days of ten-minute samples.
  data.snapshots = data.snapshots.filter(s => Date.parse(s.at) >= Date.now() - 7 * 86400000).slice(-1100);
  await mkdir(dir, { recursive: true });
  await writeFile(file, JSON.stringify(data) + '\n');
  console.log(id, current.racers.length, current.at);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const results = await Promise.allSettled(Object.entries(leagues).map(([id, league]) => collect(id, league)));
  results.forEach((r, i) => { if (r.status === 'rejected') console.error(Object.keys(leagues)[i], r.reason.message); });
  if (results.every(r => r.status === 'rejected')) process.exitCode = 1;
}
