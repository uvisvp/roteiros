'use strict';
/* Serviços assistenciais (auditoria de 03/12/2026): Centro Dia sem guarda de
   medicamentos e sem termolábeis não pede geladeira nem planilha de temperatura;
   SAICA sem o total de acolhidos não gera quantitativo, e o relatório traz os
   parâmetros do cálculo; ILPI: “Limpar dados desta tela” apaga também a anotação;
   RAPS: o relatório não escolhe um CNAE entre os possíveis sem confirmação.
   Uso: node scripts/e2e/assistenciais-regras.cjs */
const T=require('./lib.cjs');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
const relatorio=f=>f.evaluate(()=>{buildReport();return document.getElementById('reportBody').innerText});
(async()=>{
  const b=await T.navegador();
  try{
  /* Centro Dia */
  {const {p,f}=await T.abre('Serviços assistenciais','servicos-assistenciais','Centro Dia','servico=centrodia',{browser:b});
   const r=await f.evaluate(()=>{const vis=()=>['doc','rot'].flatMap(k=>(current[k]||[]).filter(x=>x.rep==null).map(x=>x.i));
     const antes=vis().filter(t=>/geladeira|termolábe/i.test(t)).length;
     asCarac().medicamentos='nao';asCarac().controlados='nao';asAplicaPerfil();
     return {antes,depois:vis().filter(t=>/geladeira|termolábe/i.test(t))}});
   ok(r.antes>=2&&!r.depois.length,'Centro Dia: sem guarda de medicamentos e sem termolábeis, geladeira e planilha saem do roteiro ('+r.antes+' → '+r.depois.length+')');
   await p.close();}
  /* SAICA */
  {const {p,f}=await T.abre('Serviços assistenciais','servicos-assistenciais','SAICA','servico=saica',{browser:b});
   await f.evaluate(()=>{calcState().esp='2';persist()});
   const e=await f.evaluate(()=>asCalcErros().map(x=>x.t).join(' | '));
   let t=await relatorio(f);
   ok(/informe o total de acolhidos/.test(e)&&!/Educadores por plantão/.test(t),'SAICA: sem o total de acolhidos, sem quantitativo de educadores ('+e+')');
   await f.evaluate(()=>{calcState().n='12';persist()});t=await relatorio(f);
   ok(/Parâmetros informados: Crianças e adolescentes acolhidos: 12; Acolhidos com demandas específicas: 2/.test(t)&&/Educadores por plantão: 2 /.test(t),'SAICA: com o total, o relatório traz os parâmetros e o resultado (12 acolhidos, 2 com demandas: 2 educadores)');
   await p.close();}
  /* ILPI: limpar a tela apaga a anotação */
  {const {p,f}=await T.abre('Serviços assistenciais','servicos-assistenciais','ILPI','servico=ilpi',{browser:b});
   const alvo=await f.evaluate(()=>{const L=UvisPadrao.lista();for(const g of L)for(const it of g.itens){if(/^(doc|rot):/.test(it.id))return {secao:g.id,item:it.id}}return null});
   await f.evaluate(a=>UvisPadrao.vai({aba:'roteiro',secao:a.secao,item:a.item}),alvo);await p.waitForTimeout(400);
   /* reprodução da auditoria: marca “Não” com anotação, limpa a tela e marca de novo */
   const marca=()=>f.evaluate(()=>document.querySelector('[data-as-mark="NC"]').click());
   const ix=await f.evaluate(()=>document.querySelector('[data-as-mark="NC"]').dataset.index);
   await marca();await p.waitForTimeout(300);
   await f.evaluate(ix=>{const ta=[...document.querySelectorAll('[data-as-nota]')].find(x=>x.dataset.asNota.endsWith('|'+ix));ta.value='NOTA-LIMPAR teste';ta.dispatchEvent(new Event('input',{bubbles:true}))},ix);await p.waitForTimeout(300);
   ok(/NOTA-LIMPAR/.test(await relatorio(f)),'ILPI: a anotação sai no relatório');
   await f.evaluate(a=>UvisPadrao.vai({aba:'roteiro',secao:a.secao,item:a.item}),alvo);await p.waitForTimeout(300);
   await f.evaluate(()=>document.querySelector('[data-pu-nav=limpar]').click());await p.waitForTimeout(600);
   await f.evaluate(a=>UvisPadrao.vai({aba:'roteiro',secao:a.secao,item:a.item}),alvo);await p.waitForTimeout(300);
   await marca();await p.waitForTimeout(300);
   ok(!/NOTA-LIMPAR/.test(await relatorio(f)),'ILPI: depois de “Limpar dados desta tela”, marcar de novo não traz a anotação apagada');
   await p.close();}
  /* RAPS: CNAE confirmado pelo inspetor */
  {const {p,f}=await T.abre('Serviços assistenciais','servicos-assistenciais','Demais acolhimentos','servico=demais',{browser:b});
   await f.evaluate(()=>{profile().subtype='raps';persist()});
   let t=await relatorio(f);
   ok(/CNAE: a confirmar \(8720-4\/99, 8711-5\/03, 8720-4\/01\)/.test(t),'RAPS: sem confirmação, o relatório não escolhe um CNAE');
   await f.evaluate(()=>{meta().cnae='8711-5/03';persist()});t=await relatorio(f);
   ok(/CNAE: 8711-5\/03 — Com assistência médica/.test(t)&&!/8720-4\/01/.test(t.split('CNAE:')[1].split('\n')[0]),'RAPS: confirmado, o relatório traz só o código do estabelecimento');
   await p.close();}
  }finally{await b.close();}
  console.log(process.exitCode?'assistenciais-regras: FALHOU':'assistenciais-regras: OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
