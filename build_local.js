'use strict';
// Generate the offline, single-file edition from the same source as the multiplayer game.
const fs=require('node:fs'),path=require('node:path');
const mime={'.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg'};
const assets=Object.fromEntries(fs.readdirSync('assets').filter(f=>mime[path.extname(f)]).map(f=>[f,'data:'+mime[path.extname(f)]+';base64,'+fs.readFileSync(path.join('assets',f)).toString('base64')]));
let css=fs.readFileSync('style.css','utf8').replace(/url\(['"]?assets\/([^'"\)]+)['"]?\)/g,(_,name)=>{if(!assets[name])throw Error('Missing asset: '+name);return `url('${assets[name]}')`});
let html=fs.readFileSync('index.html','utf8').replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+css+'\n</style>');
for(const name of ['boot.js','engine.js','network.js','account-ui.js','ui.js','arena.js','arena-ui.js','renderer3d.js']){let js=fs.readFileSync(name,'utf8');if(name==='engine.js')js='const ASSETS='+JSON.stringify(assets)+';\n'+js;html=html.replace(`<script src="${name}"></script>`,()=>'<script>\n'+js+'\n</script>');}
const target=process.argv[2]||'Chroniques_du_Neant_local.html';fs.writeFileSync(target,html);console.log('Version autonome : '+target);
