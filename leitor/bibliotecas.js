/* Bibliotecas de PDF, Word, código de barras e QR Code na pasta bibliotecas/ do aplicativo.
   Os roteiros abrem num quadro (blob:) que o service worker não atende: um endereço de fora pedido lá dentro sempre ia à
   internet, mesmo com cópia no aparelho. A casca, que ele atende, busca as cópias e troca os endereços no texto do roteiro. */
(function(){
 if(!/^https?:$/.test(location.protocol))return;
 var J='https://cdn.jsdelivr.net/npm/',U='https://unpkg.com/',PDF='pdfjs-dist@3.11.174/build/pdf.min.js',TRAB='pdfjs-dist@3.11.174/build/pdf.worker.min.js',
  L={'pdf.worker-3.11.174.min.js':[J+TRAB,U+TRAB],'pdf-3.11.174.min.js':[J+PDF,U+PDF],'jszip-3.10.1.min.js':[J+'jszip@3.10.1/dist/jszip.min.js'],'jsqr-1.4.0.js':[J+'jsqr@1.4.0/dist/jsQR.js'],
   'zxing-library-0.21.3.min.js':[U+'@zxing/library@0.21.3/umd/index.min.js'],'zxing-browser-0.1.5.min.js':[U+'@zxing/browser@0.1.5/umd/index.min.js']},M={},RE=/https:\/\/(?:cdn\.jsdelivr\.net\/npm|unpkg\.com)\/(?:pdfjs-dist|jszip|jsqr|@zxing\/\w+)@[\d.]+\/[\w.\/-]+\.js/g;
 window.__uvsLibs=Object.keys(L).map(function(n){return new URL('./bibliotecas/'+n,location.href).href});
 function busca(n){return fetch('./bibliotecas/'+n).then(function(r){if(!r.ok||!/javascript/.test(r.headers.get('content-type')||''))throw Error(n);return r.blob()}).then(function(b){var u=URL.createObjectURL(b);L[n].forEach(function(x){M[x]=u})})}
 /* o que não vier fica com o endereço de fora, como antes */
 window.__uvsLibsProntas=Promise.all(Object.keys(L).map(function(n){return busca(n).catch(function(){})}));
 window.__uvsLocal=function(s){return s.replace(RE,function(u){return M[u]||u})};
})();
