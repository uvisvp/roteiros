/* Tela inicial: a busca de roteiros passa a achar também pergunta, tema, CNPJ e produto; inspeções em andamento e guardadas
   ficam à mão. Os núcleos continuam como estavam. O índice das perguntas vem de roteiro-corrido/indice.json
   (scripts/roteiro-corrido-indice.cjs), e só é aberto quando alguém digita. */
(function(){'use strict';
function inicia(){var U=window.__uvsUso;if(!U||window.__uvsInicio)return;window.__uvsInicio=true;
var $=function(i){return document.getElementById(i)},esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var cx=$('uvs-busca'),inp=$('uvs-busca-in');if(!cx||!inp)return;
var COMCNPJ=['drogaria','distribuidoras-transportadoras'],ROT=U.indice(),L=null,IX,AC={};
function rot(app,qs){var l=ROT.filter(function(x){return x.app===app});return l.filter(function(x){return (x.qs||'')===(qs||'')})[0]||l[0]}
/* roteiros com rolagem contínua: todos os que têm perguntas (rotulagem e Central de Consultas não têm); a trilha do Formulário XIV.H tem tela própria */
function corrido(x){return !!x&&!/^(alimentos-integrado|central-consultas)$/.test(x.app)&&!/trilha=/.test(x.qs||'')}
/* na lista, fora do núcleo, “Inspeção do estabelecimento” e “Serviço Tipo I” sozinhos não dizem de que roteiro são */
function nomeDe(x){return (/^eac-tipo/.test(x.app)?'EAC — ':/^(Alimentos|Produtos)$/.test(x.n)?x.n+' — ':'')+x.titulo}
function chave(x){var m=/(?:atividade|servico)=[^&]+/.exec(x.qs||'');return x.app+(m?'|'+m[0]:'')}
var st=document.createElement('style');st.textContent=INICIO_CSS;document.head.appendChild(st);
cx.querySelector('label').textContent='Buscar roteiro, pergunta, CNPJ ou produto';inp.placeholder='ex.: vacinação, geladeira, 12.345.678/0001-90';
$('uvs-busca-aj').textContent='Procura nos nomes e nas perguntas de todos os roteiros, com termos do dia a dia.';
/* a busca vale para todos os núcleos: fica acima do título deles */
var sec=document.querySelector('.nuclei-section');if(sec)sec.parentNode.insertBefore(cx,sec);
var mais=document.createElement('div');mais.id='uvs-busca-mais';mais.className='uvs-busca-res';cx.appendChild(mais);
var and=document.createElement('section');and.id='uvs-and';cx.insertAdjacentElement('afterend',and);
function prepara(){if(L)return;L=[];var D=JSON.parse(__bloco('rec--glossario.json'));Motor.dicionario(D.dic);
 JSON.parse(__bloco('rec--corrido-indice.json')).forEach(function(a){a.v.forEach(function(e){e.temas.forEach(function(t){(t.q.length?t.q:['']).forEach(function(q){L.push({r:rot(a.app,a.qs),e:e,t:t,q:q})})})})});
 IX=Motor.indice(L.map(function(x){return x.q+' '+x.q+' '+x.t.t+' '+x.e.t}));
 L.map(function(x){return x.q+' '+x.t.t}).concat(D.defs.map(function(d){return d.t+' '+d.d})).join(' ').toLowerCase().split(/[^a-zà-ú]+/).forEach(function(w){var k=Motor.lim(w);if(!AC[k]||(AC[k]===k&&w!==k))AC[k]=w})}
function acento(s){return s.split(' ').map(function(w){return AC[w]||w}).join(', ')}
function abre(r,alvo){window.__uvsAlvo=alvo?Object.assign({app:r.app},alvo):null;window.__cascaAbrirRoteiro(r.n,r.app,r.titulo,r.qs)}
function central(t){var r=rot('central-consultas');window.__cascaAbrirRoteiro(r?r.n:'Medicamentos','central-consultas',r?r.titulo:'Central de Consultas','');var n=0,h=setInterval(function(){var q=$('quadro'),d=null;try{d=q&&q.contentDocument}catch(e){}var i=d&&d.getElementById('q'),b=d&&d.getElementById('search');
  if(i&&b&&d.readyState==='complete'){clearInterval(h);setTimeout(function(){i.value=t;i.dispatchEvent(new Event('input',{bubbles:true}));if(/\d{7}/.test(t.replace(/\D/g,'')))setTimeout(function(){b.click()},250)},500)}else if(++n>60)clearInterval(h)},250)}
function cnpjOk(d){if(d.length!==14||/^(\d)\1+$/.test(d))return false;var c=function(n){var s=0,p=n-7;for(var i=0;i<n;i++){s+=+d[i]*p--;if(p<2)p=9}var r=s%11;return r<2?0:11-r};return c(12)===+d[12]&&c(13)===+d[13]}
function busca(){var t=inp.value.trim(),h='';and.hidden=t.length>1;if(t.length<2){mais.innerHTML='';return}
 var d=t.replace(/\D/g,''),num=!/[a-zà-ú]/i.test(t)&&d.length>=7;
 if(num){$('uvs-busca-res').innerHTML='';h+='<button type="button" data-cen="1"><b>'+(cnpjOk(d)?'Consultar CNPJ ':'Consultar número ')+esc(t)+'</b><small>Central de Consultas · precisa de internet</small></button>';
  if(cnpjOk(d))COMCNPJ.forEach(function(a){var r=rot(a);if(r)h+='<button type="button" data-cnpj="'+a+'"><b>'+esc(r.titulo)+' com este CNPJ</b><small>'+(U.rascunho(a,'')?'Há uma inspeção em andamento: ela será aberta, e o CNPJ dela não será trocado':'Abre os dados do estabelecimento já com o número')+'</small></button>'});
  else if(d.length===14)h+='<p>O dígito verificador não confere com um CNPJ. Pode ser GTIN ou processo: a Central identifica.</p>'}
 else{prepara();/* o corte por proximidade é feito dentro de cada roteiro: cada um escreve de um jeito (“geladeira”, “termolábil”, “refrigeração”).
     O mesmo item existe em vários: cada roteiro aparece com os seus temas mais próximos, e nenhum toma a lista inteira */
  var b=Motor.busca(IX,t,900,.18),g={},o=[],np={},tp={};b.lista.forEach(function(z){var x=L[z.i],c=chave(x.r);if(!tp[c])tp[c]=z.v;if(z.v<tp[c]*.4)return;var k=c+'§'+x.e.k+'§'+x.t.id;if(!g[k]){if((np[c]=(np[c]||0)+1)>3)return;g[k]={x:x,q:''};o.push(k)}if(!g[k].q)g[k].q=x.q});
  var linha=function(k){var x=g[k].x;return '<button type="button" data-vai="'+ROT.indexOf(x.r)+'" data-k="'+esc(x.e.k)+'" data-t="'+esc(x.t.id)+'" data-q="'+esc(g[k].q)+'"><small>'+esc(nomeDe(x.r))+' › '+esc(x.e.t)+'</small><b>'+esc(x.t.t)+'</b>'+(g[k].q?'<span>'+esc(g[k].q)+'</span>':'')+(x.t.p?'<small>Aparece conforme o tipo marcado na identificação</small>':'')+'</button>'};
  if(b.ex.length)h+='<p class="uvs-ex2">'+b.ex.map(function(x){return '“'+esc(x.termo)+'” também é procurado como: '+esc(acento(x.tecnico))}).join(' · ')+'</p>';
  if(o.length)h+='<h3>Nas perguntas dos roteiros</h3>';
  if(o.length&&!$('uvs-busca-res').querySelector('button'))$('uvs-busca-res').innerHTML=''; /* “nenhum roteiro com esse nome” confunde quando há perguntas */
  /* primeiro o melhor tema de cada roteiro; depois os demais */
  var ja={},pri=o.filter(function(k){var c=k.split('§')[0];return !ja[c]&&(ja[c]=1)});o=pri.concat(o.filter(function(k){return pri.indexOf(k)<0})).slice(0,40);
  h+=o.slice(0,8).map(linha).join('');if(o.length>8)h+='<details class="uvs-mais"><summary>Mais '+(o.length-8)+' em outros temas e roteiros</summary>'+o.slice(8).map(linha).join('')+'</details>';
  h+='<button type="button" data-cen="1"><b>Procurar o produto “'+esc(t)+'”</b><small>Central de Consultas · precisa de internet</small></button>'}
 mais.innerHTML=h}
var esp;inp.addEventListener('input',function(){clearTimeout(esp);esp=setTimeout(busca,120)});
inp.addEventListener('keydown',function(e){if(e.key!=='Enter')return;clearTimeout(esp);busca();var b=cx.querySelector('#uvs-busca-res button,#uvs-busca-mais button');if(b)b.click()});
function onde(x){try{return JSON.parse(localStorage.getItem('uvis-onde-'+chave(x)))}catch(e){return null}}
function andamento(){var h='',ja={};ROT.forEach(function(x,i){var c=x.app+(/atividade=[^&]+/.exec(x.qs)||'');if(ja[c])return;var r=U.rascunho(x.app,x.qs);if(!r)return;ja[c]=1;var on=corrido(x)?onde(x):null;
  h+='<article data-i="'+i+'"><small>'+esc(x.titulo)+'</small><b>'+esc(r.nome||'Estabelecimento sem nome')+'</b>'+(on&&on.e?'<p>Parou em: '+esc(on.e)+(on.t?' › '+esc(on.t):'')+'</p>':'')+(r.quando?'<p>'+esc(U.quandoTxt(r.quando).replace(/^ · g/,'G'))+'</p>':'')+'<div><button type="button" class="pri" data-a="cont">Continuar</button>'+(corrido(x)?'<button type="button" data-a="rel">Relatório</button>':'')+'<button type="button" data-a="nova">Guardar e começar outra</button></div></article>'});
 and.innerHTML=(h?'<h2>Em andamento</h2>'+h:'')+'<div id="uvs-sal"></div><div id="uvs-lei"></div>';salvas();leitor()}
function salvas(){var S=window.UvisSalvas;if(S)S.salvas().then(function(l){var c=$('uvs-sal');if(!c||!l.length)return;c.innerHTML='<details><summary>Guardadas neste aparelho ('+l.length+')</summary>'+l.map(function(x){return '<article><small>'+esc((S.CFG[x.app]||{}).nome||x.app)+(x.nFotos?' · '+x.nFotos+' foto(s)':'')+' · '+new Date(x.criado).toLocaleDateString('pt-BR')+'</small><b>'+esc(x.nome)+'</b><div><button type="button" data-ret="'+esc(x.id)+'">Retomar</button></div></article>'}).join('')+'</details>'}).catch(function(){})}
/* leitor de documentos: baixa-se sozinho no primeiro uso; aqui dá para guardá-lo antes de ir a um lugar sem internet */
var LEI=['leitor.js','trabalho.js','ort.js','dic.txt','det.onnx.gz','rec.onnx.gz','ort.wasm.gz'].map(function(n){return new URL('./leitor/1/'+n,location.href).href});
/* bibliotecas de PDF, Word e código de barras que os leitores usam: vêm de fora uma vez e ficam guardadas com o leitor */
LEI=LEI.concat(['https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js','https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js','https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js','https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js','https://unpkg.com/@zxing/browser@0.1.5/umd/index.min.js']);
function leitor(){if(!window.caches||!navigator.serviceWorker||!navigator.serviceWorker.controller||!/^http/.test(location.protocol))return;caches.open('roteiros-leitor').then(function(c){return Promise.all(LEI.map(function(u){return c.match(u)}))}).then(function(r){var x=$('uvs-lei');if(x)x.innerHTML=r.every(Boolean)?'':'<p>Leitores (foto de licença, certidão, nota e rótulo; PDF; código de barras): ainda não estão todos guardados neste aparelho. Cada um é baixado no primeiro uso.</p><button type="button" data-lei="1">Guardar agora para usar sem internet (7,5 MB)</button>'}).catch(function(){})}
function baixaLeitor(b){b.disabled=true;var n=0;b.textContent='Baixando…';Promise.all(LEI.map(function(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}).then(function(){b.textContent='Baixando… '+(++n)+' de '+LEI.length})})).then(function(){$('uvs-lei').innerHTML='<p role="status">Leitores guardados neste aparelho.</p>'},function(){b.disabled=false;b.textContent='Não foi possível baixar. Tentar de novo'})}
function clica(e){var b=e.target.closest('button');if(!b)return;var d=b.dataset,S=window.UvisSalvas,ar=b.closest('article'),t=inp.value.trim(),x=ar&&ROT[+ar.dataset.i];
 if(d.cen)return central(t);if(d.cnpj)return abre(rot(d.cnpj),U.rascunho(d.cnpj,'')?null:{cnpj:t});if(d.vai)return abre(ROT[+d.vai],{k:/^\d+$/.test(d.k)?+d.k:d.k,tema:d.t,q:d.q,tit:b.querySelector('b').textContent});if(d.ret)return S.retomar(d.ret);if(d.lei)return baixaLeitor(b);
 if(!x||!d.a)return;if(d.a==='rel')return abre(x,{rel:1});var o=corrido(x)?onde(x):null;
 if(d.a==='cont'){window.__uvsAlvo=o&&o.k?{app:x.app,k:o.k,tema:o.tema}:null;return window.__cascaAbrirRoteiro(x.n,x.app,x.titulo,x.qs)}
 if(d.a==='nova'){window.__cascaAtual={nucleo:x.n,app:x.app,titulo:x.titulo,qs:x.qs};Promise.resolve(S.salvarENova(x.app,'')).then(function(){if(U.rascunho(x.app,x.qs))return;try{localStorage.removeItem('uvis-onde-'+chave(x))}catch(e){}window.__uvsAlvo=null;window.__cascaAbrirRoteiro(x.n,x.app,x.titulo,x.qs)})}}
mais.addEventListener('click',clica);and.addEventListener('click',clica);
andamento();var tl=$('tela-app');if(tl)new MutationObserver(function(){if(!tl.classList.contains('on')){andamento();if(inp.value){inp.value='';$('uvs-busca-res').innerHTML='';busca()}}}).observe(tl,{attributes:true,attributeFilter:['class']});
if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('controllerchange',leitor);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',inicia);else inicia(); /* depois de campo-uso.js */
})();
