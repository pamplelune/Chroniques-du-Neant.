'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {createEngine,C,ENEMIES,CLASS}=require('./engine');
const source=fs.readFileSync('ui.js','utf8');
const status=vm.runInNewContext(source.slice(source.indexOf('function statusChip('),source.indexOf('function cardReason('))+';actorStatuses');
const theme=vm.runInNewContext(source.slice(source.indexOf('function effectTheme('),source.indexOf('function actorElement('))+';effectTheme');
for(const id of [...Object.keys(CLASS),...Object.keys(ENEMIES)]){const svg=fs.readFileSync('assets/figure-'+id+'.svg','utf8');assert(!/<rect\b[^>]*fill="url\(#(?:g|v|a)\)"/.test(svg));assert(svg.includes('<path'));}
assert(status({status:{weak:1,poison:3}}).includes('data-status-help'));assert(status({status:{weak:1}}).includes('25 %'));assert(status({freeze:2,mark:1},true).includes('5 dégâts'));
for(const [id,t] of [['firebolt','fire'],['frost','ice'],['spark','lightning'],['venom','poison'],['bastion','shield'],['heal','holy'],['heavy','physical']])assert.equal(theme(C[id],{}),t);
assert.equal(theme({type:'Magie'},{enemy:true,label:'Venin abyssal'}),'poison');assert.equal(theme({type:'Magie'},{enemy:true,label:'Flamme spectrale'}),'fire');
let engine=createEngine({legacyCampaign:true,actRelics:false}),g=engine.startGame(['guardian'],false,73),p=g.players[0],e=g.enemies[0];g.enemies=[e];e.hp=e.max=100;e.intent='hex';p.hand=[];engine.endPrep();assert.equal(p.status.weak,1,'Faiblesse doit survivre à la malédiction ennemie');p.hand=['heavy'];let before=e.hp;assert(engine.queueCard(p.id,0,e.id));assert.equal(before-e.hp,Math.round(C.heavy.fx[0][1]*.75));e.intent='guard';p.hand=[];engine.endPrep();assert.equal(p.status.weak,0,'Faiblesse expire après le tour affecté');
assert(source.includes('id="statusHelp"'));assert(source.includes('ev.stopPropagation()'));assert(source.includes("assetPath('figure-'+q.cls"));
console.log('PASS V0.14 : silhouettes transparentes, thèmes élémentaires, aide des altérations et durée de Faiblesse.');
