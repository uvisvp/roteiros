/* Busca: palavras do texto (BM25) + dicionário de termos do dia a dia. Só localiza; nunca escreve. */
const Motor=(()=>{
 const SW=new Set('a o as os de do da dos das e em no na nos nas com sem por para pelo pela um uma que ou ao se foi nao mais ha tem esta estava'.split(' '));
 const lim=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const st=w=>{for(const a of ['mente','coes','cao','oes','ais','eis','ns','es','s'])if(w.endsWith(a)&&w.length-a.length>3){w=w.slice(0,-a.length);break}return w.length>4?w.replace(/[aeo]$/,''):w};
 const tok=s=>(lim(s).match(/[a-z0-9]+/g)||[]).filter(w=>!SW.has(w)).map(st);
 function indice(textos){const D=textos.map(t=>{const m=new Map();for(const w of tok(t))m.set(w,(m.get(w)||0)+1);return m}),L=D.map(d=>[...d.values()].reduce((a,b)=>a+b,0)),med=L.reduce((a,b)=>a+b,0)/(L.length||1),post=new Map();
  D.forEach((d,i)=>{for(const [w,n] of d){let p=post.get(w);if(!p)post.set(w,p=[]);p.push([i,n])}});
  return {n:D.length,busca(q){const r=new Map();for(const w of tok(q)){const p=post.get(w);if(!p)continue;const idf=Math.log(1+(D.length-p.length+.5)/(p.length+.5));for(const [i,n] of p)r.set(i,(r.get(i)||0)+idf*n*2.2/(n+1.2*(.25+.75*L[i]/med)))}return r}}}
 const CORTE=.4;let regras=[];const dicionario=d=>{regras=Object.entries(d).flatMap(([e,v])=>v.map(t=>[' '+tok(t).join(' ')+' ',e,t])).filter(x=>x[0].trim())};
 const expande=q=>{const s=' '+tok(q).join(' ')+' ',v=new Map();for(const [t,e,o] of regras)if(s.includes(t)&&!v.has(e))v.set(e,o);return [...v].map(([tecnico,termo])=>({tecnico,termo}))};
 function busca(ix,q,k,corte){const r=ix.busca(q),ex=expande(q);for(const {tecnico} of ex)for(const [i,v] of ix.busca(tecnico))r.set(i,(r.get(i)||0)+v);const o=[...r].sort((a,b)=>b[1]-a[1]),min=o.length?o[0][1]*(corte||CORTE):0;return {ex,lista:o.filter(x=>x[1]>=min).slice(0,k||5).map(([i,v])=>({i,v}))}}
 return {tok,lim,indice,dicionario,expande,busca};
})();
