'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ui=fs.readFileSync('ui.js','utf8'),css=fs.readFileSync('style.css','utf8');
const code=ui.slice(ui.indexOf('const BATTLE_SCENES='),ui.indexOf('function renderScene(){'));
const pick=vm.runInNewContext(code+'\nbattleScene');
const names=new Set();
for(let act=1;act<=3;act++)for(let kind of ['combat','elite','boss']){
 const s={depth:(act-1)*5+(kind==='boss'?5:2),elite:kind==='elite',enemies:[{boss:kind==='boss'}]};const before=JSON.stringify(s);const v=pick(s);
 assert.equal(v.id,`${act}-${kind}`);assert.equal(JSON.stringify(s),before);names.add(v.name);
 const file=`scene-${v.id}.svg`;assert(fs.readFileSync('assets/'+file,'utf8').startsWith('<svg'));assert(css.includes(`assets/${file}`));
 assert.equal(pick(JSON.parse(before)).id,v.id);
}
assert.equal(names.size,9);assert.equal(pick({depth:1}).id,'1-combat');
assert(ui.includes('data-scene="${scene.id}"'));assert(ui.includes('dataset.compactHud'));assert(ui.includes('dataset.plainScene'));assert(css.includes('data-compact-hud=true'));assert(css.includes('data-plain-scene=true'));
console.log('PASS V0.42 : neuf scènes, états sérialisés identiques, options PC et décors simplifiés.');
