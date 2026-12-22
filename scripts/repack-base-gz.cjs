'use strict';
/* Leitura da base comprimida (base-gz.js) na casca e em todos os roteiros, antes dos outros scripts.
   Idempotente. Uso: node scripts/repack-base-gz.cjs */
const fs = require('node:fs'), path = require('node:path');
const {unpack} = require('./integrated-html.cjs');
const root = path.join(__dirname, '..'), file = path.join(root, 'index.html');
let {html, lz} = unpack(file);
const src = fs.readFileSync(path.join(root, 'base-gz.js'), 'utf8');
if (/<\/script/i.test(src)) throw Error('base-gz.js não pode conter fechamento de script');
const enc = lz.compressToBase64(src); if (lz.decompressFromBase64(enc) !== src) throw Error('round-trip');
/* 1. bloco para os roteiros */
const tag = '<script type="text/plain" id="rec--base-gz.js">' + enc + '</script>';
const re = /<script type="text\/plain" id="rec--base-gz\.js">[\s\S]*?<\/script>/;
if (re.test(html)) html = html.replace(re, () => tag);
else { const a = '<script type="text/plain" id="rec--uvis-layout.css">'; if (html.split(a).length !== 2) throw Error('âncora do bloco'); html = html.replace(a, () => tag + '\n' + a); }
/* 2. injeção logo depois do <head> de cada roteiro */
const de = "    return s.indexOf('</head>') >= 0 ? s.replace('</head>', cab + '</head>') : cab + s;";
const inj = "    s = s.replace(/<head[^>]*>/i, function(h){ return h + '<scr'+'ipt>' + rec('rec--base-gz.js') + '</scr'+'ipt>'; });\n";
if (!html.includes(inj)) { if (html.split(de).length !== 2) throw Error('âncora da injeção'); html = html.replace(de, () => inj + de); }
/* 3. casca */
const casca = '<script id="base-gz">\n' + src + '</script>', rc = /<script id="base-gz">[\s\S]*?<\/script>/;
if (rc.test(html)) html = html.replace(rc, () => casca);
else { const a = '<script id="lz-core">'; if (html.split(a).length !== 2) throw Error('âncora da casca'); html = html.replace(a, () => casca + '\n' + a); }
fs.writeFileSync(file, html);
console.log('Leitura da base comprimida inserida.');
