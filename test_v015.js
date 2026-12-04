const assert=require('node:assert/strict');
const {createEngine}=require('./engine');
function setup(){let engine=createEngine({legacyCampaign:true,actRelics:false}),g=engine.startGame(['guardian'],false,73),p=g.players[0],e=g.enemies[0];g.enemies=[e];p.hand=[];e.intent='hit';e.dmg=10;e.block=30;return {engine,g,p,e};}
for(const [poison,burn] of [[5,0],[0,5],[2,3]]){let {engine,g,p,e}=setup();e.hp=5;e.poison=poison;e.burn=burn;let hp=p.hp;engine.endPrep();assert.equal(e.hp,0);assert.equal(p.hp,hp);assert.equal(e.block,30);assert(!g.cardEvents.some(ev=>ev.pid===e.id));assert.equal(g.phase,'reward');}
{let {engine,g,p,e}=setup();e.hp=20;e.poison=3;e.burn=2;let hp=p.hp;engine.endPrep();assert.equal(e.hp,15);assert.equal(e.poison,3);assert.equal(e.burn,1);assert.equal(p.hp,hp-10);assert(g.cardEvents.some(ev=>ev.pid===e.id));}
{let {engine,g,p,e}=setup();e.hp=4;e.poison=4;let other={...e,id:'e2',hp:20,max:20,poison:0,burn:0};g.enemies.push(other);let hp=p.hp;engine.endPrep();assert.equal(e.hp,0);assert.equal(p.hp,hp-10);assert(!g.cardEvents.some(ev=>ev.pid===e.id));assert(g.cardEvents.some(ev=>ev.pid===other.id));}
console.log('PASS V0.15 : poison, brûlure, cumul létal, blocage ignoré, ennemis survivants et absence d’attaque des ennemis vaincus.');
