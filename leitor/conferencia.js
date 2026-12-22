/* Conferência do documento lido: de onde saiu cada dado, QR Code e tipo do documento. Usada pelas duas telas de leitura
   (Drogaria e OCR padronizado). Nada aqui decide: mostra o trecho lido, e quem confirma é o inspetor. */
(function(){
 if(window.LeitorConf)return;
 var JSQR='https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'; /* a casca troca pela cópia da pasta bibliotecas/ (leitor/bibliotecas.js) */
 function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 function sem(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
 function chave(s){return sem(s).replace(/[^a-z0-9]/g,'')}
 var MES=['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];

 /* ---------- de onde saiu ---------- */
 function linhas(raw){var pg=0,compl=false,o=[];String(raw||'').split('\n').forEach(function(t){var m=/^Página (\d+)$/.exec(t.trim());if(m){pg=+m[1];return}if(/^——— Leituras complementares/.test(t)){compl=true;return}if(compl&&/^\[leitura/.test(t))return;if(t.trim())o.push({t:t.trim(),p:pg,compl:compl,k:chave(t)})});return o}
 function origem(raw,valor,rotulo){var L=Array.isArray(raw)?raw:linhas(raw),v=String(valor||'').trim(),k=chave(v),c=[];if(k.length<2)return null;
  var pal=function(x){return ' '+sem(x.t).replace(/[^a-z0-9]+/g,' ')+' '},curto=' '+sem(v).replace(/[^a-z0-9]+/g,' ').trim()+' ';
  c=L.filter(function(x){return k.length<5?pal(x).indexOf(curto)>=0:x.k.indexOf(k)>=0});
  var d=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v)||/^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if(!c.length&&d){if(d[1].length===4)d=[0,d[3],d[2],d[1]];var a=(+d[1])+'de'+MES[d[2]-1]+'de'+d[3],b=('0'+d[1]).slice(-2)+('0'+d[2]).slice(-2),n=[a,b+d[3],b+d[3].slice(2)];c=L.filter(function(x){return n.some(function(y){return x.k.indexOf(y)>=0})})}
  /* valor montado a partir de mais de uma linha: mostra onde ele começa */
  var parte=false;if(!c.length){var pl=v.split(/\n/)[0].split(/\s+/);[3,2].some(function(n){var ini=chave(pl.slice(0,n).join(' '));if(ini.length<7)return true;c=L.filter(function(x){return x.k.indexOf(ini)>=0});return parte=c.length>0})}
  if(!c.length)return null;
  var R=sem(rotulo).split(/[^a-z]+/).filter(function(w){return w.length>3}),nota=function(x){var i=L.indexOf(x),s=x.compl?-5:0,h=sem(x.t),ant=i?sem(L[i-1].t):'';R.forEach(function(w){if(h.indexOf(w)>=0)s+=2;else if(ant.indexOf(w)>=0)s+=1});return s};
  var m=c.map(function(x){return {x:x,n:nota(x)}}).sort(function(a,b){return b.n-a.n})[0].x;
  return {trecho:m.t,pagina:m.p,compl:m.compl,parte:parte}}
 function marca(t,v){var i=sem(t).length===t.length?sem(t).indexOf(sem(v)):-1,n=v.length,cor=function(s){return s};
  if(i<0){var x=t.length>170?t.slice(0,170)+'…':t;return esc(x)}
  var a=Math.max(0,i-60),b=Math.min(t.length,i+n+50);return (a?'…':'')+esc(t.slice(a,i))+'<mark>'+esc(cor(t.slice(i,i+n)))+'</mark>'+esc(t.slice(i+n,b))+(b<t.length?'…':'')}

 /* ---------- tipo do documento ---------- */
 var PERFIL=[
  ['licenca_sanitaria','Licença sanitária',/licenca sanitaria|licenca de funcionamento/,['cmvs','cevs','vigilancia sanitaria','objeto licenciado']],
  ['cli','Certificado de Licenciamento Integrado',/certificado de licenciamento integrado/,['via rapida empresa','junta comercial','licenciamento integrado','jucesp']],
  ['certidao_regularidade_crf','Certidão de Regularidade Técnica (CRF)',/cert(idao|ificado) de regularidade/,['conselho regional de farmacia','crf','responsavel tecnico','farmaceutic']],
  ['avcb_clcb','AVCB ou CLCB',/auto de vistoria do corpo de bombeiros|certificado de licenca do corpo de bombeiros|\bavcb\b|\bclcb\b/,['corpo de bombeiros','policia militar','ocupacao','area construida','projeto']],
  ['danfe_nfe','DANFE / nota fiscal',/\bdanfe\b|documento auxiliar da nota fiscal|nota fiscal eletronica/,['chave de acesso','natureza da operacao','destinatario','emitente','serie']],
  ['controle_pragas_urbanas','Certificado de controle de pragas',/controle (integrado )?de (vetores|pragas)|desinsetizacao|dedetizacao/,['praga','garantia','desratizacao','inseticida','produto']],
  ['higienizacao_caixa_agua','Certificado de limpeza de caixa d’água',/(limpeza|higienizacao|desinfeccao)[^.]{0,40}(caixa|reservatorio)/,['reservatorio','caixa','potabilidade','cloro']],
  ['calibracao_termohigrometro','Certificado de calibração',/certificado de calibracao/,['incerteza','rastreabil','padrao','instrumento','rbc']],
  ['aso','ASO — atestado de saúde ocupacional',/atestado de saude ocupacional/,['apto','medico','funcao','exame']],
  ['afe','Autorização de funcionamento (AFE/AE)',/autorizacao de funcionamento|autorizacao especial/,['anvisa','diario oficial','agencia nacional']]];
 function tipo(raw,escolhido){var L=linhas(raw).filter(function(x){return !x.compl}),corpo=sem(L.map(function(x){return x.t}).join('\n')),topo=sem(L.slice(0,6).map(function(x){return x.t}).join(' ')).slice(0,420),meu=null;
  var a=PERFIL.map(function(p){var h=p[2].test(topo),r={tipo:p[0],titulo:p[1],h:h,n:(h?5:0)+p[3].filter(function(c){return corpo.indexOf(c)>=0}).length};if(p[0]===escolhido)meu=r;return r}).sort(function(x,y){return y.n-x.n});
  if(!meu||meu.h||!a[0].h||a[0]===meu||a[0].n<6||a[0].n-a[1].n<2)return null;return {tipo:a[0].tipo,titulo:a[0].titulo}}

 /* ---------- QR Code ---------- */
 var lib=null;
 function jsqr(){if(window.jsQR)return Promise.resolve(window.jsQR);return lib=lib||new Promise(function(ok){var s=document.createElement('script'),t=setTimeout(function(){lib=null;ok(null)},8000);s.src=JSQR;s.onload=function(){clearTimeout(t);ok(window.jsQR||null)};s.onerror=function(){clearTimeout(t);lib=null;s.remove();ok(null)};document.head.appendChild(s)})}
 function nativo(c){if(!('BarcodeDetector' in window))return Promise.resolve('');return Promise.race([Promise.resolve().then(function(){return new BarcodeDetector({formats:['qr_code']}).detect(c)}).then(function(r){return r&&r[0]&&r[0].rawValue||''}),new Promise(function(ok){setTimeout(ok,3000,'')})]).catch(function(){return ''})}
 function qr(c){return nativo(c).then(function(t){if(t)return t;return jsqr().then(function(J){if(!J)return '';var mx=Math.max(c.width,c.height),v=[1100,1900,2800].filter(function(m,i){return !i||mx>m*.75});
   for(var i=0;i<v.length;i++){var k=Math.min(1,v[i]/mx),q=document.createElement('canvas');q.width=Math.max(1,Math.round(c.width*k));q.height=Math.max(1,Math.round(c.height*k));var g=q.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,q.width,q.height);g.drawImage(c,0,0,q.width,q.height);var d=g.getImageData(0,0,q.width,q.height),r=J(d.data,d.width,d.height,{inversionAttempts:'dontInvert'});q.width=q.height=1;if(r&&r.data)return r.data;if(k===1)break}
   return ''})}).then(function(t){return String(t||'').slice(0,2000)}).catch(function(){return ''})}
 function cartaoQr(t){if(!t)return '';var u=null;try{u=new URL(t.trim());if(!/^https?:$/.test(u.protocol))u=null}catch(e){}
  if(!u)return '<div class="lc-cx"><b>QR Code do documento</b><pre>'+esc(t)+'</pre></div>';
  var gov=/(^|\.)gov\.br$/.test(u.hostname);
  return '<details class="lc-cx"'+(gov?'':' open')+'><summary>QR Code: '+esc(u.hostname)+(gov?' (.gov.br)':'')+'</summary><p>Leva ao site <strong>'+esc(u.hostname)+'</strong>'+(gov?', de domínio .gov.br.':', que não é .gov.br: veja se é mesmo o site do órgão emissor.')+'</p><p class="lc-end">'+esc(u.href)+'</p><a href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">Abrir para verificar (precisa de internet)</a><p>Ler o QR Code não comprova que o documento é autêntico: vale o que constar no site do emissor.</p></details>'}

 /* ---------- tela ---------- */
 function css(){if(document.getElementById('lc-css'))return;var s=document.createElement('style');s.id='lc-css';s.textContent='.lc-campo{display:grid;gap:4px;align-content:start;min-width:0}.lc-org{margin:0;padding:6px 8px;border-left:3px solid #B9C9D6;background:#F4F7FA;font-size:.8rem;line-height:1.4;color:#46555F;overflow-wrap:anywhere}.lc-org mark{background:#FFE9A8;color:inherit;padding:0 1px}.lc-org.lc-nao{border-left-color:#C77700;background:#FFF6E5;color:#5B3F05}.lc-ok{display:flex!important;flex-direction:row!important;align-items:center;gap:8px;min-height:40px;font-size:.86rem;font-weight:600;cursor:pointer}.lc-ok input{width:20px!important;height:20px!important;min-height:0!important;flex:none;margin:0}.lc-cx{display:grid;gap:6px;margin:10px 0;padding:10px 12px;border:1px solid #CFDAE2;border-radius:10px;background:#fff;font-size:.9rem}.lc-cx p{margin:0}.lc-cx summary{min-height:32px;line-height:32px;font-weight:700;cursor:pointer;overflow-wrap:anywhere}.lc-cx p+p,.lc-cx summary+p,.lc-cx a{margin-top:6px}.lc-cx pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:.8rem}.lc-cx a{min-height:40px;display:inline-flex;align-items:center;font-weight:700;color:#1D4E9E}.lc-end{font-size:.78rem;color:#566570;overflow-wrap:anywhere}.lc-aviso{border-color:#E3A33A;background:#FFF6E5;color:#5B3F05}.lc-conta{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;margin:10px 0 4px;font-weight:600;font-size:.9rem}.lc-conta button{min-height:40px;padding:6px 12px;border:1px solid #A9BCCB;border-radius:9px;background:#fff;color:#1B3F73;font:inherit;cursor:pointer}.lc-falta{margin:8px 0 0;color:#8A4B00;font-size:.88rem;font-weight:600}';document.head.appendChild(s)}
 function controles(box){return [].slice.call(box.querySelectorAll('[data-k],[data-value]'))}
 function nome(i){return i.dataset.k||i.dataset.value}
 function pendentes(box){return [].slice.call(box.querySelectorAll('[data-lc-ok]')).filter(function(c){return !c.checked&&!c.closest('.lc-ok').hidden})}
 function conta(box){var e=box.querySelector('[data-lc-conta]');if(!e)return;var t=[].slice.call(box.querySelectorAll('[data-lc-ok]')).filter(function(c){return !c.closest('.lc-ok').hidden}),f=t.filter(function(c){return c.checked}).length;e.textContent=f+' de '+t.length+' dados conferidos';if(f===t.length){var x=box.querySelector('.lc-falta');if(x)x.remove()}}
 /* box: onde estão os campos já desenhados; r: resultado da leitura */
 function monta(box,r){css();var ja=r.source&&r.source.conferidos||[],lido=!!String(r.rawText||'').trim(),L=linhas(r.rawText),rot=r.labels||{},varias=L.some(function(x){return x.p>1}),cab='';
  if(r.tipoParece)cab+='<div class="lc-cx lc-aviso" role="alert"><b>Confira o tipo do documento</b><p>Este documento parece ser “'+esc(r.tipoParece.titulo)+'”, e não “'+esc(r.documentTitle)+'”. É só uma sugestão, pelas palavras do texto.</p></div>';
  cab+=cartaoQr(r.qr);
  var fs=controles(box);if(lido&&fs.length)cab+='<div class="lc-conta"><span data-lc-conta role="status"></span><button type="button" data-lc-todos>Conferi todos</button></div>';
  if(cab)box.insertAdjacentHTML('afterbegin',cab);if(!lido)return;
  fs.forEach(function(i){var k=nome(i),v=i.value.trim(),lb=i.closest('label'),d=document.createElement('div');d.className='lc-campo'+(lb&&lb.classList.contains('ocp-full')?' ocp-full':'');if(!lb)return;lb.parentNode.insertBefore(d,lb);d.appendChild(lb);
   var o=v?origem(L,v,rot[k]||k.replace(/_/g,' ')):null;
   if(v)d.insertAdjacentHTML('beforeend',o?'<p class="lc-org">'+(varias&&o.pagina?'<b>Página '+o.pagina+':</b> ':'')+marca(o.trecho,v)+(o.parte?' <em>(e linhas seguintes)</em>':'')+(o.compl?' <em>(leitura complementar, menos segura)</em>':'')+'</p>':'<p class="lc-org lc-nao">Trecho não localizado no texto lido. Confira este dado com atenção.</p>');
   d.insertAdjacentHTML('beforeend','<label class="lc-ok"'+(v?'':' hidden')+'><input type="checkbox" data-lc-ok="'+esc(k)+'"'+(ja.indexOf(k)>=0?' checked':'')+'>Conferi no documento</label>');
   var c=d.querySelector('[data-lc-ok]');
   i.addEventListener('input',function(){c.closest('.lc-ok').hidden=!i.value.trim();c.checked=!!i.value.trim();conta(box)});c.addEventListener('change',function(){conta(box)})});
  var t=box.querySelector('[data-lc-todos]');if(t)t.onclick=function(){box.querySelectorAll('[data-lc-ok]').forEach(function(c){c.checked=!c.closest('.lc-ok').hidden});conta(box)};conta(box)}
 /* aplicar com dado sem conferência pede um segundo toque */
 function libera(box,btn,r){var p=pendentes(box);if(r&&r.source)r.source.conferidos=[].slice.call(box.querySelectorAll('[data-lc-ok]:checked')).filter(function(c){return !c.closest('.lc-ok').hidden}).map(function(c){return c.dataset.lcOk});
  if(!p.length||btn.dataset.lcForca)return true;var a=box.querySelector('.lc-falta');if(!a){a=document.createElement('p');a.className='lc-falta';a.setAttribute('role','alert');btn.parentNode.insertBefore(a,btn)}
  var n=p.map(function(c){return ((r&&r.labels||{})[c.dataset.lcOk]||c.dataset.lcOk.replace(/_/g,' '))});a.textContent=(n.length>1?'Faltam '+n.length+' dados':'Falta 1 dado')+' sem conferência: '+n.slice(0,5).join(', ')+(n.length>5?' e mais '+(n.length-5):'')+'. Para aplicar assim mesmo, toque de novo.';btn.dataset.lcForca='1';btn.textContent='Aplicar assim mesmo';return false}
 window.LeitorConf={origem:origem,tipo:tipo,qr:qr,monta:monta,libera:libera};
})();
