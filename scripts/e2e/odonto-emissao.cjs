'use strict';
/* Odontologia: o que saiu do perfil não é emitido (auditoria de 03/12/2026, P0-02).
   Reprodução: clínica com centro cirúrgico, “Não” confirmado com evidência numa
   verificação do centro cirúrgico; troca para consultório isolado. A tela mantém a
   resposta com o aviso; relatório e prévia não trazem a irregularidade e registram
   o que ficou fora; voltar ao centro cirúrgico devolve a irregularidade.
   Uso: node scripts/e2e/odonto-emissao.cjs */
const T=require('./lib.cjs');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
const atalho=async(f,p,a)=>{await f.evaluate(()=>UvisPadrao.vai({aba:'roteiro',secao:'perfil',item:'tipo'}));await p.waitForTimeout(300);await f.evaluate(a=>document.querySelector('[data-odo-atalho="'+a+'"]').click(),a);await p.waitForTimeout(400)};
const rel=f=>f.evaluate(()=>reportBlocks({}).map(b=>[b.x,b.k,b.v].filter(Boolean).join(' ')).join('\n'));
const previa=f=>f.evaluate(()=>JSON.stringify(window.UvsPrevia?UvsPrevia.linhas():[]));
(async()=>{
  const {b,p,f,erros}=await T.abre('Odontologia','odontologia','Odontologia','',{viewport:{width:820,height:1180}});
  await atalho(f,p,'cco');
  const item=await f.evaluate(()=>{const i=DATA.route.find(s=>s.id==='cco').items[0];return {id:i.id,t:i.t}});
  await f.evaluate(()=>UvisPadrao.vai({aba:'roteiro',secao:'assist',item:'cco'}));await p.waitForTimeout(300);
  await f.evaluate(id=>document.querySelector('[data-a="'+id+'"][data-v="nao"]').click(),item.id);await p.waitForTimeout(300);
  await f.evaluate(id=>{state.evidence=state.evidence||{};state.assessment=state.assessment||{};state.evidence[id]='EVIDENCIA-CCO fictícia';state.assessment[id]='confirmado';
    state.p.situacao=state.p.situacao||DATA.profile.find(g=>g.id==='situacao').opts[0][0];state.meta.date=state.meta.date||'2026-12-03'},item.id);
  let r=await rel(f);
  ok(/EVIDENCIA-CCO/.test(r)&&/Enquadramentos confirmados: 1\b/.test(r),'clínica com centro cirúrgico: a irregularidade confirmada sai no relatório');
  await atalho(f,p,'isolado');
  ok(await f.evaluate(id=>state.a[id]==='nao',item.id),'trocar o perfil preserva a resposta (histórico)');
  await f.evaluate(()=>UvisPadrao.vai({aba:'roteiro',secao:'assist',item:'cco'}));await p.waitForTimeout(300);
  ok(await f.evaluate(()=>/Fora do perfil atual/.test(document.getElementById('pu-conteudo').textContent)),'a tela mostra a resposta com o aviso “Fora do perfil atual”');
  r=await rel(f);
  ok(!/EVIDENCIA-CCO/.test(r),'consultório isolado: a irregularidade fora do perfil não sai no relatório');
  ok(/Enquadramentos confirmados: 0\b/.test(r),'consultório isolado: a conclusão não conta a irregularidade fora do perfil');
  ok(/Fora do perfil atual: 1 verificação/.test(r),'o relatório registra a verificação que ficou fora do perfil');
  const pv=await previa(f);
  ok(!/EVIDENCIA-CCO/.test(pv)&&/Fora do perfil atual/.test(pv),'a prévia segue o relatório');
  await atalho(f,p,'cco');r=await rel(f);
  ok(/EVIDENCIA-CCO/.test(r)&&!/Fora do perfil atual:/.test(r),'voltar ao centro cirúrgico devolve a irregularidade, sem a nota');
  ok(!erros.length,'sem erros na página'+(erros.length?': '+erros.slice(0,2).join(' | '):''));
  await b.close();
  console.log(process.exitCode?'odonto-emissao: FALHOU':'odonto-emissao: OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
