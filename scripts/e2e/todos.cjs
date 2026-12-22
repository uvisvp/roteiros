'use strict';
/* Executa a suíte de ponta a ponta. Uso: node scripts/e2e/todos.cjs [--parte i/n] [--juntos k] */
const {execFile}=require('node:child_process'),path=require('node:path');
const D=__dirname,ROOT=path.join(D,'..','..');
const PASSOS=[
 ['funções comuns (salvas, apagar, retorno)',['funcoes.cjs']],
 ['casca: busca de roteiros, rascunho no cartão e Nova inspeção, foco e diálogos acessíveis; cartões inteiros no celular',['campo-uso.cjs']],
 ['roteiro corrido (Drogaria): rolagem por todas as etapas, tela parada, dependências, limpar e busca nas Infrações',['roteiro-corrido.cjs','drogaria']],
 ['roteiro corrido (Atacadista): rolagem por todas as etapas, tela parada, dependências, limpar e busca nas Não conformidades',['roteiro-corrido.cjs','distribuidoras-transportadoras']],
 ['roteiro corrido (Farmácia com manipulação): rolagem por todas as etapas, tela parada, dependências, limpar e busca nas Infrações',['roteiro-corrido.cjs','farmacia-manipulacao']],
 ['página inicial: busca por pergunta, CNPJ e produto; Em andamento e Continuar no ponto em que parou',['inicio-busca.cjs']],
 ['índice da busca da página inicial em dia com os roteiros',['../roteiro-corrido-indice.cjs','--confere']],
 ['leitor de documentos no aparelho: baixa uma vez, lê e continua sem internet',['leitor.cjs']],
 ['leitura de documento: origem de cada dado, conferência campo a campo, QR Code, aviso de tipo e PDF sem internet desde a instalação',['leitor-conferencia.cjs']],
 ['Drogaria: guarda de medicamentos (RDC 44/2009, art. 76), destinação (RDC 768/2022) e uso leigo/atacado (RDC 16/2014)',['drogaria-guarda-destinacao.cjs']],
 ['aba Infrações: baixar as selecionadas e rascunho do auto, com dispositivos sem repetir (todos os motores); Drogaria: controlados por tipo de receituário e rastreabilidade',['infracoes-saida.cjs']],
 ['base comprimida: casca e roteiros leem .json.gz quando o .json não está publicado',['base-gz.cjs']],
 ['cópia da inspeção: lembrete ao gerar o Word, exportação com fotos e retomada em outro aparelho',['copia-inspecao.cjs']],
 ['uso sem internet: app guardado na instalação, primeira abertura offline e sem novo download',['offline.cjs']],
 ['data local: data padrão e nomes de arquivo no fuso do aparelho (22h30 em São Paulo)',['data-local.cjs']],
 ['drogaria: respostas no relatório',['drogaria-relatorio.cjs']],
 ['drogaria: Receita, atividades, vacinação/EAC e amostragem de controlados',['drogaria-ajustes.cjs']],
 ['drogaria: SNGPC com fichas próprias e correção que substitui o registro',['drogaria-sngpc.cjs']],
 ['drogaria: pendente só na pergunta tocada, receitas de outra UF e citações do art. 86',['drogaria-pendentes-citacoes.cjs']],
 ['SNCR: transição do art. 18 da RDC 1.000/2025 nos roteiros e no banco',['sncr-transicao.cjs']],
 ['manipulação: respostas no relatório',['varredura.cjs','Medicamentos','farmacia-manipulacao','Farmácia com manipulação','',"document.querySelector('#cardGrid button, .ui-card-grid button')?.click();;document.querySelector('.man-item-card,[data-man-item]')?.click()"]],
 ['Produtos: um rascunho por trilha (fabricante, atacadista, transportador), migração e nome do Word',['produtos-trilhas.cjs']],
 ['produtos: navegação padrão e relatório',['padrao.cjs','Produtos','produtos-correlatos','Atacadista / distribuidor','atividade=atacadista']],
 ['alimentos: navegação padrão e relatório',['padrao.cjs','Alimentos','servicos-alimentacao-roteiro','Inspeção do estabelecimento']],
 ['alimentos: setores, atalhos, módulos por setor, filtragem, licenciamento e relatório',['alimentos-setores.cjs']],
 ['Odontologia e Alimentos: o que saiu do perfil fica na tela, mas não é emitido',['odonto-emissao.cjs']],
 ['cobertura nos relatórios: minuta com pendência, totais e Atacadista sem avaliação',['cobertura.cjs']],
 ['Alimentos: emissão pelo perfil estrito',['alimentos-emissao.cjs']],
 ['Odontologia: PDF sem janela extra e opção sem efeito retirada',['odonto-pdf.cjs']],
 ['Rotulagem de alimento: conclusão exige texto do rótulo e constatações',['ficha-rotulagem.cjs']],
 ['Rotulagem: avaliação do rótulo por foto (qualidade, normas, contas conferidas pelo inspetor, só o confirmado na ficha, sem internet)',['rotulagem-foto.cjs']],
 ['odontologia: navegação padrão e relatório',['padrao.cjs','Odontologia','odontologia','Odontologia']],
 ['serviços assistenciais (ILPI): navegação padrão e relatório',['padrao.cjs','Serviços assistenciais','servicos-assistenciais','ILPI','servico=ilpi']],
 ['academias e piscinas: navegação padrão e relatório',['padrao.cjs','Serviços','academia-piscina','Academias e piscinas']],
 ['academias e piscinas: perfil, infrações, foto, citação e Word',['academia.cjs']],
 ['estética (serviço de saúde): navegação padrão e relatório',['padrao.cjs','Serviços','estetica','Estética e beleza','p_tipo=saude']],
 ['estética (interesse à saúde): navegação padrão e relatório',['padrao.cjs','Serviços','estetica','Estética e beleza','p_tipo=interesse']],
 ['estética: roteiro do ROI, perfil, infrações com constatação e Word',['estetica.cjs']],
 ['vacinação (card único): navegação padrão e relatório',['padrao.cjs','Serviços','vacinacao','Vacinação']],
 ['EAC Serviço Tipo I: navegação padrão e relatório',['padrao.cjs','Serviços','eac-tipo1','EAC — Serviço Tipo I']],
 ['EAC Serviço Tipo II: navegação padrão e relatório',['padrao.cjs','Serviços','eac-tipo2','EAC — Serviço Tipo II']],
 ['EAC Serviço Tipo III: navegação padrão e relatório',['padrao.cjs','Serviços','eac-tipo3','EAC — Serviço Tipo III']],
 ['transporte de material biológico: navegação padrão e relatório',['padrao.cjs','Serviços','transporte-biologico','Transporte de material biológico']],
 ['radiologia convencional: navegação padrão e relatório',['padrao.cjs','Serviços','imagem-convencional','Radiologia convencional']],
 ['mamografia: navegação padrão e relatório',['padrao.cjs','Serviços','imagem-mamografia','Mamografia']],
 ['tomografia: navegação padrão e relatório',['padrao.cjs','Serviços','imagem-tomografia','Tomografia computadorizada']],
 ['ressonância magnética: navegação padrão e relatório',['padrao.cjs','Serviços','imagem-ressonancia','Ressonância magnética']],
 ['ultrassonografia: navegação padrão e relatório',['padrao.cjs','Serviços','imagem-ultrassom','Ultrassonografia']],
 ['hemodinâmica: navegação padrão e relatório',['padrao.cjs','Serviços','imagem-hemodinamica','Hemodinâmica e radiologia intervencionista']],
 ['transporte e imagem: inventário de veículos, perfil, equipamentos e Lei 13.725',['transporte-imagem.cjs']],
 ['busca do estabelecimento na Anvisa pelo CNPJ (motor e módulos próprios)',['cnpj-anvisa.cjs']],
 ['Central de Consultas: CNES (modo, Automático, CNPJ e mantenedora)',['central-cnes.cjs']],
 ['Conferência de IFA: produtos irregulares pelo CNPJ do fornecedor e pelo lote',['ifa-irregulares.cjs']],
 ['Central de Consultas: produtos não regularizados como dispositivos médicos',['central-naoreg.cjs']],
 ['Padronização: Campo, Apagar dados, rótulos, progresso das seções, Atacadista e cor da resposta',['padronizacao.cjs']],
 ['Produtos: relatórios e Anexo III no modelo do POP-O-SNVS-013 rev. 9',['produtos-pop13.cjs']],
 ['Checklist de documentos: cartão, marcação, foto, Word à parte, exportar/importar e modalidades',['checklist-documentos.cjs']],
 ['Atacadista de medicamentos e de gases: documentos nos modelos da Anvisa (POP-O-SNVS-011 e 023), roteiro e citações',['atacadista-modelos.cjs']],
 ['Atacadista — licença inicial (Formulário XIV.H): triagem, não aplicável por atividade não iniciada e conclusão por atividade e classe',['atacadista-xivh.cjs']],
 ['Padronização nos demais núcleos: tela parada ao responder, lista de itens × resposta, enunciados e Serviços assistenciais sem repetição',['resposta-lista.cjs']],
 ['gases medicinais: navegação padrão e relatório',['padrao.cjs','Medicamentos','gases-medicinais','Atacadista de gases medicinais']],
 ['EAC em drogaria: navegação padrão e relatório',['padrao.cjs','Medicamentos','eac-drogaria','EAC em drogaria']],
 ['vacinação em drogaria: navegação padrão e relatório',['padrao.cjs','Medicamentos','vacina-drogaria','Vacinação em drogaria']],
 ['grupos: Serviços (vacinação, EAC) e Medicamentos igual ao site Medicamentos',['grupos.cjs']],
 ['checklist por ponto, anotação, inventário por ambiente e perfil (EAC)',['checklist.cjs']],
 ['checklist por ponto: odontologia, alimentos, produtos e assistenciais',['pontos.cjs']],
 ['Lei 13.725 em toda irregularidade e sem lista de normas (odontologia, alimentos, produtos, assistenciais)',['lei13725.cjs']],
 ['infração descrita pela constatação (produtos e assistenciais)',['constatacao.cjs']],
 ['Produtos: inventário por requisito ligado às perguntas (sugestão pela resposta “Não”)',['produtos-inventario.cjs']],
 ['Serviços assistenciais: redação direta, licença uma vez, repetições fora da tela e fundamentos revistos',['assistenciais-revisao.cjs']],
 ['Odontologia: perfil pelo tipo de estabelecimento (atalhos, salas, listas recolhíveis), roteiro filtrado e conteúdo íntegro',['odontologia-perfil.cjs']],
 ['Serviços assistenciais: modalidade dos demais acolhimentos e características do serviço filtram o roteiro',['assistenciais-perfil.cjs']],
 ['Serviços assistenciais: Centro Dia sem termolábeis, SAICA sem total, limpar apaga a anotação e CNAE da RAPS confirmado',['assistenciais-regras.cjs']],
 ['Estética: atividades do estabelecimento, citação por atividade e roteiro pelo perfil',['estetica-perfil.cjs']],
 ['Diagnóstico por imagem: um roteiro para uma ou mais modalidades, conteúdo íntegro',['imagem-servico.cjs']],
 ['Auditoria de 14/11: resposta e itens exigidos coerentes em todas as transições',['auditoria-pontos.cjs']],
 ['Auditoria de 14/11: EAC (RDC 1.043/2026), CNPJ alfanumérico, conclusão de rascunho, citações vigentes e calculadora',['auditoria-1411.cjs']],
 ['prévia do relatório na aba Relatório e cores da Central de Consultas',['relatorio-aba.cjs']],
 ['“Para saber mais” com fonte e Lei 13.725 só onde não há norma específica, no roteiro',['saber-mais-roteiros.cjs']],
 ['saber mais e orientações não escondem perguntas (odontologia)',['saber-mais.cjs','Odontologia','odontologia','Odontologia']],
 ['teclado não cobre o campo no celular',['teclado.cjs']],
 ['saber mais e orientações não escondem perguntas (distribuidora)',['saber-mais.cjs','Medicamentos','distribuidoras-transportadoras','Atacadista de medicamentos']],
 ['distribuidora: respostas no relatório',['varredura.cjs','Medicamentos','distribuidoras-transportadoras','Atacadista de medicamentos'],{PERMITIDOS:'^Conformidade do conteúdo||^Descrição das não conformidades||^Categorização das não conformidades||^Classificação final adotada'}]
];
/* As varreduras da drogaria são longas: cada seção é um passo próprio, para caber em execução paralela. */
const i0=PASSOS.findIndex(x=>x[1][0]==='drogaria-relatorio.cjs');
PASSOS.splice(i0,1,...['1','2','4','5','7','6','8'].map(s=>['drogaria: respostas no relatório (seção '+s+')',['drogaria-relatorio.cjs',s]]));
/* Opções: --parte i/n roda só a fatia i de n (1 a n); --juntos k roda k passos ao mesmo tempo;
   --limite s encerra o passo que passar de s segundos (padrão 1200). */
