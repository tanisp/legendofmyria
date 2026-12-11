import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enemyDeathStyle } from '../public/enemy-death.js';

const anchor='target:enemy-1';
function hit(type,amount,previous=1) {
  const change={previous,hp:previous-amount,amount,hit:type==='attack'};
  if (['bleed','poison'].includes(type)) change.damageParts=[{type,amount}];
  return {mode:'hp',from:anchor,art:[change]};
}
test('Death effects scale at 10 and 30, with explosions reserved for attacks at 50+',()=>{
  for (const cause of ['attack','ability','bleed','poison']) {
    for (const [damage,tier] of [[1,0],[9,0],[10,1],[29,1],[30,2],[49,2],[50,cause==='attack'?3:2]]) {
      assert.deepEqual(enemyDeathStyle([hit(cause,damage)],anchor),{cause,tier});
    }
  }
});
test('Only the killing hit counts, including overkill and subsequent DoT ticks',()=>{
  const other={...hit('attack',65),from:'target:enemy-2'};
  assert.deepEqual(enemyDeathStyle([hit('bleed',2),hit('poison',32,-1),other],anchor),{cause:'bleed',tier:0});
  assert.deepEqual(enemyDeathStyle([hit('bleed',2,4),hit('poison',10,2)],anchor),{cause:'poison',tier:1});
  const ability=hit('ability',1);
  ability.art[0].lethalDamage=30;
  assert.deepEqual(enemyDeathStyle([hit('attack',50,51),ability],anchor),{cause:'ability',tier:2});
  assert.deepEqual(enemyDeathStyle([],anchor),{cause:'ability',tier:0});
});
