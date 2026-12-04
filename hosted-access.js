'use strict';
const crypto=require('node:crypto');
// HTTP Basic is only for the HTTPS hosted deployment, not a local HTTP server.
function createAccess(secret){
 if(typeof secret!=='string'||secret.length<16||secret.length>256||/[^\x21-\x7e]/.test(secret))throw Error('CHRONIQUES_ACCESS_CODE : code ASCII secret de 16 a 256 caracteres requis.');
 const digest=s=>crypto.createHash('sha256').update(s).digest();
 const expected=digest('amis:'+secret);
 return (req,res)=>{
  const auth=req.headers.authorization||'';
  let valid=false;
  if(/^Basic [A-Za-z0-9+/=]+$/i.test(auth)&&auth.length<1024){
   valid=crypto.timingSafeEqual(digest(Buffer.from(auth.slice(6),'base64')),expected);
  }
  if(valid){res.setHeader('Cache-Control','private, no-store');return true;}
  res.writeHead(401,{'WWW-Authenticate':'Basic realm="Chroniques - groupe prive", charset="UTF-8"','Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'});
  res.end('Acces prive aux Chroniques du Neant. Identifiant : amis. Mot de passe : code du groupe (distinct de votre compte de jeu). Demandez-le au responsable.');return false;
 };
}
module.exports={createAccess};
