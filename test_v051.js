'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createEngine,C,SPECIALIZATIONS,SPEC_MASTERY,SPEC_CARDS,specializationMastery,CLASS}=require('./engine');
const cases={protecteur:['masterBastion','block',2],vengeur:['masterReprisal','hp',-3],assassin:['masterEclipse','hp',-4],empoisonneur:['masterMiasma','poison',1],pyro:['masterInferno','burn',1],cryo:['masterGlacier','freeze',1],electro:['masterStorm','hp',-2],pretre:['masterDawn','hp',2],exorciste:['masterRadiance','hp',-3]};
function victory(e,depth){const g=e.getState(),p=g.players[0];g.depth=depth;g.phase='plan';g.ready=[];g.enemies.forEach((m,i)=>{m.hp=i?0:1;m.block=0;m.ward=0});p.hand=['heavy'];p.en=3;assert(e.queueCard(p.id,0,g.enemies[0].id));}
for(const [cls,specs] of Object.entries(SPECIALIZATIONS))for(const [spec] of specs){
 if(!Object.hasOwn(cases,spec))continue; // New V0.55 mechanics are exercised in test_v055.js.
 const e=createEngine({actRelics:false}),g=e.startGame([cls],true,421),p=g.players[0],m=SPEC_MASTERY[spec];assert(m);assert(C[m.card]?.rarity==='legendary'&&C[m.card+'+']?.upgraded);assert(!CLASS[cls].pool.includes(m.card));assert(fs.existsSync('assets/card-'+m.card.toLowerCase()+'.svg'));
 g.phase='spec';g.depth=13;g.node='13-0';p.roomDone=false;assert(e.roomAction(p.id,'specialize',spec));assert(p.deck.includes(SPEC_CARDS[spec]));assert(!specializationMastery(p));assert(!p.deck.includes(m.card));
 victory(e,26);assert.equal(p.specMastery,spec);assert.equal(specializationMastery(p),m);assert.equal(p.deck.filter(id=>id===m.card).length,1);assert.equal(p.hp,p.max);
 const restored=createEngine();restored.setState(JSON.parse(JSON.stringify(g)));assert.equal(specializationMastery(restored.getState().players[0]),m);
 victory(e,39);assert.equal(p.deck.filter(id=>id===m.card).length,1);
 // Isolate preview from reward phase and compare palier I / II on a durable enemy.
 g.phase='plan';g.ready=[];g.relics=[];p.relics=[];p.powers={};p.blessed=0;p.hp=10;p.down=false;p.block=0;p.ward=0;p.status={poison:0,burn:0,weak:0};p.en=3;p.hand=[m.card];p.talents=[];
 const target=g.enemies[0];Object.assign(target,{hp:500,max:500,block:0,ward:0,mark:0,weak:0,poison:0,burn:0,freeze:0});g.enemies=[target];
 const [id,field,expected]=cases[spec];assert.equal(id,m.card);const actor=['protecteur','pretre'].includes(spec)?p:target;
 delete p.specMastery;const before=e.previewCard(p.id,0,target.id);p.specMastery=spec;const snapshot=JSON.stringify(g),after=e.previewCard(p.id,0,target.id);assert.equal(JSON.stringify(g),snapshot);
 const delta=(preview)=>preview.changes.find(q=>q.id===actor.id)?.delta[field]||0;
 assert.equal(delta(after)-delta(before),expected,spec);assert(e.queueCard(p.id,0,target.id));
 assert.equal((field==='hp'?actor.hp:actor[field]),(field==='hp'?(actor===p?10:500):0)+delta(after),spec+' actual vs preview');
}
console.log('PASS V0.51 : neuf maîtrises, cartes exclusives améliorables, déblocage au deuxième boss sans doublon, reprise et effets des cartes.');
