'use strict';
/* Roteiro corrido (Drogaria, Atacadista e Farmácia com manipulação): rolar passa por todas as etapas, na ordem, e a barra acompanha; responder não move a
   tela; o que uma etapa muda nas outras aparece; “Limpar” só alcança a etapa em leitura; a busca por termos do dia a dia
   funciona em Infrações / Não conformidades e no assistente. Uso: node scripts/e2e/roteiro-corrido.cjs [drogaria|distribuidoras-transportadoras|farmacia-manipulacao] */
const T=require('./lib.cjs');
const APPS=[['drogaria','Drogaria'],['distribuidoras-transportadoras','Atacadista de medicamentos'],['farmacia-manipulacao','Farmácia com manipulação']].filter(a=>!process.argv[2]||a[0]===process.argv[2]);
(async()=>{const b=await T.navegador();try{await Promise.all(APPS.map(async([app,titulo])=>{const D=app==='drogaria',M=app==='farmacia-manipulacao',Q=M?'.req':'.q',ok=(c,m)=>{if(c)console.log('ok  '+titulo+': '+m);else T.falha(titulo+': '+m)};
 const {p,f,erros}=await T.abre('Medicamentos',app,titulo,'',{browser:b,viewport:{width:390,height:844}});
 const calma=async()=>{for(let i=0;i<80;i++){await p.waitForTimeout(150);if(!await f.evaluate(()=>__p2.estado().pendente))return}T.falha(titulo+': a folha não terminou')};
 await f.evaluate(q=>{window.__Q=q},Q);const ks=await f.evaluate(()=>__p2.A.etapas().map(e=>e.k));await T.folha(f,p,ks[0]);
 /* rolagem */
 await p.mouse.move(190,500);const vistas=[],barra=new Set();let y0=-1,par=0;
 for(let i=0;i<400&&par<4;i++){await p.mouse.wheel(0,1100);await p.waitForTimeout(40);const s=await f.evaluate(()=>({y:pageYOffset,v:__p2.estado().vista,a:__p2.estado().ativo,b:document.querySelector('.p2-etapa').innerText.replace(/\s+/g,' ')}));if(vistas[vistas.length-1]!==s.v)vistas.push(s.v);barra.add(s.b.split(/ \d+\/\d+$/)[0]);par=s.y===y0?par+1:0;y0=s.y}
 ok(vistas.join()===ks.join(),'rolar passa pelas etapas na ordem ('+vistas.join()+')');ok(barra.size===ks.length,'a barra mostra cada etapa ('+barra.size+')');
 /* cada etapa alcançada pelo sumário começa no alto */
 let mal=[];for(const k of [ks[ks.length-1],ks[1],ks[3]]){await f.evaluate(k=>__p2.vai(k),k);await p.waitForTimeout(500);const r=await f.evaluate(k=>[__p2.estado().vista,Math.round(document.querySelector('.p2-bloco[data-p2-k="'+k+'"]').getBoundingClientRect().top)],k);if(r[0]!==k||r[1]<0||r[1]>260)mal.push(k+': '+r)}ok(!mal.length,'ir a uma etapa leva ao começo dela '+mal.join(' | '));
 /* responder não move */
 mal=[];const resp=await f.evaluate(()=>[...document.querySelectorAll('.p2-bloco '+__Q)].filter(q=>q.offsetParent&&[...q.querySelectorAll('button')].some(x=>/^não$/i.test(x.textContent.trim()))).length);
 for(let i=0;i<5;i++){const sel=await f.evaluate(([i,n])=>{const qs=[...document.querySelectorAll('.p2-bloco '+__Q)].filter(q=>q.offsetParent&&[...q.querySelectorAll('button')].some(x=>/^não$/i.test(x.textContent.trim())&&x.getAttribute('aria-pressed')!=='true'&&!x.classList.contains('on'))),q=qs[Math.floor((i+.5)*qs.length/n)],x=[...q.querySelectorAll('button')].find(x=>/^não$/i.test(x.textContent.trim()));x.scrollIntoView({block:'center'});return 'button'+[...x.attributes].filter(a=>/^data-/.test(a.name)&&!/rot/.test(a.name)).map(a=>'['+a.name+'="'+CSS.escape(a.value)+'"]').join('')},[i,5]);
  await p.waitForTimeout(350);const y=()=>f.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(x=>x.offsetParent);return e?Math.round(e.getBoundingClientRect().top):null},sel);const a=await y();await f.evaluate(s=>[...document.querySelectorAll(s)].find(x=>x.offsetParent).click(),sel);await calma();const z=await y();if(z===null||Math.abs(z-a)>4)mal.push(sel+': '+a+' → '+z)}
 ok(resp>20&&!mal.length,'responder não move a tela '+mal.join(' | '));
 /* dependências: mudar a etapa 1 atualiza as demais */
 const antes=await f.evaluate(()=>__p2.estado().refeitas);
 await f.evaluate(async k=>{const R=()=>document.querySelector('.p2-bloco[data-p2-k="'+k+'"]'),n=R().querySelectorAll('input[type=checkbox],input[type=radio]').length;for(let i=0;i<Math.min(n,40);i++){const e=R().querySelectorAll('input[type=checkbox],input[type=radio]')[i];if(e&&e.offsetParent)e.click();await new Promise(r=>setTimeout(r,25))}},ks[0]);await p.waitForTimeout(900);await calma();
 const dv=await f.evaluate(()=>[__p2.diverge(),__p2.estado().refeitas]);ok(!dv[0].length,'mudar o perfil atualiza as outras etapas ('+(dv[1]-antes)+' redesenhada(s))'+(dv[0].length?': desatualizadas '+dv[0]:''));
 /* responder e saltar em seguida: a posição da resposta não pode trazer a tela de volta */
 mal=[];for(const [de,para] of [[ks[3],ks[1]],[ks[1],ks[4]],[ks[2],ks[0]]]){const y=await f.evaluate(([de,para])=>{const x=[...document.querySelectorAll('.p2-bloco[data-p2-k="'+de+'"] '+__Q+' button')].filter(x=>x.offsetParent&&x.getAttribute('aria-pressed')!=='true'&&!x.classList.contains('on')&&/^(sim|não)$/i.test(x.textContent.trim()))[0];if(!x)return null;x.scrollIntoView({block:'center'});x.click();__p2.vai(para);return true},[de,para]);await p.waitForTimeout(700);const v=await f.evaluate(()=>__p2.estado().vista);if(y&&v!==para)mal.push(de+' → '+para+': parou em '+v)}await calma();ok(!mal.length,'responder e saltar logo em seguida leva à etapa pedida '+mal.join(' | '));
 /* limpar */
 const nsec=()=>f.evaluate(()=>__p2.varre().map(e=>[e.k,e.temas.reduce((s,t)=>s+t.q.filter(q=>q.r).length,0)]));
 for(const k of [ks[1],ks[2]]){await f.evaluate(k=>{const R=document.querySelector('.p2-bloco[data-p2-k="'+k+'"]'),x=[...R.querySelectorAll(__Q+' button')].filter(x=>x.offsetParent&&/^sim$/i.test(x.textContent.trim()))[0];if(x)x.click()},k);await p.waitForTimeout(300)}await calma();
 await f.evaluate(k=>__p2.vai(k),ks[1]);await p.waitForTimeout(500);const a=await nsec();await f.evaluate(s=>document.querySelector(s)?.click(),D?'#clear,[data-clear],.ui-clear':M?'#pharmacyDock [data-med-clear]':'#distClear');await p.waitForTimeout(900);await calma();const z=await nsec();
 ok(a[1][1]>0&&z[1][1]===0&&a.every((x,i)=>i===1||z[i][1]===x[1]),'“Limpar” só apaga a etapa em leitura ('+a.map(x=>x[1])+' → '+z.map(x=>x[1])+')');
 /* infrações */
 await f.evaluate(()=>__p2.A.infracoes());await p.waitForTimeout(700);const campo=D?'#inventory-search':M?'#infraSearch':'#p2-ncq',res=D?'#inventory-items':M?'#infraList':'#p2-ncr';
 const busca=async q=>{await f.fill(campo,q);await p.waitForTimeout(400);return f.evaluate(r=>{const e=document.querySelector(r);return {n:e.querySelectorAll('.box,article').length,t:e.textContent}},res)};
 let r=await busca('geladeira');ok(r.n>0&&/também é procurado como: termolábil/.test(r.t),'infrações: “geladeira” acha pelos sinônimos ('+r.n+')');
 r=await busca(M?'5.6':'art. 43');ok(r.n>0,'infrações: o trecho literal continua valendo ('+r.n+')');r=await busca('zzzz');ok(r.n===0&&/Nenhuma infração/.test(r.t),'infrações: termo sem resultado avisa');
 await busca('geladeira');if(D){await f.evaluate(()=>document.querySelector('#inventory-items input[type=checkbox]').click());ok(await f.evaluate(()=>(DrogariaAPI.getState().meta.infracoes_sel||[]).length===1),'infrações: marcar no resultado grava')}
 else if(M){await f.evaluate(()=>document.querySelector('#infraList [data-pin-infra]').click());await p.waitForTimeout(300);ok(await f.evaluate(()=>state.selectedInfra.length===1&&/Retirar seleção/.test(document.querySelector('#infraList').textContent)),'infrações: selecionar no resultado grava')}
 else{await f.evaluate(()=>document.querySelector('[data-p2-nc]').click());await p.waitForTimeout(400);ok(await f.evaluate(()=>state.manualNC.length===1&&!!state.manualNC[0].legal&&!!document.querySelector('#p2-ncr .p2-rs')),'não conformidades: “Incluir como NC” abre a NC com texto e dispositivo')}
 await f.evaluate(()=>document.querySelector('[data-p2-ajuda]').click());await p.waitForTimeout(700);ok(await f.evaluate(()=>document.querySelector('#p2-q').value==='geladeira'&&document.querySelectorAll('#p2-r article').length>1),'assistente: abre com o mesmo termo');
 ok(!erros.length,'sem erros na página '+erros.slice(0,3).join(' | '));await p.close()}))}finally{await b.close()}
 console.log(process.exitCode?'roteiro-corrido: FALHOU':'roteiro-corrido: OK')})().catch(e=>{T.falha(e.stack);process.exit(1)});
