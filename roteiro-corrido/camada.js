/* ——— Roteiro corrido (Drogaria e Atacadista): rolagem contínua por todas as etapas, barra de temas e assistente ———
   Só apresentação: perguntas, respostas, textos e relatório continuam sendo os do roteiro. Cada etapa é desenhada
   pela função do próprio app, sozinha, num espaço fora da vista (o “palco”), e entra na folha como um bloco; por isso
   as regras do app que olham “a seção aberta” continuam valendo sem mudança. As etapas vizinhas são montadas nos
   intervalos em que a pessoa não está rolando nem digitando.
   Inserido no index.html por scripts/repack-roteiro-corrido.cjs. */
(function(){'use strict';
var APP=document.documentElement.dataset.uvisApp,D=APP==='drogaria',X=window.__p2x;if(!X||window.__p2)return;
var PAI=null;try{PAI=window.parent!==window?window.parent:null;void PAI.document}catch(e){PAI=null}
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var esc2=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var limpa=function(s){return String(s||'').replace(/\s+/g,' ').trim()},semN=function(t){return limpa(t).replace(/^\d+(?:\.\d+)*\.?\s+/,'')};
var SEMTEMA=[5,6,8];

/* ---------- as duas pontes com o app ---------- */
var A=D?{
 etapas:function(){return catalog.cards.filter(function(c){return DrogariaEngine.cardVisible(c.id,state)}).map(function(c){return {k:c.id,t:semN(c.titulo)}})},
 atual:function(){return tab==='roteiro'?Number(active)||0:0},
 tela:function(){return tab==='roteiro'?(active?'etapa':'inicio'):tab==='relatorio'?'relatorio':'infracoes'},
 ir:function(k){changeView('roteiro',k)},relatorio:function(){changeView('relatorio',0)},infracoes:function(){changeView('achados',0)},
 raiz:function(){return document.getElementById('content')},
 itens:function(k){var a=active;active=k;try{return SEMTEMA.indexOf(k)>=0?null:X.descritores().map(function(x){return {id:x.id,t:semN(x.title),h:X.preparar(x.html)}})}finally{active=a}},
 inteiro:function(k){var a=active;active=k;try{return UvisLayout.prepare(X.original(),'drogaria:'+k)}finally{active=a}},
 redesenha:function(){render()},titulo:function(q){return $('.q-title',q)},citas:'.cite',
 salvo:function(){return ($('#saved')||{}).textContent||''},
 nome:function(){return state.meta.fantasia||state.meta.razao||''},cnpj:function(){return state.meta.cnpj||''}
}:{
 etapas:function(){return DIST_CARDS.map(function(c,i){return {k:i+1,t:c[0]}})},
 atual:function(){return state.view==='inspection'&&state.itab==='roteiro'?Number(state.activeCard||0):0},
 tela:function(){return state.view==='closing'?'relatorio':state.itab==='roteiro'?(state.activeCard?'etapa':'inicio'):'infracoes'},
 ir:function(k){if(k&&A.tela()==='etapa'&&inicioDe(k)){alinha(k);save();return}state.view='inspection';state.itab='roteiro';state.activeCard=k||null;state.activeSection=null;save();renderInspection();if(k)alinha(k);else window.scrollTo(0,0)},
 relatorio:function(){state.ctab='report';save();renderClosing();window.scrollTo(0,0)},infracoes:function(){state.view='inspection';state.itab='anexo2';save();renderInspection();window.scrollTo(0,0)},
 raiz:function(){return document.getElementById('inspectionContent')},
 itens:function(k){return X.itens(k).map(function(x){return {id:x.id,t:semN(x.title),h:(k===1?X.primeiro:X.normal)(x)}})},
 redesenha:function(){state.view==='closing'?renderCTab():renderITab()},titulo:function(q){return $('.qtext',q)},citas:'.med-ref',
 salvo:function(){return ($('#saveStatus')||{}).textContent||''},
 nome:function(){return state.meta.fantasy||state.meta.company||''},cnpj:function(){return state.meta.cnpj||''}
};

/* ---------- etapa inteira, na ordem do roteiro ---------- */
function indiceDe(k){return A.etapas().findIndex(function(e){return e.k===k})}
function fim(){return '<section class="p2-fim" data-p2-fim><p><b data-p2-fimt></b> <span data-p2-falta></span></p><div><button type="button" class="p2-b" data-p2="falta">Ver o que falta</button><button type="button" class="p2-b pri p2-seg" data-p2-segue="1"></button></div></section>'}
var querTema='',querQ=null,querK=0;
if(D){
 card=function(){var k=Number(active);if(SEMTEMA.indexOf(k)>=0)return X.original();
  return X.descritores().map(function(x){return '<section class="panel drg-item-screen p2-tema" data-p2-tema="'+esc2(x.id)+'" data-p2-tit="'+esc2(semN(x.title))+'" data-p2-chip="'+esc2(x.title)+'"><div class="p2-h" role="heading" aria-level="2">'+esc2(semN(x.title))+'</div>'+X.preparar(x.html)+'</section>'}).join('')}
}else{
 /* a tela de abertura da etapa pode trazer quadros próprios (ex.: enquadramento da importação, etapa 8), postos por funções que
    embrulham roteiroView depois desta: a folha fica sempre por fora delas e leva os quadros para antes do primeiro item */
 var rv0=roteiroView,porFora=rv0,dentro=false,folhaV=function(){var k=Number(state.activeCard||0);if(dentro)return rv0.apply(this,arguments);if(!(k>=1&&k<=8))return porFora===folhaV?rv0.apply(this,arguments):abertura();
  if(state.activeSection){querTema=state.activeSection;state.activeSection=null}
  return quadrosDe()+X.itens(k).map(function(x){return (k===1?X.primeiro:X.normal)(x).replace('<div class="section dist-section-screen">','<div class="section dist-section-screen p2-tema" data-p2-tema="'+esc2(x.id)+'" data-p2-tit="'+esc2(semN(x.title))+'">')}).join('')};
 var abertura=function(){var antes=dentro;dentro=true;try{return porFora()}finally{dentro=antes}};
 var quadrosDe=function(){var t=document.createElement('template');t.innerHTML=abertura();return [].filter.call(t.content.children,function(e){return !e.classList.contains('dist-card-head')&&!e.classList.contains('dist-section-screen')&&!e.querySelector('.dist-subitem-menu')}).map(function(e){e.classList.add('p2-quadro');return e.outerHTML}).join('')};
 var garante=function(){if(roteiroView!==folhaV){porFora=roteiroView;roteiroView=folhaV}};garante()
}
/* temas da etapa aberta: um por item; nas três seções da Drogaria que já eram corridas, pelos títulos */
function temasEm(raiz){var l=$$('.p2-tema',raiz);if(l.length)return l.map(function(e){return {id:e.dataset.p2Tema,t:e.dataset.p2Tit,el:e}});
 var p=$('.sd-panel,.fb-panel,.panel',raiz)||raiz,r=[],v={};
 $$('details.ui-subsection>summary,h3',p).forEach(function(h){var d=h.closest('details');if(h.tagName==='H3'&&d&&d.classList.contains('ui-subsection')&&semN(h.textContent)===semN(d.firstElementChild.textContent))return;if(h.closest('details:not(.ui-subsection)')||h.closest('.sm-box'))return;
  var t=semN(h.textContent);if(!t||v[t])return;v[t]=1;h.dataset.p2Cab='1';r.push({id:'t:'+t,t:t,el:h.tagName==='SUMMARY'?d:h})});
 if(!r.length)r.push({id:'t:0',t:'Início',el:p});return r}
var temas=[],atual=0,abertas={};
function perguntasEm(e){return $$('.q',e).filter(function(q){return !q.parentElement.closest('.q')&&$('[aria-pressed]:not(.cmp-pbtn)',q)&&A.titulo(q)})}
function resposta(q){var b=$$('[aria-pressed="true"]:not(.cmp-pbtn)',q)[0];return b?limpa(b.textContent):''}
function porTema(raiz,ts){var qs=perguntasEm(raiz),r=ts.map(function(){return []});qs.forEach(function(q){var i=-1;ts.forEach(function(t,j){if(t.el.contains(q)||t.el.compareDocumentPosition(q)&4&&!t.el.classList.contains('p2-tema'))i=j});if(i<0)i=0;if(r[i])r[i].push(q)});return r}

/* ---------- complementos que o app põe “no item aberto”: aqui, em cada tema ---------- */
var virt=null;
var P=window.__p2={
 cada:function(fn){var l=$$('.p2-tema');if(!l.length)return fn();l.forEach(function(t){virt=t;try{fn()}finally{virt=null}})},
 tela:function(sel){return virt||temaAtual('p2-tema')||$(sel)},
 chip:function(){var t=virt||temaAtual('p2-tema');return t?{dataset:{distSection:t.dataset.p2Tema,drgItem:t.dataset.p2Tema},textContent:t.dataset.p2Tit}:null},
 titulo:function(){return A.tela()==='etapa'&&temas[atual]?temas[atual].t:''},
 ativo:function(){return A.tela()==='etapa'},
 /* “Para saber mais” da Drogaria: uma caixa por tema, com o nome da etapa do próprio tema */
 saber:function(){if(A.tela()!=='etapa')return false;$$('.p2-bloco').forEach(saberDe);return true}
};
function temaAtual(c){var t=temas[atual];return t&&t.el.classList.contains(c)?t.el:null}
function saberDe(b){if(!D||!window.SaberMais)return;var aba=$('button[data-card="'+b.dataset.p2K+'"]'),l=$$('.p2-tema',b);
 if(!l.length){var pn=$('.sd-panel,.fb-panel',b);if(!pn||pn.dataset.p2Sm||pn.querySelector(':scope>.sm-box'))return;pn.dataset.p2Sm='1';var h0=SaberMais.html('drog',[aba&&aba.textContent,(pn.querySelector('h2,h3')||{}).textContent].filter(Boolean).join(' '));if(h0)pn.insertAdjacentHTML('afterbegin',h0);return}
 l.forEach(function(t,i){if(t.dataset.p2Sm||t.querySelector(':scope>.sm-box'))return;t.dataset.p2Sm='1';var hh=t.querySelector('h2,h3'),h=SaberMais.html('drog',[aba&&aba.textContent,(i+1)+' · '+t.dataset.p2Chip,hh&&hh.textContent].filter(Boolean).join(' '));if(h)t.querySelector('.p2-h').insertAdjacentHTML('afterend',h)})}
var prv=window.UvsPreviaAdaptadores&&UvsPreviaAdaptadores[APP];
/* a prévia “Como sai no relatório” é refeita só nos temas perto da vista; os outros são atualizados quando se chega a eles */
function chavePrv(t){return t.el.classList.contains('p2-tema')?(D?'item:':'sec:')+t.el.dataset.p2Tema:'secao:'+t.k}
if(prv){prv.itens=function(){if(A.tela()!=='etapa')return [];var v={},H=innerHeight;return temas.filter(function(t){var r=t.el.getBoundingClientRect(),ch=chavePrv(t)+t.k;if(v[ch]||r.bottom<-H||r.top>2*H)return false;return v[ch]=1}).map(function(t){var pl=!t.el.classList.contains('p2-tema'),b=pl&&t.el.closest('.p2-bloco');return {chave:chavePrv(t),titulo:pl?nomeEtapa(t.k):t.t,alvo:pl?$('.sd-panel,.fb-panel,.panel',b)||t.el:t.el}})};
 prv.item=function(){return prv.itens()[0]||null};
 prv.chaveDe=function(t){if(!t||!t.closest)return null;var e=t.closest('.p2-tema');if(e)return (D?'item:':'sec:')+e.dataset.p2Tema;var b=t.closest('.p2-bloco');return b?'secao:'+b.dataset.p2K:null}}
function nomeEtapa(k){var e=A.etapas().filter(function(x){return x.k===k})[0];return e?e.t:''}

/* ---------- barra de temas ---------- */
var ic=function(d){return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'};
var nav=document.createElement('nav');nav.id='p2-nav';nav.className='p2-nav';nav.hidden=true;nav.setAttribute('aria-label','Etapas e temas do roteiro');
nav.innerHTML='<button type="button" class="p2-etapa" data-p2="sumario" aria-haspopup="dialog">'+ic('<path d="M4 6h16M4 12h16M4 18h10"/>')+'<span><small></small><b></b></span><em></em></button><div class="p2-temas" role="group" aria-label="Temas desta etapa"></div>';
var ref=$('.ui-chrome')||$('.dist-topnav')||$('header');ref.insertAdjacentElement('afterend',nav);
function locais(k){return temas.filter(function(t){return t.k===k})}
function conta(k){var b=B[k],n=0,ok=0;if(b&&b.__g)b.__g.forEach(function(g){n+=g.length;ok+=g.filter(resposta).length});return {n:n,ok:ok}}
function reagrupa(b){b.__t=temasEm(b).map(function(t){t.k=+b.dataset.p2K;return t});b.__g=porTema(b,b.__t)}
function pintaNav(){var on=A.tela()==='etapa'&&!!B[vista];nav.hidden=!on;document.body.classList.toggle('p2-on',on);document.documentElement.classList.toggle('p2-corre',on);if(!on)return;
 var es=A.etapas(),i=indiceDe(vista),b=B[vista],g=b.__g,tot=0,ok=0;
 var cx=$('.p2-temas',nav),html=b.__t.map(function(t,j){var n=g[j].length,r=g[j].filter(resposta).length;tot+=n;ok+=r;return '<button type="button" data-p2-ir="'+esc2(t.id)+'"'+(D?'':' data-dist-chip="'+esc2(t.id)+'"')+'>'+(n&&r===n?'<i aria-label="completo">✓</i>':'')+esc2(t.t)+(n&&r<n?'<small>'+r+'/'+n+'</small>':'')+'</button>'}).join('');
 if(cx.__h!==html){var troca=cx.__k!==vista,sl=cx.scrollLeft;cx.__h=html;cx.__k=vista;cx.innerHTML=html;cx.scrollLeft=troca?0:sl}
 $('.p2-etapa small',nav).textContent='Etapa '+(i+1)+' de '+es.length;$('.p2-etapa b',nav).textContent=(es[i]||{}).t||'';$('.p2-etapa em',nav).textContent=tot?ok+'/'+tot:'';
 marcaChip(true);guarda()}
/* cabeçalho e fim de cada bloco: numeração e contagem mudam conforme o escopo e as respostas */
function pintaBlocos(){var es=A.etapas();$$('.p2-bloco',raiz()).forEach(function(b){var k=+b.dataset.p2K,i=es.findIndex(function(e){return e.k===k}),n=es[i+1],c=conta(k),q=function(s,t){var e=$(s,b);if(e&&e.textContent!==t)e.textContent=t};
  q('[data-p2-cabn]','Etapa '+(i+1)+' de '+es.length);q('[data-p2-fimt]','Fim da etapa '+(i+1)+' de '+es.length);
  q('[data-p2-falta]',c.n?(c.ok===c.n?'· todas as '+c.n+' perguntas respondidas':'· '+(c.n-c.ok)+' de '+c.n+' sem resposta'):'');
  q('[data-p2-segue]',n?'Etapa '+(i+2)+': '+n.t+' ↓':'Conferir e gerar o relatório →')})}
function alt(){var c=$('.ui-chrome');if(c)return c.offsetHeight;var h=$('header.top'),t=$('.dist-topnav');return (h?h.offsetHeight:0)+(t?t.offsetHeight:0)}
var esc0=0,sob=false;
function cab(){var h=alt(),y=window.pageYOffset;document.documentElement.style.setProperty('--p2-alt',h+'px');var hd=$('header.top');document.documentElement.style.setProperty('--p2-h1',(hd?hd.offsetHeight:0)+'px');
 if(A.tela()!=='etapa'){sob=false}else if(y<h){sob=false}else if(y>esc0+6)sob=true;else if(y<esc0-24)sob=false;
 if(Math.abs(y-esc0)>6)esc0=y;document.body.classList.toggle('p2-sobe',sob);return (sob?0:h)+nav.offsetHeight}
function topo(){return (sob?0:alt())+nav.offsetHeight}
/* o primeiro tema de uma etapa começa no título da etapa */
function comeco(i){var t=temas[i],b=i&&temas[i-1].k!==t.k&&inicioDe(t.k);return (b||t.el).getBoundingClientRect().top}
function marca(forca){if(!temas.length||nav.hidden||!innerHeight||!raiz().offsetWidth)return; /* ao sair do roteiro o quadro perde o tamanho: não é leitura */
 var lim=topo()+70,n=0;for(var i=0;i<temas.length;i++)if(comeco(i)<=lim)n=i;
 if(innerHeight+pageYOffset>=document.documentElement.scrollHeight-4&&pageYOffset>0)for(i=temas.length-1;i>n;i--)if(temas[i].el.getBoundingClientRect().top<innerHeight*.6){n=i;break}
 var t=temas[n];if(trava!==null&&Math.abs(pageYOffset-trava)>120)trava=null;
 if(n===atual&&!forca&&t.k===vista){if(trava===null)foco(vista);return}
 atual=n;var outra=t.k!==vista;vista=t.k;if(trava===null)foco(vista);if(outra){pintaNav();dock();agenda()}else marcaChip(forca);
 clearTimeout(tp);tp=setTimeout(function(){try{window.UvsPrevia&&UvsPrevia.pinta()}catch(e){}},250)}
var tp=0;
function marcaChip(forca){var t=temas[atual],id=t&&t.id;$$('.p2-temas button',nav).forEach(function(b){var on=b.dataset.p2Ir===id;if(b.classList.contains('on')===on&&!forca)return;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'step':'false');if(on){var c=b.parentElement;c.scrollTo({left:b.offsetLeft-c.offsetLeft-(c.clientWidth-b.offsetWidth)/2,behavior:forca?'instant':'smooth'})}})}
/* o que está na tela não sai do lugar quando algo acima dele muda de tamanho (etapa anterior montada, orientação
   que entra depois). Safari não faz isso sozinho; nos outros a ancoragem nativa fica desligada para não somar. */
var anc=null;
/* destino de um salto (etapa, tema, pergunta): vale como referência até a pessoa rolar ou tocar, porque as etapas de cima
   ainda podem estar entrando */
var fixo=null;['wheel','touchmove','pointerdown','keydown','click'].forEach(function(n){addEventListener(n,function(){fixo=null},{passive:true,capture:true})});
function ancora(el){if(nav.hidden){anc=null;return}if(fixo&&(!fixo.e.isConnected||performance.now()-fixo.t>8000))fixo=null;var e=el||fixo&&fixo.e||null;if(!e){var t=temas[atual];if(!t||!t.el.isConnected){anc=null;return}var lim=topo()-2,c=[t.el].concat($$('.p2-h,.q,.box,.uvs-previa',t.el)),p=temas[atual+1];if(p)c.push(p.el);e=c.filter(function(x){var r=x.getBoundingClientRect();return r.height&&r.top>=lim})[0]||t.el}
 anc={e:e,y:e.getBoundingClientRect().top,s:pageYOffset}}
function noDestino(){return fixo&&fixo.e.isConnected&&performance.now()-fixo.t<8000&&fixo.e!==raiz().firstElementChild&&pageYOffset>0}
function corrige(){if(noDestino()&&Math.abs(fixo.e.getBoundingClientRect().top-topo()-(fixo.f||8))>2){leva(fixo.e,fixo.f,fixo.t);return true}if(!anc||!anc.e.isConnected||nav.hidden)return false;var d=anc.e.getBoundingClientRect().top-(anc.y-(pageYOffset-anc.s));if(Math.abs(d)>1){var y=pageYOffset;window.scrollBy({top:d,behavior:'instant'});anc.s+=pageYOffset-y;esc0=pageYOffset;if(fixo)fixo.y=pageYOffset}return true}
var ro=window.ResizeObserver?new ResizeObserver(function(){if(!montando)corrige()}):null;
var rq=0,parado=0,dedo=false;addEventListener('scroll',function(){parado=performance.now();if(rq)return;rq=requestAnimationFrame(function(){rq=0;if(fixo&&Math.abs(pageYOffset-fixo.y)>200)fixo=null; /* outra rotina levou a tela a outro lugar */
 cab();marca();ancora();agenda()})},{passive:true});addEventListener('resize',function(){cab();marca(true);ancora()});
addEventListener('touchstart',function(){dedo=true},{passive:true,capture:true});['touchend','touchcancel'].forEach(function(n){addEventListener(n,function(e){dedo=!!(e.touches&&e.touches.length);parado=performance.now()},{passive:true,capture:true})});
function leva(el,folga,desde){cab();var y=el.getBoundingClientRect().top+pageYOffset,desce=y>pageYOffset;sob=desce&&y>alt();document.body.classList.toggle('p2-sobe',sob);var alvo=Math.max(0,y-topo()-(folga||8));esc0=alvo;window.scrollTo({top:alvo,behavior:'instant'});esc0=pageYOffset;trava=null;marca();fixo={e:el,f:folga,t:desde||performance.now(),y:pageYOffset};ancora(el)}
function irTema(i){if(temas[i])leva(i&&temas[i-1].k===temas[i].k?temas[i].el:inicioDe(temas[i].k)||temas[i].el)}
function inicioDe(k){return B[k]&&B[k].isConnected?B[k]:null}
function tq(q){var c=A.titulo(q).cloneNode(true);$$('.q-na-auto,small,button',c).forEach(function(x){x.remove()});return limpa(c.textContent)}
function norm2(s){return limpa(s).toLowerCase()}
function chega(){var ok=false,b=B[querK]||B[A.atual()];if(b&&(querTema||querQ)){if(querQ){var alvo=/^#/.test(querQ)?$('[data-question="'+CSS.escape(querQ.slice(1))+'"]',b)||$('[data-question="'+CSS.escape(querQ.slice(1))+'"]'):perguntasEm(b).filter(function(q){return norm2(tq(q))===norm2(querQ)})[0];if(alvo){leva(alvo,14);trava=pageYOffset;foco(+alvo.closest('.p2-bloco').dataset.p2K);alvo.classList.add('p2-alvo');setTimeout(function(){alvo.classList.remove('p2-alvo')},2600);ok=true}}
  if(!ok&&querTema){var i=temas.findIndex(function(t){return t.id===querTema&&(!querK||t.k===querK)});if(i>=0){irTema(i);ok=true}}}querTema='';querQ=null;querK=0;return ok}
function vai(k,tema,q){fechaP();if(!inicioDe(k)||A.tela()!=='etapa')A.ir(k);querTema=tema||'';querQ=q||null;querK=k;if(!chega())alinha(k)}
function alinha(k){var b=inicioDe(k);if(!b)return;foco(k);vista=k;if(b===raiz().firstElementChild){sob=false;esc0=0;window.scrollTo({top:0,behavior:'instant'});cab();trava=null;marca(true);fixo={e:b,t:performance.now(),y:pageYOffset};ancora(b)}else leva(b)}

/* ---------- folha: uma etapa por bloco, na ordem do roteiro ---------- */
var B={},SG={},vista=0,montando=0,trava=null,CID=D?'content':'inspectionContent';
function raiz(){return document.getElementById(CID)}
function ordem(){return A.etapas().map(function(e){return e.k})}
/* seção aberta para o app = a da pergunta tocada; sem toque, a que está na tela */
function foco(k){if(!k||A.atual()===k||A.tela()!=='etapa')return;if(D){active=k;if(!montando){$$('#sectionNav [data-card]').forEach(function(b){if(+b.dataset.card===k)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});var h=document.getElementById('sectionHeading'),c=catalog.cards.find(function(c){return c.id===k});if(h&&c)h.textContent=c.titulo}}else state.activeCard=k}
['pointerdown','mousedown','focusin','keydown','click','input','change'].forEach(function(n){window.addEventListener(n,function(e){var t=e.target,b=t&&t.closest&&t.closest('.p2-bloco');if(!b||montando)return;foco(+b.dataset.p2K);trava=pageYOffset;if(n==='click'||n==='pointerdown')ancora(t.closest('button,summary,label,input,select,textarea,a')||t);if(n==='click'||n==='input'||n==='change'){var tm=t.closest('.p2-tema');ultimoTema=tm?{k:+b.dataset.p2K,id:tm.dataset.p2Tema}:null;mexeu(+b.dataset.p2K)}},true)});
function comFoco(k,fn){var a=A.atual();if(D)active=k;else state.activeCard=k;try{return fn()}finally{if(D)active=a;else state.activeCard=a}}
/* o que está recolhido ou aberto não conta como mudança */
function semAberto(h){return h.replace(/ open(?:="")?(?=[ >])/g,'')}
function assina(k){if(!D)garante();return comFoco(k,function(){return D?[['',semAberto(card())]]:[['',quadrosDe()]].concat(X.itens(k).map(function(x){return [x.id,semAberto((k===1?X.primeiro:X.normal)(x))]}))})}
/* o app desenha a etapa k no palco; devolve o bloco pronto ou null se ele abriu outra tela */
function desenha(k,fn){var real=raiz(),p=real.cloneNode(false),ant=A.atual(),b=null;real.id=CID+'-folha';p.classList.add('p2-palco');real.parentNode.insertBefore(p,real);
 if(D)active=k;else state.activeCard=k;montando++;
 try{fn();if(A.tela()==='etapa'&&A.atual()===k){if(ant){if(D)active=ant;else state.activeCard=ant}
  b=document.createElement('div');b.className='p2-bloco';b.dataset.p2K=k;b.innerHTML='<div class="p2-cabe" role="heading" aria-level="2"><small data-p2-cabn></small><span>'+esc2(nomeEtapa(k))+'</span></div>';while(p.firstChild)b.appendChild(p.firstChild)}}
 finally{montando--;real.id=CID;p.remove()}
 if(!b)return null;
 if(D)$$('details.ui-subsection',b).forEach(function(d){var c=d.dataset.uiFold||limpa(d.textContent).slice(0,40);if(!abertas[c]){abertas[c]=1;d.open=true}});
 var t=$('.ui-tools',b);if(t)t.insertAdjacentHTML('beforebegin',fim());else b.insertAdjacentHTML('beforeend',fim());
 saberDe(b);$$('.p2-tema',b).forEach(function(t){$$('h3,h4,.ui-subsection>summary',t).some(function(h){if(h.closest('.sm-box,dialog'))return false;if(semN(h.textContent).toLowerCase()===t.dataset.p2Tit.toLowerCase())h.classList.add('p2-dup');return true})});
 reagrupa(b);SG[k]=assina(k);if(B[k]&&ro)ro.unobserve(B[k]);B[k]=b;if(ro)ro.observe(b);return b}
/* põe na página o trecho contínuo de etapas prontas em volta de k; as que ficarem soltas esperam a vizinha */
function compoe(k){var o=ordem(),i=o.indexOf(k),a=i,z=i;Object.keys(B).forEach(function(x){if(o.indexOf(+x)<0)delete B[x]});while(a>0&&B[o[a-1]])a--;while(z<o.length-1&&B[o[z+1]])z++;
 var quer=o.slice(a,z+1).map(function(x){return B[x]}),r=raiz();[].slice.call(r.childNodes).forEach(function(n){if(quer.indexOf(n)<0)r.removeChild(n)});
 quer.forEach(function(b,j){if(r.children[j]!==b)r.insertBefore(b,r.children[j]||null)});
 var t0=temas[atual],id=t0&&t0.id,k0=t0&&t0.k;temas=[].concat.apply([],quer.map(function(b){return b.__t}));var n=temas.findIndex(function(t){return t.id===id&&t.k===k0});atual=n<0?Math.max(0,temas.findIndex(function(t){return t.k===k})):n}
function solta(){B={};SG={};temas=[];atual=0;vista=0;trava=null;anc=null;tocadas={};clearTimeout(tb);tb=0}
/* troca um ou mais blocos sem mexer no que está sendo lido */
function mantem(fn){var t=temas[atual],y=t&&t.el.isConnected?t.el.getBoundingClientRect().top:null,q=anc&&anc.e.isConnected&&anc.e.closest('.q'),g=q&&lugar(q),qy=q?q.getBoundingClientRect().top:null;fn();
 if(anc&&anc.e.isConnected)corrige();else{var e=g&&achaLugar(g),y0=qy;if(!e){e=t&&(temas.filter(function(x){return x.k===t.k&&x.id===t.id})[0]||{}).el;y0=y}
  if(e&&y0!==null){var d=e.getBoundingClientRect().top-y0;if(Math.abs(d)>1)window.scrollBy({top:d,behavior:'instant'})}anc=null}
 /* a lista de temas mudou: o tema da vez passa a ter outra posição, e a referência de leitura continua a mesma */
 if(t){var i=temas.findIndex(function(x){return x.k===t.k&&x.id===t.id});if(i>=0)atual=i}
 if(noDestino())return leva(fixo.e,fixo.f,fixo.t);
 esc0=pageYOffset;ancora(anc&&anc.e.isConnected?anc.e:null)}
/* a mesma pergunta depois do redesenho: pelo identificador ou pela ordem dentro do tema */
function lugar(q){var b=q.closest('.p2-bloco'),t=q.closest('.p2-tema')||b;return b&&{k:b.dataset.p2K,id:q.dataset.question,t:t.dataset.p2Tema||'',n:$$('.q',t).indexOf(q)}}
function achaLugar(g){var b=B[g.k];if(!b)return null;if(g.id)return $('[data-question="'+CSS.escape(g.id)+'"]',b);var t=g.t?$('.p2-tema[data-p2-tema="'+CSS.escape(g.t)+'"]',b):b;return t&&$$('.q',t)[g.n]||null}

/* ---------- montagem das vizinhas e conferência do que mudou ---------- */
var tb=0,tocadas={},base=null;
function quieto(){return !dedo&&performance.now()-parado>220}
function digitando(){var a=document.activeElement;return !!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&!/^(checkbox|radio|button)$/.test(a.type||''))}
function proxima(){var o=ordem(),i=o.indexOf(vista),a=i,z=i;if(i<0)return null;while(a>0&&B[o[a-1]])a--;while(z<o.length-1&&B[o[z+1]])z++;var baixo=o[z+1],cima=o[a-1];if(baixo&&(!cima||z-i<=i-a+1))return {k:baixo};return cima?{k:cima,cima:true}:null}
function agenda(ms){if(tb||A.tela()!=='etapa')return;tb=setTimeout(trabalha,ms||80)}
function trabalha(){tb=0;if(A.tela()!=='etapa'||!B[vista]||document.hidden)return;var f=proxima(),q=quieto(),perto=raiz().getBoundingClientRect().bottom<innerHeight*3;
 if(f){if(f.cima?q&&!digitando():q||perto){monta(f.k);agenda(40)}else agenda(160);return}
 if(!q||digitando()){if(Object.keys(tocadas).length)agenda(400);return}
 var l=Object.keys(tocadas);if(!l.length)return;confere();agenda(60)}
function monta(k){mantem(function(){if(desenha(k,function(){base()})){compoe(vista);pintaBlocos();complementos()}});dock()}
function complementos(){try{window.__p2evid&&__p2evid();window.__p2comp&&__p2comp()}catch(e){}}
function mexeu(k){var o=ordem();o.forEach(function(x){if(x!==k&&!tocadas[x])tocadas[x]=1});tocadas[k]=2;agenda(700)}
/* uma etapa por vez: se a resposta dada em outra mudou o que ela mostra, é redesenhada */
function confere(){var o=ordem(),mudou=Object.keys(B).some(function(x){return o.indexOf(+x)<0});if(mudou){mantem(function(){compoe(vista)});pintaNav();pintaBlocos()}
 var k=+Object.keys(tocadas)[0],m=tocadas[k];delete tocadas[k];if(!B[k]||o.indexOf(k)<0)return;var n=assina(k),v=SG[k],dif=n.length!==v.length||n.some(function(x,i){return x[0]!==v[i][0]||x[1]!==v[i][1]});if(!dif)return;
 if(m===2&&D){SG[k]=n;return}
 if(m===2){/* Atacadista: o tema tocado já está certo na tela; os outros da mesma etapa podem depender dele */
  var dono=ultimoTema&&ultimoTema.k===k?ultimoTema.id:null,mesmos=n.length===v.length&&n.every(function(x,i){return x[0]===v[i][0]&&(x[1]===v[i][1]||x[0]===dono)});if(mesmos){SG[k]=n;return}}
 refaz(k,m,n,v)}
function refaz(k,m,n,v){if(P.aoRefazer)P.aoRefazer(k,m,n,v);P.refeitas=(P.refeitas||0)+1;mantem(function(){if(desenha(k,function(){base()})){compoe(vista);pintaBlocos();complementos()}});pintaNav();dock()}
var ultimoTema=null;

/* ---------- depois de cada desenho do app ---------- */
function depois(){if(!raiz())return;if(A.tela()==='etapa'){pintaBlocos();complementos()}else temas=[];pintaNav();cab();marca(true);dock();fecha()}
function comFolha(orig){base=orig;return function(){var s=this,a=arguments;if(!D)garante();if(montando)return orig.apply(s,a);var r;
 if(A.tela()!=='etapa'){solta();r=orig.apply(s,a);depois();return r}
 var k=A.atual(),ja=inicioDe(k),b=null;
 if(!D&&state.activeSection){querTema=state.activeSection;querK=k;state.activeSection=null}
 var faz=function(){b=desenha(k,function(){r=orig.apply(s,a)});if(b){if(!ja)vista=k;compoe(ja?vista:k);pintaBlocos();complementos()}};
 if(ja)mantem(faz);else faz();
 if(!b){solta();r=orig.apply(s,a);depois();return r}
 depois();mexeu(k);if(!ja)alinha(k);if(querTema||querQ)setTimeout(chega,0);agenda();return r}}
if(D){render=comFolha(render);
 /* ir a uma etapa que já está na folha é só rolar até ela */
 var cv=changeView;changeView=function(t,c){c=Number(c)||0;if(t==='roteiro'&&c&&tab==='roteiro'&&active&&inicioDe(c)){save();alinha(c);return}var r=cv(t,c);if(A.tela()==='etapa')alinha(A.atual());return r};
 /* “Limpar” lê os campos da tela: a folha tem todas as etapas, então só a que está sendo lida fica visível para ele */
 var uc=window.UvisCardClear;if(uc)window.UvisCardClear=function(){if(A.tela()!=='etapa')return uc.apply(this,arguments);foco(vista);var r=raiz(),b=B[vista];r.id=CID+'-folha';b.id=CID;try{return nomeando(uc,this,arguments)}finally{b.removeAttribute('id');r.id=CID}};
 document.addEventListener('click',function(e){var l=e.target.closest&&e.target.closest('[data-locate]');if(l){querQ='#'+l.dataset.locate;querK=0;setTimeout(chega,60)}},true)}
else{var dd0=distDock;distDock=function(){dd0.apply(this,arguments);dock()};renderITab=comFolha(renderITab);var dc=distClear;distClear=function(){if(A.tela()!=='etapa')return dc.apply(this,arguments);foco(vista);return nomeando(dc,this,arguments)};var ct=renderCTab;renderCTab=function(){var r=ct.apply(this,arguments);depois();return r};var rc=renderClosing;renderClosing=function(){var r=rc.apply(this,arguments);depois();return r}}

/* a pergunta de confirmação diz qual etapa será limpa */
function nomeando(fn,s,a){var cf=window.confirm;window.confirm=function(m){return cf.call(window,'Etapa “'+nomeEtapa(vista)+'”. '+m)};try{return fn.apply(s,a)}finally{window.confirm=cf}}

/* ---------- barra inferior: ← → andam por tema; botão do assistente ---------- */
function dock(){if(montando)return;var b=document.getElementById(D?'back':'dockBack'),n=document.getElementById(D?'next':'dockNext');if(!b||!n)return;
 if(!document.getElementById('p2-lupa')){var l=document.createElement('button');l.type='button';l.id='p2-lupa';l.dataset.p2='assistente';l.className=D?'ui-all':'btn';l.setAttribute('aria-label','Assistente: buscar no roteiro, no glossário e nas infrações');l.title='Assistente';l.innerHTML=ic('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3M8.5 11h5M11 8.500v5"/>');n.parentElement.insertBefore(l,n);n.parentElement.classList.add('p2-dock')}
 if(A.tela()!=='etapa')return;
 b.disabled=false;n.disabled=false;b.title='Tema anterior';b.setAttribute('aria-label','Tema anterior');n.title='Próximo tema';n.setAttribute('aria-label','Próximo tema');
 b.onclick=function(){var t=temas[atual];if(!t)return;var o=ordem(),i=o.indexOf(t.k);if(t.el.getBoundingClientRect().top<-40)irTema(atual);else if(atual>0)irTema(atual-1);else if(i>0)A.ir(o[i-1]);else A.ir(0)};
 n.onclick=function(){segue(atual)}}
function segue(i){var o=ordem(),t=temas[i];if(!t)return;var p=o[o.indexOf(t.k)+1];if(i<temas.length-1)irTema(i+1);else if(p)A.ir(p);else A.relatorio()}

/* no Atacadista a resposta não redesenha a etapa: as contagens acompanham o toque */
function reconta(){if(A.tela()!=='etapa'||!temas.length||!temas[0].el.isConnected)return;var b=B[A.atual()];if(b){b.__g=porTema(b,b.__t);b.__t.forEach(function(t,i){var s=$('.dist-section-title small',t.el);if(!s||!/^\d+\/\d+/.test(s.textContent))return;var n=b.__g[i].length,r=b.__g[i].map(resposta).filter(Boolean),nc=r.filter(function(x){return /^não$/i.test(x)}).length,resto=s.textContent.replace(/^\d+\/\d+(?: · \d+ NC)?/,''),novo=r.length+'/'+n+(nc?' · '+nc+' NC':'')+resto;if(s.textContent!==novo)s.textContent=novo})}pintaNav();pintaBlocos()}
['click','change'].forEach(function(n){document.addEventListener(n,function(e){if(e.target.closest&&e.target.closest('.q'))setTimeout(reconta,60)})});
addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.q'))setTimeout(reconta,120)},true);

/* ---------- leitura do roteiro inteiro (sumário, assistente, pendências) ---------- */
function varre(){return A.etapas().map(function(e){var raiz=document.createElement('template'),its=A.itens(e.k),ts;
  if(its){raiz.innerHTML=its.map(function(x){return '<div class="p2-tema" data-p2-tema="'+esc2(x.id)+'" data-p2-tit="'+esc2(x.t)+'">'+x.h+'</div>'}).join('')}else raiz.innerHTML='<div>'+A.inteiro(e.k)+'</div>';
  var c=document.createElement('div');c.appendChild(raiz.content);ts=temasEm(c);var g=porTema(c,ts);
  return {k:e.k,t:e.t,temas:ts.map(function(t,i){return {id:t.id,t:t.t,x:t.el.classList.contains('p2-tema')?limpa(t.el.textContent).slice(0,4000):'',q:g[i].map(function(q){var tt=tq(q),dt=$$('details,.drg-hint,.dist-hint,.legal,.muted',q).map(function(d){return limpa(d.textContent)}).join(' ');return {t:tt,r:resposta(q),x:dt,c:$$(A.citas,q).map(function(b){return b.outerHTML}).join(' ')}})}})}})}
function guarda(){if(!vista)return;try{localStorage.setItem('uvis-onde-'+APP,JSON.stringify({k:vista,tema:(temas[atual]||{}).id||'',t:(temas[atual]||{}).t||'',e:nomeEtapa(vista),em:Date.now()}))}catch(e){}}
var tg=0;addEventListener('scroll',function(){clearTimeout(tg);tg=setTimeout(function(){if(A.tela()==='etapa')guarda()},600)},{passive:true});

/* ---------- painel: sumário · assistente · o que falta ---------- */
var pn=null,aba='',volta=null;
function fechaP(){if(!pn)return;pn.remove();pn=null;document.body.classList.remove('p2-painel');if(volta&&volta.isConnected)volta.focus({preventScroll:true})}
function abreP(a){volta=pn?volta:document.activeElement;aba=a;if(!pn){pn=document.createElement('div');pn.id='p2-painel';pn.innerHTML='<div class="p2-fundo" data-p2="fechar"></div><section role="dialog" aria-modal="true" aria-label="Painel do roteiro"><header><div class="p2-abas"><button type="button" data-p2="sumario">Etapas</button><button type="button" data-p2="assistente">Assistente</button><button type="button" data-p2="falta">O que falta</button></div><button type="button" class="p2-x" data-p2="fechar" aria-label="Fechar">×</button></header><div class="p2-corpo"></div></section>';document.body.appendChild(pn);document.body.classList.add('p2-painel')}
 $$('.p2-abas button',pn).forEach(function(b){b.setAttribute('aria-current',b.dataset.p2===a?'page':'false')});var c=$('.p2-corpo',pn);c.scrollTop=0;if(a==='sumario')sumario(c);else if(a==='falta')falta(c);else assist(c)}
function sumario(c){var v=varre(),k=vista||A.atual(),aq=temas[atual]||{};c.innerHTML='<ol class="p2-sum">'+v.map(function(e,i){var n=0,r=0;e.temas.forEach(function(t){n+=t.q.length;r+=t.q.filter(function(q){return q.r}).length});
  return '<li><details'+(e.k===k?' open':'')+'><summary><span class="p2-n">'+(i+1)+'</span><b>'+esc2(e.t)+'</b><em>'+(n?r+'/'+n:'dados')+'</em></summary><div>'+e.temas.map(function(t,j){var m=t.q.length,s=t.q.filter(function(q){return q.r}).length;return '<button type="button" data-p2-vai="'+e.k+'" data-tema="'+esc2(t.id)+'"'+(e.k===k&&t.id===aq.id?' class="on"':'')+'>'+esc2(t.t)+'<em>'+(m?(s===m?'✓ ':'')+s+'/'+m:'')+'</em></button>'}).join('')+'</div></details></li>'}).join('')+'</ol>'
  +'<div class="p2-atalhos"><button type="button" class="p2-b" data-p2="inicio">Tela com todas as etapas</button><button type="button" class="p2-b" data-p2="infracoes">'+(D?'Inventário de infrações':'Não conformidades (Anexo II)')+'</button><button type="button" class="p2-b" data-p2="relatorio">Relatório</button></div>'}
function pend(v){var l=[];v.forEach(function(e){e.temas.forEach(function(t){var q=t.q.filter(function(x){return !x.r});if(q.length)l.push({e:e,t:t,q:q})})});return l}
function avisos(){var l=[];try{if(D){if(!A.nome())l.push('Nome do estabelecimento não informado.');if(!A.cnpj())l.push('CNPJ não informado.');var r=DrogariaAPI.report();if((r.pending||[]).length)l.push(r.pending.length+' documento(s) pendente(s).');if((r.legalPending||[]).length)l.push(r.legalPending.length+' enquadramento(s) pendente(s).');if(!state.risk)l.push('Avaliação de risco da equipe não informada.')}else l=DistributorAPI.issues().filter(function(x){return !/perguntas aplicáveis/.test(x)})}catch(e){}return l}
function negativas(v){var n=0;v.forEach(function(e){e.temas.forEach(function(t){t.q.forEach(function(q){if(/^não$/i.test(q.r)||/^não cumpre/i.test(q.r))n++})})});return n}
function falta(c){var v=varre(),l=pend(v),a=avisos(),n=0,cont=0;v.forEach(function(e){e.temas.forEach(function(t){n+=t.q.length})});l.forEach(function(x){cont+=x.q.length});
 c.innerHTML='<p class="p2-res"><b>'+cont+'</b> de '+n+' perguntas sem resposta. O roteiro não obriga a responder todas: a lista serve para conferir antes de sair do local.</p>'
  +(a.length?'<section class="p2-g"><h3>Dados e conferência</h3><ul>'+a.map(function(x){return '<li>'+esc2(x)+'</li>'}).join('')+'</ul></section>':'')
  +l.map(function(x){return '<details class="p2-fal"><summary><span><small>'+esc2(x.e.t)+'</small>'+esc2(x.t.t)+'</span><em>'+x.q.length+'</em></summary>'+x.q.map(function(q){return '<button type="button" data-p2-vai="'+x.e.k+'" data-tema="'+esc2(x.t.id)+'" data-q="'+esc2(q.t)+'">'+esc2(q.t)+'</button>'}).join('')+'</details>'}).join('')}

/* ---------- assistente: localiza textos que já existem; não redige nem inventa ---------- */
var M=window.__p2Motor,DD=window.__p2Dados||{defs:[],dic:{}},IX=null,ult='';
function invent(){if(!D)return DATA.inventory.reduce(function(a,g){return a.concat(g.itens.map(function(i){return {id:i.id,g:g.tema,t:limpa(i.i),c:i.n}}))},[]);
 return (inventoryData||[]).map(function(i){return {id:i.id,g:i.group,t:limpa(i.text),c:i.citation}})}
function saberTudo(){var o=(window.SaberMais&&SaberMais.dados||{})[D?'drog':'dist'],r=[];if(!o)return r;(Array.isArray(o)?o:Object.keys(o).map(function(k){return [k,o[k]]})).forEach(function(p){(p[1]||[]).forEach(function(l){r.push({t:l[0],d:l[1]})})});
 if(!D){var or=window.__ORIENT_TRANSP||{};Object.keys(or).forEach(function(k){(or[k]||[]).forEach(function(o){r.push({t:'Orientação técnica — transporte',d:o.t+(o.f?' Fonte: '+o.f:'')})})})}
 var v={};return r.filter(function(x){var k=x.t+x.d;return !v[k]&&(v[k]=1)})}
function indexa(){M.dicionario(DD.dic);var v=varre(),q=[];v.forEach(function(e){e.temas.forEach(function(t){q.push({e:e,t:t});t.q.forEach(function(x){q.push({e:e,t:t,q:x})})})});var iv=invent(),sm=saberTudo();
 IX={q:q,iv:iv,sm:sm,d:DD.defs,iq:M.indice(q.map(function(x){return x.q?x.q.t+' '+x.q.t+' '+x.t.t+' '+x.q.x:(x.t.t+' '+x.t.t+' '+x.t.t+' ').repeat(2)+x.t.x})),ii:M.indice(iv.map(function(x){return x.t+' '+x.g+' '+x.c})),is:M.indice(sm.map(function(x){return x.t+' '+x.t+' '+x.d})),id:M.indice(DD.defs.map(function(x){return x.t+' '+x.t+' '+x.t+' '+x.d}))}}
function assist(c){if(D){try{inventorySelected=new Set(state.meta.infracoes_sel||[])}catch(e){}if(!inventoryData){Promise.resolve(loadInventory()).then(function(){if(pn&&aba==='assistente'){indexa();busca()}})}}
 indexa();c.innerHTML='<label class="p2-cx"><span>O que você quer encontrar?</span><input id="p2-q" type="search" autocomplete="off" enterkeyhint="search" placeholder="ex.: geladeira, vencido, receita, veículo" value="'+esc2(ult)+'"></label><div id="p2-r"></div>';var i=$('#p2-q',c);i.addEventListener('input',function(){ult=i.value;clearTimeout(i.__t);i.__t=setTimeout(busca,120)});busca();i.focus()}
var AC=null;function acento(s){if(!AC){AC={};var c={};saberTudo().map(function(x){return x.t+' '+x.d}).concat(invent().map(function(x){return x.t}),DD.defs.map(function(x){return x.t+' '+x.d}),A.etapas().map(function(e){return e.t})).join(' ').toLowerCase().split(/[^a-zà-ú]+/).forEach(function(w){if(w.length>3){var k=M.lim(w);c[k]=c[k]||{};c[k][w]=(c[k][w]||0)+1}});Object.keys(c).forEach(function(k){AC[k]=Object.keys(c[k]).sort(function(a,b){return c[k][b]-c[k][a]})[0]})}return s.split(' ').map(function(w){return AC[w]||w}).join(', ')}
function mais(l,n,f){return l.slice(0,n).map(f).join('')+(l.length>n?'<details class="p2-mais"><summary>Mais '+(l.length-n)+'</summary>'+l.slice(n).map(f).join('')+'</details>':'')}
function busca(){var r=$('#p2-r');if(!r)return;var s=limpa(ult);if(s.length<2){var t=temas[atual],sug=D?['geladeira','vencido','receita retida','responsável técnico','caixa coletora','venda remota']:['geladeira','veículo','recolhimento','controlados','cross-docking','qualificação térmica'];
  r.innerHTML='<p class="p2-res">Busca nas perguntas, orientações, “Para saber mais”, inventário e glossário deste aplicativo. Mostra o texto que já existe, com a fonte; não redige e não conclui.</p><div class="p2-sug">'+sug.map(function(x){return '<button type="button" data-p2-sug="'+x+'">'+x+'</button>'}).join('')+'</div>'+(t?'<p class="p2-res">Você está em: <b>'+esc2(t.t)+'</b>. <button type="button" class="p2-lk" data-p2-sug="'+esc2(t.t)+'">Buscar sobre este tema</button></p>':'');return}
 var q=M.busca(IX.iq,s,14),i=M.busca(IX.ii,s,12),m=M.busca(IX.is,s,5),d=M.busca(IX.id,s,6),h='';
 h+=tambem(q.ex);
 if(q.lista.length)h+='<section class="p2-g"><h3>No roteiro</h3>'+mais(q.lista,4,function(z){var x=IX.q[z.i];if(!x.q)return '<article><small>'+esc2(x.e.t)+' › tema</small><p>'+esc2(x.t.t)+'</p><div class="p2-ac"><button type="button" class="p2-b pri" data-p2-vai="'+x.e.k+'" data-tema="'+esc2(x.t.id)+'">Ir ao tema</button>'+(x.t.q.length?'<small>'+x.t.q.length+' pergunta'+(x.t.q.length>1?'s':'')+'</small>':'')+'</div></article>';return '<article><small>'+esc2(x.e.t)+' › '+esc2(x.t.t)+'</small><p>'+esc2(x.q.t)+'</p>'+(x.q.r?'<span class="p2-rs">Resposta: '+esc2(x.q.r)+'</span>':'')+'<div class="p2-ac"><button type="button" class="p2-b pri" data-p2-vai="'+x.e.k+'" data-tema="'+esc2(x.t.id)+'" data-q="'+esc2(x.q.t)+'">Ir à pergunta</button>'+x.q.c+'</div></article>'})+'</section>';
 if(m.lista.length)h+='<section class="p2-g"><h3>Para saber mais</h3>'+mais(m.lista,2,function(z){var x=IX.sm[z.i];return '<details class="p2-def"><summary>'+esc2(x.t)+'</summary><p>'+esc2(x.d)+'</p></details>'})+'</section>';
 if(d.lista.length)h+='<section class="p2-g"><h3>Glossário das normas</h3>'+mais(d.lista,2,function(z){var x=IX.d[z.i];return '<details class="p2-def"><summary>'+esc2(x.t)+'</summary><p>'+esc2(x.d)+'</p><small>'+esc2(x.n)+(x.no?', '+esc2(x.no):'')+'</small></details>'})+'</section>';
 if(i.lista.length)h+='<section class="p2-g"><h3>Inventário de infrações</h3>'+mais(i.lista,3,function(z){var x=IX.iv[z.i];return D?'<article><small>'+esc2(x.g)+'</small><label><input type="checkbox" data-inventory-pick="'+esc2(x.id)+'"'+(inventorySelected.has(x.id)?' checked':'')+'> <span>'+esc2(x.t)+'</span></label><small>'+esc2(x.c)+'</small></article>':'<article><small>'+esc2(x.g)+'</small><p>'+esc2(x.t)+'</p><small>'+esc2(x.c)+'</small><div class="p2-ac">'+botaoNC(x)+'</div></article>'})+'<p class="p2-nota">'+(D?'Marcar aqui é o mesmo que marcar na aba Infrações.':'“Incluir como NC” abre uma NC manual na aba Não conformidades, com o texto e o dispositivo; a evidência é da equipe.')+'</p></section>';
 r.innerHTML=h||'<p class="p2-res">Nada encontrado para “'+esc2(s)+'” neste roteiro. Tente outra palavra ou use a Central de Consultas para registro, CNPJ ou produto.</p>';try{window.UvisUI&&UvisUI.normalize&&UvisUI.normalize()}catch(e){}}

/* ---------- aba Infrações / Não conformidades: a busca do inventário também entende os termos do dicionário ----------
   O que a busca por trecho já encontrava continua aparecendo; a isso se somam os itens achados por palavra e sinônimo,
   do mais próximo para o mais distante. */
var IV=null,ncQ='';
function achaInfracoes(q){if(!IV){M.dicionario(DD.dic);var l=invent();IV={l:l,ix:M.indice(l.map(function(x){return x.t+' '+x.g+' '+x.c})),t:l.map(function(x){return ' '+M.lim(x.t+' '+x.c+' '+x.g)})}}
 var b=M.busca(IV.ix,q,30),n=M.lim(q.trim()),pt={};b.lista.forEach(function(z){pt[z.i]=z.v});IV.t.forEach(function(t,i){for(var k=t.indexOf(n);k>=0&&n.length>1;k=t.indexOf(n,k+1)){if(!/[a-z0-9]/.test(t[k-1])){pt[i]=(pt[i]||0)+100;break}if(n.length>4&&!pt[i])pt[i]=.01}}); /* “rato” não é “contrato” */
 return {ex:b.ex,l:Object.keys(pt).sort(function(a,b){return pt[b]-pt[a]}).map(function(i){return IV.l[i]})}}
function tambem(ex){return ex.length?'<p class="p2-ex">'+ex.map(function(x){return '“'+esc2(x.termo)+'” também é procurado como: '+esc2(acento(x.tecnico))}).join(' · ')+'</p>':''}
function noRoteiro(q){return '<button type="button" class="p2-b" data-p2-ajuda="'+esc2(q)+'">Buscar “'+esc2(q)+'” também no roteiro e no glossário</button>'}
if(D){var linhas0=inventoryRows;inventoryRows=function(){var q=limpa(inventoryQuery);if(q.length<2||!inventoryData)return linhas0();
  var r=achaInfracoes(q),l=r.l.map(function(x){return inventoryData.filter(function(y){return y.id===x.id})[0]}).filter(function(x){return x&&(!inventoryGroup||x.group===inventoryGroup)}),g=[];l.forEach(function(x){if(g.indexOf(x.group)<0)g.push(x.group)});
  return tambem(r.ex)+'<p class="p2-res" role="status">'+(l.length?l.length+(l.length>1?' infrações encontradas':' infração encontrada')+', das mais próximas para as mais distantes.':'Nenhuma infração do inventário para “'+esc2(q)+'”'+(inventoryGroup?' neste assunto':'')+'.')+'</p>'
   +g.map(function(n){var it=l.filter(function(x){return x.group===n});return '<details class="uvis-inventory" open><summary>'+esc(n)+' · '+it.length+' itens · '+it.filter(function(x){return inventorySelected.has(x.id)}).length+' selecionados</summary><div>'+it.map(function(x){return '<div class="box"><label class="check"><input type="checkbox" data-inventory-pick="'+esc(x.id)+'"'+(inventorySelected.has(x.id)?' checked':'')+'><strong>'+esc(x.text)+'</strong></label><div>'+UvisUI.textButton(x.citation)+'</div>'+(x.alert?'<small>'+esc(x.alert)+'</small>':'')+'</div>'}).join('')+'</div></details>'}).join('')+noRoteiro(q)};
 var inv0=inventory;inventory=function(){return inv0().replace('Buscar no inventário<input','Buscar por palavra ou termo do dia a dia<input placeholder="ex.: geladeira, vencido, art. 43"')}}
else{var a20=anexo2View;anexo2View=function(){var h=a20(),i=h.indexOf('</div></div>'),c='<div class="panel p2-ncb"><h3>Buscar no inventário de infrações</h3><label class="field">Palavra ou termo do dia a dia<input id="p2-ncq" type="search" autocomplete="off" placeholder="ex.: veículo, vencido, art. 12" value="'+esc2(ncQ)+'"></label><div id="p2-ncr">'+ncRes()+'</div></div>';return i<0?h+c:h.slice(0,i+12)+c+h.slice(i+12)};
 document.addEventListener('input',function(e){if(e.target.id!=='p2-ncq')return;ncQ=e.target.value;clearTimeout(ncRes.t);ncRes.t=setTimeout(function(){var r=$('#p2-ncr');if(r)r.innerHTML=ncRes()},120)})}
function incluida(x){return (state.manualNC||[]).some(function(m){return limpa(m.text)===x.t})}
function botaoNC(x){return incluida(x)?'<span class="p2-rs">Incluída como NC</span>':'<button type="button" class="p2-b" data-p2-nc="'+esc2(x.id)+'">Incluir como NC</button>'}
function ncRes(){var q=limpa(ncQ);if(q.length<2)return '<p class="mini">Mostra as infrações do inventário deste roteiro, com o fundamento. “Incluir como NC” abre uma NC manual com o texto e o dispositivo; a evidência é da equipe.</p>';var r=achaInfracoes(q);
 return tambem(r.ex)+(r.l.length?'<div class="p2-g">'+mais(r.l,6,function(x){return '<article><small>'+esc2(x.g)+'</small><p>'+esc2(x.t)+'</p><div class="p2-ac">'+botaoNC(x)+'<button class="med-ref" data-dist-cite="'+esc2(x.c)+'">'+esc2(x.c)+'</button></div></article>'})+'</div>':'<p class="p2-res">Nenhuma infração do inventário para “'+esc2(q)+'”.</p>')+noRoteiro(q)}
function incluiNC(id){var x=invent().filter(function(y){return y.id===id})[0];if(!x||incluida(x))return;state.manualNC=state.manualNC||[];state.manualNC.push({text:x.t,legal:x.c,evidence:''});save();if(pn&&aba==='assistente')busca();if(state.view==='inspection'&&state.itab==='anexo2'){var y=pageYOffset;renderITab();window.scrollTo(0,y)}}

/* ---------- fechamento: conferir, gerar, guardar (chama os botões do próprio app) ---------- */
function fecha(){if(A.tela()!=='relatorio')return;var r=D?A.raiz():document.getElementById('closingContent');if(!r||$('.p2-fecha',r)||(!D&&state.ctab!=='report'))return;
 var v=varre(),n=0,f=0;v.forEach(function(e){e.temas.forEach(function(t){n+=t.q.length;f+=t.q.filter(function(q){return !q.r}).length})});var ng=negativas(v),a=avisos();
 r.insertAdjacentHTML('afterbegin','<section class="panel p2-fecha no-print"><h2>Fechar a inspeção</h2><ol><li><b>Conferir</b><p>'+(n-f)+' de '+n+' perguntas respondidas · '+ng+' resposta'+(ng===1?'':'s')+' “Não”'+(a.length?' · '+a.length+' aviso'+(a.length>1?'s':''):'')+'</p><button type="button" class="p2-b" data-p2="falta">Ver o que falta</button> <button type="button" class="p2-b" data-p2="infracoes">'+(D?'Infrações':'Não conformidades')+'</button></li><li><b>Gerar</b><p>Mesmo relatório do aplicativo. '+(D?'As demais saídas (HTML, tabela) continuam abaixo.':'Prévia, rascunhos, plano de ação, revisão por par e fluxo SNVS continuam abaixo.')+'</p>'+(D?'<button type="button" class="p2-b pri" data-p2-usa="[data-action=word]">Baixar Word</button> <button type="button" class="p2-b" data-p2-usa="[data-action=print]">Imprimir / PDF</button>':'<button type="button" class="p2-b pri" data-p2-usa="[data-dd-prevdoc]">Baixar prévia (Word)</button> <button type="button" class="p2-b" data-p2-usa="[data-dd-prev]">Ver prévia</button>')+'</li><li><b>Guardar</b><p>Respostas e fotos ficam só neste aparelho. A cópia em arquivo é a segurança contra perda.</p><button type="button" class="p2-b" data-p2="copia">Exportar cópia com fotos</button> <button type="button" class="p2-b" data-p2="salvas">Salvar e começar outra</button></li></ol></section>')}

/* ---------- toques ---------- */
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-p2],[data-p2-ir],[data-p2-vai],[data-p2-segue],[data-p2-sug],[data-p2-usa],[data-p2-nc],[data-p2-ajuda]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();var d=t.dataset;
 if(d.p2Ir){irTema(temas.findIndex(function(x){return x.k===vista&&x.id===d.p2Ir}));return}if(d.p2Vai){vai(+d.p2Vai,d.tema,d.q);return}if(d.p2Segue){var bl=t.closest('.p2-bloco'),ult0=temas.map(function(x){return x.k}).lastIndexOf(+bl.dataset.p2K);segue(ult0);return}if(d.p2Sug){ult=d.p2Sug;var i=$('#p2-q');if(i)i.value=ult;busca();return}
 if(d.p2Nc){incluiNC(d.p2Nc);return}if(d.p2Ajuda){ult=d.p2Ajuda;abreP('assistente');return}
 if(d.p2Usa){var b=$$(d.p2Usa).filter(function(x){return !x.closest('.p2-fecha')})[0];if(b)b.click();return}
 var S=PAI&&PAI.UvisSalvas,a=d.p2;if(a==='fechar')fechaP();else if(a==='inicio'){fechaP();A.ir(0)}else if(a==='relatorio'){fechaP();A.relatorio()}else if(a==='infracoes'){fechaP();A.infracoes()}else if(a==='copia'){S&&S.exportarAtual(APP)}else if(a==='salvas'){S&&S.painel(APP)}else abreP(a)},true);
