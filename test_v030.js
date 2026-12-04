'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createEngine,bossMove,ENEMIES}=require('./engine');
for(const [type,intent] of [['boss','rootRenewal'],['boss2','tidalVenom'],['boss3','voidDrain']]){
 const eng=createEngine({legacyCampaign:true,actRelics:false}),g=eng.startGame(['guardian','cleric'],false,73);g.players.forEach(p=>{p.hand=[];p.conc=0;p.classResource=2});
 let e=g.enemies[0];Object.assign(e,{type,boss:true,phase:2,hp:40,max:100,dmg:10,intent,block:0});g.enemies=[e];assert(ENEMIES[type].phase2.includes(intent));const move=bossMove(e,eng.difficulty());eng.endPrep();assert.equal(g.cardEvents.at(-1).label,move.label);assert.equal(g.cardEvents.at(-1).description,move.amount);
 if(type==='boss'){assert.equal(e.hp,46);assert.equal(e.block,6)}else if(type==='boss2'){assert(g.players.every(p=>p.status.poison===1))}else{assert(g.players.every(p=>p.classResource===1))}
 const restored=createEngine({legacyCampaign:true});restored.setState(JSON.parse(JSON.stringify(g)));assert.equal(restored.getState().enemies[0].phase,2);
}
{const eng=createEngine({legacyCampaign:true,actRelics:false}),g=eng.startGame(['guardian'],false,73);g.players[0].hand=[];Object.assign(g.enemies[0],{type:'boss',boss:true,phase:2,hp:1,poison:1,intent:'rootRenewal'});eng.endPrep();assert(!g.cardEvents.some(e=>e.enemy));assert.equal(g.phase,'reward');}
assert(fs.readFileSync('ui.js','utf8').includes('playCombatSound(effectTheme(c,event))'));
console.log('PASS V0.30 : actions de boss, annonces, effets, sauvegarde et priorité du poison.');
