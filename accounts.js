'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{promisify}=require('node:util');
const {validRunMap,mergeDaily,mergeHistory,CLASS,C,masteryRank,masteryXP,masteryFrameAllowed}=require('./engine');
const scrypt=promisify(crypto.scrypt), kinds=['damage','blocked','healed'],classes=Object.keys(CLASS),empty=()=>({damage:0,blocked:0,healed:0});
function mergeProfiles(a,b){
  const seen=Object.create(null), result={classes:{},seen};let count=0;
  for(const src of [a?.seen,b?.seen]){
    if(!src||typeof src!=='object'||Array.isArray(src))continue;
    for(const [key,value] of Object.entries(src)){
      if(!/^\d{1,10}:p[1-4]:(guardian|shadow|arcanist|cleric|necromancer)$/.test(key)||!value||typeof value!=='object')continue;
      if(!seen[key]&&++count>5000)throw Error('Limite de progression atteinte');
      const target=seen[key] ||= empty();
      for(const k of kinds){const n=value[k];if(Number.isSafeInteger(n)&&n>=0&&n<=1000000)target[k]=Math.max(target[k],n);}
    }
  }
  for(const c of classes)result.classes[c]={...empty(),skin:'default'};
  for(const [key,stats] of Object.entries(seen)){const c=key.split(':')[2];for(const k of kinds)result.classes[c][k]+=stats[k];}
  for(const c of classes){const s=b?.classes?.[c]?.skin??a?.classes?.[c]?.skin,level=masteryRank(masteryXP(result.classes[c])).level;result.classes[c].skin=masteryFrameAllowed(s,level)?s:'default';}
  result.history=mergeHistory(a?.history,b?.history);result.daily=mergeDaily(a?.daily,b?.daily);return result;
}
function createAccounts({dir=process.env.ACCOUNT_DATA_DIR||path.join(__dirname,'data'),roomInvite=()=>false,roomOpen=()=>false,secure=process.env.NODE_ENV==='production'}={}){
  const dbPath=path.join(dir,'accounts.json');let db={users:Object.create(null)};if(fs.existsSync(dbPath)){db=JSON.parse(fs.readFileSync(dbPath,'utf8'));if(!db.users||typeof db.users!=='object')throw Error('Base de comptes invalide');db.users=Object.assign(Object.create(null),db.users);}
  const sessions=new Map(),attempts=new Map(),ttl=7*86400000;
  function persist(){fs.mkdirSync(dir,{recursive:true,mode:0o700});const tmp=dbPath+'.tmp';fs.writeFileSync(tmp,JSON.stringify(db),{mode:0o600});fs.renameSync(tmp,dbPath);}
  const hashToken=t=>crypto.createHash('sha256').update(t).digest('hex');
  function token(req){return /(?:^|;\s*)cdn_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];}
  function session(req){const t=token(req),s=t&&sessions.get(hashToken(t));if(!s||s.expires<Date.now()||!Object.hasOwn(db.users,s.name))return null;return s;}
  function cookie(res,t,maxAge){res.setHeader('Set-Cookie',`cdn_session=${t}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure?'; Secure':''}`);}
  function revoke(req){const t=token(req);if(t)sessions.delete(hashToken(t));}
  function login(req,res,name){revoke(req);const t=crypto.randomBytes(32).toString('hex');sessions.set(hashToken(t),{name,expires:Date.now()+ttl});cookie(res,t,ttl/1000);}
  const view=name=>({username:db.users[name].username,id:db.users[name].id,profile:db.users[name].profile});
  function permit(req){const now=Date.now(),key=req.socket.remoteAddress;let a=attempts.get(key);if(!a||now-a.time>600000){a={time:now,count:0};attempts.set(key,a);}return ++a.count<=20;}
  setInterval(()=>{let now=Date.now();for(const [k,s] of sessions)if(s.expires<now)sessions.delete(k);for(const [k,a] of attempts)if(now-a.time>600000)attempts.delete(k);},60000).unref();
  async function handle(req,res,route,b,json){
    if(route==='me'){const s=session(req);return json(res,200,{account:s?view(s.name):null});}
    if(route==='logout'){revoke(req);cookie(res,'',0);return json(res,200,{ok:true});}
    if(route==='register'||route==='login'){
      if(!permit(req))return json(res,429,{error:'Trop de tentatives. Réessayez plus tard.'});
      const username=typeof b.username==='string'?b.username.trim():'',name=username.toLowerCase(),password=b.password;
      if(!/^[a-zA-Z0-9_-]{3,24}$/.test(username)||typeof password!=='string'||password.length<10||password.length>128)return json(res,400,{error:'Pseudo : 3 à 24 lettres, chiffres, _ ou -. Mot de passe : 10 à 128 caractères.'});
      if(route==='register'){
        if(Object.hasOwn(db.users,name))return json(res,409,{error:'Pseudo indisponible.'});
        const salt=crypto.randomBytes(16).toString('hex'),hash=(await scrypt(password,salt,64)).toString('hex');
        if(Object.hasOwn(db.users,name))return json(res,409,{error:'Pseudo indisponible.'});
        db.users[name]={id:crypto.randomUUID(),username,salt,hash,profile:mergeProfiles(null,null)};try{persist()}catch{delete db.users[name];return json(res,503,{error:'Stockage des comptes indisponible.'});}
      }else{
        const u=Object.hasOwn(db.users,name)?db.users[name]:null,hash=await scrypt(password,u?.salt||'00000000000000000000000000000000',64);
        if(!u||!crypto.timingSafeEqual(hash,Buffer.from(u.hash,'hex')))return json(res,401,{error:'Pseudo ou mot de passe incorrect.'});
      }
      login(req,res,name);return json(res,200,{account:view(name)});
    }
    if(route.startsWith('social/')){
      const ss=session(req);if(!ss)return json(res,401,{error:'Connectez-vous pour utiliser les amis.'});
      const name=ss.name,u=db.users[name],now=Date.now();
      const social=v=>v.social ||= {friends:[],requests:[],invites:[]};
      const mine=social(u),exists=n=>typeof n==='string'&&Object.hasOwn(db.users,n);
      const label=n=>db.users[n].username;
      const list=()=>({friends:mine.friends.filter(exists).map(n=>({username:label(n)})),requests:mine.requests.filter(exists).map(n=>({username:label(n)})),outgoing:Object.keys(db.users).filter(n=>social(db.users[n]).requests.includes(name)).map(n=>({username:label(n)})),invites:mine.invites.filter(i=>i.expires>now&&exists(i.from)&&mine.friends.includes(i.from)&&roomOpen(i.code)).map(i=>({id:i.id,username:label(i.from),code:i.code,expires:i.expires}))});
      if(route==='social/list')return json(res,200,list());
      const target=typeof b.username==='string'?b.username.trim().toLowerCase():'';
      const before=JSON.stringify(db);
      const fail=(message,status=400)=>json(res,status,{error:message});
      if(route==='social/dismiss'){
        mine.invites=mine.invites.filter(i=>i.id!==b.id);
      }else{
        if(!exists(target)||target===name)return fail('Pseudo invalide ou introuvable.');
        const other=social(db.users[target]);
        if(route==='social/request'){
          if(mine.friends.includes(target)||other.requests.includes(name))return json(res,200,list());
          if(mine.requests.includes(target))return fail('Cette personne vous a déjà envoyé une demande.');
          if(mine.friends.length>=50||other.friends.length>=50||other.requests.length>=30||list().outgoing.length>=30)return fail('Limite d’amis ou de demandes atteinte.');
          other.requests.push(name);
        }else if(route==='social/accept'){
          if(!mine.requests.includes(target))return fail('Demande introuvable.');
          if(mine.friends.length>=50||other.friends.length>=50)return fail('Limite de 50 amis atteinte.');
          mine.requests=mine.requests.filter(n=>n!==target);other.requests=other.requests.filter(n=>n!==name);
          if(!mine.friends.includes(target))mine.friends.push(target);if(!other.friends.includes(name))other.friends.push(name);
        }else if(route==='social/decline'){mine.requests=mine.requests.filter(n=>n!==target);}
        else if(route==='social/cancel'){other.requests=other.requests.filter(n=>n!==name);}
        else if(route==='social/remove'){
          mine.friends=mine.friends.filter(n=>n!==target);other.friends=other.friends.filter(n=>n!==name);
          mine.invites=mine.invites.filter(i=>i.from!==target);other.invites=other.invites.filter(i=>i.from!==name);
        }else if(route==='social/invite'){
          if(!mine.friends.includes(target)||!other.friends.includes(name))return fail('Invitez uniquement vos amis acceptés.',403);
          if(!roomInvite(b.code,b.token,u.id))return fail('Créez un salon ouvert en tant qu’hôte avant d’inviter.',403);
          other.invites=other.invites.filter(i=>i.expires>now&&!(i.from===name&&i.code===b.code));
          if(other.invites.length>=30)return fail('Boîte d’invitations pleine.');
          other.invites.push({id:crypto.randomUUID(),from:name,code:b.code,expires:now+600000});
        }else return fail('Route inconnue',404);
      }
      try{persist()}catch{db=JSON.parse(before);db.users=Object.assign(Object.create(null),db.users);return fail('Stockage indisponible.',503);}
      return json(res,200,list());
    }
    if(route.startsWith('save/')){
      const ss=session(req);if(!ss)return json(res,401,{error:'Connectez-vous pour accéder à la sauvegarde.'});
      const u=db.users[ss.name],slot=u.cloudSave||null,revision=u.saveRevision||0;
      if(b.accountId!==u.id)return json(res,409,{error:'Le compte actif a changé.'});
      if(route==='save/get')return json(res,200,{slot,revision});
      if(route!=='save/put')return json(res,404,{error:'Route inconnue'});
      if(b.revision!==revision)return json(res,409,{error:'La sauvegarde distante a changé. Actualisez avant de réessayer.'});
      const data=b.data,g=data?.state;
      const valid=data?.version===8&&g&&Number.isInteger(g.seed)&&g.seed>=0&&g.seed<=4294967295&&validRunMap(g)&&!g.over&&['plan','react','map','actRelic','reward','relic','spec','merchant','forge','event','rest','treasure','sanctuary','library','endlessChoice'].includes(g.phase)&&Array.isArray(g.enemies)&&Array.isArray(g.log)&&Array.isArray(g.players)&&g.players.length>=1&&g.players.length<=4&&Number.isInteger(data.selected)&&data.selected>=0&&data.selected<g.players.length&&g.players.every((p,i)=>p&&p.id==='p'+(i+1)&&Object.hasOwn(CLASS,p.cls)&&Number.isFinite(p.hp)&&Number.isFinite(p.max)&&p.max>0&&p.hp>=0&&p.hp<=p.max&&['deck','hand','draw','discard'].every(k=>Array.isArray(p[k])&&p[k].length<=300&&p[k].every(id=>typeof id==='string'&&Object.hasOwn(C,id))));
      if(!valid||Buffer.byteLength(JSON.stringify(data))>450000)return json(res,400,{error:'Sauvegarde incompatible ou trop volumineuse.'});
      u.saveRevision=revision+1;u.cloudSave={data,updatedAt:Date.now()};
      try{persist()}catch{u.cloudSave=slot;u.saveRevision=revision;return json(res,503,{error:'Stockage indisponible.'});}
      return json(res,200,{slot:u.cloudSave,revision:u.saveRevision});
    }
    if(route==='sync'){
      const s=session(req);if(!s)return json(res,401,{error:'Connectez-vous pour synchroniser.'});
      const u=db.users[s.name],old=u.profile;if(b.accountId!==u.id)return json(res,409,{error:'Le compte actif a changé. Rechargez la page.'});
      try{u.profile=mergeProfiles(old,b.profile);persist()}catch{u.profile=old;return json(res,400,{error:'Synchronisation impossible : stockage ou limite de données.'});}
      return json(res,200,{account:view(s.name)});
    }
    return json(res,404,{error:'Route inconnue'});
  };
  handle.profile=req=>{const s=session(req);return s?db.users[s.name].profile:null;};
  handle.identity=req=>{const s=session(req);return s?db.users[s.name].id:null;};
  return handle;
}
module.exports={createAccounts,mergeProfiles};
