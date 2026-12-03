'use strict';
/* Cobertura nos relatórios (auditoria de 03/12/2026, P1-03): com zero e com uma
   resposta, o relatório diz quanto do roteiro foi avaliado e sai como MINUTA; com
   todas respondidas, sem o rótulo. Atacadista: sem nenhuma resposta, a prévia não
   afirma “não foram constatadas não conformidades” nem “em atividade”.
   Uso: node scripts/e2e/cobertura.cjs */
const T=require('./lib.cjs');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
const cob=t=>{const m=/Cobertura do roteiro:\s*(\d+) de (\d+)/.exec(t);return m?{aval:+m[1],total:+m[2]}:null};
(async()=>{
  const b=await T.navegador();
  try{
  /* motor roteiro-simples: os três casos da auditoria */
  for(const [titulo,app] of [['Academias e piscinas','academia-piscina'],['Vacinação','vacinacao'],['Transporte de material biológico','transporte-biologico']]){
    const {p,f}=await T.abre('Serviços',app,titulo,'',{browser:b});
    let t=await T.texto(f,'padrao');let c=cob(t);
    ok(c&&c.aval===0&&c.total>5&&/MINUTA — \d+ verificações aplicáveis não foram avaliadas/.test(t),app+': sem respostas, cobertura 0 de '+(c&&c.total)+' e minuta');
    /* uma resposta: a primeira pergunta “Não atende” fora da identificação */
    const feito=await f.evaluate(()=>{const L=UvisPadrao.lista();for(const g of L.slice(1))for(const it of g.itens){UvisPadrao.vai({aba:'roteiro',secao:g.id,item:it.id});const b=document.querySelector('[data-rs-r$="|nc"]');if(b){b.click();return true}}return false});
    await p.waitForTimeout(400);
    t=await T.texto(f,'padrao');const c1=cob(t);
    ok(feito&&c1&&c1.aval===1&&c1.total===c.total&&/MINUTA/.test(t),app+': com uma resposta, 1 de '+(c1&&c1.total)+' e ainda minuta');
    await p.close();
  }
  /* Produtos (roteiro-guiado): Word/prévia vazios não parecem inspeção encerrada */
  {const {p,f}=await T.abre('Produtos','produtos-correlatos','Transportador','atividade=transportadora',{browser:b});
   await f.evaluate(()=>UvisPadrao.vai({aba:'relatorio'}));await p.waitForTimeout(800);
   const t=await f.evaluate(()=>(document.getElementById('print-body')||{}).innerText||'');
   const c=cob(t);ok(c&&c.aval===0&&/MINUTA/.test(t),'produtos: sem respostas, cobertura 0 de '+(c&&c.total)+' e minuta');
   await p.close();}
  /* Odontologia: todas respondidas, sem minuta; uma pendente, minuta */
  {const {p,f}=await T.abre('Odontologia','odontologia','Odontologia','',{browser:b});
   await f.evaluate(()=>{UvisPadrao.vai({aba:'roteiro',secao:'perfil',item:'tipo'})});await p.waitForTimeout(300);
   await f.evaluate(()=>document.querySelector('[data-odo-atalho="isolado"]').click());await p.waitForTimeout(400);
   const r=await f.evaluate(()=>{const txt=()=>reportBlocks({}).map(b=>b.x||'').join('\n');const t0=txt();allItems().forEach(i=>state.a[i.id]='ok');const tTodos=txt();delete state.a[allItems()[0].id];return {t0,tTodos,tUma:txt()}});
   ok(/Nenhuma verificação foi registrada/.test(r.t0)&&!/Nenhum item corresponde aos filtros/.test(r.t0),'odontologia: sem respostas, “nenhuma verificação registrada”, e não “nenhum resultado do filtro”');
   ok(/MINUTA/.test(r.t0)&&!/MINUTA/.test(r.tTodos)&&/MINUTA — 1 verificação aplicável não foi avaliada/.test(r.tUma),'odontologia: minuta com pendência; sem minuta com todas respondidas');
   await p.close();}
  /* Alimentos: texto do relatório com cobertura e minuta */
  {const {p,f,erros}=await T.abre('Alimentos','servicos-alimentacao-roteiro','Inspeção do estabelecimento','',{browser:b});
   const t=await f.evaluate(()=>window.__uvsRelTexto());const c=cob(t);
   ok(!erros.length&&c&&c.aval===0&&/^MINUTA — /m.test(t),'alimentos: sem respostas, cobertura 0 de '+(c&&c.total)+' e minuta'+(erros.length?' (erros: '+erros.join(' | ')+')':''));
   await p.close();}
  /* Atacadista: prévia do Anexo I sem nenhuma resposta */
  {const {p,f}=await T.abre('Medicamentos','distribuidoras-transportadoras','Atacadista de medicamentos','',{browser:b});
   const t=await f.evaluate(async()=>{const a=await ddAnexoI({final:false});return a.nodes.map(ddNodeText).join('\n')});
   ok(!/Não foram constatadas não conformidades/.test(t)&&/Nenhuma avaliação registrada/.test(t),'atacadista: sem respostas, “Nenhuma avaliação registrada”, e não ausência de não conformidade');
   ok(/Estabelecimento em atividade: não informado/.test(t),'atacadista: funcionamento não informado, sem afirmar que está em atividade');
   await p.close();}
  }finally{await b.close();}
  console.log(process.exitCode?'cobertura: FALHOU':'cobertura: OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
