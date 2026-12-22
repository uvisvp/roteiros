'use strict';
/* SNCR e art. 18 da RDC 1.000/2025 (redação da RDC 1.046/2026): os quatro itens de receituário eletrônico
   da Drogaria aparecem só em inspeção de 30/09/2026 em diante, com a exceção até 03/03/2027 explicada; a
   Manipulação e a Atacadista trazem a mesma regra; o texto antigo não resta em lugar nenhum.
   Uso: node scripts/e2e/sncr-transicao.cjs */
const T=require('./lib.cjs'),{unpack}=require('../integrated-html.cjs');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
const ITENS=['eletronico_numeracao','eletronico_registro','eletronico_guarda','eletronico_reuso'];
(async()=>{
  const {html,blocks}=unpack();
  const velho=/30 \(trinta\) dias após o início da disponibiliza|tem até 30\/09\/2026 para disponibilizar|cronograma da funcionalidade eletrônica foi prorrogado|Somente após a disponibilização operacional/;
  ok(![['casca',html],...blocks].some(([,s])=>velho.test(s)),'nenhum bloco guarda a regra antiga');
  const b=await T.navegador();
  try{
    const {p,f,erros}=await T.abre('Medicamentos','drogaria','Drogaria','',{browser:b});
    const itens=data=>f.evaluate(([data,ids])=>{const s=structuredClone(DrogariaAPI.getState()),c=DrogariaAPI.getCatalog();s.meta.data=data;s.answers.rx_sample='sim';s.answers.rx_all='nao';s.fields.rx_formats=['eletronico'];
      return DrogariaEngine.instances(c,s).map(i=>i.q.id).filter(i=>ids.includes(i))},[data,ITENS]);
    ok((await itens('2026-09-29')).length===0,'inspeção de 29/09/2026: itens do SNCR não aparecem');
    ok((await itens('2026-09-30')).length===4,'inspeção de 30/09/2026: os quatro itens aparecem');
    ok(await f.evaluate(()=>{const c=DrogariaAPI.getCatalog(),k=DrogariaAPI.getBank(),s=structuredClone(DrogariaAPI.getState());s.meta.data='2026-12-22';
      return Object.keys(c.referencias).filter(r=>/^rdc-1000-2025/.test(r)).every(r=>DrogariaEngine.refStatus(r,c,k,s)==='')}),'dispositivos citados da RDC 1.000/2025 validados com o texto novo');
    /* na tela */
    await f.evaluate(()=>{const s=DrogariaAPI.getState();s.meta.data='2026-12-22';s.answers.rx_sample='sim';s.answers.rx_all='nao';s.fields.rx_formats=['eletronico'];DrogariaAPI.setState(s)});
    await p.waitForTimeout(500);
    const abre=t=>f.evaluate(t=>[...document.querySelectorAll('button')].find(x=>x.textContent.includes(t)&&/Abrir/.test(x.textContent)).click(),t);
    await f.evaluate(()=>DrogariaAPI.changeView('roteiro',4));await p.waitForTimeout(500);await abre('Dispensa');await p.waitForTimeout(600);
    await f.evaluate(()=>{const g=document.querySelector('[data-question="eletronico_registro"]').closest('details');if(g){g.open=true;g.dispatchEvent(new Event('toggle'))}});await p.waitForTimeout(200);
    /* só o que está à vista, com a orientação ainda recolhida */
    const visto=await f.evaluate(ids=>ids.map(i=>[...document.querySelectorAll('[data-question="'+i+'"] small')].filter(e=>e.offsetParent).map(e=>e.textContent).join(' ')),ITENS.slice(0,2));
    ok(visto.every(t=>/sem número do SNCR até 03\/03\/2027 é aceita durante a validade: não marque/.test(t)&&/Notificação de Receita não tem essa exceção/.test(t)),'exceção visível nos itens de numeração e de registro, sem abrir nada');
    if(process.env.FOTO){await f.evaluate(()=>document.querySelector('[data-question="eletronico_registro"]').scrollIntoView({block:'center'}));await p.waitForTimeout(300);await p.screenshot({path:process.env.FOTO+'-drogaria.png'})}
    await f.evaluate(()=>document.querySelector('[data-finding="eletronico_registro"]').click());await p.waitForTimeout(500);
    ok(/receituário eletrônico não registrado no SNCR/.test(await T.texto(f,'drogaria')),'achado marcado sai no relatório');
    ok(!erros.length,'Drogaria sem erros na página '+erros.slice(0,2).join(' | '));
    for(const [app,titulo,re] of [['farmacia-manipulacao','Manipula',/sem número do SNCR até 03\/03\/2027 são aceitas durante a validade, sem irregularidade/],['distribuidoras-transportadoras','Atacadista|Distribuidora',null]]){
      const s=blocks.get('app--'+app);
      if(re)ok(re.test(s),titulo+': cartão do receituário eletrônico com a exceção');
      ok(/a partir de 04\/03\/2027 o número é obrigatório \(art\. 18, redação da RDC 1\.046\/2026\)/.test(s),titulo+': “Para saber mais” com o prazo novo');
    }
    const B=JSON.parse(blocks.get('banco--v11')),L=Object.values(B.g).flat().find(n=>n.i==='rdc-anvisa-1000-2025');
    ok(['a18','a18p1','a18p2'].every((id,k)=>L.n.findIndex(x=>x[0]===id)===L.n.findIndex(x=>x[0]==='a18')+k)&&/3 de março de 2027/.test(L.n.find(x=>x[0]==='a18')[1]),'banco de legislação com o art. 18, §§ 1º e 2º, em ordem');
  }finally{await b.close();}
  console.log(process.exitCode?'sncr-transicao: FALHOU':'sncr-transicao: OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
