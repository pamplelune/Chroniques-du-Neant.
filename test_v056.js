'use strict';
const assert=require('node:assert/strict');
const {createEngine,C,cardCost,poisonTicks}=require('./engine');
function setup(classes=['necromancer']){const e=createEngine({actRelics:false}),g=e.startGame(classes,false,12345),p=g.players[0],m=g.enemies[0];g.enemies=[m];Object.assign(m,{hp:200,max:200,dmg:4,intent:'hit',block:0,mark:0,poison:0,burn:0,weak:0,freeze:0});for(const p of g.players){p.hand=[];p.draw=[];p.discard=[];p.conc=0;}return {e,g,p,m};}
function play(o,id,target=false,p=o.p){p.hand=[id];p.en=3;assert(o.e.queueCard(p.id,0,target?o.m.id:null),id);}
function next(o){o.m.intent='hit';for(const p of o.g.players){p.hand=[];p.conc=0;}for(const p of o.g.players){if(!p.down)o.e.endPrep(p.id);}}
{
 const o=setup(),{e,g,p,m}=o;assert(m.doomMarked&&m.doomPct===0);p.hand=['necroCommand'];assert(!e.queueCard(p.id,0,m.id));play(o,'necroWisp');play(o,'necroWisp');assert.equal(p.summons[0].hp,20);const hp=m.hp;next(o);assert.equal(m.hp,hp);assert.equal(p.summons[0].hp,16);assert.equal(m.doomPct,1);
 p.hand=['necroCommand','necroFollowup'];p.en=1;assert.equal(cardCost(p,C.necroFollowup),2);assert(e.queueCard(p.id,0,m.id));assert.equal(m.hp,hp-8);assert.equal(p.en,0);assert.equal(cardCost(p,C.necroFollowup),0);let saved=JSON.stringify(g),preview=e.previewCard(p.id,0,m.id);assert(preview);assert.equal(JSON.stringify(g),saved);assert(e.queueCard(p.id,0,m.id));assert.equal(m.hp,hp-18);assert.equal(p.en,0);next(o);assert.equal(cardCost(p,C.necroFollowup),2);
 m.hp=1;play(o,'necroBolt',true);assert.equal(p.summons.length,0);assert.equal(p.nextEnergy,0);
}
{
 const o=setup(),{e,g,p,m}=o;p.hand=['necroPulse'];p.en=1;assert(e.queueCard(p.id,0));assert.equal(p.en,2);assert(p.exhausted.includes('necroPulse'));assert(!p.discard.includes('necroPulse'));p.hand=['necroReserve'];p.draw=['necroBolt','necroSpark'];assert(e.queueCard(p.id,0));assert.equal(p.en,1);assert.equal(p.nextEnergy,2);assert.equal(p.hand.length,2);assert(p.exhausted.includes('necroReserve'));next(o);assert.equal(p.en,5);assert.equal(p.nextEnergy,0);assert(!p.hand.includes('necroPulse'));assert(!p.hand.includes('necroReserve'));next(o);assert.equal(p.en,3);for(const id of ['necroPulse','necroReserve','necroStudy','necroFlow','necroBurst','specSpells','masterSpells'])for(const k of [id,id+'+']){assert(C[k].exhaust);assert(C[k].d.endsWith('Exhaust.'));}
 p.deck.push('necroReserve');m.hp=1;play(o,'necroBolt',true);e.giveReward(p.id,'skip');assert(e.chooseNode(g.mapChoices[0][0]));assert.equal(p.exhausted.length,0);assert([...p.hand,...p.draw].includes('necroReserve'));
}
{
 const o=setup(['shadow']),{e,g,p,m}=o;play(o,'venomEcho');assert.equal(poisonTicks(g.players),2);play(o,'venom',true);assert.equal(m.poison,2);let hp=m.hp,mastery=p.mastery.damage;next(o);assert.equal(m.hp,hp-4);assert.equal(m.poison,2);assert.equal(p.mastery.damage,mastery+4);play(o,'venomRequiem');assert.equal(poisonTicks(g.players),3);hp=m.hp;next(o);assert.equal(m.hp,hp-6);m.hp=5;let heroHp=p.hp;next(o);assert.equal(m.hp,0);assert.equal(p.hp,Math.min(p.max,heroHp+Math.ceil(p.max*.05)));assert.equal(g.phase,'reward');
}
console.log('PASS V0.56 : horde cumulative, commandes, coût conditionnel, Mort automatique, Exhaust, énergie différée, poison multiple, attribution et réinitialisation.');
