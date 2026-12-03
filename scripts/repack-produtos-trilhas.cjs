'use strict';
/* Produtos: um rascunho por trilha (auditoria de 03/12/2026, P0-01). Fabricante,
   atacadista/distribuidor e transportador gravavam no mesmo rascunho: uma
   irregularidade do fabricante saía no relatório do transportador.
   1. Módulo (app--produtos-correlatos): logo após o ROTEIRO_CONFIG, as chaves do
      roteiro passam a ter o sufixo "::trilha" (rascunho, POP-O-SNVS-013, capa,
      relatório, prévia, checklist por ponto) e o storageKey (que também separa as fotos) idem. O
      rascunho antigo é migrado pela casca (inspecoes-salvas.js, migraProdutos).
   2. Motor roteiro-guiado: o Word sai com roteiro, atividade, estabelecimento e
      data no nome, em vez de “Produtos.docx” para as três trilhas.
   Idempotente. Uso: node scripts/repack-produtos-trilhas.cjs */
const fs = require('node:fs'), path = require('node:path');
const {unpack} = require('./integrated-html.cjs');
const file = path.join(__dirname, '..', 'index.html');
let {html, lz} = unpack(file);
function bloco(id, fn) {
  const re = new RegExp('(<script type="text/plain" id="' + id.replace(/[.]/g, '\\.') + '">)([\\s\\S]*?)(</script>)');
  const m = html.match(re); if (!m) throw Error(id);
  const a = lz.decompressFromBase64(m[2]); if (!a) throw Error('descompactação ' + id);
  const b = fn(a); if (b === a) return;
  const enc = lz.compressToBase64(b); if (lz.decompressFromBase64(enc) !== b) throw Error('round-trip ' + id);
  html = html.replace(re, () => m[1] + enc + m[3]);
}
const SCRIPT = `<script id="prod-trilha-js">(function(){
  /* Um rascunho por trilha: as chaves do roteiro recebem o sufixo "::trilha". */
  var MAPA={fabricante:'fabricante',fab_cosm:'fabricante',atacadista:'distribuidor',distribuidor:'distribuidor',distribuidora:'distribuidor',transportadora:'transportador',transportador:'transportador'};
  var q=new URLSearchParams(window.__QS||location.search),t=MAPA[(q.get('atividade')||'').toLowerCase()]||'';
  if(!t)return;window.__prodTrilha=t;
  var BASE=['uvis-produtos-v2','uvis-produtos-pop13-v1','uvis-produtos-pop13-capa-v1','uvis-produtos-pop13-report-v1','uvis-previa-produtos-correlatos','uvis-pontos-produtos-correlatos'];
  var k=function(x){return BASE.indexOf(x)>=0?x+'::'+t:x};
  var S=Storage.prototype,g=S.getItem,s=S.setItem,r=S.removeItem;
  S.getItem=function(x){return g.call(this,k(x))};S.setItem=function(x,v){return s.call(this,k(x),v)};S.removeItem=function(x){return r.call(this,k(x))};
  if(window.ROTEIRO_CONFIG)window.ROTEIRO_CONFIG.storageKey='uvis-produtos-v2::'+t;
})();</script>`;
bloco('app--produtos-correlatos', a => {
  if (a.includes('<script id="prod-trilha-js">')) return a.replace(/<script id="prod-trilha-js">[\s\S]*?<\/script>/, () => SCRIPT);
  const i = a.indexOf('window.ROTEIRO_CONFIG='); if (i < 0) throw Error('ROTEIRO_CONFIG');
  const f = a.indexOf(';</script>', i); if (f < 0) throw Error('fim do ROTEIRO_CONFIG');
  const fim = f + ';</script>'.length;
  return a.slice(0, fim) + '\n  ' + SCRIPT + a.slice(fim);
});
bloco('rec--roteiro-guiado.js', a => {
  const de = "await RoteiroDocuments.downloadElement($('#print-body'),cfg.shortTitle||'Relatorio');return}";
  const para = "await RoteiroDocuments.downloadElement($('#print-body'),[cfg.shortTitle||'Relatorio',typeDef()?.label,state.meta.establishment,new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10)].filter(Boolean).join('_').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^A-Za-z0-9-]+/g,'_').replace(/^_|_$/g,'').slice(0,120));return}";
  if (a.includes(para)) return a;
  if (a.split(de).length !== 2) throw Error('nome do Word do roteiro-guiado');
  return a.replace(de, () => para);
});
/* 3. Painel “Salvas” (casca): chaves e fotos da trilha aberta, migração do rascunho
   antigo e das salvas antigas. Aplica, sobre o bloco já injetado (que recebe os
   roteiros registrados por casca-apps.cjs), as mesmas mudanças de inspecoes-salvas.js. */
{ const R = /<script id="inspecoes-salvas">[\s\S]*?<\/script>/; const m = html.match(R); if (!m) throw Error('bloco inspecoes-salvas');
  let t = m[0];
  if (!t.includes('var TRILHA_QS=')) {
    for (const [de, para] of JSON.parse(fs.readFileSync(path.join(__dirname, 'produtos', 'salvas-trilhas.json'), 'utf8'))) {
      const n = t.split(de).length - 1; if (n !== 1) throw Error('Salvas: trecho encontrado ' + n + ' vezes: ' + de.slice(0, 70));
      t = t.replace(de, () => para);
    }
    html = html.replace(R, () => t);
  } }
fs.writeFileSync(file, html);
console.log('repack-produtos-trilhas: rascunho por trilha e nome do Word com atividade, estabelecimento e data.');
