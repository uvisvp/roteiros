'use strict';
/* Roteiro corrido (Drogaria e Atacadista de medicamentos): rolagem contínua por todas as etapas,
   barra de temas, assistente e busca por dicionário. Idempotente. Uso: node scripts/repack-roteiro-corrido.cjs
   1. blocos rec--corrido.js (motor de busca + camada + estilo) e rec--glossario.json;
   2. casca: portas para a camada (as funções do roteiro não mudam) e a injeção nos dois roteiros;
   Fontes: roteiro-corrido/. As orientações por item (saber mais, POP 23, transporte) ficam nos seus próprios arquivos. */
const fs = require('node:fs'), path = require('node:path');
const {unpack} = require('./integrated-html.cjs');
const root = path.join(__dirname, '..'), file = path.join(root, 'index.html');
const le = f => fs.readFileSync(path.join(root, 'roteiro-corrido', f), 'utf8');
let {html, lz, blocks} = unpack(file);
function bloco(id, src) {
  const enc = lz.compressToBase64(src); if (lz.decompressFromBase64(enc) !== src) throw Error('round-trip ' + id);
  const tag = '<script type="text/plain" id="' + id + '">' + enc + '</script>';
  const re = new RegExp('<script type="text/plain" id="' + id.replace(/[.]/g, '\\.') + '">[\\s\\S]*?</script>');
  if (re.test(html)) html = html.replace(re, () => tag);
  else { const ancora = '<script type="text/plain" id="rec--uvis-layout.css">'; if (html.split(ancora).length !== 2) throw Error('âncora rec--uvis-layout.css'); html = html.replace(ancora, () => tag + '\n' + ancora); }
}
/* trechos que uma troca posterior deste mesmo arquivo volta a alterar */
const FEITAS = {
  'casca: posição ao responder': 'if(window.__p2&&__p2.ativo()||window.UvisPadrao&&UvisPadrao.corrido',
  'casca: injeção do roteiro corrido': " || padraoApps.includes(app)){\n      var corrido=",
  'casca: roteiro corrido nos demais': " || app==='farmacia-manipulacao' || padraoApps.includes(app)){\n      var corrido="
};
function troca(de, para, rot) { if (html.includes(para) || FEITAS[rot] && html.includes(FEITAS[rot])) return; if (html.split(de).length !== 2) throw Error('Trecho não localizado de forma única: ' + rot); html = html.replace(de, () => para); }

/* 1 */
bloco('rec--corrido.js', le('motor.js') + 'window.__p2Motor=Motor;window.__p2Css=' + JSON.stringify(le('camada.css')) + ';\n' + le('painel.js') + le('camada.js'));
bloco('rec--corrido-padrao.js', le('motor.js') + 'window.__p2Motor=Motor;window.__p2Css=' + JSON.stringify(le('camada.css') + le('padrao.css')) + ';\n' + le('painel.js') + le('padrao.js'));
bloco('rec--glossario.json', JSON.stringify(JSON.parse(le('glossario.json'))));

/* tela inicial: busca de perguntas, CNPJ e produto; em andamento e guardadas */
bloco('rec--corrido-indice.json', le('indice.json'));
{ const src = fs.readFileSync(path.join(root, 'leitor', 'bibliotecas.js'), 'utf8') + le('motor.js') + 'var INICIO_CSS=' + JSON.stringify(le('inicio.css')) + ';\n' + le('inicio.js'), tag = '<script id="uvs-inicio">(function(){' + src.replace(/<\/(script)/gi, '<\\/$1') + '})();</script>', re = /<script id="uvs-inicio">[\s\S]*?<\/script>/, a = '<script id="uvs-campo-uso">';
  if (re.test(html)) html = html.replace(re, () => tag); else { const i = html.indexOf('</script>', html.indexOf(a)) + 9; if (html.split(a).length !== 2) throw Error('âncora uvs-campo-uso'); html = html.slice(0, i) + '\n' + tag + html.slice(i); } }

/* leitor de documentos no aparelho: a ponte entra em todos os roteiros e o módulo é aberto pela casca (que o service worker controla) */
bloco('rec--leitor.js', ['ponte.js', 'conferencia.js'].map(f => fs.readFileSync(path.join(root, 'leitor', f), 'utf8')).join('\n'));
/* aplicado depois da base comprimida e, por isso, antes dela no módulo; o trecho de repack-base-gz.cjs não muda */
troca("    s = s.replace(/<head[^>]*>/i, function(h){ return h + '<scr'+'ipt>' + rec('rec--base-gz.js') + '</scr'+'ipt>'; });\n", "    s = s.replace(/<head[^>]*>/i, function(h){ return h + '<scr'+'ipt>' + rec('rec--leitor.js') + '</scr'+'ipt>'; });\n    window.__uvsLeitor = window.__uvsLeitor || function(){ return import(new URL('./leitor/1/leitor.js', location.href).href); };\n    s = s.replace(/<head[^>]*>/i, function(h){ return h + '<scr'+'ipt>' + rec('rec--base-gz.js') + '</scr'+'ipt>'; });\n", 'leitor de documentos');

