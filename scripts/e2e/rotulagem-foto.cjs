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
 const p=await ctx.newPage(),erros=[],baixou=[],avisos=[];p.on('download',d=>baixou.push(d.suggestedFilename()));p.on('pageerror',e=>erros.push(e.message));p.on('dialog',d=>{avisos.push(d.message());d.accept()});
 await p.goto('http://localhost:'+srv.address().port+'/roteiros/');await p.waitForTimeout(900);
 await p.evaluate(()=>window.__cascaAbrirRoteiro('Alimentos','alimentos-integrado','Rotulagem, consultas e composição',''));await p.waitForTimeout(4000);
 const f=p.frames().find(x=>x!==p.mainFrame());
 /* pelo caminho do uso: cartão Rotulagem, bloco das fotos e botão visível */
 await f.click('[data-food-panel="p-rotulo"]');
 const abre=async()=>{await f.evaluate(()=>{document.querySelector('#food-evidencias').open=true});await f.locator('#p-rotulo button:visible',{hasText:/Ler rótulo por foto/}).first().click({timeout:5000})};
 await abre();await p.waitForTimeout(1200);const m=f.childFrames()[0];ok(!!m,'leitor do rótulo aberto');
 const foto=n=>saida&&p.screenshot({path:path.join(saida,n+'.png')});await foto('1-inicio');
 const passo=()=>m.evaluate(()=>RotuloPasso.atual()),noPasso=n=>m.waitForFunction(n=>RotuloPasso.atual()===n,n,{timeout:5000});
 /* cada toque é de verdade: o botão precisa estar à vista, sem rolar a página do leitor */
 const segue=async n=>{await m.click('#rt-segue');await noPasso(n)},volta=async n=>{await m.click('#rt-volta');await noPasso(n)};
 const avalia=async k=>{while(await passo()>1)await volta(await m.evaluate(()=>{const a=RotuloPasso.atual();return a-1}));await m.click('#rt-limpar').catch(()=>{});for(const x in J[k])await m.setInputFiles('#rt-'+x,J[k][x]);await m.waitForFunction(()=>['frente','verso','tabela','lote'].every(f=>/boa|Refaça/.test(document.getElementById('rt-est-'+f).textContent)));
  await m.check('#rt-faces');const t=Date.now();await m.click('#rt-analisar');await m.waitForFunction(()=>RotuloPasso.atual()===2,null,{timeout:120000});console.log(k,Date.now()-t+' ms');await foto(k+'-numeros');await segue(3);
  return m.evaluate(()=>[...document.querySelectorAll('.rt-av')].map(c=>({id:c.dataset.id,st:c.dataset.st,t:c.textContent})))};
 let r=await avalia('certo');const de=(l,s)=>l.filter(i=>i.st===s).map(i=>i.id);console.log('certo:',JSON.stringify({desacordo:de(r,'desacordo'),conferir:de(r,'conferir'),ok:de(r,'ok')}));
 ok(await m.evaluate(()=>['frente','verso','tabela'].every(f=>/boa/.test(document.getElementById('rt-est-'+f).textContent))),'a foto é avaliada ao ser escolhida');
 ok(!de(r,'desacordo').length,'rótulo certo: nenhum desacordo'+(de(r,'desacordo').length?': '+de(r,'desacordo'):''));
 ok(['alergenicos','gluten','lactose','ingredientes','validade','lote','tabela','contas'].every(i=>de(r,'ok').includes(i)),'rótulo certo: dizeres e contas reconhecidos');await foto('2-certo');
 r=await avalia('errado');console.log('errado:',JSON.stringify({desacordo:de(r,'desacordo'),conferir:de(r,'conferir')}));
 for(const [i,n] of [['alergenicos','leite fora da advertência'],['gluten','“não contém glúten” com trigo'],['tartrazina','INS 102 sem o nome'],['colorido','corante sem “colorido artificialmente”'],['validade','prazo vencido']])ok(de(r,'desacordo').includes(i),'rótulo com defeito: aponta '+n);
 ok(de(r,'conferir').includes('conta-vd'),'%VD errado fica em “conferir” antes de confirmar os números');
 const c=r.find(i=>i.id==='alergenicos').t;ok(/Lido:/.test(c)&&/O que conferir:/.test(c)&&/Infração:/.test(c)&&/727\/2022, art\. 13/.test(c)&&/13\.725\/2004, art\. 49/.test(c),'cada item mostra o que foi lido, o que conferir, a infração e a norma');await foto('3-errado');
 await volta(2);const lin=await m.evaluate(()=>({n:document.querySelectorAll('.rt-lin').length,fotos:document.querySelectorAll('.rt-lin canvas').length,largura:document.documentElement.scrollWidth-innerWidth}));ok(lin.n>=10&&lin.fotos>=9&&lin.largura<=0,'conferência lado a lado: '+lin.fotos+' linhas com o pedaço da foto, sem rolagem lateral');
 await m.evaluate(()=>document.querySelector('.rt-lin[data-id=gordTotais]').scrollIntoView());await foto('4-comparar');
 await m.click('#rt-bate-tudo');ok(await m.evaluate(()=>{const c=document.querySelector('.rt-av[data-id=conta-vd]');return c&&c.dataset.st==='desacordo'&&/Gorduras saturadas: declarado 24%, calculado 14%/.test(c.textContent)}),'números confirmados: %VD vira desacordo, com a conta');
 /* corrigir o valor refaz a conta */
 await m.fill('.rt-lin[data-id=gordSat] label:nth-child(3) input','14');ok(await m.evaluate(()=>!document.querySelector('.rt-av[data-id=conta-vd]')&&!document.querySelector('.rt-lin[data-id=gordSat]').dataset.c),'corrigir o número refaz a conta e pede nova confirmação');
 await m.fill('.rt-lin[data-id=gordSat] label:nth-child(3) input','24');await m.click('.rt-lin[data-id=gordSat] .rt-bate');
 /* depois da tabela: “Continuar” está à vista, no alto e no fim da página */
 const aVista=q=>m.evaluate(q=>{const e=document.querySelector(q),b=e.getBoundingClientRect(),x=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return !e.hidden&&b.height>=44&&(x===e||e.contains(x))},q);
 for(const y of [0,1e6]){await m.evaluate(y=>scrollTo(0,y),y);ok(await aVista('#rt-segue')&&await aVista('#rt-volta'),'tabela, '+(y?'fim':'início')+' da página: Continuar e Voltar à vista')}await foto('5-tabela-fim');
 await segue(3);await foto('6-resultado');
 const resp=async(i,d)=>{const q='.rt-av[data-id='+i+']';if(await m.getAttribute(q+' .rt-cab','aria-expanded')!=='true')await m.click(q+' .rt-cab');await m.click(q+' [data-dec='+d+']')};
 await resp('alergenicos','sim');const ab=await m.evaluate(()=>{const c=document.querySelector('.rt-cab[aria-expanded=true]'),a=c&&c.closest('.rt-av'),b=a&&a.getBoundingClientRect();return a&&{id:a.dataset.id,topo:Math.round(b.top),h:innerHeight}});
 ok(ab&&ab.id!=='alergenicos'&&ab.topo>60&&ab.topo<ab.h/2,'responder abre o próximo item sem decisão, à vista '+JSON.stringify(ab));await foto('7-proximo');
 await resp('conta-vd','sim');await resp('colorido','nao');await segue(4);await foto('8-conclusao');
 ok(await m.evaluate(()=>/Não conforme/.test(document.querySelector('.rt-fim').innerText)&&/2 desacordos confirmados/.test(document.querySelector('.rt-fim').innerText)&&/Sem decisão/.test(document.querySelector('#rt-concl').innerText)),'conclusão: situação, confirmados e o que falta decidir');
 /* o “voltar” do aparelho anda uma etapa, fecha o leitor na primeira e não sai do módulo */
 const aberto=()=>f.evaluate(()=>!document.querySelector('#food-ocr-modal').hidden),tira=()=>p.evaluate(()=>history.back());
 for(const n of [3,2])await tira(),await noPasso(n);await segue(3);ok(await m.evaluate(()=>document.querySelector('[data-id=alergenicos] [data-dec=sim]').getAttribute('aria-pressed')==='true'),'voltar do aparelho e avançar: as respostas continuam');
 await tira();await noPasso(2);await tira();await noPasso(1);await foto('9-voltou-inicio');ok(await aVista('#rt-segue'),'de volta às fotos, “Ver avaliação” leva adiante');await tira();await p.waitForTimeout(300);
 ok(!await aberto()&&await p.evaluate(()=>document.querySelector('#tela-app').classList.contains('on')),'voltar na primeira etapa fecha o leitor e fica no módulo');
 await abre();await p.waitForTimeout(300);ok(await aberto()&&await passo()===1&&f.childFrames()[0]===m,'reabrir mantém a avaliação');await segue(2);await segue(3);
 await p.click('body',{position:{x:1,y:1}}).catch(()=>{});await f.click('#food-ocr-close');await p.waitForTimeout(300);ok(!await aberto(),'Fechar sai de qualquer etapa');
 await abre();await p.waitForTimeout(300);ok(await passo()===3,'reabre na etapa em que estava');await segue(4);
 const doc=p.waitForEvent('download',{timeout:15000});await m.click('#rt-word');ok(/\.docx$/.test((await doc).suggestedFilename()),'relatório da avaliação em Word');
 const bl=await m.evaluate(()=>RotuloBlocos());ok(bl.filter(x=>x.type==='image').length===4&&bl.some(x=>x.type==='table')&&bl.some(x=>/leite na lista de ingredientes/.test(x.text)),'o Word leva constatações, tabela e as quatro fotos');
 await m.click('#rt-segue');await p.waitForTimeout(500);await foto('10-ficha');
 const fim=await f.evaluate(()=>{const c=document.querySelector('#rm-foto-fim'),b=c.getBoundingClientRect();return {t:c.innerText,v:b.height>80&&b.top>=0&&b.bottom<=innerHeight,m:document.querySelector('#food-ocr-modal').hidden}});ok(fim.m&&fim.v&&/levada para a ficha/.test(fim.t)&&/Ir para a conclusão/.test(fim.t),'levar para a ficha: leitor fecha e o próximo passo está à vista '+JSON.stringify(fim));
 await p.waitForTimeout(400);ok(await f.evaluate(()=>{const b=document.querySelector('#rm-foto-fim').getBoundingClientRect();return b.height>80&&b.top>=0&&b.bottom<=innerHeight}),'a tela não pula depois');
 ok(baixou.length===1&&!baixou.some(n=>/json/i.test(n)),'nenhum arquivo JSON sai do leitor '+baixou);
 const v=await f.evaluate(()=>{const g=k=>document.querySelector('[data-food-record="'+k+'"]').value;return {facts:g('facts'),legal:g('legal'),c:g('conclusion'),lot:g('lot'),porcao:document.querySelector('#nt-porcao').value,sodio:document.querySelector('#nt-sodio').value}});
 ok(/leite na lista de ingredientes/.test(v.facts)&&/%VD/.test(v.facts)&&!/Expor[^\n]*Colorido/.test(v.facts)&&/Ainda não conferido:.*glúten/.test(v.facts),'só o confirmado vai para as constatações; o resto é listado como não conferido');
 ok(/727\/2022, art\. 13/.test(v.legal)&&/429\/2020, art\. 12/.test(v.legal)&&/13\.725\/2004, art\. 49/.test(v.legal)&&v.c==='Não conforme','normas e conclusão preenchidas '+JSON.stringify([v.legal.slice(0,300),v.c]));ok(v.porcao==='30'&&v.sodio==='90'&&v.lot==='2305','porção, sódio e lote preenchidos '+JSON.stringify([v.porcao,v.sodio,v.lot]));
 /* o leitor recarregado oferece a avaliação guardada; “Voltar à avaliação” reabre */
 await f.click('#rm-foto-fim button:last-child',{timeout:5000});await p.waitForTimeout(300);ok(await aberto()&&await passo()===4,'“Voltar à avaliação da foto” reabre na conclusão');
 const guardado=await m.evaluate(()=>{const o=JSON.parse(localStorage.getItem('alimentos-rotulo-foto-v1'));return {dec:Object.keys(o.dec).length,kb:Math.round(JSON.stringify(o).length/1024),foto:'imgs' in o||'foto' in o}});ok(guardado.dec===3&&!guardado.foto&&guardado.kb<200,'avaliação guardada no aparelho, sem as fotos '+JSON.stringify(guardado));
 fora=true;r=await avalia('certo').catch(e=>(console.log(String(e).slice(0,200)),[]));ok(r.length>10,'segunda avaliação sem internet');
 /* foto da tabela que não sai: a avaliação segue sem os números e volta às fotos, sem etapa vazia */
 await volta(2);await volta(1);await m.click('#rt-limpar');ok(await m.evaluate(()=>localStorage.getItem('alimentos-rotulo-foto-v1')===null&&!RotuloPasso.tem()),'Limpar apaga a avaliação guardada');
 await m.setInputFiles('#rt-lote',J.certo.lote);await m.waitForFunction(()=>!document.querySelector('#rt-analisar').disabled);await m.click('#rt-analisar');await m.waitForFunction(()=>RotuloPasso.atual()>1,null,{timeout:60000});
 ok(await passo()===3&&await m.evaluate(()=>/tabela nutricional não foi lida/.test(document.querySelector('#rt-aval').innerText)),'sem tabela: vai direto ao resultado e avisa');await volta(1);await segue(3);
 await f.click('#food-ocr-close');await p.waitForTimeout(300);
 /* aplicativo fechado e aberto de novo: a avaliação guardada é oferecida */
 await f.evaluate(()=>{const i=document.querySelector('#food-ocr-modal iframe');i.srcdoc=i.srcdoc});await p.waitForTimeout(1200);await abre();const m2=f.childFrames()[0];await m2.click('#rt-retoma',{timeout:5000});ok(await m2.evaluate(()=>RotuloPasso.atual()===3&&document.querySelectorAll('.rt-av').length>10),'“Continuar de onde parou” reabre a avaliação guardada');
 ok(!erros.length,'sem erros de execução '+erros.slice(0,3).join(' | '));
 /* uma letra trocada na leitura não pode virar “atende” */
 const L=await m2.evaluate(()=>{const i=(t,id)=>{const e=RotuloAvaliacao.avalia({cat:'geral',faces:true,partes:[{face:'verso',texto:t,boa:true}]}).find(y=>y.id===id);return e&&e.st};
  return {adv:i('Ingredientes: farinha de tigo, açúcar.\nALÉRGICOS: CONTÉM TRIGO.\nNÃO CONTÉM GLÚTEN.','gluten'),quase:i('Ingredientes: farinha de tigo, açúcar.\nNÃO CONTÉM GLÚTEN.','gluten'),alerg:i('Ingredientes: farinha de arroz, leile em pó.\nCONTÉM GLÚTEN.','alergenicos'),pode:i('Ingredientes: farinha de arroz, açúcar.\nALÉRGICOS: PODE CONTER TRIGO.\nNÃO CONTÉM GLÚTEN.','gluten'),certo:i('Ingredientes: farinha de arroz, açúcar.\nNÃO CONTÉM GLÚTEN.','gluten'),semLista:i('NÃO CONTÉM GLÚTEN.','gluten')}});
 ok(L.adv==='desacordo'&&L.quase==='conferir'&&L.alerg==='conferir'&&L.pode==='conferir'&&L.semLista==='conferir'&&L.certo==='ok','letra trocada na leitura, advertência que contradiz e lista não lida nunca saem como atendido '+JSON.stringify(L));
 }finally{await b.close();srv.close()}console.log(process.exitCode?'rotulagem-foto: FALHOU':'rotulagem-foto: OK')})().catch(e=>T.falha(e.stack));
