'use strict';
/* Odontologia: o que saiu do perfil não é emitido (auditoria de 03/12/2026, P0-02).
   A verificação já respondida que fica fora do perfil continua na tela, com o
   aviso “Fora do perfil atual”, para revisão. Na emissão (prévia, Word, PDF), o
   relatório usa o perfil estrito: ela sai das verificações, das irregularidades
   e dos totais da conclusão, e o relatório registra quantas ficaram de fora.
   Idempotente. Uso: node scripts/repack-odontologia-emissao.cjs */
const fs = require('node:fs'), path = require('node:path');
const {unpack} = require('./integrated-html.cjs');
const file = path.join(__dirname, '..', 'index.html');
let {html, lz} = unpack(file);
const id = 'app--odontologia';
const re = new RegExp('(<script type="text/plain" id="' + id + '">)([\\s\\S]*?)(</script>)');
const m = html.match(re); if (!m) throw Error(id);
let a = lz.decompressFromBase64(m[2]);
const ANCORA = 'const odoFora=(s,i)=>odoMotivo(s.when)||odoMotivo(i.when);';
const CODIGO = ANCORA + `
/*ODO-EMISSAO-INI*//* Emissão pelo perfil estrito (auditoria de 03/12/2026, P0-02): o já respondido que saiu do
   perfil fica na tela para revisão, mas não entra no relatório, nas irregularidades nem nos totais. */
(function(){
 if(typeof reportBlocks!=='function'||reportBlocks.__odoEmissao)return;
 const okTela=ok;let estrito=false;
 const okEstrito=w=>{const d=w&&ODO_DONO.get(w);if(!d)return odoNoPerfil(w);return odoNoPerfil(d.s.when)&&(!d.i||odoNoPerfil(d.i.when))};
 ok=function(w){return estrito?okEstrito(w):okTela(w)};
 const rb=reportBlocks;
 reportBlocks=function(o){
  estrito=true;let B,c;try{B=rb.apply(this,arguments);c=counts()}finally{estrito=false}
  /* cobertura (auditoria de 03/12/2026, P1-03): com verificação pendente, o documento é minuta */
  /* sem nenhuma resposta, não é “nenhum resultado do filtro” */
  if(c&&!c.ans)B.forEach(b=>{if(b.t==='p'&&b.x==='Nenhum item corresponde aos filtros selecionados.')b.x='Nenhuma verificação foi registrada.'});
  if(c&&c.pend)B.splice(2,0,{t:'p',x:'MINUTA — '+c.pend+(c.pend===1?' verificação aplicável não foi avaliada':' verificações aplicáveis não foram avaliadas')+'. Este documento não é o relatório final da inspeção.'});
  const fora=[];DATA.route.forEach(s=>s.items.forEach(i=>{if(state.a[i.id]&&odoFora(s,i))fora.push({s,i})}));
  if(fora.length){
   const etapas=[...new Set(fora.map(x=>x.s.title))].join('; ');
   const nota={t:'p',x:'Fora do perfil atual: '+fora.length+(fora.length===1?' verificação respondida antes da mudança do perfil não entra':' verificações respondidas antes da mudança do perfil não entram')+' neste relatório ('+etapas+'). Revise-as no roteiro: se ainda se aplicam, ajuste o perfil; se não, marque “Não se aplica”.'};
   const k=B.findIndex(b=>b.t==='h1'&&/^5 CONCLUS/.test(b.x||''));B.splice(k<0?B.length:k,0,nota);
  }
  return B;
 };
 reportBlocks.__odoEmissao=true;
})();/*ODO-EMISSAO-FIM*/`;
/* versão anterior (sem marcadores) ou atual: retira e insere de novo */
a = a.replace(/\n\/\* Emissão pelo perfil estrito \(auditoria de 03\/12\/2026, P0-02\)[\s\S]*?reportBlocks\.__odoEmissao=true;\n\}\)\(\);/, '');
a = a.replace(/\n\/\*ODO-EMISSAO-INI\*\/[\s\S]*?\/\*ODO-EMISSAO-FIM\*\//, '');
if (a.split(ANCORA).length !== 2) throw Error('âncora odoFora');
const antes = lz.decompressFromBase64(m[2]);
a = a.replace(ANCORA, () => CODIGO);
if (a !== antes) {
  const enc = lz.compressToBase64(a); if (lz.decompressFromBase64(enc) !== a) throw Error('round-trip');
  html = html.replace(re, () => m[1] + enc + m[3]);
  fs.writeFileSync(file, html);
}
console.log('repack-odontologia-emissao: relatório pelo perfil estrito, com registro do que ficou fora.');
