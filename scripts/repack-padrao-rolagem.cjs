'use strict';
/* Componente padrão de navegação: rec--padrao-uvis.js passa a ser o arquivo padrao-uvis.js, inteiro (folha corrida, 22/12/2026;
   antes, só trechos eram trocados no bloco). O estilo continua no bloco, com os acréscimos dos outros scripts; o da folha está em
   roteiro-corrido/padrao.css. Idempotente. Uso: node scripts/repack-padrao-rolagem.cjs */
const fs = require('node:fs'), path = require('node:path');
const {unpack} = require('./integrated-html.cjs');
const file = path.join(__dirname, '..', 'index.html');
let {html, lz} = unpack(file);
const re = /(<script type="text\/plain" id="rec--padrao-uvis\.js">)([\s\S]*?)(<\/script>)/, m = html.match(re); if (!m) throw Error('rec--padrao-uvis.js');
const s = fs.readFileSync(path.join(__dirname, '..', 'padrao-uvis.js'), 'utf8');
if (lz.decompressFromBase64(m[2].trim()) === s) { console.log('padrão: em dia.'); return; }
const enc = lz.compressToBase64(s); if (lz.decompressFromBase64(enc) !== s) throw Error('round-trip');
fs.writeFileSync(file, html.replace(re, (_, a, __, c) => a + enc + c));
console.log('padrão: componente atualizado.');
