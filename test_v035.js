'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{spawn}=require('node:child_process');
const {C,CLASS,ENEMIES}=require('./engine');
const PORT=18795,base='http://127.0.0.1:'+PORT;
const srv=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:String(PORT)},stdio:'ignore'});
let seq=0;
async function post(route,body){const r=await fetch(base+'/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return [r.status,await r.json()]}
async function success(route,body){const [status,r]=await post(route,body);assert.equal(status,200,JSON.stringify(r));return r}
const state=async p=>(await success('state',p)).state;
const action=(p,s,type,extra={})=>({...p,type,requestId:'v035-'+(++seq),context:s?{phase:s.phase,depth:s.depth,turn:s.turn,windowId:s.windowId}:null,...extra});
(async()=>{
 for(let i=0;i<60;i++){try{if((await fetch(base+'/health')).ok)break}catch{}await new Promise(r=>setTimeout(r,80))}
 const [guardian,shadow,arcanist,cleric]=Object.keys(CLASS);
 const h=await success('create',{cls:guardian,mode:'server',difficulty:'hard'});
 const group=[h];for(const cls of [shadow,arcanist,cleric])group.push(await success('join',{cls,code:h.code}));
 assert.equal((await post('join',{cls:guardian,code:h.code}))[0],400);
 assert.equal((await post('action',action(group[1],null,'start')))[0],400);
 await success('action',action(h,null,'start'));
 let s=await state(h);assert.equal(s.players.length,4);assert.equal(s.difficulty,'hard');assert.equal(s.phase,'actRelic');
 await Promise.all(group.map(p=>success('action',action(p,s,'vote',{id:s.actRelicOptions[0]}))));
 s=await state(h);assert.equal(s.phase,'plan');
 for(const p of group)assert.deepEqual(await state(p),s);
 // Four distinct clients act on the same phase, without sharing credentials.
 let first=action(h,s,'ready');await Promise.all([success('action',first),...group.slice(1).map(p=>success('action',action(p,s,'ready')))]);
 assert.equal((await success('action',first)).duplicate,true);
 s=await state(h);if(s.phase==='react'){for(let i=0;i<8&&s.phase==='react';i++){let eligible=s.players.find(p=>!p.down&&!s.reactPassed.includes(p.id)&&p.conc>0&&p.hand.some(id=>C[id]?.react&&p.conc>=C[id].cc));assert(eligible);await success('action',action(group[Number(eligible.id.slice(1))-1],s,'ready'));s=await state(h)}}
 assert.equal(s.turn,2);assert.equal(s.phase,'plan');for(const p of group)assert.deepEqual(await state(p),s);
 assert.equal((await post('action',action(group[1],{...s,turn:1},'ready')))[0],400);
 assert.equal((await post('state',{code:h.code,token:'invalid'}))[0],400);
 // Verify every asset is actually reachable via the HTTP server, including uppercase bosses/elite names.
 for(const f of fs.readdirSync('assets').filter(f=>/\.(svg|webp)$/.test(f))){let r=await fetch(base+'/assets/'+f);assert.equal(r.status,200,f);assert((await r.arrayBuffer()).byteLength>0,f)}
 for(const id of Object.keys(ENEMIES))assert(fs.existsSync('assets/art-'+id+'.webp'),id);
 assert.equal((await fetch(base+'/package.json')).status,404);
 // Four-party P2P signaling, role restrictions, no engine on signaling server.
 const ph=await success('create',{cls:guardian,mode:'p2p'});const guests=[];for(const cls of [shadow,arcanist,cleric])guests.push(await success('join',{cls,code:ph.code}));
 for(const g of guests)await success('signal',{...g,to:'p1',signal:{kind:'hello'}});
 let mail=await success('signal',ph);assert.equal(mail.signals.length,3);assert.equal(new Set(mail.signals.map(m=>m.from)).size,3);
 assert.equal((await post('signal',{...guests[0],to:guests[1].pid,signal:{kind:'hello'}}))[0],400);
 assert.equal((await post('signal',{...guests[0],to:'p1',signal:{kind:'offer',description:{type:'offer',sdp:'invalid role'}}}))[0],400);
 let answers=[];for(const g of guests){answers.push(...(await success('signal',{...ph,to:g.pid,signal:{kind:'offer',description:{type:'offer',sdp:'test'}}})).signals);const r=await success('signal',g);assert.equal(r.signals[0].from,'p1');await success('signal',{...g,to:'p1',signal:{kind:'answer',description:{type:'answer',sdp:'test'}}})}
 answers.push(...(await success('signal',ph)).signals);assert.equal(answers.length,3);assert.equal(new Set(answers.map(m=>m.from)).size,3);
 await success('signal',{...ph,start:true,expectedClasses:[guardian,shadow,arcanist,cleric]});assert.equal(await state(ph),null);
 console.log('PASS V0.35 : quatre clients central, vote, tour synchronisé, rejet actions périmées, accès aux ressources HTTP, signalisation P2P quatre joueurs et rôles.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>srv.kill());
