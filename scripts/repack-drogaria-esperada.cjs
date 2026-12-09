'use strict';
/* Drogaria — pergunta com resposta esperada “Não” (pedido de 09/12/2026). Até aqui toda pergunta do
   catálogo tinha “Sim” como resposta conforme. A pergunta afirmativa sobre a conduta irregular
   (ex.: “Comercializa a leigo … de uso restrito a estabelecimentos de saúde?”) leva no catálogo o campo
   esperada: 'nao' (scripts/drogaria/visa-local-correcoes.cjs); nela, e só nela, “Sim” é o que gera a
   frase negativa, a irregularidade e a entrada em “Irregularidades e providências”. As demais perguntas
   não mudam. Idempotente. Uso: node scripts/repack-drogaria-esperada.cjs */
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
function troca(t, de, para, rot) { if (t.includes(para)) return t; if (t.split(de).length !== 2) throw Error('Trecho não localizado de forma única: ' + rot); return t.replace(de, () => para); }
const NEG = "(r.esperada==='nao'?r.resposta==='sim':r.resposta==='nao')";
bloco('app--drogaria', t => {
  t = troca(t, "const negative=resposta==='nao';let phrase=resposta==='sim'?q.frase_positiva:negative?q.frase_negativa:'';",
    "const negative=q.esperada==='nao'?resposta==='sim':resposta==='nao',conforme=q.esperada==='nao'?resposta==='nao':resposta==='sim';let phrase=conforme?q.frase_positiva:negative?q.frase_negativa:'';",
    'registro da resposta');
  t = troca(t, "const neg=(filter)=>rs.filter(r=>r.resposta==='nao'&&r.frase_relatorio&&filter(r));",
    "const neg=(filter)=>rs.filter(r=>" + NEG + "&&r.frase_relatorio&&filter(r));", 'relatório: constatações');
  t = troca(t, "items=r.records.filter(x=>x.resposta==='nao'&&(x.irregularidade_gerada||x.pendencia_fundamento||x.documento_pendente));",
    "items=r.records.filter(x=>" + NEG.replace(/\br\./g, 'x.') + "&&(x.irregularidade_gerada||x.pendencia_fundamento||x.documento_pendente));", 'irregularidades e providências');
  return t;
});
fs.writeFileSync(file, html);
console.log('repack-drogaria-esperada: perguntas com resposta esperada “Não” na Drogaria.');
