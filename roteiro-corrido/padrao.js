/* ——— Roteiro corrido nos núcleos do componente padrão (padrao-uvis.js) ———
   A folha contínua é do próprio componente. Aqui ficam o sumário, o assistente e “o que falta” (painel.js), a busca por palavra
   do dia a dia na aba Infrações, o fechamento na aba Relatório e a retomada pela tela inicial.
   Só apresentação: perguntas, respostas, infrações e relatório continuam sendo os de cada roteiro.
   Inserido no index.html por scripts/repack-roteiro-corrido.cjs. */
(function(){'use strict';
var U=window.UvisPadrao;if(!U||!U.temas||window.__p2pu)return;
var APP=document.documentElement.dataset.uvisApp,QS=String(window.__QS||location.search||''),PAI=null;try{PAI=window.parent!==window?window.parent:null;void PAI.document}catch(e){PAI=null}
var CH=APP+(/(?:atividade|servico)=[^&]+/.exec(QS)?'|'+/(?:atividade|servico)=[^&]+/.exec(QS)[0]:'');
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var limpa=function(s){return String(s||'').replace(/\s+/g,' ').trim()},norm=function(s){return limpa(s).toLowerCase()};
var CITA='button.uvis-cite,button.rs-cit,button.refbtn,button[data-legal]';

/* ---------- leitura do roteiro inteiro ---------- */
function perguntas(c){return $$('.pu-q',c).filter(function(q){return $('.pu-resp',q)})}
function tq(q){var c=($('.pu-q-texto',q)||q).cloneNode(true);$$('small,button,.pu-tag',c).forEach(function(x){x.remove()});var b=c.querySelector('b');if(b&&/^[\d.]+$/.test(limpa(b.textContent)))b.remove();return limpa(c.textContent)}
function resposta(q){var b=$('.pu-resp [aria-pressed="true"]',q);return b?limpa(b.textContent):''}
function citas(q){return $$(CITA,q).filter(function(b){return !b.closest('.rs-previa,.uvs-previa')&&!b.hasAttribute('data-uvs-lei-oculta')}).map(function(b){return b.outerHTML}).join(' ')}
function varre(){var s=U.cfg().secoes();return s.filter(function(x){return x&&x.itens&&x.itens.length}).map(function(e){return {k:e.id,t:e.titulo,temas:e.itens.map(function(i){var d=U.desenho(e,i);
  return {id:i.id,t:i.titulo,x:limpa(d.textContent).slice(0,4000),q:perguntas(d).map(function(q){return {t:tq(q),r:resposta(q),x:$$('.uvs-ponto>span,.rs-ponto>span,.pu-q-ajuda,.rs-orient',q).map(function(x){return limpa(x.textContent)}).join(' '),c:citas(q)}})}})}})}
function vai(k,tema,p){PN.fecha();U.vai({aba:'roteiro',secao:k,item:tema||null});if(!p)return;var c=$('#pu-conteudo'),q=c&&perguntas(c).filter(function(q){return norm(tq(q))===norm(p)})[0];if(!q)return;U.leva(q);q.classList.add('p2-alvo');setTimeout(function(){q.classList.remove('p2-alvo')},2600)}

/* ---------- infrações: lidas da própria aba ---------- */
var ITEM='.rs-inf,.icard,[data-as-inf] .pu-q,.inf-corpo>div,label.infraction',GRUPO='.rs-inf-grupo,.igroup,[data-as-inf],details.inf-grupo,details.uvis-inventory';
function lidas(r){return $$(ITEM,r).filter(function(e){return !e.parentElement.closest(ITEM)}).map(function(e){var g=e.closest(GRUPO),h=g&&$('h3,summary',g),t=$('b,strong,h4,.pu-q-texto',e)||$('label',e)||e,c=$$(CITA,e).map(function(b){return b.dataset.uvisCitation||b.title||b.textContent}).join('; ')||($('small',e)||{}).textContent||'';
  return {el:e,g:limpa(h?h.textContent:'').replace(/\s*[·(]?\s*\d+ itens.*$/,''),t:limpa(t.textContent),c:limpa(c)}})}
function comAba(fn){if(U.estado().aba==='infracoes'&&$('#pu-aba'))return fn($('#pu-aba'));
 /* desenhada fora da vista; quadro que o núcleo só muda de lugar volta para onde estava */
 var pr=document.getElementById('p-infracoes'),pai=pr&&pr.parentNode,dep=pr&&pr.nextSibling,d=document.createElement('div');d.hidden=true;document.body.appendChild(d);try{U.cfg().aba('infracoes',d);return fn(d)}catch(e){console.error(e);return []}finally{if(pr)pai.insertBefore(pr,dep);d.remove()}}
var INV=null;function inventario(){if(!INV)INV=comAba(function(r){return lidas(r).map(function(x,i){return {id:String(i),g:x.g,t:x.t,c:x.c}})});return INV}
function saber(){var r=[];(window.__uvsSaber||[]).forEach(function(s){s.l.forEach(function(l){r.push({t:'Para saber mais — '+s.tit,d:l[0]+(l[1]?' Fonte: '+l[1]:'')})})});
 var R=window.ROTEIRO;if(R&&R.secoes)R.secoes.forEach(function(s){s.itens.forEach(function(i){(i.orient||[]).forEach(function(o){r.push({t:'Orientação técnica — '+i.titulo,d:o.t+(o.f?' Fonte: '+o.f:'')})})})});
 var v={};return r.filter(function(x){return !v[x.d]&&(v[x.d]=1)})}
var SUG={odontologia:['autoclave','raio X','licença','resíduos','esterilização','amálgama'],'servicos-assistenciais':['medicamento','cuidador','queda','alimentação','banheiro','contrato'],'servicos-alimentacao-roteiro':['geladeira','vencido','barata','água','manipulador','óleo'],'produtos-correlatos':['licença','vencido','recolhimento','lote','responsável técnico','veículo']};
var PN=window.__p2Painel({varre:varre,vai:vai,inventario:inventario,saber:saber,nomes:'seções',nomeInf:'Infrações',
 atual:function(){var n=U.estado(),t=U.temas().filter(function(t){return t.atual})[0];return n.secao?{k:n.secao,id:n.item,t:t?t.titulo:''}:null},
 etapas:function(){return U.lista().map(function(s){return s.titulo})},avisos:function(){return []},
 sugestoes:SUG[APP]||['licença','responsável técnico','resíduos','geladeira','limpeza','registro'],
 infracao:function(x){return '<article><small>'+esc(x.g)+'</small><p>'+esc(x.t)+'</p><small>'+esc(x.c)+'</small><div class="p2-ac"><button type="button" class="p2-b" data-p2-inf="'+esc(x.id)+'">Ver na aba Infrações</button></div></article>'},
 notaInf:'A marcação é feita na aba Infrações; nada é marcado pela busca.'});
/* o que vem da tela inicial pode depender do tipo ou da modalidade ainda não marcados: abre onde se marca e diz por quê */
function chega(z){var l=U.cfg().secoes().filter(function(x){return x&&x.itens&&x.itens.length}),s=l.filter(function(x){return x.id===z.k})[0];if(s&&(!z.tema||s.itens.some(function(i){return i.id===z.tema})))return vai(z.k,z.tema,z.q);if(!z.tit||!l[0])return;
 var i=l[0].itens.filter(function(x){return /^(perfil|tipo|servico)$/.test(x.id)})[0]||l[0].itens[0];U.vai({aba:'roteiro',secao:l[0].id,item:i.id});var a=document.createElement('div');a.className='p2-aviso no-print';a.setAttribute('role','status');a.innerHTML='<span>“'+esc(z.tit)+'” aparece no roteiro depois de marcar aqui o tipo que se aplica.</span><button type="button" aria-label="Fechar aviso">×</button>';a.querySelector('button').onclick=function(){a.remove()};document.body.appendChild(a);document.addEventListener('change',function f(){document.removeEventListener('change',f,true);a.remove()},true);setTimeout(function(){a.remove()},12000)}
window.__p2pu={varre:varre,vai:vai,painel:PN,inventario:inventario};

/* aba Infrações: busca por palavra do dia a dia, sobre a lista do próprio núcleo */
var termo='',ocupado=false;
function caixa(){var m=$('#pu-main'),a=$('#pu-aba');if(!m||!a||U.estado().aba!=='infracoes')return;if(!$('#p2-ib')){var d=document.createElement('div');d.id='p2-ib';d.className='pu-bloco';d.innerHTML='<label class="p2-cx"><span>Buscar infração por palavra ou termo do dia a dia</span><input id="p2-iq" type="search" autocomplete="off" enterkeyhint="search" placeholder="ex.: geladeira, vencido, art. 90"></label><div id="p2-ir" aria-live="polite"></div>';m.insertBefore(d,a);var i=$('#p2-iq');i.value=termo;i.addEventListener('input',function(){termo=i.value;clearTimeout(i.__t);i.__t=setTimeout(filtra,120)})}filtra()}
function filtra(){var a=$('#pu-aba'),r=$('#p2-ir');if(!a||!r)return;ocupado=true;try{
 var q=limpa(termo),l=lidas(a),sel='.p2-fora,.p2-ord,.p2-abre',nada=q.length<2;
 a.classList.toggle('p2-filtra',!nada);
 if(nada){$$(sel,a).forEach(function(e){e.classList.remove('p2-fora','p2-ord','p2-abre');e.style.order=''});r.innerHTML='';return}
 if(!INV||INV.length!==l.length){INV=l.map(function(x,i){return {id:String(i),g:x.g,t:x.t,c:x.c}});PN.esquece()}
 var b=PN.acha(q),pos={};b.l.forEach(function(x,i){pos[x.id]=i});
 var gs={};l.forEach(function(x,i){var p=pos[i],on=p!==undefined,g=x.el.closest(GRUPO);x.el.classList.toggle('p2-fora',!on);x.el.style.order=on?p+1:'';x.el.parentElement.classList.add('p2-ord');if(g){var k=$$(GRUPO,a).indexOf(g);if(on)gs[k]=gs[k]===undefined?p:Math.min(gs[k],p)}});
 $$(GRUPO,a).forEach(function(g,k){var on=gs[k]!==undefined;g.classList.toggle('p2-fora',!on);g.style.order=on?gs[k]+1:'';g.parentElement.classList.add('p2-ord');if(on){if(g.tagName==='DETAILS'&&!g.open)g.open=true;$$('.cards[hidden]',g).forEach(function(c){c.classList.add('p2-abre')})}});
 var h=PN.tambem(b.ex)+'<p class="p2-res" role="status">'+(b.l.length?b.l.length+(b.l.length>1?' infrações encontradas':' infração encontrada')+', das mais próximas para as mais distantes. Apague a busca para ver a lista toda.':'Nenhuma infração deste roteiro para “'+esc(q)+'”.')+'</p>'+PN.noRoteiro(q);if(r.__h!==h){r.__h=h;r.innerHTML=h}
 }finally{obs.takeRecords();ocupado=false}}
var obs=new MutationObserver(function(ms){if(ocupado||U.estado().aba!=='infracoes')return;if($('#pu-aba')&&(!$('#p2-ib')||termo&&ms.some(function(m){return m.target.closest&&m.target.closest('#pu-aba')})))caixa()});
obs.observe(document.body,{childList:true,subtree:true});
function mostraInf(id){var x=inventario()[+id];if(!x)return;PN.fecha();termo='';U.vai({aba:'infracoes'});setTimeout(function(){var e=lidas($('#pu-aba')).filter(function(y){return y.t===x.t})[0];if(!e)return;var g=e.el.closest(GRUPO);if(g&&g.tagName==='DETAILS')g.open=true;$$('.cards[hidden]',g||document).forEach(function(c){c.hidden=false});
  window.scrollTo({top:e.el.getBoundingClientRect().top+window.pageYOffset-innerHeight/3,behavior:'instant'});e.el.classList.add('p2-alvo');setTimeout(function(){e.el.classList.remove('p2-alvo')},2600)},120)}

/* ---------- aba Relatório: conferir, gerar, guardar ---------- */
function fecho(){var a=$('#pu-aba');if(!a||U.estado().aba!=='relatorio'||$('.p2-fecha'))return;var v=varre(),n=0,f=0;v.forEach(function(e){e.temas.forEach(function(t){n+=t.q.length;f+=t.q.filter(function(q){return !q.r}).length})});if(!n)return;var ng=PN.negativas(v),S=PAI&&PAI.UvisSalvas;
 var d=document.createElement('section');d.className='pu-bloco p2-fecha no-print';d.innerHTML='<h2>Fechar a inspeção</h2><ol><li><b>Conferir</b><p>'+(n-f)+' de '+n+' verificações respondidas · '+ng+' resposta'+(ng===1?'':'s')+' “Não”</p><button type="button" class="p2-b" data-p2="falta">Ver o que falta</button> <button type="button" class="p2-b" data-p2="infracoes">Infrações</button></li><li><b>Gerar</b><p>O relatório e os botões do Word estão logo abaixo.</p></li>'+(S?'<li><b>Guardar</b><p>Respostas e fotos ficam só neste aparelho. A cópia em arquivo é a segurança contra perda.</p><button type="button" class="p2-b" data-p2="copia">Exportar cópia com fotos</button> <button type="button" class="p2-b" data-p2="salvas">Salvar e começar outra</button></li>':'')+'</ol>';a.parentNode.insertBefore(d,a)}

/* ---------- barra inferior, retomada e toques ---------- */
function lupa(){var r=$('.pu-rodape');if(!r||$('#p2-lupa'))return;var l=document.createElement('button');l.type='button';l.id='p2-lupa';l.dataset.p2='assistente';l.title='Assistente';l.setAttribute('aria-label','Assistente: buscar no roteiro, no glossário e nas infrações');l.innerHTML='<svg class="ui-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3M8.5 11h5M11 8.500v5"/></svg>';r.insertBefore(l,r.lastElementChild);r.classList.add('p2-dock')}
function guarda(){var n=U.estado();if(n.aba!=='roteiro'||!n.item||!innerHeight||!document.body.offsetWidth)return;var s=U.lista().filter(function(x){return x.id===n.secao})[0],i=s&&s.itens.filter(function(x){return x.id===n.item})[0];if(i)try{localStorage.setItem('uvis-onde-'+CH,JSON.stringify({k:n.secao,tema:n.item,t:i.titulo,e:s.titulo,em:Date.now()}))}catch(e){}}
function tela(){lupa();guarda();if(U.estado().aba==='infracoes')caixa();else INV=null;fecho()}
document.addEventListener('uvis-padrao:tela',tela);
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-p2],[data-p2-vai],[data-p2-sug],[data-p2-ajuda],[data-p2-inf]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();var d=t.dataset;
 if(d.p2Vai)return vai(d.p2Vai,d.tema,d.q);if(d.p2Sug){PN.termo(d.p2Sug);return PN.busca()}if(d.p2Ajuda){PN.termo(d.p2Ajuda);return PN.abre('assistente')}if(d.p2Inf)return mostraInf(d.p2Inf);
 var S=PAI&&PAI.UvisSalvas,a=d.p2;if(a==='fechar')PN.fecha();else if(a==='inicio'){PN.fecha();U.vai({aba:'roteiro',secao:null,item:null})}else if(a==='relatorio'||a==='infracoes'){PN.fecha();U.vai({aba:a})}else if(a==='copia')S&&S.exportarAtual(APP);else if(a==='salvas')S&&S.painel(APP);else PN.abre(a)},true);