/* drogaria-ocr-tools.js vai copiado dentro de outros roteiros: uma leitura segura do aparelho dispensa as repetições */
for (const [id, src] of blocks) { let t = src; if (!t || !t.includes('let qualityScore = 0;')) continue;
  for (const [de, para] of [["      let qualityScore = 0;\n", "      let qualityScore = 0, menorConfianca = 100;\n"], ["        qualityScore += r.quality.score;\n", "        qualityScore += r.quality.score; menorConfianca = Math.min(menorConfianca, r.confidence || 0);\n"], ["      if (!inspectFields(type, merged).missingRequired.length) break;\n", "      if (!inspectFields(type, merged).missingRequired.length) break;\n      // Leitor do aparelho com leitura segura: o campo que falta não está legível no documento, e repetir a mesma imagem não o traz.\n      if (window.Tesseract && window.Tesseract.ultimo === 'aparelho' && menorConfianca >= 88) break;\n"]]) { if (t.split(de).length !== 2) throw Error('leituras repetidas em ' + id); t = t.replace(de, () => para); }
  bloco(id, t); }

/* a leitura documental e a tela de conferência vão copiadas dentro de alguns roteiros: todas as cópias seguem os arquivos-fonte */
{ const fonte = f => fs.readFileSync(path.join(root, f), 'utf8').trim().replace(/\n\/\*med:\w+\*\/$/, ''), PARES = [['drogaria-ocr-tools.js', '/*\n * DROGARIA — leitura documental (OCR)', 'downloadPhotoBook })\n  });\n})();'], ['ocr-padrao.js', '/* ——— OCR padronizado do núcleo de Medicamentos ———', ' window.OcrPadrao={OCR:OCR,FICHAS:FICHAS,ler:ler,ficha:ficha,util:{brParaIso:brParaIso,isoParaBr:isoParaBr}};\n})();'], ['drogaria-review.js', null]];
  for (const [f, ini, fim] of PARES) { const novo = fonte(f); if (!ini) { bloco('rec--' + f, fs.readFileSync(path.join(root, f), 'utf8')); continue; } if (!novo.startsWith(ini) || !novo.endsWith(fim)) throw Error('limites de ' + f);
    for (const [id] of blocks) { const at = lz.decompressFromBase64((html.match(new RegExp('<script type="text/plain" id="' + id.replace(/[.]/g, '\\.') + '">([\\s\\S]*?)</script>')) || [])[1] || ''); if (!at) continue; const a = at.indexOf(ini); if (a < 0) continue; const z = at.indexOf(fim, a); if (z < 0 || at.indexOf(ini, a + 9) >= 0) throw Error('cópia de ' + f + ' em ' + id); const t = at.slice(0, a) + novo + at.slice(z + fim.length); if (t !== at) bloco(id, t); } } }

/* 2 — portas */
troca("var roteiroAnterior=roteiroView;\n", "var roteiroAnterior=roteiroView;window.__p2x={itens:itens,primeiro:conteudoPrimeiro,normal:conteudoNormal};\n", 'Atacadista: itens da seção');
troca("var cardOriginal=card;\n", "var cardOriginal=card;window.__p2x={descritores:descritores,preparar:prepararHtml,original:cardOriginal};\n", 'Drogaria: itens da seção');
troca("var tela=document.querySelector('#content .drg-item-screen');\n          /* o nome do item aberto está no botão marcado da barra (o h2 saiu da tela; sem isso a pergunta sumia) */\n          var titulo=nrm(document.querySelector('#content .drg-level-head [aria-current=\"step\"]')?.textContent);\n          if(tela &&",
  "/* o nome do item aberto está no botão marcado da barra; no roteiro corrido, em cada tema da etapa */\n          var marcado=document.querySelector('#content .drg-level-head [aria-current=\"step\"]');\n          document.querySelectorAll('#content .drg-item-screen').forEach(function(tela){\n          var titulo=nrm(tela.dataset.p2Tit||marcado?.textContent);\n          if(", 'Drogaria: complemento de Controlados por item');
