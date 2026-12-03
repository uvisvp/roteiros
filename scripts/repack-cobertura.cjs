'use strict';
/* Cobertura nos relatórios (auditoria de 03/12/2026, P1-03): todo relatório diz
   quantas verificações aplicáveis foram avaliadas, quantas não se aplicam e quantas
   ficaram sem avaliação; com pendência, o documento sai como MINUTA, e não como
   inspeção encerrada. Aqui: motor roteiro-guiado (Produtos). O motor roteiro-simples
   (Serviços) traz o mesmo quadro em roteiro-simples.js; Odontologia e Alimentos, nos
   scripts de emissão pelo perfil. Idempotente. Uso: node scripts/repack-cobertura.cjs */
const fs = require('node:fs'), path = require('node:path');
const {unpack} = require('./integrated-html.cjs');
const file = path.join(__dirname, '..', 'index.html');
let {html, lz} = unpack(file);
function bloco(id, fn) {
  const re = new RegExp('(<script type="text/plain" id="' + id.replace(/[.]/g, '\\.') + '">)([\\s\\S]*?)(</script>)');
  const m = html.match(re); if (!m) throw Error(id);
  const a = lz.decompressFromBase64(m[2]); const b = fn(a); if (b === a) return;
  const enc = lz.compressToBase64(b); if (lz.decompressFromBase64(enc) !== b) throw Error('round-trip ' + id);
  html = html.replace(re, () => m[1] + enc + m[3]);
}
bloco('rec--roteiro-guiado.js', a => {
  /* redação anterior (até 20261203-1): “N não se aplicam” no relatório contraria a diretriz de 20/10/2026 */
  const velho = 'verificações aplicáveis avaliadas (${c.answered - c.nc - c.na} conforme${c.answered - c.nc - c.na === 1 ? "" : "s"}, ${c.nc} não conforme${c.nc === 1 ? "" : "s"}, ${c.na} não se aplica${c.na === 1 ? "" : "m"}); ';
  const novo = 'verificações avaliadas (${c.answered - c.nc - c.na} conforme${c.answered - c.nc - c.na === 1 ? "" : "s"}, ${c.nc} não conforme${c.nc === 1 ? "" : "s"}, ${c.na} não aplicáve${c.na === 1 ? "l" : "is"}); ';
  if (a.includes(velho)) a = a.split(velho).join(novo);
  const de = '<div class="report-meta">${meta}</div><h3>1 VERIFICAÇÕES REALIZADAS</h3>';
  const para = '${c.pending ? `<p class="report-minuta"><strong>MINUTA — ${c.pending} ${c.pending === 1 ? "verificação aplicável não foi avaliada" : "verificações aplicáveis não foram avaliadas"}. Este documento não é o relatório final da inspeção.</strong></p>` : ""}<div class="report-meta">${meta}</div><p><strong>Cobertura do roteiro:</strong> ${c.answered} de ${c.total} verificações avaliadas (${c.answered - c.nc - c.na} conforme${c.answered - c.nc - c.na === 1 ? "" : "s"}, ${c.nc} não conforme${c.nc === 1 ? "" : "s"}, ${c.na} não aplicáve${c.na === 1 ? "l" : "is"}); ${c.pending} não avaliada${c.pending === 1 ? "" : "s"}.</p><h3>1 VERIFICAÇÕES REALIZADAS</h3>';
  if (a.includes(para)) return a;
  if (a.split(de).length !== 2) throw Error('relatório do roteiro-guiado');
  return a.replace(de, () => para);
});
fs.writeFileSync(file, html);
console.log('repack-cobertura: cobertura e minuta no relatório do roteiro-guiado.');
