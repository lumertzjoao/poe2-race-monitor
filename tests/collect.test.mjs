import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshot } from '../scripts/collect.mjs';

test('retains below-100 candidates beyond the first 40 ladder positions', () => {
  const entries = Array.from({length:200}, (_,i) => ({
    rank:i+1, character:{id:'id'+i,name:'Player'+i,level:i<75?100:99,experience:1000+i},
    account:{name:'Account'+i,twitch:{name:'channel_'+i}}
  }));
  const { racers } = snapshot(entries);
  assert.equal(racers.find(r=>r.level<100).rank,76);
  assert.equal(racers.filter(r=>r.level<100).length,40);
  assert.equal(racers.find(r=>r.rank===76).twitch,'channel_75');
});
