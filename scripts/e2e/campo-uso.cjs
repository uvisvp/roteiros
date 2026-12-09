'use strict';
/* Uso em campo e acessibilidade da casca (auditoria de 03/12/2026): busca de roteiros,
   exemplos nos núcleos, rascunho no cartão com “Nova inspeção”, tela de trás inerte, foco
   ao abrir e ao voltar, diálogo das Salvas com foco, Tab preso e Esc.
   Uso: node scripts/e2e/campo-uso.cjs */
const T=require('./lib.cjs');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
(async()=>{
  const b=await T.navegador();const p=await b.newPage({viewport:{width:900,height:1200}});const erros=[];p.on('pageerror',e=>erros.push(e.message));p.on('dialog',d=>d.accept());
  try{
    await p.goto(T.INDEX);await p.waitForTimeout(1200);
    /* busca */
    const busca=async q=>{await p.fill('#uvs-busca-in',q);await p.waitForTimeout(150);return p.evaluate(()=>[...document.querySelectorAll('#uvs-busca-res button')].map(b=>b.innerText.replace(/\s+/g,' ').trim()))};
    let r=await busca('vacinação');
    ok(r.some(x=>/^Vacinação Serviços$/.test(x))&&r.some(x=>/Vacinação em drogaria Medicamentos › Drogaria/.test(x)),'busca “vacinação”: geral e em drogaria, com o caminho ('+r.join(' | ')+')');
    r=await busca('EAC');ok(r.filter(x=>/EAC|Tipo I/.test(x)).length>=3,'busca “EAC”: serviços de análises clínicas ('+r.length+')');
    r=await busca('piscina');ok(r.some(x=>/Academias e piscinas/.test(x)),'busca “piscina”: academias e piscinas');
    r=await busca('ILPI');ok(r.some(x=>/ILPI/.test(x)),'busca “ILPI”: serviços assistenciais');
    /* exemplos */
    const ex=await p.evaluate(()=>[...document.querySelectorAll('.uvs-ex')].map(x=>x.textContent));
    ok(ex.some(x=>/Vacinação, EAC/.test(x))&&ex.some(x=>/ILPI, Centro Dia/.test(x)),'exemplos nos cartões de Serviços e Serviços assistenciais');
    /* rascunho no cartão da lista (Produtos, atacadista) */
    await p.evaluate(()=>{localStorage.setItem('uvis-produtos-v2::distribuidor',JSON.stringify({version:2,profile:{type:'distribuidor'},meta:{establishment:'Distribuidora Rascunho'},answers:{l1:'no'}}))});
    await p.click('.nucleus-card[data-nucleo="Produtos"]');await p.waitForTimeout(600);
    const rasc=await p.evaluate(()=>[...document.querySelectorAll('.uvs-rasc')].map(x=>x.previousElementSibling.querySelector('b').textContent+' :: '+x.textContent));
    ok(rasc.length===1&&/Atacadista \/ distribuidor :: Rascunho em andamento: Distribuidora Rascunho/.test(rasc[0])&&/Nova inspeção/.test(rasc[0]),'lista: rascunho do atacadista no cartão, com “Nova inspeção” ('+rasc.join(' | ')+')');
    /* tela de trás inerte e foco */
    let a=await p.evaluate(()=>({inert:document.querySelector('main.app').inert,foco:document.activeElement&&document.activeElement.tagName+':'+document.activeElement.textContent.trim().slice(0,40)}));
    ok(a.inert&&/^H2:Produtos/.test(a.foco),'lista aberta: tela inicial inerte e foco no título ('+a.foco+')');
    await p.click('#tela-lista [data-home]');await p.waitForTimeout(500);
    a=await p.evaluate(()=>({inert:document.querySelector('main.app').inert,foco:document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.nucleo}));
    ok(!a.inert&&a.foco==='Produtos','voltar: tela inicial ativa e foco no cartão de origem ('+a.foco+')');
    /* diálogo das Salvas */
    await p.evaluate(()=>UvisSalvas.painel('','Produtos'));await p.waitForTimeout(500);
    a=await p.evaluate(()=>({tem:!!document.getElementById('uvs-fundo'),dentro:!!document.getElementById('uvs-caixa')&&document.getElementById('uvs-caixa').contains(document.activeElement)}));
    ok(a.tem&&a.dentro,'Salvas: o diálogo recebe o foco');
    await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Tab');
    a=await p.evaluate(()=>document.getElementById('uvs-caixa').contains(document.activeElement));
    ok(a,'Salvas: o Tab fica dentro do diálogo');
    await p.keyboard.press('Escape');await p.waitForTimeout(300);
    ok(await p.evaluate(()=>!document.getElementById('uvs-fundo')),'Salvas: Esc fecha o diálogo');
    /* “Nova inspeção”: guarda a atual nas Salvas e abre o roteiro em branco */
    await p.click('.nucleus-card[data-nucleo="Produtos"]');await p.waitForTimeout(600);
    await p.evaluate(()=>document.querySelector('.uvs-rasc button').click());await p.waitForTimeout(6000);
    a=await p.evaluate(async()=>{const s=(await UvisSalvas.salvas()).filter(x=>x.app==='produtos-correlatos');const v=JSON.parse(localStorage.getItem('uvis-produtos-v2::distribuidor')||'{}');
      return {n:s.length,trilha:s[0]&&s[0].abrir&&s[0].abrir.qs,app:document.getElementById('tela-app').classList.contains('on')&&document.getElementById('tela-app').dataset.uvisApp,l1:(v.answers||{}).l1||''}});
    ok(a.n===1&&/atividade=atacadista/.test(a.trilha||'')&&a.app==='produtos-correlatos'&&!a.l1,'“Nova inspeção”: a atual vai para as Salvas (trilha do atacadista) e o roteiro abre em branco ('+JSON.stringify(a)+')');
    ok(!erros.length,'sem erros na página'+(erros.length?': '+erros.slice(0,2).join(' | '):''));
    /* celular (09/12/2026): com os exemplos, o cartão crescia além da proporção fixa e o ícone saía cortado */
    for(const disp of ['iPhone 13','iPhone SE']){const ctx=await b.newContext({...T.pw.devices[disp]});const m=await ctx.newPage();await m.goto(T.INDEX);await m.waitForTimeout(1300);
     const c=await m.evaluate(()=>{const L=[...document.querySelectorAll('.nucleus-card')].map(c=>({n:c.dataset.nucleo,corte:c.scrollHeight>c.clientHeight+1,top:Math.round(c.getBoundingClientRect().top),h:Math.round(c.getBoundingClientRect().height)}));
      const linhas={};L.forEach(x=>(linhas[x.top]=linhas[x.top]||[]).push(x.h));return {cortes:L.filter(x=>x.corte).map(x=>x.n),desiguais:Object.values(linhas).filter(h=>new Set(h).size>1).length}});
     ok(!c.cortes.length&&!c.desiguais,disp+': cartões dos núcleos inteiros e da mesma altura na linha'+(c.cortes.length?' (cortados: '+c.cortes.join(', ')+')':''));await ctx.close();}
  }finally{await b.close();}
  console.log(process.exitCode?'campo-uso: FALHOU':'campo-uso: OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
