'use strict';
/* Índice das perguntas da Drogaria e do Atacadista para a busca da tela inicial, tirado dos próprios roteiros em um navegador.
   Uso: node scripts/roteiro-corrido-indice.cjs [--confere]  (depois: node scripts/repack-roteiro-corrido.cjs)
   --confere não grava: falha se roteiro-corrido/indice.json não corresponder ao que os roteiros mostram hoje. */
const fs=require('node:fs'),path=require('node:path'),T=require('./e2e/lib.cjs'),arq=path.join(__dirname,'..','roteiro-corrido','indice.json');
(async()=>{const b=await T.navegador();try{const r=await Promise.all([['drogaria','Drogaria'],['distribuidoras-transportadoras','Atacadista de medicamentos']].map(async([app,t])=>{const {f,p}=await T.abre('Medicamentos',app,t,'',{browser:b});
  const v=await f.evaluate(()=>__p2.varre().map(e=>({k:e.k,t:e.t,temas:e.temas.map(t=>({id:t.id,t:t.t,q:t.q.map(q=>q.t)}))})));await p.close();return {app,v}}));
 const novo=JSON.stringify(r),n=r.map(a=>a.app+' '+a.v.reduce((s,e)=>s+e.temas.length,0)+' temas, '+a.v.reduce((s,e)=>s+e.temas.reduce((x,t)=>x+t.q.length,0),0)+' perguntas').join('; ');
 if(process.argv.includes('--confere')){if(fs.readFileSync(arq,'utf8')!==novo)T.falha('índice da busca desatualizado: rode scripts/roteiro-corrido-indice.cjs e remonte');else console.log('ok  índice da busca em dia ('+n+')')}
 else{fs.writeFileSync(arq,novo);console.log('índice: '+n)}}finally{await b.close()}})().catch(e=>T.falha(e.stack));
