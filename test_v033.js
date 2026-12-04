'use strict';
const assert=require('node:assert/strict');
const {createEngine,CLASS,C,talentNodes,talentBudget,talentBonus,talentChoices}=require('./engine');
for(const cls of Object.keys(CLASS)){
 const e=createEngine({legacyCampaign:true,actRelics:false}),g=e.startGame([cls],false,88),p=g.players[0],nodes=talentNodes(cls);
 assert.equal(nodes.length,6);assert.equal(new Set(nodes.map(t=>t.branch)).size,3);
 assert.equal(talentBudget(g),0);assert(!e.roomAction(p.id,'talent',nodes[0].id));
 g.phase='map';g.roomWins=1;assert.equal(talentBudget(g),1);assert(!e.roomAction(p.id,'talent',nodes[1].id));
 assert(e.roomAction(p.id,'talent',nodes[0].id));assert.equal(talentBonus(p,nodes[0].effect),nodes[0].value);assert(!e.roomAction(p.id,'talent',nodes[0].id));assert(!e.roomAction(p.id,'talent',nodes[2].id));
 g.roomWins=3;let count=p.deck.filter(id=>id===nodes[1].card).length;assert(e.roomAction(p.id,'talent',nodes[1].id));assert.equal(p.deck.filter(id=>id===nodes[1].card).length,count+1);
 g.roomWins=7;assert.equal(talentBudget(g),4);g.votes={[p.id]:'test'};assert(!e.roomAction(p.id,'talent',nodes[2].id));g.votes={};assert(e.roomAction(p.id,'talent',nodes[2].id));assert(e.roomAction(p.id,'talent',nodes[3].id));assert(!e.roomAction(p.id,'talent',nodes[4].id));
 const loaded=createEngine({legacyCampaign:true});loaded.setState(JSON.parse(JSON.stringify(g)));assert.deepEqual(loaded.getState().players[0].talents,p.talents);assert.equal(talentBonus(loaded.getState().players[0],nodes[0].effect),nodes[0].value);
 assert.equal(e.startGame([cls],false,88).players[0].talents.length,0);
}
// Check actual poison effect and preview non-mutation.
const e=createEngine({legacyCampaign:true,actRelics:false}),g=e.startGame(['shadow'],false,88),p=g.players[0];g.roomWins=1;g.phase='map';assert(e.roomAction(p.id,'talent','sVenom'));g.phase='plan';p.hand=['venom'];g.enemies[0].hp=g.enemies[0].max=100;let before=JSON.stringify(g);e.previewCard(p.id,0,g.enemies[0].id);assert.equal(JSON.stringify(e.getState()),before);assert(e.queueCard(p.id,0,g.enemies[0].id));assert.equal(e.getState().enemies[0].poison,C.venom.fx.find(x=>x[0]==='poison')[1]+1);
// Old save migration.
let old=e.getState();delete old.players[0].talents;e.setState(old);assert.deepEqual(old.players[0].talents,[]);
console.log('PASS V0.33 : 24 talents, prérequis, budget, validation, cartes, sauvegarde et effet du poison.');
