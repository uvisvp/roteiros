'use strict';
/* Serviços assistenciais: roteiro pelo perfil do serviço (12/11/2026). Insere assistenciais-perfil.inc.js
   depois da tela padrão (/*AS-PU-FIM*\/), antes da abertura da modalidade, entre /*AS-PERFIL-INICIO*\/
   e /*AS-PERFIL-FIM*\/. Idempotente. Uso: node scripts/repack-assistenciais-perfil.cjs */
const fs = require('node:fs'), path = require('node:path');
const {unpack} = require('./integrated-html.cjs');
const root = path.join(__dirname, '..'), file = path.join(root, 'index.html');
let {html, lz} = unpack(file);
const id = 'app--servicos-assistenciais';
const re = new RegExp('(<script type="text/plain" id="' + id + '">)([\\s\\S]*?)(</script>)');
const m = html.match(re); if (!m) throw Error(id);
let app = lz.decompressFromBase64(m[2]); if (!app) throw Error('descompactação');
const frag = fs.readFileSync(path.join(root, 'assistenciais-perfil.inc.js'), 'utf8').trim().replace(/<\/(script)/gi, '<\\/$1');
const INI = '/*AS-PERFIL-INICIO*/', FIM = '/*AS-PERFIL-FIM*/', bloco = INI + '\n' + frag + '\n' + FIM + '\n';
const k0 = app.indexOf(INI);
if (k0 >= 0) { const k1 = app.indexOf(FIM, k0); if (k1 < 0) throw Error('fim do fragmento'); app = app.slice(0, k0) + bloco + app.slice(k1 + FIM.length + 1); }
else { const ancora = '/*AS-PU-FIM*/\n'; if (app.split(ancora).length !== 2) throw Error('âncora /*AS-PU-FIM*/ não única'); app = app.replace(ancora, () => ancora + bloco); }
/* relatório: características declaradas no cabeçalho, depois do CNAE */
{ const de = "kv('CNAE',c?(c.cod+\" — \"+c.desc):'')+'</div>'", velho = "kv('CNAE',c?(c.cod+\" — \"+c.desc):'')+(typeof asCaracTexto==='function'&&asCaracTexto()?'<p>'+esc(asCaracTexto())+'</p>':'')+'</div>'",
    para = "kv('CNAE',typeof asCnaeTexto==='function'?asCnaeTexto(c):(c?(c.cod+\" — \"+c.desc):''))+(typeof asCaracTexto==='function'&&asCaracTexto()?'<p>'+esc(asCaracTexto())+'</p>':'')+'</div>'";
  if (!app.includes(para)) { if (app.includes(velho)) app = app.replace(velho, () => para); else { if (app.split(de).length !== 2) throw Error('cabeçalho do relatório'); app = app.replace(de, () => para); } } }
/* relatório: a calculadora sai com os parâmetros informados (auditoria de 03/12/2026) */
{ const de = "'<h3>Calculadora</h3><ul>'+calcValues()", para = "'<h3>Calculadora</h3>'+(typeof asCalcParametros==='function'&&asCalcParametros()?'<p>Parâmetros informados: '+esc(asCalcParametros())+'.</p>':'')+'<ul>'+calcValues()";
  if (!app.includes(para)) { if (app.split(de).length !== 2) throw Error('calculadora: parâmetros'); app = app.replace(de, () => para); } }
/* “Limpar dados desta tela” apaga também a anotação do item (auditoria de 03/12/2026, ILPI: a nota voltava ao relatório) */
{ const de = "for(const i of (g?g.idx:[])){delete saved[k(kind,i)];await deletePhoto(photoItem(kind,i))}", para = "for(const i of (g?g.idx:[])){delete saved[k(kind,i)];delete saved[scope()+'|nota|'+kind+'|'+i];await deletePhoto(photoItem(kind,i))}";
  if (!app.includes(para)) { if (app.split(de).length !== 2) throw Error('limpar desta tela'); app = app.replace(de, () => para); } }
/* relatório: a calculadora só sai com números válidos (auditoria de 14/11/2026, E06) */
{ const de = "const calc=current.calc&&Object.keys(calcState()).length?", para = "const calc=current.calc&&Object.keys(calcState()).length&&!(typeof asCalcErros==='function'&&(asCalcErros().length||asCalcVazia()))?";
  if (!app.includes(para)) { if (app.split(de).length !== 2) throw Error('calculadora no relatório'); app = app.replace(de, () => para); } }
const enc = lz.compressToBase64(app); if (lz.decompressFromBase64(enc) !== app) throw Error('round-trip');
html = html.replace(re, () => m[1] + enc + m[3]);
fs.writeFileSync(file, html);
console.log('Serviços assistenciais: roteiro pelo perfil (modalidade dos demais acolhimentos e características do serviço).');
