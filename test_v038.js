'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chron38-'));
const foreign=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/plain'});res.end('autre logiciel intact');});
let launcher,second;
function launch(port){const p=spawn(process.execPath,['launcher.js'],{env:{...process.env,PORT:String(port),ACCOUNT_DATA_DIR:dir,CHRONIQUES_NO_BROWSER:'1'},stdio:['ignore','pipe','pipe']});p.log='';p.stdout.on('data',x=>p.log+=x);p.stderr.on('data',x=>p.log+=x);return p;}
async function awaitReady(p){for(let i=0;i<120;i++){const m=p.log.match(/JEU PRET : (http:\/\/[^\s]+\/)/);if(m)return m[1];if(p.exitCode!==null)break;await sleep(100)}throw Error(p.log);}
(async()=>{
 await new Promise((resolve,reject)=>{foreign.on('error',reject);foreign.listen(0,'0.0.0.0',resolve)});
 const occupied=foreign.address().port;
 launcher=launch(occupied);const url=await awaitReady(launcher);assert.notEqual(Number(new URL(url).port),occupied);assert.match(launcher.log,/indisponible/);
 assert.equal(await (await fetch('http://127.0.0.1:'+occupied)).text(),'autre logiciel intact');
 const health=await (await fetch(url+'health')).json();assert.equal(health.version,require('./package.json').version);assert.equal(health.game,'chroniques-du-neant');
 assert.match(await (await fetch(url)).text(),/Bienvenue dans Les Chroniques du Néant/);
 const r=await fetch(url+'api/account/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'FallbackTester',password:'example-test-1234'})});assert.equal(r.status,200,await r.text());
 second=launch(occupied);assert.equal(await awaitReady(second),url);assert.match(second.log,/deja actif/);
 console.log('PASS V0.38 : port occupe, bascule automatique, service tiers intact, menu, inscription, reutilisation du serveur existant.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{second?.kill('SIGTERM');launcher?.kill('SIGTERM');foreign.close();await sleep(350);fs.rmSync(dir,{recursive:true,force:true});try{fs.unlinkSync('.launcher-port')}catch{}});
