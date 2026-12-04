'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');
const {createEngine,CLASS}=require('./engine');
const ids=['man','woman','nonbinary'];
for(const cls of Object.keys(CLASS)){
 const baseline=createEngine({legacyCampaign:true}).startGame([cls],true,123).players[0];
 for(const gender of ids)for(const appearance of ['classic','alternate']){
  const e=createEngine({legacyCampaign:true}),p=e.startGame([cls],true,123,false,[],[{gender,appearance}]).players[0];
  assert.equal(p.gender,gender);assert.equal(p.appearance,appearance);assert.equal(p.hp,baseline.hp);assert.deepEqual(p.deck,baseline.deck);
  const restored=createEngine({legacyCampaign:true});restored.setState(JSON.parse(JSON.stringify(e.getState())));assert.equal(restored.getState().players[0].gender,gender);assert.equal(restored.getState().players[0].appearance,appearance);
 }
 assert(fs.statSync('assets/variant-'+cls+'.webp').size>1000);
}
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cdn-identity-')),port=18825,base='http://127.0.0.1:'+port;
const srv=spawn(process.execPath,['server.js'],{env:{...process.env,NODE_ENV:'test',ACCOUNT_DATA_DIR:dir,PORT:String(port)},stdio:'ignore'});
async function post(route,body={}){const r=await fetch(base+'/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return {status:r.status,data:await r.json()}}
(async()=>{for(let i=0;i<80;i++){try{if((await fetch(base+'/health')).ok)break}catch{}await new Promise(r=>setTimeout(r,60))}
assert.equal((await post('create',{cls:'guardian',gender:'invalid'})).status,400);
assert.equal((await post('create',{cls:'guardian',appearance:'invalid'})).status,400);
const h=await post('create',{cls:'guardian',gender:'woman',appearance:'alternate',mode:'server'});assert.equal(h.status,200);
const j=await post('join',{code:h.data.code,cls:'cleric',gender:'nonbinary',appearance:'classic'});assert.equal(j.status,200);
assert.equal((await post('action',{...h.data,type:'start',requestId:'start'})).status,200);
let s=(await post('state',h.data)).data;assert.equal(s.members[1].gender,'nonbinary');assert.equal(s.state.players[0].appearance,'alternate');assert.equal(s.state.players[1].gender,'nonbinary');
const peer=await post('create',{cls:'shadow',mode:'p2p',gender:'man',appearance:'alternate'});assert.equal(peer.status,200);const start=await post('signal',{...peer.data,start:true});assert.equal(start.status,200);assert.equal(start.data.members[0].appearance,'alternate');assert.equal(start.data.members[0].gender,'man');
console.log('PASS V0.25 : trois genres et deux apparences pour chaque classe, statistiques identiques, sauvegarde sérialisée, validation serveur, transmission salon P2P.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{srv.once('exit',()=>fs.rmSync(dir,{recursive:true,force:true}));srv.kill()});
