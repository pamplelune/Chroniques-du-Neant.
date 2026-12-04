'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chron41-'));const project=path.join(dir,'game');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const foreign=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html'});res.end('<title>CEF remote debugging</title>Inspectable WebContents');});let child;
function launch(fresh='0'){let p=spawn(process.execPath,['server.js'],{cwd:project,env:{...process.env,PORT:'0',CHRONIQUES_DIRECT:'1',CHRONIQUES_FRESH_PORT:fresh,ACCOUNT_DATA_DIR:path.join(dir,'accounts'),NODE_ENV:'development'},stdio:['ignore','pipe','pipe']});p.log='';p.stdout.on('data',d=>p.log+=d);p.stderr.on('data',d=>p.log+=d);child=p;return p;}
async function ready(p){for(let i=0;i<150;i++){let url=p.log.match(/JEU PRET : (http:\/\/[^\s]+\/)/)?.[1];if(url)return url;if(p.exitCode!==null)break;await sleep(100)}throw Error(p.log);}
async function stop(p){if(p.exitCode!==null||p.signalCode!==null)return;await new Promise(r=>{p.once('exit',r);p.kill()});}
(async()=>{
 fs.cpSync(__dirname,project,{recursive:true,filter:s=>!['data','.local-port','.launcher-port','node_modules','OUVRIR_LE_JEU.url'].includes(path.basename(s))});
 await new Promise((resolve,reject)=>{foreign.on('error',reject);foreign.listen(0,'127.0.0.1',resolve)});const occupied=foreign.address().port;
 fs.writeFileSync(path.join(project,'.local-port'),String(occupied));fs.writeFileSync(path.join(project,'OUVRIR_LE_JEU.url'),'[InternetShortcut]\r\nURL=http://127.0.0.1:'+occupied+'/\r\n');
 const p=launch();const url=await ready(p);assert.notEqual(Number(new URL(url).port),occupied);assert.equal(new URL(url).hostname,'127.0.0.1');assert.match(p.log,/Port indisponible/);assert.match(await(await fetch('http://127.0.0.1:'+occupied)).text(),/CEF remote debugging/);assert.match(await(await fetch(url)).text(),/Bienvenue dans Les Chroniques du Néant/);
 const health=await(await fetch(url+'health?startup=incorrect')).json();assert.equal(health.game,'chroniques-du-neant');assert.equal(health.version,require('./package.json').version);assert.equal(health.sameStartup,false);
 assert.equal(fs.readFileSync(path.join(project,'OUVRIR_LE_JEU.url'),'utf8'),'[InternetShortcut]\r\nURL='+url+'\r\n');
 const r=await fetch(url+'api/account/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'PortTester',password:'example-test-1234'})});assert.equal(r.status,200,await r.text());await stop(p);
 const restarted=launch();assert.equal(await ready(restarted),url);await stop(restarted);
 const file=path.join(project,'server.js');let src=fs.readFileSync(file,'utf8');fs.writeFileSync(file,src.replace("sameStartup:url.searchParams.get('startup')===STARTUP_ID","sameStartup:false"));const bad=launch('1');await new Promise(r=>bad.once('exit',r));assert.equal(bad.exitCode,1,bad.log);assert.match(bad.log,/identite du jeu non confirmee/);assert(!bad.log.includes('JEU PRET :'));assert(!fs.existsSync(path.join(project,'OUVRIR_LE_JEU.url')));
 for(const f of ['JOUER.bat','JOUER_SECOURS.bat'])assert.match(fs.readFileSync(path.join(project,f),'utf8'),/PORT=0/);
 console.log('PASS V0.41 : service CEF sur IPv4, port automatique, identite unique, inscription, port stable et refus de raccourci non verifie.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(child)await stop(child);foreign.close();fs.rmSync(dir,{recursive:true,force:true})});
