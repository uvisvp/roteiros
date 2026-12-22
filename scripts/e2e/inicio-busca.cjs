'use strict';
/* Tela inicial: uma busca para roteiro, pergunta, CNPJ e produto; inspeção em andamento (continuar no ponto, relatório,
   guardar e começar outra) e guardadas. Uso: node scripts/e2e/inicio-busca.cjs */
const T=require('./lib.cjs');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
(async()=>{const b=await T.navegador();try{const p=await b.newPage({viewport:{width:390,height:844}}),erros=[];p.on('pageerror',e=>erros.push(e.message));p.on('dialog',d=>d.accept());
 await p.goto(T.INDEX);await p.waitForTimeout(900);
 const busca=async q=>{await p.fill('#uvs-busca-in',q);await p.waitForTimeout(500);return p.evaluate(()=>({r:[...document.querySelectorAll('#uvs-busca-res button')].map(x=>x.innerText.replace(/\s+/g,' ')),m:[...document.querySelectorAll('#uvs-busca-mais button')].map(x=>x.innerText.replace(/\s+/g,' ')),t:document.querySelector('#uvs-busca-mais').innerText}))};
 const modulo=async()=>{await p.waitForTimeout(3200);return p.frames().find(x=>x!==p.mainFrame())},volta=async()=>{await p.evaluate(()=>window.__cascaVoltarDireto());await p.waitForTimeout(300);const x=await p.$('#tela-lista.on [data-home]');if(x)await x.click();await p.waitForTimeout(500)};
 ok(await p.evaluate(()=>document.querySelectorAll('.nucleus-card').length>=6&&!document.querySelector('#uvs-and article')),'núcleos continuam na tela e, sem rascunho, não há “Em andamento”');
 let r=await busca('geladeira');ok(/também é procurado como: termolábil/.test(r.t)&&r.m.some(x=>/^Drogaria › /.test(x))&&r.m.some(x=>/^Atacadista/.test(x)),'“geladeira” acha perguntas dos dois roteiros pelo dicionário ('+r.m.length+')');
 if(process.env.FOTO)await p.screenshot({path:process.env.FOTO+'-busca.png'});
 r=await busca('vacinação');ok(r.r.some(x=>/^Vacinação/.test(x)),'a busca de roteiros continua');
 r=await busca('12.345.678/0001-95');ok(r.m.length===3&&/^Consultar CNPJ/.test(r.m[0])&&/com este CNPJ/.test(r.m[1])&&!r.r.length,'CNPJ válido: consulta ou inicia um dos dois roteiros');
 r=await busca('12.345.678/0001-90');ok(r.m.length===1&&/dígito verificador não confere/.test(r.t),'CNPJ com dígito errado: avisa');
 /* inicia com o CNPJ */
 await busca('12.345.678/0001-95');await p.click('#uvs-busca-mais [data-cnpj="drogaria"]');let f=await modulo();
 ok(await f.evaluate(()=>/12\.345\.678\/0001-95/.test(DrogariaAPI.getState().meta.cnpj||'')),'Drogaria abre com o CNPJ preenchido');
 await f.evaluate(()=>{const s=structuredClone(DrogariaAPI.getState());s.meta.fantasia='Drogaria do Teste';s.answers.doc_lfs='sim';DrogariaAPI.setState(s)});await p.waitForTimeout(500);
 await f.evaluate(()=>__p2.vai(4));await p.waitForTimeout(1500);await volta();
 let c=await p.evaluate(()=>document.querySelector('#uvs-and').innerText);ok(/Em andamento/.test(c)&&/Drogaria do Teste/.test(c)&&/Parou em:/.test(c),'em andamento: nome e ponto em que parou ('+c.replace(/\s+/g,' ').slice(0,140)+')');
 if(process.env.FOTO)await p.screenshot({path:process.env.FOTO+'-andamento.png'});
 await p.click('#uvs-and [data-a="cont"]');f=await modulo();ok(await f.evaluate(()=>__p2.estado().vista)===4,'Continuar volta à etapa em que parou');await volta();
 await p.click('#uvs-and [data-a="rel"]');f=await modulo();ok(await f.evaluate(()=>/relat/i.test((document.querySelector('.uvis-topnav [aria-current="page"],[data-tab][aria-current="page"],[data-tab].on')||document.body).textContent)),'Relatório abre direto');await volta();
 /* pergunta achada na busca */
 r=await busca('termômetro');await p.click('#uvs-busca-mais [data-vai="distribuidoras-transportadoras"]');f=await modulo();
 const v=await f.evaluate(()=>{const e=__p2.estado(),t=document.querySelector('[data-p2-tema="'+e.tema+'"]');return {e,topo:t&&t.getBoundingClientRect().top}});ok(v.e.tema&&v.topo<500,'o resultado abre o roteiro na pergunta ('+JSON.stringify(v)+')');await volta();
 /* guardar e começar outra */
 await p.fill('#uvs-busca-in','');await p.waitForTimeout(300);await p.click('#uvs-and article [data-a="nova"]');f=await modulo();
 ok(await f.evaluate(()=>!DrogariaAPI.getState().meta.fantasia&&!DrogariaAPI.getState().answers.doc_lfs),'Guardar e começar outra: abre em branco');await volta();
 c=await p.evaluate(()=>document.querySelector('#uvs-and').textContent);ok(/Guardadas neste aparelho \(1\)/.test(c)&&/Drogaria do Teste/.test(c),'a anterior fica em Guardadas');
 await p.evaluate(()=>document.querySelector('#uvs-and [data-ret]').click());f=await modulo();ok(await f.evaluate(()=>DrogariaAPI.getState().meta.fantasia==='Drogaria do Teste'),'Retomar traz a inspeção de volta');
 ok(!erros.length,'sem erros na página '+erros.join(' | '));
 }finally{await b.close()}})().catch(e=>T.falha(e.stack));
