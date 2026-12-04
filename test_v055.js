'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createEngine,CLASS,C,SPECIALIZATIONS,SPEC_MASTERY,SPEC_CARDS,specializationMastery,summonLimit}=require('./engine');
function setup(spec=null){const e=createEngine({actRelics:false}),g=e.startGame(['necromancer'],false,123),p=g.players[0],m=g.enemies[0];g.enemies=[m];Object.assign(m,{hp:100,max:100,block:0,mark:0,poison:0,burn:0,freeze:0,weak:0,dmg:4,intent:'hit'});p.spec=spec;p.hand=[];p.draw=Array(20).fill('necroBolt');p.discard=[];p.conc=0;p.en=3;return{e,g,p,m}}
function play(o,id,target=false){o.p.hand=[id];o.p.en=3;assert(o.e.queueCard(o.p.id,0,target?o.m.id:null),id)}
function next(o){o.m.intent='hit';o.p.hand=[];o.p.conc=0;o.e.endPrep()}
{
 const o=setup(),{g,p,m}=o;assert.equal(m.doomMarked,1);assert.equal(m.doomPct,0);next(o);assert.equal(m.doomPct,1);assert.equal(p.hp,62);assert.equal(m.hp,100);m.hp=2;const hp=p.hp;next(o);assert.equal(m.hp,0);assert(p.hp===Math.min(p.max,hp-4+Math.ceil(p.max*.05)));assert.equal(g.phase,'reward');assert.equal(p.mastery.damage,2);
}
{
 const o=setup('death'),{e,g,p,m}=o;p.hand=['masterDeath'];p.en=3;let before=JSON.stringify(g),x=e.previewCard(p.id,0,m.id);assert.equal(JSON.stringify(g),before);assert.equal(x.changes.find(q=>q.id===m.id).delta.doomPct,19);p.specMastery='death';x=e.previewCard(p.id,0,m.id);assert.equal(x.changes.find(q=>q.id===m.id).delta.doomPct,21);play(o,'masterDeath',true);assert.equal(m.doomPct,21);m.hp=20;assert.equal(m.hp,20);next(o);assert.equal(m.hp,0);
}
{
 const o=setup('summoner'),{e,g,p,m}=o;assert.equal(summonLimit(p),90);play(o,'necroWisp');assert.equal(p.summons[0].hp,14);let hp=p.hp;next(o);assert.equal(m.hp,100);assert.equal(p.hp,hp);assert.equal(p.summons[0].hp,10);const restored=createEngine();restored.setState(JSON.parse(JSON.stringify(g)));assert.equal(restored.getState().players[0].summons[0].hp,10);play(o,'necroWisp');play(o,'necroWisp');assert.equal(p.summons.length,1);assert.equal(p.summons[0].hp,38);m.dmg=45;next(o);assert.equal(p.summons.length,0);assert.equal(p.hp,hp-7);p.specMastery='summoner';play(o,'masterSummon');assert.equal(p.summons[0].hp,29);m.hp=1;play(o,'necroBolt',true);assert.equal(p.summons.length,0);e.giveReward(p.id,'skip');assert(e.chooseNode(g.mapChoices[0][0]));assert.equal(p.summons.length,0);
}
{
 const o=setup('spellweaver'),{e,g,p,m}=o;p.specMastery='spellweaver';p.hand=['necroPulse'];let before=JSON.stringify(g);let x=e.previewCard(p.id,0);assert.equal(JSON.stringify(g),before);assert.equal(x.changes.find(q=>q.id===p.id).delta.en,1);assert(e.queueCard(p.id,0));assert.equal(p.en,4);assert(p.exhausted.includes('necroPulse'));p.hand=['masterSpells'];assert(e.queueCard(p.id,0));assert.equal(p.en,7);assert.equal(p.hand.length,3);assert(p.exhausted.includes('masterSpells'));p.turnCards=24;p.hand=['necroSpark'];assert(!e.queueCard(p.id,0,m.id));next(o);assert.equal(p.turnCards,0);assert.equal(p.en,3);assert.equal(p.turnLimited.length,0);
}
for(const [spec] of SPECIALIZATIONS.necromancer){const o=setup(),{e,g,p,m}=o;g.phase='spec';g.depth=13;g.node='13-0';p.roomDone=false;assert(e.roomAction(p.id,'specialize',spec));assert(p.deck.includes(SPEC_CARDS[spec]));g.depth=26;g.phase='plan';g.ready=[];m.hp=1;play(o,'necroBolt',true);assert.equal(p.specMastery,spec);assert(p.deck.includes(SPEC_MASTERY[spec].card));assert(specializationMastery(p));}
const {mergeProfiles}=require('./accounts');const merged=mergeProfiles({seen:{'123:p1:necromancer':{damage:20,blocked:10,healed:0}},classes:{}},{});assert.equal(merged.classes.necromancer.damage,20);
assert.equal(CLASS.necromancer.deck.length,10);for(const id of [...CLASS.necromancer.deck,...CLASS.necromancer.pool,...SPECIALIZATIONS.necromancer.flatMap(([k])=>[SPEC_CARDS[k],SPEC_MASTERY[k].card])]){assert(C[id]&&C[id+'+']);assert(fs.existsSync('assets/card-'+id.toLowerCase()+'.svg'));}
console.log('PASS V0.55 : Mort après action, seuil, spécialisation, invocation, dégâts transférés, sauvegarde, pioche, limites, déblocages et maîtrise.');
