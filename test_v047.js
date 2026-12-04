'use strict';
const assert=require('node:assert/strict');
const {createEngine,validRunMap}=require('./engine');
const patterns=new Set();
for(let seed=1;seed<=64;seed++){
 const g=createEngine().startGame(['guardian','shadow','arcanist','cleric'],true,seed), rows=g.map;
 assert(validRunMap(g));assert.deepEqual(rows,createEngine().startGame(['guardian','shadow','arcanist','cleric'],true,seed).map);
 patterns.add(JSON.stringify(rows.map(r=>r.map(n=>n.next))));
 for(let i=0;i<rows.length-1;i++){
  const row=rows[i],next=rows[i+1];
  for(const n of row){assert(n.next.length);assert.equal(new Set(n.next).size,n.next.length);assert(n.next.every(id=>next.some(q=>q.id===id)));if(row.length===3&&next.length===3)assert.equal(n.next.length,2);}
  for(const n of next)assert(row.some(q=>q.next.includes(n.id)));
 }
 for(let i=0;i<3;i++){const world=rows.slice(i*13,i*13+13);assert.equal(world.filter(r=>r.every(n=>['combat','elite'].includes(n.type))).length,10);assert.equal(world.filter(r=>r.every(n=>!['combat','elite','boss'].includes(n.type))).length,2);assert.equal(world[12][0].type,'boss');}
}
assert(patterns.size>2);
console.log('PASS V0.47 : 64 graines, chemins deterministes et accessibles, deux branches par noeud, dix combats + deux preparations + boss.');
