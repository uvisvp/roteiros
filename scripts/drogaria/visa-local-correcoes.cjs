'use strict';
/* Correções declaradas no catálogo integrado da Drogaria (VISA_LOCAL, bloco app--drogaria).
   O VISA_LOCAL é protegido: test-pwa-scope exige que fique igual ao da main, salvo as correções
   desta lista, cada uma com o motivo e a data da autorização. Aplicadas por
   scripts/repack-medicamentos.cjs. Idempotente: correção já aplicada não muda nada. */
const CORRECOES = [
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'interdicao', campo: 'citation',
    de: 'Lei Municipal nº 13.725/2004, art. 100, caput e § 1º.',
    para: 'Lei Municipal nº 13.725/2004, art. 109, caput e § 1º.',
    motivo: 'Descumprir interdição: o art. 100 trata do livre acesso da autoridade sanitária e não tem parágrafos; o assunto é o art. 109 (caput: produto, equipamento e utensílio interditados; § 1º: local), já referência do item (lm109).',
    autorizado: '2026-11-19'},
  /* Inutilização de controlados: a Portaria 344/1998 em vigor não trata do assunto (arts. 82 e 84
     revogados pela RDC 768/2022; art. 83, bulas); arts. 100 e 109 da Lei 13.725 também não. A perda é
     escriturada com justificativa, entre elas o Termo de inutilização da vigilância sanitária
     (Portaria SVS/MS 6/1999, art. 93, § 4º, “c”, AnvisaLegis, conferido em 19/11/2026); resíduos de
     controlados seguem a regulamentação sanitária (RDC 222/2018, art. 65); registro de estoque de
     controlados (Lei 13.725/2004, art. 50, § 2º). Nenhuma norma localizada obriga a lavratura do termo
     em toda inutilização: o texto deixa de afirmar isso. */
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_inutiliza', campo: 'citation',
    de: 'Portaria SVS/MS nº 344/1998, arts. 82 a 84; Lei Municipal nº 13.725/2004, arts. 100 e 109.',
    para: 'Portaria SVS/MS nº 6/1999, art. 93, § 4º, alínea “c”; RDC Anvisa nº 222/2018, art. 65; Lei Municipal nº 13.725/2004, art. 50, § 2º.',
    motivo: 'Dispositivos citados revogados ou de outro assunto.', autorizado: '2026-11-19'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_inutiliza', campo: 'refs',
    de: ['r344_67_69', 'lm100', 'lm109'], para: ['p6_93', 'r222_65', 'lm50'],
    motivo: 'Referências internas da nova citação.', autorizado: '2026-11-19'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_inutiliza', campo: 'text',
    de: 'Promover a inutilização ou o descarte de medicamentos sujeitos a controle especial sem a lavratura do Termo de Inutilização pela autoridade sanitária.',
    para: 'Inutilizar ou descartar medicamentos sujeitos a controle especial sem documento que justifique a perda na escrituração, como o Termo de Inutilização expedido pela vigilância sanitária, ou em desacordo com a regulamentação de resíduos.',
    motivo: 'O texto exigia termo lavrado pela autoridade sanitária em toda inutilização, o que a norma citada não prevê.', autorizado: '2026-11-19'},
  /* Medicamentos — controlados, quantidade e rastreabilidade (pedido de 09/12/2026). Textos conferidos na base
     (AnvisaLegis: Portaria SVS/MS 344/1998, Portaria SVS/MS 6/1999, RDC 44/2009, RDC 22/2014, RDC 471/2021,
     RDC 1.000/2025, RDC 1.028/2026; Planalto: Lei 5.991/1973). Cada infração cita só o dispositivo do caso:
     as que diziam “conforme o tipo de receituário” foram separadas por tipo. */
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_quant', campo: 'text',
    de: 'Dispensar quantidade acima do limite legal sem a justificativa exigida do prescritor.',
    para: 'Dispensar medicamento das listas A1, A2 ou A3 em quantidade acima do limite da Notificação de Receita “A” (5 ampolas ou 30 dias de tratamento) sem a justificativa do prescritor com CID ou diagnóstico e posologia, datada e assinada.',
    motivo: 'A infração reunia três receituários (“conforme a lista”) e omitia a lista C1/C5, cujo limite está nos arts. 57 e 59 e a justificativa no art. 60. Separada por tipo: “A” (art. 43), “B” (art. 46), C2 (art. 50, § 1º) e C1/C5 (arts. 57, 59 e 60), para o auto citar só o dispositivo do caso.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_quant', campo: 'citation',
    de: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, arts. 43, 46 e 50, conforme a lista e a forma farmacêutica.',
    para: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 43, caput e § 1º.',
    motivo: 'Idem.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_quant', campo: 'refs',
    de: ['lm50', 'r344_41_53'],
    para: ['lm50', 'r344_43'],
    motivo: 'Referências internas da nova citação.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_valid', campo: 'text',
    de: 'Dispensar medicamento sujeito a controle especial com notificação ou receita fora do prazo de validade aplicável.',
    para: 'Dispensar medicamento das listas A1, A2 ou A3 mediante Notificação de Receita “A” com mais de 30 dias da emissão.',
    motivo: 'A citação listava quatro artigos “conforme o tipo de receituário”. Separada por tipo: “A” (art. 41), “B” (art. 45), C2 (art. 50, caput) e C1/C5 (art. 52, § 1º).', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_valid', campo: 'citation',
    de: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, arts. 41, 45, 50 e 52, conforme o tipo de receituário.',
    para: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 41.',
    motivo: 'Idem.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_valid', campo: 'refs',
    de: ['lm50', 'r344_41_53'],
    para: ['lm50', 'r344_41'],
    motivo: 'Referências internas da nova citação.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_reter', campo: 'text',
    de: 'Dispensar medicamento sujeito a controle especial sem retenção da notificação ou da via da receita exigida, ou sem devolver a via destinada ao paciente.',
    para: 'Dispensar medicamento das listas A1, A2, A3, B1, B2 ou C2 sem reter a Notificação de Receita ou sem devolver ao paciente a receita carimbada como comprovante da dispensação.',
    motivo: 'A infração juntava a notificação (art. 35, § 5º) e a Receita de Controle Especial em duas vias (arts. 52 e 53). Separada: notificação aqui; 1ª e 2ª vias da receita de controle especial em infração própria.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_reter', campo: 'citation',
    de: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 35, § 5º, e arts. 52 e 53.',
    para: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 35, § 5º.',
    motivo: 'Idem.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_reter', campo: 'refs',
    de: ['lm50', 'r344_35', 'r344_41_53'],
    para: ['lm50', 'r344_35'],
    motivo: 'Referências internas da nova citação.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_preench', campo: 'text',
    de: 'Dispensar medicamento sujeito a controle especial mediante receita ou notificação ilegível, rasurada ou com itens obrigatórios incompletos.',
    para: 'Dispensar medicamento das listas A1, A2, A3, B1, B2 ou C2 mediante Notificação de Receita ilegível, com emenda ou rasura, ou com itens da receita ou da notificação não preenchidos.',
    motivo: 'A citação (art. 35, §§ 3º e 4º) só alcança a notificação; a Receita de Controle Especial (art. 52, §§ 1º e 2º, e art. 55) passa a ter infração própria.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_diverge', campo: 'citation',
    de: 'Lei Municipal nº 13.725/2004, art. 50, § 2º; RDC Anvisa nº 22/2014, art. 10.',
    para: 'Lei Municipal nº 13.725/2004, art. 50, § 2º; RDC Anvisa nº 22/2014, art. 15.',
    motivo: 'O art. 10 trata da escrituração e da transmissão; a igualdade entre o estoque físico e o escriturado é o art. 15.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_diverge', campo: 'refs',
    de: ['lm50', 'r22_6_11'],
    para: ['lm50', 'r22_15'],
    motivo: 'Referências internas da nova citação.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_diverge', campo: 'alert',
    de: '',
    para: 'Antes de enquadrar, considere arquivos não enviados ou não validados no prazo de transmissão (RDC nº 22/2014, art. 36, parágrafo único).',
    motivo: 'A própria RDC nº 22/2014 (art. 36, parágrafo único) manda considerar arquivos pendentes ao comparar estoques na inspeção.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_bmpo', campo: 'text',
    de: 'Não remeter o BMPO trimestral ou anual à autoridade sanitária dentro dos prazos aplicáveis, quando exigível.',
    para: 'Não apresentar à autoridade sanitária o BMPO trimestral (até o dia 15 de janeiro, abril, julho e outubro) ou o anual (até 31 de janeiro), quando a drogaria vende medicamentos das listas A1, A2, A3, B2 ou C4.',
    motivo: '“Quando exigível” não dizia quando: o art. 69 limita o BMPO às listas A1, A2, A3, B2 e C4 e fixa os prazos, repetidos na Portaria nº 6/1999, art. 104, §§ 1º e 2º.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_bmpo', campo: 'citation',
    de: 'Lei Municipal nº 13.725/2004, art. 50, § 2º; Portaria SVS/MS nº 344/1998, art. 69 e § 1º.',
    para: 'Lei Municipal nº 13.725/2004, art. 50, § 2º; Portaria SVS/MS nº 344/1998, art. 69, caput e § 1º; Portaria SVS/MS nº 6/1999, art. 104, §§ 1º e 2º.',
    motivo: 'Idem.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_bmpo', campo: 'refs',
    de: ['lm50', 'r344_67_69'],
    para: ['lm50', 'r344_67_69', 'p6_104'],
    motivo: 'Referências internas da nova citação.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'ctrl_bmpo', campo: 'alert',
    de: '',
    para: 'A RDC nº 22/2014 substituiu a escrituração em livros pelo SNGPC (art. 35), mas não trata do BMPO; confirme a exigência adotada pela autoridade sanitária local antes de autuar.',
    motivo: 'Nenhuma norma da base dispensa o BMPO para quem escritura no SNGPC; o alerta evita autuação sem conferir a prática local.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'nf_origem', campo: 'text',
    de: 'Não comprovar a origem e a rastreabilidade dos produtos por notas fiscais idôneas.',
    para: 'Manter em estoque produto cuja origem não é comprovada por nota fiscal de compra que discrimine nome, lote e fabricante.',
    motivo: 'A nota fiscal comprova a origem, mas não esgota a rastreabilidade (pedido de 09/12/2026): escrituração no SNGPC, registro no sistema, anotações na receita e arquivo de documentos passam a ter infrações próprias.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'nf_origem', campo: 'citation',
    de: 'Lei Municipal nº 13.725/2004, arts. 46 e 50; RDC Anvisa nº 44/2009, art. 31.',
    para: 'Lei Municipal nº 13.725/2004, arts. 46 e 50; RDC Anvisa nº 44/2009, art. 31, caput e § 2º.',
    motivo: 'O § 2º exige nome, lote e fabricante discriminados na nota fiscal de compra.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'eletr_sncr', campo: 'citation',
    de: 'Lei Municipal nº 13.725/2004, art. 50; RDC Anvisa nº 1.000/2025, art. 13, II e III, observada a.',
    para: 'Lei Municipal nº 13.725/2004, art. 50; RDC Anvisa nº 1.000/2025, art. 13, II e III.',
    motivo: 'Citação truncada (“observada a.”). A RDC nº 1.028/2026 só alterou o prazo de disponibilização do SNCR (art. 16 da RDC nº 1.000/2025), assunto do alerta do item, e não é dispositivo infringido.', autorizado: '2026-12-09'},
  /* SNCR em operação desde 30/09/2026 (página do SNCR no portal da Anvisa, conferida em 22/12/2026) e art. 18
     da RDC 1.000/2025 na redação da RDC 1.046/2026. */
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'eletr_sncr', campo: 'text',
    de: 'Deixar de conferir a numeração e registrar integralmente a utilização do receituário eletrônico no SNCR, após a disponibilização operacional da funcionalidade.',
    para: 'Deixar de conferir a numeração ou de registrar integralmente a utilização do receituário eletrônico no SNCR.',
    motivo: 'A funcionalidade está disponível desde 30/09/2026: a condição deixou de fazer sentido no texto da infração.', autorizado: '2026-12-22'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'eletr_sncr', campo: 'alert',
    de: 'Somente após a disponibilização operacional do SNCR e observada a regra de transição.',
    para: 'Vale para dispensação a partir de 30/09/2026. Receita de Controle Especial ou sujeita à retenção emitida em meio eletrônico sem número do SNCR até 03/03/2027 é aceita durante a validade e não configura esta infração (RDC nº 1.000/2025, art. 18, caput e § 1º, redação da RDC nº 1.046/2026). A exceção não abrange a Notificação de Receita.',
    motivo: 'Regra de transição do art. 18 na redação da RDC 1.046/2026.', autorizado: '2026-12-22'},
  {arquivo: 'roteiros/drogaria.json', lista: 'perguntas', item: 'eletronico_numeracao', campo: 'ajuda', de: undefined,
    para: 'Receita de Controle Especial ou sujeita à retenção emitida sem número do SNCR até 03/03/2027 é aceita durante a validade: não marque este item por isso. Notificação de Receita não tem essa exceção (RDC 1.000/2025, art. 18, redação da RDC 1.046/2026).',
    motivo: 'Aviso visível no item: a exceção do art. 18 decide se há irregularidade.', autorizado: '2026-12-22'},
  {arquivo: 'roteiros/drogaria.json', lista: 'perguntas', item: 'eletronico_registro', campo: 'ajuda', de: undefined,
    para: 'Receita de Controle Especial ou sujeita à retenção emitida sem número do SNCR até 03/03/2027 é aceita durante a validade: não marque este item por isso. Notificação de Receita não tem essa exceção (RDC 1.000/2025, art. 18, redação da RDC 1.046/2026).',
    motivo: 'Aviso visível no item: a exceção do art. 18 decide se há irregularidade.', autorizado: '2026-12-22'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'eletr_guarda', campo: 'text',
    de: 'Não guardar os registros eletrônicos de utilização pelo prazo legal ou não os disponibilizar à fiscalização, após a implantação da funcionalidade.',
    para: 'Não guardar os registros eletrônicos de utilização pelo prazo legal ou não os disponibilizar à fiscalização.',
    motivo: 'Idem: funcionalidade disponível desde 30/09/2026.', autorizado: '2026-12-22'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'eletr_guarda', campo: 'alert',
    de: 'Somente após a disponibilização operacional do SNCR.',
    para: 'Vale para dispensação a partir de 30/09/2026, quando o registro de uso passou a existir no SNCR.',
    motivo: 'Idem.', autorizado: '2026-12-22'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'super_sep', campo: 'citation',
    de: 'Lei Municipal nº 13.725/2004, arts. 46 e 50; Lei Federal nº 5.991/1973, art. 6, §§ 2º e 5º, incluídos pela; Lei Federal nº 15.357/2026.',
    para: 'Lei Municipal nº 13.725/2004, arts. 46 e 50; Lei Federal nº 5.991/1973, art. 6, §§ 2º e 5º.',
    motivo: 'Citação quebrada: “incluídos pela; Lei Federal nº 15.357/2026” fazia a lei que incluiu os parágrafos aparecer como dispositivo infringido.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria-inventario.json', item: 'super_ctrl', campo: 'citation',
    de: 'Lei Municipal nº 13.725/2004, art. 50; Lei Federal nº 5.991/1973, art. 6, § 4º, incluído pela; Lei Federal nº 15.357/2026.',
    para: 'Lei Municipal nº 13.725/2004, art. 50; Lei Federal nº 5.991/1973, art. 6, § 4º.',
    motivo: 'Idem.', autorizado: '2026-12-09'},
  /* Destinação dos medicamentos e uso leigo dos produtos para saúde (pedido de 09/12/2026). */
  {arquivo: 'roteiros/drogaria.json', lista: 'perguntas', item: 'sem_embalagem_hospitalar', campo: 'pergunta',
    de: 'A comercialização das embalagens dos medicamentos amostrados é permitida à drogaria?',
    para: 'Os medicamentos e produtos para saúde vendidos a leigo são de venda permitida à drogaria (sem “USO RESTRITO A ESTABELECIMENTOS DE SAÚDE”, sem “PROIBIDA A VENDA” e sem indicação de uso profissional)?',
    motivo: 'Pedido de 09/12/2026: “embalagem hospitalar” não existe mais (RDC 71/2009 revogada pela RDC 768/2022, art. 104, III). A pergunta passa a usar a destinação da RDC 768/2022 (art. 2º) e o uso leigo dos produtos para saúde (RDC 16/2014, art. 2º, V). Trechos em scripts/drogaria/fontes/.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria.json', lista: 'perguntas', item: 'sem_embalagem_hospitalar', campo: 'frase_positiva',
    de: 'A comercialização das embalagens dos medicamentos amostrados é permitida à drogaria.',
    para: 'Os medicamentos e produtos para saúde vendidos a leigo são de venda permitida à drogaria.',
    motivo: 'Pedido de 09/12/2026: “embalagem hospitalar” não existe mais (RDC 71/2009 revogada pela RDC 768/2022, art. 104, III). A pergunta passa a usar a destinação da RDC 768/2022 (art. 2º) e o uso leigo dos produtos para saúde (RDC 16/2014, art. 2º, V). Trechos em scripts/drogaria/fontes/.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria.json', lista: 'perguntas', item: 'sem_embalagem_hospitalar', campo: 'frase_negativa',
    de: 'Foram encontradas embalagens cuja permissão de comercialização precisa ser conferida.',
    para: 'Foram encontrados medicamentos ou produtos para saúde de uso restrito a estabelecimentos de saúde comercializados a leigo.',
    motivo: 'Pedido de 09/12/2026: “embalagem hospitalar” não existe mais (RDC 71/2009 revogada pela RDC 768/2022, art. 104, III). A pergunta passa a usar a destinação da RDC 768/2022 (art. 2º) e o uso leigo dos produtos para saúde (RDC 16/2014, art. 2º, V). Trechos em scripts/drogaria/fontes/.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria.json', lista: 'perguntas', item: 'sem_embalagem_hospitalar', campo: 'pendencia_validacao',
    de: 'Conferir categoria, rotulagem aprovada e norma específica; embalagem hospitalar não é enquadramento automático.',
    para: 'Conferir a destinação e o uso no registro da apresentação (RDC 768/2022, art. 2º, I, III, IV e XXXIII; RDC 16/2014, art. 2º, V). “PROIBIDA A VENDA” é obrigatória na destinação governamental e facultativa na destinação a estabelecimentos de saúde (RDC 768/2022, art. 44, § 2º); rótulos anteriores à adequação ainda podem circular (arts. 94 e 95).',
    motivo: 'Pedido de 09/12/2026: “embalagem hospitalar” não existe mais (RDC 71/2009 revogada pela RDC 768/2022, art. 104, III). A pergunta passa a usar a destinação da RDC 768/2022 (art. 2º) e o uso leigo dos produtos para saúde (RDC 16/2014, art. 2º, V). Trechos em scripts/drogaria/fontes/.', autorizado: '2026-12-09'},
  /* Conferência de estoque: art. 15 da RDC 22/2014, com lote (pedido de 09/12/2026). */
  {arquivo: 'roteiros/drogaria.json', lista: 'perguntas', item: 'stock_match', campo: 'pergunta',
    de: 'O estoque físico amostrado corresponde ao estoque escriturado?',
    para: 'O estoque físico amostrado corresponde, em quantidade e lote, ao estoque escriturado no SNGPC e no sistema do estabelecimento?',
    motivo: 'Pedido de 09/12/2026 (lote divergente entre sistema e físico): a igualdade entre o estoque físico e o escriturado é o art. 15 da RDC 22/2014 (“qualitativa e quantitativamente idêntico”), não o art. 10; a pergunta passa a dizer quantidade e lote, como a conferência de estoque por lote da tela.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria.json', lista: 'perguntas', item: 'stock_match', campo: 'frase_positiva',
    de: 'O estoque físico amostrado corresponde ao estoque escriturado.',
    para: 'O estoque físico amostrado corresponde, em quantidade e lote, ao estoque escriturado.',
    motivo: 'Pedido de 09/12/2026 (lote divergente entre sistema e físico): a igualdade entre o estoque físico e o escriturado é o art. 15 da RDC 22/2014 (“qualitativa e quantitativamente idêntico”), não o art. 10; a pergunta passa a dizer quantidade e lote, como a conferência de estoque por lote da tela.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria.json', lista: 'perguntas', item: 'stock_match', campo: 'frase_negativa',
    de: 'Foram constatadas divergências entre estoque físico e escrituração.',
    para: 'Foram constatadas divergências de quantidade ou de lote entre o estoque físico e o escriturado.',
    motivo: 'Pedido de 09/12/2026 (lote divergente entre sistema e físico): a igualdade entre o estoque físico e o escriturado é o art. 15 da RDC 22/2014 (“qualitativa e quantitativamente idêntico”), não o art. 10; a pergunta passa a dizer quantidade e lote, como a conferência de estoque por lote da tela.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria.json', lista: 'perguntas', item: 'stock_match', campo: 'dispositivo',
    de: ['Art. 10'],
    para: ['Art. 15'],
    motivo: 'Pedido de 09/12/2026 (lote divergente entre sistema e físico): a igualdade entre o estoque físico e o escriturado é o art. 15 da RDC 22/2014 (“qualitativa e quantitativamente idêntico”), não o art. 10; a pergunta passa a dizer quantidade e lote, como a conferência de estoque por lote da tela.', autorizado: '2026-12-09'},
  {arquivo: 'roteiros/drogaria.json', lista: 'perguntas', item: 'stock_match', campo: 'refs',
    de: ['rdc-22-2014::artigo::10'],
    para: ['rdc-22-2014::artigo::15'],
    motivo: 'Pedido de 09/12/2026 (lote divergente entre sistema e físico): a igualdade entre o estoque físico e o escriturado é o art. 15 da RDC 22/2014 (“qualitativa e quantitativamente idêntico”), não o art. 10; a pergunta passa a dizer quantidade e lote, como a conferência de estoque por lote da tela.', autorizado: '2026-12-09'}
];
/* Infrações novas no catálogo (mesma autorização): inseridas logo após o item “apos”. */
const NOVOS = [
  /* Lote divergente entre o estoque físico e o escriturado (pedido de 09/12/2026). */
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_diverge', motivo: 'RDC 22/2014, art. 15: estoque físico qualitativa e quantitativamente idêntico ao escriturado no SNGPC e no sistema do estabelecimento; lote divergente é divergência qualitativa.', autorizado: '2026-12-09',
    item: {id: 'ctrl_lote', group: 'Controlados, SNGPC e receituários', text: 'Manter medicamento sujeito a controle especial com lote divergente entre o estoque físico e o escriturado no SNGPC ou no sistema informatizado do estabelecimento.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50, § 2º; RDC Anvisa nº 22/2014, art. 15.',
      refs: ['lm50', 'r22_15'], scope: ['controlled'], alert: 'O art. 15 exige estoque físico qualitativa e quantitativamente idêntico ao escriturado; o lote diferente do escriturado é divergência qualitativa. Antes de enquadrar, considere arquivos não enviados ou não validados no prazo de transmissão (RDC nº 22/2014, art. 36, parágrafo único).'}},
  /* Destinação, uso leigo e comércio atacadista (pedido de 09/12/2026; RDC 768/2022 e RDC 16/2014, AnvisaLegis; trechos em scripts/drogaria/fontes/). */
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'prod_irreg', motivo: 'RDC 768/2022, art. 2º: destinação a estabelecimentos de saúde e uso restrito excluem farmácias e drogarias; destinação governamental é do SUS.', autorizado: '2026-12-09',
    item: {id: 'prod_destinacao', group: 'Produtos, exposição e dispensação', text: 'Manter, expor ou vender medicamento com destinação a estabelecimentos de saúde, de uso restrito a estabelecimentos de saúde ou de destinação governamental.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; RDC Anvisa nº 768/2022, art. 2º, I, III, IV e XXXIII.',
      refs: ['lm50', 'r768_2'], scope: [], alert: 'O enquadramento decorre da destinação definida no registro (RDC nº 768/2022, art. 2º): confira o registro da apresentação. “PROIBIDA A VENDA” é obrigatória na destinação governamental (art. 44) e facultativa na destinação a estabelecimentos de saúde (art. 44, § 2º); “USO RESTRITO A ESTABELECIMENTOS DE SAÚDE” é obrigatória no uso restrito (art. 46). Rótulos anteriores à adequação ainda podem circular (arts. 94 e 95).'}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'prod_destinacao', motivo: 'RDC 16/2014, art. 2º, V: o comércio varejista de produtos para saúde abrange só os de uso leigo, vendidos diretamente a pessoa física para uso pessoal ou doméstico.', autorizado: '2026-12-09',
    item: {id: 'prod_saude_prof', group: 'Produtos, exposição e dispensação', text: 'Vender a pessoa física produto para saúde que não é de uso leigo, como material de uso profissional ou hospitalar.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; RDC Anvisa nº 16/2014, art. 2º, V.',
      refs: ['lm50', 'r16_2'], scope: [], alert: 'O comércio varejista de produtos para saúde abrange só os de uso leigo, em quantidade de uso próprio, vendidos diretamente a pessoa física para uso pessoal ou doméstico (RDC nº 16/2014, art. 2º, V). Confira no registro ou na rotulagem se o produto é de uso profissional.'}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'afe_diverge', motivo: 'RDC 16/2014, art. 2º, VI, e art. 3º: venda a pessoa jurídica ou a profissional para o exercício da atividade é comércio atacadista, que exige AFE de distribuição.', autorizado: '2026-12-09',
    item: {id: 'atac_sem_afe', group: 'Licenciamento e atividade', text: 'Vender medicamento ou produto para saúde a pessoa jurídica ou a profissional para o exercício de sua atividade (comércio atacadista) sem AFE e licença sanitária para distribuição.',
      citation: 'Lei Municipal nº 13.725/2004, art. 90, § 1º; RDC Anvisa nº 16/2014, art. 2º, VI, e art. 3º.',
      refs: ['lm90', 'r16_2', 'r16_3'], scope: [], alert: 'A venda a profissional para uso na atividade (ex.: dentista para o consultório) é comércio atacadista (RDC nº 16/2014, art. 2º, VI; para medicamentos, também RDC nº 430/2020, art. 3º, XII). A AFE de farmácias e drogarias segue a RDC nº 17/2013 (RDC nº 16/2014, art. 6º), não conferida nesta base: confira as atividades autorizadas na AFE e na licença antes de autuar.'}},
  /* Guarda de medicamentos para administração posterior (pedido de 09/12/2026): RDC 44/2009, art. 76 (AnvisaLegis). */
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'sf_injet', motivo: 'RDC 44/2009, art. 76, caput: a sobra de medicamento multidose adquirido no estabelecimento é entregue ao usuário após a administração.', autorizado: '2026-12-09',
    item: {id: 'sf_sobra', group: 'Serviços farmacêuticos', text: 'Deixar de entregar ao usuário, após a administração, a sobra de medicamento de múltiplas doses adquirido no estabelecimento.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; RDC Anvisa nº 44/2009, art. 76, caput.',
      refs: ['lm50', 'r44_76'], scope: ['services', 'inject'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'sf_sobra', motivo: 'RDC 44/2009, art. 76, § 2º: é vedado armazenar medicamento com embalagem primária violada (frasco, ampola ou caneta aberta guardada para o usuário).', autorizado: '2026-12-09',
    item: {id: 'sf_violado', group: 'Serviços farmacêuticos', text: 'Armazenar medicamento cuja embalagem primária tenha sido violada, como frasco, ampola ou caneta aberta guardada para o usuário.',
      citation: 'Lei Municipal nº 13.725/2004, art. 46; RDC Anvisa nº 44/2009, art. 76, § 2º.',
      refs: ['lm46', 'r44_76'], scope: ['services'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_quant', motivo: 'Separação por tipo de receituário (ver ctrl_quant).', autorizado: '2026-12-09',
    item: {id: 'ctrl_quant_b', group: 'Controlados, SNGPC e receituários', text: 'Dispensar medicamento das listas B1 ou B2 em quantidade acima do limite da Notificação de Receita “B” (5 ampolas ou 60 dias de tratamento) sem a justificativa do prescritor com CID ou diagnóstico e posologia, datada e assinada.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 46, caput e § 1º.',
      refs: ['lm50', 'r344_46'], scope: ['controlled'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_quant_b', motivo: 'Separação por tipo de receituário (ver ctrl_quant).', autorizado: '2026-12-09',
    item: {id: 'ctrl_quant_c2', group: 'Controlados, SNGPC e receituários', text: 'Dispensar medicamento da lista C2 (retinoides de uso sistêmico) em quantidade acima do limite da Notificação de Receita Especial (5 ampolas ou 30 dias de tratamento).',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 50, § 1º.',
      refs: ['lm50', 'r344_50'], scope: ['controlled'], alert: 'Para a lista C2 a Portaria nº 344/1998 não prevê justificativa do prescritor acima do limite.'}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_quant_c2', motivo: 'Art. 60 (pedido de 09/12/2026): justificativa acima das quantidades dos arts. 57 e 59, para as listas C1 e C5.', autorizado: '2026-12-09',
    item: {id: 'ctrl_quant_c1', group: 'Controlados, SNGPC e receituários', text: 'Dispensar medicamento das listas C1 ou C5 prescrito acima dos limites da Receita de Controle Especial (mais de 3 substâncias da lista C1 na mesma receita; mais de 5 ampolas ou de 60 dias de tratamento por substância, ou de 6 meses para antiparkinsonianos e anticonvulsivantes) sem a justificativa do prescritor com CID ou diagnóstico e posologia, datada e assinada nas duas vias.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, arts. 57, 59 e 60.',
      refs: ['lm50', 'r344_57_60'], scope: ['controlled'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_quant_c1', motivo: 'Pedido de 09/12/2026 (quantidade superior à prescrita). Enquadramento por falta de documento para o excedente, declarado no alerta.', autorizado: '2026-12-09',
    item: {id: 'ctrl_excede_not', group: 'Controlados, SNGPC e receituários', text: 'Dispensar medicamento das listas A1, A2, A3, B1, B2 ou C2 em quantidade superior à prescrita na Notificação de Receita.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 35, caput; RDC Anvisa nº 44/2009, art. 43.',
      refs: ['lm50', 'r344_35', 'r44_40_51'], scope: ['controlled'], alert: 'A Portaria nº 344/1998 não tem artigo próprio para a quantidade dispensada maior que a prescrita: o excedente sai sem a Notificação de Receita que autoriza a dispensação (art. 35) e sem receita (RDC nº 44/2009, art. 43). Os limites da notificação (arts. 43, 46 e 50, § 1º) tratam da quantidade prescrita, não da dispensada além da receita.'}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_excede_not', motivo: 'Idem.', autorizado: '2026-12-09',
    item: {id: 'ctrl_excede_rce', group: 'Controlados, SNGPC e receituários', text: 'Dispensar medicamento das listas C1 ou C5 em quantidade superior à prescrita na Receita de Controle Especial.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 53; RDC Anvisa nº 44/2009, art. 43.',
      refs: ['lm50', 'r344_53', 'r44_40_51'], scope: ['controlled'], alert: 'A Portaria nº 344/1998 não tem artigo próprio para a quantidade dispensada maior que a prescrita: o excedente sai sem a receita exigida para a dispensação (art. 53; RDC nº 44/2009, art. 43). O art. 59 limita a quantidade prescrita e o art. 60 exige justificativa acima desse limite: não tratam da dispensação além do prescrito (quantidade acima do limite é a infração dos arts. 57, 59 e 60).'}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_valid', motivo: 'Separação por tipo de receituário (ver ctrl_valid).', autorizado: '2026-12-09',
    item: {id: 'ctrl_valid_b', group: 'Controlados, SNGPC e receituários', text: 'Dispensar medicamento das listas B1 ou B2 mediante Notificação de Receita “B” com mais de 30 dias da emissão.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 45.',
      refs: ['lm50', 'r344_45'], scope: ['controlled'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_valid_b', motivo: 'Idem.', autorizado: '2026-12-09',
    item: {id: 'ctrl_valid_c2', group: 'Controlados, SNGPC e receituários', text: 'Dispensar medicamento da lista C2 mediante Notificação de Receita Especial com mais de 30 dias da emissão.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 50, caput.',
      refs: ['lm50', 'r344_50'], scope: ['controlled'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_valid_c2', motivo: 'Idem.', autorizado: '2026-12-09',
    item: {id: 'ctrl_valid_c1', group: 'Controlados, SNGPC e receituários', text: 'Dispensar medicamento das listas C1 ou C5 mediante Receita de Controle Especial com mais de 30 dias da emissão.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 52, § 1º.',
      refs: ['lm50', 'r344_52'], scope: ['controlled'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_reter', motivo: 'Pedido de 09/12/2026 (1ª e 2ª vias): art. 52 (vias “1ª via - Retenção da Farmácia ou Drogaria” e “2ª via - Orientação ao Paciente”) e art. 53 (1ª via retida; 2ª via devolvida com carimbo).', autorizado: '2026-12-09',
    item: {id: 'ctrl_reter_rce', group: 'Controlados, SNGPC e receituários', text: 'Dispensar medicamento das listas C1 ou C5 sem reter a 1ª via da Receita de Controle Especial ou sem devolver ao paciente a 2ª via com o carimbo que comprova o atendimento.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 52, caput, e art. 53.',
      refs: ['lm50', 'r344_52', 'r344_53'], scope: ['controlled'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_reter_rce', motivo: 'Rastreabilidade da dispensação (pedido de 09/12/2026): registro da dispensação na própria prescrição.', autorizado: '2026-12-09',
    item: {id: 'ctrl_anota_not', group: 'Controlados, SNGPC e receituários', text: 'Não preencher, na Notificação de Receita retida, os campos do estabelecimento dispensador: identificação do comprador, carimbo do estabelecimento com a data e o nome do responsável pela dispensação e, no verso, a quantidade dispensada.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 36, alíneas “i”, “j” e “m”; Portaria SVS/MS nº 6/1999, art. 82.',
      refs: ['lm50', 'r344_36', 'p6_82'], scope: ['controlled'], alert: 'Em receituário eletrônico, as anotações são substituídas pelo registro de uso no SNCR (Portaria nº 344/1998, art. 36, § 3º; Portaria nº 6/1999, art. 82, parágrafo único).'}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_anota_not', motivo: 'Idem.', autorizado: '2026-12-09',
    item: {id: 'ctrl_anota_rce', group: 'Controlados, SNGPC e receituários', text: 'Não anotar, no verso da Receita de Controle Especial retida, a quantidade aviada, ou não preencher a identificação do comprador e do estabelecimento dispensador.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 55, alínea “f”; Portaria SVS/MS nº 6/1999, art. 85, alínea “c”.',
      refs: ['lm50', 'r344_55', 'p6_85'], scope: ['controlled'], alert: 'Em receituário eletrônico, ver também o registro de utilização no SNCR (RDC nº 1.000/2025, art. 13, III).'}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_preench', motivo: 'Separação por tipo de receituário (ver ctrl_preench).', autorizado: '2026-12-09',
    item: {id: 'ctrl_preench_rce', group: 'Controlados, SNGPC e receituários', text: 'Dispensar medicamento das listas C1 ou C5 mediante Receita de Controle Especial ilegível, com emenda ou rasura, ou com itens obrigatórios não preenchidos.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; Portaria SVS/MS nº 344/1998, art. 52, §§ 1º e 2º, e art. 55.',
      refs: ['lm50', 'r344_52', 'r344_55'], scope: ['controlled'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_diverge', motivo: 'Rastreabilidade além da nota fiscal (pedido de 09/12/2026): todo estoque movimentado deve estar escriturado (RDC 22/2014, art. 16); controle de estoque por registro especial (Lei 5.991/1973, art. 37, parágrafo único).', autorizado: '2026-12-09',
    item: {id: 'ctrl_escr_mov', group: 'Controlados, SNGPC e receituários', text: 'Deixar de escriturar no SNGPC entrada, saída, perda ou transferência de medicamento sujeito a controle especial, ainda que a movimentação tenha nota fiscal, receita ou notificação.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50, § 2º; Lei Federal nº 5.991/1973, art. 37, parágrafo único; RDC Anvisa nº 22/2014, arts. 10 e 16.',
      refs: ['lm50', 'l5991_37', 'r22_6_11', 'r22_16'], scope: ['controlled'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_escr_mov', motivo: 'Documentos hábeis para a escrituração (Portaria 6/1999, art. 93, § 4º).', autorizado: '2026-12-09',
    item: {id: 'ctrl_escr_doc', group: 'Controlados, SNGPC e receituários', text: 'Escriturar movimentação de medicamento sujeito a controle especial sem o documento que a comprova: entrada sem nota fiscal, saída sem receita ou notificação, perda sem justificativa.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50, § 2º; Portaria SVS/MS nº 6/1999, art. 93, § 4º.',
      refs: ['lm50', 'p6_93'], scope: ['controlled'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_escr_doc', motivo: 'RDC 22/2014, art. 19: cópia de segurança e relatórios para conferência e rastreabilidade.', autorizado: '2026-12-09',
    item: {id: 'ctrl_sistema', group: 'Controlados, SNGPC e receituários', text: 'Manter sistema informatizado de escrituração sem cópia de segurança periódica dos dados, arquivada por 2 anos, ou sem relatórios atualizados de estoque e movimentação com as informações necessárias à conferência e à rastreabilidade.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50, § 2º; RDC Anvisa nº 22/2014, art. 19, I e II.',
      refs: ['lm50', 'r22_19'], scope: ['controlled'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_sistema', motivo: 'Portaria 344/1998, art. 64: arquivo dos comprovantes de movimentação por 2 anos.', autorizado: '2026-12-09',
    item: {id: 'ctrl_arquivo', group: 'Controlados, SNGPC e receituários', text: 'Não manter no estabelecimento, por 2 anos, os documentos que comprovam a movimentação de estoque de medicamentos sujeitos a controle especial, como notas fiscais, notificações e receitas retidas e balanços.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50, § 2º; Portaria SVS/MS nº 344/1998, art. 64, caput.',
      refs: ['lm50', 'r344_64'], scope: ['controlled'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ctrl_arquivo', motivo: 'Lei 5.991/1973, art. 43 (pedido de 09/12/2026).', autorizado: '2026-12-09',
    item: {id: 'ctrl_rasura', group: 'Controlados, SNGPC e receituários', text: 'Manter registro do receituário ou da movimentação de medicamentos sujeitos a controle especial com rasuras, emendas ou irregularidades que prejudiquem a verificação da autenticidade.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50, § 2º; Lei Federal nº 5.991/1973, art. 43.',
      refs: ['lm50', 'l5991_43'], scope: ['controlled'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'ret_reg', motivo: 'Pedido de 09/12/2026 (quantidade superior à prescrita): único dispositivo explícito localizado na base (RDC 471/2021, art. 11).', autorizado: '2026-12-09',
    item: {id: 'anti_quant', group: 'Antimicrobianos e agonistas de GLP-1', text: 'Dispensar medicamento abrangido pela RDC nº 471/2021 em quantidade que não atende essencialmente ao tratamento prescrito.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; RDC Anvisa nº 471/2021, art. 11.',
      refs: ['lm50', 'r471_6_14'], scope: ['retained'], alert: 'O art. 11 admite a apresentação comercial fracionável (RDC nº 80/2006) para ajustar a quantidade ao tratamento prescrito.'}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'anti_quant', motivo: 'Rastreabilidade além da nota fiscal (pedido de 09/12/2026): RDC 471/2021, art. 14.', autorizado: '2026-12-09',
    item: {id: 'ret_sngpc', group: 'Antimicrobianos e agonistas de GLP-1', text: 'Não escriturar no SNGPC a movimentação de compra e venda dos medicamentos abrangidos pela RDC nº 471/2021.',
      citation: 'Lei Municipal nº 13.725/2004, art. 50; RDC Anvisa nº 471/2021, art. 14; RDC Anvisa nº 22/2014, art. 10.',
      refs: ['lm50', 'r471_6_14', 'r22_6_11'], scope: ['retained'], alert: ''}},
  {arquivo: 'roteiros/drogaria-inventario.json', apos: 'forn_irreg', motivo: 'RDC 44/2009, art. 31, caput (antes embutido em nf_origem).', autorizado: '2026-12-09',
    item: {id: 'forn_criterio', group: 'Aquisição e recebimento', text: 'Não estabelecer, documentar e implementar critérios para garantir a origem e a qualidade dos produtos adquiridos.',
      citation: 'Lei Municipal nº 13.725/2004, arts. 46 e 50; RDC Anvisa nº 44/2009, art. 31, caput.',
      refs: ['lm46', 'lm50', 'r44_30_39'], scope: [], alert: ''}}
];
/* Norma embutida trocada pela versão atual da base-vigilancia (dados/legislacao_v12/normas), com a
   assinatura do texto nas referências do catálogo. `sncr`: a partir de que data da inspeção aparecem os
   itens que dependem do SNCR (sncrActive); sem data, eles ficam escondidos. */
const NORMAS = [
  {arquivo: 'legislacao_v12/normas/rdc-1000-2025.json', fonte: './rdc-1000-2025.json',
    de: 'bbc314e4814220129daafebdc8be487f9cebfbafaae9885cd4a80cfbdd35b195',
    motivo: 'Art. 18 na redação da RDC 1.046/2026; texto inteiro conferido no AnvisaLegis.', validado: '2026-12-22', autorizado: '2026-12-22'}
];
const SNCR = {operacional_desde: '2026-09-30', prazo_disponibilizacao: '2026-09-30', dias_transicao: 0, emissao_sem_numero_ate: '2027-03-03', numeracao_obrigatoria_desde: '2027-03-04',
  fonte_oficial: 'https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/inicio-de-nova-etapa-do-sncr-o-que-muda-a-partir-de-30-de-setembro'};
function aplicaNormas(visa) {
  const cat = visa['roteiros/drogaria.json'];
  for (const c of NORMAS) {
    const nova = require(c.fonte), atual = visa[c.arquivo];
    if (!atual || ![c.de, nova.sha256_texto].includes(atual.sha256_texto)) throw Error('VISA_LOCAL: ' + c.arquivo + ' com texto inesperado');
    visa[c.arquivo] = JSON.parse(JSON.stringify(nova));
    for (const r of Object.values(cat.referencias)) if (r.arquivo === c.arquivo) {
      if (!nova.nos.some(n => n.id === r.id)) throw Error('VISA_LOCAL: ' + r.id + ' não existe na versão atual da norma');
      r.sha256_texto = nova.sha256_texto; r.validado_em = c.validado;
    }
  }
  if (![null, SNCR.operacional_desde].includes(cat.sncr.operacional_desde)) throw Error('VISA_LOCAL: data do SNCR inesperada');
  cat.sncr = Object.assign({}, SNCR);
}
/* Referências do catálogo (22/12/2026): os incisos I, III, V, VII e VIII do art. 86 da RDC 44/2009 são
   citados na tela dos POPs e não estavam no catálogo (a janela dizia “não foi possível individualizar”).
   Outras estavam sem a impressão digital do texto, e o app as tratava como “versão divergente”: a
   irregularidade ia para “enquadramento pendente”. A impressão digital vem de outra referência validada da
   mesma norma, e só quando é a da cópia embutida e o dispositivo existe e está vigente. */
const REFERENCIAS = [['i', 'I'], ['iii', 'III'], ['v', 'V'], ['vii', 'VII'], ['viii', 'VIII']]
  .map(([n, r]) => ({id: 'rdc-44-2009::artigo::86::inciso::' + n, norma: 'RDC 44/2009', dispositivo: 'Art. 86, inciso ' + r, arquivo: 'legislacao_v12/normas/rdc-44-2009.json', status: 'validado'}));
function completaReferencias(visa) {
  const refs = visa['roteiros/drogaria.json'].referencias;
  for (const r of REFERENCIAS) refs[r.id] ??= {...r};
  for (const r of Object.values(refs)) {
    if (r.sha256_texto) continue;
    const norma = visa[r.arquivo], no = norma && norma.nos.filter(n => n.id === r.id);
    const base = norma && Object.values(refs).find(x => x.arquivo === r.arquivo && x.sha256_texto === norma.sha256_texto);
    if (!base || no.length !== 1 || !String(no[0].status_vigencia || '').startsWith('vigente')) throw Error('VISA_LOCAL: referência sem base validada: ' + r.id);
    Object.assign(r, {sha256_texto: base.sha256_texto, validado_em: base.validado_em, fonte_oficial: r.fonte_oficial || base.fonte_oficial});
  }
}
function aplica(visa) {
  aplicaNormas(visa);
  completaReferencias(visa);
  for (const c of CORRECOES) {
    const it = (visa[c.arquivo] && visa[c.arquivo][c.lista || 'itens'] || []).find(x => x.id === c.item);
    if (!it) throw Error('VISA_LOCAL: item ' + c.item + ' não localizado em ' + c.arquivo);
    const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (igual(it[c.campo], c.de)) it[c.campo] = JSON.parse(JSON.stringify(c.para));
    else if (!igual(it[c.campo], c.para)) throw Error('VISA_LOCAL: ' + c.item + '.' + c.campo + ' inesperado: ' + JSON.stringify(it[c.campo]));
  }
  for (const n of NOVOS) {
    const itens = visa[n.arquivo] && visa[n.arquivo].itens;
    if (!itens) throw Error('VISA_LOCAL: ' + n.arquivo + ' não localizado');
    const ja = itens.find(x => x.id === n.item.id);
    /* item novo já inserido numa versão anterior desta lista: vale o conteúdo declarado aqui */
    if (ja) { if (JSON.stringify(ja) !== JSON.stringify(n.item)) itens.splice(itens.indexOf(ja), 1, JSON.parse(JSON.stringify(n.item))); continue; }
    const at = itens.findIndex(x => x.id === n.apos);
    if (at < 0) throw Error('VISA_LOCAL: âncora ' + n.apos + ' não localizada para ' + n.item.id);
    itens.splice(at + 1, 0, JSON.parse(JSON.stringify(n.item)));
  }
  return visa;
}
module.exports = {CORRECOES, NOVOS, NORMAS, SNCR, REFERENCIAS, aplica};
