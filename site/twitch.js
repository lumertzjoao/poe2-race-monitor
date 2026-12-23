(() => {
  const cache = new Map(), pending = new Set(), attempts = new Map();
  const freshMs = 15 * 60000, retryMs = 5 * 60000;
  let listener = () => {}, visible = [];
  const valid = s => typeof s === 'string' && /^[a-zA-Z0-9_]{1,25}$/.test(s);
  function parse(text) {
    const value = String(text).trim();
    if (value === '__OFFLINE__') return 'offline';
    return /^\d+ (?:days?|hours?|minutes?|seconds?)(?:, \d+ (?:days?|hours?|minutes?|seconds?))*$/.test(value) ? 'live' : 'unknown';
  }
  function get(login) {
    const entry = cache.get(String(login).toLowerCase());
    if (!entry) return {state:'unknown'};
    if (Date.now() - entry.at > freshMs) return {...entry,state:'unknown',stale:true};
    return entry;
  }
  function setPublished(data) {
    const at = Date.parse(data?.checkedAt);
    if (!Number.isFinite(at) || at > Date.now()+300000 || !data.channels) return;
    for (const [login,state] of Object.entries(data.channels)) {
      if (!valid(login) || !['live','offline','unknown'].includes(state)) continue;
      const key = login.toLowerCase(), previous = cache.get(key);
      if (!previous || previous.at < at) cache.set(key,{state,at,source:data.source || 'Twitch'});
    }
  }
  async function check(logins) {
    for (let i=0;i<logins.length;i+=4) {
      await Promise.all(logins.slice(i,i+4).map(async login => {
        let state = 'unknown';
        try {
          const url = new URL('https://decapi.me/twitch/uptime/' + login);
          url.searchParams.set('offline_msg','__OFFLINE__');
          url.searchParams.set('precision','2');
          const response = await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
          if (response.ok) state = parse(await response.text());
        } catch {}
        const at = Date.now();
        if (!cache.has(login) || cache.get(login).at <= at) cache.set(login,{state,at,source:'DecAPI'});
        pending.delete(login);
      }));
    }
    listener();
  }
  function ensure(logins) {
    visible = [...new Set(logins.filter(valid).map(s=>s.toLowerCase()))];
    const needed = visible.filter(login => {
      const current = get(login), last = attempts.get(login) || 0;
      return !pending.has(login) && (current.state === 'unknown') && Date.now()-last >= retryMs;
    });
    if (!needed.length) return;
    for (const login of needed) { pending.add(login); attempts.set(login,Date.now()); }
    check(needed);
  }
  window.twitchMonitor = {get,setPublished,ensure,onChange(fn){listener=fn;}};
  setInterval(()=>ensure(visible),retryMs);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) ensure(visible);});
})();
