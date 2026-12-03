'use strict';
/* Simulador de rotulagem (Alimentos): rotulagem nutricional frontal com as referências
   separadas (auditoria de 03/12/2026). Texto conferido no AnvisaLegis (RDC nº 429/2020,
   vigente com alterações, arts. 18 e 19, em 03/12/2026):
   · limites: Anexo XV da IN nº 75/2020 — obrigatória quando igual ou acima (art. 18, caput),
     no alimento como exposto à venda ou pronto para consumo (art. 19);
   · vedação: alimentos do Anexo XVI da IN nº 75/2020 (art. 18, § 1º), com a regra dos itens
     1 a 6 com ingredientes adicionados (§ 2º);
   · declaração opcional: painel principal < 35 cm², embalado a pedido do consumidor no ponto
     de venda, ou preparado/fracionado e vendido no próprio estabelecimento (§ 3º).
   Idempotente. Uso: node scripts/repack-alimentos-frontal.cjs */
const fs = require('node:fs'), path = require('node:path');
const {unpack} = require('./integrated-html.cjs');
const file = path.join(__dirname, '..', 'index.html');
let {html, lz} = unpack(file);
const id = 'app--alimentos-integrado';
const re = new RegExp('(<script type="text/plain" id="' + id + '">)([\\s\\S]*?)(</script>)');
const m = html.match(re); if (!m) throw Error(id);
let a = lz.decompressFromBase64(m[2]);
const de = "(v[1]>=v[2]?'Atinge o limite numérico de referência para rotulagem frontal.':'Abaixo do limite numérico de referência.')+' Confirmar aplicabilidade e eventuais exceções no Anexo XV da IN nº 75/2020.'";
const para = "(v[1]>=v[2]?'Igual ou acima do limite do Anexo XV da IN nº 75/2020: a rotulagem nutricional frontal é obrigatória (RDC nº 429/2020, art. 18), com o limite aplicado ao alimento como exposto à venda ou pronto para consumo (art. 19). Exceções: alimento do Anexo XVI da IN nº 75/2020, em que a declaração é vedada (art. 18, § 1º; itens 1 a 6 com ingredientes adicionados: § 2º); declaração opcional para painel principal inferior a 35 cm², alimento embalado no ponto de venda a pedido do consumidor ou preparado/fracionado e vendido no próprio estabelecimento (art. 18, § 3º).':'Abaixo do limite do Anexo XV da IN nº 75/2020 (RDC nº 429/2020, art. 18).')";
if (!a.includes(para)) {
  if (a.split(de).length !== 2) throw Error('aviso da rotulagem frontal');
  a = a.replace(de, () => para);
  const enc = lz.compressToBase64(a); if (lz.decompressFromBase64(enc) !== a) throw Error('round-trip');
  html = html.replace(re, () => m[1] + enc + m[3]);
  fs.writeFileSync(file, html);
}
console.log('repack-alimentos-frontal: limites, vedação e declaração opcional da rotulagem frontal separados.');