troca("d2.innerHTML=uf;tela.appendChild(d2)\n          }\n", "d2.innerHTML=uf;tela.appendChild(d2)\n          }\n          });\n", 'Drogaria: complemento de Controlados (fim)');
troca("document.querySelectorAll('#content details.drg-hint').forEach(function(h){var k=h.textContent", "document.querySelectorAll('#content details.drg-hint').forEach(function(h){var tm=h.closest('.p2-tema'),k=(tm?tm.dataset.p2Tema:'')+h.textContent", 'Drogaria: orientação repetida por item');
troca("var renderCardOriginal=renderCard;\n", "var renderCardOriginal=renderCard;window.__p2x={itens:itens,conteudo:conteudo,folha:null};\n", 'Manipulação: itens da seção');
troca("$('#cardPanel').innerHTML=item?mostrar(", "$('#cardPanel').innerHTML=__p2x.folha?__p2x.folha(Number(n),lista):item?mostrar(", 'Manipulação: etapa inteira');
troca("evidencia();if(changed)manRolar()};", "evidencia();if(changed&&!__p2x.folha)manRolar()};", 'Manipulação: posição ao abrir a etapa');
troca("  function guardar(e){\n    var t=e.target;if(!t||!t.closest)return;", "  function guardar(e){\n    if(window.__p2&&__p2.ativo())return; /* o roteiro corrido mantém a posição sozinho */\n    var t=e.target;if(!t||!t.closest)return;", 'casca: posição ao responder');
troca("document.addEventListener('click',agendar);document.addEventListener('change',agendar);document.addEventListener('input',agendar);\n        if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',aplicar);", "window.__p2evid=aplicar;document.addEventListener('click',agendar);document.addEventListener('change',agendar);document.addEventListener('input',agendar);\n        if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',aplicar);", 'Atacadista: evidência recolhida');
troca("function iniciar(){estilo();compactar();document", "function iniciar(){window.__p2comp=compactar;estilo();compactar();document", 'Atacadista: pergunta compacta');
/* a camada entra depois de tudo o que o roteiro define */
troca("    return s.indexOf('</head>') >= 0 ? s.replace('</head>', cab + '</head>') : cab + s;\n  }", "    s = s.indexOf('</head>') >= 0 ? s.replace('</head>', cab + '</head>') : cab + s;\n    if(app==='drogaria' || app==='distribuidoras-transportadoras'){\n      var corrido='<scr'+'ipt>window.__p2Dados='+rec('rec--glossario.json').replace(/</g,'\\\\u003c')+'</scr'+'ipt><scr'+'ipt>'+rec('rec--corrido.js').replace(/<\\/(script)/gi,'<\\\\/$1')+'</scr'+'ipt>', fimCorpo=s.lastIndexOf('</body>');\n      s = fimCorpo >= 0 ? s.slice(0,fimCorpo)+corrido+s.slice(fimCorpo) : s+corrido;\n    }\n    return s;\n  }", 'casca: injeção do roteiro corrido');
/* Atacadista: orientações do POP 23 em cada item da tela. O trecho vem de distribuidora-pop23.js, mas o bloco publicado
   recebeu correções posteriores de outros scripts: aqui só a função muda, sem reinjetar os documentos. */
{ const ID = 'app--distribuidoras-transportadoras', re = new RegExp('<script type="text/plain" id="' + ID + '">([\\s\\S]*?)</script>'), app = lz.decompressFromBase64(html.match(re)[1].trim());
  const de = "\n function decora(){\n  const tela=document.querySelector('.dist-section-screen');if(!tela)return;";
  const para = "\n function decora(){window.__p2?__p2.cada(decora1):decora1()}\n function decora1(){\n  const tela=window.__p2?__p2.tela('.dist-section-screen'):document.querySelector('.dist-section-screen');if(!tela)return;";
  if (!app.includes(para)) { if (app.split(de).length !== 2) throw Error('Atacadista: orientações do POP 23'); bloco(ID, app.replace(de, () => para)); } }
/* demais roteiros, no componente padrão: a folha é do componente; aqui entram o painel e as buscas */
troca("    if(app==='drogaria' || app==='distribuidoras-transportadoras'){\n      var corrido=", "    if(app==='drogaria' || app==='distribuidoras-transportadoras' || padraoApps.includes(app)){\n      var corrido=", 'casca: roteiro corrido nos demais');
troca("app==='distribuidoras-transportadoras' || padraoApps.includes(app)){\n      var corrido=", "app==='distribuidoras-transportadoras' || app==='farmacia-manipulacao' || padraoApps.includes(app)){\n      var corrido=", 'casca: roteiro corrido na Manipulação');
troca("rec('rec--corrido.js').replace(", "rec(padraoApps.includes(app)?'rec--corrido-padrao.js':'rec--corrido.js').replace(", 'casca: camada de cada família');
troca("    if(window.__p2&&__p2.ativo())return; /* o roteiro corrido mantém a posição sozinho */", "    if(window.__p2&&__p2.ativo()||window.UvisPadrao&&UvisPadrao.corrido&&UvisPadrao.corrido())return; /* o roteiro corrido mantém a posição sozinho */", 'casca: posição ao responder (componente padrão)');
troca("      s = fimCorpo >= 0 ? s.slice(0,fimCorpo)+corrido+s.slice(fimCorpo) : s+corrido;\n    }\n    return s;\n", "      s = fimCorpo >= 0 ? s.slice(0,fimCorpo)+corrido+s.slice(fimCorpo) : s+corrido;\n    }\n    return window.__uvsLocal ? window.__uvsLocal(s) : s; /* bibliotecas da pasta do aplicativo */\n", 'casca: bibliotecas do aparelho');
fs.writeFileSync(file, html);
console.log('repack-roteiro-corrido: rolagem contínua, assistente e dicionário em todos os roteiros.');
