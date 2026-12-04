'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createEngine,CLASS,C,SPECIALIZATIONS,SPEC_CARDS,appearanceLevel}=require('./engine');
assert.equal(appearanceLevel('astral'),10);assert.equal(appearanceLevel('void'),20);assert.equal(appearanceLevel('invalid'),0);
for(const cls of Object.keys(CLASS)){
 for(const a of ['astral','void']){const e=createEngine({legacyCampaign:true}),g=e.startGame([cls],true,42,false,[],[{appearance:a}]);assert.equal(g.players[0].appearance,a);assert.equal(g.players[0].hp,CLASS[cls].hp);assert(fs.statSync('assets/'+a+'-'+cls+'.webp').size>1000);}
 for(const [spec] of SPECIALIZATIONS[cls]){const e=createEngine({legacyCampaign:true,actRelics:false}),g=e.startGame([cls],true,42),p=g.players[0];g.phase='spec';g.depth=5;g.node='5-0';p.roomDone=false;assert(e.roomAction(p.id,'specialize',spec));const card=SPEC_CARDS[spec];assert(C[card]&&C[card+'+']);assert.equal(p.deck.filter(x=>x===card).length,1);assert(!e.roomAction(p.id,'specialize',spec));}
}
const e=createEngine({legacyCampaign:true,actRelics:false}),g=e.startGame(['guardian'],true,42),p=g.players[0];g.depth=5;g.enemies=[g.enemies[0]];g.enemies[0].hp=1;p.hand=['heavy'];let gold=p.gold;assert(e.queueCard(p.id,0,g.enemies[0].id));assert.equal(g.phase,'reward');assert.equal(g.relics.length,1);assert(p.gold>=gold+60);assert.equal(p.rewardOptions.length,3);
const net=fs.readFileSync('network.js','utf8');assert(net.includes('peerStarted&&!G'));assert(net.includes('Date.now()-peerHelloAt>=12000'));assert(net.includes("net.mode==='p2p'&&net.pid==='p1'"));
console.log('PASS V0.31 : neuf cartes de spécialisation, huit cosmétiques, récompenses de boss, vérifications statiques de reconnexion.');
