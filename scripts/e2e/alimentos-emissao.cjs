'use strict';
/* Alimentos: o que saiu do perfil não é emitido (auditoria de 03/12/2026). Uma
   verificação que depende de “alimento quente/frio” respondida “Não” com nota;
   desmarcado o processo, a tela mantém a resposta e o texto do relatório (prévia e
   Word) não a traz, com o registro do que ficou fora. Uso: node scripts/e2e/alimentos-emissao.cjs */
const T=require('./lib.cjs');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
(async()=>{
  const {b,p,f,erros}=await T.abre('Alimentos','servicos-alimentacao-roteiro','Inspeção do estabelecimento','');
  try{
  const r=await f.evaluate(()=>{const E=window.__uvsSaEstado(),cfg=E.cfg,st=E.st,saForaDoPerfil=E.fora;
    const s=cfg.sections.find(s=>JSON.stringify(s.when||{}).includes('hotCold'))||cfg.sections.find(s=>s.items.some(i=>JSON.stringify(i.when||{}).includes('hotCold')));
    const i=JSON.stringify(s.when||{}).includes('hotCold')?s.items[0]:s.items.find(i=>JSON.stringify(i.when||{}).includes('hotCold'));
    st.flags.hotCold=true;st.resp[i.id]='nao';st.notas[i.id]='NOTA-FORA do perfil';
    const com=window.__uvsRelTexto();
    st.flags.hotCold=false;
    const sem=window.__uvsRelTexto();
    return {com,sem,fora:saForaDoPerfil(i,s),resp:st.resp[i.id],prev:JSON.stringify(window.UvsPrevia?UvsPrevia.linhas():[])};
  });
  ok(/NOTA-FORA/.test(r.com),'com o processo marcado, a irregularidade sai no relatório');
  ok(r.fora&&r.resp==='nao','desmarcado o processo, a resposta fica (fora do perfil, para revisão)');
  ok(!/NOTA-FORA/.test(r.sem),'fora do perfil: a irregularidade não sai no texto do relatório');
  ok(/Fora do perfil atual: 1 verificação/.test(r.sem),'o relatório registra a verificação que ficou fora do perfil');
  ok(!/NOTA-FORA/.test(r.prev),'a prévia segue o relatório');
  /* duas fotos no mesmo item: o Word conta as duas, como o relatório fotográfico em PDF */
  const fotos=await f.evaluate(()=>{const E=window.__uvsSaEstado(),cfg=E.cfg,st=E.st;const it=cfg.sections[0].items[0];st.resp[it.id]='ok';st.fotos=st.fotos||{};st.fotos[it.id]='data:image/png;base64,AA';st.fotos[it.id+'#2']='data:image/png;base64,AA';
    let blocos=null;const orig=RoteiroDocuments.downloadBlocks;RoteiroDocuments.downloadBlocks=b=>{blocos=b};try{const d=document.createElement('div');E.pinta(d);[...d.querySelectorAll('button')].find(x=>/Word/.test(x.textContent)).click()}finally{RoteiroDocuments.downloadBlocks=orig}
    delete st.fotos[it.id];delete st.fotos[it.id+'#2'];delete st.resp[it.id];return (blocos||[]).map(b=>b.text).join('\n')});
  ok(/Registro fotográfico: 2 foto/.test(fotos),'Word: duas fotos do mesmo item contadas como duas');
  ok(!erros.length,'sem erros na página'+(erros.length?': '+erros.slice(0,2).join(' | '):''));
  }finally{await b.close();}
  console.log(process.exitCode?'alimentos-emissao: FALHOU':'alimentos-emissao: OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
