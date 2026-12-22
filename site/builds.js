const byId=id=>document.getElementById(id);
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=n=>new Intl.NumberFormat(window.uiLocale,{notation:'compact',maximumFractionDigits:2}).format(n);
const dateText=v=>v ? new Date(v).toLocaleString(window.uiLocale, {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
const tr=window.t;
let buildState=null, selectedKey='', editing=null;
function showNotice(text) {
  const node=byId('build-notice');
  node.textContent=text||''; node.hidden=!text;
}
async function invoke(fn) {
  try { const result=await fn(); if(result?.message) showNotice(tr(result.message)); return result; }
  catch(e) { showNotice(window.ptMessage(e.message||'A ação falhou.')); }
}
function changeView(builds) {
  try { sessionStorage.setItem('wraeclast-view',builds?'builds':'race'); } catch {}
  byId('race-view').hidden=builds;
  byId('build-view').hidden=!builds;
  for(const [id,active] of [['race-nav',!builds],['build-nav',builds]]) {
    byId(id).classList.toggle('active',active); byId(id).setAttribute('aria-pressed',String(active));
  }
}
function acceptBuilds(state) {
  buildState=state;
  const select=byId('build-league');
  if(!select.options.length) for(const l of state.leagues) select.add(new Option(l.startsWith('HC SSF')?'HC SSF':'Softcore',l));
  select.value=state.league; select.disabled=state.busy;
  byId('build-count').textContent=String(state.entries.length);
  byId('build-status').textContent=state.busy?tr('Verificando agora'):state.lastCheck?tr('Leitura em ')+dateText(state.lastCheck):tr('Aguardando primeira leitura');
  byId('feed-label').textContent=tr('Publicada + local');
  byId('feed-detail').textContent=window.ptMessage(state.feedStatus);
  byId('feed-path').textContent=tr('Registros manuais e importados ficam somente neste navegador.');
  byId('feed-clear').disabled=state.busy;
  byId('build-check').disabled=state.busy;
  byId('feed-select').disabled=state.busy;
  showNotice(state.error ? tr('Coletor de builds: ')+window.ptMessage(state.error)+tr('. As observações salvas permanecem disponíveis.') :
    state.feedStatus.startsWith('Feed unavailable') ? window.ptMessage(state.feedStatus) : '');
  byId('build-rows').innerHTML=state.entries.map((r,i)=>{
    const d=r.record||r.reference;
    const source=r.record ? window.ptMessage(r.record.source)+' · '+dateText(r.record.observedAt) : r.reference?tr('Referência indexada · aproximada'):tr('Sem observação');
    return `<tr><td><span class="rank ${i===0?'first':''}">${safe(r.rank)}</span></td>
      <td><div class="name">${safe(r.character)}</div><div class="sub">${safe(r.account||tr('Conta privada'))}</div></td>
      <td>${safe(r.className)}<div class="sub">${tr('Nível')} ${safe(r.level)}</div></td>
      <td>${safe(d?.skill||'—')}</td><td class="damage">${d?'~'+number(d.dps):'—'}</td>
      <td class="origin">${safe(source)}</td><td>
      <button class="table-action" data-open="${i}" ${!r.url?'disabled':''}>poe.ninja ↗</button>
      <button class="table-action" data-edit="${i}" ${!r.account?'disabled':''}>${tr('Registrar')}</button></td></tr>`;
  }).join('') || `<tr><td colspan="7">${tr('Aguardando a ladder oficial.')}</td></tr>`;
  renderDpsChart(); tickBuilds();
}
function tickBuilds() {
  const next=buildState?.nextCheck;
  if(!next) { byId('build-countdown').textContent='—'; return; }
  const seconds=Math.max(0,Math.ceil((next-Date.now())/1000));
  byId('build-countdown').textContent=String(Math.floor(seconds/3600)).padStart(2,'0')+':'+
    String(Math.floor(seconds%3600/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
}
function renderDpsChart() {
  const select=byId('dps-character'), area=byId('dps-chart');
  const groups=new Map();
  for(const s of buildState.samples) {
    if(!groups.has(s.key)) groups.set(s.key,[]);
    groups.get(s.key).push(s);
  }
  const old=selectedKey;
  select.replaceChildren();
  for(const [key,rows] of groups) select.add(new Option(rows[0].character+' · '+rows[0].account,key));
  if(!groups.size) {
    selectedKey=''; select.disabled=true;
    area.innerHTML='<div class="empty">'+tr('Ainda não há observações confirmadas. Registre um valor ou conecte um arquivo local.')+'</div>';
    return;
  }
  select.disabled=false;
  selectedKey=groups.has(old)?old:groups.keys().next().value;
  select.value=selectedKey;
  const rows=groups.get(selectedKey).slice().sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt));
  const times=rows.map(r=>Date.parse(r.observedAt));
  const start=times[0], end=times.at(-1), max=rows.reduce((n,r)=>Math.max(n,r.dps),1)*1.1;
  const x=t=>start===end?350:65+(t-start)/(end-start)*560;
  const y=n=>230-n/max*200;
  let svg='<svg class="dps-chart-svg" viewBox="0 0 650 267" role="img" aria-label="'+tr('DPS registrado ao longo do tempo')+'">';
  for(let i=0;i<=4;i++) {
    const n=max*i/4, yy=y(n);
    svg+=`<path d="M65 ${yy} H625" stroke="#594331" stroke-dasharray="3 4"/><text x="57" y="${yy+4}" text-anchor="end" fill="#ab9b87" font-size="11">${safe(number(n))}</text>`;
  }
  for(let i=0;i<=(start===end?0:3);i++) {
    const t=start+(end-start)*i/3;
    svg+=`<text x="${x(t)}" y="253" text-anchor="${i===0?'start':i===3?'end':'middle'}" fill="#ab9b87" font-size="11">${safe(dateText(t))}</text>`;
  }
  svg+=`<polyline points="${rows.map((r,i)=>x(times[i])+','+y(r.dps)).join(' ')}" fill="none" stroke="#ed7843" stroke-width="2.5"/>`;
  for(let i=0;i<rows.length;i++) {
    const r=rows[i];
    svg+=`<circle cx="${x(times[i])}" cy="${y(r.dps)}" r="4" fill="#ed7843"><title>${safe(r.skill)} · ${safe(number(r.dps))} DPS · ${safe(dateText(r.observedAt))}</title></circle>`;
  }
  area.innerHTML=svg+'</svg><div class="subtitle">'+tr('Última observação')+' · '+safe(rows.at(-1).skill)+' · '+safe(number(rows.at(-1).dps))+' DPS</div>';
}
function editBuild(i) {
  const r=buildState?.entries[i]; if(!r) return;
  editing=r;
  const data=r.record||r.reference;
  byId('edit-name').textContent=r.character+' · '+r.account;
  byId('edit-skill').value=data?.skill||'';
  byId('edit-dps').value=data?.dps??'';
  byId('edit-url').value=r.record?.url||r.url||'';
  byId('edit-error').textContent='';
  byId('edit-build').showModal();
}
byId('race-nav').onclick=()=>changeView(false);
byId('build-nav').onclick=()=>changeView(true);
byId('build-league').onchange=e=>invoke(async()=>acceptBuilds(await window.raceApp.builds.league(e.target.value)));
byId('ninja-list').onclick=()=>invoke(()=>window.raceApp.builds.list());
byId('build-check').onclick=()=>invoke(()=>window.raceApp.builds.check());
byId('build-export').onclick=()=>invoke(()=>window.raceApp.builds.export());
byId('feed-select').onclick=()=>invoke(()=>window.raceApp.builds.feed());
byId('feed-template').onclick=()=>invoke(()=>window.raceApp.builds.template());
byId('feed-clear').onclick=()=>invoke(()=>window.raceApp.builds.clearFeed());
byId('build-rows').onclick=e=>{
  const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.edit!==undefined) editBuild(Number(b.dataset.edit));
  if(b.dataset.open!==undefined) {
    const r=buildState.entries[Number(b.dataset.open)];
    if(r?.url) invoke(()=>window.raceApp.builds.open(r.record?.url||r.url));
  }
};
byId('dps-character').onchange=e=>{selectedKey=e.target.value;renderDpsChart();};
byId('edit-cancel').onclick=()=>byId('edit-build').close();
byId('edit-form').onsubmit=async e=>{
  e.preventDefault(); if(!editing) return;
  try {
    await window.raceApp.builds.record({account:editing.account,character:editing.character,
      skill:byId('edit-skill').value,dps:Number(byId('edit-dps').value),url:byId('edit-url').value});
    byId('edit-build').close(); editing=null;
  } catch(err) { byId('edit-error').textContent=window.ptMessage(err.message||'Could not save observation.'); }
};
window.raceApp.builds.onChange(acceptBuilds);
invoke(async()=>acceptBuilds(await window.raceApp.builds.state()));
try { if(sessionStorage.getItem('wraeclast-view')==='builds') changeView(true); } catch {}
setInterval(tickBuilds,1000);
