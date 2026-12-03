'use strict';
/* Odontologia: saídas (auditoria de 03/12/2026).
   1. PDF: window.open('', '_blank', 'noopener,…') devolve null no Chromium — o botão abria
      aba em branco e pedia para permitir a janela, sem chegar à impressão. A impressão passa
      a usar um quadro oculto no próprio documento (funciona sem rede e sem janela extra).
   2. “Anexar os dispositivos descumpridos” (relatório): a opção não tinha efeito, porque o
      relatório não transcreve norma (decisão de 17/10/2026); o controle sai da tela. No
      inventário de infrações a opção continua e funciona.
   Idempotente. Uso: node scripts/repack-odontologia-saidas.cjs */
const fs = require('node:fs'), path = require('node:path');
const {unpack} = require('./integrated-html.cjs');
const file = path.join(__dirname, '..', 'index.html');
let {html, lz} = unpack(file);
const id = 'app--odontologia';
const re = new RegExp('(<script type="text/plain" id="' + id + '">)([\\s\\S]*?)(</script>)');
const m = html.match(re); if (!m) throw Error(id);
let a = lz.decompressFromBase64(m[2]); const antes = a;
const NOVO = "function printPdf(){/* quadro oculto: sem janela extra (window.open com noopener devolve null) */const title=ui.tab==='infracoes'?'Infrações sanitárias — Odontologia':'Roteiro de inspeção — Odontologia';const doc='<!doctype html><html><head><meta charset=\"utf-8\"><title>'+esc(title)+'</title><style>body{font:11pt Arial;line-height:1.45;margin:18mm;color:#222}h1{font-size:18pt}pre{white-space:pre-wrap;font:11pt Arial;line-height:1.45}@page{size:A4;margin:15mm}</style></head><body><h1>'+esc(title)+'</h1><pre>'+esc(toText(blocks()))+'</pre></body></html>';let q=document.getElementById('odo-print-frame');if(q)q.remove();q=document.createElement('iframe');q.id='odo-print-frame';q.setAttribute('aria-hidden','true');q.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';document.body.appendChild(q);const w=q.contentWindow;w.document.open();w.document.write(doc);w.document.close();setTimeout(()=>{try{w.focus();w.print()}catch(e){toast('Não foi possível abrir a impressão: '+(e&&e.message||e))}},250)}";
if (!a.includes("id='odo-print-frame'")) {
  const i = a.indexOf('function printPdf(){'), f = a.indexOf('setTimeout(()=>w.print(),250)}', i);
  if (i < 0 || f < 0) throw Error('printPdf');
  a = a.slice(0, i) + NOVO + a.slice(f + 'setTimeout(()=>w.print(),250)}'.length);
}
const OPC = "${row('rep','transc',o.rep.transc,'Anexar os dispositivos descumpridos','Transcreve ao final os artigos das não conformidades.')}";
if (a.includes(OPC)) a = a.replace(OPC, '');
if (a !== antes) {
  const enc = lz.compressToBase64(a); if (lz.decompressFromBase64(enc) !== a) throw Error('round-trip');
  html = html.replace(re, () => m[1] + enc + m[3]);
  fs.writeFileSync(file, html);
}
console.log('repack-odontologia-saidas: PDF por quadro oculto e opção sem efeito retirada.');
