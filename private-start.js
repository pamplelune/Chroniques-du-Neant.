'use strict';
const {privateInterfaces,remoteInterfaces}=require('./private-network');
const readline=require('node:readline');
const remote=process.argv.includes('--remote');
const interfaces=remote?remoteInterfaces():privateInterfaces();
if(!interfaces.length){console.error(remote?'Aucune interface de reseau prive virtuel detectee. Demandez au responsable du reseau de configurer une liaison chiffree autorisee entre les domiciles. Le jeu ne cree pas cette liaison.':'Aucun reseau prive IPv4 detecte.');process.exitCode=1;return;}
if(remote)console.log('\nDISTANCE : choisissez uniquement une interface privee chiffree deja configuree et autorisee par le responsable du reseau. La detection du nom ne garantit pas la securite.');
console.log('\nHEBERGER POUR MES AMIS\nChoisissez uniquement le reseau prive partage avec vos amis.\nPour jouer depuis des domiciles differents, un reseau prive chiffre deja configure et autorise est necessaire.\nNe configurez aucune redirection de port sur votre box.');
interfaces.forEach((i,n)=>console.log(`${n+1}. ${i.name} - ${i.address}`));
const rl=readline.createInterface({input:process.stdin,output:process.stdout});
rl.question('Numero du reseau (Entree pour annuler) : ',answer=>{
 rl.close();const n=Number(answer);if(!/^\d+$/.test(answer.trim())||!Number.isInteger(n)||n<1||n>interfaces.length){console.log('Annule.');return;}
 process.env.CHRONIQUES_REMOTE=remote?'1':'0';process.env.CHRONIQUES_DIRECT='1';process.env.CHRONIQUES_PRIVATE_HOST=interfaces[n-1].address;process.env.PORT='0';process.env.NODE_ENV='development';process.env.CHRONIQUES_FRESH_PORT='0';require('./server');
});
