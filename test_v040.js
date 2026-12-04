'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'chron40-'));const project=path.join(tmp,'game');const sleep=ms=>new Promise(r=>setTimeout(r,ms));let child;
const foreign=http.createServer((req,res)=>res.end('foreign service'));
(async()=>{
 fs.cpSync(__dirname,project,{recursive:true,filter:src=>!['data','.launcher-port','node_modules','OUVRIR_LE_JEU.url'].includes(path.basename(src))});
 // Reproduce a system that refuses to spawn any child from Node itself.
 const preload=path.join(tmp,'no-spawn.js');fs.writeFileSync(preload,"const cp=require('node:child_process');for(const name of ['spawn','fork','exec','execFile','spawnSync','execSync','execFileSync'])cp[name]=()=>{throw Object.assign(Error('spawn EPERM'),{code:'EPERM'})};");
 await new Promise((resolve,reject)=>{foreign.on('error',reject);foreign.listen(0,'0.0.0.0',resolve)});const occupied=foreign.address().port;
 child=spawn(process.execPath,['--require',preload,'local-start.js'],{cwd:project,env:{...process.env,PORT:String(occupied),ACCOUNT_DATA_DIR:path.join(tmp,'accounts')},stdio:['ignore','pipe','pipe']});let log='';child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);
 let url;for(let i=0;i<100;i++){url=log.match(/JEU PRET : (http:\/\/[^\s]+\/)/)?.[1];if(url||child.exitCode!==null)break;await sleep(100)}
 assert(url,log);assert.notEqual(Number(new URL(url).port),occupied);assert.equal(child.exitCode,null);assert.equal(await (await fetch('http://127.0.0.1:'+occupied)).text(),'foreign service');
 assert.equal(fs.readFileSync(path.join(project,'OUVRIR_LE_JEU.url'),'utf8'),'[InternetShortcut]\r\nURL='+url+'\r\n');
 assert.match(await(await fetch(url)).text(),/Bienvenue dans Les Chroniques du Néant/);
 for(const name of ['boot.js','engine.js','network.js','account-ui.js','ui.js','style.css'])assert.equal((await fetch(url+name)).status,200,name);
 const r=await fetch(url+'api/account/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'DirectTester',password:'example-test-1234'})});assert.equal(r.status,200,await r.text());
 for(const f of ['JOUER.bat','JOUER_SECOURS.bat']){const batch=fs.readFileSync(path.join(project,f),'utf8');assert(batch.includes('node server.js')&&batch.includes('CHRONIQUES_DIRECT=1')&&!batch.includes('launcher.js'));}
 console.log('PASS V0.40 : demarrage sans processus enfant, port occupe, raccourci URL, menu, scripts et inscription.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{child?.kill();foreign.close();await sleep(200);fs.rmSync(tmp,{recursive:true,force:true})});
