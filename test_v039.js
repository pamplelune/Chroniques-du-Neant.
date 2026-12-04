'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'chron39-'));const project=path.join(tmp,'game');const sleep=ms=>new Promise(r=>setTimeout(r,ms));let child;
(async()=>{
 fs.cpSync(__dirname,project,{recursive:true,filter:src=>!['data','.launcher-port','node_modules'].includes(path.basename(src))});
 const server=path.join(project,'server.js');const src=fs.readFileSync(server,'utf8');const modified=src.replace("if(p==='/health')return json(res,200,", "if(p==='/health')return json(res,503,");assert.notEqual(src,modified);fs.writeFileSync(server,modified);
 child=spawn(process.execPath,['launcher.js'],{cwd:project,env:{...process.env,PORT:'0',ACCOUNT_DATA_DIR:path.join(tmp,'accounts'),CHRONIQUES_NO_BROWSER:'1'},stdio:['ignore','pipe','pipe']});let log='';child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);
 let url;for(let i=0;i<180;i++){url=log.match(/OUVRIR LE JEU : (http:\/\/[^\s]+\/)/)?.[1];if(url||child.exitCode!==null)break;await sleep(100)}
 assert(url,log);assert.match(log,/Le serveur reste actif/);assert.equal(child.exitCode,null);assert.equal(new URL(url).hostname,'127.0.0.1');assert.equal((await fetch(url+'health')).status,503);assert.match(await(await fetch(url)).text(),/Bienvenue dans Les Chroniques du Néant/);
 const r=await fetch(url+'api/account/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'RecoveryTester',password:'example-test-1234'})});assert.equal(r.status,200,await r.text());
 const batch=fs.readFileSync(path.join(project,'JOUER_SECOURS.bat'),'utf8');assert(batch.includes('PORT=0')&&batch.includes('node server.js')&&!batch.includes('launcher.js'));
 console.log('PASS V0.39 : controle HTTP en echec, serveur maintenu actif, adresse IPv4, menu et inscription accessibles, lanceur de secours.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{child?.kill('SIGTERM');await sleep(350);fs.rmSync(tmp,{recursive:true,force:true})});
