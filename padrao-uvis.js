/* ——— Padrão UVIS de navegação (o mesmo da drogaria e da manipulação) ———
   Componente único, dirigido por dados. Cada núcleo informa as seções, os itens e
   desenha o conteúdo de cada item; o componente cuida do resto:
   · cabeçalho (seta de voltar, título centralizado, espaço para Fotos e Salvas),
     na cor do núcleo;
   · abas Roteiro / Infrações / Relatório;
   · faixa de seções (Todas + seções), rolagem horizontal;
   · dois níveis: lista de seções › folha corrida (22/12/2026), com todas as seções e itens
     na ordem. A barra de temas acompanha a rolagem. Só um item é “o atual”: é o que tem
     #pu-conteudo e .pu-cab-item e o que estado() informa (o tocado; sem toque, o que está
     na tela), para as regras de cada núcleo continuarem valendo sem mudança;
   · rodapé fixo: ← anterior, limpar, grade (todas as seções), → próximo;
   · cada tela nova começa no topo; o voltar do celular volta um nível;
   · layout fluido (celular, tablet, computador).
   Uso:
     UvisPadrao.monta({
       titulo:'ATACADISTA / DISTRIBUIDOR', cor:'#6b4a1f',
       abas:[{id:'roteiro',rotulo:'Roteiro'},{id:'infracoes',rotulo:'Infrações'},{id:'relatorio',rotulo:'Relatório'}],
       secoes:()=>[{id,titulo,resumo,icone,itens:[{id,titulo,resumo,feitos,total}]}],
       item:(secao,item,el)=>{…desenha o item em el…},
       aba:(id,el)=>{…desenha Infrações/Relatório em el…},
       limpar:(secao,item)=>{…}  // opcional
     });
     UvisPadrao.atualiza()  → redesenha a tela atual (progresso etc.)
     UvisPadrao.vai({aba,secao,item}) → navega
   Inserido nos módulos pela casca (rec--padrao-uvis.js / rec--padrao-uvis.css). */
