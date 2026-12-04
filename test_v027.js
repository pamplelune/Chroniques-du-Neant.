'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createEngine,ACT_RELICS,PERSONAL_RELICS,C}=require('./engine');
for(const cls of ['guardian','shadow','arcanist','cleric']){
 const eng=createEngine({legacyCampaign:true}),g=eng.startGame([cls],false,78),p=g.players[0];
 g.actRelicOptions=['welcome_focus','welcome_cycle','welcome_sun'];
 p.relics.push(PERSONAL_RELICS.find(r=>r.id==='class_seed'),PERSONAL_RELICS.find(r=>r.id==='class_cycle'));
 assert(eng.chooseActRelic('welcome_focus'));assert.equal(p.classResource,3);
 g.relics.push(ACT_RELICS.find(r=>r.id==='welcome_cycle'));
 for(const e of g.enemies){e.hp=e.max=1000;e.patterns=['guard'];e.intent='guard';}
 p.classResource=0;p.conc=0;p.hand=[];eng.endPrep();assert.equal(g.turn,2);assert.equal(p.classResource,0);
 p.conc=0;p.hand=[];eng.endPrep();assert.equal(g.turn,3);assert.equal(p.classResource,2);
 p.classResource=3;g.turn=5;p.conc=0;p.hand=[];eng.endPrep();assert.equal(p.classResource,4);
 const restored=createEngine({legacyCampaign:true});restored.setState(JSON.parse(JSON.stringify(g)));assert.equal(restored.getState().players[0].classResource,4);
}
{
 const eng=createEngine({legacyCampaign:true}),g=eng.startGame(['guardian'],false,78),p=g.players[0];g.actRelicOptions=['welcome_focus','welcome_cycle','welcome_sun'];assert(eng.chooseActRelic('welcome_focus'));
 g.enemies=g.enemies.slice(0,1);const e=g.enemies[0];e.hp=e.max=1;e.block=0;p.hand=['heavy'];p.en=3;assert(eng.queueCard(p.id,0,e.id));assert.equal(g.phase,'reward');assert.equal(g.lastCombatStats[0].damage,1);assert.equal(g.lastCombatStats[0].blocked,0);assert.equal(g.lastCombatStats[0].healed,0);
}
assert(fs.readFileSync('ui.js','utf8').includes('Bilan du combat'));assert(fs.readFileSync('style.css','utf8').includes('prefers-reduced-motion:no-preference'));
console.log('PASS V0.27 : reliques de classe, cumul, plafond, sauvegarde et bilan du combat.');
