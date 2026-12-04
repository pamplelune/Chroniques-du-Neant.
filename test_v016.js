const assert=require('node:assert/strict'),{createEngine,C,CLASS}=require('./engine');
function setup(classes=['guardian','shadow','arcanist','cleric']){let engine=createEngine({legacyCampaign:true,actRelics:false}),g=engine.startGame(classes,false,73);g.enemies=[g.enemies[0]];let e=g.enemies[0];Object.assign(e,{hp:1000,max:1000,block:0,intent:'hit',dmg:1});for(let p of g.players){p.hand=[];p.draw=[];p.discard=[];p.en=50;p.conc=0}return {engine,g,e,p:g.players[0]};}
function play(engine,p,id,target=null){p.hand=[id];assert(engine.queueCard(p.id,0,target));}
{
let {engine,g,e,p}=setup();let [guard,shadow,arc,cleric]=g.players;
for(const [q,ids] of [[guard,['ironSkin','sharedBastion']],[shadow,['venomMastery','shadowPact']],[arc,['arcaneFocus','astralCircle']],[cleric,['healingGrace','renewalAura']]])for(let id of ids){q.deck.push(id);play(engine,q,id);assert(q.exhausted.includes(id));assert(!q.discard.includes(id));assert(!q.hand.includes(id));assert(q.deck.includes(id));assert(C[id+'+'].power);assert(CLASS[q.cls].pool.includes(id));}
assert.deepEqual(guard.powers,{block:6,damage:1,magic:1,healTurn:2});assert.equal(shadow.powers.poison,1);assert.equal(arc.powers.magic,3);assert.equal(cleric.powers.heal,2);
let hp=e.hp;play(engine,shadow,'venom',e.id);assert.equal(e.hp,hp-6);assert.equal(e.poison,3);
hp=e.hp;play(engine,arc,'spark',e.id);assert.equal(e.hp,hp-10);
guard.hp=50;play(engine,cleric,'heal');assert.equal(guard.hp,61);
for(let q of g.players){q.hand=[];q.discard=[];q.draw=[];q.conc=0}e.intent='guard';engine.endPrep();assert.equal(guard.block,6);assert.equal(shadow.block,2);assert.equal(guard.hp,63);assert.equal(e.poison,3);assert.equal(g.turn,2);
for(let q of g.players)assert(!q.hand.some(id=>C[id].power));
// Roundtrip and next combat reset via real map transition.
let saved=JSON.parse(JSON.stringify(g));let restored=createEngine({legacyCampaign:true,actRelics:false});restored.setState(saved);assert.deepEqual(restored.getState(),g);
g.phase='map';let next=g.map[1][0];next.type='combat';g.mapChoices=[[next.id]];assert(engine.chooseNode(next.id));for(let q of g.players){assert.deepEqual(q.powers,{});assert.deepEqual(q.exhausted,[]);assert(q.deck.every(id=>q.hand.includes(id)||q.draw.includes(id)));}
}
{
let {engine,g,e,p}=setup(['guardian']);p.status.poison=2;e.poison=4;e.burn=2;let hp=e.hp,ph=p.hp;engine.endPrep();assert.equal(e.hp,hp-6);assert.equal(e.poison,4);assert.equal(e.burn,1);assert.equal(p.status.poison,2);assert.equal(p.hp,ph-3);p.hand=[];p.conc=0;e.intent='hit';engine.endPrep();assert.equal(e.hp,hp-11);assert.equal(e.poison,4);assert.equal(p.status.poison,2);
}
console.log('PASS V0.16 : huit pouvoirs, effets individuels/collectifs, hors rotation, sauvegarde, retour au combat suivant, poison persistant et brûlure décroissante.');
