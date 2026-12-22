/* Bases comprimidas: lê base-vigilancia/dados/X.json ou, se só houver a versão
   comprimida, X.json.gz. Entra na casca e em todos os roteiros, antes dos demais
   scripts, e vale para todo fetch: nenhum módulo precisa saber o formato.
   Só age no endereço publicado da base e só depois de um 404 do .json (ou do 503
   que o sw.js devolve sem internet: a cópia guardada pode ser a comprimida). Lembra o
   que encontrou por pasta, para não repetir o 404 a cada consulta. Navegador sem
   DecompressionStream (anterior a 2023) segue como antes: 404 e espelho do módulo. */
(function(){
 if(window.__uvsBaseGz||typeof window.fetch!=='function')return;window.__uvsBaseGz=true;
 var RE=/^https:\/\/uvisvp\.github\.io\/base-vigilancia\/dados\/([^?#]+)\.json(\?[^#]*)?$/,pastas={},nativo=window.fetch;
 function descomprime(r){
  var c=new Headers(r.headers);c.set('Content-Type','application/json; charset=utf-8');c.delete('Content-Length');c.delete('Content-Encoding');
  /* se o servidor já entregou descomprimido (Content-Encoding), o corpo não começa com a marca do gzip */
  return r.arrayBuffer().then(function(b){var u=new Uint8Array(b);
   var corpo=u[0]===31&&u[1]===139?new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')):b;
   return new Response(corpo,{status:200,headers:c})})}
 window.fetch=function(req,op){
  var url=typeof req==='string'?req:req&&req.href||req&&req.url||'',m=RE.exec(url),metodo=(op&&op.method||req&&req.method||'GET').toUpperCase();
  if(!m||metodo!=='GET'||typeof DecompressionStream!=='function')return nativo.apply(this,arguments);
  var pasta=m[1].replace(/\/?[^\/]*$/,''),gz=url.replace(/\.json(?=\?|$)/,'.json.gz'),eu=this,args=arguments;
  /* AbortSignal e cache valem também para a segunda leitura */
  var opGz=op||(typeof req==='object'&&req.signal?{signal:req.signal}:undefined);
  function plano(){return nativo.apply(eu,args)}
  function comprimido(){return nativo.call(eu,gz,opGz)}
  if(pastas[pasta])return comprimido().then(function(r){return r.ok?descomprime(r):plano()});
  return plano().then(function(r){if(r.status!==404&&r.status!==503)return r;
   return comprimido().then(function(z){if(!z.ok)return r;pastas[pasta]=true;return descomprime(z)},function(e){if(e&&e.name==='AbortError')throw e;return r})})};
})();
