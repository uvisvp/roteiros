'use strict';
/* Drogaria (pedido de 09/12/2026):
   · guarda de medicamentos para aplicação posterior — RDC 44/2009, art. 76: sobra de multidose entregue
     ao usuário (caput) e nada guardado com embalagem primária violada (§ 2º): duas perguntas fechadas na
     seção 5, irregularidade no relatório e infrações sf_sobra / sf_violado;
   · destinação dos medicamentos (RDC 768/2022, art. 2º) e uso leigo dos produtos para saúde (RDC 16/2014,
     art. 2º, V): pergunta reescrita (sem “embalagem hospitalar”) e infrações prod_destinacao,
     prod_saude_prof e atac_sem_afe, que saem no rascunho do auto.
   Uso: node scripts/e2e/drogaria-guarda-destinacao.cjs */
const T=require('./lib.cjs'),{execFileSync}=require('node:child_process');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
(async()=>{
  const {b,p,f,erros}=await T.abre('Medicamentos','drogaria','Drogaria','');
  try{
    await f.evaluate(()=>{const s=DrogariaAPI.getState();s.meta.drogaria_secoes=s.meta.drogaria_secoes||{};
      s.meta.drogaria_secoes.servicos_farmaceuticos={answers:{realiza:'sim',sobra_multidose:'nao',sem_violado:'nao'},fields:{injetaveis:true},docs:[],photos:[],items:[]};DrogariaAPI.setState(s)});
    await f.click('[data-card="5"]');await p.waitForTimeout(700);
    const tela=await f.evaluate(()=>document.body.innerText);
    ok(/A sobra de medicamento de múltiplas doses adquirido no estabelecimento é entregue ao usuário após a administração\?/.test(tela)&&/embalagem primária íntegra/.test(tela),'seção 5: as duas perguntas do art. 76');
    const cites=await f.evaluate(()=>[...document.querySelectorAll('button.cite[data-law^="rdc-44-2009::artigo::76"]')].map(x=>x.dataset.law+' = '+x.textContent));
    ok(cites.some(x=>/::artigo::76 = .*Art\. 76$/.test(x))&&cites.some(x=>/::paragrafo::2 = .*Art\. 76, § 2º$/.test(x)),'seção 5: as perguntas citam o art. 76 e o § 2º ('+cites.join(' | ')+')');
    await f.click('button.cite[data-law="rdc-44-2009::artigo::76::paragrafo::2"]');await p.waitForTimeout(600);
    ok(/É vedado o armazenamento em farmácias e drogarias de medicamentos cuja embalagem primária tenha sido violada/.test(await f.evaluate(()=>document.body.innerText)),'“ver norma”: abre o texto do art. 76, § 2º');
    await f.evaluate(()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();if(d)d.close()});
    const cat=await f.evaluate(()=>{const c=DrogariaAPI.getCatalog&&DrogariaAPI.getCatalog();return c&&c.referencias?['rdc-44-2009::artigo::76','rdc-44-2009::artigo::76::paragrafo::2'].map(k=>!!c.referencias[k]):null});
    ok(cat&&cat.every(Boolean),'“ver norma”: o art. 76 e o § 2º estão no catálogo de referências');
    const rel=await T.texto(f,'drogaria');
    ok(/A sobra de medicamento de múltiplas doses adquirido no estabelecimento não é entregue ao usuário após a administração/.test(rel)&&/guarda medicamentos com embalagem primária violada|embalagem primária violada guardados/.test(rel),'relatório: as duas respostas “Não” saem como constatação');
    const q=await f.evaluate(()=>{const c=DrogariaAPI.getCatalog();return c.perguntas.find(x=>x.id==='sem_embalagem_hospitalar')});
    ok(q&&/^Comercializa a leigo medicamentos ou produtos para saúde de uso restrito a estabelecimentos de saúde/.test(q.pergunta)&&q.esperada==='nao'&&!/embalagem hospitalar/i.test(q.pergunta+q.frase_negativa+q.frase_positiva+q.pendencia_validacao)&&/RDC 768\/2022, art\. 2º/.test(q.pendencia_validacao),'pergunta afirmativa (“Comercializa a leigo…?”), resposta esperada “Não”, sem “embalagem hospitalar”');
    /* resposta esperada “Não”: “Sim” é a constatação irregular; nas demais perguntas, “Não” continua sendo a irregular */
    const resp=await f.evaluate(()=>{const E=DrogariaAPI.engine,c=DrogariaAPI.getCatalog();const r=a=>{const s=DrogariaAPI.getState();s.rooms=[{id:'r1',type:'dispensacao',name:'Dispensação'}];s.answers['sem_embalagem_hospitalar@r1']=a;s.answers['products_integrity@r1']='nao';
      const rec=E.collected(c,s,DrogariaAPI.getBank?DrogariaAPI.getBank():undefined).filter(x=>x.id==='sem_embalagem_hospitalar@r1'||x.id==='products_integrity@r1');return Object.fromEntries(rec.map(x=>[x.id_pergunta,{frase:x.frase_relatorio,pend:x.pendencia_fundamento}]))};
      return {sim:r('sim'),nao:r('nao')}});
    ok(/^Dispensação: Foram encontrados medicamentos ou produtos para saúde de uso restrito/.test(resp.sim.sem_embalagem_hospitalar.frase)&&!!resp.sim.sem_embalagem_hospitalar.pend,'resposta “Sim”: frase irregular e pendência de conferência do registro');
    ok(/^Dispensação: Não foram encontrados/.test(resp.nao.sem_embalagem_hospitalar.frase)&&!resp.nao.sem_embalagem_hospitalar.pend,'resposta “Não”: frase conforme, sem pendência');
    ok(/falhas de identificação, validade ou integridade/.test(resp.sim.products_integrity.frase),'as demais perguntas não mudam: “Não” continua sendo a resposta irregular');
    /* “Achados e medidas da inspeção” (aba Relatório): com “Sim” entra como enquadramento pendente; com “Não”, não entra */
    const achados=async a=>{await f.evaluate(a=>{const s=DrogariaAPI.getState();s.rooms=[{id:'r1',type:'dispensacao',name:'Dispensação'}];s.answers['sem_embalagem_hospitalar@r1']=a;DrogariaAPI.setState(s)},a);
      await f.evaluate(()=>document.querySelector('[data-tab="relatorio"]').click());await p.waitForTimeout(700);
      return f.evaluate(()=>{const d=[...document.querySelectorAll('details')].find(x=>/Achados e medidas da inspeção/.test(x.querySelector('summary')?.textContent||''));return d?d.textContent:''})};
    const comSim=await achados('sim'),comNao=await achados('nao');
    ok(/Enquadramento pendente[\s\S]*Foram encontrados medicamentos ou produtos para saúde de uso restrito/.test(comSim)&&!/uso restrito a estabelecimentos de saúde comercializados/.test(comNao),'achados da inspeção: a resposta “Sim” entra como enquadramento pendente; “Não” não entra');
    /* inventário e rascunho do auto */
    await f.evaluate(()=>document.querySelector('[data-tab="achados"]').click());await p.waitForTimeout(1500);
    const ids=['sf_sobra','sf_violado','prod_destinacao','prod_saude_prof','atac_sem_afe'];
    const tem=await f.evaluate(ids=>ids.filter(id=>document.querySelector('[data-inventory-pick="'+id+'"]')),ids);
    ok(tem.length===ids.length,'inventário: as cinco infrações novas ('+tem.join(', ')+')');
    await f.evaluate(ids=>ids.forEach(id=>{const c=document.querySelector('[data-inventory-pick="'+id+'"]');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))}),ids);
    const [d]=await Promise.all([p.waitForEvent('download',{timeout:15000}),f.click('[data-uvs-inf="auto"]')]);
    const L=execFileSync('unzip',['-p',await d.path(),'word/document.xml']).toString().split('</w:p>').map(x=>x.replace(/<[^>]+>/g,'').trim()).filter(Boolean);
    const i=L.indexOf('2 DISPOSITIVOS INFRINGIDOS'),disp=L.slice(i+1,L.findIndex((x,k)=>k>i&&/^3 PONTOS/.test(x)));
    ok(['RDC Anvisa nº 44/2009, art. 76, caput','RDC Anvisa nº 44/2009, art. 76, § 2º','RDC Anvisa nº 768/2022, art. 2º, I, III, IV e XXXIII','RDC Anvisa nº 16/2014, art. 2º, V','RDC Anvisa nº 16/2014, art. 2º, VI','RDC Anvisa nº 16/2014, art. 3º','Lei Municipal nº 13.725/2004, art. 90, § 1º'].every(x=>disp.includes(x))&&new Set(disp).size===disp.length,'rascunho do auto: dispositivos do art. 76, da RDC 768/2022 e da RDC 16/2014, sem repetir');
    ok(L.some(x=>/Infração \d: O enquadramento decorre da destinação definida no registro/.test(x))&&L.some(x=>/RDC nº 17\/2013/.test(x)),'rascunho do auto: alertas da destinação e da AFE nos pontos a conferir');
    ok(!erros.length,'sem erros na página'+(erros.length?': '+erros.join(' | '):''));
  }finally{await b.close();}
  console.log(process.exitCode?'drogaria-guarda-destinacao: FALHOU':'drogaria-guarda-destinacao: OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
