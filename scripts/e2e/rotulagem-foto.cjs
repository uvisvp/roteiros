'use strict';
/* Alimentos — avaliação do rótulo por foto: dois rótulos simulados (um certo e um com defeitos plantados)
   são fotografados, lidos no aparelho e avaliados; confere a tela de comparação e o envio à ficha.
   Uso: node scripts/e2e/rotulagem-foto.cjs [pasta para as capturas] */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),T=require('./lib.cjs');
const raiz=path.join(__dirname,'..','..'),saida=process.argv[2],tipos={'.js':'text/javascript','.html':'text/html; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
const ano=new Date().getFullYear();
const pagina=(corpo,w)=>`<body style="margin:0;padding:34px;width:${w}px;background:#fbfaf6;font:19px/1.5 Arial;color:#1c1c1c"><div style="transform:rotate(.5deg)">${corpo}</div>`;
const tabela=l=>'<b style="font-size:23px">INFORMAÇÃO NUTRICIONAL</b><br>Porções por embalagem: Cerca de 4<br>Porção: 30 g (3 biscoitos)<table style="border-collapse:collapse;font:20px Arial;width:700px;margin-top:6px">'+[['','100 g','30 g','%VD*'],...l].map(r=>'<tr style="border-bottom:1px solid #444">'+r.map((c,i)=>`<td style="padding:5px 8px;${i?'text-align:right':''}">${c}</td>`).join('')).join('')+'</table>*Percentual de valores diários fornecidos pela porção.';
const linhas=(sat,vdSat)=>[['Valor energético (kcal)','480','144','7'],['Carboidratos (g)','66','20','7'],['Açúcares totais (g)','30','9','']
 ,['Açúcares adicionados (g)','28','8,4','17'],['Proteínas (g)','6','1,8','4'],['Gorduras totais (g)','21','6,3','10'],['Gorduras saturadas (g)','9',sat,vdSat],['Gorduras trans (g)','0','0','0'],['Fibras alimentares (g)','2,5','0,8','3'],['Sódio (mg)','300','90','5']];
const verso=(ing,aviso)=>`<b>INGREDIENTES:</b> ${ing}<br><br><b>${aviso}</b><br><br>Conservar em local seco e fresco. Após aberto, consumir em até 5 dias, entre 15 °C e 25 °C.<br><br>Fabricado por: Alimentos Exemplo Ltda.<br>Rua das Flores, 100 - São Paulo - SP - CEP 01000-000<br>Indústria Brasileira`;
const ING='farinha de trigo enriquecida com ferro e ácido fólico, açúcar, gordura vegetal, cacau, soro de leite em pó, sal, emulsificante lecitina de soja, fermento químico bicarbonato de sódio e aromatizante.';
const FOTOS={
 certo:{frente:'<div style="font-size:54px;font-weight:700">EXEMPLO</div><div style="font-size:34px">BISCOITO RECHEADO DE CHOCOLATE</div><p>Contém aromatizante</p><div style="background:#000;color:#fff;padding:10px;font-weight:700;width:380px">ALTO EM<br>AÇÚCAR ADICIONADO<br>GORDURA SATURADA</div><p>Peso líquido 130 g</p>',
  verso:verso(ING,'ALÉRGICOS: CONTÉM TRIGO, LEITE E DERIVADOS DE SOJA. PODE CONTER AMENDOIM.<br>CONTÉM GLÚTEN. CONTÉM LACTOSE.'),tabela:tabela(linhas('2,7','14')),lote:`<div style="font:34px monospace">LOTE: 2305<br>VAL: 10/08/${ano+1}</div>`},
 errado:{frente:'<div style="font-size:54px;font-weight:700">EXEMPLO</div><div style="font-size:34px">BISCOITO RECHEADO DE CHOCOLATE</div><p>Peso líquido 130 g</p>',
  verso:verso(ING.replace('e aromatizante','corante INS 102 e aromatizante'),'ALÉRGICOS: CONTÉM TRIGO E DERIVADOS DE SOJA.<br>NÃO CONTÉM GLÚTEN.'),tabela:tabela(linhas('2,7','24')),lote:`<div style="font:34px monospace">LOTE: 2305<br>VAL: 10/08/${ano-1}</div>`}};
(async()=>{let fora=false;
 const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(raiz,u.replace(/^\/roteiros/,'').replace(/\/$/,'/index.html'));
  if(fora||!f.startsWith(raiz+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.statusCode=404;return r.end()}r.setHeader('content-type',tipos[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r)}).listen(0);
 const b=await T.navegador(),ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});try{
 await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 const g=await (await b.newContext({deviceScaleFactor:2})).newPage(),J={};
 for(const k in FOTOS){J[k]={};for(const f in FOTOS[k]){const w=f==='lote'?420:820;await g.setViewportSize({width:w+68,height:300});await g.setContent(pagina(FOTOS[k][f],w));J[k][f]={name:f+'.jpg',mimeType:'image/jpeg',buffer:await g.screenshot({type:'jpeg',quality:82,fullPage:true})}}}
 const p=await ctx.newPage(),erros=[];p.on('pageerror',e=>erros.push(e.message));p.on('dialog',d=>d.accept());
 await p.goto('http://localhost:'+srv.address().port+'/roteiros/');await p.waitForTimeout(900);
 await p.evaluate(()=>window.__cascaAbrirRoteiro('Alimentos','alimentos-integrado','Rotulagem, consultas e composição',''));await p.waitForTimeout(4000);
 const f=p.frames().find(x=>x!==p.mainFrame());
 const abre=()=>f.evaluate(()=>{const e=document.querySelector('#food-evidencias');if(e)e.open=true;[...document.querySelectorAll('button')].find(x=>/Ler r[óo]tulo por foto/.test(x.textContent)).click()});
 await abre();await p.waitForTimeout(1200);const m=f.childFrames()[0];ok(!!m,'leitor do rótulo aberto');
 const foto=n=>saida&&p.screenshot({path:path.join(saida,n+'.png')});await foto('1-inicio');
 const avalia=async k=>{await m.click('#rt-limpar').catch(()=>{});for(const x in J[k])await m.setInputFiles('#rt-'+x,J[k][x]);await m.waitForFunction(()=>['frente','verso','tabela','lote'].every(f=>/boa|Refaça/.test(document.getElementById('rt-est-'+f).textContent)));
  await m.check('#rt-faces');const t=Date.now();await m.click('#rt-analisar');await m.waitForSelector('.rt-placar',{timeout:120000});console.log(k,Date.now()-t+' ms');
  return m.evaluate(()=>[...document.querySelectorAll('.rt-av')].map(c=>({id:c.dataset.id,st:c.dataset.st,t:c.innerText})))};
 let r=await avalia('certo');const de=(l,s)=>l.filter(i=>i.st===s).map(i=>i.id);console.log('certo:',JSON.stringify({desacordo:de(r,'desacordo'),conferir:de(r,'conferir'),ok:de(r,'ok')}));
 ok(await m.evaluate(()=>['frente','verso','tabela'].every(f=>/boa/.test(document.getElementById('rt-est-'+f).textContent))),'a foto é avaliada ao ser escolhida');
 ok(!de(r,'desacordo').length,'rótulo certo: nenhum desacordo'+(de(r,'desacordo').length?': '+de(r,'desacordo'):''));
 ok(['alergenicos','gluten','lactose','ingredientes','validade','lote','tabela','contas'].every(i=>de(r,'ok').includes(i)),'rótulo certo: dizeres e contas reconhecidos');await foto('2-certo');
 r=await avalia('errado');console.log('errado:',JSON.stringify({desacordo:de(r,'desacordo'),conferir:de(r,'conferir')}));
 for(const [i,n] of [['alergenicos','leite fora da advertência'],['gluten','“não contém glúten” com trigo'],['tartrazina','INS 102 sem o nome'],['colorido','corante sem “colorido artificialmente”'],['validade','prazo vencido']])ok(de(r,'desacordo').includes(i),'rótulo com defeito: aponta '+n);
 ok(de(r,'conferir').includes('conta-vd'),'%VD errado fica em “conferir” antes de confirmar os números');
 const c=r.find(i=>i.id==='alergenicos').t;ok(/Lido:/.test(c)&&/O que conferir:/.test(c)&&/Infração:/.test(c)&&/727\/2022, art\. 13/.test(c)&&/13\.725\/2004, art\. 49/.test(c),'cada item mostra o que foi lido, o que conferir, a infração e a norma');await foto('3-errado');
 const lin=await m.evaluate(()=>({n:document.querySelectorAll('.rt-lin').length,fotos:document.querySelectorAll('.rt-lin canvas').length,largura:document.documentElement.scrollWidth-innerWidth}));ok(lin.n>=10&&lin.fotos>=9&&lin.largura<=0,'conferência lado a lado: '+lin.fotos+' linhas com o pedaço da foto, sem rolagem lateral');
 await m.evaluate(()=>document.querySelector('.rt-lin[data-id=gordTotais]').scrollIntoView());await foto('4-comparar');
 await m.click('#rt-bate-tudo');ok(await m.evaluate(()=>{const c=document.querySelector('.rt-av[data-id=conta-vd]');return c&&c.dataset.st==='desacordo'&&/Gorduras saturadas: declarado 24%, calculado 14%/.test(c.innerText)}),'números confirmados: %VD vira desacordo, com a conta');
 /* corrigir o valor refaz a conta */
 await m.fill('.rt-lin[data-id=gordSat] label:nth-child(3) input','14');ok(await m.evaluate(()=>!document.querySelector('.rt-av[data-id=conta-vd]')&&!document.querySelector('.rt-lin[data-id=gordSat]').dataset.c),'corrigir o número refaz a conta e pede nova confirmação');
 await m.fill('.rt-lin[data-id=gordSat] label:nth-child(3) input','24');await m.click('.rt-lin[data-id=gordSat] .rt-bate');
 for(const i of ['alergenicos','conta-vd'])await m.click('.rt-av[data-id='+i+'] [data-dec=sim]');await m.click('.rt-av[data-id=colorido] [data-dec=nao]');
 await f.evaluate(()=>document.querySelector('[data-rm-usar]').click());await p.waitForTimeout(500);
 const v=await f.evaluate(()=>{const g=k=>document.querySelector('[data-food-record="'+k+'"]').value;return {facts:g('facts'),legal:g('legal'),c:g('conclusion'),lot:g('lot'),porcao:document.querySelector('#nt-porcao').value,sodio:document.querySelector('#nt-sodio').value}});
 ok(/leite na lista de ingredientes/.test(v.facts)&&/%VD/.test(v.facts)&&!/Expor[^\n]*Colorido/.test(v.facts)&&/Ainda não conferido:.*glúten/.test(v.facts),'só o confirmado vai para as constatações; o resto é listado como não conferido');
 ok(/727\/2022, art\. 13/.test(v.legal)&&/429\/2020, art\. 12/.test(v.legal)&&/13\.725\/2004, art\. 49/.test(v.legal)&&v.c==='Não conforme','normas e conclusão preenchidas '+JSON.stringify([v.legal.slice(0,300),v.c]));ok(v.porcao==='30'&&v.sodio==='90'&&v.lot==='2305','porção, sódio e lote preenchidos '+JSON.stringify([v.porcao,v.sodio,v.lot]));
 fora=true;await abre();await p.waitForTimeout(500);r=await avalia('certo').catch(e=>(console.log(String(e).slice(0,200)),[]));ok(r.length>10,'segunda avaliação sem internet');
 ok(!erros.length,'sem erros de execução '+erros.slice(0,3).join(' | '));
 /* uma letra trocada na leitura não pode virar “atende” */
 const L=await m.evaluate(()=>{const i=(t,id)=>{const e=RotuloAvaliacao.avalia({cat:'geral',faces:true,partes:[{face:'verso',texto:t,boa:true}]}).find(y=>y.id===id);return e&&e.st};
  return {adv:i('Ingredientes: farinha de tigo, açúcar.\nALÉRGICOS: CONTÉM TRIGO.\nNÃO CONTÉM GLÚTEN.','gluten'),quase:i('Ingredientes: farinha de tigo, açúcar.\nNÃO CONTÉM GLÚTEN.','gluten'),alerg:i('Ingredientes: farinha de arroz, leile em pó.\nCONTÉM GLÚTEN.','alergenicos'),pode:i('Ingredientes: farinha de arroz, açúcar.\nALÉRGICOS: PODE CONTER TRIGO.\nNÃO CONTÉM GLÚTEN.','gluten'),certo:i('Ingredientes: farinha de arroz, açúcar.\nNÃO CONTÉM GLÚTEN.','gluten'),semLista:i('NÃO CONTÉM GLÚTEN.','gluten')}});
 ok(L.adv==='desacordo'&&L.quase==='conferir'&&L.alerg==='conferir'&&L.pode==='conferir'&&L.semLista==='conferir'&&L.certo==='ok','letra trocada na leitura, advertência que contradiz e lista não lida nunca saem como atendido '+JSON.stringify(L));
 }finally{await b.close();srv.close()}console.log(process.exitCode?'rotulagem-foto: FALHOU':'rotulagem-foto: OK')})().catch(e=>T.falha(e.stack));
