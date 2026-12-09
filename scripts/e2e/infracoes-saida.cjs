'use strict';
/* Aba Infrações: “Baixar infrações selecionadas” e “Rascunho do auto de infração” (pedido de 09/12/2026).
   Um roteiro de cada motor: marca infrações, baixa os dois documentos Word e confere o conteúdo — no
   rascunho, as infrações e, abaixo, os dispositivos infringidos, cada um uma vez só. Na Drogaria, a
   seleção fica gravada no rascunho e volta ao reabrir; e as infrações de controlados citam só o
   dispositivo do tipo de receituário (Portaria 344/1998, arts. 57, 59 e 60 para C1/C5).
   Uso: node scripts/e2e/infracoes-saida.cjs */
const T=require('./lib.cjs'),{execFileSync}=require('node:child_process');
const ok=(c,m)=>{if(c)console.log('ok  '+m);else T.falha(m)};
const xmlTexto=x=>x.split('</w:p>').map(l=>l.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').trim()).filter(Boolean);
async function baixa(p,f,tipo){
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:15000}),f.click('[data-uvs-inf="'+tipo+'"]')]);
  const arq=await d.path();execFileSync('unzip',['-tq',arq]);
  return {nome:d.suggestedFilename(),linhas:xmlTexto(execFileSync('unzip',['-p',arq,'word/document.xml']).toString())};
}
function secao(L,ini,fim){const a=L.indexOf(ini);if(a<0)return [];const r=L.slice(a+1);const b=r.findIndex(x=>fim.test(x));return b<0?r:r.slice(0,b)}
async function confere(p,f,rot,n){
  const bar=await f.evaluate(()=>!!document.querySelector('.uvs-inf-saida [data-uvs-inf="lista"]')&&!!document.querySelector('.uvs-inf-saida [data-uvs-inf="auto"]'));
  ok(bar,rot+': botões na aba Infrações');
  const lista=await baixa(p,f,'lista');
  ok(/^Infracoes_selecionadas_.*\.docx$/.test(lista.nome)&&lista.linhas[0]==='INFRAÇÕES SANITÁRIAS SELECIONADAS'&&lista.linhas.filter(l=>/^Dispositivos: /.test(l)).length===n,rot+': Word das selecionadas com '+n+' infração(ões) e os dispositivos de cada uma ('+lista.nome+')');
  const auto=await baixa(p,f,'auto');
  const inf=secao(auto.linhas,'1 INFRAÇÕES CONSTATADAS',/^2 DISPOSITIVOS INFRINGIDOS$/).filter(l=>/^\d+\. /.test(l));
  const disp=secao(auto.linhas,'2 DISPOSITIVOS INFRINGIDOS',/^3 PONTOS A CONFERIR/);
  ok(/^Rascunho_auto_infracao_.*\.docx$/.test(auto.nome)&&auto.linhas[0]==='RASCUNHO DO AUTO DE INFRAÇÃO'&&inf.length===n,rot+': rascunho do auto com as '+n+' infrações ('+auto.nome+')');
  ok(disp.length>0&&new Set(disp).size===disp.length,rot+': dispositivos infringidos listados uma vez cada ('+disp.length+')');
  return {lista,auto,disp};
}
(async()=>{
  const b=await T.navegador();
  try{
  /* Drogaria */
  {const {p,f,erros}=await T.abre('Medicamentos','drogaria','Drogaria','',{browser:b});
   await f.evaluate(()=>document.querySelector('[data-tab="achados"]').click());await p.waitForTimeout(1500);
   ok(await f.evaluate(()=>!/Baixar seleção para consulta/.test(document.body.innerText)),'drogaria: o botão de texto antigo saiu');
   const ids=['ctrl_quant_c1','ctrl_valid_c1','ctrl_reter_rce','ctrl_excede_rce','nf_origem','ctrl_escr_mov'];
   await f.evaluate(ids=>ids.forEach(id=>{const c=document.querySelector('[data-inventory-pick="'+id+'"]');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))}),ids);
   await p.waitForTimeout(400);
   const {auto,lista,disp}=await confere(p,f,'drogaria',ids.length);
   const L=auto.linhas.join('\n');
   ok(disp.includes('Portaria SVS/MS nº 344/1998, art. 60')&&disp.includes('Portaria SVS/MS nº 344/1998, art. 59')&&disp.includes('Portaria SVS/MS nº 344/1998, art. 53')&&disp.filter(x=>x==='Lei Municipal nº 13.725/2004, art. 50').length===1,'drogaria: C1/C5 com os arts. 57, 59 e 60, art. 53 e a Lei 13.725, art. 50, uma vez');
   ok(disp.includes('RDC Anvisa nº 44/2009, art. 31, caput e § 2º')&&disp.includes('RDC Anvisa nº 22/2014, art. 16')&&disp.includes('Lei Federal nº 5.991/1973, art. 37, parágrafo único'),'drogaria: rastreabilidade além da nota fiscal (RDC 22/2014, art. 16; Lei 5.991/1973, art. 37)');
   ok(!/conforme o tipo|conforme a lista/.test(L)&&/3 PONTOS A CONFERIR ANTES DA LAVRATURA[\s\S]*Infração \d: A Portaria nº 344\/1998 não tem artigo próprio/.test(L),'drogaria: sem “conforme o tipo”; o alerta do excedente vai para “pontos a conferir”');
   ok(lista.linhas.some(l=>/^Atenção: A Portaria nº 344\/1998 não tem artigo próprio/.test(l)),'drogaria: o Word das selecionadas traz o alerta da infração');
   const sel=await f.evaluate(()=>DrogariaAPI.getState().meta.infracoes_sel||[]);
   ok(sel.length===ids.length,'drogaria: a seleção fica gravada no rascunho ('+sel.length+')');
   ok(!erros.length,'drogaria: sem erros na página'+(erros.length?': '+erros.join(' | '):''));
   /* reabre na mesma página (mesmo armazenamento) */
   await p.reload();await p.waitForTimeout(900);
   await p.evaluate(()=>window.__cascaAbrirRoteiro('Medicamentos','drogaria','Drogaria',''));await p.waitForTimeout(4500);
   const f2=p.frames().find(x=>x!==p.mainFrame());
   await f2.evaluate(()=>document.querySelector('[data-tab="achados"]').click());await p.waitForTimeout(1500);
   const marcadas=await f2.evaluate(()=>[...document.querySelectorAll('[data-inventory-pick]:checked')].map(c=>c.dataset.inventoryPick));
   ok(ids.every(id=>marcadas.includes(id))&&marcadas.length===ids.length,'drogaria: ao reabrir, as infrações continuam marcadas ('+marcadas.length+')');
   await p.close();}
  /* Serviços (roteiro-simples) */
  {const {p,f,erros}=await T.abre('Serviços','academia-piscina','Academias e piscinas','',{browser:b});
   await f.evaluate(()=>UvisPadrao.vai({aba:'infracoes'}));await p.waitForTimeout(400);
   await f.evaluate(()=>[...document.querySelectorAll('[data-rs-inf]')].slice(0,3).forEach(c=>c.click()));await p.waitForTimeout(500);
   const n=await f.evaluate(()=>window.__uvsInfracoes().itens.length);
   await confere(p,f,'academias e piscinas',n);
   /* separação dos dispositivos: casos de citação que já atribuíram artigo à norma errada */
   const casos=await f.evaluate(()=>{const D=UvisInfracoes.dispositivos;return {
     e:D(['Lei Municipal nº 13.725/2004, art. 66, e RDC Anvisa nº 1.002/2025, arts. 131 a 134.']),
     cc:D(['Lei Municipal nº 13.725/2004, art. 63, c/c art. 12 da RDC nº 502/2021 e art. 50, inciso I, da Lei Federal nº 10.741/2003']),
     par:D(['Lei Municipal nº 13.725/2004, art. 46, § 1º, e 50; RDC Anvisa nº 275/2019, art. 4, §§ 4º e 5º, e 10.']),
     nota:D(['Portaria SMS nº 2.619/2011, item 11 — Aplicável quando houver produção de gelo; Lei Municipal nº 13.725/2004, art. 31, § 2º']),
     cont:D(['Lei Municipal nº 13.725/2004, art. 90; art. 90, § 1º; art. 69','Lei Municipal nº 13.725/2004, art. 69'])}});
   ok(JSON.stringify(casos.e)===JSON.stringify(['Lei Municipal nº 13.725/2004, art. 66','RDC Anvisa nº 1.002/2025, arts. 131 a 134']),'dispositivos: “…, e RDC …” separa as normas sem levar artigos para a Lei 13.725');
   ok(casos.cc.length===1&&/c\/c art\. 12 da RDC nº 502\/2021 e art\. 50, inciso I, da Lei Federal/.test(casos.cc[0]),'dispositivos: citação com “c/c” fica inteira');
   ok(JSON.stringify(casos.par)===JSON.stringify(['Lei Municipal nº 13.725/2004, art. 46, § 1º','Lei Municipal nº 13.725/2004, art. 50','RDC Anvisa nº 275/2019, art. 4, §§ 4º e 5º','RDC Anvisa nº 275/2019, art. 10']),'dispositivos: “§ 1º, e 50” e “§§ 4º e 5º, e 10” separam o artigo seguinte');
   ok(JSON.stringify(casos.nota)===JSON.stringify(['Portaria SMS nº 2.619/2011, item 11','Lei Municipal nº 13.725/2004, art. 31, § 2º']),'dispositivos: a observação depois de “—” não entra na linha');
   ok(JSON.stringify(casos.cont)===JSON.stringify(['Lei Municipal nº 13.725/2004, art. 69','Lei Municipal nº 13.725/2004, art. 90','Lei Municipal nº 13.725/2004, art. 90, § 1º']),'dispositivos: “art. 69” repetido em duas infrações sai uma vez');
   ok(n===3&&!erros.length,'academias e piscinas: 3 marcadas, sem erros'+(erros.length?': '+erros.join(' | '):''));
   await p.close();}
  /* Farmácia com manipulação */
  {const {p,f,erros}=await T.abre('Medicamentos','farmacia-manipulacao','Farmácia com manipulação','',{browser:b});
   await f.evaluate(()=>document.querySelector('[data-tab="infracoes"]').click());await p.waitForTimeout(800);
   await f.evaluate(()=>{for(const n of [31,32]){const b=document.querySelector('[data-pin-infra="'+n+'"]');b.click()}});await p.waitForTimeout(500);
   const {disp}=await confere(p,f,'manipulação',2);
   ok(disp.some(x=>/^RDC nº 67\/2007, Regulamento Técnico, item 5\.6$/.test(x))&&disp.some(x=>/^Portaria SVS\/MS nº 344\/1998/.test(x)),'manipulação: dispositivos da RDC 67/2007 e da Portaria 344/1998 ('+disp.join(' | ')+')');
   ok(!erros.length,'manipulação: sem erros na página'+(erros.length?': '+erros.join(' | '):''));
   await p.close();}
  /* Odontologia */
  {const {p,f,erros}=await T.abre('Odontologia','odontologia','Odontologia','',{browser:b});
   await f.evaluate(()=>{DATA.infractions.slice(0,2).forEach(i=>state.sel[i.id]=true);UvisPadrao.vai({aba:'infracoes'})});await p.waitForTimeout(500);
   await confere(p,f,'odontologia',2);ok(!erros.length,'odontologia: sem erros na página'+(erros.length?': '+erros.join(' | '):''));await p.close();}
  /* Serviços assistenciais */
  {const {p,f,erros}=await T.abre('Serviços assistenciais','servicos-assistenciais','ILPI','servico=ilpi',{browser:b});
   await f.evaluate(()=>UvisPadrao.vai({aba:'infracoes'}));await p.waitForTimeout(400);
   for(const k of [0,1]){await f.evaluate(k=>[...document.querySelectorAll('[data-as-mark="SEL"][data-kind="inf"]')].filter(x=>x.getAttribute('aria-pressed')!=='true')[0].click(),k);await p.waitForTimeout(400)}
   await f.evaluate(()=>{const t=document.querySelector('[data-as-nota^="inf|"]');t.value='Constatação de teste';t.dispatchEvent(new Event('input',{bubbles:true}))});await p.waitForTimeout(300);
   const {lista,auto}=await confere(p,f,'assistenciais',2);
   ok(lista.linhas.includes('Constatação: Constatação de teste')&&auto.linhas.includes('Constatação: Constatação de teste'),'assistenciais: a constatação digitada vai para os dois documentos');
   ok(!erros.length,'assistenciais: sem erros na página'+(erros.length?': '+erros.join(' | '):''));await p.close();}
  /* Alimentos */
  {const {p,f,erros}=await T.abre('Alimentos','servicos-alimentacao-roteiro','Inspeção do estabelecimento','',{browser:b});
   await f.evaluate(()=>{const e=window.__uvsSaEstado();e.cfg.infractions.slice(0,2).forEach(i=>e.st.inf[i.id]=1);UvisPadrao.vai({aba:'infracoes'})});await p.waitForTimeout(500);
   await confere(p,f,'alimentos',2);ok(!erros.length,'alimentos: sem erros na página'+(erros.length?': '+erros.join(' | '):''));await p.close();}
  /* Produtos */
  {const {p,f,erros}=await T.abre('Produtos','produtos-correlatos','Transportador','atividade=transportadora',{browser:b});
   await f.evaluate(()=>UvisPadrao.vai({aba:'infracoes'}));await p.waitForTimeout(500);
   for(const k of [0,1]){await f.evaluate(()=>{const c=[...document.querySelectorAll('[data-infraction]')].filter(x=>!x.checked)[0];c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(400)}
   const n=await f.evaluate(()=>window.__uvsInfracoes().itens.length);
   await confere(p,f,'produtos',n);ok(n===2&&!erros.length,'produtos: 2 marcadas, sem erros'+(erros.length?': '+erros.join(' | '):''));await p.close();}
  /* nada marcado: aviso, sem documento vazio */
  {const {p,f}=await T.abre('Serviços','vacinacao','Vacinação','',{browser:b});
   await f.evaluate(()=>UvisPadrao.vai({aba:'infracoes'}));await p.waitForTimeout(400);
   let msg='';p.removeAllListeners('dialog');p.on('dialog',d=>{msg=d.message();d.accept()});
   let baixou=false;p.on('download',()=>baixou=true);
   await f.click('[data-uvs-inf="auto"]');await p.waitForTimeout(800);
   ok(/Nenhuma infração selecionada/.test(msg)&&!baixou,'sem infração marcada: avisa e não gera documento');
   await p.close();}
  }finally{await b.close();}
  console.log(process.exitCode?'infracoes-saida: FALHOU':'infracoes-saida: OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
