import {createRequire} from 'node:module'; import {execFileSync} from 'node:child_process'; import path from 'node:path'; import {createServer} from 'node:http'; import {readFileSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url); let pw; try{pw=require('playwright')}catch{pw=require(path.join(execFileSync('npm',['root','-g']).toString().trim(),'playwright'))}
const D=process.argv[2]; const T={'.html':'text/html','.js':'text/javascript','.json':'application/json'};
const s=createServer((q,r)=>{try{const p=path.join(D,'m',decodeURIComponent(q.url.split('?')[0]));const b=readFileSync(p);r.writeHead(200,{'Content-Type':T[path.extname(p)]||'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}}).listen(0);
const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}); const p=await b.newPage(); p.on('pageerror',e=>console.log(e.message));
await p.goto(`http://127.0.0.1:${s.address().port}/motor.html`); await p.waitForFunction(()=>window.CARDX,null,{timeout:60000}); await p.waitForTimeout(1500);
const g=async(n,f)=>writeFileSync(path.join(D,'tex',n+'.png'),Buffer.from((await f).split(',')[1],'base64'));
await g('tarjeta',p.evaluate(()=>CARDX())); for(const [n,e] of [['carta0',{mesa:4}],['carta1',{mesa:4,sel:1}],['carta2',{mesa:4,sel:2}],['carta3',{mesa:4,sel:2,onda:.5}],['carta4',{mesa:4,sel:2,enviado:1}]]) await g(n,p.evaluate(e=>PANTX('cartaV',e),e));
await b.close(); s.close();
