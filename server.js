'use strict';
const http=require('node:http'), fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),os=require('node:os');
const {createEngine,CLASS,masteryRank,masteryXP,difficultyId,ascensionUnlocked}=require('./engine.js');
const handleAccount=require('./accounts').createAccounts({roomOpen:code=>{const r=rooms.get(code);return !!r&&!r.started&&!r.engine&&r.members.length<4;},roomInvite:(code,token,id)=>{const r=rooms.get(code),h=r?.members[0];return !!r&&!r.started&&!r.engine&&r.members.length<4&&h?.token===token&&h?.accountId===id;}});
const rooms=new Map(), buckets=new Map(), PORT=Number(process.env.PORT??8080);
const VERSION=require('./package.json').version;
const hosted=process.env.CHRONIQUES_HOSTED==='1';
const gate=hosted?require('./hosted-access').createAccess(process.env.CHRONIQUES_ACCESS_CODE):null;
const STARTUP_ID=crypto.randomBytes(24).toString('hex');
const INSTANCE=crypto.createHash('sha256').update(path.resolve(__dirname)+'\0'+path.resolve(process.env.ACCOUNT_DATA_DIR||path.join(__dirname,'data'))).digest('hex');
const TTL=4*60*60*1000, MAX_ROOMS=250;
const random=()=>crypto.randomBytes(24).toString('hex');
const arenaService=require('./arena.js').service(random);
function code(){let c;do{c=crypto.randomBytes(4).toString('hex').toUpperCase()}while(rooms.has(c));return c}
function member(room,cls,loadout,gender,appearance){let m={loadout,gender,appearance,pid:'p'+(room.members.length+1),cls,token:random(),seen:Date.now(),requests:new Map(),signals:[]};room.members.push(m);room.version++;return m}
function json(res,status,body){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body))}
async function body(req,limit=65536){let s='';for await(let c of req){s+=c;if(s.length>limit)throw Error('Requête trop longue')}return JSON.parse(s||'{}')}
function auth(code,token){let room=rooms.get(code);let m=room?.members.find(m=>m.token===token);if(!room||!m)throw Error('Salon expiré ou accès invalide');m.seen=room.seen=Date.now();return [room,m]}
function snapshot(room){return {version:room.version,mode:room.mode,started:room.started||!!room.engine,scale:room.scale,difficulty:room.difficulty,members:room.members.map(({pid,cls,loadout,gender,appearance,seen})=>({pid,cls,loadout,gender,appearance,online:Date.now()-seen<15000})),state:room.engine?.getState()||null}}
function rate(req){let k=req.socket.remoteAddress, now=Date.now(),b=buckets.get(k);if(!b||now-b.start>10000){b={start:now,n:0};buckets.set(k,b)}return ++b.n<=500}
const allowed={'/invitation':'invitation.html','/invitation.js':'invitation.js','/renderer3d.js':'renderer3d.js','/arena.js':'arena.js','/arena-ui.js':'arena-ui.js','/':'index.html','/boot.js':'boot.js','/index.html':'index.html','/engine.js':'engine.js','/network.js':'network.js','/ui.js':'ui.js','/style.css':'style.css','/account-ui.js':'account-ui.js'};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{try{
res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'");
let url=new URL(req.url,'http://localhost'),p=url.pathname;
if(p==='/health')return json(res,200,{ok:true,game:'chroniques-du-neant',version:VERSION,...(privateHost?{privateNetwork:true}:{}),...(hosted?{internetHosted:true}:{}),...(url.searchParams.get('network')==='1'?{networkMode:privateHost?(process.env.CHRONIQUES_REMOTE==='1'?'remote-private':'private'):(direct?'local':hosted?'internet':'hosted')} : {}),...(url.searchParams.has('instance')?{sameInstance:url.searchParams.get('instance')===INSTANCE}:{}),...(url.searchParams.has('startup')?{sameStartup:url.searchParams.get('startup')===STARTUP_ID}:{})});
if(gate&&!gate(req,res))return;
if(p.startsWith('/api/')){
if(req.method!=='POST')return json(res,405,{error:'Méthode invalide'});
if(!rate(req))return json(res,429,{error:'Trop de requêtes'});
if(req.headers['sec-fetch-site']==='cross-site')return json(res,403,{error:'Origine non autorisée'});
let b=await body(req,(p==='/api/account/sync'||p==='/api/account/save/put')?1048576:65536);
if(p==='/api/invitation'){
 if(!['coop','arena'].includes(b.kind)||typeof b.code!=='string'||!/^[0-9A-F]{8}$/.test(b.code))return json(res,400,{error:'Invitation invalide'});
 if(b.kind==='arena')return json(res,200,arenaService('invitation',{code:b.code}));
 const r=rooms.get(b.code);return json(res,200,{available:!!r&&!r.started&&!r.engine&&r.members.length<4&&Date.now()-r.seen<TTL});
}
if(p.startsWith('/api/arena/'))return json(res,200,arenaService(p.slice('/api/arena/'.length),b));
if(p.startsWith('/api/account/'))return await handleAccount(req,res,p.slice('/api/account/'.length),b,json);
if(p==='/api/create'||p==='/api/join'){
if(!Object.hasOwn(CLASS,b.cls))throw Error('Classe invalide');const gender=b.gender??null,appearance=b.appearance??'classic';if(gender!==null&&!['man','woman','nonbinary'].includes(gender))throw Error('Genre invalide');if(!['classic','alternate','astral','void'].includes(appearance))throw Error('Apparence invalide');const loadout=b.loadout??'default';if(!['default','alternate','mastery'].includes(loadout))throw Error('Compétence de départ invalide');const level=masteryRank(masteryXP(handleAccount.profile(req)?.classes?.[b.cls])).level;if(level<({classic:1,alternate:1,astral:10,void:20}[appearance]))throw Error('Apparence verrouillée');if(level<(loadout==='mastery'?5:loadout==='alternate'?2:1))throw Error('Compétence verrouillée : connectez-vous et synchronisez votre maîtrise.');let room;
if(p==='/api/create'){const mode=difficultyId(b.difficulty);if(mode.startsWith('asc')&&Number(mode.slice(3))>ascensionUnlocked(handleAccount.profile(req)))throw Error('Ascension verrouillée : une victoire sur votre compte est requise.');if(rooms.size>=MAX_ROOMS)throw Error('Trop de salons');room={code:code(),members:[],version:0,engine:null,mode:b.mode==='p2p'&&!privateHost&&!hosted?'p2p':'server',started:false,scale:b.scale!==false,difficulty:difficultyId(b.difficulty),seen:Date.now()};rooms.set(room.code,room)}else{room=rooms.get(b.code);if(!room||room.engine||room.started||room.members.length>=4)throw Error('Salon inaccessible, complet ou déjà lancé')}
let m=member(room,b.cls,loadout,gender,appearance);m.accountId=handleAccount.identity(req);room.seen=Date.now();return json(res,200,{code:room.code,pid:m.pid,token:m.token,mode:room.mode});}
let [room,m]=auth(b.code,b.token);
if(p==='/api/state')return json(res,200,snapshot(room));
if(p==='/api/signal'){if(room.mode!=='p2p')throw Error('Salon non P2P');let iceServers=[{urls:'stun:stun.l.google.com:19302'}];if(process.env.TURN_URL&&process.env.TURN_USERNAME&&process.env.TURN_CREDENTIAL)iceServers.push({urls:process.env.TURN_URL,username:process.env.TURN_USERNAME,credential:process.env.TURN_CREDENTIAL});if(b.signal){let t=room.members.find(q=>q.pid===b.to);if(!t||t===m||(m.pid!=='p1'&&t.pid!=='p1')||!['offer','answer','ice','hello'].includes(b.signal.kind))throw Error('Signal invalide');if((b.signal.kind==='offer'&&m.pid!=='p1')||(['answer','hello'].includes(b.signal.kind)&&m.pid==='p1'))throw Error('Rôle de signalisation invalide');if(t.signals.length>=200)throw Error('Boîte de signalisation pleine');t.signals.push({from:m.pid,signal:b.signal})}if(b.start){if(m.pid!=='p1'||room.started)throw Error('Lancement non autorisé');if(b.expectedClasses&&JSON.stringify(b.expectedClasses)!==JSON.stringify(room.members.map(q=>q.cls)))throw Error('Le groupe a changé : vérifiez les joueurs connectés.');room.started=true;room.version++}let signals=m.signals.splice(0);return json(res,200,{...snapshot(room),signals,iceServers})}
if(p==='/api/action'){if(room.mode==='p2p')throw Error('Les actions P2P sont gérées par l’hôte');
if(typeof b.requestId!=='string'||b.requestId.length>80)throw Error('Identifiant de requête invalide');
if(m.requests.has(b.requestId))return json(res,200,{ok:true,version:room.version,duplicate:true});
if(b.type==='start'){if(m.pid!=='p1'||room.engine)throw Error('Seul l’hôte peut lancer');room.engine=createEngine();room.engine.startGame(room.members.map(m=>m.cls),room.scale,undefined,false,room.members.map(m=>m.loadout),room.members.map(m=>({gender:m.gender,appearance:m.appearance})),room.difficulty)}else{
let e=room.engine,g=e?.getState();if(!g||g.over)throw Error('Partie indisponible');
// Plusieurs joueurs peuvent agir durant la même phase : pas de verrou global par version.
if(!b.context||b.context.phase!==g.phase||b.context.depth!==g.depth||b.context.turn!==g.turn||(g.phase==='react'&&b.context.windowId!==g.windowId))throw Error('La phase a changé : actualisez votre action');
let ok=false;switch(b.type){case 'card':{let player=g.players.find(p=>p.id===m.pid);if(Number.isInteger(b.index)&&b.index>=0&&player.hand[b.index]===b.cid)ok=e.queueCard(m.pid,b.index,b.target);break}case 'ready':ok=e.ready(m.pid);break;case 'reward':ok=e.giveReward(m.pid,b.id);break;case 'vote':ok=e.vote(m.pid,b.id);break;case 'room':ok=e.roomAction(m.pid,b.action,b.id);break}if(!ok)throw Error('Action non autorisée ou invalide')}
m.requests.set(b.requestId,true);if(m.requests.size>256)m.requests.delete(m.requests.keys().next().value);room.version++;return json(res,200,{ok:true,version:room.version});}
return json(res,404,{error:'Route inconnue'});}
if(req.method==='GET'||req.method==='HEAD'){let file=allowed[p];if(!file&&/^\/assets\/[A-Za-z0-9_-]+\.(svg|webp)$/.test(p))file=p.slice(1);if(file){let target=path.join(__dirname,file);if(!fs.existsSync(target))return json(res,404,{error:'Introuvable'});res.writeHead(200,{'Content-Type':types[path.extname(target)],'Cache-Control':file.startsWith('assets/')?'public, max-age=86400':'no-cache'});return req.method==='HEAD'?res.end():fs.createReadStream(target).pipe(res)}}
json(res,404,{error:'Introuvable'});
}catch(e){if(!res.headersSent)json(res,400,{error:e.message});else res.end()}});
setInterval(()=>{let now=Date.now();for(let [k,r] of rooms)if(now-r.seen>TTL)rooms.delete(k);for(let [k,b] of buckets)if(now-b.start>60000)buckets.delete(k)},60000).unref();
// Windows: use an OS-assigned port initially, then preserve the verified origin
// for browser saves. Bind the exact IPv4 address used by the shortcut.
const direct=process.env.CHRONIQUES_DIRECT==='1';
const privateHost=direct?process.env.CHRONIQUES_PRIVATE_HOST||'':'';
if(privateHost&&!require('./private-network').privateInterfaces().some(a=>a.address===privateHost)){console.error('Adresse privee invalide ou non disponible sur cet ordinateur.');process.exit(1);}
const host=direct?(privateHost||'127.0.0.1'):'0.0.0.0';
const shortcut=path.join(__dirname,'OUVRIR_LE_JEU.url');
const portMarker=path.join(__dirname,privateHost?'.private-port-'+privateHost:'.local-port');
let requested=PORT, retries=0;
if(direct){
 try{fs.unlinkSync(shortcut)}catch(e){if(e.code!=='ENOENT')console.warn('Ancien raccourci non supprimable : '+e.message)}
 if(PORT===0 && process.env.CHRONIQUES_FRESH_PORT!=='1'){
  try{const p=Number(fs.readFileSync(portMarker,'utf8'));if(Number.isInteger(p)&&p>=1024&&p!==8080&&p<=65535)requested=p;}catch{}
 }
 for(const name of ['index.html','boot.js','engine.js','network.js','account-ui.js','ui.js','style.css']){
  if(!fs.existsSync(path.join(__dirname,name))){console.error('Fichier manquant : '+name+'. Decompressez le ZIP en entier.');process.exit(1);}
 }
}
function listen(port){server.listen({port,host,exclusive:true});}
function verify(port){return new Promise(resolve=>{
 let done=false;const finish=ok=>{if(!done){done=true;resolve(ok)}};
 const req=http.get({hostname:host,port,path:'/health?startup='+STARTUP_ID,agent:false,headers:{Connection:'close'}},res=>{
  let body='';res.setEncoding('utf8');res.on('data',d=>{body+=d;if(body.length>16384){finish(false);req.destroy()}});
  res.on('error',()=>finish(false));res.on('end',()=>{try{const j=JSON.parse(body);finish(res.statusCode===200&&j.ok===true&&j.game==='chroniques-du-neant'&&j.version===VERSION&&j.sameStartup===true)}catch{finish(false)}});
 });req.setTimeout(1500,()=>{finish(false);req.destroy()});req.on('error',()=>finish(false));
});}
function retryFresh(reason){
 console.warn(reason);
 if(retries++<3){console.log('Nouvel essai sur un port libre attribue par Windows.');if(server.listening)server.close(()=>listen(0));else listen(0);}
 else{console.error('Impossible de verifier le serveur du jeu. Aucun raccourci ne sera cree.');if(server.listening)server.close();process.exitCode=1;}
}
server.on('error',e=>{
 if(direct&&['EADDRINUSE','EACCES'].includes(e.code)){retryFresh('Port indisponible : '+e.code);return;}
 console.error(e.code==='EADDRINUSE'?'Le port '+PORT+' est deja utilise.':e.message);
 if(process.send)process.send({type:'chroniques-listen-error',code:e.code},()=>process.exit(1));else process.exitCode=1;
});
server.on('listening',async()=>{
 const actual=server.address().port,url='http://'+(privateHost||'127.0.0.1')+':'+actual+'/';
 if(direct){
  // Never publish an unverified URL, even if an unrelated service responds 200.
  let ok=false;for(let i=0;i<3&&!ok;i++){ok=await verify(actual);if(!ok)await new Promise(r=>setTimeout(r,200));}
  if(!ok){retryFresh('Le controle a refuse le service sur le port '+actual+' : identite du jeu non confirmee.');return;}
  try{fs.writeFileSync(portMarker,String(actual));}catch{}
  try{fs.writeFileSync(shortcut,'[InternetShortcut]\r\nURL='+url+'\r\n');console.log('Double-cliquez sur OUVRIR_LE_JEU.url dans le dossier du jeu.');}
  catch(e){console.log('Impossible de creer le raccourci : ouvrez l adresse ci-dessous manuellement.');}
  console.log('Chroniques du Neant V'+VERSION.split('.').slice(0,2).join('.')+' - serveur verifie.');
  console.log('\nJEU PRET : '+url+'\nLaissez cette fenetre ouverte.');
  if(privateHost){console.log('Mode '+(process.env.CHRONIQUES_REMOTE==='1'?'DISTANCE PRIVE':'RESEAU PRIVE')+' : '+url);console.log('SERVEUR PRIVE : partagez uniquement ce lien avec vos amis autorises sur le meme reseau prive.');console.log('Dans le jeu : creer un salon en mode Serveur central, puis copier le lien du salon.');}else console.log('Mode local : pour inviter des amis, utilisez HEBERGER.bat sur un reseau prive autorise.');
  return;
 }
 console.log('Chroniques du Néant V'+VERSION.split('.').slice(0,2).join('.')+' — http://localhost:'+actual);
 if(process.send)process.send({type:'chroniques-listening',port:actual});
 if(process.env.CHRONIQUES_OPEN_BROWSER==='1')console.log('Ouvrez le jeu : '+url);
 console.log('Pour jouer à distance : déployez ce serveur sur un hébergeur HTTPS (voir LISEZ_MOI.txt).');
 for(let n of Object.values(os.networkInterfaces()))for(let a of n||[])if(a.family==='IPv4'&&!a.internal)console.log('Adresse locale : http://'+a.address+':'+actual);
});
listen(requested);
