'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createEngine,DIFFICULTIES,difficultyId,ENEMIES}=require('./engine');
for(const [id,m] of Object.entries(DIFFICULTIES)){
 const e=createEngine({legacyCampaign:true,actRelics:false}),g=e.startGame(['guardian','cleric'],true,73,false,[],[],id);
 assert.equal(g.difficulty,id);assert(Math.abs(e.difficulty().hp-1.45*m.hp)<1e-9);assert(Math.abs(e.difficulty().dmg-1.08*m.dmg)<1e-9);
 for(const a of g.enemies){assert.equal(a.max,Math.round(ENEMIES[a.type].hp*e.difficulty().hp));assert.equal(a.dmg,Math.max(1,Math.round(ENEMIES[a.type].dmg*e.difficulty().dmg)))}
 const r=createEngine({legacyCampaign:true});r.setState(JSON.parse(JSON.stringify(g)));assert.deepEqual(r.difficulty(),e.difficulty());
 delete g.difficulty;r.setState(g);assert.equal(r.getState().difficulty,'normal');
}
assert.equal(difficultyId('__proto__'),'normal');
const all=new Set();for(let i=1;i<=200;i++){const e=createEngine({legacyCampaign:true,actRelics:false}),g=e.startGame(['guardian','shadow'],true,i*7919);for(let depth of [3,7,12]){g.phase='map';g.mapChoices=[[`${depth}-0`]];assert(e.chooseNode(`${depth}-0`));g.enemies.forEach(x=>all.add(x.type));}}
for(const id of ['frostwolf','reefserpent','goldsentinel']){assert(all.has(id));assert(fs.existsSync('assets/art-'+id+'.webp'));assert(ENEMIES[id].patterns.length>=3)}
assert(fs.readFileSync('network.js','utf8').includes('peerDifficulty=difficultyId(data.difficulty)'));assert(fs.readFileSync('server.js','utf8').includes('difficulty:room.difficulty'));
console.log('PASS V0.29 : quatre difficultés, échelle cumulée, migration, variantes et configuration réseau.');
