'use strict';
/* Rotulagem de alimento (ficha): conclusão com sustentação (auditoria de 03/12/2026).
   Só com nome e lote preenchidos, já era possível gerar o Word com “Conforme no aspecto
   analisado”. Para “Conforme no aspecto analisado” ou “Não conforme”, o Word passa a exigir
   o texto do rótulo (original ou transcrição conferida) e as constatações que sustentam a
   conclusão; sem isso, a orientação é usar “Dados insuficientes”.
   Idempotente. Uso: node scripts/repack-ficha-alimentos.cjs */
const fs = require('node:fs'), path = require('node:path');
const {unpack} = require('./integrated-html.cjs');
const file = path.join(__dirname, '..', 'index.html');
let {html, lz} = unpack(file);
const id = 'rec--ficha-alimentos.js';
const re = new RegExp('(<script type="text/plain" id="' + id.replace(/[.]/g, '\\.') + '">)([\\s\\S]*?)(</script>)');
const m = html.match(re); if (!m) throw Error(id);
let a = lz.decompressFromBase64(m[2]);
const de = "report.onclick=()=>{const blocks=[{type:'title',text:'Análise de rotulagem de alimento'}];";
const para = "report.onclick=()=>{const conc=record.conclusion||'';if(/^(Conforme no aspecto analisado|Não conforme)$/.test(conc)){const falta=[];if(!String(record.reviewedText||record.originalText||'').trim())falta.push('o texto do rótulo (original ou transcrição conferida)');if(!String(record.facts||'').trim())falta.push('as constatações e evidências que sustentam a conclusão');if(falta.length){alert('Para concluir “'+conc+'”, registre '+falta.join(' e ')+'. Sem isso, a conclusão é “Dados insuficientes”.');return}}const blocks=[{type:'title',text:'Análise de rotulagem de alimento'}];";
if (!a.includes(para)) {
  if (a.split(de).length !== 2) throw Error('geração do Word da ficha');
  a = a.replace(de, () => para);
  const enc = lz.compressToBase64(a); if (lz.decompressFromBase64(enc) !== a) throw Error('round-trip');
  html = html.replace(re, () => m[1] + enc + m[3]);
  fs.writeFileSync(file, html);
}
console.log('repack-ficha-alimentos: conclusão da rotulagem com texto do rótulo e constatações.');
