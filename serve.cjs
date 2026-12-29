const http=require('node:http'),fs=require('node:fs');
const types={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const path=req.url==='/'?'index.html':req.url.slice(1);
 if(!/^(vendor\/)?[\w.-]+$/.test(path)||!types[path.split('.').pop()]||!fs.existsSync(path)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',types[path.split('.').pop()]+'; charset=utf-8');
 res.setHeader('Cache-Control','no-cache');
 fs.createReadStream(path).pipe(res);
}).listen(Number(process.argv[2]||8000),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'));
if(process.argv[3])setTimeout(()=>server.close(),Number(process.argv[3])*1000);
