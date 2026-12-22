/* Leitor de documentos no aparelho — mesma interface do Tesseract, para os roteiros não mudarem.
   Usa leitor/1 (guardado no aparelho após o primeiro uso); se não puder, volta ao Tesseract pela internet. */
(function(){
 if(window.Tesseract||window.__uvsPonteLeitor)return;window.__uvsPonteLeitor=true;
 var MB=6.5,real=null,falhou=false;
 function modulo(){var p=null;try{p=parent!==window&&parent.__uvsLeitor}catch(e){}p=p||window.__uvsLeitor;return p?p():Promise.reject(Error('leitor indisponível'))}
 function antigo(){return real=real||new Promise(function(ok,ko){var U=['https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js','https://unpkg.com/tesseract.js@5/dist/tesseract.min.js'];
   (function vai(i){if(i>=U.length){real=null;return ko(Error('Leitor indisponível. No primeiro uso ele precisa de internet para ser baixado; depois funciona sem conexão.'))}
    var s=document.createElement('script');s.src=U[i];s.async=true;s.onload=function(){var t=window.Tesseract;window.Tesseract=ponte;t&&t!==ponte?ok(t):vai(i+1)};s.onerror=function(){s.remove();vai(i+1)};document.head.appendChild(s)})(0)})}
 function paraTela(x){if(x&&x.getContext)return Promise.resolve(x);
  var b=typeof x==='string'?fetch(x).then(function(r){return r.blob()}):Promise.resolve(x);
  return b.then(function(b){return b instanceof Blob?createImageBitmap(b,{imageOrientation:'from-image'}):b}).then(function(i){var w=i.naturalWidth||i.width,h=i.naturalHeight||i.height,k=Math.min(1,2400/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);if(i.close)i.close();return c})}
 /* “L0TE” → “LOTE”: zero isolado dentro de palavra só de letras. Códigos com outros algarismos não são tocados. */
 function zero(t){return String(t).replace(/[0-9A-Za-zÀ-ÿ]+/g,function(p){return /^[A-ZÀ-Ý0]{4,}$/.test(p)&&/[A-ZÀ-Ý]{2}/.test(p)&&(p.match(/0/g)||[]).length===1&&p[0]!=='0'&&p.replace('0','').length>=3?p.replace('0','O'):p})}
 function avisa(log,m){try{log&&log(m)}catch(e){}}
 function le(img,log){return modulo().then(function(M){return paraTela(img).then(function(c){return M.le(c,function(p){
    if(p.fase==='baixando')avisa(log,{status:'baixando o leitor, uma única vez ('+(p.bytes/1048576).toFixed(1).replace('.',',')+' de '+String(MB).replace('.',',')+' MB)',progress:Math.min(1,p.bytes/1048576/MB)});
    else if(p.fase==='lendo')avisa(log,{status:'recognizing text',progress:p.p});else avisa(log,{status:p.fase==='localizando'?'localizando o texto':'abrindo o leitor',progress:0})})})})
   .then(function(r){ponte.ultimo='aparelho';var w=r.words.map(function(x){return {text:zero(x.text),confidence:x.confidence,bbox:x.bbox}});return {data:{text:zero(r.text),confidence:r.confidence,words:w,lines:r.lines,blocks:null,leitor:'aparelho'}}})}
 /* sem resposta dos arquivos da internet, o Tesseract fica esperando para sempre: avisa e desiste */
 function abreVelho(T,lang,op){return new Promise(function(ok,ko){var o={},k,fim=false,nao=function(){if(fim)return;fim=true;ko(Error('Não foi possível baixar o leitor pela internet. Verifique a conexão e tente de novo.'))};for(k in op||{})o[k]=op[k];o.errorHandler=nao;setTimeout(nao,90000);
   T.createWorker(lang,1,o).then(function(w){if(fim){w.terminate();return}fim=true;ok(w)},nao)})}
 function velho(img,lang,op,params,rop,saida){ponte.ultimo='internet';if(img&&img.getContext&&!(img instanceof HTMLElement))img=img.toDataURL('image/png'); /* tela de uma página interna */return antigo().then(function(T){return abreVelho(T,lang||'por',op).then(function(w){return (params?w.setParameters(params):Promise.resolve()).then(function(){return w.recognize(img,rop||{},saida||{text:true,blocks:true})}).then(function(r){w.terminate();return r},function(e){w.terminate();throw e})})})}
 function reconhece(img,lang,op,params,rop,saida){if(falhou)return velho(img,lang,op,params,rop,saida);
  return le(img,op&&op.logger).catch(function(e){console.warn('Leitor do aparelho: '+(e&&e.message||e));falhou=true;setTimeout(function(){falhou=false},60000);return velho(img,lang,op,params,rop,saida)})}
 var ponte={ponte:true,recognize:function(img,lang,op){return reconhece(img,lang,op)},
  createWorker:function(lang,oem,op){var par=null;return Promise.resolve({setParameters:function(p){par=p;return Promise.resolve()},recognize:function(img,rop,saida){return reconhece(img,lang,op,par,rop,saida)},terminate:function(){return Promise.resolve()}})}};
 window.Tesseract=ponte;
})();
