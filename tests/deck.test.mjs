import assert from 'node:assert/strict';
import test from 'node:test';
import {act,begin,card,maxHealth,view,upgrade,pass} from '../game-public/rules.js';

const attack=card('Fire','Attack',15,0), shield=card('Metal','Defend',1,0);
const setup=()=>begin(123);
test('discards one chosen card and deals its replacement without a rival turn',()=>{
 const s=setup(), originals=s.handCards.slice(), first=s.cards[5], rival=s.foeHand.slice();
 assert.equal(view(s).deckLeft,45);
 assert.equal(act(s,2,'discard'),true);
 assert.deepEqual(view(s).cards,[...originals.slice(0,2),first,...originals.slice(3)]);
 assert.equal(view(s).deckLeft,44);
 assert.deepEqual(s.foeHand,rival);
 assert.deepEqual(view(s).effects,[]);
});
test('draw pile is exactly 50 cards and the hand shrinks after exhaustion',()=>{
 const s=setup();
 s.handCards.fill(attack);s.cards.fill(attack);s.enemy=1;s.enemyShield=0;
 for(let i=0;i<45;i++)assert.equal(act(s,0,'discard'),true);
 assert.equal(view(s).deckLeft,0);
 assert.equal(view(s).cards.length,5);
 for(let i=0;i<4;i++)assert.equal(act(s,0,'discard'),true);
 assert.equal(view(s).cards.length,1);
 assert.equal(act(s,0,'discard'),true);
 assert.equal(view(s).cards.length,0);
 assert.equal(s.ended,true);
 assert.match(s.log,/no attack cards/);
});
test('wins require defeating the rival and effects report real spell outcomes',()=>{
 const s=setup();
 s.handCards.fill(shield);s.handCards[1]=attack;
 s.cursor=50;s.enemy=1;s.foeHand=[];
 assert.equal(act(s,1),true);
 assert.equal(s.level,2);assert.equal(s.cleared,1);
 assert.deepEqual(view(s).effects,[{kind:'Attack',element:'Fire',name:attack.name,side:'player',amount:1,blocked:0}]);
});
test('an unkillable rival ends the run even if the last attack still exists',()=>{
 const s=setup();
 s.cursor=50;s.handCards=[shield,attack];s.enemy=s.enemyMax;s.enemyShield=100;
 assert.equal(act(s,0,'discard'),true);
 assert.equal(s.ended,true);assert.match(s.log,/remaining attacks cannot/);
});
test('preserves old saved run progress and skips previously used hands',()=>{
 const s=setup();delete s.handCards;delete s.foeHand;s.hand=3;s.hp=72;s.enemy=1;
 upgrade(s);
 assert.equal(s.hp,72);
 assert.equal(view(s).deckLeft,30);
 assert.deepEqual(view(s).cards,s.cards.slice(15,20));
});
test('late-round health carryover and rival scaling stay intact',()=>{
 const s=setup();
 for(const [from,to] of [[10,11],[40,41],[80,81],[89,90]]){
  s.level=from;
  s.max=maxHealth(from);s.hp=Math.round(s.max*.8);
  s.enemy=1;s.enemyShield=0;s.handCards=[attack];s.cursor=50;
  assert.equal(act(s,0),true);
  assert.equal(s.level,to);
  assert.ok(Math.abs(s.hp/s.max-(from>=80?.8:1))<.001);
  assert.equal(s.enemyMax,Math.round(s.max*(to>=90?1.2:1+Math.floor((to-1)/10)*.022)));
 }
});

test('passing preserves the player hand and lets the rival cast',()=>{
 const state=setup(), hand=state.handCards.slice(), cursor=state.cursor;
 state.foeHand=[attack];
 assert.equal(pass(state),true);
 assert.deepEqual(state.handCards,hand);
 assert.equal(state.cursor,cursor);
 assert.equal(state.effects[0].side,'rival');
 assert.ok(state.hp<state.max);
});
