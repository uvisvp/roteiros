'use strict';
/* Alimentos (inspeção do estabelecimento): o que saiu do perfil não é emitido
   (auditoria de 03/12/2026, mesmo controle da Odontologia). A verificação já
   respondida que fica fora do perfil continua na tela com o aviso; o texto do
   relatório (prévia e Word) usa o perfil estrito e registra quantas ficaram de fora.
   Idempotente. Uso: node scripts/repack-alimentos-emissao.cjs */
const fs = require('node:fs'), path = require('node:path');
const {unpack} = require('./integrated-html.cjs');
const file = path.join(__dirname, '..', 'index.html');
let {html, lz} = unpack(file);
const id = 'app--servicos-alimentacao-roteiro';
const re = new RegExp('(<script type="text/plain" id="' + id + '">)([\\s\\S]*?)(</script>)');
const m = html.match(re); if (!m) throw Error(id);
let a = lz.decompressFromBase64(m[2]);
const ANCORA = 'function saSecoes() {';
const CODIGO = `/* Emissão pelo perfil estrito (auditoria de 03/12/2026): o já respondido que saiu do
   perfil fica na tela para revisão, mas não entra no texto do relatório nem no Word. */
(function () {
  if (typeof pintaRelatorio !== 'function' || pintaRelatorio.__saEmissao) return;
  var ivTela = itensVisiveis, estrito = false;
  itensVisiveis = function () {
    var o = ivTela(); if (!estrito) return o;
    return o.map(function (g) { return { secao: g.secao, itens: g.itens.filter(function (i) { return !saForaDoPerfil(i, g.secao); }) }; })
      .filter(function (g) { return g.itens.length; });
  };
  var pr = pintaRelatorio;
  pintaRelatorio = function (alvo) {
    estrito = true; try { pr.apply(this, arguments); } finally { estrito = false; }
    var fora = 0, secs = [];
    (cfg.sections || []).forEach(function (s) { (s.items || []).forEach(function (i) { if (saForaDoPerfil(i, s)) { fora++; var t = String(s.title || '').replace(/^\\s*\\d+[.)]?\\s*/, ''); if (secs.indexOf(t) < 0) secs.push(t); } }); });
    var ta = alvo && alvo.querySelector && alvo.querySelector('textarea');
    if (fora && ta) {
      var nota = 'Fora do perfil atual: ' + fora + (fora === 1 ? ' verificação respondida antes da mudança do perfil não entra' : ' verificações respondidas antes da mudança do perfil não entram') + ' neste relatório (' + secs.join('; ') + '). Revise-as no roteiro: se ainda se aplicam, ajuste o perfil; se não, marque “Não se aplica”.';
      ta.value = /\\n2 IRREGULARIDADES OBSERVADAS/.test(ta.value) ? ta.value.replace(/\\n2 IRREGULARIDADES OBSERVADAS/, function (x) { return '\\n' + nota + '\\n' + x; }) : ta.value + '\\n' + nota;
    }
  };
  pintaRelatorio.__saEmissao = true;
  /* leitura do estado para conferência (testes e diagnóstico), como o state global da Odontologia */
  window.__uvsSaEstado = function () { return { cfg: cfg, st: st, fora: saForaDoPerfil }; };
})();

` + ANCORA;
if (!a.includes('window.__uvsSaEstado = function')) {
  if (a.includes('pintaRelatorio.__saEmissao = true;')) throw Error('versão anterior do patch: reempacote a partir do index.html anterior');
  if (a.split(ANCORA).length !== 2) throw Error('âncora saSecoes');
  a = a.replace(ANCORA, () => CODIGO);
  const enc = lz.compressToBase64(a); if (lz.decompressFromBase64(enc) !== a) throw Error('round-trip');
  html = html.replace(re, () => m[1] + enc + m[3]);
  fs.writeFileSync(file, html);
}
console.log('repack-alimentos-emissao: relatório pelo perfil estrito, com registro do que ficou fora.');
