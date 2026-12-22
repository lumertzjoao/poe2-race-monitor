import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const leagues = { hcssf: 'HC SSF Conquerors of Wraeclast', softcore: 'Conquerors of Wraeclast' };
const dataFile = new URL('../site/data/builds.json', import.meta.url);
const statusFile = new URL('../site/data/dps-status.json', import.meta.url);
export function valid(r, id, now = Date.now()) {
  if (!r || typeof r.character !== 'string' || !r.character.trim() || r.character.length > 100 ||
      typeof r.account !== 'string' || !r.account.trim() || r.account.length > 100 ||
      typeof r.skill !== 'string' || r.skill.length > 120 || !Number.isFinite(r.dps) ||
      r.dps < 0 || r.dps > 1e18 || !Number.isFinite(Date.parse(r.observedAt)) ||
      Date.parse(r.observedAt) > now + 300000 || (r.league && r.league !== id && r.league !== leagues[id])) return false;
  if (r.url) {
    try {
      const u = new URL(r.url);
      if (u.protocol !== 'https:' || u.hostname !== 'poe.ninja' || u.port || u.username || u.password ||
          !/^\/poe2\/(builds|profile)\//.test(u.pathname)) return false;
    } catch { return false; }
  }
  return true;
}
export function merge(previous, incoming, id) {
  const key = r => JSON.stringify([r.account.toLowerCase(), r.character.toLowerCase(), r.skill, r.observedAt]);
  const map = new Map((previous || []).filter(r => valid(r, id)).map(r => [key(r), r]));
  for (const r of incoming) {
    if (!valid(r, id)) continue;
    const record = { character: r.character.trim(), account: r.account.trim(), skill: r.skill,
      dps: r.dps, observedAt: new Date(r.observedAt).toISOString(),
      ...(r.url ? { url: r.url } : {}), source: 'Fonte autorizada' };
    map.set(key(record), record);
  }
  return [...map.values()].sort((a,b) => Date.parse(a.observedAt) - Date.parse(b.observedAt)).slice(-5000);
}
async function run() {
  const url = process.env.DPS_FEED_URL;
  if (!url) { console.log('Fonte de DPS não configurada.'); return; }
  let target;
  try { target = new URL(url); } catch { throw new Error('URL da fonte inválida.'); }
  if (target.protocol !== 'https:' || target.username || target.password) throw new Error('Use uma URL HTTPS.');
  let status = {};
  try { status = JSON.parse(await readFile(statusFile, 'utf8')); } catch {}
  if (Date.now() - Date.parse(status.checkedAt || '') < 3600000) return;
  let response;
  try { response = await fetch(target, { signal: AbortSignal.timeout(30000), redirect: 'error' }); }
  catch { throw new Error('Fonte de DPS indisponível.'); }
  if (!response.ok) throw new Error('Fonte de DPS retornou HTTP ' + response.status);
  const text = await response.text();
  if (text.length > 5 * 1024 * 1024) throw new Error('Fonte de DPS excede 5 MB.');
  let feed;
  try { feed = JSON.parse(text); } catch { throw new Error('JSON de DPS inválido.'); }
  const data = JSON.parse(await readFile(dataFile, 'utf8'));
  for (const id of Object.keys(leagues)) {
    const entries = feed[id] || (feed.league === leagues[id] || feed.league === id ? feed.builds : []);
    if (!Array.isArray(entries) || entries.some(r => !valid(r, id))) throw new Error('Observações de DPS inválidas.');
    data[id] = merge(data[id], entries, id);
  }
  await writeFile(dataFile, JSON.stringify(data) + '\n');
  await writeFile(statusFile, JSON.stringify({ checkedAt: new Date().toISOString() }) + '\n');
  console.log('Fonte de DPS verificada.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run().catch(() => { console.error('Falha na verificação da fonte de DPS. Dados anteriores preservados.'); process.exitCode = 1; });
}
