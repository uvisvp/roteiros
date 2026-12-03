'use strict';
/* Uso sem internet em navegador real (auditoria de 03/12/2026, P1): serve a pasta
   por HTTP, abre o app uma vez com rede, espera o worker e, sem nova abertura
   com rede, reabre sem conexão. Confere também que a segunda abertura com rede
   não baixa o HTML de novo e que o rodapé informa o estado.
   Uso: node scripts/e2e/offline.cjs */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const T=require('./lib.cjs');
const ROOT=path.join(__dirname,'..','..');
const TIPOS={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json','.css':'text/css'};
let pedidosIndex=0;
const srv=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://x');let p=decodeURIComponent(u.pathname.replace(/^\/roteiros/,''));if(p==='/'||p==='')p='/index.html';
  const f=path.join(ROOT,path.normalize(p));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('404');}
  if(p==='/index.html')pedidosIndex++;
  res.writeHead(200,{'Content-Type':TIPOS[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});fs.createReadStream(f).pipe(res);
});
(async()=>{
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port+'/roteiros/';
  const b=await T.navegador();const ctx=await b.newContext();const p=await ctx.newPage();const erros=[];p.on('pageerror',e=>erros.push(e.message));
  try{
    await p.goto(base+'index.html');
    const ok=await p.waitForFunction(()=>navigator.serviceWorker&&navigator.serviceWorker.controller&&document.getElementById('offline-estado')?.dataset.estado==='pronto',null,{timeout:120000}).then(()=>true,()=>false);
    if(!ok)T.falha('o rodapé não chegou a “Pronto para uso sem internet”: '+await p.evaluate(()=>document.getElementById('offline-estado')?.textContent));
    const nomes=await p.evaluate(()=>caches.keys());
    if(!nomes.some(n=>/^roteiros-app-/.test(n))||nomes.some(n=>/^app-\d/.test(n)))T.falha('caches com nome inesperado: '+nomes.join(', '));
    /* primeira reabertura sem rede, sem ter reaberto com rede antes */
    await ctx.setOffline(true);
    const r=await p.reload({waitUntil:'domcontentloaded'}).catch(e=>({status:()=>'erro '+e.message}));
    if(!r||r.status()!==200)T.falha('primeira abertura sem rede: '+(r&&r.status()));
    await p.waitForTimeout(2500);
    const abriu=await p.evaluate(()=>!!document.querySelector('.app-footer')&&typeof window.__cascaAbrirRoteiro==='function');
    if(!abriu)T.falha('sem rede, a casca não carregou');
    if(abriu){await p.evaluate(()=>window.__cascaAbrirRoteiro('Medicamentos','drogaria','Drogaria',''));await p.waitForTimeout(5000);
      const fr=p.frames().find(x=>x!==p.mainFrame());const temRoteiro=fr?await fr.evaluate(()=>document.body.innerText.length>500):false;
      if(!temRoteiro)T.falha('sem rede, o roteiro da Drogaria não abriu');}
    /* com rede de novo: a versão guardada é usada, sem novo download do HTML */
    await ctx.setOffline(false);const antes=pedidosIndex;await p.goto(base+'index.html');await p.waitForTimeout(2000);
    if(pedidosIndex!==antes)T.falha('reabrir com rede baixou o index.html de novo ('+(pedidosIndex-antes)+' vez/es)');
    if(erros.length)T.falha('erros na página: '+erros.slice(0,3).join(' | '));
  }finally{await b.close();srv.close();}
  console.log(process.exitCode?'offline: FALHOU':'offline: OK (instalação guarda o app, primeira abertura sem rede, roteiro abre sem rede, sem novo download)');
})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
