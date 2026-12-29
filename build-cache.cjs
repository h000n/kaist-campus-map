// Run before packaging and whenever local assets change.
const fs=require('node:fs'),crypto=require('node:crypto');
const html=fs.readFileSync('index.html','utf8');
const files=[...new Set(['./','index.html',...Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g),m=>m[1]),'icon-192.png','icon-512.png','duck.svg','vendor/fflate.js','vendor/pdf.mjs','vendor/pdf.worker.mjs'])];
const hash=crypto.createHash('sha256');
const sw=fs.readFileSync('sw.js','utf8').split('const local=')[1];
hash.update(sw.replaceAll('\r\n','\n'));
for(const file of files.slice(1)){
  const data=fs.readFileSync(file);
  hash.update(file).update(file.endsWith('.png')?data:data.toString().replaceAll('\r\n','\n'));
}
const version='kaist-life-'+hash.digest('hex').slice(0,14);
const source="const cacheName='"+version+"';\nconst files="+JSON.stringify(files)+";\nconst local="+sw;
if(process.argv.includes('--check')){
  if(source.replaceAll('\r\n','\n')!==fs.readFileSync('sw.js','utf8').replaceAll('\r\n','\n'))throw Error('Refresh sw.js with node build-cache.cjs');
}else fs.writeFileSync('sw.js',source);
console.log(version,files.length+' resources');
