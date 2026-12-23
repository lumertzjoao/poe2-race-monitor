(() => {
  const el=id=>document.getElementById(id);
  const t=window.t;
  const goal=4250334444;
  const thresholds={90:1934009687,91:2094900291,92:2268549086,93:2455921256,94:2658074992,95:2876116901,96:3111280300,97:3364828162,98:3638186694,99:3932818530,100:4250334444};
  const classes={Warrior1:'Titan',Warrior2:'Warbringer',Warrior3:'Smith of Kitava',Ranger1:'Deadeye',Ranger3:'Pathfinder',Witch1:'Infernalist',Witch2:'Blood Mage',Witch3:'Lich',Witch3b:'Abyssal Lich',Sorceress1:'Stormweaver',Sorceress2:'Chronomancer',Sorceress3:'Disciple of Varashta',Mercenary1:'Tactician',Mercenary2:'Witchhunter',Mercenary3:'Gemling Legionnaire',Monk1:'Martial Artist',Monk2:'Invoker',Monk3:'Acolyte of Chayula',Huntress1:'Amazon',Huntress2:'Spirit Walker',Huntress3:'Ritualist',Druid1:'Oracle',Druid2:'Shaman',Duelist1:'Master at Arms',Duelist2:'Knight',Shadow1:'Assassin',Shadow2:'Infiltrator'};
  const colors=['#f18a4c','#d9af70','#b69ad6','#77b6c8','#a5c87d','#e58481','#87a7ef','#e1a4c5','#a8a39a','#d5c870'];
  const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const full=n=>Number(n).toLocaleString(window.uiLocale);
  const short=n=>{if(n==null||!Number.isFinite(n))return '—';const a=Math.abs(n),sign=n<0?'−':'',en=window.uiLocale==='en-US';const fmt=(v,d)=>v.toLocaleString(window.uiLocale,{minimumFractionDigits:d,maximumFractionDigits:d});return sign+(a>=1e9?fmt(a/1e9,2)+(en?' bn':' bi'):a>=1e6?fmt(a/1e6,1)+(en?' M':' mi'):a>=1e3?fmt(a/1e3,1)+(en?' K':' mil'):Math.round(a).toString());};
  const date=v=>new Date(v).toLocaleString(window.uiLocale,{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  const time=v=>new Date(v).toLocaleTimeString(window.uiLocale,{hour:'2-digit',minute:'2-digit'});
  const duration=h=>{if(!Number.isFinite(h)||h<=0)return '—';const m=Math.max(1,Math.round(h*60)),d=Math.floor(m/1440),hh=Math.floor(m%1440/60),mm=m%60;return (d?d+'d ':'')+(hh?hh+'h ':'')+(!d&&mm?mm+'min':'');};
  const cls=r=>classes[r.class]||String(r.class||'Exilado').replace(/\d+[a-z]?$/i,'');
  const {sameId, estimate, selectCandidates}=window.RaceMath;
  const levelPct=r=>r.level>=100?1:thresholds[r.level]&&thresholds[r.level+1]?Math.max(0,Math.min(1,(r.xp-thresholds[r.level])/(thresholds[r.level+1]-thresholds[r.level]))):null;
  let state=null, selected, hours=12, sort='rank', ascending=true, chartData=null, filters={};
  try {
    const prefs=JSON.parse(localStorage.getItem('wraeclast-race-prefs')||'{}');
    if([0,3,12,48].includes(prefs.hours)) hours=prefs.hours;
    if([1,3,6,24].includes(prefs.pace)) el('pace-window').value=String(prefs.pace);
    el('include-dead').checked=!!prefs.dead;
    filters=prefs.filters||{};
  } catch {}
  function prefs(){try{localStorage.setItem('wraeclast-race-prefs',JSON.stringify({hours,pace:+el('pace-window').value,dead:el('include-dead').checked,filters}));}catch{}}
  function notice(text){el('race-notice').textContent=text||'';el('race-notice').hidden=!text;}
  function rows(allLevels=false) {
    const h=state?.history||[], last=h.at(-1);
    if(!last) return [];
    const prev=h.at(-2), windowMs=+el('pace-window').value*3600000;
    const roster=selectCandidates(last.racers,allLevels?'all':el('level-filter').value,el('include-dead').checked);
    return roster.map((r,i)=>{
      const p=prev?.racers.find(x=>sameId(x.id,r.id));
      const prediction=estimate(r,h,windowMs);
      const remaining=Math.max(0,goal-r.xp);
      return {...r,...prediction,name:r.name,remaining,delta:p?r.xp-p.xp:null,color:colors[i],pct:levelPct(r)};
    });
  }
  function metric(label,value,detail,color){
    return `<article class="race-metric" style="--accent:${color}"><div class="metric-label">${label}</div><div class="metric-value">${value}</div><div class="metric-detail">${detail}</div></article>`;
  }
  function render() {
    if(state) el('level-filter').value=['all','complete','below'].includes(filters[state.league])?filters[state.league]:'all';
    const r=rows(), last=state?.history.at(-1);
    if(r.length && (selected===undefined || (selected!==null&&!r.some(x=>x.id===selected)))) selected=r[0].id;
    const overall=rows(true);
    const leader=overall[0], fastest=overall.filter(x=>x.pace>0&&!x.dead&&x.level<100).sort((a,b)=>b.pace-a.pace)[0];
    const next=overall.filter(x=>x.eta>0&&!x.dead).sort((a,b)=>a.eta-b.eta)[0];
    const completed=overall.filter(x=>x.level>=100).length;
    el('race-metrics').innerHTML=
      metric(t('Líder atual'),leader?escape(leader.name):'—',leader?`${t('Nível')} ${leader.level} · ${short(leader.xp)} XP`:t('Aguardando coleta'),'#d9af70')+
      metric(t('Falta para o líder'),leader?short(leader.remaining):'—',leader?`${(leader.xp/goal*100).toLocaleString(window.uiLocale,{minimumFractionDigits:2,maximumFractionDigits:2})}${t('% do caminho total')}`:t('XP até o nível 100'),'#ed7843')+
      metric(t('Maior ritmo'),fastest?short(fastest.pace)+'/h':'—',fastest?escape(fastest.name):t('Precisa de duas coletas'),'#8dc698')+
      metric(t(completed?'Próxima chegada':'Previsão ao 100'),next?duration(next.eta):'—',next?escape(next.name):completed?t('{count} já chegaram ao 100',{count:completed}):t('Sem ritmo suficiente'),'#b69ad6');
    const stale=last&&Date.now()-Date.parse(last.at)>1800000;
    el('race-dot').className=state?.lastError||stale?'err':last?'on':'';
    el('race-status').textContent=t(state?.lastError?'Leitura falhou':stale?'Dados antigos':last?'Dados publicados':'Conectando');
    notice(state?.lastError?t('Falha na coleta: ')+window.ptMessage(state.lastError)+t('. O histórico foi preservado e haverá nova tentativa.'):stale?t('A última coleta tem mais de 30 minutos. Verifique a conexão.'):'');
    el('race-range').querySelectorAll('button').forEach(b=>{
      const active=+b.dataset.hours===hours;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
    });
    renderTable(r,last); draw(r); tick();
  }
  function renderTable(r,last) {
    const query=el('race-search').value.trim().toLocaleLowerCase('pt-BR');
    const filtered=r.filter(x=>[x.name,x.account,cls(x)].some(v=>String(v||'').toLocaleLowerCase('pt-BR').includes(query)));
    const get=(x,k)=>k==='name'?x.name:x[k];
    filtered.sort((a,b)=>{
      const x=get(a,sort),y=get(b,sort);
      if(x==null&&y==null)return a.rank-b.rank;
      if(x==null)return 1;if(y==null)return -1;
      const cmp=typeof x==='string'?x.localeCompare(y,window.uiLocale):x-y;
      return (ascending?cmp:-cmp)||a.rank-b.rank;
    });
    el('race-rows').innerHTML=filtered.map(x=>{
      const badge=x.dead?`<span class="badge">${t('MORTO')}</span>`:x.sacrificed?`<span class="badge done">${t('SACRIFICADO')}</span>`:x.level>=100?'<span class="badge done">100</span>':'';
      const delta=x.delta==null?'—':(x.delta>0?'+':'')+short(x.delta);
      const reason={waiting:'Aguardando histórico',noGain:'Sem ganho de XP',reset:'XP diminuiu',dead:'Morto'};
      const eta=x.level>=100?t('Concluído'):x.status==='estimated'
        ? `<span title="${t('Ritmo calculado em {hours} h',{hours:x.sampleHours.toLocaleString(window.uiLocale,{maximumFractionDigits:1})})}">${duration(x.eta)}</span><div class="subtext">${Number.isFinite(new Date(x.arrival).getTime())?date(x.arrival):'—'}</div>`
        : `<span class="muted">${t(reason[x.status]||'Aguardando histórico')}</span>`;
      let twitch;
      if (/^[a-zA-Z0-9_]{1,25}$/.test(x.twitch||'')) {
        const status=window.twitchMonitor.get(x.twitch);
        const label=status.state==='live'?t('Ao vivo'):status.state==='offline'?'Offline':status.stale?t('Status desatualizado'):t('Status indisponível');
        const detail=status.at?`${status.source} · ${date(status.at)}`:t('Sem verificação recente');
        twitch=`<div class="twitch-line"><a class="twitch-link" href="https://www.twitch.tv/${escape(x.twitch)}" target="_blank" rel="noopener noreferrer">Twitch · ${escape(x.twitch)} ↗</a>
          <span class="twitch-status ${status.state}" title="${escape(detail)}"><i aria-hidden="true"></i>${label}</span></div>`;
      } else {
        twitch=`<div class="twitch-missing">${t('Sem Twitch vinculada')} · <a href="https://www.twitch.tv/search?term=${encodeURIComponent(x.name)}" target="_blank" rel="noopener noreferrer">${t('Buscar Twitch')} ↗</a></div>`;
      }
      return `<tr class="${x.id===selected?'selected':''}"><td><span class="rank ${x.rank===1?'first':''}">${escape(x.rank)}</span></td>
        <td><button class="character-button" data-select="${escape(x.id)}">${escape(x.name)}</button>${badge}<div class="subtext">${escape(cls(x))}${x.account?' · '+escape(x.account):''}</div>${twitch}</td>
        <td>${x.level}${x.pct!=null?`<div class="xp-bar" title="${t('{pct}% do nível',{pct:(x.pct*100).toFixed(1)})}"><i style="width:${x.pct*100}%"></i></div>`:''}</td>
        <td>${full(x.xp)}</td><td class="${x.delta>0?'positive':x.delta<0?'negative':'muted'}">${delta}</td>
        <td class="${x.pace>0?'positive':x.pace<0?'negative':'muted'}">${x.pace==null?'—':short(x.pace)}</td>
        <td>${x.level>=100?'0':short(x.remaining)}</td><td>${eta}</td></tr>`;
    }).join('') || `<tr><td colspan="8" class="muted">${t('Nenhum personagem encontrado.')}</td></tr>`;
    window.twitchMonitor.ensure(r.map(x=>x.twitch).filter(Boolean));
    document.querySelectorAll('[data-sort]').forEach(b=>{
      if(b.dataset.sort===sort)b.parentElement.setAttribute('aria-sort',ascending?'ascending':'descending');
      else b.parentElement.removeAttribute('aria-sort');
    });
    const external=state?.history.filter(s=>s.source==='rakas7/poe2-race').length||0;
    el('race-foot').textContent=last?`${t('{count} coletas salvas',{count:state.history.length})}${external?' · '+external+' '+t('da referência'):''} · ${t('Última: ')}${date(last.at)}${t('. Ritmo calculado com as observações disponíveis no período escolhido. A previsão pressupõe ritmo constante.')}`:t('Aguardando a primeira coleta.');
  }
  function draw(r=rows()) {
    const svg=el('race-chart'), W=svg.clientWidth,H=svg.clientHeight;
    if(!W||!H)return;
    svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
    const all=state?.history||[];
    if(!all.length||!r.length){svg.innerHTML=`<text x="50%" y="50%" text-anchor="middle" fill="#ab9b87" font-size="13">${t('Aguardando dados da corrida')}</text>`;el('race-legend').innerHTML='';chartData=null;return;}
    const end=Date.parse(all.at(-1).at), start=hours?end-hours*3600000:Date.parse(all[0].at);
    const snaps=all.filter(s=>Date.parse(s.at)>=start);
    const series=r.map(x=>({...x,points:snaps.map(s=>{const p=s.racers.find(a=>sameId(a.id,x.id));return p?{t:Date.parse(s.at),xp:p.xp,level:p.level}:null;})}));
    let lo=Infinity,hi=-Infinity;
    for(const s of series)for(const p of s.points)if(p){lo=Math.min(lo,p.xp);hi=Math.max(hi,p.xp);}
    if(!Number.isFinite(lo)){chartData=null;return;}
    const pad=(hi-lo)*.12||25000000;
    lo=Math.max(0,lo-pad);hi=Math.min(goal+pad*.3,hi+pad);
    if(hi<=lo)hi=lo+1;
    const t0=Date.parse(snaps[0].at),t1=end, m={l:W<500?53:70,r:W<500?12:25,t:22,b:34};
    const X=t=>t0===t1?(m.l+W-m.r)/2:m.l+(t-t0)/(t1-t0)*(W-m.l-m.r);
    const Y=v=>m.t+(hi-v)/(hi-lo)*(H-m.t-m.b);
    let out='';
    for(let i=0;i<=4;i++){
      const v=lo+(hi-lo)*i/4,y=Y(v);
      out+=`<path d="M${m.l} ${y} H${W-m.r}" stroke="#423126" stroke-width="1"/><text x="${m.l-8}" y="${y+4}" text-anchor="end" fill="#ab9b87" font-size="11">${short(v)}</text>`;
    }
    for(const [l,v] of Object.entries(thresholds))if(v>=lo&&v<=hi){
      const y=Y(v),c=+l===100?'#ed7843':'#a98250';
      out+=`<path d="M${m.l} ${y} H${W-m.r}" stroke="${c}" stroke-dasharray="5 5" opacity=".7"/><text x="${m.l+7}" y="${Math.max(12,y-5)}" fill="${c}" font-size="11">${t('Nível')} ${l}</text>`;
    }
    const ticks=t0===t1?0:Math.max(2,Math.min(6,Math.floor((W-m.l-m.r)/115)));
    for(let i=0;i<=ticks;i++){
      const t=ticks?t0+(t1-t0)*i/ticks:t0;
      out+=`<text x="${X(t)}" y="${H-10}" text-anchor="${i===0?'start':i===ticks?'end':'middle'}" fill="#ab9b87" font-size="11">${t1-t0>86400000?date(t):time(t)}</text>`;
    }
    const ordered=[...series].sort((a,b)=>(a.id===selected)-(b.id===selected));
    for(const s of ordered){
      const active=selected===null||s.id===selected;let d='',prev=null;
      for(const p of s.points){
        if(!p){prev=null;continue;}
        d+=(prev&&p.t-prev.t<=1500000?'L':'M')+X(p.t).toFixed(1)+' '+Y(p.xp).toFixed(1)+' ';prev=p;
      }
      const c=s.id===selected?'#f18a4c':s.color;
      out+=`<path d="${d}" fill="none" stroke="${c}" stroke-width="${active?2.8:1.5}" opacity="${active?1:.43}" stroke-linejoin="round" stroke-linecap="round"/>`;
      const p=s.points.filter(Boolean).at(-1);
      if(p)out+=`<circle cx="${X(p.t)}" cy="${Y(p.xp)}" r="${active?4.5:3}" fill="${c}" opacity="${active?1:.65}" stroke="#1b1612" stroke-width="1.5"/>`;
    }
    out+='<path id="race-crosshair" stroke="#d9af70" stroke-dasharray="3 4" opacity="0"/>';
    svg.innerHTML=out;
    chartData={snaps,X,m,W,H,series};
    el('race-legend').innerHTML='<button data-id="" class="'+(selected===null?'active':'')+'">'+t('Todas')+'</button>'+r.map(x=>`<button data-id="${escape(x.id)}" class="${selected===x.id?'active':''}"><i style="background:${selected===x.id?'#f18a4c':x.color}"></i>${escape(x.name)}</button>`).join('');
  }
  function select(id,scroll=false){selected=id||null;render();if(scroll)document.querySelector('.chart-panel').scrollIntoView({behavior:'smooth',block:'start'});}
  el('race-legend').onclick=e=>{const b=e.target.closest('[data-id]');if(b)select(b.dataset.id);};
  el('race-rows').onclick=e=>{const b=e.target.closest('[data-select]');if(b)select(b.dataset.select,true);};
  el('race-range').onclick=e=>{const b=e.target.closest('[data-hours]');if(b){hours=+b.dataset.hours;prefs();render();}};
  document.querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>{const k=b.dataset.sort;ascending=k===sort?!ascending:['rank','name','remaining','eta'].includes(k);sort=k;render();});
  for(const id of ['pace-window','include-dead'])el(id).onchange=()=>{prefs();render();};
  el('level-filter').onchange=()=>{if(state){filters[state.league]=el('level-filter').value;prefs();render();}};
  el('race-search').oninput=()=>renderTable(rows(),state?.history.at(-1));
  const svg=el('race-chart'),tip=el('race-tooltip');
  svg.addEventListener('pointermove',e=>{
    const k=chartData;if(!k)return;
    const rect=svg.getBoundingClientRect(),x=e.clientX-rect.left;
    if(x<k.m.l||x>k.W-k.m.r){tip.hidden=true;return;}
    let best=k.snaps[0],dist=Infinity;
    for(const s of k.snaps){const d=Math.abs(k.X(Date.parse(s.at))-x);if(d<dist){dist=d;best=s;}}
    const xx=k.X(Date.parse(best.at)),cross=el('race-crosshair');
    cross?.setAttribute('d',`M${xx} 15 V${k.H-34}`);cross?.setAttribute('opacity','.7');
    const list=k.series.map(s=>({name:s.name,id:s.id,p:s.points.find(p=>p&&p.t===Date.parse(best.at))})).filter(x=>x.p).sort((a,b)=>(b.id===selected)-(a.id===selected));
    tip.innerHTML='<strong>'+date(best.at)+'</strong>'+list.map(x=>escape(x.name)+' · '+short(x.p.xp)).join('<br>');
    tip.hidden=false;tip.style.left=Math.max(5,Math.min(x+12,k.W-tip.offsetWidth-6))+'px';tip.style.top='8px';
  });
  svg.addEventListener('pointerleave',()=>{tip.hidden=true;el('race-crosshair')?.setAttribute('opacity','0');});
  async function action(fn){try{const result=await fn();if(result?.message)notice(window.ptMessage(result.message));}catch(e){notice(window.ptMessage(e.message||'A ação falhou.'));}}
  el('official').onclick=()=>action(()=>window.raceApp.openLadder());
  el('race-refresh').onclick=()=>action(()=>window.raceApp.refresh());
  el('race-export').onclick=()=>action(()=>window.raceApp.exportHistory());
  el('race-import')?.addEventListener('click',()=>action(()=>window.raceApp.importHistory()));
  el('race-reference').onclick=async()=>{
    const button=el('race-reference');button.disabled=true;
    try{await action(()=>window.raceApp.importReference());}finally{button.disabled=false;}
  };
  function tick(){const next=state?.nextPoll;if(!next){el('race-countdown').textContent='—';return;}const s=Math.max(0,Math.ceil((next-Date.now())/1000));el('race-countdown').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
  window.raceApp.onChange(s=>{state=s;render();});
  window.twitchMonitor.onChange(()=>{if(state)renderTable(rows(),state.history.at(-1));});
  action(async()=>{state=await window.raceApp.getState();render();});
  new ResizeObserver(()=>draw()).observe(svg);
  setInterval(tick,1000);
})();
