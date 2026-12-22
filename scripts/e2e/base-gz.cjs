'use strict';
/* Base comprimida: com o .json fora do ar (404) e só o .json.gz publicado, a casca e os roteiros
   leem os dados; com o .json no ar, nada muda. Uso: node scripts/e2e/base-gz.cjs */
const T=require('./lib.cjs'),zlib=require('node:zlib');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
const DADO={teste:'Água sanitária — ção'},B='https://uvisvp.github.io/base-vigilancia/dados/';
(async()=>{const b=await T.navegador();try{
 for(const modo of ['gz','json','nenhum']){
  const {p,f,erros}=await T.abre('Medicamentos','drogaria','Drogaria','',{browser:b,carga:3000});
  const pedidos=[];
  await p.context().route(B+'teste/**',r=>{const u=r.request().url();pedidos.push(u.slice(B.length));const cors={'access-control-allow-origin':'*'};
   if(modo==='json'&&/\.json(\?|$)/.test(u))return r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify(DADO)});
   if(modo==='gz'&&/\.json\.gz/.test(u))return r.fulfill({status:200,headers:cors,contentType:'application/gzip',body:zlib.gzipSync(JSON.stringify(DADO))});
   return r.fulfill({status:404,headers:cors,body:'nada'})});
  const le=(q,n)=>q.evaluate(async u=>{const r=await fetch(u);return {s:r.status,j:r.ok?await r.json():null}},B+'teste/'+n+'.json');
  const a=await le(f,'001'),c=await le(f,'002?v=1'.replace('?v=1','')),s=await le(p,'003');
  if(modo==='nenhum')ok(a.s===404&&s.s===404,'sem nenhum dos dois formatos, o roteiro recebe o 404 e segue para o espelho');
  else ok([a,c,s].every(x=>x.s===200&&x.j.teste===DADO.teste),modo+': roteiro e casca leem o dado');
  if(modo==='gz')ok(!pedidos.includes('teste/002.json'),'gz: na segunda consulta da pasta vai direto ao comprimido');
  if(modo==='json')ok(!pedidos.some(u=>/gz/.test(u)),'json: nenhum pedido a mais');
  ok(!erros.length,modo+': sem erros na página');await p.context().unrouteAll();await p.close();}
}finally{await b.close()}})();
