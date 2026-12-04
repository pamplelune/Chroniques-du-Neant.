'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'cdn65-'));let child;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const env={...process.env,PORT:'0',ACCOUNT_DATA_DIR:temp,CHRONIQUES_ACCESS_CODE:''};
 const bad=spawn(process.execPath,['hosted-start.js'],{env,stdio:'ignore'});await new Promise(r=>bad.once('exit',r));assert.notEqual(bad.exitCode,0);
 const secret='test-only-very-long-group-code';
 child=spawn(process.execPath,['hosted-start.js'],{env:{...env,CHRONIQUES_ACCESS_CODE:secret},stdio:['ignore','pipe','pipe']});
 let log='',port;child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);
 for(let i=0;i<100;i++){port=log.match(/localhost:(\d+)/)?.[1];if(port||child.exitCode!==null)break;await wait(100)}assert(port,log);
 const base='http://127.0.0.1:'+port+'/',authorization='Basic '+Buffer.from('amis:'+secret).toString('base64');
 assert.equal((await(await fetch(base+'health?network=1')).json()).networkMode,'internet');
 for(const route of ['', 'invitation','engine.js','assets/forest.webp','api/create','api/account/me','api/arena/create']){
  const r=await fetch(base+route,{method:route.startsWith('api/')?'POST':'GET'});assert.equal(r.status,401,route);assert.match(r.headers.get('www-authenticate'),/Basic/);
 }
 assert.equal((await fetch(base,{headers:{Authorization:'Basic '+Buffer.from('amis:wrong').toString('base64')}})).status,401);
 assert.match(await(await fetch(base,{headers:{Authorization:authorization}})).text(),/Bienvenue dans Les Chroniques du Néant/);
 function client(){let cookie='';return async(route,body={})=>{const r=await fetch(base+'api/'+route,{method:'POST',headers:{Authorization:authorization,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});const sc=r.headers.get('set-cookie');if(sc){assert.match(sc,/; Secure/);assert.match(sc,/HttpOnly/);cookie=sc.split(';')[0];}const j=await r.json();assert.equal(r.status,200,JSON.stringify(j));return j;}}
 const clients=Array.from({length:4},client),classes=['guardian','shadow','arcanist','necromancer'],members=[];
 for(let i=0;i<4;i++){await clients[i]('account/register',{username:'InternetTest'+i,password:'test-password-only-123'});assert.equal((await clients[i]('account/me')).account.username,'InternetTest'+i);members.push(await clients[i](i?'join':'create',{cls:classes[i],code:members[0]?.code,mode:'p2p'}));if(i===0)assert.deepEqual(await clients[1]('invitation',{kind:'coop',code:members[0].code}),{available:true});}
 assert.equal(members[0].mode,'server');assert.deepEqual(await clients[1]('invitation',{kind:'coop',code:members[0].code}),{available:false});await clients[0]('action',{...members[0],type:'start',requestId:'hosted-start'});const state=(await clients[0]('state',members[0])).state;assert.equal(state.players.length,4);for(let i=1;i<4;i++)assert.deepEqual((await clients[i]('state',members[i])).state,state);
 for(const size of [1,2]){const arena=await clients[0]('arena/create',{size,cls:classes[0]});assert.deepEqual(await clients[1]('invitation',{kind:'arena',code:arena.code}),{available:true});for(let i=1;i<size*2;i++)await clients[i]('arena/join',{code:arena.code,cls:classes[i]});await clients[0]('arena/start',arena);assert.deepEqual(await clients[1]('invitation',{kind:'arena',code:arena.code}),{available:false});}
 assert.match(fs.readFileSync('render.yaml','utf8'),/startCommand: npm run start:internet/);assert.match(fs.readFileSync('MENU_AVANCE.bat','utf8'),/123456/);assert.match(fs.readFileSync('REJOINDRE.html','utf8'),/u.protocol==='https:'/);
 console.log('PASS V0.65 : code obligatoire, refus sans authentification, comptes distincts et cookies Secure, invitations, coop et PvP via serveur central. Test HTTP local derrière TLS simulé, aucun déploiement.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(child&&child.exitCode===null&&child.signalCode===null)await new Promise(r=>{child.once('exit',r);child.kill()});fs.rmSync(temp,{recursive:true,force:true})});
