'use strict';
/* Data local (auditoria de 03/12/2026): às 22h30 de São Paulo (01h30 UTC do dia
   seguinte), a data padrão da inspeção deve ser a do dia em São Paulo.
   Uso: node scripts/e2e/data-local.cjs */
const T=require('./lib.cjs');
/* Roteiros que preenchem a data da inspeção sozinhos (os demais usam a data só no nome do arquivo,
   coberto pela varredura do código abaixo). */
const CASOS=[
  ['Serviços assistenciais','servicos-assistenciais','ILPI','servico=ilpi']
];
/* Nenhum módulo nem a casca pode voltar a usar a data em UTC. */
{const {unpack}=require('../integrated-html.cjs');const {html,lz}=unpack();const UTC=/new Date\(\)\.toISOString\(\)\.slice\(0, ?10\)/g;let n=0,m;const re=/<script type="text\/plain" id="([^"]+)">([\s\S]*?)<\/script>/g;
 while((m=re.exec(html))){const a=lz.decompressFromBase64(m[2])||'';const k=(a.match(UTC)||[]).length;if(k){n+=k;T.falha('data em UTC no bloco '+m[1]+' ('+k+')')}}
 const casca=html.replace(/<script type="text\/plain"[\s\S]*?<\/script>/g,'');if(UTC.test(casca))T.falha('data em UTC na casca');}
(async()=>{
  const b=await T.navegador();
  for(const [n,a,t,q] of CASOS){
    const ctx=await b.newContext({timezoneId:'America/Sao_Paulo',viewport:{width:1000,height:1400}});
    const p=await ctx.newPage();
    await p.clock.install({time:new Date('2026-12-04T01:30:00Z')});
    await p.goto(T.INDEX);await p.waitForTimeout(900);
    await p.evaluate(([n,a,t,q])=>window.__cascaAbrirRoteiro(n,a,t,q),[n,a,t,q]);await p.waitForTimeout(4500);
    const f=p.frames().find(x=>x!==p.mainFrame());
    /* data da inspeção que o roteiro preenche sozinho (campo “Data” da identificação) */
    const datas=f?await f.evaluate(()=>{try{return [meta().date].filter(Boolean)}catch(e){return []}}):[];
    if(!datas.length)T.falha(a+': nenhuma data padrão encontrada na tela');
    if(datas.some(d=>/2026-12-04|04\/12\/2026/.test(d)))T.falha(a+': data em UTC (dia seguinte): '+datas.join(', '));
    else if(!datas.some(d=>/2026-12-03|03\/12\/2026/.test(d)))T.falha(a+': data padrão inesperada: '+datas.join(', '));
    await ctx.close();
  }
  await b.close();
  console.log(process.exitCode?'data-local: FALHOU':'data-local: OK (data padrão no fuso de São Paulo às 22h30)');
})().catch(e=>{console.error(e);process.exitCode=1;});
