'use strict';const assert=require('node:assert/strict'),R=require('./renderer3d'),E=require('./engine');
let mesh=R.meshData();for(let n of ['round','facet','octagon']){assert(mesh[n].length>100);assert([...mesh[n]].every(Number.isFinite))}
for(let cls of Object.keys(E.CLASS)){let parts=R.modelParts(cls);assert(parts.length>=35,cls);assert(parts.some(p=>p.kind==='round'||p.kind==='facet'));assert(parts.some(p=>p.kind==='octagon'))}
assert.deepEqual(R.handDelta(['a','a','b'],['a','b','c','c']),{drawn:[2,3],removed:1});assert.deepEqual(R.handDelta(['a','b'],['a','b']),{drawn:[],removed:0});assert.deepEqual(R.fanAngles(8),Array(8).fill(0));assert.equal(R.fanAngles(5)[2],0);console.log('PASS V0.63 : géométrie arrondie, détails et transitions de main.');
