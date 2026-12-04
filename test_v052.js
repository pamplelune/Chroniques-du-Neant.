'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createEngine,C,CLASS}=require('./engine');
for(const [id,cls] of [['eternalRampart','guardian'],['immutableSanctuary','cleric']]){
 assert(C[id].power&&CLASS[cls].pool.includes(id));assert.equal(C[id+'+'].cost,C[id].cost-1);assert(fs.existsSync('assets/card-'+id.toLowerCase()+'.svg'));
}
function setup(){const e=createEngine({actRelics:false}),g=e.startGame(['guardian','cleric'],false,1234),[a,b]=g.players;g.enemies=g.enemies.slice(0,1);const m=g.enemies[0];Object.assign(m,{hp:1000,max:1000,block:0,poison:0,burn:0,dmg:5,intent:'hitAll'});for(const p of g.players){p.hand=[];p.draw=[];p.discard=[];p.en=3;p.conc=0;p.block=20;p.ward=2;p.masterySources={block:[{pid:b.id,n:20}]};}return {e,g,a,b,m};}
function turn({e,g,m}){for(const p of g.players){p.hand=[];p.conc=0;}m.intent='hitAll';m.dmg=5;e.endPrep();assert.equal(g.phase,'plan');}
{
 const o=setup(),{e,g,a,b,m}=o;a.hand=['eternalRampart'];const before=JSON.stringify(g),preview=e.previewCard(a.id,0);assert.equal(JSON.stringify(g),before);assert.equal(preview.changes[0].delta['power:keepBlock'],1);assert(e.queueCard(a.id,0));assert(a.exhausted.includes('eternalRampart'));assert(!a.discard.includes('eternalRampart'));assert(!b.powers.keepBlock);turn(o);assert.equal(a.block,17);assert.equal(b.block,0);assert.equal(a.ward,0);assert.equal(b.ward,0);assert.equal(a.masterySources.block[0].n,17);assert.equal(b.mastery.blocked,8);turn(o);assert.equal(a.block,12);assert.equal(b.mastery.blocked,13);
 const restored=createEngine();restored.setState(JSON.parse(JSON.stringify(g)));assert.equal(restored.getState().players[0].powers.keepBlock,1);assert.equal(restored.getState().players[0].block,12);
 // Replaying a second copy cannot multiply the passive.
 a.hand=['eternalRampart'];a.en=3;assert(e.queueCard(a.id,0));assert.equal(a.powers.keepBlock,1);
 m.hp=1;m.block=0;a.hand=['heavy'];a.en=3;assert(e.queueCard(a.id,0,m.id));assert.equal(g.phase,'reward');assert.equal(a.block,0);assert(!a.powers.keepBlock);assert(!a.masterySources.block);
 for(const p of g.players)assert(e.giveReward(p.id,'skip'));assert(e.chooseNode(g.mapChoices[0][0]));assert.equal(a.block,0);assert(!a.powers.keepBlock);assert.equal(a.exhausted.length,0);
}
{
 const o=setup(),{e,g,a,b}=o;b.hand=['immutableSanctuary'];const preview=e.previewCard(b.id,0);assert.equal(preview.changes.filter(x=>x.delta['power:keepBlock']===1).length,2);assert(e.queueCard(b.id,0));assert(g.players.every(p=>p.powers.keepBlock===1));turn(o);assert.equal(a.block,17);assert.equal(b.block,17);turn(o);assert.equal(a.block,12);assert.equal(b.block,12);assert.equal(b.mastery.blocked,18);
}
{
 const o=setup();turn(o);assert(o.g.players.every(p=>p.block===0&&p.ward===0));
}
console.log('PASS V0.52 : pouvoirs personnels et collectifs, blocage et attribution conservés, protection expirée, prévision, sauvegarde, non-cumul, nettoyage et retour au comportement normal.');
