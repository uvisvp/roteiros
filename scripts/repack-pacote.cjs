'use strict';
/* Último passo da cadeia: a casca lê os blocos pelo pacote e o index.html é fechado (ver scripts/integrated-html.cjs).
   Idempotente. Uso: node scripts/repack-pacote.cjs */
const fs = require('node:fs'), path = require('node:path');
const {unpack, fecha} = require('./integrated-html.cjs');
const file = path.join(__dirname, '..', 'index.html'), le = f => fs.readFileSync(path.join(__dirname, 'pacote', f), 'utf8').trim();
let {html} = unpack(file);
function troca(de, para, rot) { if (html.includes(para)) return; if (html.split(de).length !== 2) throw Error('Trecho não localizado de forma única: ' + rot); html = html.replace(de, () => para); }
const nucleo = '<script id="pacote-core">/* fzstd 0.1.1 — Arjun Barrett, licença MIT */\n' + le('fzstd.js') + '\n' + le('bloco.js') + '</script>\n', re = /<script id="pacote-core">[\s\S]*?<\/script>\n/;
if (/<\/script/i.test(nucleo.slice(0, -10))) throw Error('núcleo do pacote');
html = re.test(html) ? html.replace(re, () => nucleo) : html.replace(/(<!--pacote-aberto-->)?<script id="lz-core">/, m => nucleo + m);
troca("var el = document.getElementById(id);\n    if(!el) throw new Error('bloco ausente: ' + id);\n    var t = LZString.decompressFromBase64(el.textContent.trim());", "var t = __bloco(id);\n    if(t === null) throw new Error('bloco ausente: ' + id);", 'leitura de bloco');
troca("DOCS=JSON.parse(LZString.decompressFromBase64(e.textContent.trim()))", "DOCS=JSON.parse(__bloco('campo--documentos'))", 'checklist de documentos');
troca("var el = document.getElementById('banco--v11');\n      if(!el) { bancoFalhou = true; return null; }\n      bancoObj = parseBanco(el.textContent);", "var tx = __bloco('banco--v11');\n      if(!tx) { bancoFalhou = true; return null; }\n      bancoObj = JSON.parse(tx); tx = null;", 'banco de legislação');
/* o banco já aberto na casca é entregue ao módulo (antes, cada módulo recebia e abria uma cópia inteira) */
html = html.split('\n').filter(l => !/^    var banco(Bloco|B64Local) = |^    if\(bancoB64Local && |^      \+ 'try\{var el=document\.getElementById\("__casca-banco-v11"\)/.test(l)).join('\n');
if (/bancoB64Local|__casca-banco-v11/.test(html)) throw Error('restou cópia do banco');
fs.writeFileSync(file, fecha(html));
console.log('repack-pacote: ' + (fs.statSync(file).size / 1048576).toFixed(2) + ' MB');
