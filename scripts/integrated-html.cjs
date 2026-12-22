'use strict';
/* index.html ⇄ blocos.
   Publicado (fechado): cada bloco é uma etiqueta vazia <script type="text/plain" id="…"></script>, e o conteúdo de todos fica em
   pacote-1 (roteiros e recursos) e pacote-2 (banco de legislação), comprimidos com zstandard — ver scripts/pacote/bloco.js.
   Aberto: durante os empacotamentos, cada etiqueta traz o próprio conteúdo em base64. unpack() devolve sempre a forma aberta, e
   o objeto lz lê e grava nessa forma. Ao terminar o script, o arquivo é fechado de novo (na cadeia, só no último passo).
   Também lê as versões antigas, em que cada bloco era comprimido sozinho (LZString). */
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const zlib = require('node:zlib');
const defaultFile = path.join(__dirname, '..', 'index.html');
const BLOCO = /<script type="text\/plain" id="([^"]+)">([\s\S]*?)<\/script>/g;
const ABERTO = '<!--pacote-aberto-->';
const lz = {
  compressToBase64: s => Buffer.from(String(s), 'utf8').toString('base64'),
  decompressFromBase64: b => Buffer.from(String(b).trim(), 'base64').toString('utf8')
};
function lzString(html) { const ctx = {}; vm.createContext(ctx); vm.runInContext(html.match(/<script id="lz-core">([\s\S]*?)<\/script>/)[1], ctx); return ctx.LZString; }
function lePacotes(html) {
  const m = new Map();
  for (const p of html.matchAll(/<script type="text\/plain" data-pacote='([^']+)' id="[^"]+">([\s\S]*?)<\/script>/g)) {
    const b = zlib.zstdDecompressSync(Buffer.from(p[2].trim(), 'base64')); let at = 0;
    for (const [id, n] of JSON.parse(p[1])) { m.set(id, b.subarray(at, at + n).toString('utf8')); at += n; }
  }
  return m;
}
function abre(html) {
  if (html.includes(ABERTO)) return html;
  let conteudo;
  if (html.includes("data-pacote='")) conteudo = lePacotes(html);
  else {
    const antigo = lzString(html);
    conteudo = new Map([...html.matchAll(BLOCO)].map(m => [m[1], antigo.decompressFromBase64(m[2].trim())]));
  }
  html = html.replace(/<script type="text\/plain" data-pacote='[^']+' id="[^"]+">[\s\S]*?<\/script>\n?/g, '');
  html = html.replace(BLOCO, (t, id) => { if (!conteudo.has(id)) throw Error('bloco sem conteúdo: ' + id); return '<script type="text/plain" id="' + id + '">' + lz.compressToBase64(conteudo.get(id)) + '</script>'; });
  return html.replace('<script id="lz-core">', () => ABERTO + '<script id="lz-core">');
}
function comprime(b) {
  const c = zlib.constants, r = zlib.zstdCompressSync(b, {params: {[c.ZSTD_c_compressionLevel]: 19, [c.ZSTD_c_enableLongDistanceMatching]: 1, [c.ZSTD_c_windowLog]: 25, [c.ZSTD_c_contentSizeFlag]: 1}, pledgedSrcSize: b.length});
  if (zlib.zstdDecompressSync(r).compare(b)) throw Error('pacote: ida e volta'); return r;
}
function fecha(html) {
  if (!html.includes(ABERTO)) return html;
  const grupos = [[], []];
  html = html.replace(ABERTO, '').replace(BLOCO, (t, id, b) => { grupos[id.startsWith('banco--') ? 1 : 0].push([id, Buffer.from(b, 'base64')]); return '<script type="text/plain" id="' + id + '"></script>'; });
  const pacotes = grupos.map((g, i) => "<script type=\"text/plain\" data-pacote='" + JSON.stringify(g.map(([id, b]) => [id, b.length])) + "' id=\"pacote-" + (i + 1) + '">' + comprime(Buffer.concat(g.map(x => x[1]))).toString('base64') + '</script>\n').join('');
  return html.replace('<script id="lz-core">', () => pacotes + '<script id="lz-core">');
}
function fechaArquivo(file = defaultFile) { const h = fs.readFileSync(file, 'utf8'); if (h.includes(ABERTO)) fs.writeFileSync(file, fecha(h)); }
let marcado = false;
function unpack(file = defaultFile) {
  if (path.resolve(file) === defaultFile && !marcado) { marcado = true; if (!process.env.PACOTE_ABERTO) process.on('exit', c => { if (!c) fechaArquivo(); }); }
  return unpackText(fs.readFileSync(file, 'utf8'));
}
function unpackText(texto) {
  const html = abre(texto), blocks = new Map();
  for (const m of html.matchAll(BLOCO)) blocks.set(m[1], lz.decompressFromBase64(m[2]));
  return {html, blocks, lz, get lzInterno() { return lzString(html); }}; /* lzInterno: dados que um módulo guarda por conta própria em LZString */
}
function scripts(source) {
  return [...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].map(m=>({attrs:m[1],source:m[2]}));
}
function visaLocal(app) {
  const source = scripts(app)[1].source, start = source.indexOf('{');
  let depth = 0, quoted = false, escaped = false;
  for (let at = start; at < source.length; at++) {
    const c = source[at];
    if (quoted) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === '"') quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return JSON.parse(source.slice(start, at + 1));
  }
  throw Error('VISA_LOCAL não localizado no bloco vigente');
}
module.exports = {unpack, unpackText, scripts, visaLocal, abre, fecha, fechaArquivo};
if (require.main === module) {
  const {blocks} = unpack();
  const id = process.argv[2];
  if (!id) console.log([...blocks].map(([key,source])=>({id:key,length:source?.length})));
  else if (process.argv[3] === 'scripts') console.log(scripts(blocks.get(id)).map((s,i)=>({i,attrs:s.attrs,length:s.source.length,start:s.source.slice(0,100)})));
  else if (process.argv[3]) {
    const source = blocks.get(id); const term = process.argv[3]; const count = Number(process.argv[4] || 2500);
    let at = -1; while ((at = source.indexOf(term, at+1)) >= 0) console.log(source.slice(Math.max(0,at-150),at+count));
  } else process.stdout.write(blocks.get(id) || '');
}