/* “Como sai no relatório”: um quadro por item, refeito só nos que estão perto da vista */
var prv=window.UvsPreviaAdaptadores&&UvsPreviaAdaptadores[APP];
if(prv){var ch=function(t){return 'pu:'+t.secao+'|'+t.item};prv.itens=function(){if(U.estado().aba!=='roteiro')return [];var H=innerHeight;return U.temas().filter(function(t){var r=t.el.getBoundingClientRect();return r.bottom>-H&&r.top<2*H}).map(function(t){return {chave:ch(t),titulo:(t.el.querySelector('.pu-tit')||{}).textContent||t.titulo,alvo:t.c}})};
 prv.chaveDe=function(){var n=U.estado();return n.aba==='roteiro'&&n.item?'pu:'+n.secao+'|'+n.item:null};
 var tp=0;addEventListener('scroll',function(){clearTimeout(tp);tp=setTimeout(function(){try{window.UvsPrevia&&U.corrido()&&UvsPrevia.pinta()}catch(e){}},250)},{passive:true})}
var st=document.createElement('style');st.id='p2-css';st.textContent=window.__p2Css||'';document.head.appendChild(st);document.documentElement.classList.add('p2');
function inicia(){if(!U.cfg())return setTimeout(inicia,60);tela();
 try{var z=PAI&&PAI.__uvsAlvo;if(z&&z.app===APP){PAI.__uvsAlvo=null;if(z.rel)U.vai({aba:'relatorio'});else if(z.k)chega(z)}}catch(e){}}
inicia();
})();
