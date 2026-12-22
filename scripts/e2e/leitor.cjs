'use strict';
/* Leitor de documentos no aparelho: lê uma licença pela ferramenta do roteiro, guarda-se no primeiro uso e
   funciona sem internet, inclusive depois de recarregar. Uso: node scripts/e2e/leitor.cjs */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),T=require('./lib.cjs');
const raiz=path.join(__dirname,'..','..'),tipos={'.js':'text/javascript','.html':'text/html; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
const DOC=['PREFEITURA DO MUNICÍPIO DE SÃO PAULO','LICENÇA SANITÁRIA','Nº CMVS: 355030890-477-002345-1-8','Razão Social: DROGARIA EXEMPLO DA VILA LTDA','CNPJ: 12.345.678/0001-95','Endereço: Rua das Acácias, 1.250 - Vila Prudente','Responsável Técnico: Mariana de Souza Conceição','Validade: 14/03/2027'];
(async()=>{const pedidos=[];let fora=false;
 const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(raiz,u.replace(/^\/roteiros/,'').replace(/\/$/,'/index.html'));if(fora){r.destroy();return}pedidos.push(u);
  if(!f.startsWith(raiz+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.statusCode=404;return r.end()}r.setHeader('content-type',tipos[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r)}).listen(0);
 const b=await T.navegador(),ctx=await b.newContext({viewport:{width:1000,height:900}});try{
 await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); /* nada de fora: só o leitor do aparelho pode responder */
 const url='http://localhost:'+srv.address().port+'/roteiros/',p=await ctx.newPage(),erros=[];p.on('pageerror',e=>erros.push(e.message));
 const abre=async()=>{await p.evaluate(()=>window.__cascaAbrirRoteiro('Medicamentos','drogaria','Drogaria',''));await p.waitForTimeout(3500);return p.frames().find(x=>x!==p.mainFrame())};
 const le=f=>f.evaluate(async L=>{const c=document.createElement('canvas');c.width=1500;c.height=700;const x=c.getContext('2d');x.fillStyle='#f4f2ec';x.fillRect(0,0,1500,700);x.fillStyle='#222';x.font='30px sans-serif';x.translate(750,350);x.rotate(.03);x.translate(-750,-350);L.forEach((t,i)=>x.fillText(t,80,110+i*64));
   const arq=new File([await new Promise(k=>c.toBlob(k,'image/jpeg',.8))],'licenca.jpg',{type:'image/jpeg'}),st=[],r=await DrogariaOcrTools.read('licenca_sanitaria',arq,s=>st.push(String(s)));return {f:r.fields,st:[...new Set(st.map(s=>s.replace(/[\d,]+/g,'#')))],ponte:!!window.Tesseract.ponte}},DOC);
 await p.goto(url);await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:20000});await p.reload();await p.waitForTimeout(1500);
 ok(!pedidos.some(u=>/leitor/.test(u)),'o leitor não é baixado ao abrir o aplicativo');
 let t=Date.now(),r=await le(await abre());console.log(JSON.stringify(r),Date.now()-t+' ms');
 const confere=(r,q)=>{const v=JSON.stringify(r.f);ok(r.ponte&&/12\.345\.678\/0001-95/.test(v)&&/355030890-477-002345-1-8/.test(v)&&/DROGARIA EXEMPLO DA VILA/i.test(v),'licença lida '+q+': CNPJ, número e razão social')};
 confere(r,'na primeira vez');ok(r.st.some(s=>/baixando o leitor/.test(s)),'o primeiro uso avisa que está baixando');ok(['leitor.js','trabalho.js','ort.js','ort.wasm.gz','det.onnx.gz','rec.onnx.gz','dic.txt'].every(n=>pedidos.includes('/roteiros/leitor/1/'+n)),'os arquivos vêm da própria pasta do aplicativo');
 fora=true;await p.reload();await p.waitForTimeout(1500);t=Date.now();confere(await le(await abre()),'sem internet, depois de recarregar');console.log(Date.now()-t+' ms');
 const c=await p.evaluate(async()=>{const o={};for(const n of await caches.keys())o[n]=(await (await caches.open(n)).keys()).filter(q=>/leitor/.test(q.url)).length;return o});ok(c['roteiros-leitor']===7&&Object.entries(c).every(([n,q])=>n==='roteiros-leitor'||!q),'guardado à parte do cache da versão '+JSON.stringify(c));
 ok(!erros.length,'sem erros de execução '+erros.join(' | '));
 }finally{await b.close();srv.close()}})().catch(e=>T.falha(e.stack));
