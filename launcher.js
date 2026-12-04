'use strict';
// Bind a real free port via the game server, then open the correct browser URL.
const {fork,spawn}=require('node:child_process');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const version=require('./package.json').version;
const preferred=Number(process.env.PORT??8080);
const instance=crypto.createHash('sha256').update(path.resolve(__dirname)+'\0'+path.resolve(process.env.ACCOUNT_DATA_DIR||path.join(__dirname,'data'))).digest('hex');
const marker=path.join(__dirname,'.launcher-port');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
if(!Number.isInteger(preferred)||preferred<0||preferred>65535){console.error('Port invalide.');process.exit(1)}
let activeChild=null;
const urlFor=(p,host='localhost')=>`http://${host}:${p}/`;
// Use a direct Node HTTP request instead of fetch. Do not use a global proxy agent.
// A health check is a diagnostic, not permission to stop a server that has bound its port.
function probe(port,host='127.0.0.1'){
 return new Promise(resolve=>{
  let done=false,timer,req;
  const finish=value=>{if(done)return;done=true;clearTimeout(timer);resolve(value);};
  try{
   req=http.get({hostname:host,port,path:'/health?instance='+instance,agent:false,headers:{Connection:'close'}},res=>{
    let body='';res.setEncoding('utf8');
    res.on('data',chunk=>{body+=chunk;if(body.length>16384){finish(false);req.destroy();}});
    res.on('error',()=>finish(false));
    res.on('end',()=>{try{const j=JSON.parse(body);finish(res.statusCode===200&&j.ok===true&&j.game==='chroniques-du-neant'&&j.version===version&&j.sameInstance===true)}catch{finish(false)}});
   });
   req.on('error',()=>finish(false));
   timer=setTimeout(()=>{finish(false);req.destroy();},1500);
  }catch{finish(false)}
 });
}
function openBrowser(url,verified=true){
 console.log('\n'+(verified?'JEU PRET : ':'OUVRIR LE JEU : ')+url+'\nLaissez cette fenetre ouverte.');
 if(process.env.CHRONIQUES_NO_BROWSER==='1')return;
 let command,args;if(process.platform==='win32'){command='explorer.exe';args=[url]}else if(process.platform==='darwin'){command='open';args=[url]}else{command='xdg-open';args=[url]}
 try{const browser=spawn(command,args,{detached:true,stdio:'ignore',windowsHide:true});browser.on('error',()=>console.log('Ouvrez cette adresse dans votre navigateur : '+url));browser.unref();}catch(e){console.log('Ouverture automatique impossible : ouvrez cette adresse manuellement : '+url);}
}
async function ready(port,confirmed=false){
 // The child has already announced successful listen(). Allow security software
 // and slow machines time to respond, and check both local address forms.
 let local=false,ipv4=false;
 for(let i=0;i<5;i++){
  [local,ipv4]=await Promise.all([probe(port,'localhost'),probe(port,'127.0.0.1')]);
  if(local||ipv4)break;
  if(i<4)await sleep(250);
 }
 if(!local&&!ipv4&&!confirmed)throw Error('Le serveur existant ne peut plus etre identifie. Relancez JOUER.bat.');
 if(!local&&!ipv4){
  console.log('Le serveur a confirme son demarrage, mais le controle HTTP local a echoue.');
  console.log('Le serveur reste actif. Essayez l adresse IPv4 ci-dessous dans votre navigateur.');
  console.log('Si le navigateur affiche une erreur, communiquez son message exact.');
 }
 const url=local?urlFor(port):urlFor(port,'127.0.0.1');
 try{fs.writeFileSync(marker,String(port));}catch{}
 openBrowser(url,local||ipv4);
}
function start(port){return new Promise((resolve,reject)=>{
 const child=fork(path.join(__dirname,'server.js'),[],{cwd:__dirname,env:{...process.env,PORT:String(port),NODE_ENV:'development',CHRONIQUES_OPEN_BROWSER:'0'},stdio:['inherit','inherit','inherit','ipc']});
 let settled=false;const finish=(error,result)=>{if(settled)return;settled=true;clearTimeout(timer);if(error)reject(error);else resolve(result)};
 const timer=setTimeout(()=>{child.kill();finish(Error('Le serveur n a pas demarre. Consultez le message ci-dessus.'));},12000);
 child.on('message',m=>{if(m?.type==='chroniques-listening'){activeChild=child;finish(null,{port:m.port});}else if(m?.type==='chroniques-listen-error'){if(m.code==='EADDRINUSE'||m.code==='EACCES')finish(null,{busy:true});else finish(Error('Erreur du serveur : '+(m.code||'inconnue')));}});
 child.on('error',e=>finish(e));child.on('exit',(code,signal)=>{if(activeChild===child){activeChild=null;if(code)process.exitCode=code;}if(!settled)finish(Error('Le serveur s est arrete avant le demarrage ('+(code??signal)+').'));});
});}
async function main(){
 for(const f of ['index.html','boot.js','engine.js','network.js','account-ui.js','ui.js','style.css','server.js','accounts.js','assets/forest.webp'])if(!fs.existsSync(path.join(__dirname,f)))throw Error('Fichier manquant : '+f+'. Decompressez le ZIP en entier.');
 let previous=0;try{previous=Number(fs.readFileSync(marker,'utf8'));}catch{}
 const range=preferred===0?[]:Array.from({length:11},(_,i)=>preferred+i).filter(p=>p<=65535);
 const candidates=[...new Set([preferred,previous,...range])].filter(p=>Number.isInteger(p)&&p>0&&p<=65535);
 // Reuse only a matching version running from this exact installation/data directory.
 const existing=await Promise.all(candidates.map(async probePort=>(await Promise.all([probe(probePort),probe(probePort,'localhost')])).some(Boolean)));
 const existingIndex=existing.indexOf(true);
 if(existingIndex>=0){console.log('Le serveur de cette installation est deja actif.');await ready(candidates[existingIndex]);return;}
 // PORT=0 requests a free port directly from the OS. Otherwise try known ports first.
 const attempts=preferred===0?[0]:[...candidates,0];
 for(const port of attempts){const result=await start(port);if(result.busy){console.log('Port '+port+' indisponible : essai automatique du suivant.');continue;}try{await ready(result.port,true);return}catch(e){activeChild?.kill();throw e;}}
 throw Error('Aucun port disponible.');
}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{activeChild?.kill();});
main().catch(e=>{activeChild?.kill();console.error('\n'+e.message);process.exitCode=1;});
