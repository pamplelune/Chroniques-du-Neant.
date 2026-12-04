'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createEngine,C,CLASS,ENEMIES}=require('./engine');
const entries=[['guardian','bastion','guardWard','guardCitadel'],['shadow','slash','shadowCombo','shadowVenom'],['arcanist','spark','manaFlare','manaStorm'],['cleric','heal','faithLight','faithSanctum']];
for(const [cls,base,starter,rare] of entries){
 const eng=createEngine({legacyCampaign:true,actRelics:false}),g=eng.startGame([cls],false,78),p=g.players[0],e=g.enemies[0];Object.assign(e,{hp:1000,max:1000,intent:'guard'});p.hp-=10;p.conc=0;p.en=50;p.hand=[];p.draw=[];p.discard=[];
 assert.equal(p.classResource,1);assert(p.deck.includes(starter));assert(CLASS[cls].pool.includes(rare));assert.equal(p.deck.length,10);
 function put(id){p.hand=[id];return eng.needTarget(C[id])?e.id:undefined}
 let target=put(starter);assert(!eng.cardPlayable(p,C[starter]));assert(!eng.queueCard(p.id,0,target));assert.equal(p.classResource,1);
 for(let i=0;i<5;i++){target=put(base);assert(eng.queueCard(p.id,0,target));}assert.equal(p.classResource,4);
 target=put(starter);let before=JSON.stringify(g),preview=eng.previewCard(p.id,0,target);assert.equal(preview.resourceDelta,-2);assert.equal(JSON.stringify(g),before);assert(eng.queueCard(p.id,0,target));assert.equal(p.classResource,2);
 p.hand=[];eng.endPrep();assert.equal(p.classResource,2);assert.equal(g.turn,2);
 const restored=createEngine({legacyCampaign:true});restored.setState(JSON.parse(JSON.stringify(g)));assert.equal(restored.getState().players[0].classResource,2);
 delete p.classResource;eng.setState(g);assert.equal(p.classResource,1);
 p.classResource=4;g.phase='map';let next=g.map[1][0];next.type='combat';g.mapChoices=[[next.id]];assert(eng.chooseNode(next.id));assert.equal(p.classResource,1);
 for(const id of [starter,rare]){assert(C[id+'+']);assert(fs.existsSync('assets/card-'+id.toLowerCase()+'.svg'));}
}
for(const id of [...Object.keys(CLASS),...Object.keys(ENEMIES)])assert(fs.statSync('assets/art-'+id+'.webp').size>1000);
const source=fs.readFileSync('ui.js','utf8');assert(source.includes('classResourceMeter(q)'));assert(source.includes('classResourceMeter(p)'));assert(source.includes('resource-cost'));assert(source.includes("name='art-'+match[1]+'.webp'"));
console.log('PASS V0.26 : ressources des 4 classes, limites, coûts, simulation, persistance, renouvellement, illustrations WebP et HUD.');
