'use strict';
/* Atacadista — licença inicial pelo Formulário XIV.H (trilha “xivh”): triagem dos itens VIII e IX,
   sincronização com as atividades e condições do roteiro, “não aplicável — atividade não iniciada”
   só para perguntas de registro de operação, e conclusão por atividade e classe no item 14
   (RDC 16/2014, art. 15, I, “c”, e § 4º). Uso: node scripts/e2e/atacadista-xivh.cjs */
const T=require('./lib.cjs');
(async()=>{
 const b=await T.navegador();
 /* card no menu do grupo */
 {const {unpack}=require('../integrated-html.cjs');const {html}=unpack(require('path').join(__dirname,'..','..','index.html'));
  const i=html.indexOf('"grupo-atacadista":'),g=i<0?'':html.slice(i,i+1500);
  if(!/Atacadista — licença inicial \(Formulário XIV\.H\)/.test(g)||!/"trilha=xivh"/.test(g))T.falha('menu: card da licença inicial ausente do grupo Atacadista');}
 /* trilha xivh */
 {const {p,f,erros}=await T.abre('Medicamentos','distribuidoras-transportadoras','Atacadista — licença inicial (Formulário XIV.H)','trilha=xivh',{browser:b,viewport:{width:1100,height:1300}});
  const r=await f.evaluate(async()=>{const o={};
   o.on=xhOn();o.tela0=distTela1View();
   const x=xh();x.ativ=['dist','imp','frac','dep'];x.classes=['01','02','03','15','20'];x.inicial='Sim';xhSync();
   o.acts=state.meta.activities.slice();o.flags=state.meta.flags.slice();o.emAt=state.report.emAtividade;o.tela=distTela1View();
   /* não aplicável em lote: só licença, AFE, AE e Livro de Registro Específico */
   o.botaoLote=(o.tela.match(/data-xh-na="1">([^<]*)</)||[])[1]||'';
   const pend=xhPrePendentes().length;document.querySelector('body').insertAdjacentHTML('beforeend','<button id="xhna" data-xh-na="1"></button>');document.getElementById('xhna').click();
   const na=Object.entries(state.answers).filter(([k,a])=>[XH_NA,XH_NA_AUT,XH_NA_LIVRO].includes(a.evidence)).map(([k])=>k);o.pend=pend;o.naTxt=XH_NA;o.naFora=na.filter(k=>!XH_PRE.includes(k));o.naReg=na.filter(k=>state.answers[k].evidence===XH_NA);o.livro=(state.answers['xc-05']||{}).evidence===XH_NA_LIVRO;o.naQtd=na.length;o.aut=XH_AUT.filter(k=>(state.answers[k]||{}).evidence!==XH_NA_AUT);o.docs=[(state.distDocs.afe||{}).status,(state.distDocs.ae||{}).status];
   o.temSistema=['q343','q157','q199','q368','q319'].filter(k=>(state.answers[k]||{}).evidence===XH_NA);
   /* exigidos com a empresa pronta para funcionar: fora da lista de registro de operação */
   o.exigidos=['q201','q230','q269','q902','q328','q205','q394','q228','q231','q232','q179'].filter(k=>XH_REGISTRO.includes(k));
   /* botão por pergunta: só nas de registro de operação */
   const qq=id=>DATA.sections.flatMap(s=>s.questions).find(q=>q.id===id);
   o.btnReg=/data-xh-nai="q176"/.test(questionHtml(qq('q176')));o.btnSis=/data-xh-nai/.test(questionHtml(qq('q343')))||/data-xh-nai/.test(questionHtml(qq('q201')));
   state.answers.q176={evidence:'Sem estoque.'};document.querySelector('body').insertAdjacentHTML('beforeend','<button id="xhnai" data-xh-nai="q176"></button>');document.getElementById('xhnai').click();
   o.nai=state.answers.q176;o.pNai=xhPendencias().filter(t=>/^q176:/.test(t));delete state.answers.q176;
   o.pLivro=xhPendencias().filter(t=>/^xc-05:/.test(t));
   /* uso indevido: estrutura marcada como não iniciada */
   state.answers.q343={status:'NA',evidence:XH_NA};o.pIndevido=xhPendencias().filter(t=>/^q343:/.test(t));
   delete state.answers.q343;
   /* matriz e item 14 */
   o.cel=xhCelulas();o.pVazio=xhPendencias().filter(t=>/Item 14: falta a conclusão/.test(t));
   for(const k of o.cel)state.plan.xh[k]='Cumpre as Boas Práticas';
   state.plan.xh['frac|03']='Não cumpre as Boas Práticas';state.plan.xh['frac|15']='Não cumpre as Boas Práticas';state.plan.xh['imp|20']='Cumpre as Boas Práticas com Ação Corretiva';
   o.plan=planView();o.conc=xhConclusao();o.pend2=ddAnexoIPendencias(false).filter(t=>/classificação final|Item 14: falta/.test(t));
   Object.assign(state.meta,{company:'Distribuidora Inicial Ltda',cnpj:'00.025.841/0001-53',address:'Rua A, 1',start:'2026-11-24',end:'2026-11-24'});save();
   const a1=await ddAnexoI({final:false});o.a1=a1.nodes.map(ddNodeText).join('\n');
   return o});
  if(!r.on)T.falha('trilha xivh: modo não ativado');
  if(!/Formulário XIV\.H — atividades e classes declaradas/.test(r.tela0))T.falha('etapa 1: painel do Formulário XIV.H ausente');
  if(/data-array="meta\.activities"/.test(r.tela))T.falha('etapa 1: na trilha xivh, as atividades vêm do Formulário XIV.H, não das caixas antigas');
  for(const a of ['Distribuir','Expedir','Importar','Armazenar'])if(!r.acts.includes(a))T.falha('sincronização: falta a atividade '+a+': '+r.acts);
  if(r.acts.includes('Transportar'))T.falha('sincronização: transporte próprio não marcado');
  for(const fl of ['controlados','insumos','xh_frac','xh_gases'])if(!r.flags.includes(fl))T.falha('sincronização: falta a condição '+fl);
  if(r.emAt!=='Não')T.falha('licença inicial: “estabelecimento em atividade” deveria vir como Não');
  for(const s of ['laboratório de controle da qualidade próprio','classe gases medicinais','Portaria SVS/MS nº 344/1998, art. 2º, § 7º','não cabe no CNAE 4644-3/01','Marcar '])if(!r.tela.includes(s))T.falha('etapa 1: falta “'+s+'”');
  if(!r.pend||r.naQtd!==r.pend)T.falha('não aplicável em lote: marcou '+r.naQtd+' de '+r.pend);
  if(r.aut.length)T.falha('licença inicial: licença, AFE e AE deveriam ir como não aplicáveis, com o motivo próprio: '+r.aut.join(', '));
  if(r.docs.join('|')!=='Não possui|Não possui')T.falha('licença inicial: AFE e AE (com controlados) deveriam vir como “Não possui”: '+r.docs);
  if(r.naFora.length)T.falha('não aplicável em lote: marcou pergunta fora de licença, AFE, AE e livro: '+r.naFora.join(', '));
  if(r.naReg.length)T.falha('não aplicável em lote: perguntas de registro de operação não vão em lote: '+r.naReg.join(', '));
  if(r.pend!==4||!r.livro)T.falha('não aplicável em lote: esperado licença, AFE, AE e Livro de Registro Específico (4), veio '+r.pend+(r.livro?'':'; livro sem o motivo próprio'));
  if(r.botaoLote!=='Marcar licença, AFE, AE e Livro de Registro Específico como não aplicáveis')T.falha('botão do lote: '+r.botaoLote);
  if(r.exigidos.length)T.falha('licença inicial: estas são exigidas com a empresa pronta para funcionar: '+r.exigidos.join(', '));
  if(!r.btnReg||r.btnSis)T.falha('botão “Atividade não iniciada”: deveria aparecer só nas perguntas de registro de operação');
  if(!r.nai||r.nai.status!=='NA'||r.nai.evidence!==r.naTxt+' Sem estoque.')T.falha('botão “Atividade não iniciada”: resposta '+JSON.stringify(r.nai));
  if(r.pNai.length||r.pLivro.length)T.falha('pendência indevida: '+r.pNai.concat(r.pLivro).join(' | '));
  if(r.temSistema.length)T.falha('não aplicável em lote: pergunta de sistema marcada: '+r.temSistema.join(', '));
  if(!r.pIndevido.length)T.falha('pendência: “atividade não iniciada” em pergunta de estrutura deveria ser apontada');
  if(r.cel.includes('frac|01')||r.cel.includes('frac|20')||!r.cel.includes('frac|03'))T.falha('matriz: fracionar só com insumos: '+r.cel);
  if(!r.pVazio.length)T.falha('pendência: matriz vazia deveria ser apontada');
  if(r.pend2.length)T.falha('pendências do Anexo I com a matriz preenchida: '+r.pend2.join(' | '));
  if(!/Conclusão por atividade e classe/.test(r.plan)||!/data-xh-cel="dist\|01"/.test(r.plan))T.falha('análise do plano: quadro de conclusão ausente');
  const a1=r.a1;
  for(const s of ['14.1 Cumpre as Boas Práticas ☒','14.3 Cumpre as Boas Práticas com Ação Corretiva ☒','14.4 Não cumpre as Boas Práticas ☒','Fracionar insumo farmacêutico: insumos farmacêuticos, insumos farmacêuticos sujeitos ao controle especial','Importar: gases medicinais','Estabelecimento em atividade: não.','cumpre os requisitos de controle especial da Portaria SVS/MS nº 344/1998 e da Portaria SVS/MS nº 6/1999','(RDC Anvisa nº 16/2014, art. 15, § 4º)','Autorização de Funcionamento: não possui.','a licença sanitária só será deferida após a publicação da AFE (Portaria SMS nº 266/2025, art. 17, § 1º)','Licença inicial: foram verificados'])if(!a1.includes(s))T.falha('Anexo I, item 14: falta “'+s+'”');
  /* módulo de insumos, importação de insumos, fracionamento e laboratório */
  const m=await f.evaluate(async()=>{const o={};const x=xh();
   x.ativ=['dist','arm'];x.classes=['01'];xhSync();o.sem=DATA.sections.filter(s=>s.__xh).map(s=>s.id);dmCartao8();o.card8sem=DIST_CARDS[7][0];
   x.classes=['01','03'];xhSync();o.ins=DATA.sections.filter(s=>s.__xh).map(s=>s.id);
   x.ativ=['dist','arm','imp','frac'];x.classes=['01','03','15'];xhSync();dmCartao8();o.tudo=DATA.sections.filter(s=>s.__xh).map(s=>s.id);o.card8=DIST_CARDS[7].slice();
   const qs=DATA.sections.filter(s=>s.__xh).flatMap(s=>s.questions);o.n=qs.length;o.ids=qs.map(q=>q.id);
   o.mal=qs.filter(q=>!q.legal||!/«evidência» \(/.test(q.ncText||'')||!/\?$/.test(q.text)).map(q=>q.id);
   o.reg=['xi-13','xr-07','xa-08','xo-10','xl-13'].filter(k=>!XH_REGISTRO.includes(k));o.sis=['xl-01','xf-01','xm-02'].filter(k=>XH_REGISTRO.includes(k));
   state.answers['xf-04']={status:'NC',evidence:'ralo na sala de fracionamento de sólidos.'};state.answers['xl-01']={status:'NC',evidence:'análises microbiológicas feitas fora da empresa.'};state.answers['xm-02']={status:'C'};save();
   o.item92=ddPerguntas('9.2').map(z=>z.q.id);o.item121=ddPerguntas('12.1').map(z=>z.q.id);o.item122=ddPerguntas('12.2').map(z=>z.q.id);
   const a1=await ddAnexoI({final:false});o.a1=a1.nodes.map(ddNodeText).join('\n');
   /* citações: abrem o texto no banco de legislação, quando ele carrega */
   o.cit=[];let base=null;try{base=await LegisV12.texto({law:'RDC Anvisa nº 430/2020, art. 14',device:'RDC Anvisa nº 430/2020, art. 14'})}catch(e){}
   if(!base)o.cit=['SEM_REDE'];else for(const q of qs)for(const parte of String(q.legal).split(';').map(s=>s.trim()).filter(z=>z&&!/^Guia CNEN/.test(z))){let a=null;try{a=await LegisV12.texto({law:parte,device:parte})}catch(e){}if(!(a&&a.some(z=>z.exato&&String(z.texto).trim())))o.cit.push(q.id+': '+parte)}
   return o});
  if(m.sem.length)T.falha('módulo de insumos: sem classe 03/15 não deveria haver blocos: '+m.sem);
  if(m.card8sem!=='Classes e categorias')T.falha('etapa 8 no XIV.H: título '+m.card8sem);
  for(const s of ['xh-ins-geral','xh-ins-receb','xh-ins-arm','xh-ins-exp'])if(!m.ins.includes(s))T.falha('módulo de insumos: falta o bloco '+s);
  for(const s of ['xh-ins-imp','xh-frac-area','xh-lab-inst'])if(m.ins.includes(s))T.falha('módulo de insumos: bloco '+s+' sem importar/fracionar marcado');
  for(const s of ['xh-ins-imp','xh-frac-area','xh-frac-op','xh-frac-val','xh-lab-inst','xh-lab-ativ'])if(!m.tudo.includes(s))T.falha('módulo completo: falta o bloco '+s);
  if(!m.card8[1].includes('xh-frac-op')||!m.card8[1].includes('insumos_gerais'))T.falha('etapa 8: '+JSON.stringify(m.card8));
  if(new Set(m.ids).size!==m.ids.length)T.falha('módulo: ids repetidos');
  if(m.mal.length)T.falha('módulo: pergunta sem citação, sem texto de NC ou sem interrogação: '+m.mal.join(', '));
  if(m.reg.length||m.sis.length)T.falha('módulo: classificação registro/sistema errada: '+m.reg.concat(m.sis).join(', '));
  if(!m.item92.includes('xf-04')||!m.item121.includes('xl-01')||!m.item122.includes('xm-02'))T.falha('módulo: perguntas fora do item do relatório');
  for(const s of ['Há ralo em sala de fracionamento: ralo na sala de fracionamento de sólidos','RDC Anvisa nº 204/2006, Anexo, item 4.3.9','A fracionadora não possui laboratório de controle da qualidade próprio'])if(!m.a1.includes(s))T.falha('Anexo I: falta “'+s+'”');
  if(m.cit[0]==='SEM_REDE')console.log('aviso: banco de legislação inacessível; abertura das citações do módulo não conferida');else if(m.cit.length)T.falha('citações do módulo que não abrem texto ('+m.cit.length+'): '+m.cit.slice(0,12).join(' | '));
  /* controle especial (02/15) e gases medicinais (20) */
  const g=await f.evaluate(async()=>{const o={};const x=xh();
   x.ativ=['dist','trp'];x.classes=['02','20'];xhSync();dmCartao8();o.secs=DATA.sections.filter(s=>s.__xh).map(s=>s.id);o.card8=DIST_CARDS[7][0];o.c8=DIST_CARDS[7][1].slice();o.c7=DIST_CARDS[6][1].slice();o.t7=DIST_CARDS[6][0];
   const qs=DATA.sections.filter(s=>s.__xh).flatMap(s=>s.questions);o.ids=qs.map(q=>q.id);o.legal=Object.fromEntries(qs.map(q=>[q.id,q.legal]));
   o.mal=qs.filter(q=>!q.legal||!/«evidência» \(/.test(q.ncText||'')).map(q=>q.id);o.reg=['xg-notas','xg-lacre','xg-rotulo','xc-09'].filter(k=>!XH_REGISTRO.includes(k));
   x.ativ=['dist'];x.classes=['15'];xhSync();o.so15=DATA.sections.filter(s=>s.__xh).flatMap(s=>s.questions).map(q=>q.id);
   o.cit=[];let base=null;try{base=await LegisV12.texto({law:'RDC Anvisa nº 430/2020, art. 14',device:'RDC Anvisa nº 430/2020, art. 14'})}catch(e){}
   if(!base)o.cit=['SEM_REDE'];else for(const q of qs)for(const parte of String(q.legal).split(';').map(s=>s.trim()).filter(z=>z&&!/^Guia CNEN/.test(z))){let a=null;try{a=await LegisV12.texto({law:parte,device:parte})}catch(e){}if(!(a&&a.some(z=>z.exato&&String(z.texto).trim())))o.cit.push(q.id+': '+parte)}
   return o});
  for(const s of ['xh-ce','xh-gas-reg','xh-gas-areas','xh-gas-rast','xh-gas-transp'])if(!g.secs.includes(s))T.falha('controle especial e gases: falta o bloco '+s);
  for(const s of ['xh-ins-geral','xh-frac-op'])if(g.secs.includes(s))T.falha('classes 02 e 20 não deveriam abrir '+s);
  if(g.card8!=='Classes e categorias')T.falha('etapa 8: título '+g.card8);
  if(!g.c8.includes('controlados')||!g.c8.includes('xh-ce')||g.c8.indexOf('controlados')>g.c8.indexOf('xh-ce')||g.c7.includes('controlados')||g.t7!=='Sistemas e estoque')T.falha('controlados na etapa 8, antes do bloco do XIV.H, e fora da etapa 7: '+JSON.stringify([g.c8,g.c7,g.t7]));
  if(g.ids.includes('xc-04')||!g.ids.includes('xc-07'))T.falha('controle especial: xc-04 só com classe 15 e xc-07 só com classe 02');
  if(!g.so15.includes('xc-04')||g.so15.includes('xc-07'))T.falha('controle especial, classe 15: '+g.so15.filter(x=>/^xc-/.test(x)));
  if(!/^RDC Anvisa nº 887\/2024, art\. 9º, § 1º$/.test(g.legal['xg-afe']||''))T.falha('gases: citação da AFE '+g.legal['xg-afe']);
  if(/dispens|prescri/.test(g.ids.join(' ')))T.falha('gases: dispensação fora do Formulário XIV.H');
  if(g.mal.length||g.reg.length)T.falha('controle especial e gases: '+g.mal.concat(g.reg).join(', '));
  if(g.cit[0]!=='SEM_REDE'&&g.cit.length)T.falha('citações de controle especial e gases que não abrem texto ('+g.cit.length+'): '+g.cit.slice(0,12).join(' | '));
  if(erros.length)T.falha('erros na página: '+erros.slice(0,3).join(' | '));
  await p.close()}
 /* item IX: categorias (radiofármacos, hemoderivados, soros e vacinas); painel uma vez só; aviso no outro card */
 {const {p,f,erros}=await T.abre('Medicamentos','distribuidoras-transportadoras','Atacadista — licença inicial (Formulário XIV.H)','trilha=xivh',{browser:b});
  const r=await f.evaluate(async()=>{const o={};const x=xh();x.ativ=['dist','imp','arm'];x.classes=['01','02'];x.cat=['244','145','006','005','013'];xhSync();save();
   o.cat=x.cat.slice();o.tela=distTela1View();o.painel=(o.tela.match(/Formulário XIV\.H — atividades/g)||[]).length;o.equipe=(o.tela.match(/<h4>Equipe inspetora/g)||[]).length;
   state.meta.flags=[...new Set((state.meta.flags||[]).concat('termolabeis'))];xhSync();o.secs=DATA.sections.filter(s=>s.__xh).map(s=>s.id);dmCartao8();o.card8=DIST_CARDS[7][0];o.c8=DIST_CARDS[7][1].slice();o.c3=DIST_CARDS[2][1].slice();o.t3=DIST_CARDS[2][0];o.frio=DATA.sections.filter(s=>s.id==='xh-frio').flatMap(s=>s.questions.map(q=>q.id));
   const qs=DATA.sections.filter(s=>s.__xh&&/^xh-(radio|bio|frio)/.test(s.id)).flatMap(s=>s.questions);o.ids=qs.map(q=>q.id);
   o.mal=qs.filter(q=>!q.legal||!/«evidência» \(/.test(q.ncText||'')||!/\?$/.test(q.text)).map(q=>q.id);o.reg=['xn-11','xb-04','xb-05'].filter(k=>!XH_REGISTRO.includes(k));
   o.avisos=(()=>{const f=state.meta.flags;state.meta.flags=f.filter(z=>z!=='termolabeis');const t=xhAvisos().join(' ');state.meta.flags=f;return t})();o.semCat=(x.cat=[],xhPendencias().filter(t=>/categorias da classe/.test(t)).length);x.cat=['244','145','006','005'];xhSync();
   for(const k of xhCelulas())state.plan.xh[k]='Cumpre as Boas Práticas';Object.assign(state.meta,{company:'Distribuidora Inicial Ltda',cnpj:'00.025.841/0001-53',start:'2026-11-24',end:'2026-11-24'});save();
   const a1=await ddAnexoI({final:false});o.a1=a1.nodes.map(ddNodeText).join('\n');
   x.ativ=['dist','arm'];xhSync();o.semImp=DATA.sections.filter(s=>s.__xh).map(s=>s.id);
   o.cit=[];let base=null;try{base=await LegisV12.texto({law:'RDC Anvisa nº 430/2020, art. 14',device:'RDC Anvisa nº 430/2020, art. 14'})}catch(e){}
   if(!base)o.cit=['SEM_REDE'];else for(const q of qs)for(const parte of String(q.legal).split(';').map(s=>s.trim()).filter(z=>z&&!/^Guia CNEN/.test(z))){let a=null;try{a=await LegisV12.texto({law:parte,device:parte})}catch(e){}if(!(a&&a.some(z=>z.exato&&String(z.texto).trim())))o.cit.push(q.id+': '+parte)}
   return o});
  if(r.painel!==1||r.equipe!==1)T.falha('etapa 1: painel do XIV.H ('+r.painel+') e equipe ('+r.equipe+') deveriam aparecer uma vez');
  if(r.cat.includes('013'))T.falha('categorias: código de outra classe não deveria ficar marcado');
  for(const s of ['Categorias da classe 01 (item IX)','244 – Radiofármacos','145 – Soros e vacinas','006 – Hemoderivados','Categorias da classe 02 (item IX)'])if(!r.tela.includes(s))T.falha('etapa 1: falta “'+s+'”');
  for(const s of ['xh-radio','xh-bio-imp'])if(!r.secs.includes(s))T.falha('categorias: falta o bloco '+s);
  if(r.semImp.includes('xh-bio-imp')||!r.semImp.includes('xh-radio'))T.falha('categorias: importação de biológicos só com importar marcado: '+r.semImp);
  for(const k of ['xn-01','xn-06','xn-10','xb-01','xb-02','xb-03'])if(!r.ids.includes(k))T.falha('categorias: falta a pergunta '+k);
  if(r.mal.length||r.reg.length)T.falha('categorias: '+r.mal.concat(r.reg).join(', '));
  for(const k of ['termolabeis','qt-equip','xh-frio','xh-radio','xh-bio-imp'])if(!r.c8.includes(k))T.falha('etapa 8: falta '+k+': '+r.c8);
  if(r.c3.includes('termolabeis')||r.t3!=='Recebimento e armazenamento')T.falha('etapa 3 no XIV.H sem termolábeis: '+JSON.stringify([r.t3,r.c3]));
  for(const k of ['xt-01','xt-02','xt-03','xt-04'])if(!r.frio.includes(k))T.falha('cadeia de frio: falta '+k);
  for(const s of ['RDC Anvisa nº 430/2020, art. 6º, parágrafo único','ANSN','marque “Trabalha com termolábeis”'])if(!r.avisos.includes(s))T.falha('avisos: falta “'+s+'”');
  if(r.semCat!==2)T.falha('pendência: classes 01 e 02 sem categoria deveriam ser apontadas ('+r.semCat+')');
  if(!r.a1.includes('Categorias de produto declaradas no Formulário XIV.H, item IX: 244 – radiofármacos; 145 – soros e vacinas; 006 – hemoderivados; 005 – entorpecentes.'))T.falha('Anexo I: categorias do item IX ausentes do item 14');
  if(r.cit[0]==='SEM_REDE')console.log('aviso: banco de legislação inacessível; citações das categorias não conferidas');else if(r.cit.length)T.falha('citações das categorias que não abrem texto: '+r.cit.join(' | '));
  /* o card comum, na mesma inspeção em andamento: aviso, sem o modo XIV.H */
  await p.evaluate(()=>window.__cascaVoltarDireto());await p.waitForTimeout(500);
  await p.evaluate(()=>window.__cascaAbrirRoteiro('Medicamentos','distribuidoras-transportadoras','Atacadista de medicamentos',''));await p.waitForTimeout(4500);
  const g=p.frames().find(x=>x!==p.mainFrame()),c=await g.evaluate(()=>{const t=distTela1View();return {on:xhOn(),aviso:/Inspeção começada no card “Atacadista — licença inicial/.test(t),equipe:(t.match(/<h4>Equipe inspetora/g)||[]).length,xh:DATA.sections.filter(s=>s.__xh).length,t8:DIST_CARDS[7][0],c8:DIST_CARDS[7][1],c3:DIST_CARDS[2][1]}});
  if(c.on||!c.aviso||c.equipe!==1||c.xh||c.t8!=='Controle de qualidade da importadora'||!c.c3.includes('termolabeis')||c.c8.some(k=>/^xh-|^insumos_|^termolabeis$|^controlados$/.test(k)))T.falha('card comum com inspeção do XIV.H: '+JSON.stringify(c));
  if(erros.length)T.falha('erros na página: '+erros.slice(0,3).join(' | '));
  await p.close()}
 /* card comum: sem o painel do XIV.H numa inspeção nova */
 {const {p,f}=await T.abre('Medicamentos','distribuidoras-transportadoras','Atacadista de medicamentos','',{browser:b});
  const r=await f.evaluate(()=>{state=blank();save();return {on:xhOn(),tela:distTela1View(),conc:xhConclusao()}});
  if(r.on||/Formulário XIV\.H — atividades/.test(r.tela)||r.conc)T.falha('card comum: não deveria mostrar o Formulário XIV.H');
  await p.close()}
 /* etapa 8 no celular: todos os itens abrem, a seta → percorre até o fechamento, de onde se vai ao Anexo II, e os chips cabem na tela */
 {const {p,f,erros}=await T.abre('Medicamentos','distribuidoras-transportadoras','Atacadista — licença inicial (Formulário XIV.H)','trilha=xivh',{browser:b,viewport:{width:390,height:844}});
  await f.evaluate(()=>{const x=xh();x.ativ=['dist','imp','arm','frac'];x.classes=['01','02','03','15','20'];x.cat=['145','006','244','003'];x.inicial='Sim';state.meta.flags=(state.meta.flags||[]).concat('termolabeis','ifa');xhSync();save();state.itab='roteiro';state.activeCard=8;state.activeSection=null;renderITab()});
  await T.folha(f,p,8);
  const ids=await f.evaluate(()=>[...document.querySelectorAll('.p2-bloco[data-p2-k="8"] .p2-tema')].map(x=>x.dataset.p2Tema)),esp=await f.evaluate(()=>DIST_CARDS[7][1].slice());
  if(ids.length<20||ids.join()!==esp.join())T.falha('etapa 8: itens na folha: '+ids.length+' de '+esp.length);
  const cab=await f.evaluate(()=>(document.querySelector('header')||{}).textContent||'');if(!/Atacadista — licença inicial/.test(cab)||/Atacadista de medicamentos/.test(cab))T.falha('cabeçalho do card da licença inicial: '+cab.replace(/\s+/g,' ').slice(0,120));
  const vazios=[];
  for(const id of ids){const n=await f.evaluate(id=>[...document.querySelectorAll('.p2-bloco[data-p2-k="8"] .p2-tema[data-p2-tema="'+id+'"] .q')].filter(q=>q.offsetParent).length,id);if(!n)vazios.push(id)}
  if(vazios.length)T.falha('etapa 8: itens que não abrem: '+vazios.join(', '));
  await f.evaluate(id=>__p2.vai(8,id),ids[0]);await p.waitForTimeout(500);
  const seq=[ids[0]];for(let i=0;i<ids.length+3;i++){await f.evaluate(()=>byId('dockNext').click());await p.waitForTimeout(200);const r=await f.evaluate(()=>__p2.A.tela()==='etapa'?__p2.estado().tema:__p2.A.tela());seq.push(r);if(r==='relatorio')break}
  /* depois do último item vem “Fechar a inspeção”, que leva às não conformidades (Anexo II) */
  const fecha=await f.evaluate(()=>{const x=[...document.querySelectorAll('button')].filter(e=>e.offsetParent&&/^Não conformidades$/.test(e.textContent.trim()));if(!/Fechar a inspeção/.test(document.body.innerText)||!x.length)return '';x[x.length-1].click();return state.itab});
  if(seq[seq.length-1]!=='relatorio'||seq.slice(0,-1).join()!==ids.join())T.falha('etapa 8: seta → não percorreu os itens na ordem até o fechamento: '+seq.join(' > '));
  if(!/^anexo2/.test(fecha))T.falha('fechamento: sem o caminho para as não conformidades (Anexo II): '+fecha);
  await f.evaluate(()=>{state.itab='roteiro';state.activeCard=8;state.activeSection=null;renderITab()});await T.folha(f,p,8);await f.evaluate(()=>__p2.vai(8,'xh-frio'));await p.waitForTimeout(700);
  const larg=await f.evaluate(()=>{const vw=document.documentElement.clientWidth,on=document.querySelector('.p2-temas button.on'),r=on&&on.getBoundingClientRect();return {vw,on:r?Math.round(r.width):0,h:r?Math.round(r.height):0,dentro:!!r&&r.left>=0&&r.right<=vw,sw:document.documentElement.scrollWidth}});
  if(!larg.on||larg.on>larg.vw*0.75||!larg.dentro||larg.sw>larg.vw||larg.h<40)T.falha('etapa 8: tema da vez fora do enquadramento: '+JSON.stringify(larg));
  const prog=await f.evaluate(()=>{state.activeCard=null;state.activeSection=null;renderITab();document.body.click();return new Promise(r=>setTimeout(()=>{const c=document.querySelector('.dist-card-menu [data-dist-card="8"] .dist-card-progress');r(c?c.textContent:'')},300))});
  const tot=await f.evaluate(()=>DIST_CARDS[7][1].reduce((n,id)=>{const s=DATA.sections.find(z=>z.id===id);return n+(s?s.questions.length:0)},0));
  if(!new RegExp('^'+tot+' verificações').test(prog))T.falha('etapa 8: progresso do cartão deveria contar '+tot+' verificações: '+prog);
  if(erros.length)T.falha('etapa 8: erros na página: '+erros.slice(0,3).join(' | '));
  await p.close()}
 /* quadro “Enquadramento da importação”: na etapa 8, entre o título e o primeiro item, uma vez; acompanha o que se marca na etapa 1 */
 {const {p,f,erros}=await T.abre('Medicamentos','distribuidoras-transportadoras','Atacadista de medicamentos','',{browser:b,viewport:{width:390,height:844}});
  const pos=()=>f.evaluate(()=>{const bx=[...document.querySelectorAll('#inspectionContent .dm-imp-panel')],b8=document.querySelector('.p2-bloco[data-p2-k="8"]'),m=b8&&b8.querySelector('.p2-tema'),h=b8&&b8.querySelector('.p2-cabe'),x=bx[0];
   return {n:bx.length,antes:!!(x&&m&&(x.compareDocumentPosition(m)&Node.DOCUMENT_POSITION_FOLLOWING)),depoisCab:!!(x&&h&&(h.compareDocumentPosition(x)&Node.DOCUMENT_POSITION_FOLLOWING)),painel:!!(x&&x.offsetParent&&x.closest('.panel')&&b8.contains(x)),txt:x?x.textContent:''}});
  await f.evaluate(()=>{state.meta.activities=['Distribuir','Importar'];state.meta.flags=['imp_detentor'];save();state.itab='roteiro';state.activeCard=8;state.activeSection=null;renderITab()});await T.folha(f,p,8);
  let r=await pos();
  if(r.n!==1||!r.antes||!r.depoisCab||!r.painel||!/Enquadramento da importação/.test(r.txt)||!/Detentora do registro/.test(r.txt))T.falha('etapa 8: quadro de importação fora do lugar: '+JSON.stringify(Object.assign(r,{txt:r.txt.slice(0,60)})));
  /* na tela: desmarcar e marcar na etapa 1 muda o quadro e os itens da etapa 8 */
  const marca=async t=>{await f.evaluate(t=>{const l=[...document.querySelectorAll('.p2-bloco[data-p2-k="1"] label')].find(x=>x.textContent.trim().startsWith(t));l.querySelector('input').click()},t);await p.waitForTimeout(900);for(let i=0;i<40&&await f.evaluate(()=>__p2.estado().pendente);i++)await p.waitForTimeout(150)};
  await marca('Medicamentos de que é detentora do registro');
  r=await pos();if(r.n!==1||!r.antes||!/Marque o que a empresa importa/.test(r.txt))T.falha('etapa 8: sem triagem, deveria pedir a marcação do que a empresa importa: '+JSON.stringify(r));
  await marca('Insumos farmacêuticos ativos (IFA)');
  r=await pos();if(r.n!==1||!/só empresa com AFE pode importar/.test(r.txt)||!await f.evaluate(()=>!!document.querySelector('.p2-bloco[data-p2-k="8"] .p2-tema[data-p2-tema="insumos_ifa"]')))T.falha('etapa 8: marcar IFA deveria trazer o enquadramento e o bloco de IFA: '+JSON.stringify(r));
  await marca('Importar');
  r=await pos();if(r.n)T.falha('etapa 8: sem importar, o quadro não deveria aparecer');
  if(erros.length)T.falha('quadro de importação: erros na página: '+erros.slice(0,3).join(' | '));
  await p.close()}
 await b.close();
 console.log(process.exitCode?'atacadista-xivh: FALHOU':'atacadista-xivh: OK');
})();
