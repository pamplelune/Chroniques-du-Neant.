'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createEngine,C,CLASS,NEUTRAL_CARDS}=require('./engine');
assert.equal(NEUTRAL_CARDS.length,8);
for(const id of NEUTRAL_CARDS){assert(C[id].neutral&&C[id+'+'].neutral);assert(fs.existsSync('assets/card-'+id.toLowerCase()+'.svg'));for(const cls of Object.values(CLASS))assert(cls.pool.includes(id));}
function setup(){const e=createEngine({actRelics:false}),g=e.startGame(['guardian','arcanist'],false,1234),[a,b]=g.players;g.enemies=g.enemies.slice(0,1);const m=g.enemies[0];Object.assign(m,{hp:1000,max:1000,block:0,mark:0,freeze:0,poison:0,burn:0,dmg:0,intent:'guard'});for(const p of g.players){p.hand=[];p.draw=Array(20).fill('heavy');p.discard=[];p.en=3;p.conc=0;p.block=0;p.ward=0;}return {e,g,a,b,m};}
function play(o,p,id,target){p.en=3;p.hand=[id];assert(o.e.queueCard(p.id,0,target?o.m.id:undefined),id);}
{
 const o=setup(),{e,g,a,m}=o;g.turn=4;a.hand=['neutralMomentum'];let before=JSON.stringify(g),preview=e.previewCard(a.id,0,m.id);assert.equal(JSON.stringify(g),before);assert.equal(preview.changes.find(x=>x.id===m.id).delta.hp,-11);play(o,a,'neutralMomentum',true);assert.equal(m.hp,989);g.turn=50;play(o,a,'neutralMomentum+',true);assert.equal(m.hp,972);play(o,a,'neutralRampart');assert.equal(a.block,16);g.turn=1;play(o,a,'neutralRampart');assert.equal(a.block,22);
}
{
 const o=setup(),{e,g,a,b,m}=o;play(o,a,'neutralStudy');assert.equal(a.powers.draw,1);assert(a.exhausted.includes('neutralStudy'));assert(!a.discard.includes('neutralStudy'));play(o,a,'neutralElements');assert.equal(a.powers.elements,1);play(o,a,'neutralFrostfire',true);assert.equal(m.burn,3);assert.equal(m.freeze,3);play(o,b,'neutralFrostfire',true);assert.equal(m.burn,5);assert.equal(m.freeze,5);
 const restored=createEngine();restored.setState(JSON.parse(JSON.stringify(g)));assert.equal(restored.getState().players[0].powers.draw,1);assert.equal(restored.getState().players[0].powers.elements,1);
 play(o,a,'neutralStudy');play(o,a,'neutralStudy');play(o,a,'neutralStudy');assert.equal(a.powers.draw,3);a.hand=[];b.hand=[];a.conc=b.conc=0;e.endPrep();assert.equal(a.hand.length,8);assert.equal(b.hand.length,5);
 m.hp=1;m.block=0;play(o,a,'heavy',true);assert.equal(g.phase,'reward');for(const p of g.players)e.giveReward(p.id,'skip');assert(e.chooseNode(g.mapChoices[0][0]));assert.equal(a.powers.draw,undefined);assert.equal(a.powers.elements,undefined);assert.equal(g.turn,1);
}
{
 const o=setup(),{e,g,a,b}=o;play(o,a,'neutralConcord');assert.equal(a.powers.block,2);assert.equal(b.powers.healTurn,1);a.hp=30;b.hp=30;a.hand=b.hand=[];a.conc=b.conc=0;e.endPrep();assert.equal(a.hp,31);assert.equal(b.hp,31);assert.equal(a.block,2);assert.equal(b.block,2);
}
console.log('PASS V0.54 : huit cartes neutres, progression plafonnée, prévision sans mutation, pioche, éléments, pouvoirs collectifs et réinitialisation.');
