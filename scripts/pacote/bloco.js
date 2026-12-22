/* Blocos do aplicativo, comprimidos juntos (zstandard): os roteiros repetem muito trecho entre si, e juntos ocupam um quarto.
   __bloco(id) devolve o texto do bloco; o pacote é aberto uma vez, na primeira vez em que um bloco dele é pedido. */
var __bloco=(function(){var onde=null,abertos={};
 function indice(){onde={};document.querySelectorAll('script[data-pacote]').forEach(function(s){var at=0;JSON.parse(s.getAttribute('data-pacote')).forEach(function(x){onde[x[0]]=[s.id,at,at+x[1]];at+=x[1]})})}
 function abre(id){if(abertos[id])return abertos[id];var t=atob(document.getElementById(id).textContent.trim()),n=t.length,b=new Uint8Array(n);for(var i=0;i<n;i++)b[i]=t.charCodeAt(i);return abertos[id]=fzstd.decompress(b)}
 return function(id){if(!onde)indice();var o=onde[id];return o?new TextDecoder().decode(abre(o[0]).subarray(o[1],o[2])):null}})();
