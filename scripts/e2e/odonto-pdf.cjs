'use strict';
/* Odontologia (auditoria de 03/12/2026): o PDF sai sem janela extra (quadro oculto) e
   a opção “Anexar os dispositivos descumpridos”, sem efeito, não aparece mais no relatório.
   Uso: node scripts/e2e/odonto-pdf.cjs */
const T=require('./lib.cjs');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
(async()=>{
  const {b,p,f,erros}=await T.abre('Odontologia','odontologia','Odontologia','');
  try{
    let popups=0;p.on('popup',()=>popups++);
    await f.evaluate(()=>{window.__printou=0;printPdf()});await p.waitForTimeout(800);
    const r=await f.evaluate(()=>{const q=document.getElementById('odo-print-frame');return {q:!!q,txt:q?q.contentDocument.body.innerText.slice(0,200):''}});
    ok(r.q&&/Odontologia/.test(r.txt)&&/RELATÓRIO DE INSPEÇÃO SANITÁRIA/.test(r.txt)&&popups===0,'PDF: impressão por quadro oculto, com o relatório, sem abrir janela');
    const temOpc=await f.evaluate(()=>document.documentElement.innerHTML.includes('Anexar os dispositivos descumpridos'));
    ok(!temOpc,'relatório: a opção sem efeito “Anexar os dispositivos descumpridos” saiu da tela');
    ok(!erros.length,'sem erros na página'+(erros.length?': '+erros.slice(0,2).join(' | '):''));
  }finally{await b.close();}
  console.log(process.exitCode?'odonto-pdf: FALHOU':'odonto-pdf: OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