const op=n=>{const i=process.argv.indexOf('--'+n);return i<0?'':process.argv[i+1]};
const [parte,partes]=(op('parte')||'1/1').split('/').map(Number),juntos=+op('juntos')||1,limite=(+op('limite')||1200)*1000;
if(!(parte>=1&&parte<=partes))throw new Error('--parte inválida: use i/n, com i de 1 a n');
const fila=PASSOS.filter((_,i)=>i%partes===parte-1),total=fila.length;
let falhas=0;const tempos=[];
function roda([nome,args,env]){return new Promise(ok=>{const t0=Date.now();
 execFile('node',[path.join(D,args[0]),...args.slice(1)],{cwd:ROOT,env:{...process.env,...(env||{})},encoding:'utf8',timeout:limite,maxBuffer:64*1024*1024},(e,out,err)=>{
  const s=Math.round((Date.now()-t0)/1000);tempos.push([s,nome]);
  let t='\n▶ '+nome+' ('+s+' s)\n';
  if(e){falhas++;t+=out+String(err).slice(-2000)+(e.killed?'\n✗ passou do limite de '+limite/1000+' s':'')+'\n✗ falhou\n'}
  else t+=out.split('\n').filter(l=>/FALHA|SEM EFEITO|SOME|\| perguntas|\| telas|controles|^ok|: OK/.test(l)).slice(-40).join('\n')+'\n';
  process.stdout.write(t);ok()})})}
(async()=>{await Promise.all(Array.from({length:juntos},async()=>{while(fila.length)await roda(fila.shift())}));
 console.log('\nMais demorados: '+tempos.sort((a,b)=>b[0]-a[0]).slice(0,8).map(x=>x[0]+' s '+x[1].slice(0,60)).join(' | '));
 console.log('\n'+total+' passo(s); '+(falhas?falhas+' com falha':'SUÍTE OK'));process.exitCode=falhas?1:0})();
