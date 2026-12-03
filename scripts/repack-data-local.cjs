'use strict';
/* Data local (auditoria de 03/12/2026): new Date().toISOString().slice(0,10) dá a
   data em UTC; em São Paulo, das 21h à meia-noite, a data padrão do relatório e
   o nome dos arquivos saíam com o dia seguinte. Troca, na casca e nos módulos
   (app--, rec--, campo--), pela data do fuso do aparelho. Blocos protegidos
   (banco--, nuc--) não são tocados. Idempotente.
   Uso: node scripts/repack-data-local.cjs */
const fs = require('node:fs'), path = require('node:path');
const {unpack} = require('./integrated-html.cjs');
const file = path.join(__dirname, '..', 'index.html');
let {html, lz} = unpack(file);
const UTC = /new Date\(\)\.toISOString\(\)\.slice\(0, ?10\)/g;
const LOCAL = 'new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10)';
let total = 0;
const troca = t => t.replace(UTC, () => { total++; return LOCAL; });
const re = /(<script type="text\/plain" id="([^"]+)">)([\s\S]*?)(<\/script>)/g;
const partes = [];let ultimo = 0, m;
while ((m = re.exec(html))) {
  partes.push(troca(html.slice(ultimo, m.index)));
  let corpo = m[3];
  if (/^(app|rec|campo)--/.test(m[2])) {
    const a = lz.decompressFromBase64(corpo);
    if (a && UTC.test(a)) { UTC.lastIndex = 0; const novo = troca(a); const enc = lz.compressToBase64(novo); if (lz.decompressFromBase64(enc) !== novo) throw Error('round-trip ' + m[2]); corpo = enc; }
    UTC.lastIndex = 0;
  }
  partes.push(m[1] + corpo + m[4]);
  ultimo = m.index + m[0].length;
}
partes.push(troca(html.slice(ultimo)));
html = partes.join('');
fs.writeFileSync(file, html);
console.log('repack-data-local: ' + total + ' data(s) em UTC trocada(s) pela data local.');
