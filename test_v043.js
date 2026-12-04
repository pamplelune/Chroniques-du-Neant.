'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const {privateIPv4,privateInterfaces}=require('./private-network');
const {CLASS}=require('./engine');
for(const ip of ['10.0.0.1','172.16.0.2','192.168.1.1','100.64.0.1','100.127.255.254'])assert(privateIPv4(ip));
for(const ip of ['127.0.0.1','0.0.0.0','8.8.8.8','172.32.0.1','100.128.0.1','192.168.1.256','::1'])assert(!privateIPv4(ip));
const ip=privateInterfaces()[0]?.address;assert(ip,'Test requires a private IPv4 interface');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'chron43-'));const project=path.join(tmp,'game');let child;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function stop(){if(child&&child.exitCode===null&&child.signalCode===null)await new Promise(r=>{child.once('exit',r);child.kill()});}
(async()=>{
 fs.cpSync(__dirname,project,{recursive:true,filter:s=>!['data','node_modules','.local-port','OUVRIR_LE_JEU.url'].includes(path.basename(s))&&!path.basename(s).startsWith('.private-port-')});
 const env={...process.env,CHRONIQUES_DIRECT:'1',CHRONIQUES_PRIVATE_HOST:ip,PORT:'0',ACCOUNT_DATA_DIR:path.join(tmp,'accounts'),NODE_ENV:'development'};
 child=spawn(process.execPath,['server.js'],{cwd:project,env,stdio:['ignore','pipe','pipe']});let log='';child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);let base;for(let i=0;i<100;i++){base=log.match(/JEU PRET : (http:\/\/[^\s]+\/)/)?.[1];if(base||child.exitCode!==null)break;await sleep(100)}assert(base,log);assert.equal(new URL(base).hostname,ip);assert.equal((await(await fetch(base+'health')).json()).privateNetwork,true);assert.match(await(await fetch(base)).text(),/Bienvenue dans Les Chroniques du Néant/);assert.match(fs.readFileSync(path.join(project,'OUVRIR_LE_JEU.url'),'utf8'),new RegExp(ip));assert(!fs.existsSync(path.join(project,'.local-port')));assert(fs.existsSync(path.join(project,'.private-port-'+ip)));
 // Four independent clients, one common server, individual sessions and identical game state.
 function client(){let cookie='';return async(route,body={})=>{const r=await fetch(base+'api/'+route,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];const j=await r.json();assert.equal(r.status,200,JSON.stringify(j));return j;}}
 const clients=Array.from({length:4},client),classes=Object.keys(CLASS),members=[];for(let i=0;i<4;i++){await clients[i]('account/register',{username:'PrivateTest'+i,password:'test-only-password-123'});assert.equal((await clients[i]('account/me')).account.username,'PrivateTest'+i);members.push(await clients[i](i?'join':'create',{cls:classes[i],code:members[0]?.code,mode:'p2p'}));}assert.equal(members[0].mode,'server');assert.equal(new Set(members.map(m=>m.token)).size,4);await clients[0]('action',{...members[0],type:'start',requestId:'private-start'});const state=(await clients[0]('state',members[0])).state;assert.equal(state.players.length,4);for(let i=1;i<4;i++)assert.deepEqual((await clients[i]('state',members[i])).state,state);
 await assert.rejects(fetch('http://127.0.0.1:'+new URL(base).port+'/health',{signal:AbortSignal.timeout(1000)}));await stop();
 child=spawn(process.execPath,['server.js'],{cwd:project,env:{...env,CHRONIQUES_PRIVATE_HOST:'0.0.0.0'},stdio:'ignore'});await new Promise(r=>child.once('exit',r));assert.equal(child.exitCode,1);
 for(const name of ['REJOINDRE.bat','SOLO.bat'])assert(!/node |server\.js/.test(fs.readFileSync(name,'utf8')));assert(fs.existsSync('SOLO.html'));
 console.log('PASS V0.43 : liaison IPv4 privee verifiee, quatre comptes et clients sur un serveur, etat identique, interface interdite refusee, modes invite et solo sans Node.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await stop();fs.rmSync(tmp,{recursive:true,force:true})});
