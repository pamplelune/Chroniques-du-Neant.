'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const {remoteInterfaces,privateInterfaces}=require('./private-network');
const address=(address,internal=false)=>({family:'IPv4',address,internal});
assert.deepEqual(remoteInterfaces({'Wi-Fi':[address('192.168.1.3')],'VPN autorise':[address('100.64.1.4'),address('8.8.8.8')],'Virtual adapter':[address('127.0.0.1',true)],'Ethernet':[address('100.64.1.5')]}),[{name:'VPN autorise',address:'100.64.1.4'}]);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'cdn64-'));const project=path.join(temp,'game');let child;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 fs.cpSync(__dirname,project,{recursive:true,filter:s=>!['data','OUVRIR_LE_JEU.url','.local-port','node_modules'].includes(path.basename(s))&&!path.basename(s).startsWith('.private-port-')});
 const ip=privateInterfaces()[0]?.address;assert(ip,'Interface privee requise pour le test');
 child=spawn(process.execPath,['server.js'],{cwd:project,env:{...process.env,PORT:'0',CHRONIQUES_DIRECT:'1',CHRONIQUES_REMOTE:'1',CHRONIQUES_PRIVATE_HOST:ip,ACCOUNT_DATA_DIR:path.join(temp,'data'),NODE_ENV:'development'},stdio:['ignore','pipe','pipe']});
 let log='',base;child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);for(let i=0;i<100;i++){base=log.match(/JEU PRET : (http:\/\/[^\s]+\/)/)?.[1];if(base||child.exitCode!==null)break;await wait(100)}assert(base,log);
 assert.equal((await(await fetch(base+'health?network=1')).json()).networkMode,'remote-private');assert.equal(new URL(base).hostname,ip);
 const page=await fetch(base+'invitation?salon=ABCDEFGH');assert.equal(page.status,200);assert.match(page.headers.get('content-security-policy'),/default-src 'self'/);assert.match(await page.text(),/Choisir mon personnage/);assert.equal((await fetch(base+'invitation.js')).status,200);
 async function post(route,body,expected=200){const res=await fetch(base+'api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await res.json();assert.equal(res.status,expected,JSON.stringify(j));return j;}
 const check=(kind,code,expected)=>post('invitation',{kind,code},expected);
 assert.deepEqual(await check('coop','00000000'),{available:false});await check('arena','invalid',400);await check('other','00000000',400);
 const host=await post('create',{cls:'guardian',mode:'p2p'});assert.equal(host.mode,'server');assert.deepEqual(await check('coop',host.code),{available:true});const guest=await post('join',{cls:'necromancer',code:host.code});assert.notEqual(host.token,guest.token);await post('action',{...host,type:'start',requestId:'start'});assert.deepEqual(await check('coop',host.code),{available:false});const a=await post('state',host),b=await post('state',guest);assert.deepEqual(a.state,b.state);
 for(const size of [1,2]){const arena=await post('arena/create',{size,cls:'guardian'});assert.deepEqual(await check('arena',arena.code),{available:true});for(let i=1;i<size*2;i++)await post('arena/join',{code:arena.code,cls:'necromancer'});assert.deepEqual(await check('arena',arena.code),{available:false});await post('arena/start',arena);assert.deepEqual(await check('arena',arena.code),{available:false});}
 assert.match(fs.readFileSync('MENU_AVANCE.bat','utf8'),/DISTANCE\.bat/);assert.match(fs.readFileSync('DISTANCE.bat','utf8'),/private-start\.js --remote/);assert.match(fs.readFileSync('arena-ui.js','utf8'),/searchParams\.set\('arene',net\.code\)/);
 console.log('PASS V0.64 : interfaces virtuelles, serveur prive, invitations valides et fermees, coop synchronisee, arenes 1v1 et 2v2. Simulation locale uniquement.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(child&&child.exitCode===null&&child.signalCode===null)await new Promise(r=>{child.once('exit',r);child.kill()});fs.rmSync(temp,{recursive:true,force:true})});
