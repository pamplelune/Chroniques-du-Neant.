'use strict';
// Accessible diagnostics, without inline script or weakened CSP.
(function(){
 let ready=false,failed=false;
 function status(message,error=false){const el=document.getElementById('startupNotice');if(!el)return;el.hidden=!message;el.textContent=message||'';el.classList.toggle('startup-error',error);}
 globalThis.chroniquesStatus=status;
 globalThis.chroniquesReady=()=>{ready=true;if(!failed)status('');};
 window.addEventListener('error',e=>{if(ready)return;const target=e.target;const script=target?.tagName==='SCRIPT';if(script||e.message){failed=true;status('Impossible de charger le jeu. '+(script?'Fichier manquant : '+(target.getAttribute('src')||'script'):e.message)+' — Décompressez tout le ZIP et relancez JOUER.bat.',true);}},true);
 window.addEventListener('unhandledrejection',e=>{if(!ready){failed=true;status('Démarrage interrompu. '+String(e.reason?.message||e.reason||'Erreur inconnue')+' — Relancez JOUER.bat.',true);}});
 setTimeout(()=>{if(!ready&&!failed)status('Le chargement est plus long que prévu. Vérifiez que le serveur est lancé, puis actualisez cette page.',true);},7000);
})();
