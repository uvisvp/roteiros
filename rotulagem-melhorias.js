/* ——— Alimentos: rotulagem mais direta ———
   1. Leitura por foto → formulário: o leitor anda por etapas (fotos, números,
      resultado, conclusão) e, no fim, “Levar para a ficha” preenche o texto
      reconhecido, a lista de ingredientes, lote, validade, CNPJ, registro e os
      valores da porção. Só preenche campos vazios; a equipe confere. O “voltar”
      do aparelho anda uma etapa e, na primeira, fecha o leitor.
   2. Busca inteligente: CNPJ, GTIN, processo e registro são reconhecidos e a
      consulta já é executada.
   3. Organização: subtítulos sem numeração antiga conflitante, identificação em
      duas colunas, fontes legais recolhidas, etapa de suplementos só quando o
      tipo de análise é suplemento. */
(function(){
 if(window.__rotulagemMelhorias)return;window.__rotulagemMelhorias=true;
 var $=function(s,r){return (r||document).querySelector(s)};
 function dig(s){return String(s||'').replace(/\D/g,'')}
 function status(msg){var s=$('#food-record-status');if(s)s.textContent=msg}
 function setCampo(elm,val,forcar){if(!elm||val==null||val==='')return false;if(elm.value&&!forcar)return false;elm.value=val;elm.dispatchEvent(new Event('input',{bubbles:true}));elm.dispatchEvent(new Event('change',{bubbles:true}));return true}
 function rec(id){return $('[data-food-record="'+id+'"]')}

 /* ---------- 1. extração do texto reconhecido ---------- */
 function extrai(t){var r={},m;var txt=String(t||'').replace(/\r/g,'');var uma=txt.replace(/\s+/g,' ');
  m=uma.match(/ingredientes?\s*:\s*(.+?)(?:\.\s*(?=al[ée]rg|cont[ée]m|n[ãa]o\s+cont[ée]m|pode\s+conter|informa[çc][ãa]o\s+nutricional|conservar|validade|lote|fabricado|$)|\s(?=al[ée]rgicos?\s*:)|\s(?=cont[ée]m\s+gl[úu]ten|n[ãa]o\s+cont[ée]m\s+gl[úu]ten)|$)/i);
  if(m)r.ingredientes=m[1].trim().replace(/\s*\.$/,'').slice(0,1500);
  m=uma.match(/\blote\s*[:.\-]?\s*([A-Z0-9][A-Z0-9\-\/.]{1,20})/i);if(m)r.lote=m[1].replace(/[.\-\/]$/,'');
  m=uma.match(/\b(?:val(?:idade)?|venc(?:imento)?|consumir\s+at[ée])\s*[:.\-]?\s*(\d{2}[\/.\-]\d{2}[\/.\-]\d{2,4}|\d{2}[\/.\-]\d{4}|\d{2}\s*(?:jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\w*\s*\d{2,4})/i);if(m)r.validade=m[1];
  m=uma.match(/\b(\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2})\b/);if(m&&dig(m[1]).length===14)r.cnpj=m[1];
  m=uma.match(/\b(?:reg(?:istro)?\.?\s*(?:no?\s*)?(?:m\.?\s*s\.?|anvisa)|m\.?\s*s\.?)\s*(?:n[º°o.]*\s*)?[:.\-]?\s*([\d][\d.\-\/]{7,18}\d)/i);if(m)r.registro=m[1];
  return r}
 /* só o que a equipe confirmou vira constatação; o resto entra como lista do que falta conferir */
 function levaAvaliacao(av,feitos){var A='— Avaliação por foto —',Z='— fim da avaliação por foto —';
  function troca(id,linhas){var c=rec(id);if(!c)return false;var v=c.value,i=v.indexOf(A),j=v.indexOf(Z);if(i>=0&&j>i)v=(v.slice(0,i)+v.slice(j+Z.length));v=v.trim();
   if(linhas.length)v=(v?v+'\n\n':'')+A+'\n'+linhas.join('\n')+'\n'+Z;if(v===c.value.trim())return false;return setCampo(c,v,true)||!v&&(c.value='',c.dispatchEvent(new Event('input',{bubbles:true})),true)}
  var f=av.confirmados.map(function(c){return '- '+c.fato+(c.achado?' Lido no rótulo: “'+c.achado+'”.':'')});
  if(f.length&&av.pendentes.length)f.push('Ainda não conferido: '+av.pendentes.map(function(p){return p.titulo.toLowerCase()}).join('; ')+'.');
  if(troca('facts',f))feitos.push(av.confirmados.length+' constatação(ões) confirmada(s)');
  var vis={},n=[];av.confirmados.forEach(function(c){c.normas.forEach(function(x){if(!vis[x]){vis[x]=1;n.push('- '+x)}})});if(troca('legal',n))feitos.push('normas');
  var k=rec('conclusion');if(k&&av.confirmados.length&&(!k.value||k.value==='Dados insuficientes')&&setCampo(k,'Não conforme',true))feitos.push('conclusão “Não conforme”')}
 function usarNoFormulario(m){var fr=m.querySelector('iframe');var doc=fr&&fr.contentDocument;if(!doc)return false;
  var bruto=(doc.getElementById('rt-bruto')||{}).value||'';if(!bruto.trim())return false;
  var feitos=[],mantidos=[],ot=rec('originalText'),ta=$('#rot-ingr'),d=extrai(bruto),ja=[];
  if(ot&&ot.value.trim()&&ot.value.trim()!==bruto.trim())ja.push('o texto do rótulo');
  if(ta&&d.ingredientes&&ta.value.trim()&&ta.value.trim()!==d.ingredientes)ja.push('a lista de ingredientes');
  var troca=!ja.length||confirm('A ficha já tem '+ja.join(' e ')+'. Substituir pelo que foi lido nestas fotos?');
  if(ot&&(troca||!ot.value.trim())&&setCampo(ot,bruto,true))feitos.push('texto do rótulo');
  if(ta&&d.ingredientes&&(troca||!ta.value.trim())){setCampo(ta,d.ingredientes,true);feitos.push('lista de ingredientes')}
  function leva(c,v,nome){if(!c||v==null||v==='')return false;if(setCampo(c,v)){feitos.push(nome);return true}if(String(c.value).trim()!==String(v).trim())mantidos.push(nome+' (na ficha: '+c.value+'; na foto: '+v+')');return false}
  leva(rec('lot'),d.lote,'lote');leva(rec('expiry'),d.validade,'validade');leva(rec('cnpj'),d.cnpj,'CNPJ');leva(rec('registration'),d.registro,'registro');
  var av=doc.defaultView.RotuloResultado&&doc.defaultView.RotuloResultado(),n=av&&av.nutricao||{};
  if(leva($('#nt-porcao'),n.porcao,'porção')){var u=$('#nt-unidade');if(u&&n.unidade&&u.value!==n.unidade){u.value=n.unidade;u.dispatchEvent(new Event('change',{bubbles:true}))}}
  leva($('#nt-acucar'),n.acucar,'açúcares adicionados');leva($('#nt-gordura'),n.gordura,'gorduras saturadas');leva($('#nt-sodio'),n.sodio,'sódio');
  if(av)levaAvaliacao(av,feitos);
  status('');resumo(feitos,mantidos);return true}
 /* depois de levar: o que entrou, o que ficou como estava e para onde seguir */
 function resumo(feitos,mantidos){var st=$('#food-record-status');if(!st)return;var c=$('#rm-foto-fim');if(!c){c=document.createElement('div');c.id='rm-foto-fim';c.setAttribute('role','status');c.tabIndex=-1;st.parentNode.insertBefore(c,st.nextSibling)}c.textContent='';
  function p(t,b){var x=document.createElement(b?'b':'p');x.textContent=t;c.appendChild(x)}
  p(feitos.length?'Avaliação levada para a ficha':'A foto não trouxe dados novos para a ficha',true);
  if(feitos.length)p('Preenchido: '+feitos.join(', ')+'. Confira com o rótulo antes de concluir.');
  if(mantidos.length)p('Ficou como estava na ficha: '+mantidos.join('; ')+'. Se for outro produto, use “Nova análise do produto” antes.');
  var l=document.createElement('div');[['Conferir a identificação','food-identificacao'],['Ir para a conclusão e o relatório','food-conclusao'],['Voltar à avaliação da foto','']].forEach(function(x){var b=document.createElement('button');b.type='button';b.textContent=x[0];
   b.onclick=function(){if(!x[1]){var o=$('#food-ocr');if(o)o.click();return}var a=document.getElementById(x[1]);if(a){a.open=true;solta();a.scrollIntoView({block:'start',behavior:'instant'})}};l.appendChild(b)});c.appendChild(l);
  c.focus({preventScroll:true})}
 /* sem animação: a volta no histórico interrompe a rolagem suave e a tela ficaria no meio da ficha */
 /* o preenchimento dispara “change”, e campo/ancora.js seguraria a tela no campo preenchido */
 function solta(){try{document.dispatchEvent(new CustomEvent('uvis-padrao:vai'))}catch(e){}}
 function aoResumo(){var c=$('#rm-foto-fim');solta();if(c)c.scrollIntoView({block:'center',behavior:'instant'})}

 /* leitor aberto por cima do módulo; cada etapa é uma entrada do histórico ({rt: pilha de etapas}) */
 var pilha=[],chega=null;
 function modal(){return $('#food-ocr-modal')}
 function leitor(){var m=modal(),f=m&&m.querySelector('iframe');try{return f&&f.contentWindow&&f.contentWindow.RotuloPasso||null}catch(e){return null}}
 function grava(nova,troca){try{history.scrollRestoration='manual';history[troca?'replaceState':'pushState']({rt:nova},'');pilha=nova;return true}catch(e){return false}}
 function esconde(){var m=modal();if(m)m.hidden=true}
 function abre(){var m=modal();if(!m)return;m.hidden=false;var l=leitor(),n=l?l.atual():1;if(!pilha.length)grava([n])}
 function sai(){var k=pilha.length;pilha=[];esconde();if(k)try{history.go(-k)}catch(e){}}
 window.RotuloFoto={
  entra:function(n){return pilha.length?grava(pilha.concat(n)):false},
  volta:function(n){if(!pilha.length)return false;var i=pilha.lastIndexOf(n,pilha.length-2);if(i<0){grava(pilha.slice(0,-1).concat(n),true);return false}try{history.go(i-pilha.length+1);return true}catch(e){return false}},
  usa:function(){var m=modal();if(m&&usarNoFormulario(m)){chega=aoResumo;sai();aoResumo()}},
  word:function(b){return window.RoteiroDocuments&&RoteiroDocuments.downloadBlocks(b,'Avaliacao_rotulo')}};
 window.addEventListener('popstate',function(e){var r=e.state&&e.state.rt,m=modal();if(!m)return;
  if(!r||!r.length){pilha=[];esconde();if(chega){var c=chega;chega=null;c();requestAnimationFrame(c)}return}pilha=r;m.hidden=false;var l=leitor();if(l)l.mostra(r[r.length-1])});
 /* reabrir mostra a avaliação onde estava, em vez de recarregar o leitor */
 document.addEventListener('click',function(e){if(e.target&&e.target.id==='food-ocr'&&modal()){e.preventDefault();e.stopImmediatePropagation();abre()}},true);
 /* “Nova análise do produto” apaga também a avaliação guardada pelo leitor */
 var nova=false;document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('button');if(b&&/^Nova análise do produto$/.test(b.textContent.trim()))nova=true},true);
 window.addEventListener('pagehide',function(){try{if(nova&&localStorage.getItem('alimentos-ficha-v1')===null)localStorage.removeItem('alimentos-rotulo-foto-v1')}catch(e){}});
 function prepararModal(){var m=modal();if(!m||m.dataset.rm)return;var head=m.querySelector('.food-ocr-head'),fechar=m.querySelector('#food-ocr-close');if(!head||!fechar)return;m.dataset.rm='1';
  var tt=head.querySelector('strong,b,h2,h3');if(tt&&/Leitura automática/.test(tt.textContent))tt.textContent='Rótulo por foto';
  fechar.onclick=sai;abre()}
 new MutationObserver(prepararModal).observe(document.body,{childList:true});

 /* ---------- 2. busca inteligente ---------- */
 function cnpjOk(n){if(n.length!==14||/^(\d)\1+$/.test(n))return false;function dv(k){var w=k===12?[5,4,3,2,9,8,7,6,5,4,3,2]:[6,5,4,3,2,9,8,7,6,5,4,3,2],s=0;for(var i=0;i<k;i++)s+=+n[i]*w[i];var r=s%11;return r<2?0:11-r}return dv(12)===+n[12]&&dv(13)===+n[13]}
 function gtinOk(n){if([8,12,13,14].indexOf(n.length)<0)return false;var s=0,c=n.slice(0,-1).split('').reverse();c.forEach(function(d,i){s+=+d*(i%2?1:3)});return (10-s%10)%10===+n.slice(-1)}
 function modo(v){var n=dig(v);if(!n||/[a-zà-ÿ]/i.test(v.replace(/^(cnpj|gtin|ean|registro|reg|ms|processo)\s*/i,'')))return null;
  if(n.length===14&&cnpjOk(n))return 'cnpj';
  if(gtinOk(n)&&n.length!==11)return 'gtin';
  if(n.length>=15&&n.length<=17)return 'processo';
  if(n.length>=8&&n.length<=11)return 'registro';
  return null}
 /* o termo digitado na busca inteligente segue para o campo do painel aberto (Suplementos, Aditivos) */
 function preenche(sel,val,k){var i=[].find.call(document.querySelectorAll(sel),function(x){return x.offsetParent});if(!i){if((k||0)<40)setTimeout(function(){preenche(sel,val,(k||0)+1)},100);return}
  i.value=val;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}
 function aditivo(val,k){var ab=[].find.call(document.querySelectorAll('#p-aditivos button,#p-aditivos [role=tab]'),function(x){return x.offsetParent&&/^Por aditivo/.test(x.textContent.trim())});
  if(!ab){if((k||0)<40)setTimeout(function(){aditivo(val,(k||0)+1)},100);return}ab.click();setTimeout(function(){preenche('#p-aditivos input[type=search]',val)},120)}
 function smart(){var q=$('#food-smart-q');if(!q)return;var v=(q.value||'').trim();var md=modo(v);
  if(v&&$('#p-suplementos')&&$('#p-suplementos').classList.contains('on')){preenche('#p-suplementos input[type=search]',v);return}
  if(v&&$('#p-aditivos')&&$('#p-aditivos').classList.contains('on')){aditivo(v.replace(/^ins\s*/i,''));return}if(!md&&/[a-zà-ÿ]{3}/i.test(v)&&!/^ins\b/i.test(v)&&$('#p-produto')&&$('#p-produto').classList.contains('on')){(function tn(k){if(!$('#p-produto .rm-nome')){if(k<30)setTimeout(function(){tn(k+1)},100);return}prepararNome();ativaNome(true);var i=$('#pr-q');if(i)i.value=v;mostraNome(v)})(0);return}if(!md)return;
  (function tenta(k){var t=$('#p-produto .consulta-tipo[data-tipo="'+md+'"]'),i=$('#pr-q');if(!t||!i){if(k<30)setTimeout(function(){tenta(k+1)},100);return}
   t.click();i.value=v;var bt=[].find.call(document.querySelectorAll('#p-produto button'),function(x){return x.textContent.trim()==='Consultar'});if(bt)bt.click()})(0)}
 document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#food-smart-go'))setTimeout(smart,150)});
 document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target&&e.target.id==='food-smart-q')setTimeout(smart,150)});

 /* ---------- 2b. busca por nome (índice indices/nome_alimentos) ---------- */
 var BASE='https://uvisvp.github.io/base-vigilancia/dados/indices/nome_alimentos/',cacheN={};
 function compact(v){return String(v||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'')}
 function jn(c){if(!cacheN[c])cacheN[c]=fetch(BASE+c).then(function(r){if(r.status===404)return null;if(!r.ok)throw Error('Base indisponível ('+r.status+')');return r.json()}).catch(function(e){delete cacheN[c];throw e});return cacheN[c]}
 function frag(q){return jn(q.slice(0,3)+'.json').then(function pass(p,k){k=k||0;if(p&&p.subfragmentado&&k<32){var prof=+p.profundidade;if(q.length<=prof)return p;var nx=p.fragmentos&&p.fragmentos[q.charAt(prof)];if(!nx)return p;return jn(nx).then(function(x){return pass(x,k+1)})}return p})}
 function porNome(txt){var q=compact(txt);if(q.length<3)return Promise.reject(Error('Digite ao menos 3 letras do nome do produto ou da marca.'));
  return frag(q).then(function(p){var vis={},out=[];((p&&p.registros)||[]).forEach(function(x){if(compact(x.termo).indexOf(q)!==0)return;var k=x.registro+'|'+(x.processo||'');if(vis[k])return;vis[k]=1;out.push(x)});
   var pe=function(x){return (compact(x.termo)===q?0:compact(x.produto).indexOf(q)===0?1:2)*2+(/^ativ/i.test(x.situacao)?0:1)};out.sort(function(a,b){return pe(a)-pe(b)});return {itens:out,parcial:!!(p&&p.subfragmentado&&q.length<=+p.profundidade),total:p&&p.total_registros}})}
 var nomeOn=false;
 function prepararNome(){var modos=$('#p-produto .consulta-tipos');if(!modos||modos.querySelector('.rm-nome'))return;
  var b=document.createElement('button');b.type='button';b.className='consulta-tipo rm-nome';b.textContent='Nome ou marca';b.setAttribute('aria-pressed','false');modos.appendChild(b);
  document.querySelectorAll('#p-produto .prov-nota').forEach(function(n){if(/não possui índice por nome/.test(n.textContent))n.textContent='A busca por nome ou marca usa o índice da cópia local dos alimentos registrados ou notificados na Anvisa. Produtos dispensados de registro não constam; ausência na lista não prova irregularidade.'})}
 function ativaNome(on){nomeOn=on;var modos=$('#p-produto .consulta-tipos');if(!modos)return;modos.querySelectorAll('.consulta-tipo').forEach(function(x){var s=x.classList.contains('rm-nome')?on:(on?false:x.classList.contains('on'));x.classList.toggle('on',s);x.setAttribute('aria-pressed',String(s))});
  var i=$('#pr-q');if(on&&i){i.placeholder='ex.: biscoito recheado, nome da marca';i.inputMode='text'}
  /* a legenda do modo acompanha a busca por nome (antes ficava “Registro / notificação” ou “CNPJ”) */
  if(on)[].forEach.call(document.querySelectorAll('#p-produto *'),function(x){if(!x.children.length&&/^Consulta selecionada:/.test(x.textContent))x.textContent='Consulta selecionada: Nome ou marca.'})}
 function mostraNome(txt){var res=$('#pr-res');if(!res)return;res.innerHTML='<div class="info-box">Consultando o índice de nomes…</div>';
  porNome(txt).then(function(r){var it=r.itens.slice(0,60);if(!it.length){res.innerHTML='<div class="aviso-box">Nenhum alimento registrado ou notificado começa com “'+esc(txt)+'”. Tente o início do nome do produto ou da marca, ou use a busca oficial.</div>';return}
   res.innerHTML='<div class="bloco"><h2>'+r.itens.length+' resultado(s) para “'+esc(txt)+'”'+(r.parcial?' — digite mais letras para refinar':'')+'</h2><p class="leg">Toque no produto para abrir a ficha completa pelo registro.</p><div class="rm-nomes">'+it.map(function(x,i){return '<button type="button" data-rm-reg="'+esc(x.registro)+'"><b>'+esc(x.produto)+'</b><span>'+esc([x.marca&&('marca '+x.marca),x.detentor,x.categoria].filter(Boolean).join(' · '))+'</span><span>'+esc(['reg./notif. '+x.registro,x.situacao].filter(Boolean).join(' · '))+'</span></button>'}).join('')+'</div>'+(r.itens.length>60?'<p class="leg">Mostrando 60 de '+r.itens.length+'. Refine o nome.</p>':'')+'</div>'})
  .catch(function(e){res.innerHTML='<div class="erro-box">'+esc(e.message)+'</div>'})}
 function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 document.addEventListener('click',function(e){var t=e.target;if(!t.closest)return;
  if(t.closest('#p-produto .rm-nome')){e.preventDefault();e.stopImmediatePropagation();ativaNome(true);var i=$('#pr-q');if(i)i.focus();return}
  if(t.closest('#p-produto .consulta-tipo')){if(nomeOn){nomeOn=false;var i2=$('#pr-q');if(i2)i2.inputMode='numeric'}$('#p-produto .rm-nome')&&$('#p-produto .rm-nome').classList.remove('on');return}
  var rg=t.closest('[data-rm-reg]');if(rg){var reg=rg.dataset.rmReg,tp=$('#p-produto .consulta-tipo[data-tipo="'+(dig(reg).length>11?'processo':'registro')+'"]');ativaNome(false);if(tp)tp.click();var i3=$('#pr-q');if(i3)i3.value=reg;var bt=[].find.call(document.querySelectorAll('#p-produto button'),function(x){return x.textContent.trim()==='Consultar'});if(bt)bt.click();return}
  if(nomeOn&&t.closest('#p-produto button')&&t.closest('#p-produto button').textContent.trim()==='Consultar'){e.preventDefault();e.stopImmediatePropagation();mostraNome(($('#pr-q')||{}).value||'')}},true);
 document.addEventListener('keydown',function(e){if(nomeOn&&e.key==='Enter'&&e.target&&e.target.id==='pr-q'){e.preventDefault();e.stopImmediatePropagation();mostraNome(e.target.value)}},true);
 (function espera(n){if($('#p-produto .consulta-tipos')){prepararNome();return}if(n<200)setTimeout(function(){espera(n+1)},150)})(0);

 /* ---------- 3. organização da conferência de rótulo ---------- */
 function organizar(){var id=$('#food-identificacao');if(!id)return false;
  document.querySelectorAll('#p-rotulo details.bloco h2').forEach(function(h){var t=h.textContent;if(/^\d+\.\s+/.test(t))h.textContent=t.replace(/^\d+\.\s+/,'')});
  if(!id.querySelector('.rm-grid')){var g=document.createElement('div');g.className='rm-grid';var ls=[].filter.call(id.children,function(x){return x.tagName==='LABEL'&&x.querySelector('[data-food-record]')});if(ls.length){id.insertBefore(g,ls[0]);ls.forEach(function(l){g.appendChild(l)})}}
  var nr=$('#p-rotulo .normas-rotulo');if(nr&&!nr.closest('.rm-fontes')){var d=document.createElement('details');d.className='rm-fontes';d.innerHTML='<summary>Fontes legais citadas nesta conferência</summary>';nr.parentNode.insertBefore(d,nr);d.appendChild(nr);var h=nr.querySelector('h2');if(h)h.style.display='none'}
  var ev=$('#food-evidencias>summary');if(ev&&!/Fotos/.test(ev.textContent))ev.textContent='2. Fotos e leitura do rótulo';
  document.querySelectorAll('#p-rotulo nav.chips .chip').forEach(function(c){if(/^2\. Evid/.test(c.textContent))c.textContent='2. Fotos e leitura do rótulo'});
  document.querySelectorAll('#p-rotulo button').forEach(function(b){var t=b.textContent.trim();if(t==='Ler foto por OCR'||t==='Ler foto do rótulo')b.textContent='📷 Ler rótulo por foto'});
  supl();return true}
 function supl(){var k=rec('kind');var on=!k||k.value==='Suplemento alimentar';var s=$('#food-suplemento');if(s)s.hidden=!on;var nc=(on?'6':'5')+'. Conclusão e relatório';document.querySelectorAll('#p-rotulo nav.chips .chip').forEach(function(c){if(/^5\. Supl/.test(c.textContent))c.hidden=!on;if(/^\d\. Conclus/.test(c.textContent))c.textContent=nc});var cs=$('#food-conclusao>summary');if(cs)cs.textContent=nc}
 document.addEventListener('change',function(e){if(e.target&&e.target.matches&&e.target.matches('[data-food-record="kind"]'))supl()});
 (function espera(n){if(organizar()||n>100)return;setTimeout(function(){espera(n+1)},100)})(0);

 document.head.insertAdjacentHTML('beforeend','<style id="rm-style">.rm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:0 14px}.rm-fontes{margin:14px 0;border:1px solid #dce5e0;border-radius:12px;background:#fff;padding:0 14px}.rm-fontes>summary{cursor:pointer;padding:12px 0;font-weight:800;color:#28573e}.rm-fontes[open]{padding-bottom:10px}.rm-fontes .normas-rotulo{border:0;box-shadow:none;padding:0;margin:0}.food-ocr-head{gap:8px}.food-ocr-head b{flex:1}.rm-nomes{display:grid;gap:6px}.rm-nomes button{text-align:left;padding:10px 12px;border:1px solid #dce5e0;border-radius:10px;background:#fff;cursor:pointer;font:inherit}.rm-nomes button:hover{border-color:#1f7a4d}.rm-nomes b{display:block;color:#1c3d2c}.rm-nomes span{display:block;font-size:.8rem;color:#5c6b63}#food-evidencias label.b{display:block;margin:10px 0;padding:11px 14px;min-height:44px;box-sizing:border-box;text-align:center;border:1px solid #c5d3cb;border-radius:10px;background:#fff;color:#1c3d2c;font-weight:700;cursor:pointer}#food-ocr-close{min-height:44px;padding:7px 16px}@media(max-width:680px){.food-ocr-modal .food-ocr-box{height:100%;border-radius:0}}#rm-foto-fim{border:1px solid #cfe0d6;border-left:5px solid #1f7a4d;border-radius:10px;background:#fff;padding:12px 14px;margin:12px 0;outline:none}#rm-foto-fim b{font-size:1.05rem;color:#1c3d2c}#rm-foto-fim p{margin:6px 0 0}#rm-foto-fim div{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}#rm-foto-fim button{flex:1 1 200px;min-height:44px;border:1px solid #c5d3cb;border-radius:10px;background:#fff;color:#1c3d2c;font:inherit;font-weight:700;padding:8px 12px;cursor:pointer}</style>');
})();
