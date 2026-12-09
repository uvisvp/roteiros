'use strict';
/* Aba Infrações: “Baixar infrações selecionadas” e “Rascunho do auto de infração” em todos os
   roteiros que têm a aba (pedido de 09/12/2026). Idempotente. Uso: node scripts/repack-infracoes-saida.cjs
   1. bloco rec--infracoes-saida.js (a partir de infracoes-saida.js, na raiz);
   2. casca: o bloco entra em todos os módulos, como o padrão UVIS;
   3. Drogaria: a seleção do inventário passa a ficar no rascunho (state.meta.infracoes_sel), e não só
      na memória da tela, e o botão de texto “Baixar seleção para consulta” dá lugar aos dois documentos;
   4. Produtos (roteiro-guiado, em closure): entrega as infrações marcadas por window.__uvsInfracoes.
   O motor roteiro-simples (Serviços) entrega as suas em roteiro-simples.js. */
const fs = require('node:fs'), path = require('node:path');
const {unpack} = require('./integrated-html.cjs');
const root = path.join(__dirname, '..'), file = path.join(root, 'index.html');
let {html, lz} = unpack(file);

function bloco(id, src) {
  const enc = lz.compressToBase64(src); if (lz.decompressFromBase64(enc) !== src) throw Error('round-trip ' + id);
  const tag = '<script type="text/plain" id="' + id + '">' + enc + '</script>';
  const re = new RegExp('<script type="text/plain" id="' + id.replace(/[.]/g, '\\.') + '">[\\s\\S]*?</script>');
  if (re.test(html)) html = html.replace(re, () => tag);
  else { const ancora = '<script type="text/plain" id="rec--uvis-layout.css">'; if (html.split(ancora).length !== 2) throw Error('âncora rec--uvis-layout.css'); html = html.replace(ancora, () => tag + '\n' + ancora); }
}
function lerBloco(id) { const re = new RegExp('<script type="text/plain" id="' + id.replace(/[.]/g, '\\.') + '">([\\s\\S]*?)</script>'); const m = html.match(re); if (!m) throw Error(id); const t = lz.decompressFromBase64(m[1]); if (t == null) throw Error('descompactação ' + id); return t; }
function troca(txt, de, para, rot) { if (txt.includes(para)) return txt; if (txt.split(de).length !== 2) throw Error('Trecho não localizado de forma única: ' + rot); return txt.replace(de, () => para); }

/* 1 */
bloco('rec--infracoes-saida.js', fs.readFileSync(path.join(root, 'infracoes-saida.js'), 'utf8'));

/* 2 — casca: todos os módulos */
html = troca(html, "    /* Alguns módulos entram no head do srcdoc e criam observers antes do",
  "    cab += '<scr'+'ipt>'+rec('rec--infracoes-saida.js')+'</scr'+'ipt>';\n    /* Alguns módulos entram no head do srcdoc e criam observers antes do", 'casca: injeção da saída das infrações');

/* 3 — Drogaria */
{ let d = lerBloco('app--drogaria');
  d = troca(d, "function inventory(){if(!inventoryData)", "function inventory(){inventorySelected=new Set(state.meta.infracoes_sel||[]);if(!inventoryData)", 'drogaria: seleção vinda do rascunho');
  d = troca(d, "<button data-inventory-export>Baixar seleção para consulta</button>", "<div data-uvs-inf-saida></div>", 'drogaria: botões dos documentos');
  d = troca(d, "e.target.checked?inventorySelected.add(id):inventorySelected.delete(id);", "e.target.checked?inventorySelected.add(id):inventorySelected.delete(id);state.meta.infracoes_sel=[...inventorySelected];save();", 'drogaria: grava a seleção');
  d = troca(d, "if(tab==='achados'){inventorySelected.clear();render();return}", "if(tab==='achados'){inventorySelected.clear();delete state.meta.infracoes_sel;save();render();return}", 'drogaria: limpar a seleção');
  bloco('app--drogaria', d); }

/* 4 — Produtos (roteiro-guiado) */
{ let r = lerBloco('rec--roteiro-guiado.js');
  const ancora = '  /* prévia “Como sai no relatório” (previa-relatorio.js): as linhas do relatório, sem abrir a folha */';
  const gancho = '  /* aba Infrações → documentos (infracoes-saida.js): as infrações marcadas, com a constatação e os dispositivos do relatório */\n'
    + "  window.__uvsInfracoes = () => ({ roteiro: cfg.title || cfg.shortTitle || '', meta: state.meta, itens: infractionCatalog().filter((it) => matchesInfraction(it.when) && state.selectedInfractions[it.id]).map((it) => ({ grupo: it.group || 'Infrações', texto: it.text, constatacao: String(state.infractionNotes[it.id] || '').trim(), fundamento: String((window.UvsLei||function(c){return c||''})(it.legal, it.id, it.group, it.text)) })) });\n";
  r = troca(r, ancora, gancho + ancora, 'roteiro-guiado: infrações marcadas');
  bloco('rec--roteiro-guiado.js', r); }

fs.writeFileSync(file, html);
console.log('repack-infracoes-saida: botões “Baixar infrações selecionadas” e “Rascunho do auto de infração” nos módulos.');
