'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createEngine,dailyChallenge,dailyScore,mergeDaily,CLASS,ENEMIES}=require('./engine');
const {mergeProfiles}=require('./accounts');
const rules=new Set(),classes=new Set(),seeds=new Set();
for(let i=0;i<12;i++){
 const day=new Date(Date.UTC(2026,11,1+i)).toISOString().slice(0,10),d=dailyChallenge(day),a=createEngine({legacyCampaign:true}),b=createEngine({legacyCampaign:true});
 rules.add(d.rule.id);classes.add(d.cls);seeds.add(d.seed);
 const s=a.startDaily(day);assert.deepEqual(s,b.startDaily(day));assert.equal(s.players.length,1);assert.equal(s.players[0].cls,d.cls);assert.equal(s.players[0].gold,d.rule.gold);assert.equal(s.players[0].max,Math.round(CLASS[d.cls].hp*d.rule.heroHp));assert.equal(s.dailyDay,day);assert.equal(s.difficulty,'normal');
 assert(a.chooseActRelic(s.actRelicOptions[0]));assert(b.chooseActRelic(b.getState().actRelicOptions[0]));assert.deepEqual(a.getState(),b.getState());
 const state=a.getState(),e=state.enemies[0];assert.equal(e.max,Math.round(ENEMIES[e.type].hp*d.rule.hp));assert.equal(e.dmg,Math.max(1,Math.round(ENEMIES[e.type].dmg*d.rule.dmg)));
 assert(state.players[0].conc>=1+d.rule.conc);
 const c=createEngine({legacyCampaign:true});c.setState(JSON.parse(JSON.stringify(state)));assert.deepEqual(c.getState(),state);assert.deepEqual(c.difficulty(),a.difficulty());
 const noRelic=createEngine({legacyCampaign:true,actRelics:false});assert.equal(noRelic.startDaily(day).players[0].conc,1+d.rule.conc);
}
assert.equal(rules.size,3);assert.equal(classes.size,4);assert.equal(seeds.size,12);assert.equal(dailyChallenge('2026-02-30'),null);assert.equal(dailyChallenge(null),null);assert.throws(()=>createEngine({legacyCampaign:true}).startDaily('oops'));
const day='2026-12-04',low={day,result:'lose',depth:3,score:999999},high={day,result:'win',depth:15,score:0};assert.deepEqual(mergeDaily([low],[high]),[{day,result:'win',depth:15,score:2000}]);assert.deepEqual(mergeDaily([{day,result:'win',depth:14},{day:'bad',result:'lose',depth:1}]),[]);assert.equal(dailyScore('lose',3),300);
assert.equal(mergeProfiles({daily:[low]},{daily:[high]}).daily[0].score,2000);assert.equal(mergeProfiles({daily:[high]},{daily:[low]}).daily[0].score,2000);
const standard=createEngine({legacyCampaign:true});standard.startGame(['guardian'],true,1234);assert.equal(standard.getState().dailyDay,undefined);assert.equal(standard.difficulty().hp,1);
const ui=fs.readFileSync('ui.js','utf8');assert(ui.includes('G.dailyDay?DAILY_SAVE_KEY:SAVE_KEY'));assert(ui.includes('if(!G?.players||G.dailyDay)return'));assert(ui.includes('if(!G.dailyDay&&G.unlockReached)'));assert(ui.includes('dailyPanel()'));assert(ui.includes('restoreDaily'));
console.log('PASS V0.44 : 12 dates deterministes, 3 modificateurs, sauvegarde quotidienne, meilleurs scores, fusion de compte et expedition classique inchangee.');
