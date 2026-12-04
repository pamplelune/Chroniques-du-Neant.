'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createEngine,ENEMIES,BOSS_POOLS,bossForAct,ALT_BOSS_RELICS,bossMove}=require('./engine');
for(let act=1;act<=3;act++){
 const pool=BOSS_POOLS[act-1],found=new Set();for(let seed=0;seed<100;seed++){const a=bossForAct(seed,act);assert(pool.includes(a));assert.equal(a,bossForAct(seed,act));found.add(a)}assert.equal(found.size,2);
 const type=pool[1],seed=Array.from({length:100},(_,i)=>i).find(i=>bossForAct(i,act)===type);let eng=createEngine({legacyCampaign:true,actRelics:false}),g=eng.startGame(['guardian','cleric'],false,seed),p=g.players[0];let node=g.map[act*5-1][0];g.phase='map';g.mapChoices=[[node.id]];assert(eng.chooseNode(node.id));let e=g.enemies[0];assert.equal(e.type,type);assert(e.boss);assert.equal(g.enemies.length,1);assert(fs.existsSync('assets/figure-'+type+'.svg'));
 e.max=100;e.hp=54;e.block=0;e.dmg=10;p.hand=['heavy'];g.players[1].hand=[];assert(eng.queueCard(p.id,0,e.id));assert.equal(e.phase,2);assert.equal(e.intent,ENEMIES[type].phase2[0]);const move=bossMove(e,eng.difficulty());assert(move.damage>0);const restored=createEngine({legacyCampaign:true});restored.setState(JSON.parse(JSON.stringify(g)));assert.equal(restored.getState().enemies[0].type,type);
 // No reactions or shield: verify effects of the announced action.
 g.players.forEach(p=>{p.hand=[];p.block=p.ward=0;p.conc=2;p.hp=p.max;});eng.endPrep();assert(g.cardEvents.some(x=>x.enemy&&x.label===move.label));if(act===1)assert(g.players.every(p=>p.status.burn===2));if(act===2)assert(g.players.every(p=>p.status.weak===1));if(act===3)assert(g.players.every(p=>p.conc===2));
 e.hp=1;e.block=0;e.poison=1;p.hand=[];g.players[1].hand=[];let seq=g.eventSeq;eng.endPrep();assert(!g.cardEvents.some(x=>x.id>seq&&x.enemy));assert(g.relics.some(r=>r.id===ALT_BOSS_RELICS[type].id));
}
assert(fs.readFileSync('ui.js','utf8').includes('Object.values(ALT_BOSS_RELICS)'));
console.log('PASS V0.34 : sélection déterministe, trois boss alternatifs, phases, actions, sauvegardes et récompenses.');
