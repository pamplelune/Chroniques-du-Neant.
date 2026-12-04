'use strict';
// Same-origin check before offering a playable invitation. Never transmits a password or token.
(function(){
 const status=document.getElementById('inviteStatus'),mode=document.getElementById('inviteMode'),next=document.getElementById('inviteContinue'),retry=document.getElementById('inviteRetry');
 const params=new URLSearchParams(location.search),coop=params.get('salon'),arena=params.get('arene');
 const kind=coop&&!arena?'coop':arena&&!coop?'arena':null,code=(coop||arena||'').toUpperCase();
 async function verify(){next.hidden=true;next.style.display='none';retry.disabled=true;status.textContent='Vérification du serveur et du salon…';mode.textContent='';try{
 if(!kind||!(/^[0-9A-F]{8}$/).test(code))throw Error('Lien d’invitation incomplet ou invalide. Demande un nouveau lien à ton ami.');
 let r=await fetch('/health?network=1',{cache:'no-store',signal:AbortSignal.timeout(7000)});let h=await r.json();if(!r.ok||h.ok!==true||h.game!=='chroniques-du-neant')throw Error('Ce serveur n’est pas reconnu comme Les Chroniques du Néant.');
 mode.textContent='Serveur vérifié · version '+String(h.version)+(h.internetHosted?' · Internet (sans VPN)':h.privateNetwork?' · réseau privé':' · serveur local');
 r=await fetch('/api/invitation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,code}),cache:'no-store',signal:AbortSignal.timeout(7000)});let a=await r.json();if(!r.ok||a.available!==true)throw Error('Ce salon est fermé, complet ou a déjà commencé. Demande un nouveau lien.');
 status.textContent=(kind==='arena'?'Arène':'Expédition')+' '+code+' · Salon ouvert. Choisis ton personnage pour rejoindre.';
 const dest=new URL('/',location.origin);dest.searchParams.set(kind==='arena'?'arene':'salon',code);next.href=dest.href;next.hidden=false;next.style.display='';
 }catch(e){status.textContent=e.name==='TimeoutError'||e.name==='TypeError'?'Serveur inaccessible. Vérifie le lien avec ton ami. Un serveur Internet peut être en veille ; une adresse locale nécessite un réseau commun.':e.message;}finally{retry.disabled=false;}}
 retry.onclick=verify;verify();
})();
