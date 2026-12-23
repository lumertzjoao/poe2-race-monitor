const test = require('node:test');
const assert = require('node:assert/strict');
const { estimate, selectCandidates, goal } = require('../site/race-math.js');
const hour = 3600000;
const end = Date.parse('2026-12-23T12:00:00Z');
const racer = (xp, level=99, rank=1, id='player') => ({id, xp, level, rank});
const snap = (hours, ...racers) => ({at:new Date(end-hours*hour).toISOString(), racers});

test('calculates pace and ETA using actual elapsed time across long gaps', () => {
  const r = racer(goal-10000000);
  const result = estimate(r, [snap(6,racer(r.xp-3000000)),snap(0,r)], 3*hour);
  assert.equal(result.pace, 500000);
  assert.equal(result.eta, 20);
  assert.equal(result.arrival, end+20*hour);
  assert.equal(result.fallback, true);
});
test('uses the longest positive observation within the selected window', () => {
  const r = racer(goal-1000000);
  const result = estimate(r,[snap(4,racer(r.xp-1000000)),snap(2,racer(r.xp-600000)),snap(1,racer(r.xp-100000)),snap(0,r)],3*hour);
  assert.equal(result.pace,300000);
  assert.equal(result.sampleHours,2);
  assert.equal(result.fallback,false);
});
test('completed, dead, new, unchanged and reset players have explicit states', () => {
  assert.equal(estimate(racer(goal,100),[],hour).status,'complete');
  assert.equal(estimate({...racer(10),dead:true},[],hour).status,'dead');
  assert.equal(estimate(racer(10),[snap(0,racer(10))],hour).status,'waiting');
  assert.equal(estimate(racer(10),[snap(1,racer(10)),snap(0,racer(10))],hour).status,'noGain');
  assert.equal(estimate(racer(10),[snap(1,racer(20)),snap(0,racer(10))],hour).status,'reset');
});
test('filters before taking the top ten and respects dead setting', () => {
  const all=Array.from({length:60},(_,i)=>racer(i,i<35?100:99,i+1,String(i)));
  all[35].dead=true;
  assert.equal(selectCandidates(all,'complete',false)[0].rank,1);
  assert.equal(selectCandidates(all,'below',false)[0].rank,37);
  assert.equal(selectCandidates(all,'below',true)[0].rank,36);
  assert.equal(selectCandidates(all,'below',false).length,10);
});
