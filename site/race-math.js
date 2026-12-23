// Shared by the browser and the Node test suite.
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RaceMath = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  const goal = 4250334444;
  const sameId = (a,b) => !!a && !!b && (a === b ||
    (typeof a === 'string' && typeof b === 'string' && a.length >= 12 && b.length >= 12 && a.slice(0,12) === b.slice(0,12)));
  function estimate(r, history, windowMs) {
    if (r.level >= 100) return { pace:null, eta:0, status:'complete' };
    if (r.dead) return { pace:null, eta:null, status:'dead' };
    const end = Date.parse(history.at(-1)?.at);
    if (!Number.isFinite(end)) return { pace:null, eta:null, status:'waiting' };
    let within = null, older = null, comparable = false, reset = false;
    for (let i = history.length - 2; i >= 0; i--) {
      const s = history[i], elapsed = end - Date.parse(s.at);
      if (!Number.isFinite(elapsed) || elapsed < 60000) continue;
      const p = s.racers.find(x => sameId(x.id, r.id));
      if (!p || !Number.isFinite(p.xp)) continue;
      if (p.xp > r.xp) { reset = true; break; }
      comparable = true;
      if (p.xp === r.xp) continue;
      const sample = { elapsed, gain:r.xp - p.xp };
      if (elapsed <= windowMs) within = sample;
      else if (!older) older = sample;
    }
    const sample = within || older;
    if (!sample) return { pace:null, eta:null, status:reset?'reset':comparable?'noGain':'waiting' };
    const sampleHours = sample.elapsed / 3600000;
    const pace = sample.gain / sampleHours;
    const eta = Math.max(0, goal - r.xp) / pace;
    return { pace, eta, arrival:end + eta * 3600000, sampleHours, fallback:!within, status:'estimated' };
  }
  function selectCandidates(racers, filter, includeDead) {
    return racers.filter(r => (includeDead || !r.dead) &&
      (filter === 'all' || (filter === 'complete' ? r.level >= 100 : r.level < 100)))
      .sort((a,b) => a.rank - b.rank).slice(0,10);
  }
  return { goal, sameId, estimate, selectCandidates };
});
