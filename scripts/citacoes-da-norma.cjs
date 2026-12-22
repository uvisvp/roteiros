'use strict';
/* Quais roteiros do app publicado citam cada norma, e quais artigos.
   Usado pela vigia das normas (repositório base-vigilancia) para dizer o que revisar
   quando uma norma muda. Só lê o index.html.
   Uso: node scripts/citacoes-da-norma.cjs "RDC 44-2009" "Lei 5991-1973"
   Saída (JSON): {"RDC 44-2009":[{"roteiro":"drogaria","artigos":["7","76"]}]} */
const {unpack, visaLocal} = require('./integrated-html.cjs');
const SEM_ROTEIRO = /^(banco--|nuc--|rec--|app--(central-consultas|estoque|analise))/;

function chave(nome) {
  const m = /^(.*?)\s*(\d+)-(\d{4})$/.exec(nome.trim());
  if (!m) throw Error('Norma fora do padrão "TIPO número-ano": ' + nome);
  const [, tipo, num, ano] = m, t = tipo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const especie = /^rdc/.test(t) ? 'rdc' : /^in\b/.test(t) ? 'in' : /^lei/.test(t) ? 'lei' : /^portaria/.test(t) ? 'portaria' : /^decreto/.test(t) ? 'decreto' : /^resol/.test(t) ? 'resolu' : t.split(' ')[0];
  return {especie, num, ano};
}
/* número com ou sem ponto de milhar: 13725 ou 13.725 */
const numero = n => n.replace(/\B(?=(\d{3})+(?!\d))/g, '\\.?');

function artigosCitados(texto, {especie, num, ano}) {
  const arts = new Set(); let citada = false;
  const abre = especie === 'in' ? '(?:IN|Instrução Normativa)' : especie === 'resolu' ? 'Resolução' : especie;
  const livre = new RegExp('\\b' + abre + '\\b[^\\d<>"{}]{0,60}' + numero(num) + '\\/' + ano, 'gi');
  for (const m of texto.matchAll(livre)) {
    citada = true;
    /* artigos logo depois da norma, até a próxima norma ou o fim da frase */
    const depois = texto.slice(m.index + m[0].length, m.index + m[0].length + 160)
      .split(/["<>{};]|\b(?:RDC|Lei|Portaria|Decreto|IN|Resolução)\b/)[0];
    const a = /^[^.]{0,40}?\barts?\.\s*([\d.,ºo\s\-A-Ze]+)/.exec(depois);
    if (a) for (const n of a[1].matchAll(/\d+(?:\.\d{3})*(?:-[A-Z])?/g)) arts.add(n[0].replace(/\./g, ''));
  }
  const id = new RegExp('\\b' + especie + '[a-z-]*-' + num + '-' + ano + '(?:::artigo::|:a)(\\d+(?:-[a-z])?)', 'gi');
  for (const m of texto.matchAll(id)) { citada = true; arts.add(m[1].toUpperCase()); }
  return citada ? [...arts].sort((x, y) => parseInt(x) - parseInt(y)) : null;
}

/* A drogaria leva o texto integral das normas (VISA_LOCAL): isso não é citação do roteiro.
   Ficam o catálogo de perguntas e o inventário, que estão no mesmo bloco. */
function semNormasEmbutidas(id, texto) {
  if (id !== 'app--drogaria') return texto;
  const v = visaLocal(texto), roteiro = Object.keys(v).filter(k => k.startsWith('roteiros/')).map(k => JSON.stringify(v[k]));
  if (!roteiro.length) throw Error('Catálogo da drogaria não localizado');
  return texto.replace(/const VISA_LOCAL=\{[^\n]*\n?/, '') + roteiro.join('\n');
}

function citacoes(nomes, blocos = unpack().blocks) {
  const r = {};
  for (const nome of nomes) {
    const k = chave(nome); r[nome] = [];
    for (const [id, texto] of blocos) {
      if (SEM_ROTEIRO.test(id) || !texto) continue;
      const t = semNormasEmbutidas(id, texto);
      const artigos = artigosCitados(t, k);
      if (artigos) r[nome].push({roteiro: id.replace(/^app--/, ''), artigos});
    }
  }
  return r;
}
module.exports = {citacoes, artigosCitados, chave};
if (require.main === module) process.stdout.write(JSON.stringify(citacoes(process.argv.slice(2))));
