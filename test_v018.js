'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {createEngine,C}=require('./engine');
function setup(){let engine=createEngine({legacyCampaign:true,actRelics:false}),g=engine.startGame(['guardian','shadow','arcanist','cleric'],true,73);for(let p of g.players){p.hand=[];p.en=3;p.conc=0}for(let e of g.enemies){e.hp=e.max=200;e.block=3;}return {engine,g,e:g.enemies[0],p:g.players[0]};}
{
let {engine,g,e,p}=setup();p.hand=['heavy'];e.mark=1;e.freeze=1;p.status.weak=1;p.powers={damage:2};let before=JSON.stringify(g),preview=engine.previewCard(p.id,0,e.id);assert.equal(JSON.stringify(g),before);assert.equal(engine.getState(),g);assert.deepEqual(engine.previewCard(p.id,0,e.id),preview);let predicted=preview.changes.find(q=>q.id===e.id);assert(engine.queueCard(p.id,0,e.id));assert.equal(predicted.hp,e.hp);assert.equal(predicted.block,e.block);assert.equal(predicted.delta.mark,-1);assert.equal(predicted.delta.freeze,-1);assert.equal(engine.previewCard(p.id,0,e.id),null);
}
{
let {engine,g,e}=setup(),p=g.players[1];p.hand=['venom'];p.powers={poison:1};let prediction=engine.previewCard(p.id,0,e.id);assert.equal(prediction.changes.find(x=>x.id===e.id).delta.poison,3);assert.equal(engine.previewCard(p.id,0,'invalid'),null);e.hp=1; e.block=0;assert(engine.previewCard(p.id,0,e.id).changes.find(x=>x.id===e.id).defeated);assert.equal(e.hp,1);
}
{
let {engine,g,p}=setup();p.hand=['sharedBastion'];let prediction=engine.previewCard(p.id,0);assert.equal(prediction.changes.length,4);assert(prediction.changes.every(x=>x.delta['power:block']===2));assert(g.players.every(x=>!Object.keys(x.powers).length));assert(engine.queueCard(p.id,0));assert(g.players.every(x=>x.powers.block===2));
}
{
let {engine,g}=setup(),p=g.players[2];p.hand=['chain'];assert.equal(engine.previewCard(p.id,0).changes.length,g.enemies.length);g.phase='react';assert.equal(engine.previewCard(p.id,0),null);
}
// Check the actual pile modal: counts, grouping, sorted names and no hidden draw order.
{
let {g,p}=setup();p.draw=['heavy','bastion','heavy'];let dialog={innerHTML:'',querySelector:()=>({}),addEventListener:()=>{},showModal(){this.open=true;}};let ctx={G:g,selected:0,C,cardArt:x=>x,rarityTag:c=>c.rarity,document:{createElement:()=>dialog,body:{append:()=>{}}}};let source=fs.readFileSync('ui.js','utf8');vm.createContext(ctx);vm.runInContext(source.slice(source.indexOf('function openPile('),source.indexOf('function renderScene('))+";openPile('draw')",ctx);assert(dialog.open);assert(dialog.innerHTML.includes('Pioche (ordre masqué) · 3'));assert(dialog.innerHTML.includes('Frappe lourde ×2'));assert(dialog.innerHTML.indexOf('Bastion ×1')<dialog.innerHTML.indexOf('Frappe lourde ×2'));
}
console.log('PASS V0.18 : prévisions sans mutation, blocages, combos, altérations, pouvoirs collectifs, zones, cibles invalides et consultation des piles.');
