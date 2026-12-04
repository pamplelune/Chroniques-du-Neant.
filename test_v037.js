'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{spawn}=require('node:child_process'),os=require('node:os'),path=require('node:path');
const port=18797,base='http://localhost:'+port,dir=fs.mkdtempSync(path.join(os.tmpdir(),'chron37-'));
const env={...process.env,PORT:String(port),ACCOUNT_DATA_DIR:dir,CHRONIQUES_NO_BROWSER:'1',NODE_ENV:'development'};
const launcher=spawn(process.execPath,['launcher.js'],{env,stdio:['ignore','pipe','pipe']});let log='';launcher.stdout.on('data',x=>log+=x);launcher.stderr.on('data',x=>log+=x);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 for(let i=0;i<60&&!log.includes('JEU PRET');i++)await sleep(100);
 assert(log.includes('JEU PRET : '+base+'/'),log);
 const health=await (await fetch(base+'/health')).json();assert.deepEqual(health,{ok:true,game:'chroniques-du-neant',version:require('./package.json').version});
 const page=await fetch(base+'/');assert.equal(page.status,200);assert.match(page.headers.get('content-type'),/text\/html/);const html=await page.text();assert(html.includes('startupNotice'));assert(html.includes('Bienvenue dans Les Chroniques du Néant'));
 for(const name of [...html.matchAll(/<script src="([^"]+)"/g)].map(x=>x[1]).concat(['style.css'])){const r=await fetch(base+'/'+name);assert.equal(r.status,200,name);assert((await r.text()).length>100,name)}
 let cookie='';async function post(route,body={}){const r=await fetch(base+'/api/'+route,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];const j=await r.json();assert.equal(r.status,200,JSON.stringify(j));return j;}
 await post('account/register',{username:'LaunchTester',password:'example-test-1234'});assert.equal((await post('account/me')).account.username,'LaunchTester');await post('account/logout');await post('account/login',{username:'LaunchTester',password:'example-test-1234'});assert.equal((await post('account/me')).account.username,'LaunchTester');
 const h=await post('create',{cls:'guardian',mode:'server'});await post('join',{cls:'cleric',code:h.code});assert.equal((await post('state',h)).members.length,2);
 // The menu must render before even a slow account response resolves.
 const source=fs.readFileSync('account-ui.js','utf8');const fn=source.slice(source.indexOf('async function initAccount()'),source.indexOf('function openAccount()'));
 let events=[],resolve;const els={};const context={document:{querySelector:id=>els[id]||=( {inert:false,disabled:false})},openAccount(){},openSocial(){},renderSetup(){events.push('menu')},chroniquesReady(){events.push('ready')},chroniquesStatus(){},accountSupported:()=>true,accountApi:()=>new Promise(r=>resolve=r),activateAccount(){},accountLabel(){},restoreRoom:async()=>{},G:null,net:null,accountReady:false,accountError:''};vm.createContext(context);vm.runInContext(fn,context);const done=vm.runInContext('initAccount()',context);assert.deepEqual(events,['menu','ready']);resolve({account:null});await done;assert.equal(context.accountReady,true);assert.equal(els['#app'].inert,false);
 console.log('PASS V0.37 : lanceur et port, page HTTP et scripts, compte inscription/connexion, salon, menu avant réponse du compte.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{launcher.kill('SIGTERM');await sleep(300);fs.rmSync(dir,{recursive:true,force:true})});
