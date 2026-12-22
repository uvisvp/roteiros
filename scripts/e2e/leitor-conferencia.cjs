'use strict';
/* Conferência do documento lido: origem de cada dado, confirmação campo a campo, QR Code, tipo do documento e PDF sem
   internet desde a primeira abertura (bibliotecas guardadas na instalação). Uso: node scripts/e2e/leitor-conferencia.cjs [pasta das telas] */
const QR='33:3x6ej5r,2092erl,2vpaov1,2vls50d,2vner8d,20n4cht,3xbl6yn,i9p1c,2xkmd18,21iwtbh,1n5kuqe,16gx1y4,39gfjqz,1vhjpz7,ahvhzy,1donv8c,60c9td,3wecmi5,3y1jz7a,1di9bem,3b40vq0,2cva359,25a446u,2ckm625,2rje9rl,fmk9h,3x7ej4m,20omot9,2vobn5m,2vne7x1,2vlejcc,20cu0ik,3xh7qay';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),T=require('./lib.cjs');
const raiz=path.join(__dirname,'..','..'),saida=process.argv[2],tipos={'.js':'text/javascript','.html':'text/html; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
const svg=()=>{const [n,l]=QR.split(':'),L=l.split(',').map(x=>[...x].reduce((a,c)=>a*36n+BigInt(parseInt(c,36)),0n).toString(2).padStart(+n,'0'));return `<svg viewBox="-4 -4 ${+n+8} ${+n+8}" width="190" shape-rendering="crispEdges"><rect x="-4" y="-4" width="100%" height="100%" fill="#fff"/>${L.map((r,y)=>[...r].map((b,x)=>b==='1'?`<rect x="${x}" y="${y}" width="1" height="1"/>`:'').join('')).join('')}</svg>`};
const LIC=['PREFEITURA DO MUNICÍPIO DE SÃO PAULO','LICENÇA SANITÁRIA','Nº CMVS: 355030890-477-002345-1-8','Razão Social: DROGARIA EXEMPLO DA VILA LTDA','CNPJ: 12.345.678/0001-95','Endereço: Rua das Acácias, 1.250 - Vila Prudente','Atividade: 4771-7/01 Comércio varejista de produtos farmacêuticos','Responsável Técnico: Mariana de Souza Conceição'],
 CRT=['CONSELHO REGIONAL DE FARMÁCIA DO ESTADO DE SÃO PAULO','CERTIDÃO DE REGULARIDADE TÉCNICA','Certidão nº 2026/118273','Estabelecimento: DROGARIA EXEMPLO DA VILA LTDA','CNPJ: 12.345.678/0001-95','Farmacêutico responsável técnico: Ricardo Nóbrega Assunção','CRF nº 23.456','Validade: 31/03/2027'];
const pag=(l,q)=>`<body style="margin:0;padding:50px;font:21px/1.8 Arial;color:#222;background:#fff">${l.map(x=>`<div>${x}</div>`).join('')}${q?svg():''}`;
(async()=>{let fora=false;const pedidos=[];
 const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(raiz,u.replace(/^\/roteiros/,'').replace(/\/$/,'/index.html'));if(fora){r.destroy();return}pedidos.push(u);
  if(!f.startsWith(raiz+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.statusCode=404;return r.end()}r.setHeader('content-type',tipos[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r)}).listen(0);
 const b=await T.navegador(),ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});try{
 const g=await (await b.newContext({viewport:{width:1000,height:800}})).newPage();
 await g.setContent(pag(LIC)+'<div style="break-before:page"></div><div>Observações</div><div>Data de validade: 14/03/2027</div>'+svg());const pdf=await g.pdf({format:'A4'});
 await g.setContent(pag(CRT,1));const crt=await g.screenshot({type:'jpeg',quality:80,fullPage:true});
 const p=await ctx.newPage(),erros=[];p.on('pageerror',e=>erros.push(e.message));p.on('dialog',d=>d.accept());const foto=n=>saida&&p.screenshot({path:path.join(saida,n+'.png')});
 await p.goto('http://localhost:'+srv.address().port+'/roteiros/');await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:20000});await p.reload();await p.waitForTimeout(1200);
 const libs=await p.evaluate(async()=>(await (await caches.open('roteiros-leitor')).keys()).map(q=>q.url));
 ok(libs.length===6&&libs.every(u=>/\/bibliotecas\//.test(u)),'bibliotecas de PDF, Word, código de barras e QR guardadas na instalação ('+libs.length+'), sem baixar o leitor de fotos');ok(new Set(pedidos.filter(u=>/\/bibliotecas\//.test(u))).size===6,'as bibliotecas vêm da própria pasta do aplicativo');
 fora=true;await ctx.setOffline(true); /* daqui em diante, sem internet e sem servidor. ctx.route não serve: age antes do service worker */
 const abre=async(app,tit)=>{await p.evaluate(([a,t])=>window.__cascaAbrirRoteiro('Medicamentos',a,t,''),[app,tit]);await p.waitForTimeout(3500);return p.frames().find(x=>x!==p.mainFrame())};
 let f=await abre('drogaria','Drogaria');
 await f.evaluate(()=>{window.__apl=null;DrogariaReview.read({type:'licenca_sanitaria',onApply:r=>{window.__apl=r}})});
 await f.setInputFiles('#drogaria-review [data-file-input]',{name:'licenca.pdf',mimeType:'application/pdf',buffer:pdf});await f.waitForSelector('#drogaria-review [data-apply]',{timeout:40000});await foto('1-pdf');
 const L=()=>f.evaluate(()=>{const d=document.querySelector('#drogaria-review');return {v:Object.fromEntries([...d.querySelectorAll('[data-value]')].map(i=>[i.dataset.value,i.value])),o:Object.fromEntries([...d.querySelectorAll('.lc-campo')].map(c=>[c.querySelector('[data-value]').dataset.value,(c.querySelector('.lc-org')||{}).textContent||''])),qr:(d.querySelector('.lc-cx:not(.lc-aviso)')||{}).textContent||'',a:(d.querySelector('.lc-cx a')||{}).href,av:!!d.querySelector('.lc-aviso'),conta:d.querySelector('[data-lc-conta]').textContent,larg:d.scrollWidth-d.clientWidth}});
 let r=await L();ok(r.v.cnpj==='12.345.678/0001-95'&&r.v.validade==='14/03/2027'&&/^4771-7\/01/.test(r.v.cnae),'PDF com texto lido sem internet, sem nenhum toque antes');
 ok(/Página 1:.*CNPJ: 12\.345\.678/.test(r.o.cnpj)&&/Página 2:.*validade: 14\/03\/2027/.test(r.o.validade),'cada dado mostra a página e o trecho de origem ['+r.o.validade+']');
 ok(/portal\.exemplo\.gov\.br/.test(r.qr)&&/não comprova/.test(r.qr)&&r.a==='https://portal.exemplo.gov.br/validar?doc=2026118273&cod=AB12CD34','QR Code lido no PDF, com o site e o aviso sobre autenticidade');
 ok(!r.av,'tipo certo: sem aviso');ok(r.larg<=1,'sem rolagem lateral em 390 px');ok(/^0 de \d+ dados/.test(r.conta),'nada sai conferido sozinho ('+r.conta+')');
 await f.click('#drogaria-review [data-apply]');ok(await f.evaluate(()=>!window.__apl&&/sem conferência/.test(document.querySelector('.lc-falta').textContent)),'aplicar com dado sem conferência avisa e não aplica no primeiro toque');await foto('2-falta');
 await f.fill('#drogaria-review [data-value="validade"]','15/03/2027');ok(/^1 de/.test((await L()).conta),'dado corrigido à mão conta como conferido');
 await f.click('#drogaria-review [data-lc-todos]');r=await L();const [a1,a2]=r.conta.match(/\d+/g);ok(a1===a2,'“Conferi todos” ('+r.conta+')');await f.click('#drogaria-review [data-apply]');
 r=await f.evaluate(()=>window.__apl&&{v:window.__apl.fields.validade,c:window.__apl.source.conferidos.length});ok(r&&r.v==='15/03/2027'&&r.c===+a1,'aplica os dados e registra os conferidos '+JSON.stringify(r));
 /* segurança: conteúdo do QR nunca vira código nem link que não seja de site */
 r=await f.evaluate(()=>{const d=document.createElement('div');document.body.appendChild(d);LeitorConf.monta(d,{qr:'javascript:alert(1)//<img src=x onerror=1>',rawText:'',fields:{}});const x={a:!!d.querySelector('a'),i:!!d.querySelector('img'),t:/javascript:alert/.test(d.textContent)};d.innerHTML='';LeitorConf.monta(d,{qr:'http://site-qualquer.com/x',rawText:'',fields:{}});x.w=/não é \.gov\.br/.test(d.textContent);d.remove();return x});ok(!r.a&&!r.i&&r.t&&r.w,'QR com texto suspeito aparece só como texto; site fora de .gov.br leva alerta');
 r=await f.evaluate(()=>{const o=LeitorConf.origem,t='Emitido em 14/03/2026\nVálida até 14 de março de 2027\nCódigo 77\nAtividade: comércio varejista\nde medicamentos';return [o(t,'14/03/2027','Validade').trecho,o(t,'2027-03-14','Validade').trecho,o(t,'99.999','x'),o(t,'7','Código'),o(t,'comércio varejista de medicamentos','Atividade').parte]});ok(/março/.test(r[0])&&/março/.test(r[1])&&r[2]===null&&r[3]===null&&r[4]===true,'origem: data por extenso, valor em duas linhas e valor que não está no texto');
 fora=false;await ctx.setOffline(false);await p.goto('http://localhost:'+srv.address().port+'/roteiros/');await p.waitForTimeout(1200);
 /* segunda tela de leitura (Atacadista, Manipulação e EAC) com foto de certidão no lugar da licença */
 f=await abre('distribuidoras-transportadoras','Atacadista de medicamentos');await f.evaluate(()=>{window.__apl=null;OcrPadrao.ler('licenca_sanitaria',{onApply:(v,m)=>{window.__apl=v}})});
 await f.setInputFiles('[data-arq-in]',{name:'certidao.jpg',mimeType:'image/jpeg',buffer:crt});await f.waitForSelector('[data-aplica]',{timeout:90000});await foto('3-tipo');
 r=await f.evaluate(()=>({av:(document.querySelector('.lc-aviso')||{}).textContent||'',qr:(document.querySelector('.lc-cx:not(.lc-aviso)')||{}).textContent||'',o:document.querySelectorAll('.lc-org').length}));
 ok(/Certidão de Regularidade/.test(r.av)&&/sugestão/.test(r.av),'certidão lida como licença: avisa que o tipo parece outro');ok(/portal\.exemplo\.gov\.br/.test(r.qr),'QR Code lido na foto');ok(r.o>0,'origem dos dados também na segunda tela');
 await f.click('[data-aplica]');ok(await f.evaluate(()=>!window.__apl),'segunda tela: primeiro toque avisa');await f.click('[data-aplica]');ok(await f.evaluate(()=>!!window.__apl),'segunda tela: “Aplicar assim mesmo” aplica');
 ok(!erros.length,'sem erros de execução '+erros.join(' | '));
 }finally{await b.close();srv.close()}})().catch(e=>T.falha(e.stack));
