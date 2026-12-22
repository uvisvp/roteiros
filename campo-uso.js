/* ——— Uso em campo e acessibilidade da casca (auditoria de 03/12/2026) ———
   · Busca de roteiros na tela inicial (“vacinação”, “EAC”, “piscina”…), sem precisar
     acertar o núcleo; cada resultado diz o caminho (ex.: “Medicamentos › Drogaria”).
   · Exemplos nos cartões de Serviços e Serviços assistenciais.
   · Lista de roteiros: o cartão mostra o rascunho guardado neste aparelho (estabelecimento
     e última gravação) e oferece “Nova inspeção”, que guarda a atual nas Salvas antes de
     começar em branco.
   · Acessibilidade: a tela de trás fica inerte enquanto a lista ou o roteiro estão abertos;
     o foco vai ao título ao abrir e volta ao cartão de origem ao voltar; o diálogo das
     Salvas recebe o foco, prende o Tab e fecha com Esc.
   Inserido na casca por scripts/repack-campo-uso.cjs. */
(function(){
 if(window.__uvsCampoUso)return;window.__uvsCampoUso=true;
 var $=function(id){return document.getElementById(id)};
 var norm=function(t){return String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()};
 var esc=function(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
 var C=window.__cascaRoteiros?window.__cascaRoteiros():{},R=C.R||window.ROTEIROS||{},G=C.G||window.GRUPOS||{};

 /* ---------- última gravação por chave (o evento storage chega à casca quando o roteiro grava) ---------- */
 var GRAV='uvs-ultima-gravacao';
 function gravacoes(){try{return JSON.parse(localStorage.getItem(GRAV)||'{}')||{}}catch(e){return {}}}
 window.addEventListener('storage',function(e){if(!e.key||e.key===GRAV||e.storageArea!==localStorage)return;var g=gravacoes();g[e.key]=Date.now();try{localStorage.setItem(GRAV,JSON.stringify(g))}catch(x){}});

 /* ---------- índice de roteiros ---------- */
 function indice(){var L=[];Object.keys(R).forEach(function(n){(R[n]||[]).forEach(function(r){
  if(G[r[2]])(G[r[2]].itens||[]).forEach(function(x){L.push({n:n,caminho:n+' › '+r[0],titulo:x[0],desc:x[1]||'',app:x[2],qs:x[3]||''})});
  else L.push({n:n,caminho:n,titulo:r[0],desc:r[1]||'',app:r[2],qs:r[3]||''});})});return L}
 function busca(){
  var grade=document.querySelector('.nuclei-grid');if(!grade||$('uvs-busca'))return;
  var d=document.createElement('div');d.id='uvs-busca';d.className='uvs-busca';
  d.innerHTML='<label for="uvs-busca-in">Buscar roteiro</label><input id="uvs-busca-in" type="search" autocomplete="off" placeholder="ex.: vacinação, EAC, piscina, ILPI" aria-describedby="uvs-busca-aj"><p id="uvs-busca-aj" class="uvs-busca-aj">Mostra os roteiros de todos os núcleos que correspondem ao termo.</p><ul id="uvs-busca-res" class="uvs-busca-res" aria-live="polite"></ul>';
  grade.parentNode.insertBefore(d,grade);
  var st=document.createElement('style');st.id='uvs-busca-css';st.textContent='.uvs-busca{margin:0 0 14px}.uvs-busca label{display:block;font-weight:600;margin-bottom:4px}.uvs-busca input{width:100%;box-sizing:border-box;min-height:44px;font-size:16px;padding:8px 12px;border:1px solid #b9c6cf;border-radius:10px}.uvs-busca-aj{margin:4px 0 0;font-size:13px;color:#5b6b78}.uvs-busca-res{list-style:none;margin:8px 0 0;padding:0}.uvs-busca-res li+li{margin-top:6px}.uvs-busca-res button{width:100%;text-align:left;min-height:44px;padding:8px 12px;border:1px solid #cfd9e0;border-radius:10px;background:#fff;font:inherit;cursor:pointer}.uvs-busca-res small{display:block;color:#5b6b78}.uvs-ex{display:block;font-weight:400;font-size:12.5px;opacity:.85;margin-top:2px}.nucleus-card.uvs-com-ex{aspect-ratio:auto!important;height:auto!important}.nucleus-card{align-self:stretch!important}.uvs-rasc{margin:-4px 0 10px;padding:6px 12px;font-size:13px;color:#33424d;display:flex;flex-wrap:wrap;gap:8px;align-items:center}.uvs-rasc button{min-height:40px;padding:0 12px;border:1px solid #b9c6cf;border-radius:10px;background:#fff;font:inherit;cursor:pointer}';
  document.head.appendChild(st);
  var IDX=indice(),inp=$('uvs-busca-in'),res=$('uvs-busca-res');
  inp.addEventListener('input',function(){var q=norm(inp.value).trim();res.innerHTML='';if(q.length<2)return;
   var termos=q.split(/\s+/),achados=IDX.filter(function(x){var t=norm(x.titulo+' '+x.desc+' '+x.caminho);return termos.every(function(k){return t.indexOf(k)>=0})}).slice(0,10);
   if(!achados.length){res.innerHTML='<li><small>Nenhum roteiro para “'+esc(inp.value.trim())+'”.</small></li>';return}
   achados.forEach(function(x){var li=document.createElement('li'),b=document.createElement('button');b.type='button';b.innerHTML='<b>'+esc(x.titulo)+'</b><small>'+esc(x.caminho)+'</small>';
    b.onclick=function(){if(window.__cascaAbrirRoteiro)window.__cascaAbrirRoteiro(x.n,x.app,x.titulo,x.qs)};li.appendChild(b);res.appendChild(li)})});
 }
 function exemplos(){var EX={'Serviços':'Vacinação, EAC, academias e piscinas, imagem, estética, transporte biológico','Serviços assistenciais':'ILPI, Centro Dia, CT, SRT, SAICA e demais acolhimentos'};
  Object.keys(EX).forEach(function(n){var c=document.querySelector('.nucleus-card[data-nucleo="'+n+'"] .nucleus-content');if(c&&!c.querySelector('.uvs-ex')){var s=document.createElement('small');s.className='uvs-ex';s.textContent=EX[n];c.appendChild(s)}
   /* com os exemplos o conteúdo passa da proporção fixa do cartão: no celular o ícone saía cortado (09/12/2026); o cartão cresce e a linha da grade acompanha */
   var k=c&&c.closest('.nucleus-card');if(k)k.classList.add('uvs-com-ex')})}

 /* ---------- rascunho no cartão da lista ---------- */
 var TRILHA={fab_cosm:'fabricante',fabricante:'fabricante',atacadista:'distribuidor',distribuidor:'distribuidor',distribuidora:'distribuidor',transportadora:'transportador',transportador:'transportador'};
 function chaves(app,qs){var S=window.UvisSalvas,c=S&&S.CFG&&S.CFG[app];if(!c)return [];var ls=c.ls||[];
  if(c.trilha){var m=/(?:^|&)atividade=([^&]+)/.exec(qs||''),t=m&&TRILHA[m[1]];return t?ls.map(function(k){return k+'::'+t}):[]}return ls}
 function nomeNoEstado(v){var m=/"(establishment|fantasia|razao|razaoSocial|company|name|nome|estab)"\s*:\s*"([^"]{2,80})"/.exec(v||'');return m?m[2]:''}
 function temDados(v){return !!v&&v.length>40&&/"(status|resposta|answer|a|r|resp|answers|respostas)"|":"(C|NC|NA|sim|nao|ok|no|yes|na)"/.test(v)}
 function rascunho(app,qs){var S=window.UvisSalvas,c=S&&S.CFG&&S.CFG[app];if(!c||c.modalidade)return null;var ks=chaves(app,qs),g=gravacoes(),nome='',quando=0,tem=false;
  ks.forEach(function(k){var v=null;try{v=localStorage.getItem(k)}catch(e){}if(v==null)return;if(temDados(v))tem=true;nome=nome||nomeNoEstado(v);if(g[k]>quando)quando=g[k]});
  return tem?{nome:nome,quando:quando}:null}
 function quandoTxt(t){if(!t)return '';var d=new Date(t),p=function(x){return String(x).padStart(2,'0')};return ' · gravado neste aparelho em '+p(d.getDate())+'/'+p(d.getMonth()+1)+' às '+p(d.getHours())+':'+p(d.getMinutes())}
 function marcaLista(){var corpo=$('lista-corpo');if(!corpo)return;var n=(($('lista-tit')||{}).textContent||'').trim(),lista=R[n];
  if(!lista){var gk=Object.keys(G).find(function(k){return G[k].titulo===n});if(gk){lista=G[gk].itens;n=Object.keys(R).find(function(k){return (R[k]||[]).some(function(r){return r[2]===gk})})||n}}
  if(!lista)return;
  corpo.querySelectorAll('.rot-card').forEach(function(b){if(b.nextElementSibling&&b.nextElementSibling.classList.contains('uvs-rasc'))return;var t=(b.querySelector('b')||{}).textContent,r=(lista||[]).find(function(x){return x[0]===t});if(!r||G[r[2]])return;
   var info=rascunho(r[2],r[3]||'');if(!info)return;var d=document.createElement('div');d.className='uvs-rasc';
   d.innerHTML='<span>Rascunho em andamento'+(info.nome?': <b>'+esc(info.nome)+'</b>':'')+esc(quandoTxt(info.quando))+'. Toque no cartão para continuar.</span>';
   var nb=document.createElement('button');nb.type='button';nb.textContent='Nova inspeção';nb.title='Guarda a inspeção atual nas Salvas e começa outra em branco';
   nb.onclick=function(){window.__cascaAtual={nucleo:n,app:r[2],titulo:r[0],qs:r[3]||''};Promise.resolve(window.UvisSalvas&&UvisSalvas.salvarENova(r[2],'')).then(function(){if(window.__cascaAbrirRoteiro)window.__cascaAbrirRoteiro(n,r[2],r[0],r[3]||'')})};
   d.appendChild(nb);b.insertAdjacentElement('afterend',d)})}

 /* ---------- foco e tela de trás inerte ---------- */
 var origem=null,primeira=true;
 document.addEventListener('click',function(e){var c=e.target&&e.target.closest&&e.target.closest('.nucleus-card,.rot-card,#uvs-busca button');if(c)origem=c},true);
 function estado(){var main=document.querySelector('main.app'),lista=$('tela-lista'),app=$('tela-app');if(!main||!lista||!app)return;
  var lOn=lista.classList.contains('on'),aOn=app.classList.contains('on');
  main.inert=lOn||aOn;if(main.inert)main.setAttribute('aria-hidden','true');else main.removeAttribute('aria-hidden');
  lista.inert=aOn;
  if(primeira){primeira=false;if(lOn)marcaLista();return}
  if(aOn){var q=$('quadro');setTimeout(function(){if(app.classList.contains('on')&&q)q.focus()},700)}
  else if(lOn){var h=$('lista-corpo')&&$('lista-corpo').querySelector('h2');if(h){h.tabIndex=-1;h.focus()}marcaLista()}
  else{var alvo=origem&&document.contains(origem)&&origem.closest('main')?origem:document.querySelector('.nucleus-card[data-nucleo="'+(window.__cascaAtual&&window.__cascaAtual.nucleo||'')+'"]')||$('titulo-principal');if(alvo){if(alvo.tabIndex<0&&!/BUTTON|A|INPUT/.test(alvo.tagName))alvo.tabIndex=-1;alvo.focus()}}}
 function observa(){['tela-lista','tela-app'].forEach(function(id){var el=$(id);if(el)new MutationObserver(estado).observe(el,{attributes:true,attributeFilter:['class']})});
  var corpo=$('lista-corpo');if(corpo)new MutationObserver(function(){setTimeout(marcaLista,0)}).observe(corpo,{childList:true})}

 /* ---------- diálogo das Salvas: foco, Tab preso e Esc ---------- */
 var antesDoDialogo=null;
 new MutationObserver(function(){var f=$('uvs-fundo');if(f&&!f.__uvsA11y){f.__uvsA11y=true;antesDoDialogo=document.activeElement;var h=f.querySelector('h2');if(h){h.tabIndex=-1;h.focus()}}
  else if(!f&&antesDoDialogo){var a=antesDoDialogo;antesDoDialogo=null;if(a&&document.contains(a)&&a.focus)a.focus()}}).observe(document.body,{childList:true});
 document.addEventListener('keydown',function(e){var f=$('uvs-fundo');if(!f)return;
  if(e.key==='Escape'){var x=f.querySelector('[data-uvs-fecha]');if(x){e.preventDefault();x.click()}return}
  if(e.key!=='Tab')return;var it=[].slice.call(f.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')).filter(function(el){return !el.disabled&&el.offsetParent!==null});if(!it.length)return;
  var a=it[0],z=it[it.length-1];if(!f.contains(document.activeElement)){e.preventDefault();a.focus();return}
  if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}});

 window.__uvsUso={indice:indice,rascunho:rascunho,quandoTxt:quandoTxt}; /* para a tela inicial (roteiro-corrido/inicio.js) */
 function inicia(){busca();exemplos();observa();estado()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',inicia);else inicia();
})();
