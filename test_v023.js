'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');
const {createEngine,MASTERY_STARTERS,ALTERNATE_STARTERS}=require('./engine');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cdn-loadouts-')),port=18801,base='http://127.0.0.1:'+port;
const srv=spawn(process.execPath,['server.js'],{env:{...process.env,NODE_ENV:'test',ACCOUNT_DATA_DIR:dir,PORT:String(port)},stdio:'ignore'});
async function post(route,body={},cookie=''){const r=await fetch(base+'/api/'+route,{method:'POST',headers:{'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(body)});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
(async()=>{for(let i=0;i<80;i++){try{if((await fetch(base+'/health')).ok)break}catch{}await new Promise(r=>setTimeout(r,60))}
assert.equal((await post('create',{cls:'guardian',loadout:'mastery'})).status,400);
const a=await post('account/register',{username:'TestMastery',password:'MotDePasseTest123'});assert.equal(a.status,200);
assert.equal((await post('create',{cls:'guardian',loadout:'alternate'},a.cookie)).status,400);
const synced=await post('account/sync',{accountId:a.data.account.id,profile:{seen:{'42:p1:guardian':{damage:2000},'42:p2:shadow':{damage:200}}}},a.cookie);assert.equal(synced.status,200);
assert.equal((await post('create',{cls:'shadow',loadout:'mastery'},a.cookie)).status,400);
const h=await post('create',{cls:'guardian',loadout:'mastery',mode:'server'},a.cookie);assert.equal(h.status,200);
const j=await post('join',{code:h.data.code,cls:'shadow',loadout:'alternate'},a.cookie);assert.equal(j.status,200);
assert.equal((await post('action',{...h.data,type:'start',requestId:'start'})).status,200);
const s=(await post('state',h.data)).data;assert.equal(s.members[0].loadout,'mastery');assert(s.state.players[0].deck.includes(MASTERY_STARTERS.guardian[1]));assert(s.state.players[1].deck.includes(ALTERNATE_STARTERS.shadow[1]));
const peer=await post('create',{cls:'guardian',mode:'p2p',loadout:'mastery'},a.cookie);assert.equal(peer.status,200);const start=await post('signal',{...peer.data,start:true});assert.equal(start.status,200);const e=createEngine({legacyCampaign:true});e.startGame(start.data.members.map(m=>m.cls),true,1,false,start.data.members.map(m=>m.loadout));assert(e.getState().players[0].deck.includes(MASTERY_STARTERS.guardian[1]));console.log('PASS V0.23 : contrôle des déblocages, variantes dans les decks réseau, transmission P2P.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{srv.once('exit',()=>fs.rmSync(dir,{recursive:true,force:true}));srv.kill()});
