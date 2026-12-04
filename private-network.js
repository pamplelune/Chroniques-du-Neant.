'use strict';
const os=require('node:os');
const net=require('node:net');
// Only addresses on an explicitly selected local/private interface; never all interfaces.
function privateIPv4(ip){if(typeof ip!=='string'||net.isIP(ip)!==4)return false;const [a,b]=ip.split('.').map(Number);return a===10||(a===172&&b>=16&&b<=31)||(a===192&&b===168)||(a===100&&b>=64&&b<=127);}
function privateInterfaces(interfaces=os.networkInterfaces()){return Object.entries(interfaces).flatMap(([name,entries])=>(entries||[]).filter(a=>!a.internal&&(a.family==='IPv4'||a.family===4)&&privateIPv4(a.address)).map(a=>({name,address:a.address})));}
// Adapter name is a hint, not proof of encryption or authorization.
function remoteInterfaces(interfaces=os.networkInterfaces()){return privateInterfaces(interfaces).filter(a=>/virtual|virtuel|wireguard|wintun|tunnel|vpn|mesh|tailscale|zerotier/i.test(a.name));}
module.exports={privateIPv4,privateInterfaces,remoteInterfaces};
