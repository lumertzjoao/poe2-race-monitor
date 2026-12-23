import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import raceMath from '../site/race-math.js';

const data = new URL('../site/data/', import.meta.url);
export const validLogin = s => typeof s === 'string' && /^[a-zA-Z0-9_]{1,25}$/.test(s);
export function parseUptime(text) {
  const value = String(text).trim();
  if (value === '__OFFLINE__') return 'offline';
  if (/^\d+ (?:days?|hours?|minutes?|seconds?)(?:, \d+ (?:days?|hours?|minutes?|seconds?))*$/.test(value)) return 'live';
  return 'unknown';
}
export function visibleLogins(racers) {
  const selected = new Set();
  for (const filter of ['all','complete','below']) for (const dead of [false,true])
    for (const r of raceMath.selectCandidates(racers,filter,dead))
      if (validLogin(r.twitch)) selected.add(r.twitch.toLowerCase());
  return [...selected];
}
async function decapi(login) {
  try {
    const url = new URL('https://decapi.me/twitch/uptime/' + login);
    url.searchParams.set('offline_msg','__OFFLINE__');
    url.searchParams.set('precision','2');
    const res = await fetch(url, { signal:AbortSignal.timeout(15000) });
    if (!res.ok) return 'unknown';
    return parseUptime(await res.text());
  } catch { return 'unknown'; }
}
async function helix(logins, clientId, clientSecret) {
  const tokenRes = await fetch('https://id.twitch.tv/oauth2/token', {
    method:'POST', body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,grant_type:'client_credentials'}),
    signal:AbortSignal.timeout(15000)
  });
  if (!tokenRes.ok) throw new Error('Twitch authentication failed');
  const token = (await tokenRes.json()).access_token;
  if (!token) throw new Error('Twitch authentication failed');
  const result = {};
  for (let i=0; i<logins.length; i+=100) {
    const batch = logins.slice(i,i+100), url = new URL('https://api.twitch.tv/helix/streams');
    url.searchParams.set('first','100');
    for (const login of batch) url.searchParams.append('user_login',login);
    const res = await fetch(url, {headers:{'Client-Id':clientId,Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});
    if (!res.ok) throw new Error('Twitch streams unavailable');
    const streams = (await res.json()).data;
    if (!Array.isArray(streams)) throw new Error('Invalid Twitch response');
    const live = new Set(streams.filter(s=>s.type==='live').map(s=>s.user_login.toLowerCase()));
    for (const login of batch) result[login] = live.has(login) ? 'live' : 'offline';
  }
  return result;
}
export async function collectTwitch() {
  const logins = new Set();
  for (const id of ['hcssf','softcore']) {
    const history = JSON.parse(await readFile(new URL(id+'.json',data),'utf8')).snapshots;
    for (const login of visibleLogins(history.at(-1)?.racers || [])) logins.add(login);
  }
  const channels = [...logins];
  let states = {}, source = 'DecAPI';
  if (process.env.TWITCH_CLIENT_ID && process.env.TWITCH_CLIENT_SECRET) {
    try {
      states = await helix(channels,process.env.TWITCH_CLIENT_ID,process.env.TWITCH_CLIENT_SECRET);
      source = 'Twitch Helix';
    } catch { console.warn('Twitch Helix unavailable; trying DecAPI.'); }
  }
  if (source === 'DecAPI') {
    // Small batches keep the shared public service below its documented rate limit.
    for (let i=0; i<channels.length; i+=4) {
      const batch = channels.slice(i,i+4);
      await Promise.all(batch.map(async login => { states[login] = await decapi(login); }));
      if (i+4<channels.length) await new Promise(r=>setTimeout(r,250));
    }
  }
  const checkedAt = new Date().toISOString();
  const status = {checkedAt,source,channels:states};
  await writeFile(new URL('twitch-status.json',data),JSON.stringify(status)+'\n');
  console.log('Twitch:',channels.length,'channels,',Object.values(states).filter(s=>s==='unknown').length,'unknown, source',source);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  collectTwitch().catch(() => { console.error('Could not update Twitch status.'); process.exitCode=1; });
}
