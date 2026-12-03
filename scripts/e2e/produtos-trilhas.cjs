'use strict';
/* Produtos: um rascunho por trilha (auditoria de 03/12/2026, P0-01). Reprodução da
   auditoria: no fabricante, “Não” na licença; abrir atacadista e transportador sem
   marcar nada. Nenhuma resposta, identificação ou prévia pode atravessar as trilhas;
   o Word sai com atividade, estabelecimento e data no nome; voltar ao fabricante
   recupera o rascunho dele; o rascunho antigo (sem trilha) é migrado para a trilha
   registrada nele. Uso: node scripts/e2e/produtos-trilhas.cjs */
const T=require('./lib.cjs');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};const log=m=>console.log('.. '+m);
const abreTrilha=async(p,titulo,qs)=>{await p.evaluate(([t,q])=>window.__cascaAbrirRoteiro('Produtos','produtos-correlatos',t,q),[titulo,qs]);await p.waitForTimeout(4500);return p.frames().find(x=>x!==p.mainFrame())};
const estado=f=>f.evaluate(()=>({key:ROTEIRO_CONFIG.storageKey,st:JSON.parse(localStorage.getItem(ROTEIRO_CONFIG.storageKey)||'{}'),previa:localStorage.getItem('uvis-previa-produtos-correlatos')}));
(async()=>{
  const b=await T.navegador();
  /* 1. migração: rascunho antigo (chave sem trilha) de um fabricante */
  {const ctx=await b.newContext();const p=await ctx.newPage();await p.goto(T.INDEX);await p.waitForTimeout(600);
   await p.evaluate(()=>{localStorage.setItem('uvis-produtos-v2',JSON.stringify({version:2,profile:{type:'fabricante'},meta:{establishment:'Cosméticos Antigos Ltda'},answers:{l1:'no'},notes:{},selectedInfractions:{},infractionNotes:{}}));});
   await p.reload();await p.waitForTimeout(1500);
   const ls=await p.evaluate(()=>({base:localStorage.getItem('uvis-produtos-v2'),fab:localStorage.getItem('uvis-produtos-v2::fabricante'),dist:localStorage.getItem('uvis-produtos-v2::distribuidor')}));
   ok(ls.base===null&&ls.fab&&JSON.parse(ls.fab).answers.l1==='no'&&ls.dist===null,'rascunho antigo migrado só para a trilha registrada nele (fabricante)');
   const f=await abreTrilha(p,'Fabricante de cosméticos','atividade=fab_cosm');const e=await estado(f);
   ok(e.key==='uvis-produtos-v2::fabricante'&&e.st.answers&&e.st.answers.l1==='no','fabricante abre com o rascunho migrado');
   await ctx.close();}
  log('migração feita');
  /* 2. reprodução da auditoria */
  const ctx=await b.newContext({acceptDownloads:true});const p=await ctx.newPage();const erros=[];p.on('pageerror',e=>erros.push(e.message));
  await p.goto(T.INDEX);await p.waitForTimeout(900);
  let f=await abreTrilha(p,'Fabricante de cosméticos','atividade=fab_cosm');
  const sec=await f.evaluate(()=>{const s=ROTEIRO_CONFIG.sections.find(s=>s.items.some(i=>i.id==='l1'));return s&&s.id});
  await f.evaluate(()=>UvisPadrao.vai({aba:'roteiro',secao:'dados',item:'ident'}));await p.waitForTimeout(400);
  await f.evaluate(()=>{const i=document.querySelector('[data-meta="establishment"]');if(i){i.value='Fabrica Teste';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}});
  /* o item da licença fica no grupo “sec” da seção de regularidade */
  for(const secao of ['regular','ident','doc','geral']){await f.evaluate(([a,b])=>UvisPadrao.vai({aba:'roteiro',secao:a,item:b}),[secao,sec]);await p.waitForTimeout(400);if(await f.evaluate(()=>!!document.querySelector('[data-answer="l1"][data-value="no"]')))break}
  await f.evaluate(()=>document.querySelector('[data-answer="l1"][data-value="no"]').click());await p.waitForTimeout(600);
  let e=await estado(f);ok(e.st.answers&&e.st.answers.l1==='no'&&e.st.meta.establishment==='Fabrica Teste','fabricante: “Não” na licença e estabelecimento gravados');
  for(const [tit,qs,trilha] of [['Atacadista / distribuidor','atividade=atacadista','distribuidor'],['Transportador','atividade=transportadora','transportador']]){
    f=await abreTrilha(p,tit,qs);e=await estado(f);
    ok(e.key==='uvis-produtos-v2::'+trilha,trilha+': rascunho próprio ('+e.key+')');
    ok(!(e.st.answers||{}).l1&&!((e.st.meta||{}).establishment),trilha+': sem a resposta nem a identificação do fabricante');
    const prev=await f.evaluate(()=>JSON.stringify(window.UvsPrevia?UvsPrevia.linhas():[]));
    ok(!/Fabrica Teste/.test(prev),trilha+': a prévia não traz o estabelecimento do fabricante');
    const temWord=await f.evaluate(()=>!!document.querySelector('[data-word-export]'));
    if(temWord){
      await f.evaluate(()=>UvisPadrao.vai({aba:'roteiro',secao:'dados',item:'ident'}));await p.waitForTimeout(400);
      await f.evaluate(()=>{const i=document.querySelector('[data-meta="establishment"]');if(i){i.value='Empresa '+document.title.length;i.dispatchEvent(new Event('input',{bubbles:true}))}});
      const [dl]=await Promise.all([p.waitForEvent('download',{timeout:30000}),f.evaluate(()=>document.querySelector('[data-word-export]').click())]).catch(()=>[null]);
      const nome=dl?dl.suggestedFilename():'';
      ok(/^Produtos_.+_Empresa_\d+_\d{4}-\d\d-\d\d\.docx$/.test(nome),trilha+': Word com atividade, estabelecimento e data no nome ('+nome+')');
    }
  }
  f=await abreTrilha(p,'Fabricante de cosméticos','atividade=fab_cosm');e=await estado(f);
  ok(e.st.answers&&e.st.answers.l1==='no'&&e.st.meta.establishment==='Fabrica Teste','voltar ao fabricante recupera o rascunho dele');
  ok(!erros.length,'sem erros na página'+(erros.length?': '+erros.slice(0,2).join(' | '):''));
  await b.close();
  console.log(process.exitCode?'produtos-trilhas: FALHOU':'produtos-trilhas: OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
