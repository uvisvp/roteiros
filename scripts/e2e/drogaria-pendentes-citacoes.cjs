'use strict';
/* Drogaria — correções de 22/12/2026: “Marcar como pendente” vale só para a pergunta tocada (e a marca
   antiga, que valia para várias, migra); receitas de outra UF e mapas e balanços em Controlados; art. 86 da
   RDC 44/2009 abre o texto; toda referência do catálogo com base validada. Uso: node scripts/e2e/drogaria-pendentes-citacoes.cjs */
const T=require('./lib.cjs');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
(async()=>{const b=await T.navegador();try{
 const {p,f,erros}=await T.abre('Medicamentos','drogaria','Drogaria','',{browser:b});
 const cartao=async n=>{await f.evaluate(()=>DrogariaAPI.changeView('roteiro',0));await p.waitForTimeout(250);await f.evaluate(n=>document.querySelector('.ui-card-grid [data-card="'+n+'"]').click(),n);await p.waitForTimeout(500)};
 const itens=()=>f.evaluate(()=>[...new Set([...document.querySelectorAll('#content [data-drg-item]')].map(x=>x.dataset.drgItem).filter(Boolean))]);
 const item=async id=>{await f.evaluate(id=>[...document.querySelectorAll('#content [data-drg-item]')].find(x=>x.dataset.drgItem===id).click(),id);await p.waitForTimeout(500)};
 const acesas=()=>f.evaluate(()=>document.querySelectorAll('.cmp-pbtn.on').length);
 await cartao(2);let repetidas=[],testados=0;
 for(const id of await itens()){await item(id);
  repetidas.push(...await f.evaluate(()=>{const m={};document.querySelectorAll('.cmp-pbtn').forEach(x=>(m[x.dataset.k]=(m[x.dataset.k]||0)+1));return Object.keys(m).filter(k=>m[k]>1||/drgRot/.test(k))}));
  if(testados<2&&await f.evaluate(()=>document.querySelectorAll('.cmp-pbtn').length>1)){testados++;
   await f.evaluate(()=>document.querySelector('.cmp-pbtn').click());await p.waitForTimeout(250);ok(await acesas()===1,'pendente: só a pergunta tocada ('+id+')');
   await f.evaluate(()=>document.querySelector('.cmp-pbtn.on').click());await p.waitForTimeout(250);ok(await acesas()===0,'pendente: tocar de novo retira ('+id+')')}}
 ok(testados===2&&!repetidas.length,'pendente: nenhuma chave repetida na Área Física '+repetidas.join(' '));
 /* Controlados */
 await cartao(4);let uf=0,mapas=0,est=0;
 for(const id of await itens()){await item(id);const r=await f.evaluate(()=>{const t=document.querySelector('#content').innerText;return [(t.match(/oriundas de outra unidade federativa\?/g)||[]).length,document.querySelectorAll('#content [data-fb-doc="controlados_complementos|comprovante_mapas_balancos"]').length,(t.match(/O estoque físico amostrado corresponde/g)||[]).length]});
  uf+=r[0];mapas+=r[1];est+=r[2];
  if(r[0]){await f.evaluate(()=>document.querySelector('[data-fb-answer="controlados_complementos|outra_uf|sim"]').click());await p.waitForTimeout(500);
   ok(await f.evaluate(()=>DrogariaAPI.getState().meta.drogaria_secoes.controlados_complementos.answers.outra_uf==='sim'&&/RDC 873\/2024/.test(document.querySelector('#content').innerText)),'controlados: a resposta sobre receitas de outra UF é gravada e a orientação aparece')}}
 ok(uf===1&&mapas===1,'controlados: receitas de outra UF e mapas e balanços aparecem uma vez ('+uf+', '+mapas+')');ok(est===1,'controlados: a conferência de estoque não se repete ('+est+')');
 /* citações */
 await cartao(6);const cit=await f.evaluate(async()=>{const o=[];for(const n of ['i','ii','iii','iv','v','vi','vii','viii']){const c=document.querySelector('#content [data-law="rdc-44-2009::artigo::86::inciso::'+n+'"]');if(!c){o.push(n+' sem botão');continue}c.click();await new Promise(r=>setTimeout(r,250));const d=document.querySelector('#uvis-citation-dialog'),t=d.innerText;if(!t.includes(n.toUpperCase()+' - ')||/Não foi possível|divergente/.test(t))o.push(n+': '+t.slice(0,120));d.close()}return o});
 ok(!cit.length,'art. 86: os oito incisos abrem o texto '+cit.join(' | '));
 const r=await f.evaluate(()=>{const c=DrogariaAPI.getCatalog(),k=DrogariaAPI.getBank(),s=structuredClone(DrogariaAPI.getState());const mau=Object.keys(c.referencias).filter(i=>DrogariaEngine.refStatus(i,c,k,s));
  s.answers.disp_receita='nao';s.answers.disp_receita_legivel='nao';const x=DrogariaEngine.report(c,s,k);return {mau,irr:x.irregularities.map(i=>i.id_pergunta),pend:x.legalPending.length}});
 ok(!r.mau.length,'catálogo: todas as referências com base validada '+r.mau.join(' '));
 ok(['disp_receita','disp_receita_legivel'].every(i=>r.irr.includes(i))&&!r.pend,'arts. 43 a 45: “Não” sai como irregularidade, sem enquadramento pendente');
 /* marca antiga */
 const mig=await f.evaluate(()=>{const c='med-campo-drogaria',o=JSON.parse(localStorage.getItem(c)||'{}');o.pend={'drgRot=req':{rotulo:'Pergunta antiga?',item:'Área'},'answer=q1&drgRot=desc':{rotulo:'Outra?',item:''}};return JSON.stringify(o)});
 await p.evaluate(v=>localStorage.setItem('med-campo-drogaria',v),mig);
 await p.evaluate(()=>{window.__cascaVoltarDireto();window.__cascaAbrirRoteiro('Medicamentos','drogaria','Drogaria','')});await p.waitForTimeout(3500);
 const g=p.frames().find(x=>x!==p.mainFrame());await g.evaluate(()=>DrogariaAPI.changeView('roteiro',2));await p.waitForTimeout(500);await g.evaluate(()=>{const x=document.querySelectorAll('#content [data-drg-item]')[2];x&&x.click()});await p.waitForTimeout(500);
 await g.evaluate(()=>{const x=document.querySelector('.cmp-pbtn');x.click()});await p.waitForTimeout(300);
 const ch=await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('med-campo-drogaria')).pend));
 ok(ch.length===3&&ch.includes('t:Pergunta antiga?')&&ch.includes('answer=q1')&&await g.evaluate(()=>document.querySelectorAll('.cmp-pbtn.on').length)===1,'marca antiga: fica na lista e não acende as outras ('+ch.join(' ; ')+')');
 ok(!erros.length,'sem erros de script '+erros.join(' | '));
}finally{await b.close()}
 console.log(process.exitCode?'drogaria-pendentes-citacoes: FALHOU':'drogaria-pendentes-citacoes: OK')})().catch(e=>{console.error(e);process.exit(1)});
