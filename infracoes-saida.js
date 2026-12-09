/* ——— Aba Infrações: baixar as selecionadas e rascunho do auto de infração (pedido de 09/12/2026) ———
   Injetado pela casca em todos os módulos (bloco rec--infracoes-saida.js). Põe dois botões no alto da
   aba Infrações e gera dois documentos Word, sem depender de biblioteca:
   · “Baixar infrações selecionadas”: cada infração marcada, com a constatação, os dispositivos e o alerta;
   · “Rascunho do auto de infração”: as infrações constatadas e, abaixo, a lista dos dispositivos
     infringidos, cada um uma vez só (agrupados pela norma, artigos em ordem).
   Cada motor entrega as infrações marcadas por um adaptador (lista abaixo, ou window.__uvsInfracoes
   nos motores fechados em closure): {roteiro, meta, itens:[{grupo, texto, constatacao, fundamento, alerta}]}.
   Os dispositivos saem do fundamento de cada infração, sem acrescentar nada: o que não segue o padrão
   “Norma, art. N, …” vai inteiro, como está. */
(function(){
 if(window.UvisInfracoes)return;
 var MIME='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
 function app(){return document.documentElement.getAttribute('data-uvis-app')||''}
 function txt(v){return String(v==null?'':v).replace(/\s+/g,' ').trim()}
 function g(f,d){try{var v=f();return v==null?d:v}catch(e){return d}}

 /* ---------- adaptadores ---------- */
 function lei(c,a,b,d){var f=window.UvsLei;return txt(typeof f==='function'?g(function(){return f(c,a,b,d)},c):c)}
 var ADAPT={
  drogaria:function(){
   if(typeof inventoryData==='undefined'||typeof inventorySelected==='undefined'||!inventoryData)return null;
   return {roteiro:'Drogaria',meta:g(function(){return state.meta},{}),
    itens:inventoryData.filter(function(x){return inventorySelected.has(x.id)}).map(function(x){return {grupo:x.group,texto:x.text,fundamento:x.citation,alerta:x.alert}})}},
  'farmacia-manipulacao':function(){
   if(typeof APP_DATA==='undefined'||typeof state==='undefined'||typeof infraRefs!=='function')return null;
   var sel=state.selectedInfra||[];
   return {roteiro:'Farmácia com manipulação',meta:Object.assign({},state.meta||{},state.identity||{}),
    itens:APP_DATA.infractions.filter(function(x){return sel.indexOf(x.n)>=0}).sort(function(a,b){return a.n-b.n}).map(function(x){
     var dev=infraRefs(x).dev.map(function(r){var d=txt(r.device).replace(/\s*·\s*/g,', ').replace(/^Arts?\./,function(m){return m.toLowerCase()}).replace(/,\s*Item\s/g,', item ');return d?txt(r.law)+', '+d:txt(r.law)});
     return {grupo:g(function(){return APP_DATA.cards[x.block].title},''),texto:x.description,fundamento:dev.join('; ')}})}},
  odontologia:function(){
   if(typeof DATA==='undefined'||typeof state==='undefined'||!state.sel)return null;
   return {roteiro:'Serviço odontológico',meta:state.meta||{},
    itens:DATA.infractions.filter(function(i){return state.sel[i.id]}).map(function(i){return {grupo:i.group,texto:i.text,fundamento:i.citation,alerta:i.alert}})}},
  'servicos-assistenciais':function(){
   if(typeof current==='undefined'||typeof mark!=='function'||!current||!current.inf)return null;
   var nota=function(i){return g(function(){return saved[scope()+'|nota|inf|'+i]},'')};
   return {roteiro:current.titulo||'Serviços assistenciais',meta:g(function(){return meta()},{}),
    itens:current.inf.map(function(it,i){return {it:it,i:i}}).filter(function(x){return mark('inf',x.i)==='SEL'}).map(function(x){
     return {grupo:x.it.g,texto:x.it.i,constatacao:nota(x.i),fundamento:lei(x.it.l,current.id,x.it.g,x.it.i)}})}},
  'servicos-alimentacao-roteiro':function(){
   var e=g(function(){return window.__uvsSaEstado()},null);if(!e||!e.cfg||!e.st)return null;
   var inf=e.st.inf||{};
   return {roteiro:e.cfg.shortTitle||e.cfg.title||'Serviços de alimentação',meta:e.st.meta||{},
    itens:(e.cfg.infractions||[]).filter(function(i){return inf[i.id]}).map(function(i){return {grupo:i.group,texto:i.text,fundamento:lei(i.legal,i.id,i.group,i.text)}})}}
 };
 function dados(){
  var f=typeof window.__uvsInfracoes==='function'?window.__uvsInfracoes:ADAPT[app()];
  var d=f?g(f,null):null;if(!d)return null;
  d.itens=(d.itens||[]).map(function(i){return {grupo:txt(i.grupo),texto:txt(i.texto).replace(/^ATENÇÃO PRIORITÁRIA — /,''),constatacao:txt(i.constatacao),fundamento:txt(i.fundamento),alerta:txt(i.alerta)}});
  return d;
 }

 /* ---------- identificação (as chaves variam de motor para motor) ---------- */
 function campo(m,ks){for(var i=0;i<ks.length;i++){var v=m&&m[ks[i]];if(v!=null&&txt(v))return txt(v)}return ''}
 function dataBr(v){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(v||'');return m?m[3]+'/'+m[2]+'/'+m[1]:txt(v)}
 function hoje(){return new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10)}
 function ident(m){m=m||{};
  var razao=campo(m,['razao','razao_social','razaoSocial','company','name','establishment','estabelecimento','nome']),fant=campo(m,['fantasia','nome_fantasia','nomeFantasia']);
  return {estab:fant&&razao&&fant!==razao?razao+' ('+fant+')':(razao||fant),cnpj:campo(m,['cnpj','CNPJ']),end:campo(m,['endereco','address','logradouro']),
   data:campo(m,['data','date','data_inspecao','dataInspecao','inspectionDate'])||hoje(),curto:fant||razao}}

 /* ---------- dispositivos: “Norma, art. N, § X; Norma, art. M” → um por linha, sem repetir ---------- */
 var NORMA=/^(.*?(?:\d[\d.]*\/\d{2,4}|NBR\s*[\d.\-]+(?::\d{4})?))(?:\s*,\s*|\s+)?(.*)$/;
 function chaveNorma(n){var m=/(\d[\d.]*)\/(\d{2,4})/.exec(n),t=(/^\s*(\S+)/.exec(n)||['',''])[1].toLowerCase();return m?t+'|'+m[1].replace(/\./g,'')+'/'+m[2]:n.toLowerCase().replace(/\s+/g,' ')}
 function unidades(r){
  r=txt(r).replace(/[.;]\s*$/,'');if(!r)return [];
  if(!/^arts?\.\s*\d/i.test(r))return [r];
  var body=r.replace(/^arts?\.\s*/i,''),sep=/\s*,\s*(?:e\s+)?|\s+e\s+/g,toks=[],m,ini=0;
  while((m=sep.exec(body))){toks.push({t:body.slice(ini,m.index),s:ini});ini=m.index+m[0].length}
  toks.push({t:body.slice(ini),s:ini});
  var arts=[],plural=false;
  toks.forEach(function(k){var t=k.t.trim(),novo=false,s=k.s;if(!t)return;
   var a=/^arts?\.\s*/i.exec(t);if(a){novo=true;s+=k.t.indexOf(t)+a[0].length;t=t.slice(a[0].length)}
   else if(/^\d+(?:-[A-Z])?(?:\s+a\s+\d+)?$/.test(t))novo=true;            /* número sem “º”: artigo */
   else if(/^\d+[º°](?:-[A-Z])?$/.test(t))novo=!plural;                    /* “2º” logo após “§§ 1º”: parágrafo */
   if(/^§§/.test(t))plural=true;else if(!/^\d+[º°]$/.test(t))plural=false;
   if(novo||!arts.length)arts.push({s:s,range:/\s+a\s+\d/.test(t)&&/^\d/.test(t)});});
  return arts.map(function(a,i){var fim=i+1<arts.length?arts[i+1].s:body.length,u=body.slice(a.s,fim).replace(/[\s,]*(?:\be\b)?[\s,]*(?:arts?\.\s*)?$/i,'').trim();
   return (a.range?'arts. ':'art. ')+u});
 }
 function numArt(u){var m=/^arts?\.\s*(\d+)/.exec(u);return m?+m[1]:1e9}
 function chaveUn(u){return u.toLowerCase().replace(/[º°]/g,'').replace(/[“”"]/g,'').replace(/\s+/g,' ').replace(/^arts\./,'art.')}
 /* Cláusulas: “;” separa; “, e RDC …” (outra norma) também. Cláusula que menciona mais de uma norma (“c/c”,
    “art. 12 da RDC …”) não é fatiada: vai inteira, para não atribuir artigo à norma errada. Observação depois
    de “ — ” (ex.: “Aplicável quando…”) não é dispositivo: sai da linha e vai para os pontos a conferir. */
 var INI_NORMA='(?:Lei|Decreto|RDC|Resolu[cç][aã]o|Portaria|IN|Instru[cç][aã]o Normativa|Delibera[cç][aã]o|ABNT|NBR)\\b';
 var MENCAO=/\d[\d.]*\/\d{2,4}|NBR\s*\d/g;
 function clausulas(f){
  var out=[];
  txt(f).replace(/\s*·\s*/g,', ').split(/\s*;\s*/).forEach(function(seg){
   seg.split(new RegExp(',?\\s+e\\s+(?='+INI_NORMA+')')).forEach(function(c){c=c.replace(/\s+—\s+.*$/,'').replace(/[.\s]+$/,'').trim();if(c)out.push(c)});
  });
  return out;
 }
 function observacoes(f){var o=[];txt(f).split(/\s*;\s*/).forEach(function(seg){var m=/\s+—\s+(.+)$/.exec(seg);if(m)o.push(m[1].replace(/[.\s]+$/,'')+'.')});return o}
 function dispositivos(fundamentos){
  var normas=[],porChave={};
  function grupo(nome){var ch=chaveNorma(nome),n=porChave[ch];if(!n){n=porChave[ch]={nome:nome,uns:[],vistos:{}};normas.push(n)}return n}
  fundamentos.forEach(function(f){
   var ant=null;
   clausulas(f).forEach(function(c){
    var mencoes=(c.match(MENCAO)||[]).length,m=NORMA.exec(c),inicioArt=/^(arts?\.|§|item|itens|anexo|inciso|alínea|par[aá]grafo)/i.test(c);
    if(mencoes>1||/\bc\/c\b/i.test(c)||(inicioArt&&mencoes>0)){var n0=grupo(c);ant=null;return}   /* inteira */
    var nome,resto;
    if(m&&!inicioArt){nome=m[1].trim();resto=m[2]}
    else if(ant){nome=ant;resto=c}
    else {grupo(c);return}
    ant=nome;var n=grupo(nome);
    unidades(resto).forEach(function(u){var k=chaveUn(u);if(!n.vistos[k]){n.vistos[k]=1;n.uns.push(u)}});
   });
  });
  var out=[];
  normas.forEach(function(n){
   if(!n.uns.length){out.push(n.nome);return}
   n.uns.map(function(u,i){return {u:u,i:i}}).sort(function(a,b){return numArt(a.u)-numArt(b.u)||a.i-b.i}).forEach(function(x){out.push(n.nome+', '+x.u)});
  });
  return out;
 }

 /* ---------- Word (docx mínimo, ZIP sem compressão) ---------- */
 function xe(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]}).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'')}
 function run(t,o){o=o||{};return '<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>'+(o.b?'<w:b/>':'')+(o.i?'<w:i/>':'')+'<w:sz w:val="'+(o.tam||22)+'"/><w:szCs w:val="'+(o.tam||22)+'"/></w:rPr><w:t xml:space="preserve">'+xe(t)+'</w:t></w:r>'}
 function par(partes,o){o=o||{};if(typeof partes==='string')partes=[[partes,o]];
  return '<w:p><w:pPr>'+(o.center?'<w:jc w:val="center"/>':'<w:jc w:val="both"/>')+'<w:spacing w:before="'+(o.antes||0)+'" w:after="'+(o.depois==null?120:o.depois)+'"/>'+(o.recuo?'<w:ind w:left="'+o.recuo+'"'+(o.pendente?' w:hanging="'+o.pendente+'"':'')+'/>':'')+'</w:pPr>'
   +partes.map(function(p){return run(p[0],Object.assign({},o,p[1]||{}))}).join('')+'</w:p>'}
 var CRC=(function(){var t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
 function crc32(u){var c=0xFFFFFFFF;for(var i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
 function zip(arquivos){
  var enc=new TextEncoder(),partes=[],central=[],off=0;
  arquivos.forEach(function(a){
   var nome=enc.encode(a[0]),d=enc.encode(a[1]),crc=crc32(d),h=new DataView(new ArrayBuffer(30)),c=new DataView(new ArrayBuffer(46));
   h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(12,0x21,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nome.length,true);
   c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(14,0x21,true);c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);c.setUint16(28,nome.length,true);c.setUint32(42,off,true);
   partes.push(new Uint8Array(h.buffer),nome,d);central.push(new Uint8Array(c.buffer),nome);off+=30+nome.length+d.length;});
  var tam=central.reduce(function(s,x){return s+x.length},0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,arquivos.length,true);e.setUint16(10,arquivos.length,true);e.setUint32(12,tam,true);e.setUint32(16,off,true);
  return new Blob(partes.concat(central,[new Uint8Array(e.buffer)]),{type:MIME});
 }
 function docx(corpo,titulo){
  var X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return zip([
   ['[Content_Types].xml',X+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
   ['_rels/.rels',X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
   ['docProps/core.xml',X+'<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>'+xe(titulo)+'</dc:title><dc:creator>Vigilância Sanitária</dc:creator></cp:coreProperties>'],
   ['word/document.xml',X+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+corpo+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1418" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>']
  ]);
 }

 /* ---------- documentos ---------- */
 function cabecalho(titulo,d,id,aviso){
  var h=par(titulo,{b:1,tam:28,center:1,depois:60})+par(d.roteiro||'',{center:1,tam:22,depois:200});
  if(aviso)h+=par(aviso,{i:1,tam:18,depois:200});
  h+=par('IDENTIFICAÇÃO',{b:1,antes:120});
  [['Estabelecimento',id.estab],['CNPJ',id.cnpj],['Endereço',id.end],['Data da inspeção',dataBr(id.data)]].forEach(function(l){if(l[1])h+=par([[l[0]+': ',{b:1}],[l[1]]],{depois:60})});
  return h;
 }
 function documentoLista(d){
  var id=ident(d.meta),grupos=[],h=cabecalho('INFRAÇÕES SANITÁRIAS SELECIONADAS',d,id,d.itens.length+' infração(ões) selecionada(s) na aba Infrações.'),n=0;
  d.itens.forEach(function(i){if(grupos.indexOf(i.grupo)<0)grupos.push(i.grupo)});
  grupos.forEach(function(gr){
   if(gr)h+=par(gr.toUpperCase(),{b:1,antes:240});
   d.itens.filter(function(i){return i.grupo===gr}).forEach(function(i){
    h+=par((++n)+'. '+i.texto,{b:1,antes:120,depois:60,recuo:360,pendente:360});
    if(i.constatacao)h+=par([['Constatação: ',{b:1}],[i.constatacao]],{recuo:360,depois:40});
    if(i.fundamento)h+=par([['Dispositivos: ',{b:1}],[i.fundamento]],{recuo:360,depois:40});
    if(i.alerta)h+=par([['Atenção: ',{b:1}],[i.alerta]],{recuo:360,depois:40,i:1});
   });
  });
  return docx(h,'Infrações sanitárias selecionadas');
 }
 function documentoAuto(d){
  var id=ident(d.meta),h=cabecalho('RASCUNHO DO AUTO DE INFRAÇÃO',d,id,'Rascunho para conferência antes da lavratura: confira o fato constatado e os dispositivos de cada infração.');
  h+=par('1 INFRAÇÕES CONSTATADAS',{b:1,antes:240});
  d.itens.forEach(function(i,k){
   h+=par((k+1)+'. '+i.texto,{recuo:360,pendente:360,depois:60});
   if(i.constatacao)h+=par([['Constatação: ',{b:1}],[i.constatacao]],{recuo:360,depois:60});
  });
  var L=dispositivos(d.itens.map(function(i){return i.fundamento}).filter(Boolean));
  h+=par('2 DISPOSITIVOS INFRINGIDOS',{b:1,antes:240});
  if(L.length)L.forEach(function(x){h+=par(x,{recuo:360,depois:40})});
  else h+=par('As infrações selecionadas não trazem dispositivo.',{i:1});
  var al=[];d.itens.forEach(function(i,k){if(i.alerta)al.push('Infração '+(k+1)+': '+i.alerta);observacoes(i.fundamento).forEach(function(o){al.push('Infração '+(k+1)+': '+o)})});
  if(al.length){h+=par('3 PONTOS A CONFERIR ANTES DA LAVRATURA',{b:1,antes:240});al.forEach(function(x){h+=par(x,{recuo:360,depois:60})})}
  return docx(h,'Rascunho do auto de infração');
 }
 function slug(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,40)}
 function nome(pref,d){var id=ident(d.meta);return [pref,slug(d.roteiro),slug(id.curto)||'estabelecimento',String(id.data).slice(0,10)].filter(Boolean).join('_')+'.docx'}
 function baixa(blob,n){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=n;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},2000)}
 function gera(tipo){
  var d=dados();
  if(!d){alert('As infrações ainda estão carregando. Tente de novo em instantes.');return null}
  if(!d.itens.length){alert('Nenhuma infração selecionada. Marque as infrações constatadas antes de baixar.');return null}
  var blob=tipo==='auto'?documentoAuto(d):documentoLista(d),n=nome(tipo==='auto'?'Rascunho_auto_infracao':'Infracoes_selecionadas',d);
  baixa(blob,n);return {nome:n,blob:blob};
 }

 /* ---------- botões no alto da aba Infrações ---------- */
 var BARRA='<div class="uvs-inf-saida" role="group" aria-label="Documentos das infrações selecionadas" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px;padding:10px 12px;border:1px solid #d7dee3;border-radius:12px;background:#f7f9fa">'
  +'<button type="button" data-uvs-inf="lista" style="min-height:44px;padding:8px 14px;border:1.5px solid #1d4e6b;border-radius:10px;background:#fff;color:#1d4e6b;font:inherit;font-weight:700;cursor:pointer">Baixar infrações selecionadas</button>'
  +'<button type="button" data-uvs-inf="auto" style="min-height:44px;padding:8px 14px;border:1.5px solid #1d4e6b;border-radius:10px;background:#1d4e6b;color:#fff;font:inherit;font-weight:700;cursor:pointer">Rascunho do auto de infração</button>'
  +'<small style="flex:1 1 220px;color:#4a5a66;line-height:1.35">Word com as infrações marcadas. O rascunho do auto lista as infrações e, abaixo, os dispositivos infringidos, sem repetir.</small></div>';
 function alvo(){
  var ph=document.querySelector('[data-uvs-inf-saida]');if(ph)return {el:ph,onde:'dentro'};
  if(window.UvisPadrao&&UvisPadrao.estado&&g(function(){return UvisPadrao.estado().aba},'')==='infracoes'){var a=document.getElementById('pu-aba');if(a)return {el:a,onde:'inicio'}}
  var m=document.getElementById('infraList');if(m&&m.offsetParent!==null)return {el:m,onde:'antes'};
  return null;
 }
 function instala(){
  var a=alvo();if(!a)return;
  var tem=a.onde==='antes'?(a.el.previousElementSibling&&a.el.previousElementSibling.classList.contains('uvs-inf-saida')):a.el.querySelector(':scope > .uvs-inf-saida');
  if(tem)return;
  var w=document.createElement('div');w.innerHTML=BARRA;var b=w.firstChild;
  if(a.onde==='antes')a.el.parentNode.insertBefore(b,a.el);else a.el.insertBefore(b,a.el.firstChild);
 }
 var agendado=false;
 function agenda(){if(agendado)return;agendado=true;(window.requestAnimationFrame||setTimeout)(function(){agendado=false;instala()})}
 document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-uvs-inf]');if(!b)return;e.preventDefault();gera(b.getAttribute('data-uvs-inf'))});
 function inicia(){instala();new MutationObserver(agenda).observe(document.body||document.documentElement,{childList:true,subtree:true})}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',inicia);else inicia();
 window.UvisInfracoes={dados:dados,dispositivos:dispositivos,clausulas:clausulas,gera:gera,documentoAuto:documentoAuto,documentoLista:documentoLista};
})();