document.addEventListener('keydown',function(e){if(!pn)return;if(e.key==='Escape'&&!$('dialog[open]')){e.preventDefault();fechaP()}});
/* abrir a lei pelo assistente: a caixa do app tem de ficar por cima */
document.addEventListener('click',function(e){var c=e.target.closest&&e.target.closest('#p2-painel .med-ref,#p2-painel .cite');if(c)setTimeout(function(){if(pn&&!$('dialog[open]'))pn.classList.add('p2-atras');var ob=setInterval(function(){if(!pn||!$('dialog[open],.modal.on,.uvis-modal')){clearInterval(ob);if(pn)pn.classList.remove('p2-atras')}},400)},150)});

var st=document.createElement('style');st.id='p2-css';st.textContent=window.__p2Css||'';document.head.appendChild(st);
document.documentElement.classList.add('p2');P.varre=varre;P.vai=vai;P.temas=function(){return temas.map(function(t){return {id:t.id,t:t.t}})};P.A=A;
P.diverge=function(){return Object.keys(B).filter(function(k){return JSON.stringify(assina(+k))!==JSON.stringify(SG[k])})}; /* etapas cuja tela não corresponde às respostas (testes) */
P.estado=function(){return {vista:vista,ativo:A.atual(),prontas:$$('.p2-bloco',raiz()).map(function(b){return +b.dataset.p2K}),tema:temas[atual]&&temas[atual].id,refeitas:P.refeitas||0,pendente:!!tb||!!proxima()}};
A.redesenha();
/* destino pedido pela tela inicial */
try{var z=PAI&&PAI.__uvsAlvo;if(z&&z.app===APP){PAI.__uvsAlvo=null;if(z.rel)A.relatorio();else setTimeout(function(){if(z.cnpj){vai(1,D?'':'t1-estabelecimento');setTimeout(function(){var c=$(D?'[data-s1-path="meta.cnpj"]':'[data-path="meta.cnpj"]');if(c){c.value=z.cnpj;c.dispatchEvent(new Event('input',{bubbles:true}));c.dispatchEvent(new Event('change',{bubbles:true}))}},400)}else if(z.k)vai(z.k,z.tema,z.q)},60)}}catch(e){}
})();
