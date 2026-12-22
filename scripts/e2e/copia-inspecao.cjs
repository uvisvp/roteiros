'use strict';
/* Lembrete de cópia: ao gerar o Word do relatório, a faixa oferece exportar a inspeção em andamento
   (respostas e fotos); o arquivo é importado em outro aparelho e retomado. Uso: node scripts/e2e/copia-inspecao.cjs */
const T=require('./lib.cjs'),fs=require('node:fs');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
(async()=>{const b=await T.navegador();try{
 const {p,f,erros}=await T.abre('Medicamentos','drogaria','Drogaria','',{browser:b});
 const lembra=n=>p.evaluate(n=>UvisSalvas.lembraCopia('drogaria',n),n);
 ok(await lembra('Relatorio.docx')===false,'inspeção em branco: não lembra');
 await f.evaluate(()=>{const s=DrogariaAPI.getState();s.meta.fantasia='Drogaria Teste da Cópia'});
 await f.evaluate(()=>{const b=[...document.querySelectorAll('#content [data-answer]')].find(e=>e.offsetParent&&e.dataset.value==='sim');if(b)b.click()});await p.waitForTimeout(600);
 await p.evaluate(()=>new Promise((s,n)=>{const r=indexedDB.open('roteiro-evidencias-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'key'});r.onerror=()=>n(r.error);
  r.onsuccess=()=>{const t=r.result.transaction('photos','readwrite');t.objectStore('photos').put({key:'drogaria-x|1',scope:'drogaria-x',id:'1',blob:new Blob(['foto'],{type:'image/jpeg'})});t.oncomplete=()=>{r.result.close();s()}}}));
 ok(await lembra('Infracoes_selecionadas_x.docx')===false,'Word das infrações: não lembra');
 /* o Word de verdade, pelo botão da aba Relatório */
 await f.evaluate(()=>document.querySelector('[data-tab="relatorio"]').click());await p.waitForTimeout(1200);
 const [w]=await Promise.all([p.waitForEvent('download',{timeout:20000}),f.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&/word/i.test(b.textContent));b.click()})]);
 ok(/\.docx?$/.test(w.suggestedFilename()),'Word gerado ('+w.suggestedFilename()+')');
 await p.waitForSelector('#uvs-copia',{timeout:6000}).catch(()=>{});
 const t=await p.evaluate(()=>document.querySelector('#uvs-copia')?.innerText||'');
 ok(/1 foto/.test(t),'faixa aparece e conta a foto');
 const [d]=await Promise.all([p.waitForEvent('download',{timeout:10000}),p.click('#uvs-copia [data-c="sim"]')]);
 const arq=await d.path(),j=JSON.parse(fs.readFileSync(arq,'utf8'));
 ok(/^inspecao-.*\.json$/.test(d.suggestedFilename())&&j.salvas.length===1&&j.salvas[0].fotos.length===1&&/^data:image\/jpeg/.test(j.salvas[0].fotos[0].blob.__uvsBlob),'arquivo com respostas e foto ('+d.suggestedFilename()+')');
 ok(await f.evaluate(()=>DrogariaAPI.getState().meta.fantasia)==='Drogaria Teste da Cópia','a inspeção em andamento continua aberta e intacta');
 ok(await lembra('Relatorio.docx')===false,'não repete o lembrete para a mesma inspeção');
 ok(!erros.length,'sem erros na página '+erros.join(' | '));
 /* outro aparelho */
 const c2=await b.newContext(),q=await c2.newPage();q.on('dialog',x=>x.accept());await q.goto(T.INDEX);await q.waitForTimeout(900);
 const [fc]=await Promise.all([q.waitForEvent('filechooser'),q.evaluate(()=>UvisSalvas.importar('drogaria','',''))]);
 const copia=arq+'.json';fs.copyFileSync(arq,copia);await fc.setFiles(copia);await q.waitForTimeout(1200);fs.unlinkSync(copia);
 const s=await q.evaluate(()=>UvisSalvas.salvas());ok(s.length===1&&s[0].nFotos===1,'importada em outro aparelho: '+(s[0]&&s[0].nome));
 await q.evaluate(id=>UvisSalvas.retomar(id),s[0].id);await q.waitForTimeout(5000);
 const g=q.frames().find(x=>x!==q.mainFrame());
 ok(await g.evaluate(()=>DrogariaAPI.getState().meta.fantasia||JSON.stringify(DrogariaAPI.getState().answers||{}).length>5),'retomada com as respostas');
}finally{await b.close()}})();
