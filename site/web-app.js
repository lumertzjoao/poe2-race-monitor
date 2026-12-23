(() => {
  const leagues = { hcssf: 'HC SSF Conquerors of Wraeclast', softcore: 'Conquerors of Wraeclast' };
  const slugs = { hcssf: 'conquerorsofwraeclasthcssf', softcore: 'conquerorsofwraeclast' };
  const classes = {
    Warrior1:'Titan',Warrior2:'Warbringer',Warrior3:'Smith of Kitava',Ranger1:'Deadeye',Ranger3:'Pathfinder',
    Witch1:'Infernalist',Witch2:'Blood Mage',Witch3:'Lich',Witch3b:'Abyssal Lich',Sorceress1:'Stormweaver',
    Sorceress2:'Chronomancer',Sorceress3:'Disciple of Varashta',Mercenary1:'Tactician',Mercenary2:'Witchhunter',
    Mercenary3:'Gemling Legionnaire',Monk1:'Martial Artist',Monk2:'Invoker',Monk3:'Acolyte of Chayula',
    Huntress1:'Amazon',Huntress2:'Spirit Walker',Huntress3:'Ritualist',Druid1:'Oracle',Druid2:'Shaman'
  };
  const byId = id => document.getElementById(id);
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { throw new Error('Não foi possível salvar neste navegador.'); } };
  const pref = read('wraeclast-web-prefs', {});
  let raceLeague = leagues[pref.race] ? pref.race : 'hcssf';
  let buildLeague = leagues[pref.build] ? pref.build : 'hcssf';
  let raceListener = () => {}, buildListener = () => {};
  let histories = {}, published = { hcssf: [], softcore: [] };
  let local = read('wraeclast-web-builds', { hcssf: [], softcore: [] });
  let raceError = null, buildError = null, nextRace = Date.now() + 600000, nextBuild = Date.now() + 3600000;
  let initial, raceLoading = null, buildLoading = null;
  const savePrefs = () => save('wraeclast-web-prefs', { race: raceLeague, build: buildLeague });
  const link = url => window.open(url, '_blank', 'noopener,noreferrer');
  const ninjaList = () => 'https://poe.ninja/poe2/builds/' + slugs[buildLeague];
  const ninja = (id, account, name) => account && name
    ? 'https://poe.ninja/poe2/builds/' + slugs[id] + '/character/' +
      encodeURIComponent(account.replace(/#(\d{4})$/, '-$1')) + '/' + encodeURIComponent(name) : '';
  const validUrl = value => {
    try {
      const u = new URL(value);
      return u.protocol === 'https:' && u.hostname === 'poe.ninja' && !u.port &&
        !u.username && !u.password && /^\/poe2\/(builds|profile)\//.test(u.pathname) ? u.href : '';
    } catch { return ''; }
  };
  async function getJson(path) {
    const response = await fetch(new URL('./data/' + path, document.baseURI), { cache: 'no-store', signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  }
  async function loadRace() {
    if (raceLoading) return raceLoading;
    raceLoading = (async () => {
      const results = await Promise.allSettled([...Object.keys(leagues).map(async id => {
        const data = await getJson(id + '.json');
        if (data.league !== leagues[id] || !Array.isArray(data.snapshots)) throw new Error('Histórico inválido');
        histories[id] = data.snapshots;
      }), getJson('twitch-status.json').then(data=>window.twitchMonitor.setPublished(data))]);
      raceError = results.slice(0,2).every(r => r.status === 'rejected') ? 'Não foi possível ler os dados publicados.' : null;
      nextRace = Date.now() + 600000;
    })().finally(() => { raceLoading = null; });
    return raceLoading;
  }
  function raceState() {
    return { league: leagues[raceLeague], history: histories[raceLeague] || [], lastError: raceError, nextPoll: nextRace };
  }
  async function loadBuilds() {
    if (buildLoading) return buildLoading;
    buildLoading = (async () => {
      try {
        const feed = await getJson('builds.json');
        for (const id of Object.keys(leagues)) published[id] = Array.isArray(feed[id]) ? feed[id].filter(r => validRecord(r, id)) : [];
        buildError = null;
      } catch { buildError = 'Não foi possível ler a fonte publicada de DPS.'; }
      nextBuild = Date.now() + 3600000;
    })().finally(() => { buildLoading = null; });
    return buildLoading;
  }
  function validRecord(r, id) {
    return r && typeof r.character === 'string' && r.character.trim() && r.character.length <= 100 &&
      typeof r.account === 'string' && r.account.trim() && r.account.length <= 100 &&
      typeof r.skill === 'string' && r.skill.length <= 120 &&
      Number.isFinite(r.dps) && r.dps >= 0 && r.dps <= 1e18 &&
      Number.isFinite(Date.parse(r.observedAt)) && Date.parse(r.observedAt) <= Date.now() + 300000 &&
      (!r.url || !!validUrl(r.url)) && (!r.league || r.league === leagues[id] || r.league === id);
  }
  const key = r => JSON.stringify([r.account.toLowerCase(), r.character.toLowerCase()]);
  function samples() {
    const result = new Map();
    for (const r of [...published[buildLeague], ...(local[buildLeague] || [])]) {
      if (!validRecord(r, buildLeague)) continue;
      const k = key(r) + r.observedAt;
      result.set(k, { ...r, key: key(r), source: r.source || 'Observação publicada', url: validUrl(r.url) || ninja(buildLeague, r.account, r.character) });
    }
    return [...result.values()].sort((a,b) => Date.parse(a.observedAt) - Date.parse(b.observedAt));
  }
  function buildState() {
    const all = samples(), latest = new Map(all.map(r => [r.key, r]));
    const last = histories[buildLeague]?.at(-1);
    const entries = (last?.racers || []).slice(0,10).map(r => {
      const account = r.account || '', character = r.name, k = key({account, character});
      return { rank: r.rank, character, account, key: k, level: r.level,
        className: classes[r.class] || String(r.class).replace(/\d+[a-z]?$/i,''),
        url: ninja(buildLeague, account, character), record: latest.get(k) || null };
    });
    return { league: leagues[buildLeague], leagues: Object.values(leagues), entries, samples: all,
      nextCheck: nextBuild, lastCheck: new Date(nextBuild - 3600000).toISOString(), busy: false,
      error: buildError, feedPath: null, feedStatus: 'Fonte publicada e registros locais' };
  }
  function init() {
    if (!initial) initial = Promise.all([loadRace(), loadBuilds()]);
    return initial;
  }
  async function refreshRace() { await loadRace(); raceListener(raceState()); }
  async function refreshBuild() { await Promise.all([loadRace(), loadBuilds()]); buildListener(buildState()); }
  function addRecords(records) {
    if (!Array.isArray(records) || records.some(r => !validRecord(r, buildLeague))) throw new Error('JSON inválido ou de outra liga.');
    const current = Array.isArray(local[buildLeague]) ? local[buildLeague] : [];
    const merged = new Map(current.map(r => [key(r) + r.observedAt, r]));
    for (const r of records) merged.set(key(r) + r.observedAt, { ...r, source: r.source || 'Registro local' });
    local = { ...local, [buildLeague]: [...merged.values()].slice(-5000) };
    save('wraeclast-web-builds', local);
    buildListener(buildState());
  }
  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a'); a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const csv = rows => '\ufeff' + rows.map(row => row.map(v => '"' + String(v ?? '').replace(/^[=+@\-\t\r]/, "'$&").replace(/"/g, '""') + '"').join(',')).join('\r\n');
  window.raceApp = {
    onChange(fn) { raceListener = fn; },
    async getState() { await init(); return raceState(); },
    async refresh() { await refreshRace(); return { message: 'Dados publicados atualizados.' }; },
    openLadder() { link('https://pathofexile2.com/ladder/' + encodeURIComponent(leagues[raceLeague])); },
    importReference() { link('https://rakas7.github.io/poe2-race/'); },
    exportHistory() {
      const rows = [['Liga','Data','Posição','Personagem','Conta','Classe','Nível','XP','Twitch'].map(v => window.t(v))];
      for (const s of histories[raceLeague] || []) for (const r of s.racers)
        rows.push([leagues[raceLeague], s.at, r.rank, r.name, r.account, r.class, r.level, r.xp, r.twitch || '']);
      download('race-' + raceLeague + '.csv', csv(rows), 'text/csv;charset=utf-8');
    },
    builds: {
      onChange(fn) { buildListener = fn; },
      async state() { await init(); return buildState(); },
      async league(name) {
        const id = Object.keys(leagues).find(k => leagues[k] === name);
        if (!id) throw new Error('Liga inválida.');
        buildLeague = id; savePrefs(); return buildState();
      },
      list() { link(ninjaList()); },
      open(url) { const safe = validUrl(url); if (!safe) throw new Error('Link inválido.'); link(safe); },
      async check() { await refreshBuild(); return { message: 'Fonte de DPS verificada.' }; },
      async record(input) { addRecords([{ ...input, observedAt: new Date().toISOString(), source: 'Registro manual' }]); },
      export() {
        const rows = [['Liga','Conta','Personagem','Habilidade','DPS','Observado em','Fonte','Link'].map(v => window.t(v)),
          ...samples().map(r => [leagues[buildLeague],r.account,r.character,r.skill,r.dps,r.observedAt,r.source,r.url])];
        download('dps-' + buildLeague + '.csv', csv(rows), 'text/csv;charset=utf-8');
      },
      feed() { byId('feed-input').click(); },
      template() {
        download('dps-' + buildLeague + '.json', JSON.stringify({ league: leagues[buildLeague],
          builds: [{ character: 'CharacterName', account: 'AccountName#1234', skill: 'Spark', dps: 12345,
            observedAt: new Date().toISOString() }] }, null, 2), 'application/json');
      },
      clearFeed() {
        if (!confirm(window.t('Limpar os registros locais desta liga neste navegador?'))) return;
        local = { ...local, [buildLeague]: [] }; save('wraeclast-web-builds', local); buildListener(buildState());
      }
    }
  };
  document.addEventListener('DOMContentLoaded', () => {
    const select = byId('race-league');
    select.value = raceLeague;
    const updateName = () => { byId('race-league-name').textContent = leagues[raceLeague]; };
    updateName();
    select.addEventListener('change', async () => {
      raceLeague = select.value; savePrefs(); updateName();
      raceListener(raceState()); await refreshRace();
    });
    const input = byId('feed-input');
    input.addEventListener('change', async () => {
      const file = input.files[0]; input.value = ''; if (!file) return;
      try {
        if (file.size > 5 * 1024 * 1024) throw new Error('O arquivo excede 5 MB.');
        const data = JSON.parse(await file.text());
        if (data.league !== leagues[buildLeague] && data.league !== buildLeague) throw new Error('O arquivo pertence a outra liga.');
        addRecords(data.builds);
        byId('build-notice').textContent = window.t('Observações importadas neste navegador.');
      } catch (e) { byId('build-notice').textContent = window.t(e.message); }
      byId('build-notice').hidden = false;
    });
    setInterval(() => { if (Date.now() >= nextRace) refreshRace(); }, 30000);
    setInterval(() => { if (Date.now() >= nextBuild) refreshBuild(); }, 30000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        if (Date.now() >= nextRace) refreshRace();
        if (Date.now() >= nextBuild) refreshBuild();
      }
    });
  });
})();
