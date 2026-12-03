'use strict';
/* Drogaria — SNGPC (auditoria de 03/12/2026): escrituração e transmissão têm fichas
   e rótulos próprios; corrigir a ficha da transmissão substitui o registro anterior,
   que não fica no relatório ao lado do novo. Uso: node scripts/e2e/drogaria-sngpc.cjs */
const T=require('./lib.cjs');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
const ficha=(f,key,valor)=>f.evaluate(([key,valor])=>{const b=document.createElement('button');b.dataset.ocr='document:teste:'+key;document.body.appendChild(b);b.click();b.remove();
  const d=[...document.querySelectorAll('dialog')].pop();d.querySelector('[data-k="certificado"]').value=valor;const t=d.querySelector('[data-k="data"]');if(t)t.value='2026-12-01';
  const tit=d.textContent;d.querySelector('[data-aplica]').click();return tit},[key,valor]);
(async()=>{
  const {b,p,f,erros}=await T.abre('Medicamentos','drogaria','Drogaria','');
  try{
    const t1=await ficha(f,'doc_sngpc_cert','ESC-111');await p.waitForTimeout(400);
    const t2=await ficha(f,'sngpc_current','TRANS-ANTIGA');await p.waitForTimeout(400);
    ok(/Escrituração Digital/.test(t1)&&/Transmissão Regular/.test(t2),'escrituração e transmissão com fichas de títulos próprios');
    await ficha(f,'sngpc_current','TRANS-NOVA');await p.waitForTimeout(600);
    const st=await f.evaluate(()=>{const s=DrogariaAPI.getState(),docs=Object.values(s.meta.drogaria_secoes||{}).flatMap(x=>x.docs||[]);return docs.map(d=>({ref:d.ref,title:d.title,f:JSON.stringify(d.fields)}))});
    const trans=st.filter(d=>d.ref==='sngpc_current');
    ok(trans.length===1&&/TRANS-NOVA/.test(trans[0].f),'corrigir a ficha da transmissão substitui o registro anterior');
    ok(new Set(st.filter(d=>/sngpc/.test(d.ref||'')).map(d=>d.title)).size===2,'os dois certificados saem com rótulos diferentes');
    const rel=await T.texto(f,'drogaria');
    ok(/TRANS-NOVA/.test(rel)&&!/TRANS-ANTIGA/.test(rel),'o relatório traz só a referência corrigida');
    ok(!erros.length,'sem erros na página'+(erros.length?': '+erros.slice(0,2).join(' | '):''));
  }finally{await b.close();}
  console.log(process.exitCode?'drogaria-sngpc: FALHOU':'drogaria-sngpc: OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
