import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUptime, validLogin, visibleLogins } from '../scripts/collect-twitch.mjs';

test('only recognizes explicit live or offline responses', () => {
  assert.equal(parseUptime('10 hours, 2 minutes'),'live');
  assert.equal(parseUptime('0 seconds'),'live');
  assert.equal(parseUptime('__OFFLINE__'),'offline');
  assert.equal(parseUptime('<html>error</html>'),'unknown');
  assert.equal(parseUptime('Rate limit exceeded'),'unknown');
});
test('checks only linked channels visible through the available filters', () => {
  const racers=Array.from({length:30},(_,i)=>({rank:i+1,level:i<15?100:99,twitch:'user_'+i}));
  racers[0].twitch='bad/name';
  const channels=visibleLogins(racers);
  assert.ok(channels.includes('user_15'));
  assert.ok(!channels.includes('bad/name'));
  assert.equal(validLogin('https://example.com'),false);
});
