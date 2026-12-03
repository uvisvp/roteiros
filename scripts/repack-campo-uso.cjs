'use strict';
/* Uso em campo e acessibilidade da casca (auditoria de 03/12/2026): insere campo-uso.js
   antes de </body>, depois das Salvas. Idempotente. Uso: node scripts/repack-campo-uso.cjs */
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), file = path.join(root, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const src = fs.readFileSync(path.join(root, 'campo-uso.js'), 'utf8').replace(/<\/(script)/gi, '<\\/$1');
const tag = '<script id="uvs-campo-uso">\n' + src + '\n</script>';
const re = /<script id="uvs-campo-uso">[\s\S]*?<\/script>/;
if (re.test(html)) html = html.replace(re, () => tag);
else { const i = html.lastIndexOf('</body>'); if (i < 0) throw Error('</body>'); html = html.slice(0, i) + tag + '\n' + html.slice(i); }
/* a casca guarda ROTEIROS e GRUPOS no próprio escopo: leitura para a busca e para os cartões */
{ const de = 'window.__cascaVoltarDireto = voltarDoModulo;', para = de + ' window.__cascaRoteiros = function(){ return {R: ROTEIROS, G: GRUPOS}; };';
  if (!html.includes(para)) { if (html.split(de).length !== 2) throw Error('âncora __cascaVoltarDireto'); html = html.replace(de, () => para); } }
/* faixa de atualização: lembrete de cópia de segurança (auditoria de 03/12/2026). A atualização não apaga
   rascunho nem salvas; a cópia em arquivo protege contra limpeza do navegador ou troca de aparelho. */
{ const de = "+ '<span>' + resumo + '</span></div><div class=\"update-actions\">'", para = "+ '<span>' + resumo + '</span><span>Rascunhos e inspeções salvas continuam neste aparelho. Para cópia de segurança, use Salvas › Exportar.</span></div><div class=\"update-actions\">'";
  if (!html.includes(para)) { if (html.split(de).length !== 2) throw Error('faixa de atualização'); html = html.replace(de, () => para); } }
fs.writeFileSync(file, html);
console.log('repack-campo-uso: busca de roteiros, rascunho no cartão, foco e diálogos acessíveis.');
