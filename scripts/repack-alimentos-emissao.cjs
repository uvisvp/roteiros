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
const CODIGO = `/*SA-EMISSAO-INI*//* Emissão pelo perfil estrito (auditoria de 03/12/2026): o já respondido que saiu do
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
    var cob = { total: 0, aval: 0, nc: 0, na: 0 };
    estrito = true; try { pr.apply(this, arguments); itensVisiveis().forEach(function (g) { g.itens.forEach(function (i) { cob.total++; var v = st.resp[i.id]; if (v) cob.aval++; if (v === 'nao') cob.nc++; if (v === 'na') cob.na++; }); }); } finally { estrito = false; }
    var fora = 0, secs = [];
    (cfg.sections || []).forEach(function (s) { (s.items || []).forEach(function (i) { if (saForaDoPerfil(i, s)) { fora++; var t = String(s.title || '').replace(/^\\s*\\d+[.)]?\\s*/, ''); if (secs.indexOf(t) < 0) secs.push(t); } }); });
    var ta = alvo && alvo.querySelector && alvo.querySelector('textarea');
    /* cobertura (auditoria de 03/12/2026, P1-03): quanto do roteiro foi avaliado; com pendência, minuta */
    if (ta) {
      var pend = cob.total - cob.aval, c = cob.aval - cob.nc - cob.na;
      var linha = 'Cobertura do roteiro: ' + cob.aval + ' de ' + cob.total + ' verificações aplicáveis avaliadas (' + c + ' conforme' + (c === 1 ? '' : 's') + ', ' + cob.nc + ' não conforme' + (cob.nc === 1 ? '' : 's') + ', ' + cob.na + ' não se aplica' + (cob.na === 1 ? '' : 'm') + '); ' + pend + ' não avaliada' + (pend === 1 ? '' : 's') + '.';
      ta.value = ta.value.replace(/\\n1 VERIFICAÇÕES REALIZADAS/, function (x) { return '\\n' + linha + '\\n' + x; });
      if (pend) ta.value = ta.value.replace(/^([^\\n]*\\n)/, function (x) { return x + 'MINUTA — ' + pend + (pend === 1 ? ' verificação aplicável não foi avaliada' : ' verificações aplicáveis não foram avaliadas') + '. Este documento não é o relatório final da inspeção.\\n'; });
    }
    if (fora && ta) {
      var nota = 'Fora do perfil atual: ' + fora + (fora === 1 ? ' verificação respondida antes da mudança do perfil não entra' : ' verificações respondidas antes da mudança do perfil não entram') + ' neste relatório (' + secs.join('; ') + '). Revise-as no roteiro: se ainda se aplicam, ajuste o perfil; se não, marque “Não se aplica”.';
      ta.value = /\\n2 IRREGULARIDADES OBSERVADAS/.test(ta.value) ? ta.value.replace(/\\n2 IRREGULARIDADES OBSERVADAS/, function (x) { return '\\n' + nota + '\\n' + x; }) : ta.value + '\\n' + nota;
    }
  };
  pintaRelatorio.__saEmissao = true;
  /* leitura do estado para conferência (testes e diagnóstico), como o state global da Odontologia */
  window.__uvsSaEstado = function () { return { cfg: cfg, st: st, fora: saForaDoPerfil, pinta: function (el) { return pintaRelatorio(el); } }; };
})();/*SA-EMISSAO-FIM*/

` + ANCORA;
/* versão anterior (sem marcadores) ou atual: retira e insere de novo */
const antes = a;
a = a.replace(/\/\* Emissão pelo perfil estrito \(auditoria de 03\/12\/2026\): o já[\s\S]*?window\.__uvsSaEstado = function \(\) \{[^\n]*\n\}\)\(\);\n\n/, '');
a = a.replace(/\/\*SA-EMISSAO-INI\*\/[\s\S]*?\/\*SA-EMISSAO-FIM\*\/\n\n/, '');
if (a.split(ANCORA).length !== 2) throw Error('âncora saSecoes');
a = a.replace(ANCORA, () => CODIGO);
/* fotos no Word: conta todas as fotos de cada item, como o relatório fotográfico em PDF (antes, uma por item) */
{ const de = 'if(st.fotos&&st.fotos[i.id])nFotos++', para = 'nFotos+=saFotosDe(i.id).length';
  if (!a.includes(para)) { if (a.split(de).length !== 2) throw Error('contagem de fotos'); a = a.replace(de, () => para); } }
if (a !== antes) {
  const enc = lz.compressToBase64(a); if (lz.decompressFromBase64(enc) !== a) throw Error('round-trip');
  html = html.replace(re, () => m[1] + enc + m[3]);
  fs.writeFileSync(file, html);
}
console.log('repack-alimentos-emissao: relatório pelo perfil estrito, com registro do que ficou fora.');
