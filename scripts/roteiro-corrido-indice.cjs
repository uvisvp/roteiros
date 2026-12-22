'use strict';
/* Índice das perguntas de todos os roteiros para a busca da tela inicial, tirado dos próprios roteiros em um navegador.
   Uso: node scripts/roteiro-corrido-indice.cjs [--confere]  (depois: node scripts/repack-roteiro-corrido.cjs)
   --confere não grava: falha se roteiro-corrido/indice.json não corresponder ao que os roteiros mostram hoje. */
const fs=require('node:fs'),path=require('node:path'),T=require('./e2e/lib.cjs'),arq=path.join(__dirname,'..','roteiro-corrido','indice.json');
/* roteiros em que o perfil escolhe o que aparece: cada opção é aberta uma vez, e o tema que não está na abertura fica marcado (p:1) */
const PERFIS={
 estetica:()=>['saude','interesse'].map(v=>()=>{UvisPadrao.vai({aba:'roteiro',secao:'ident',item:'perfil'});const s=document.querySelector('select[data-rs-meta="p_tipo"]');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))}),
 'imagem-servico':()=>[()=>{for(const v of ['conv','mamo','tc','rm','us','hemo']){UvisPadrao.vai({aba:'roteiro',secao:'ident',item:'perfil'});const x=document.querySelector('[data-rs-check="p_mod"][value="'+v+'"]');x.checked=true;x.dispatchEvent(new Event('change',{bubbles:true}))}}],
 'servicos-assistenciais|servico=demais':()=>{const S='#pu-conteudo select',vs=()=>[...document.querySelectorAll(S)].find(x=>[...x.options].some(o=>o.value==='republica'));UvisPadrao.vai({aba:'roteiro',secao:'ident',item:'servico'});return [...vs().options].map(o=>o.value).filter(Boolean).map(v=>()=>{UvisPadrao.vai({aba:'roteiro',secao:'ident',item:'servico'});const x=vs();x.value=v;for(const n of ['input','change'])x.dispatchEvent(new Event(n,{bubbles:true}))})},
 'servicos-alimentacao-roteiro':()=>[()=>{const abre=(i,sel)=>{for(let n=0;n<40;n++){UvisPadrao.vai({aba:'roteiro',secao:'perfil',item:i});const x=[...document.querySelectorAll(sel)].find(x=>!x.checked);if(!x)break;x.checked=true;x.dispatchEvent(new Event('change',{bubbles:true}))}};abre('tipo','[data-sa-tipo]');abre('processos','[data-sa-flag]')}]
};
(async()=>{const b=await T.navegador();try{
 /* a lista vem da própria tela inicial: roteiro novo entra sozinho. Fora: rotulagem e Central (não têm perguntas) e a trilha do Formulário XIV.H */
 const p0=await b.newPage();await p0.goto(T.INDEX);await p0.waitForFunction(()=>window.__uvsUso);const ROT=(await p0.evaluate(()=>__uvsUso.indice().map(x=>({n:x.n,app:x.app,t:x.titulo,qs:x.qs||''})))).filter(x=>!/^(alimentos-integrado|central-consultas)$/.test(x.app)&&!/trilha=/.test(x.qs));await p0.close();
 const r=[],fila=ROT.map((x,i)=>[x,i]);await Promise.all([0,1,2,3].map(async()=>{let z;while((z=fila.shift())){const [x,i]=z,{f,p}=await T.abre(x.n,x.app,x.t,x.qs,{browser:b});await f.waitForFunction(()=>window.__p2&&__p2.varre||window.__p2pu,null,{timeout:20000}).catch(()=>{throw Error('sem leitura das perguntas: '+x.app+' '+x.qs)});
  const v=await f.evaluate(async perfis=>{const le=()=>(window.__p2pu||window.__p2).varre().map(e=>({k:e.k,t:e.t,temas:e.temas.map(t=>({id:t.id,t:t.t,q:t.q.map(q=>q.t)}))})),v=le();
   for(const faz of perfis?eval('('+perfis+')')():[]){faz();await new Promise(r=>setTimeout(r,900));
    for(const e of le()){let a=v.find(x=>x.k===e.k);if(!a)v.push(a={k:e.k,t:e.t,temas:[]});for(const t of e.temas){const o=a.temas.find(x=>x.id===t.id);if(!o)a.temas.push(Object.assign(t,{p:1}));else for(const q of t.q)if(!o.q.includes(q))o.q.push(q)}}}
   return v},String(PERFIS[x.app+(x.qs?'|'+x.qs:'')]||'')||null);await p.close();r[i]=Object.assign({app:x.app},x.qs?{qs:x.qs}:{},{v})}}));
 const novo=JSON.stringify(r),n=r.map(a=>a.app+(a.qs?' '+a.qs:'')+' '+a.v.reduce((s,e)=>s+e.temas.length,0)+' temas, '+a.v.reduce((s,e)=>s+e.temas.reduce((x,t)=>x+t.q.length,0),0)+' perguntas').join('; ');
 if(process.argv.includes('--confere')){if(fs.readFileSync(arq,'utf8')!==novo)T.falha('índice da busca desatualizado: rode scripts/roteiro-corrido-indice.cjs e remonte');else console.log('ok  índice da busca em dia ('+n+')')}
 else{fs.writeFileSync(arq,novo);console.log('índice: '+n)}}finally{await b.close()}})().catch(e=>T.falha(e.stack));