(function(){
 if(window.UvisPadrao)return;
 var cfg=null,nav={aba:'roteiro',secao:null,item:null},raiz=null,montado=false,rolagem={};
 var ICON={back:'M14 5l-7 7 7 7M7 12h14',next:'M10 5l7 7-7 7M3 12h14',clear:'M9 4h12v16H9l-7-8 7-8M12 9l6 6M18 9l-6 6',menu:'M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v6H4zM14 15h6v6h-6z',
  building:'M4 21V5h16v16M2 21h20M8 9h2M14 9h2M8 13h2M14 13h2M10 21v-4h4v4',people:'M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M18 8a3 3 0 0 1 0 6M21 21v-2a4 4 0 0 0-3-3M13 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  plan:'M3 3h18v18H3zM3 11h8V3M11 16v5M16 11h5',lab:'M9 3h6M10 3v6l-6 10a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V3M8 15h8',folder:'M3 7h7l2 2h9v12H3zM3 7V3h7l2 2h9v4',
  cold:'M12 2v20M3 7l18 10M3 17L21 7M9 4l3 3 3-3M9 20l3-3 3 3',shield:'M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3M8 12l3 3 5-6',truck:'M2 5h12v12H2zM14 9h4l4 4v4h-8M7 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  note:'M4 3h16v18H4zM8 8h8M8 12h8M8 16h5',box:'M3 7l9-4 9 4-9 4-9-4zM3 7v10l9 4 9-4V7M12 11v10',water:'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',food:'M6 3v8a2 2 0 0 0 4 0V3M8 11v10M16 3c-2 2-2 6 0 8v10',tooth:'M7 3c-2 0-4 2-4 5 0 4 2 5 2 9 0 2 1 4 2 4s2-3 3-6h4c1 3 2 6 3 6s2-2 2-4c0-4 2-5 2-9 0-3-2-5-4-5-2 0-3 1-5 1S9 3 7 3z',
  check:'M5 12l5 5 9-10'};
 function icone(n,cls){return '<svg class="'+(cls||'ui-icon')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+(ICON[n]||ICON.note)+'"/></svg>'}
 function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 function $(s,r){return (r||document).querySelector(s)}
 function secoes(){try{return (cfg.secoes()||[]).filter(function(s){return s&&s.itens})}catch(e){console.error(e);return []}}
 function acha(id){return secoes().filter(function(s){return s.id===id})[0]||null}
 function progresso(s){var f=0,t=0;s.itens.forEach(function(i){f+=i.feitos||0;t+=i.total||0});return {f:f,t:t}}
 /* ordem linear de todos os itens (para ← e →) */
 function linear(){var l=[];secoes().forEach(function(s){s.itens.forEach(function(i){l.push({secao:s.id,item:i.id})})});return l}

 function casca(){
  document.documentElement.classList.add('uvis-layout','pu-ativo');
  /* cor do núcleo vinda da casca (paleta única); sem casca, a do roteiro */var cor=cfg.cor;try{var ap=document.documentElement.getAttribute('data-uvis-app'),tm=ap&&parent!==window&&parent.__uvisTemaApp?parent.__uvisTemaApp(ap):null;if(tm&&tm[0]&&String(tm[0]).toLowerCase()!=='#'+'2f'+'4655')cor=tm[0]}catch(e){}if(cor)document.documentElement.style.setProperty('--pu-cor',cor);
  var abas=(cfg.abas||[{id:'roteiro',rotulo:'Roteiro'},{id:'infracoes',rotulo:'Infrações'},{id:'relatorio',rotulo:'Relatório'}]);
  raiz.innerHTML='<div class="ui-chrome pu-chrome"><header class="ui-header pu-header"><button type="button" class="pu-voltar" data-voltar-nucleo aria-label="Voltar ao núcleo" title="Voltar ao núcleo">'+icone('back')+'</button><h1 class="pu-titulo">'+esc(cfg.titulo)+'</h1><div class="pu-acoes"></div></header>'
   +'<nav class="ui-tabs pu-abas" style="grid-template-columns:repeat('+abas.length+',minmax(0,1fr))" aria-label="Partes do roteiro">'+abas.map(function(a){return '<button type="button" data-pu-aba="'+esc(a.id)+'" aria-selected="false">'+esc(a.rotulo)+'<span class="pu-n" data-pu-n="'+esc(a.id)+'" hidden></span></button>'}).join('')+'</nav>'
   +'<nav class="ui-sections pu-secoes" aria-label="Seções"></nav></div>'
   +'<main class="ui-main pu-main" id="pu-main" tabindex="-1"></main>'
   +'<nav class="ui-toolbar pu-rodape" aria-label="Navegação"><button type="button" data-pu-nav="ant" aria-label="Anterior" title="Anterior">'+icone('back')+'</button><button type="button" class="ui-clear" data-pu-nav="limpar" aria-label="Limpar dados desta tela" title="Limpar dados desta tela">'+icone('clear')+'</button><button type="button" class="ui-all" data-pu-nav="todas" aria-label="Todas as seções" title="Todas as seções">'+icone('menu')+'</button><button type="button" class="ui-next" data-pu-nav="prox" aria-label="Próximo" title="Próximo">'+icone('next')+'</button></nav>';
  raiz.addEventListener('click',clique);
  /* altura real do cabeçalho fixo: a faixa de itens e o título do item ficam logo abaixo dele */
  var ch=$('.pu-chrome',raiz),mede=function(){if(ch)document.documentElement.style.setProperty('--pu-chrome-h',ch.getBoundingClientRect().height+'px')};mede();
  try{new ResizeObserver(mede).observe(ch)}catch(e){window.addEventListener('resize',mede)}
  window.addEventListener('popstate',function(e){var s=e.state&&e.state.pu;if(!s)return;nav={aba:s.aba,secao:s.secao,item:s.item};desenha(false)});
 }

 /* centraliza o chip atual na faixa só na horizontal: scrollIntoView também rolava a
    página até o topo a cada resposta (09/11/2026: “a lista suspensa tira do lugar”) */
 function centraliza(at){if(!at)return;var c=at.parentElement;while(c&&c!==document.body){var o=getComputedStyle(c).overflowX;if((o==='auto'||o==='scroll')&&c.scrollWidth>c.clientWidth)break;c=c.parentElement}
  if(!c||c===document.body)return;var r=at.getBoundingClientRect(),q=c.getBoundingClientRect();try{c.scrollLeft+=(r.left+r.width/2)-(q.left+q.width/2)}catch(e){}}
 function faixaSecoes(){var el=$('.pu-secoes',raiz);if(!el)return;var ss=secoes();
  if(nav.aba!=='roteiro'){el.hidden=true;return}el.hidden=false;
  el.innerHTML='<button type="button" data-pu-secao=""'+(nav.secao?'':' aria-current="page"')+'>Todas</button>'+ss.map(function(s,i){return '<button type="button" data-pu-secao="'+esc(s.id)+'"'+(nav.secao===s.id?' aria-current="page"':'')+'>'+esc(s.curto||s.titulo)+'</button>'}).join('');
  var at=el.querySelector('[aria-current=page]');centraliza(at)}

 function telaTodas(m){var ss=secoes();
  m.innerHTML=(cfg.topo?'<div class="pu-topo">'+cfg.topo()+'</div>':'')+'<div class="ui-card-grid pu-secoes-grade">'+ss.map(function(s,i){var p=progresso(s);return '<button type="button" data-pu-secao="'+esc(s.id)+'"><span class="ui-card-icon">'+icone(s.icone||'note')+'</span><span><span class="ui-card-index">SEÇÃO '+(i+1)+'</span><strong>'+esc(s.titulo)+'</strong>'+(s.resumo?'<small>'+esc(s.resumo)+'</small>':'')+(p.t?'<small class="pu-prog">'+p.f+'/'+p.t+' respondidos</small>':'')+'</span></button>'}).join('')+'</div>';}

 /* ---------- folha corrida: todas as seções e itens numa página só ---------- */
 var F=null,montando=false;
 /* itens com quadro próprio, que o núcleo muda de lugar em vez de desenhar: nunca são desenhados fora da folha.
    1: refeito quando outra resposta muda; 2: desenhado uma vez (a calculadora guarda o que foi digitado nela) */
 var VIVOS={'odontologia:perfil|ident':1,'servicos-assistenciais:calc|calc':2,'servicos-alimentacao-roteiro:perfil|tipo':1,'produtos-correlatos:dados|enq':1};
 function vivo(ch){return VIVOS[(document.documentElement.getAttribute('data-uvis-app')||'')+':'+ch]||0}
 function todos(){var l=[];secoes().forEach(function(s,a){s.itens.forEach(function(i,b){l.push({s:s,it:i,a:a,b:b,ch:s.id+'|'+i.id})})});return l}
 function tema(ch){return F&&F.temas.filter(function(t){return t.ch===ch})[0]||null}
 function numero(t){return t.it.numero||((t.a+1)+'.'+(t.b+1))}
 /* o item atual: dono do #pu-conteudo */
 function ativa(t){if(!t||!F)return;if(F.at!==t){if(F.at){F.at.c.removeAttribute('id');F.at.tit.classList.remove('pu-cab-item')}F.at=t;t.c.id='pu-conteudo';t.tit.classList.add('pu-cab-item')}nav.secao=t.s.id;nav.item=t.it.id}
 function com(t,fn){var a=F.at;ativa(t);try{return fn()}finally{if(a&&a!==t)ativa(a)}}
 function erro(c,e){console.error(e);c.innerHTML='<p class="pu-erro">Não foi possível abrir este item.</p>'}
 function novoHtml(t){return com(t,function(){var d=document.createElement('div');d.className='pu-conteudo';try{cfg.item(t.s,t.it,d)}catch(e){erro(d,e)}return semAberto(d.innerHTML)})}
 function semAberto(h){return h.replace(/ open(?:="")?(?=[ >])/g,'')}
 function pinta(t){com(t,function(){var ab=[].map.call(t.c.querySelectorAll('details'),function(d){return d.open?(d.querySelector('summary')||d).textContent:''}).filter(Boolean);
  t.c.textContent='';try{cfg.item(t.s,t.it,t.c)}catch(e){erro(t.c,e)}t.raw=semAberto(t.c.innerHTML);
  if(ab.length)[].forEach.call(t.c.querySelectorAll('details'),function(d){if(ab.indexOf((d.querySelector('summary')||d).textContent)>=0)d.open=true})})}
 function cria(x){var el=document.createElement('article');el.className='pu-tema';el.dataset.puTema=x.ch;el.innerHTML='<div class="pu-tit" role="heading" aria-level="3"></div><div class="pu-conteudo"></div>';
  return Object.assign(x,{el:el,tit:el.firstChild,c:el.lastChild,raw:null})}
 function abreFolha(m){m.innerHTML='<div class="pu-fixo p2-nav"><button type="button" class="p2-etapa" data-p2="sumario" aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg><span><small></small><b></b></span><em></em></button><div class="p2-temas pu-faixa" role="group" aria-label="Itens da seção"></div></div><div class="pu-folha"></div>';
  F={el:$('.pu-folha',m),nav:$('.pu-fixo',m),temas:[],secs:{},at:null,toque:null};document.documentElement.classList.add('pu-corre');sincroniza()}
 function solta(){if(F){clearTimeout(F.tm);if(ro)ro.disconnect()}F=null;anc=fixo=null;sob=false;document.documentElement.classList.remove('pu-corre','pu-sobe')}
 /* confere a lista de itens e o conteúdo de cada um: a resposta dada num item pode mudar os outros */
 function sincroniza(){if(!F||montando)return;clearTimeout(F.tm);F.tm=0;var v={};F.temas.forEach(function(t){v[t.ch]=t});
  var l=todos().map(function(x){var t=v[x.ch];if(!t)return cria(x);t.s=x.s;t.it=x.it;t.a=x.a;t.b=x.b;return t}),outra=l.length!==F.temas.length||l.some(function(t,i){return t!==F.temas[i]});
  montando=true;
  try{mantem(function(){
   if(outra){if(F.at&&l.indexOf(F.at)<0){F.at.c.removeAttribute('id');F.at.tit.classList.remove('pu-cab-item');F.at=null}F.temas=l}
   if(!F.at)ativa(tema(nav.secao+'|'+nav.item)||l.filter(function(t){return t.s.id===nav.secao})[0]||l[0]);
   if(outra)arruma();
   l.forEach(function(t){if(t.raw===null){pinta(t);if(ro)ro.observe(t.el);return}
    var vv=vivo(t.ch);if(vv){if(vv===1&&!(t===F.at&&F.toque===t.ch)&&!digitando(t))pinta(t);return}
    if(t===F.at&&F.toque===t.ch){t.raw=novoHtml(t);return} /* o próprio núcleo já atualizou o item tocado */
    var h=novoHtml(t);if(h===t.raw)return;if(digitando(t)){F.volta=true;return}pinta(t)});
   titulos()})}finally{montando=false}
  barra()}
 function digitando(t){var a=document.activeElement;return !!(a&&t.c.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&!/^(checkbox|radio|button|file)$/.test(a.type||''))}
 function arruma(){var ss=secoes(),pos=null,quer=[];ss.forEach(function(s){var b=F.secs[s.id];if(!b){b=F.secs[s.id]=document.createElement('section');b.className='pu-sec';b.dataset.puSec=s.id;b.innerHTML='<div class="p2-cabe" role="heading" aria-level="2"><small></small><span></span></div><p class="pu-desc pu-sec-desc" hidden></p><div class="pu-sec-itens"></div><div class="pu-sec-fim"><span></span></div>'}
    quer.push(b);var c=b.children[2],tm=F.temas.filter(function(t){return t.s.id===s.id}).map(function(t){return t.el});poe(c,tm)});poe(F.el,quer)}
 function poe(pai,l){[].slice.call(pai.children).forEach(function(e){if(l.indexOf(e)<0)pai.removeChild(e)});l.forEach(function(e,i){if(pai.children[i]!==e)pai.insertBefore(e,pai.children[i]||null)})}
 function texto(e,t){if(e&&e.textContent!==t)e.textContent=t}
 function titulos(){var ss=secoes();F.temas.forEach(function(t){texto(t.tit,numero(t)+' '+t.it.titulo)});
  ss.forEach(function(s,i){var b=F.secs[s.id];if(!b)return;var p=progresso(s),d=b.children[1],f=b.children[3];texto(b.querySelector('.p2-cabe small'),'Seção '+(i+1)+' de '+ss.length);texto(b.querySelector('.p2-cabe span'),s.titulo);
   /* descrição da seção: só quando nenhum item já a mostra */
   var ds=s.descricao||s.resumo||'';if(d.__t!==ds){d.__t=ds;texto(d,ds);d.hidden=!ds||b.children[2].textContent.indexOf(ds)>=0}
   texto(f.firstChild,'Fim da seção '+(i+1)+' de '+ss.length+(p.t?' · '+(p.f>=p.t?'todas as '+p.t+' verificações respondidas':(p.t-p.f)+' de '+p.t+' sem resposta'):''));
   var q=(cfg.limpar?'<button type="button" class="p2-b" data-pu-limpa-secao="'+esc(s.id)+'">Limpar esta seção</button>':'')+(i===ss.length-1&&temAba('relatorio')?'<button type="button" class="p2-b" data-p2="falta">Ver o que falta</button><button type="button" class="p2-b pri" data-pu-aba="relatorio">Conferir e gerar o relatório →</button>':'');
   if(f.__h!==q){f.__h=q;while(f.children[1])f.removeChild(f.children[1]);f.insertAdjacentHTML('beforeend',q)}})}
 function temAba(id){return (cfg.abas||[{id:'relatorio'}]).some(function(a){return a.id===id})}
 function barra(){if(!F||!F.at)return;var s=acha(nav.secao);if(!s)return;var ss=secoes(),i=ss.findIndex(function(x){return x.id===s.id}),p=progresso(s),n=F.nav;texto(n.querySelector('small'),'Seção '+(i+1)+' de '+ss.length);texto(n.querySelector('.p2-etapa b'),s.titulo);texto(n.querySelector('em'),p.t?p.f+'/'+p.t:'');
  var c=n.querySelector('.pu-faixa'),h=s.itens.map(function(x){var t=x.total||0,f=x.feitos||0;return '<button type="button" data-pu-item="'+esc(x.id)+'">'+(t&&f>=t?'<i aria-label="completo">✓</i>':'')+esc(x.curto||x.titulo)+(t&&f<t?'<small>'+f+'/'+t+'</small>':'')+'</button>'}).join('');
  if(c.__h!==h){var sl=c.__s===s.id?c.scrollLeft:0;c.__h=h;c.__s=s.id;c.innerHTML=h;c.scrollLeft=sl;c.__i=null}
  if(c.__i!==nav.item){c.__i=nav.item;[].forEach.call(c.children,function(b){if(b.dataset.puItem===nav.item)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});centraliza(c.querySelector('[aria-current=step]'))}
  faixaSecoes();botoes()}

 /* ---------- rolagem ---------- */
 var sob=false,esc0=0,trava=null,anc=null,fixo=null,rq=0,th=0;
 function altC(){var c=$('.pu-chrome',raiz);return c?c.offsetHeight:0}
 function topo(){return (sob?0:altC())+(F?F.nav.offsetHeight:0)}
 function sobe(){var y=window.pageYOffset,h=altC();if(y<h)sob=false;else if(y>esc0+6)sob=true;else if(y<esc0-24)sob=false;if(Math.abs(y-esc0)>6)esc0=y;document.documentElement.classList.toggle('pu-sobe',sob)}
 function comeco(i){var t=F.temas[i];return i&&F.temas[i-1].s.id!==t.s.id||!i?F.secs[t.s.id]:t.el}
 /* o que está na tela não sai do lugar quando algo acima muda de tamanho */
 function lugar(e){var t=F.temas.filter(function(t){return t.el.contains(e)})[0];if(!t)return null;var q=e.closest('.pu-q,.pu-bloco,label'),k=q&&t.c.contains(q)?q.classList.contains('pu-q')?'.pu-q':q.classList.contains('pu-bloco')?'.pu-bloco':'label':'';return {t:t,q:q,k:k,n:k?[].indexOf.call(t.c.querySelectorAll(k),q):-1}}
 function ancora(el){if(!F||!F.at){anc=null;return}if(fixo&&(!fixo.e.isConnected||performance.now()-fixo.t>8000))fixo=null;var e=el||fixo&&fixo.e;
  if(!e){var lim=topo()-2,c=[F.at.el].concat([].slice.call(F.at.el.querySelectorAll('.pu-tit,.pu-q,.pu-bloco,label')));e=c.filter(function(x){var r=x.getBoundingClientRect();return r.height&&r.top>=lim})[0]||F.at.el}
  var g=lugar(e);if(g&&g.q)e=g.q;anc={e:e,g:g,y:e.getBoundingClientRect().top,s:window.pageYOffset}}
 function corrige(){if(!F||!anc)return;if(noDestino()&&Math.abs(fixo.e.getBoundingClientRect().top-topo()-8)>2){leva(fixo.e,fixo.t);return}
  if(!anc.e.isConnected){var g=anc.g,n=g&&g.k&&g.t.c.querySelectorAll(g.k)[g.n];if(!n){ancora();return}anc.e=n}
  var d=anc.e.getBoundingClientRect().top-(anc.y-(window.pageYOffset-anc.s));if(Math.abs(d)>1){var y=window.pageYOffset;window.scrollBy({top:d,behavior:'instant'});anc.s+=window.pageYOffset-y;esc0=window.pageYOffset;if(trava!==null)trava=esc0;if(fixo)fixo.y=esc0}}
 function mantem(fn){if(!anc)ancora();fn();corrige()}
 function noDestino(){if(fixo&&Math.abs(window.pageYOffset-fixo.y)>200)fixo=null; /* a tela já foi levada a outro lugar */
  return fixo&&fixo.e.isConnected&&performance.now()-fixo.t<8000&&window.pageYOffset>0}
 var ro=window.ResizeObserver?new ResizeObserver(function(){if(!montando)corrige()}):null;
 function leva(el,desde){var y=el.getBoundingClientRect().top+window.pageYOffset;sob=y>window.pageYOffset&&y>altC();document.documentElement.classList.toggle('pu-sobe',sob);var alvo=Math.max(0,y-topo()-8);if(el===F.el.firstElementChild)alvo=0,sob=false,document.documentElement.classList.remove('pu-sobe');
  esc0=alvo;window.scrollTo({top:alvo,behavior:'instant'});esc0=trava=window.pageYOffset;fixo={e:el,t:desde||performance.now(),y:esc0};ancora(el)}
 function leituras(){if(!F||!F.at||!window.innerHeight||!raiz.offsetWidth)return;if(trava!==null&&Math.abs(window.pageYOffset-trava)>120)trava=null;if(trava!==null)return;
  /* na última tela a página acaba antes de os temas curtos chegarem ao topo: a linha de leitura desce junto com a rolagem até o fim */
  var lim=topo()+70,n=0,i,h=window.innerHeight,mx=document.documentElement.scrollHeight-h,al=Math.min(h-lim,mx),resto=mx-window.pageYOffset;if(al>0&&resto<al)lim+=(h-lim)*(1-Math.max(0,resto)/al);
  for(i=0;i<F.temas.length;i++)if(comeco(i).getBoundingClientRect().top<=lim)n=i;else break;
  if(F.temas[n]===F.at)return;ativa(F.temas[n]);F.toque=null;barra();avisa();clearTimeout(th);th=setTimeout(function(){if(F)try{history.replaceState(estadoH(),'')}catch(e){}},700)}
 window.addEventListener('scroll',function(){if(!F||rq)return;rq=requestAnimationFrame(function(){rq=0;if(!F)return;if(fixo&&Math.abs(window.pageYOffset-fixo.y)>200)fixo=null;sobe();leituras();ancora()})},{passive:true});
 window.addEventListener('resize',function(){if(F){sobe();ancora()}});
 ['wheel','touchmove','pointerdown','keydown','click'].forEach(function(n){window.addEventListener(n,function(){fixo=null},{passive:true,capture:true})});
 /* quem recebe o toque passa a ser o item atual, antes de qualquer regra do núcleo */
 ['pointerdown','mousedown','focusin','keydown','click','input','change'].forEach(function(n){window.addEventListener(n,function(e){if(!F||montando||!e.target.closest)return;var a=e.target.closest('.pu-tema'),t=a&&tema(a.dataset.puTema);if(!t)return;var outro=t!==F.at;ativa(t);trava=window.pageYOffset;if(n==='click'||n==='input'||n==='change')F.toque=t.ch;if(n==='click'||n==='pointerdown'||n==='change')ancora(e.target.closest('button,summary,label,input,select,textarea,a')||e.target);if(outro){barra();avisa()}},true)});
 window.addEventListener('focusout',function(){if(F&&F.volta){F.volta=false;agenda()}});
 function agenda(){if(F&&!F.tm)F.tm=setTimeout(sincroniza,90)}
 function estadoH(){return {pu:{aba:nav.aba,secao:nav.secao,item:nav.item}}}
 function avisa(){if(cfg.depois)try{cfg.depois(nav)}catch(e){}document.dispatchEvent(new CustomEvent('uvis-padrao:tela',{detail:{aba:nav.aba,secao:nav.secao,item:nav.item}}))}

 function telaAba(m){m.innerHTML='<div class="pu-aba-conteudo" id="pu-aba"></div>';try{cfg.aba(nav.aba,$('#pu-aba',m))}catch(e){console.error(e)}}

 function botoes(){var t=$('.pu-rodape',raiz);if(!t)return;var r=nav.aba==='roteiro';t.hidden=!r;document.documentElement.classList.toggle('pu-sem-rodape',!r);if(!r)return;
  var L=linear(),i=L.findIndex(function(x){return x.secao===nav.secao&&x.item===nav.item});
  var ant=t.querySelector('[data-pu-nav=ant]'),prox=t.querySelector('[data-pu-nav=prox]'),lim=t.querySelector('[data-pu-nav=limpar]');
  ant.disabled=!nav.secao;prox.disabled=!secoes().length||(nav.item&&i>=L.length-1&&!temAba('relatorio'));lim.disabled=!nav.secao||!cfg.limpar||nav.aba!=='roteiro'||!acha(nav.secao)}

 function abas(){[].forEach.call(raiz.querySelectorAll('[data-pu-aba]'),function(b){b.setAttribute('aria-selected',String(b.dataset.puAba===nav.aba))});
  if(cfg.contagem)[].forEach.call(raiz.querySelectorAll('[data-pu-n]'),function(s){var n=0;try{n=cfg.contagem(s.dataset.puN)||0}catch(e){}s.textContent=n;s.hidden=!n})}

 function desenha(historico){var m=$('#pu-main',raiz);if(!m)return;
  /* item não informado (ou fora do perfil atual): o primeiro da seção */
  if(nav.aba==='roteiro'&&nav.secao){var se=acha(nav.secao);if(!se){nav.secao=nav.item=null}else if(!se.itens.some(function(x){return x.id===nav.item}))nav.item=(se.itens[0]||{}).id||null}
  /* o mesmo destino não ganha outra parada: o voltar do aparelho nunca fica sem efeito */
  if(historico!==false){try{var hn=estadoH();if(JSON.stringify(history.state)!==JSON.stringify(hn))history.pushState(hn,'')}catch(e){}}
  abas();
  var folha=nav.aba==='roteiro'&&nav.secao;
  if(!folha){solta();faixaSecoes();if(nav.aba!=='roteiro')telaAba(m);else{nav.item=null;telaTodas(m)}botoes();try{window.scrollTo(0,0)}catch(e){}}
  else{var ds=nav.secao,di=nav.item; /* a conferência troca o item atual enquanto trabalha: guarda o destino antes */
   if(F&&F.el.isConnected){F.toque=null;sincroniza()}else{solta();abreFolha(m)}
   var i=Math.max(0,F.temas.findIndex(function(t){return t.s.id===ds&&(!di||t.it.id===di)}));ativa(F.temas[i]);barra();leva(F.temas[i].b?F.temas[i].el:comeco(i))}
  avisa()}

 function vai(n,historico){nav={aba:n.aba||nav.aba,secao:n.secao===undefined?nav.secao:n.secao,item:n.item===undefined?nav.item:n.item};document.dispatchEvent(new CustomEvent('uvis-padrao:vai'));desenha(historico)}

 function clique(e){var b;
  if((b=e.target.closest('[data-pu-aba]'))){vai({aba:b.dataset.puAba,secao:nav.secao,item:nav.item});return}
  if((b=e.target.closest('[data-pu-secao]'))){vai({aba:'roteiro',secao:b.dataset.puSecao||null,item:null});return}
  if((b=e.target.closest('[data-pu-item]'))){vai({aba:'roteiro',secao:nav.secao,item:b.dataset.puItem});return}
  if((b=e.target.closest('[data-pu-limpa-secao]'))){var sl=acha(b.dataset.puLimpaSecao);if(sl&&confirm('Limpar as respostas da seção “'+sl.titulo+'”?')){try{cfg.limpar(sl,null)}catch(err){console.error(err)}vai({aba:'roteiro',secao:sl.id,item:sl.itens[0]&&sl.itens[0].id})}return}
  if((b=e.target.closest('[data-pu-nav]'))){var a=b.dataset.puNav,L=linear(),i=L.findIndex(function(x){return x.secao===nav.secao&&x.item===nav.item});
   if(a==='todas')vai({aba:'roteiro',secao:null,item:null});
   /* ← volta ao começo do item lido e, dali, ao anterior; no primeiro, à lista de seções */
   else if(a==='ant'){if(F&&F.at&&comeco(i).getBoundingClientRect().top<-40)vai({secao:L[i].secao,item:L[i].item});else if(i>0)vai({secao:L[i-1].secao,item:L[i-1].item});else vai({secao:null,item:null})}
   else if(a==='prox'){if(nav.item){if(i<L.length-1)vai({secao:L[i+1].secao,item:L[i+1].item});else vai({aba:'relatorio'})}else{var s0=secoes()[0];if(s0)vai({secao:s0.id,item:s0.itens[0]&&s0.itens[0].id})}}
   else if(a==='limpar'&&cfg.limpar){var s2=acha(nav.secao),it=s2&&s2.itens.filter(function(x){return x.id===nav.item})[0];if(!it){desenha(false);return}if(confirm('Limpar as respostas do item “'+it.titulo+'”?')){try{cfg.limpar(s2,it)}catch(err){console.error(err)}vai({secao:s2.id,item:it.id})}}
   return}}

 window.UvisPadrao={
  monta:function(c){cfg=c;raiz=c.raiz||document.getElementById('app')||document.body;if(c.inicio)nav=Object.assign(nav,c.inicio);casca();montado=true;try{history.replaceState({pu:{aba:nav.aba,secao:nav.secao,item:nav.item}},'')}catch(e){}desenha(false)},
  atualiza:function(){if(!montado)return;var y=window.scrollY;abas();if(F&&!montando){titulos();barra();agenda();corrige();return}faixaSecoes();if(nav.aba==='roteiro'&&!nav.secao){telaTodas($('#pu-main',raiz));if(cfg.depois)try{cfg.depois(nav)}catch(e){}window.scrollTo(0,y)}botoes()},
  /* folha corrida: aberta? · conferir agora o que estiver pendente · itens da tela com o conteúdo de cada um */
  corrido:function(){return !!F},confere:function(){if(F)sincroniza()},pendente:function(){return !!(F&&F.tm)},
  temas:function(){return F?F.temas.map(function(t){return {secao:t.s.id,item:t.it.id,titulo:t.it.titulo,el:t.el,c:t.c,atual:t===F.at}}):[]},
  diverge:function(){return F?F.temas.filter(function(t){return !vivo(t.ch)&&novoHtml(t)!==t.raw}).map(function(t){return t.ch}):[]},cfg:function(){return cfg},leva:function(e){if(F)leva(e)},
  /* o item desenhado fora da tela (assistente, pendências) */
  desenho:function(s,it){var d=document.createElement('div'),n=nav,ch=s.id+'|'+it.id;d.className='pu-conteudo';if(vivo(ch)){var t=tema(ch);if(t)d.innerHTML=t.c.innerHTML;return d}nav={aba:'roteiro',secao:s.id,item:it.id};try{cfg.item(s,it,d)}catch(e){erro(d,e)}finally{nav=n}return d},
  vai:function(n){vai(n)},
  estado:function(){return {aba:nav.aba,secao:nav.secao,item:nav.item}},
  lista:function(){return secoes().map(function(x){return {id:x.id,titulo:x.titulo,itens:x.itens.map(function(i){return {id:i.id,titulo:i.titulo,feitos:i.feitos||0,total:i.total||0}})}})},
  icone:icone,esc:esc
 };
})();
