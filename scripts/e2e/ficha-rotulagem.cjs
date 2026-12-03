'use strict';
/* Rotulagem de alimento (auditoria de 03/12/2026): só com nome e lote, “Conforme no
   aspecto analisado” não gera o Word; com o texto do rótulo e as constatações, gera.
   Uso: node scripts/e2e/ficha-rotulagem.cjs */
const T=require('./lib.cjs');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
(async()=>{
  const {b,p,f,erros}=await T.abre('Alimentos','alimentos-integrado','Rotulagem, consultas e composição','');
  try{
    const alertas=[];p.on('dialog',d=>alertas.push(d.message()));
    const set=(k,v)=>f.evaluate(([k,v])=>{const i=document.querySelector('[data-food-record="'+k+'"]');i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))},[k,v]);
    const tem=await f.evaluate(()=>!!document.querySelector('[data-food-record="conclusion"]'));
    ok(tem,'ficha de rotulagem aberta');
    let gerou=0;await f.evaluate(()=>{window.__gerou=0;const o=RoteiroDocuments.downloadBlocks;RoteiroDocuments.downloadBlocks=function(){window.__gerou++;return Promise.resolve()};});
    await set('product','Suplemento X');await set('lot','L123');await set('conclusion','Conforme no aspecto analisado');
    const gerar=()=>f.evaluate(()=>[...document.querySelectorAll('button')].find(x=>/Gerar relatório Word/.test(x.textContent)).click());
    await gerar();await p.waitForTimeout(400);gerou=await f.evaluate(()=>window.__gerou);
    ok(gerou===0&&alertas.some(a=>/Dados insuficientes/.test(a)),'só nome e lote: o Word não sai com “Conforme no aspecto analisado”');
    await set('reviewedText','Suplemento alimentar em cápsulas. Ingredientes: …');await set('facts','Rótulo conferido no aspecto da lista de ingredientes.');
    await gerar();await p.waitForTimeout(400);gerou=await f.evaluate(()=>window.__gerou);
    ok(gerou===1,'com texto do rótulo e constatações, o Word sai');
    ok(!erros.length,'sem erros na página'+(erros.length?': '+erros.slice(0,2).join(' | '):''));
  }finally{await b.close();}
  console.log(process.exitCode?'ficha-rotulagem: FALHOU':'ficha-rotulagem: OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
