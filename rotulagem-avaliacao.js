/* ============================================================================
   AVALIAÇÃO DO RÓTULO (22/12/2026) — inserida em rotulagem-ocr.html por
   scripts/repack-rotulo-ocr.cjs (marcador AVALIACAO).
   Recebe o texto e a tabela lidos nas fotos e diz, para cada exigência:
     ok        De acordo — o dizer foi lido
     desacordo Em desacordo — há prova lida na própria foto (ou o dizer não está
               em nenhuma foto, quando a equipe informou que fotografou todas as
               faces e a leitura foi boa)
     conferir  Conferir na embalagem — diz o que olhar
     na        Não se aplica pelo que foi lido
   Nada é concluído por falha de leitura, e conta com número só acusa desacordo
   depois que a equipe confirma os números da linha com a foto.
   Artigos conferidos no texto oficial (AnvisaLegis e Câmara) em 22/12/2026.
   ============================================================================ */
(function (g) {
  'use strict';
  var AL = 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&cod_modulo=310&cod_menu=9434&tipo=';
  var U727 = AL + 'RDC&numeroAto=00000727&seqAto=002&valorAno=2022&orgao=RDC/DC/ANVISA/MS',
      U429 = AL + 'RDC&numeroAto=00000429&seqAto=000&valorAno=2020&orgao=RDC/DC/ANVISA/MS',
      U243 = AL + 'RDC&numeroAto=00000243&seqAto=000&valorAno=2018&orgao=RDC/DC/ANVISA/MS',
      U75 = AL + 'INM&numeroAto=00000075&seqAto=000&valorAno=2020&orgao=DC/ANVISA/MS',
      UDL = 'https://www2.camara.leg.br/legin/fed/declei/1960-1969/decreto-lei-986-21-outubro-1969-377501-norma-pe.html',
      R = 'RDC Anvisa nº 727/2022', N4 = 'RDC Anvisa nº 429/2020', S = 'RDC Anvisa nº 243/2018', I = 'IN Anvisa nº 75/2020', D = 'Decreto-Lei nº 986/1969';
  /* chave: [norma, dispositivo, texto oficial, endereço] */
  var NORMAS = {
    r4i: [R, 'art. 4º, I', 'A rotulagem dos alimentos embalados não pode conter vocábulos, sinais, denominações, símbolos, emblemas, ilustrações ou outras representações gráficas que possam tornar a informação falsa, incorreta, insuficiente, ou que possa induzir o consumidor a equívoco, erro, confusão ou engano em relação à verdadeira natureza, composição, procedência, tipo, qualidade, quantidade, validade, rendimento ou forma de uso do alimento.', U727],
    r4iv: [R, 'art. 4º, IV', 'A rotulagem dos alimentos embalados não pode veicular qualquer tipo de alegação relacionada à ausência de alimentos alergênicos ou alérgenos alimentares, exceto nos casos previstos em normas específicas.', U727],
    r4vii: [R, 'art. 4º, VII e VIII', 'A rotulagem dos alimentos embalados não pode: VII - indicar que o alimento possui propriedades medicinais ou terapêuticas; e VIII - aconselhar seu consumo como estimulante, para melhorar a saúde, para prevenir doenças ou com ação curativa.', U727],
    r7: [R, 'art. 7º', 'A rotulagem de alimentos embalados deve apresentar, obrigatoriamente, a declaração das seguintes informações: denominação de venda; lista de ingredientes; advertências sobre os principais alimentos que causam alergias alimentares; advertência sobre lactose; nova fórmula; advertências relacionadas ao uso de aditivos alimentares; rotulagem nutricional; conteúdo líquido; identificação da origem; identificação do lote; prazo de validade; instruções de conservação, preparo e uso do alimento, quando necessário; e outras informações exigidas por normas específicas.', U727],
    r8: [R, 'art. 8º, I e parágrafo único', 'As informações de que trata o art. 7º devem ser declaradas em português, sem prejuízo da existência de textos em outros idiomas. Quando não estiverem em português, deve ser colocada uma etiqueta complementar, na origem ou no destino antes da comercialização, contendo a informação obrigatória.', U727],
    r9: [R, 'art. 9º', 'A declaração da denominação de venda deve: I - observar, pelo menos, uma das denominações estabelecidas nas normas que definem os padrões de identidade e qualidade do alimento; II - constar no painel principal em contraste de cores que assegure sua correta visibilidade.', U727],
    r11: [R, 'art. 11', 'A declaração da lista de ingredientes deve ser realizada por meio da expressão "ingredientes:" ou "ingr.:" seguida da relação dos ingredientes utilizados na formulação do produto, em ordem decrescente de proporção.', U727],
    r12: [R, 'art. 12', 'Os aditivos alimentares devem ser declarados na lista de ingredientes após os demais ingredientes, por meio da função tecnológica principal do aditivo no alimento seguida de, pelo menos, uma das seguintes informações: I - nome completo do aditivo alimentar; ou II - número do aditivo alimentar no Sistema Internacional de Numeração do Codex Alimentarius (INS).', U727],
    r122: [R, 'art. 12, § 2º', 'No caso do aditivo alimentar corante tartrazina (INS 102), a declaração de que trata o inciso I desse artigo [nome completo do aditivo] é obrigatória.', U727],
    r13: [R, 'art. 13', 'Os alimentos que contenham ou sejam derivados dos principais alimentos que causam alergias alimentares, listados no Anexo III, devem conter as seguintes advertências, conforme o caso: "ALÉRGICOS: CONTÉM (...)"; "ALÉRGICOS: CONTÉM DERIVADOS DE (...)"; ou "ALÉRGICOS: CONTÉM (...) E DERIVADOS".', U727],
    r15: [R, 'art. 15', 'As advertências de que tratam os arts. 13 e 14 devem estar agrupadas imediatamente após ou abaixo da lista de ingredientes e com caracteres legíveis em caixa alta, negrito, cor contrastante com o fundo do rótulo e altura mínima de 2 mm, nunca inferior à altura de letra utilizada na lista de ingredientes.', U727],
    r18: [R, 'arts. 18 e 19', 'Os alimentos que contenham lactose em quantidade maior do que 100 miligramas por 100 gramas ou mililitros do alimento tal como exposto à venda devem conter a advertência "CONTÉM LACTOSE", imediatamente após ou abaixo da lista de ingredientes.', U727],
    r22: [R, 'arts. 20, 22 e 24', 'Os alimentos que sofrerem alterações na sua composição devem declarar "NOVA FÓRMULA", "NOVA COMPOSIÇÃO" ou "NOVA RECEITA" por, no mínimo, 90 dias. As diferenças devem ser disponibilizadas via Serviços de Atendimento do Consumidor (SAC), código QR ou por outros meios.', U727],
    r26: [R, 'art. 26', 'Os alimentos adicionados do aditivo alimentar edulcorante aspartame devem conter a advertência "Contém fenilalanina", em negrito.', U727],
    r28: [R, 'art. 28', 'A declaração do conteúdo líquido deve seguir o disposto na Portaria INMETRO nº 249, de 9 de junho de 2021, ou outra que lhe vier a substituir.', U727],
    r29: [R, 'art. 29', 'A declaração da identificação de origem deve conter: I - o nome (razão social) do fabricante ou produtor ou fracionador ou titular (proprietário) da marca; II - o endereço completo; III - o país de origem e município; IV - o número de registro ou código de identificação do estabelecimento fabricante junto ao órgão competente; e V - o nome (razão social) e o endereço do importador, no caso de alimentos importados. Deve ser utilizada uma das expressões "Fabricado em...", "Produto ..." ou "Indústria ...".', U727],
    r30: [R, 'art. 30', 'A declaração da identificação do lote deve ser realizada de forma visível, legível e indelével, por meio: I - da letra "L" seguida de um código chave; ou II - da data de fabricação, embalagem ou prazo de validade, seguidas, pelo menos, do dia e mês ou do mês e o ano.', U727],
    r31: [R, 'art. 31', 'A declaração do prazo de validade deve ser precedida por uma das expressões "consumir antes de...", "válido até...", "validade...", "val:...", "vence...", "vencimento...", "vto:...", "venc:..." ou "consumir preferencialmente antes de..." e ser seguida da data, contendo, pelo menos, o dia e o mês (validade igual ou inferior a três meses) ou o mês e o ano (superior a três meses).', U727],
    r32: [R, 'art. 32', 'No caso de alimentos que exijam condições especiais para sua conservação ou que possam sofrer alterações após a abertura da embalagem, a validade deve ser acompanhada: I - de informações sobre as precauções necessárias para manutenção das características do alimento; II - da indicação das temperaturas máxima e mínima para a conservação; e III - do tempo que o fabricante, produtor ou fracionador garante sua durabilidade nessas condições.', U727],
    r34: [R, 'art. 34 e Anexo IV', 'As carnes suínas cruas e as carnes de aves cruas, incluindo miúdos, embutidos e produtos cárneos, devem conter a declaração das instruções de preparo, uso e conservação previstas no Anexo IV desta Resolução.', U727],
    r35: [R, 'art. 35', 'Os ovos devem conter as seguintes instruções de conservação e uso: I - "O consumo deste alimento cru ou mal cozido pode causar danos à saúde"; e II - "Manter os ovos preferencialmente refrigerados".', U727],
    n4: [N4, 'art. 4º', 'A declaração da tabela de informação nutricional é obrigatória nos rótulos dos alimentos embalados na ausência dos consumidores, incluindo as bebidas, os ingredientes, os aditivos alimentares e os coadjuvantes de tecnologia.', U429],
    n5: [N4, 'art. 5º', 'A tabela de informação nutricional deve conter a declaração das quantidades de: valor energético; carboidratos; açúcares totais; açúcares adicionados; proteínas; gorduras totais; gorduras saturadas; gorduras trans; fibras alimentares; sódio.', U429],
    n7: [N4, 'art. 7º, I e § 1º', 'A declaração das quantidades deve observar as regras para arredondamento e para expressão dos valores definidas no Anexo III da IN nº 75/2020. O valor energético e o %VD devem ser declarados em números inteiros.', U429],
    n8: [N4, 'art. 8º', 'A declaração das quantidades na tabela deve ser realizada com base no produto tal como exposto à venda por: I - 100 g, para sólidos ou semissólidos, ou 100 ml, para líquidos; e II - porção do alimento definida no Anexo V da IN nº 75/2020 e medida caseira correspondente.', U429],
    n10: [N4, 'art. 10', 'O número de porções contidas na embalagem do alimento deve ser declarado na tabela de informação nutricional seguindo as regras para arredondamento e para expressão dos valores definidas no Anexo VI da IN nº 75/2020. Não se aplica às embalagens individuais.', U429],
    n12: [N4, 'art. 12', 'A declaração das quantidades deve ser realizada adicionalmente em %VD, determinado com base nos VDR definidos no Anexo II da IN nº 75/2020 e com base nas quantidades de nutrientes arredondados declarados na porção do alimento.', U429],
    n125: [N4, 'art. 12, § 5º', 'A declaração em %VD deve ser acompanhada da seguinte nota de rodapé: "*Percentual de valores diários fornecidos pela porção".', U429],
    n18: [N4, 'art. 18', 'A declaração da rotulagem nutricional frontal é obrigatória nos rótulos dos alimentos embalados na ausência do consumidor cujas quantidades de açúcares adicionados, gorduras saturadas ou sódio sejam iguais ou superiores aos limites definidos no Anexo XV da IN nº 75/2020.', U429],
    n181: [N4, 'art. 18, § 1º', 'Para os alimentos listados no Anexo XVI da IN nº 75/2020, é vedada a veiculação da rotulagem nutricional frontal.', U429],
    i2: [I, 'Anexo II', 'Valores diários de referência: valor energético 2.000 kcal; carboidratos 300 g; açúcares adicionados 50 g; proteínas 50 g; gorduras totais 65 g; gorduras saturadas 20 g; gorduras trans 2 g; fibras alimentares 25 g; sódio 2.000 mg.', U75],
    i3: [I, 'Anexo III', 'Valores maiores ou iguais a 10: números inteiros. Menores que 10 e maiores ou iguais a 1: um dígito decimal (inteiro quando a decimal for 0). Menores que 1, em gramas: um dígito decimal; em miligramas: até dois dígitos decimais.', U75],
    i6: [I, 'Anexo VI', 'Embalagens com 3 ou mais porções inteiras: "Porções por embalagem: (números inteiros)". Embalagens com mais de 2 porções não inteiras: "Cerca de (números inteiros)", com arredondamento.', U75],
    i15: [I, 'Anexo XV', 'Açúcares adicionados: 15 g por 100 g ou 7,5 g por 100 ml. Gorduras saturadas: 6 g por 100 g ou 3 g por 100 ml. Sódio: 600 mg por 100 g ou 300 mg por 100 ml.', U75],
    i22: [I, 'Anexo XXII', 'Fatores de conversão (kcal/g): carboidratos, exceto poliois, 4; proteínas 4; gorduras 9; álcool 7; fibras alimentares solúveis, exceto polidextrose, 2.', U75],
    s12: [S, 'arts. 12 e 13', 'Os produtos devem ser designados como "Suplemento Alimentar" acrescido da sua forma farmacêutica, próximo à marca, em caixa alta, negrito, cor contrastante e tamanho mínimo de 1/3 da maior fonte utilizada na marca.', U243],
    s14: [S, 'art. 14, I', 'A rotulagem dos suplementos alimentares deve apresentar a recomendação de uso, com as informações agrupadas no mesmo local: a) os grupos populacionais; b) a quantidade e a frequência de consumo; e as advertências, em destaque e negrito: c) "Este produto não é um medicamento"; d) "Não exceder a recomendação diária de consumo indicada na embalagem"; e) "Mantenha fora do alcance de crianças".', U243],
    s17: [S, 'art. 17', 'A rotulagem dos suplementos alimentares não pode apresentar palavras, marcas, imagens ou qualquer outra representação gráfica que afirmem, sugiram ou impliquem que: I - o produto possui finalidade medicamentosa ou terapêutica; II - contém substâncias não autorizadas ou proibidas; III - a alimentação não é capaz de fornecer os componentes necessários à saúde; ou IV - é comparável ou superior a alimentos convencionais.', U243],
    d13: [D, 'arts. 13 e 17', 'Os rótulos de alimentos que contiverem corantes artificiais deverão trazer a declaração "Colorido Artificialmente". As indicações exigidas pelos artigos 11, 12, 13 e 14 deverão constar do painel principal do rótulo do produto em forma facilmente legível.', UDL],
    d14: [D, 'arts. 14 e 17', 'Os rótulos de alimentos adicionados de essências naturais ou artificiais deverão trazer a declaração "Contém Aromatizante ..." e a declaração "Aromatizado Artificialmente", no caso de ser empregado aroma artificial, no painel principal do rótulo.', UDL],
    glu: ['Lei Federal nº 10.674/2003', 'art. 1º', 'Todos os alimentos industrializados deverão conter em seu rótulo e bula, obrigatoriamente, as inscrições "contém Glúten" ou "não contém Glúten", conforme o caso.', 'https://www2.camara.leg.br/legin/fed/lei/2003/lei-10674-16-maio-2003-496675-norma-pl.html'],
    tra: ['Decreto Federal nº 4.680/2003', 'art. 2º', '', 'https://www.planalto.gov.br/ccivil_03/decreto/2003/D4680.htm'],
    m49: ['Lei Municipal nº 13.725/2004', 'art. 49', 'A rotulagem de produtos de interesse da saúde deve obedecer às exigências da legislação vigente.', 'https://legislacao.prefeitura.sp.gov.br/leis/lei-13725-de-09-de-janeiro-de-2004'],
    m46: ['Lei Municipal nº 13.725/2004', 'art. 46', 'Os estabelecimentos industriais, comerciais e de prestação de serviços relacionados aos produtos e substâncias de interesse da saúde são responsáveis pela manutenção dos padrões de identidade, qualidade e segurança.', 'https://legislacao.prefeitura.sp.gov.br/leis/lei-13725-de-09-de-janeiro-de-2004']
  };

  /* sem acento e minúsculo, com o mesmo comprimento: a posição vale no texto original */
  function pl(t) { return String(t || '').replace(/[À-ÿ]/g, function (c) { return c.normalize('NFD').charAt(0); }).toLowerCase().replace(/\s/g, ' '); }
  function dist1(a, b) { if (a === b || Math.abs(a.length - b.length) > 1) return false; var i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i + (a.length >= b.length ? 1 : 0)) === b.slice(i + (b.length >= a.length ? 1 : 0)); }
  function br(n) { return String(n).replace('.', ','); }
  function junta(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]; }

  /* ---------- principais alergênicos (RDC 727/2022, Anexo III) ----------
     [nome, o que se procura na lista de ingredientes, o que se aceita na declaração] */
  var ALERG = [
    ['trigo', /\btrigo\b/, /trigo/], ['centeio', /\bcenteio\b/, /centeio/], ['cevada', /\bcevada\b|\bmalte\b/, /cevada|malte/], ['aveia', /\baveia\b/, /aveia/],
    ['crustáceos', /crustace|camar[ao]o|lagosta|caranguejo|\bsiri\b/, /crustace/], ['ovos', /\bovos?\b|clara desidratada|gema desidratada/, /ovo/],
    ['peixes', /\bpeixes?\b|anchova|\batum\b|sardinha|bacalhau|tilapia|salmao/, /peixe|anchova|atum|sardinha|bacalhau|tilapia|salmao/], ['amendoim', /amendoim/, /amendoim/], ['soja', /\bsoja\b/, /soja/],
    ['leite', /\bleite\b(?! de (?:coco|soja|amendoa|castanha|arroz|aveia))|\blactose\b|soro de leite|caseina|caseinato|\bwhey\b|\bmanteiga\b(?! de (?:cacau|amendoim|karite))|queijo|iogurte|composto lacteo|requeijao/, /leite/],
    ['amêndoa', /amendoas?\b(?! de cacau)/, /amendoa/], ['avelã', /\bavelas?\b/, /avela/], ['castanha-de-caju', /castanhas?[- ]de[- ]caju/, /caju|castanha/], ['castanha-do-brasil', /castanhas?[- ]do[- ](?:brasil|para)/, /castanha/],
    ['macadâmia', /macadamia/, /macadamia/], ['nozes', /\bnozes\b|\bnoz\b(?![- ]?(?:moscada|peca))/, /noz/], ['pecã', /noz(?:es)?[- ]pecas?\b/, /peca|noz/], ['pistache', /pistache/, /pistache/], ['pinoli', /pinoli/, /pinoli/]
  ];
  var LACTEO = ALERG[9][1];
  var COR_ART = /ins\s*(?:102|110|122|123|124|127|129|131|132|133|143|151|155)\b|corantes?\s*artificia\w*|tartrazina|amarelo\s*crepusculo|azul\s*brilhante|azul\s*patente|vermelho\s*40|vermelho\s*allura|\bamaranto\b|bordeaux|eritrosina|ponceau|azorrubina|indigotina|verde\s*rapido|negro\s*brilhante|marrom\s*ht/;
  var FUNCAO = /(?:^|[,;.:(]|\be\b)\s*((?:acidulante|conservador|conservante|estabilizante|emulsificante|emulsionante|espessante|corante|antioxidante|edulcorante|umectante|antiumectante|regulador\s*de\s*acidez|realcador\s*de\s*sabor|melhorador\s*de\s*farinha|gelificante)(?:e?s)?)\s*(?=[,;.)]|\be\b\s|$)/;
  var MESES = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
  var DATA = /(?:(\d{1,2})\s*[\/.\-]\s*)?(\d{1,2})\s*[\/.\-]\s*(20\d{2}|\d{2})(?!\d)|(?:(\d{1,2})\s*[\/.\-]?\s*)?\b(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*\.?\s*[\/.\-]?\s*(20\d{2}|\d{2})(?!\d)/;

  /* data lida → {txt, dia, mes, ano, fim} (fim: último instante do prazo) */
  function leData(t) {
    var m = String(t).match(DATA); if (!m) return null;
    var d = m[1] || m[4], mm = m[2] ? +m[2] : MESES[m[5]], a = +(m[3] || m[6]);
    if (a < 100) a += 2000;
    if (!(mm >= 1 && mm <= 12) || d && (+d < 1 || +d > 31) || a < 2015 || a > 2045) return null;
    return { txt: m[0].trim(), dia: d ? +d : null, mes: mm, ano: a, fim: d ? new Date(a, mm - 1, +d, 23, 59, 59) : new Date(a, mm, 0, 23, 59, 59) };
  }

  /* lista de ingredientes e o que vem logo depois dela */
  function lista(t) {
    var n = pl(t), m = /ingr(?:edientes?|\.)\s*(?:do\s*produto[^:]{0,60})?\s*[:;.]/.exec(n); if (!m) return null;
    var i = m.index + m[0].length, resto = n.slice(i, i + 2500);
    var f = /alergicos?\s*[:;]?\s*(?:contem|pode|nao)|(?:nao\s*)?contem\s*gluten|(?:nao\s*)?contem\s*lactose|contem\s*fenilalanina|informac(?:ao|oes)\s*nutriciona|===|\.\s+(?=(?:conserv|mante|validade|fabricado|produzido|industria|peso|conteudo|modo|lote|sac\b|embalado|distribuido|porc))/.exec(resto);
    var fim = f ? f.index : resto.length;
    return { ini: i, txt: String(t).slice(i, i + fim).replace(/\s+/g, ' ').trim(), n: resto.slice(0, fim).replace(/\s+/g, ' ').trim(), depois: resto.slice(fim, fim + 400), fechou: !!f };
  }

  /* ctx: {cat, local, faces, hoje, partes:[{face,texto,boa}], tab, qt, forma, certo:{id:true}, contas} */
  function avalia(ctx) {
    var P = (ctx.partes || []).filter(function (p) { return p && String(p.texto || '').trim(); }), hoje = ctx.hoje || new Date(), L = [];
    var boas = P.length && P.every(function (p) { return p.boa; }), supl = ctx.cat === 'suplemento';
    var add = function (id, titulo, st, o) { o = o || {}; o.id = id; o.titulo = titulo; o.st = st; o.n = (o.n || []).concat(st !== 'na' && st !== 'ok' && o.mun !== 0 ? [o.mun || 'm49'] : []); L.push(o); return o; };
    /* procura em todas as fotos; devolve o trecho como está no texto lido */
    function acha(re, face) {
      for (var k = 0; k < P.length; k++) { if (face && P[k].face !== face) continue; var m = re.exec(pl(P[k].texto)); if (m) return { t: String(P[k].texto).slice(m.index, m.index + m[0].length).replace(/\s+/g, ' ').trim(), face: P[k].face, i: m.index, p: P[k], m: m }; }
      return null;
    }
    var tem = function (f) { return P.some(function (p) { return p.face === f && p.boa; }); };
    /* dizer que não apareceu: só vira desacordo com todas as faces fotografadas e boa leitura */
    function falta(id, titulo, o) {
      var prova = ctx.faces && boas;
      o.conferir = (prova ? 'O dizer não apareceu em nenhuma das fotos, que a equipe informou mostrarem todas as faces. Antes de confirmar, olhe a embalagem: ' : 'Não apareceu no texto lido. Procure na embalagem: ') + o.conferir;
      o.ausencia = prova; return add(id, titulo, prova ? 'desacordo' : 'conferir', o);
    }
    var ing = null, onde = null; P.forEach(function (p) { var l = lista(p.texto); if (l && (!ing || l.n.length > ing.n.length)) { ing = l; onde = p; } });
    var temIng = !!ing && /[a-z]{3}/.test(ing.n), achaIng = function (re) { var m = temIng && re.exec(ing.n); return m ? ing.txt.slice(m.index, m.index + m[0].length).replace(/^[,;.:( ]+/, '') || m[0] : null; };
    /* palavra a uma letra de outra (“tigo”, “leile”): o leitor pode ter trocado uma letra, e o item não pode sair como atendido */
    var quase = function (alvos) { if (!temIng) return null; var w = ing.n.split(/[^a-z]+/), r = null; w.some(function (x) { return x.length > 3 && alvos.indexOf(x) < 0 && alvos.some(function (a) { return dist1(x, a) && (r = { li: x, alvo: a }); }); }); return r; };
    /* o trecho logo depois da lista também foi lido: é onde a norma manda pôr as advertências */
    var viuDepois = temIng && onde.boa && ing.fechou && ing.depois.replace(/\W/g, '').length >= 10;
    var semLista = 'Lista de ingredientes não lida: sem ela não dá para saber se o dizer é exigido. Aproxime a foto da lista ou leia na embalagem.';

    /* idioma */
    var todo = pl(P.map(function (p) { return p.texto; }).join('\n')), estr = todo.match(/\b(?:ingredients|nutrition\s*facts|best\s*before|net\s*w(?:eigh)?t|serving\s*size|manufactured|distributed\s*by|informacion\s*nutricional|contenido\s*neto|consumir\s*preferentemente|zutaten|ingredienti)\b/g) || [],
      port = todo.match(/ingredientes|informac(?:ao|oes)\s*nutriciona|validade|contem\s*gluten|industria\s*brasileira|importado\s*por|alergicos|porcao/g) || [];
    if (estr.length && port.length < 3) falta('idioma', 'Informações obrigatórias em português', { grupo: 'Geral', achado: estr.slice(0, 4).join(' · '), n: ['r8'],
      conferir: 'etiqueta complementar em português, com ingredientes, alergênicos, origem, importador, lote e validade.', fato: 'Expor à venda alimento embalado com as informações obrigatórias em idioma estrangeiro, sem etiqueta complementar em português.' });

    /* denominação */
    add('denominacao', 'Denominação de venda no painel principal', 'conferir', { grupo: 'Geral', achado: ctx.maiores || null, n: ['r9'],
      conferir: 'Veja se a frente diz o que o alimento é (nome específico, não só marca ou fantasia), em cor contrastante e de acordo com o padrão do produto. O leitor não sabe qual frase é a denominação.', fato: 'Expor à venda alimento embalado sem denominação de venda no painel principal ou com denominação que não corresponde à natureza do produto.' });

    /* ingredientes e aditivos */
    if (temIng) add('ingredientes', 'Lista de ingredientes', 'ok', { grupo: 'Composição', achado: ing.txt.slice(0, 160) + (ing.txt.length > 160 ? '…' : ''), n: ['r11'], conferir: 'A ordem decrescente de proporção depende da formulação do fabricante; não dá para avaliar pela foto.' });
    else if (ctx.cat === 'ovos') add('ingredientes', 'Lista de ingredientes', 'na', { grupo: 'Composição', n: ['r7'], conferir: 'Alimento de ingrediente único não precisa da lista (art. 7º, § 1º).' });
    else falta('ingredientes', 'Lista de ingredientes', { grupo: 'Composição', n: ['r7', 'r11'], conferir: 'a expressão “Ingredientes:” (ou “ingr.:”) com a relação. Não é exigida em alimento de ingrediente único.', fato: 'Expor à venda alimento embalado sem lista de ingredientes.' });
    if (temIng) {
      var fu = achaIng(FUNCAO);
      if (fu) add('aditivo', 'Aditivo com função e nome (ou INS)', onde.boa ? 'desacordo' : 'conferir', { grupo: 'Composição', achado: fu, n: ['r12'], conferir: 'Na lista, veja se depois de “' + fu + '” vem o nome do aditivo ou o número INS.', fato: 'Expor à venda alimento embalado com aditivo declarado só pela função (“' + fu + '”), sem o nome completo nem o número INS.' });
      else if (/\bins\s*\d|acidulante|conserva(?:dor|nte)|estabilizante|emulsificante|corante|antioxidante|edulcorante|aromatizante|espessante/.test(ing.n)) add('aditivo', 'Aditivo com função e nome (ou INS)', 'ok', { grupo: 'Composição', n: ['r12'], achado: null, conferir: 'O aditivo pode ser usado nessa categoria? Isso é conferido em “Consultar aditivos por categoria”.' });
      var t102 = achaIng(/(?:ins\s*|e\s*-?\s*)102\b/);
      if (t102 && !/tartrazina/.test(ing.n)) add('tartrazina', 'Corante tartrazina com o nome por extenso', onde.boa ? 'desacordo' : 'conferir', { grupo: 'Composição', achado: t102, n: ['r122'], conferir: 'Veja se a lista traz só “INS 102” ou também a palavra “tartrazina”.', fato: 'Expor à venda alimento com o corante tartrazina declarado só pelo número INS 102, sem o nome completo.' });
      else if (/tartrazina/.test(ing.n)) add('tartrazina', 'Corante tartrazina com o nome por extenso', 'ok', { grupo: 'Composição', achado: 'tartrazina', n: ['r122'] });
    }

    /* alergênicos */
    var qa = null, PRINC = ['trigo', 'leite', 'centeio', 'cevada', 'amendoim', 'castanha', 'castanhas', 'amendoa', 'amendoas', 'crustaceos', 'pescado'], tdec = null, decN = '', T13 = 'Advertência de alergênicos', F13 = 'Expor à venda alimento embalado ';
    P.forEach(function (p) { var n = pl(p.texto), re = /alergicos?\s*[:;.]?\s*(?:contem|pode\s*conter)/g, m; while ((m = re.exec(n))) { var r = n.slice(m.index, m.index + 420), c = /(?:nao\s*)?contem\s*(?:gluten|lactose|fenilalanina)|informac|conserv|ingredientes?\s*:|validade|industria|===/.exec(r.slice(10)); var q = c ? c.index + 10 : r.length; decN += ' ' + r.slice(0, q); if (!tdec) tdec = String(p.texto).slice(m.index, m.index + Math.min(q, 200)).replace(/\s+/g, ' ').trim(); } });
    var usados = temIng ? ALERG.filter(function (a) { return a[1].test(ing.n); }) : [];
    /* soja só como óleo ou gordura: há alimentos com dispensa por petição (art. 17) */
    var sohOleo = temIng && !/soja/.test(ing.n.replace(/(?:oleo|gordura)[^,;.]{0,45}soja/g, ''));
    var local2 = ctx.local ? 'O produto foi informado como preparado ou fracionado no próprio local: a advertência não é obrigatória (art. 7º, § 2º, I).' : null;
    if (local2) add('alergenicos', T13, 'na', { grupo: 'Advertências', achado: tdec, n: ['r13'], conferir: local2 });
    else if (tdec) {
      var decC = decN.replace(/pode\s*conter[^.]*/g, ' '), fora = usados.filter(function (a) { return !a[2].test(decN); }), soPode = usados.filter(function (a) { return a[2].test(decN) && !a[2].test(decC); });
      var duro = fora.filter(function (a) { return !(a[0] === 'soja' && sohOleo); });
      if (duro.length) add('alergenicos', T13, onde.boa ? 'desacordo' : 'conferir', { grupo: 'Advertências', achado: tdec, n: ['r13', 'r15'], conferir: 'Compare a lista com a advertência: a lista tem ' + junta(duro.map(function (a) { return a[0]; })) + ', que não apareceu depois de “ALÉRGICOS”.', fato: F13 + 'com ' + junta(duro.map(function (a) { return a[0]; })) + ' na lista de ingredientes sem constar na advertência “ALÉRGICOS: CONTÉM…”.' });
      else if (soPode.length) add('alergenicos', T13, onde.boa ? 'desacordo' : 'conferir', { grupo: 'Advertências', achado: tdec, n: ['r13'], conferir: junta(soPode.map(function (a) { return a[0]; })) + ' é ingrediente, mas apareceu só em “PODE CONTER”, que serve para contaminação cruzada.', fato: F13 + 'com ' + junta(soPode.map(function (a) { return a[0]; })) + ' na lista de ingredientes e advertência apenas de “PODE CONTER”.' });
      else if (fora.length) add('alergenicos', T13, 'conferir', { grupo: 'Advertências', achado: tdec, n: ['r13'], conferir: 'A soja aparece só como óleo ou gordura e não está na advertência. Peça ao fabricante a base da dispensa (petição do art. 17).', fato: F13 + 'com derivado de soja sem a advertência de alergênicos.' });
      else if ((qa = quase(PRINC)) && !new RegExp('\\b' + qa.alvo).test(decN)) add('alergenicos', T13, 'conferir', { grupo: 'Advertências', achado: tdec, n: ['r13', 'r15'], conferir: 'Na lista foi lido “' + qa.li + '”, que pode ser “' + qa.alvo + '”. Se for, ele precisa constar em “ALÉRGICOS: CONTÉM…”.', fato: F13 + 'com ' + qa.alvo + ' na lista de ingredientes sem constar na advertência “ALÉRGICOS: CONTÉM…”.' });
      else add('alergenicos', T13, 'ok', { grupo: 'Advertências', achado: tdec, n: ['r13', 'r15'], conferir: 'Destaque: caixa alta, negrito, cor contrastante e letra de 2 mm ou mais, logo após a lista.' });
    } else if (usados.length) {
      var nomes = junta(usados.map(function (a) { return a[0]; })), o13 = { grupo: 'Advertências', achado: 'na lista: ' + nomes, n: ['r13', 'r15'], fato: F13 + 'com ' + nomes + ' na lista de ingredientes sem a advertência “ALÉRGICOS: CONTÉM…”.' };
      if (viuDepois && !(usados.length === 1 && usados[0][0] === 'soja' && sohOleo)) { o13.conferir = 'A lista tem ' + nomes + ' e o trecho logo depois dela foi lido sem a advertência. Confirme olhando logo após ou abaixo da lista.'; add('alergenicos', T13, 'desacordo', o13); }
      else if (usados.length === 1 && usados[0][0] === 'soja' && sohOleo) { o13.conferir = 'A soja aparece só como óleo ou gordura e a advertência não foi lida. Procure na embalagem; se não houver, peça ao fabricante a base da dispensa (petição do art. 17).'; add('alergenicos', T13, 'conferir', o13); }
      else { o13.conferir = 'a advertência “ALÉRGICOS: CONTÉM…” logo após ou abaixo da lista, porque a lista tem ' + nomes + '.'; falta('alergenicos', T13, o13); }
    } else if ((qa = quase(PRINC))) add('alergenicos', T13, 'conferir', { grupo: 'Advertências', n: ['r13', 'r15'], conferir: 'Na lista foi lido “' + qa.li + '”, que pode ser “' + qa.alvo + '”. Se for, o rótulo precisa da advertência “ALÉRGICOS: CONTÉM…”.', fato: F13 + 'com ' + qa.alvo + ' na lista de ingredientes sem a advertência “ALÉRGICOS: CONTÉM…”.' });
    else if (temIng) add('alergenicos', T13, 'na', { grupo: 'Advertências', n: ['r13', 'r15'], conferir: 'Nenhum dos principais alergênicos apareceu na lista lida. O “PODE CONTER” depende do controle de alergênicos do fabricante.' });
    else add('alergenicos', T13, 'conferir', { grupo: 'Advertências', n: ['r13'], conferir: semLista, fato: F13 + 'com alergênico sem a advertência “ALÉRGICOS: CONTÉM…”.' });

    /* glúten */
    var gl = acha(/(?:nao\s*)?contem\s*gluten/), sg = gl && /^nao/.test(gl.m[0]), cer = achaIng(/\btrigo\b|\bcenteio\b|\bcevada\b|\bmalte\b/), ave = achaIng(/\baveia\b/);
    /* a própria advertência de alergênicos também diz se há cereal com glúten */
    var decS = decN.replace(/pode\s*conter[^.]*/g, ' '), cd = /\btrigo\b|\bcenteio\b|\bcevada\b/.exec(decS), cp = !cd && /\btrigo\b|\bcenteio\b|\bcevada\b/.exec(decN), qg = cer ? null : quase(['trigo', 'centeio', 'cevada', 'malte', 'aveia']);
    if (sg && cer) add('gluten', 'Declaração sobre glúten', onde.boa && gl.p.boa ? 'desacordo' : 'conferir', { grupo: 'Advertências', achado: gl.t + ' — na lista: ' + cer, n: ['glu', 'r4i'], conferir: 'O rótulo diz que não contém glúten, mas a lista tem ' + cer + '.', fato: F13 + 'com a inscrição “não contém glúten” e ' + cer + ' na lista de ingredientes.' });
    else if (sg && cd) add('gluten', 'Declaração sobre glúten', gl.p.boa ? 'desacordo' : 'conferir', { grupo: 'Advertências', achado: gl.t + ' — na advertência: ' + tdec, n: ['glu', 'r4i'], conferir: 'O rótulo diz que não contém glúten, mas a advertência de alergênicos declara ' + cd[0] + '.', fato: F13 + 'com a inscrição “não contém glúten” e ' + cd[0] + ' declarado na advertência de alergênicos.' });
    else if (sg && (cp || qg || !temIng)) add('gluten', 'Declaração sobre glúten', 'conferir', { grupo: 'Advertências', achado: gl.t, n: ['glu', 'r4i'], conferir: cp ? 'O rótulo diz que não contém glúten e que pode conter ' + cp[0] + '. Peça ao fabricante a comprovação de ausência de glúten.' : qg ? 'Na lista foi lido “' + qg.li + '”, que pode ser “' + qg.alvo + '”. Se for, contradiz “não contém glúten”.' : 'A lista de ingredientes não foi lida. Compare: ela não pode ter trigo, centeio, cevada, malte ou aveia.', fato: F13 + 'com a inscrição “não contém glúten” e cereal com glúten na composição.' });
    else if (sg && ave) add('gluten', 'Declaração sobre glúten', 'conferir', { grupo: 'Advertências', achado: gl.t, n: ['glu'], conferir: 'A lista tem aveia, que costuma ter contato com trigo. Peça ao fabricante a comprovação de ausência de glúten.', fato: F13 + 'com aveia e a inscrição “não contém glúten” sem comprovação.' });
    else if (gl) add('gluten', 'Declaração sobre glúten', 'ok', { grupo: 'Advertências', achado: gl.t, n: ['glu'] });
    else falta('gluten', 'Declaração sobre glúten', { grupo: 'Advertências', n: ['glu'], conferir: '“CONTÉM GLÚTEN” ou “NÃO CONTÉM GLÚTEN”, em destaque.', fato: 'Expor à venda alimento industrializado sem a inscrição “contém glúten” ou “não contém glúten”.' });

    /* lactose */
    var lac = acha(/(?:nao\s*)?contem\s*lactose/), zl = acha(/(?:zero|sem|isento\s*de|baixo\s*teor\s*de)\s*lactose/), lei = achaIng(LACTEO);
    if (ctx.local) add('lactose', 'Advertência “CONTÉM LACTOSE”', 'na', { grupo: 'Advertências', achado: lac && lac.t, n: ['r18'], conferir: 'Preparado ou fracionado no próprio local: não é obrigatória (art. 7º, § 2º, I).' });
    else if (lac && !/^nao/.test(lac.m[0])) add('lactose', 'Advertência “CONTÉM LACTOSE”', zl ? 'conferir' : 'ok', { grupo: 'Advertências', achado: lac.t + (zl ? ' · ' + zl.t : ''), n: ['r18'], conferir: zl ? 'O rótulo traz “' + lac.t + '” e “' + zl.t + '”. Veja se são do mesmo produto.' : null, fato: F13 + 'com informações contraditórias sobre lactose.' });
    else if (lei) add('lactose', 'Advertência “CONTÉM LACTOSE”', 'conferir', { grupo: 'Advertências', achado: 'na lista: ' + lei + (zl ? ' · ' + zl.t : ''), n: ['r18'], conferir: (zl ? 'O rótulo diz “' + zl.t + '”. ' : 'A advertência não foi lida e a lista tem ' + lei + '. ') + 'Ela é exigida quando há mais de 100 mg de lactose por 100 g ou ml: veja a tabela ou peça o laudo ao fabricante.', fato: F13 + 'com mais de 100 mg de lactose por 100 g ou ml sem a advertência “CONTÉM LACTOSE”.' });
    else add('lactose', 'Advertência “CONTÉM LACTOSE”', temIng ? 'na' : 'conferir', { grupo: 'Advertências', n: ['r18'], conferir: temIng ? 'Nenhum ingrediente lácteo na lista lida.' : semLista, fato: F13 + 'com lactose sem a advertência.' });

    /* aspartame, corante e aroma artificiais, transgênico */
    var asp = achaIng(/aspartame|\bins\s*951\b/), fen = acha(/contem\s*fenilalanina/);
    if (asp && fen) add('fenilalanina', 'Advertência “Contém fenilalanina”', 'ok', { grupo: 'Advertências', achado: fen.t, n: ['r26'], conferir: 'Deve estar em negrito.' });
    else if (asp) falta('fenilalanina', 'Advertência “Contém fenilalanina”', { grupo: 'Advertências', achado: 'na lista: ' + asp, n: ['r26'], conferir: '“Contém fenilalanina”, em negrito: a lista tem aspartame.', fato: F13 + 'com aspartame sem a advertência “Contém fenilalanina”.' });
    var frente = tem('frente'), cor = achaIng(COR_ART), dc = acha(/colorido\s*artificialmente/), dcf = acha(/colorido\s*artificialmente/, 'frente');
    if (cor && dc) add('colorido', '“Colorido artificialmente” no painel principal', dcf || !frente ? (dcf ? 'ok' : 'conferir') : 'conferir', { grupo: 'Advertências', achado: dc.t, n: ['d13'], conferir: dcf ? null : 'A frase foi lida, mas não na foto da frente. Ela tem de estar no painel principal.', fato: F13 + 'com corante artificial e a declaração “Colorido artificialmente” fora do painel principal.' });
    else if (cor) { var oc = { grupo: 'Advertências', achado: 'na lista: ' + cor, n: ['d13'], conferir: 'A lista tem corante artificial (' + cor + '). Procure “Colorido artificialmente” na frente da embalagem.', fato: F13 + 'com corante artificial sem a declaração “Colorido artificialmente” no painel principal.' }; oc.ausencia = frente; add('colorido', '“Colorido artificialmente” no painel principal', frente && onde.boa ? 'desacordo' : 'conferir', oc); }
    var ar = achaIng(/(?:aroma|aromatizante)s?\s*(?:sintetico\s*)?artificia\w*/), ar2 = achaIng(/aroma\w*(?:\s*\w+){0,3}/), da = acha(/aromatizado\s*artificialmente/), dn = acha(/contem\s*aromatizante/);
    if (ar) { if (da) add('aroma', 'Declaração de aromatizante', acha(/aromatizado\s*artificialmente/, 'frente') ? 'ok' : 'conferir', { grupo: 'Advertências', achado: da.t, n: ['d14'], conferir: 'A frase tem de estar no painel principal.', fato: F13 + 'com aroma artificial e a declaração fora do painel principal.' });
      else add('aroma', 'Declaração de aromatizante', frente && onde.boa ? 'desacordo' : 'conferir', { grupo: 'Advertências', achado: 'na lista: ' + ar, ausencia: frente, n: ['d14'], conferir: 'A lista tem ' + ar + '. Procure “Aromatizado artificialmente” na frente.', fato: F13 + 'com aroma artificial sem a declaração “Aromatizado artificialmente” no painel principal.' }); }
    else if (ar2) add('aroma', 'Declaração de aromatizante', dn ? 'ok' : 'conferir', { grupo: 'Advertências', achado: dn ? dn.t : 'na lista: ' + ar2, n: ['d14'], conferir: dn ? null : 'Procure na frente “Contém aromatizante…” quando o aroma reforça ou reconstitui o sabor do alimento.', fato: F13 + 'com aromatizante sem a declaração “Contém aromatizante” no painel principal.' });
    var tg = achaIng(/\bsoja\b|\bmilho\b|canola|algodao/), tT = acha(/transgenic\w*/);
    if (tg) add('transgenico', 'Símbolo e informação de transgênico', 'conferir', { grupo: 'Advertências', achado: tT ? tT.t : 'na lista: ' + tg, n: ['tra'], conferir: 'Procure o triângulo com “T” e a frase sobre transgênico no painel principal. Sem eles, peça ao fabricante a comprovação da origem de ' + tg + '. O texto do decreto não foi conferido pelo aplicativo: leia na fonte oficial.', fato: F13 + 'com ingrediente transgênico sem a informação exigida.' });
    var nf = acha(/nova\s*(?:formula|composicao|receita)/);
    if (nf) add('novaformula', 'Aviso de nova fórmula', 'conferir', { grupo: 'Advertências', achado: nf.t, n: ['r22'], conferir: 'Veja se há SAC, código QR ou outro meio que informe a diferença da versão anterior, e se o aviso está no painel principal.', fato: F13 + 'com aviso de nova fórmula sem meio de informação sobre a alteração.' });

    /* alegações proibidas */
    var te = acha(/\b(?:cura|curar|trata|tratar|tratamento|previne|prevenir|prevencao|combate|combater|elimina)\b\s*(?:[a-z]+\s+){0,4}?(?:cancer|diabet\w*|doenc\w*|hipertens\w*|pressao\s*alta|depress\w*|ansiedade|artrit\w*|artros\w*|gripe\w*|infecc\w*|inflamac\w*|insonia|obesidade|impotencia|enxaqueca|gastrite)/), te2 = acha(/anti-?\s*inflamatori\w*|propriedades?\s*(?:medicina\w*|terapeutica\w*)|emagrece\w*|detox/);
    if (te) add('alegacao', 'Sem alegação de tratamento, cura ou prevenção', te.p.boa ? 'desacordo' : 'conferir', { grupo: 'Alegações', achado: te.t, n: supl ? ['s17', 'r4vii'] : ['r4vii'], conferir: 'Leia a frase inteira na embalagem: pode estar em contexto permitido (por exemplo, uma advertência).', fato: F13 + 'com alegação terapêutica (“' + te.t + '”).' });
    else if (te2) add('alegacao', 'Sem alegação de tratamento, cura ou prevenção', 'conferir', { grupo: 'Alegações', achado: te2.t, n: supl ? ['s17', 'r4vii'] : ['r4vii'], conferir: 'A expressão pode sugerir efeito terapêutico. Avalie a frase e as imagens do rótulo.', fato: F13 + 'com alegação terapêutica (“' + te2.t + '”).' });
    var sa = acha(/\b(?:sem|zero|livre\s*de|isento\s*de|nao\s*contem)\s*(?:leite|ovos?|soja|amendoim|trigo|peixes?|crustaceos|castanhas?|alergenicos|alergenos)\b/);
    if (sa) add('ausencia', 'Alegação de ausência de alergênico', 'conferir', { grupo: 'Alegações', achado: sa.t, n: ['r4iv'], conferir: 'Alegação de ausência de alergênico é proibida, salvo em norma específica. Veja se é uma alegação do rótulo ou parte de outra frase.', fato: F13 + 'com alegação de ausência de alergênico (“' + sa.t + '”) sem previsão em norma específica.' });

    /* conteúdo líquido e origem */
    var liq = acha(/(?:peso|conteudo|volume)\s*(?:liquido|liq\.?|drenado)?\s*[:.]?\s*\d[\d.,]*\s*(?:kg|g|ml|l)\b/) || acha(/\b\d{1,4}(?:[.,]\d+)?\s?(?:kg|g|ml|l)\b/, 'frente');
    if (liq) add('liquido', 'Conteúdo líquido', 'ok', { grupo: 'Identificação', achado: liq.t, n: ['r28'], conferir: 'Tamanho dos números e peso real são assunto do Inmetro.' });
    else falta('liquido', 'Conteúdo líquido', { grupo: 'Identificação', n: ['r7', 'r28'], conferir: 'peso ou volume no painel principal.', fato: F13 + 'sem indicação do conteúdo líquido.' });
    var o29 = [['razão social', /\bltda\b|\bs\s*[.\/]\s*a\b|\beireli\b|\bepp\b|\bmei\b|cooperativa|\bind\w*\.?\s*(?:e|&)\s*com|(?:fabricado|produzido|embalado|importado|distribuido)\s*(?:e\s*\w+\s*)?por\s*:?\s*[a-z]{3}[a-z0-9 .&-]{0,40}/], ['endereço', /\b(?:rua|r\.|avenida|av\.?|rod\.?|rodovia|estrada|estr\.?|alameda|al\.|travessa|sitio|fazenda)\s*[a-z0-9][a-z0-9 .,-]{0,40}|\bcep\b|\b\d{5}-?\d{3}\b/], ['país de origem', /industria\s*brasileira|produto\s*(?:do|da|de)\s*[a-z]{3}|fabricado\s*(?:no|na|em)\s*[a-z]{3}|origem\s*:/]];
    var lido = o29.filter(function (x) { return acha(x[1]); }), nao = o29.filter(function (x) { return lido.indexOf(x) < 0; }), orig = lido.map(function (x) { return acha(x[1]).t; }).join(' · ');
    if (!nao.length) add('origem', 'Identificação da origem', 'ok', { grupo: 'Identificação', achado: orig, n: ['r29'], conferir: 'Veja se o endereço está completo, com município, e se há o número de registro ou código do estabelecimento fabricante.' });
    else if (lido.length) add('origem', 'Identificação da origem', 'conferir', { grupo: 'Identificação', achado: orig, n: ['r29'], conferir: 'Lido: ' + junta(lido.map(function (x) { return x[0]; })) + '. Não lido: ' + junta(nao.map(function (x) { return x[0]; })) + '. Procure na embalagem.', fato: F13 + 'com identificação de origem incompleta: falta ' + junta(nao.map(function (x) { return x[0]; })) + '.' });
    else falta('origem', 'Identificação da origem', { grupo: 'Identificação', n: ['r7', 'r29'], conferir: 'razão social, endereço completo, município e país de origem do fabricante.', fato: F13 + 'sem identificação da origem.' });
    if (acha(/importad\w*/) && !acha(/importad\w*\s*(?:e\s*\w+\s*)?(?:por|:)|importador/)) add('importador', 'Nome e endereço do importador', 'conferir', { grupo: 'Identificação', achado: acha(/importad\w*/).t, n: ['r29'], conferir: 'Alimento importado precisa da razão social e do endereço do importador.', fato: F13 + 'importado sem nome e endereço do importador.' });

    /* validade e lote */
    var lugar = /\b(?:vide|ver|veja|verificar|impress[oa]s?|gravad[oa]s?|indicad[oa]s?)\b[^.\n]{0,50}/, val = null, vl = null, vd = null;
    P.forEach(function (p) { var n = pl(p.texto), re = /\b(?:consumir\s*(?:preferencialmente\s*)?(?:antes\s*de|ate)|valido\s*ate|validade|val\s*[.:]|val\b(?=\s*\d)|vence\b|vencimento|vto\s*[.:]|venc\s*[.:]?|fim\s*de)/g, m; while ((m = re.exec(n))) { var seg = n.slice(m.index + m[0].length, m.index + m[0].length + 42), dt = leData(seg), a = { m: m[0], t: String(p.texto).slice(m.index, m.index + m[0].length + 34).replace(/\s+/g, ' ').trim(), p: p, seg: seg }; if (!val) val = a; if (!vl && lugar.test(n.slice(m.index, m.index + 90))) vl = a; if (dt && !/fab|embal|prod/.test(seg.slice(0, seg.search(/\d/)))) { if (!vd || dt.fim > vd.d.fim) vd = { d: dt, a: a }; } } });
    var solta = null; P.forEach(function (p) { if (solta || val) return; var re = new RegExp(DATA.source, 'g'), n = pl(p.texto), m; while ((m = re.exec(n))) if (/\/|\d{4}|[a-z]/.test(m[0]) && leData(m[0])) { solta = { t: String(p.texto).slice(Math.max(0, m.index - 12), m.index + m[0].length).replace(/\s+/g, ' ').trim() }; break; } });
    var T31 = 'Prazo de validade';
    if (vd && vd.d.fim < hoje) add('validade', T31, vd.a.p.boa ? 'desacordo' : 'conferir', { grupo: 'Identificação', achado: vd.a.t, n: ['r31'], mun: 'm46', vencido: true, conferir: 'A data lida (' + vd.d.txt + ') já passou. Confira os números impressos na embalagem.', fato: 'Expor à venda alimento com prazo de validade expirado (' + vd.d.txt + ').' });
    else if (vd) add('validade', T31, 'ok', { grupo: 'Identificação', achado: vd.a.t, n: ['r31'], conferir: vd.d.dia ? null : 'Só mês e ano: vale para produto com prazo superior a três meses.' });
    else if (vl) add('validade', T31, 'conferir', { grupo: 'Identificação', achado: vl.t, n: ['r31'], conferir: 'O rótulo indica onde está a data. Vá até esse ponto da embalagem e veja se ela está legível e no prazo.', fato: F13 + 'sem prazo de validade no local indicado.' });
    else if (val) add('validade', T31, 'conferir', { grupo: 'Identificação', achado: val.t, n: ['r31'], conferir: 'A palavra foi lida, mas não uma data. Expressão como “validade 12 meses” não basta: procure a data impressa.', fato: F13 + 'sem a data do prazo de validade.' });
    else if (solta) add('validade', T31, 'conferir', { grupo: 'Identificação', achado: solta.t, n: ['r31'], conferir: 'Foi lida uma data, mas não a expressão antes dela (“validade”, “val:”, “venc:”, “consumir até”…). Veja se é a validade ou a fabricação e se a expressão está no rótulo.', fato: F13 + 'com data sem expressão que identifique o prazo de validade.' });
    else falta('validade', T31, { grupo: 'Identificação', n: ['r7', 'r31'], conferir: 'a data impressa (tampa, fundo, solda). Alguns alimentos são isentos: Anexo I da RDC 727 (vinagre, açúcar sólido, frutas frescas, vinhos e outros).', fato: F13 + 'sem prazo de validade.' });
    var lt = null; P.forEach(function (p) { if (lt) return; var n = pl(p.texto), re = /\b(?:lote|lot|l)\s*[.:]?\s*(?=[a-z0-9\/-]*\d)([a-z0-9][a-z0-9\/-]{1,19})/g, m; while ((m = re.exec(n))) { if (/^l\s*[.:]?\s*$/.test(m[0].slice(0, m[0].length - m[1].length)) && !/[.:]/.test(m[0]) && p.face !== 'lote' && !/^l\s?\d{3}/.test(m[0])) continue; if (/^\d+\s*(?:g|ml|kg)$/.test(m[1])) continue; lt = String(p.texto).slice(m.index, m.index + m[0].length).replace(/\s+/g, ' ').trim(); break; } });
    var lw = acha(/\blote\b[^\n]{0,60}/), fab = acha(/\b(?:fab(?:ricacao|ricado\s*em)?|embalado\s*em|data\s*de\s*(?:fabricacao|embalagem))\s*[.:]?\s*\d{1,2}\s*[\/.\-]\s*\d{1,2}/);
    if (lt) add('lote', 'Identificação do lote', 'ok', { grupo: 'Identificação', achado: lt, n: ['r30'] });
    else if (vd || fab) add('lote', 'Identificação do lote', 'ok', { grupo: 'Identificação', achado: fab ? fab.t : vd.a.t, n: ['r30'], conferir: 'Nenhum código de lote foi lido, mas a norma aceita a data de fabricação ou de validade como lote (art. 30, II).' });
    else if (lw) add('lote', 'Identificação do lote', 'conferir', { grupo: 'Identificação', achado: lw.t, n: ['r30'], conferir: 'A palavra “lote” foi lida, mas não o código. Procure no ponto indicado da embalagem.', fato: F13 + 'sem identificação do lote.' });
    else falta('lote', 'Identificação do lote', { grupo: 'Identificação', n: ['r7', 'r30'], conferir: 'a letra “L” com um código, ou a data de fabricação ou de validade. Costuma ser impresso à parte, fora da arte.', fato: F13 + 'sem identificação do lote.' });

    /* conservação */
    var esp = acha(/(?:mante\w*|conserv\w*|armazen\w*)[^.\n]{0,40}(?:refrigerad\w*|congelad\w*|geladeira|freezer)|apos\s*(?:de\s*)?abert\w*|depois\s*de\s*abert\w*/), cs = acha(/conserv\w*[^.\n]{0,60}|mante\w*\s*(?:em|a)\s*[^.\n]{0,40}|local\s*(?:seco|fresco)[^.\n]{0,30}/);
    if (esp) { var tC = acha(/-?\s*\d{1,2}\s*[°ºo]?\s*c\b/), tempo = acha(/(?:consum\w*|valid\w*|dura\w*|ate|em)\s*[^.\n]{0,20}\d{1,2}\s*(?:dias?|horas?|meses|mes)\b/), fl = [];
      if (!tC && /refriger|congel|gelad|freezer/.test(pl(esp.t))) fl.push('temperaturas máxima e mínima'); if (!tempo && /abert/.test(todo)) fl.push('por quantos dias dura depois de aberto');
      add('conservacao', 'Conservação e prazo depois de aberto', fl.length ? 'conferir' : 'ok', { grupo: 'Identificação', achado: esp.t, n: ['r32'], conferir: fl.length ? 'Não lido: ' + junta(fl) + '. Procure na embalagem.' : null, fato: F13 + 'que exige conservação especial sem indicar ' + (junta(fl) || 'as condições') + '.' }); }
    else add('conservacao', 'Conservação e prazo depois de aberto', cs ? 'ok' : 'conferir', { grupo: 'Identificação', achado: cs && cs.t, n: ['r32'], conferir: cs ? 'Se o produto estraga depois de aberto, o rótulo também precisa dizer a temperatura e por quanto tempo dura.' : 'Se o produto precisa de frio ou estraga depois de aberto, procure as precauções, as temperaturas e a duração.', fato: F13 + 'que exige conservação especial sem as instruções.' });

    /* carne suína ou de aves crua; ovos */
    if (ctx.cat === 'carne') { var K = [['o alerta sobre manuseio incorreto ou consumo cru', /manuseado\s*incorretamente|consumido\s*cru/], ['“mantenha refrigerado/congelado”', /mantenha\s*(?:refrigerado|congelado)|nao\s*descongele/], ['“mantenha o produto cru separado”', /cru\s*separado/], ['“não lave o produto cru”', /nao\s*lave/], ['“lave com água e sabão”', /lave\s*com\s*agua/], ['“consuma somente após cozido, frito ou assado”', /somente\s*apos\s*(?:cozido|frito|assado)/]], kf = K.filter(function (x) { return !acha(x[1]); });
      if (!kf.length) add('carne', 'Instruções para carne suína ou de aves crua', 'ok', { grupo: 'Identificação', n: ['r34'], conferir: 'O alerta inicial tem de estar em negrito.' });
      else falta('carne', 'Instruções para carne suína ou de aves crua', { grupo: 'Identificação', n: ['r34'], conferir: junta(kf.map(function (x) { return x[0]; })) + '.', fato: 'Expor à venda carne suína ou de ave crua sem as instruções obrigatórias de preparo, uso e conservação: ' + junta(kf.map(function (x) { return x[0]; })) + '.' }); }
    if (ctx.cat === 'ovos') { var V = [['“O consumo deste alimento cru ou mal cozido pode causar danos à saúde”', /cru\s*ou\s*mal\s*cozido/], ['“Manter os ovos preferencialmente refrigerados”', /preferencialmente\s*refrigerad/]], vf = V.filter(function (x) { return !acha(x[1]); });
      if (!vf.length) add('ovos', 'Instruções para ovos', 'ok', { grupo: 'Identificação', n: ['r35'] }); else falta('ovos', 'Instruções para ovos', { grupo: 'Identificação', n: ['r35'], conferir: junta(vf.map(function (x) { return x[0]; })) + '.', fato: 'Expor à venda ovos embalados sem as instruções: ' + junta(vf.map(function (x) { return x[0]; })) + '.' }); }

    /* suplemento */
    if (supl) {
      var ds = acha(/suplemento\s*alimentar/); if (ds) add('designacao', 'Designação “SUPLEMENTO ALIMENTAR” e forma', 'conferir', { grupo: 'Suplemento', achado: ds.t, n: ['s12'], conferir: 'A frase foi lida. Veja se está perto da marca, em caixa alta e negrito, com 1/3 ou mais do tamanho da marca, e se diz a forma (cápsula, pó, líquido).', fato: 'Expor à venda suplemento com a designação sem o destaque exigido.' });
      else falta('designacao', 'Designação “SUPLEMENTO ALIMENTAR” e forma', { grupo: 'Suplemento', n: ['s12'], conferir: '“Suplemento alimentar” e a forma, perto da marca.', fato: 'Expor à venda suplemento alimentar sem a designação “Suplemento Alimentar”.' });
      var A3 = [['“Este produto não é um medicamento”', /nao\s*e\s*um\s*medicamento/], ['“Não exceder a recomendação diária de consumo indicada na embalagem”', /nao\s*exceder\s*a\s*recomendacao/], ['“Mantenha fora do alcance de crianças”', /fora\s*do\s*alcance\s*d[ea]s?\s*criancas/]], af = A3.filter(function (x) { return !acha(x[1]); });
      if (!af.length) add('advsupl', 'As três advertências do suplemento', 'ok', { grupo: 'Suplemento', n: ['s14'], conferir: 'Têm de estar em destaque e negrito, no mesmo lugar da recomendação de uso.' });
      else falta('advsupl', 'As três advertências do suplemento', { grupo: 'Suplemento', achado: af.length < 3 ? 'lidas: ' + (3 - af.length) + ' de 3' : null, n: ['s14'], conferir: junta(af.map(function (x) { return x[0]; })) + '.', fato: 'Expor à venda suplemento alimentar sem a advertência ' + junta(af.map(function (x) { return x[0]; })) + '.' });
      var gp = acha(/\b(?:adultos?|gestantes?|lactantes?|criancas\s*(?:de|a\s*partir)|idosos?|maiores\s*de\s*\d+|\d+\s*anos)\b/), us = acha(/(?:consumir|ingerir|tomar|dissolver|recomendacao\s*de\s*uso)[^.\n]{0,60}/);
      if (gp && us) add('recuso', 'Recomendação de uso: grupo, quantidade e frequência', 'ok', { grupo: 'Suplemento', achado: us.t + ' · ' + gp.t, n: ['s14'] });
      else falta('recuso', 'Recomendação de uso: grupo, quantidade e frequência', { grupo: 'Suplemento', achado: us && us.t || gp && gp.t, n: ['s14'], conferir: (us ? '' : 'a quantidade e a frequência de consumo; ') + (gp ? '' : 'para que grupo o produto é indicado (adultos, gestantes, crianças com faixa etária); ') + 'tudo no mesmo lugar do rótulo.', fato: 'Expor à venda suplemento alimentar sem recomendação de uso completa.' });
    }

    /* tabela, porcentagens e lupa */
    var tab = ctx.tab, ti = acha(/informac(?:ao|oes)\s*nutriciona(?:l|is)/), TT = 'Tabela de informação nutricional';
    var lidas = tab ? tab.linhas.filter(function (l) { return l.encontrado; }) : [], semL = tab ? tab.linhas.filter(function (l) { return !l.encontrado; }) : [];
    if (ti || lidas.length >= 4) {
      add('tabela', TT, 'ok', { grupo: 'Nutrição', achado: ti ? ti.t : lidas.length + ' nutrientes lidos', n: ['n4'] });
      if (lidas.length >= 4 && !supl) { if (!semL.length) add('nutrientes', 'Os dez itens obrigatórios da tabela', 'ok', { grupo: 'Nutrição', achado: '10 de 10 lidos', n: ['n5'] });
        else add('nutrientes', 'Os dez itens obrigatórios da tabela', 'conferir', { grupo: 'Nutrição', achado: lidas.length + ' de 10 lidos', n: ['n5'], conferir: 'Não lido na tabela: ' + junta(semL.map(function (l) { return l.rotulo.toLowerCase(); })) + '. Veja se a linha existe.', fato: F13 + 'com tabela nutricional sem ' + junta(semL.map(function (l) { return l.rotulo.toLowerCase(); })) + '.' }); }
      var antigo = acha(/com\s*base\s*em\s*uma\s*dieta\s*de\s*2[.,]?\s*000/), rod = acha(/percentua(?:l|is)\s*de\s*valores\s*diarios\s*fornecidos\s*pela\s*porcao/);
      if (antigo) add('rodape', 'Nota de rodapé do %VD', antigo.p.boa ? 'desacordo' : 'conferir', { grupo: 'Nutrição', achado: antigo.t, n: ['n125'], conferir: 'A frase é do modelo antigo de tabela. A atual é “*Percentual de valores diários fornecidos pela porção”. Veja a data de fabricação do produto.', fato: F13 + 'com tabela nutricional no modelo anterior à RDC nº 429/2020.' });
      else if (rod) add('rodape', 'Nota de rodapé do %VD', 'ok', { grupo: 'Nutrição', achado: rod.t, n: ['n125'] });
      else add('rodape', 'Nota de rodapé do %VD', 'conferir', { grupo: 'Nutrição', n: ['n125'], conferir: 'Procure abaixo da tabela “*Percentual de valores diários fornecidos pela porção”.', fato: F13 + 'sem a nota de rodapé do %VD.' });
      if (!supl && acha(/porc(?:ao|oes)/) && !acha(/100\s*(?:g|ml)\b/)) falta('col100', 'Coluna por 100 g ou 100 ml', { grupo: 'Nutrição', n: ['n8'], conferir: 'uma coluna com os valores por 100 g ou 100 ml, além da porção.', fato: F13 + 'com tabela nutricional sem os valores por 100 g ou 100 ml.' });
    } else if (ctx.local) add('tabela', TT, 'na', { grupo: 'Nutrição', n: ['n4'], conferir: 'Preparado ou fracionado no próprio local: a tabela é voluntária (IN 75/2020, Anexo I, item 3), salvo se o rótulo fizer alegação nutricional.' });
    else falta('tabela', TT, { grupo: 'Nutrição', n: ['r7', 'n4'], conferir: 'a tabela. É voluntária em alguns casos: rótulo de até 100 cm², café, chá, especiarias, vinagre, bebida alcoólica, frutas, verduras e carnes sem adição (IN 75/2020, Anexo I).', fato: F13 + 'sem tabela de informação nutricional.' });

    /* lupa: limites por 100 g/ml, com os números já lidos */
    var lup = ctx.lupas || [], dl = acha(/alto\s*em\b/), T18 = 'Lupa “ALTO EM” na frente';
    var trechoL = dl ? pl(dl.p.texto).slice(dl.i, dl.i + 160) : '', RX = { acAdd: /acucar/, gordSat: /saturad/, sodio: /sodio/ };
    if (supl) add('lupa', T18, dl ? 'conferir' : 'na', { grupo: 'Nutrição', achado: dl && dl.t, n: ['n181'], conferir: dl ? 'Suplemento alimentar não pode trazer a lupa (IN 75/2020, Anexo XVI). Veja se a expressão é a lupa.' : 'A lupa é proibida em suplemento alimentar.', fato: 'Expor à venda suplemento alimentar com rotulagem nutricional frontal, vedada para a categoria.' });
    else if (lup.length) {
      var fl2 = lup.filter(function (x) { return !dl || !RX[x.id].test(trechoL); }), txL = lup.map(function (x) { return x.nome + ' (' + br(x.q) + ' ' + x.un + ', limite ' + br(x.lim) + ')'; }), okN = lup.every(function (x) { return ctx.certo && ctx.certo[x.id]; });
      if (!fl2.length) add('lupa', T18, 'ok', { grupo: 'Nutrição', achado: dl.t + ' — ' + junta(txL), n: ['n18', 'i15'], conferir: 'Formato: fundo branco, preto 100%, na metade superior da frente.' });
      else add('lupa', T18, frente && okN && !ctx.local ? 'desacordo' : 'conferir', { grupo: 'Nutrição', achado: (dl ? dl.t + ' · ' : '') + 'pela tabela: ' + junta(txL), ausencia: !dl, n: ['n18', 'i15'],
        conferir: 'Pelos números lidos, a frente precisa da lupa para ' + junta(fl2.map(function (x) { return x.nome; })) + (dl ? ', que não apareceu junto de “ALTO EM”' : '') + '. ' + (okN ? '' : 'Primeiro confirme esses números na tabela abaixo. ') + 'Exceções: leite, queijo, óleo, sal, carne, ovo, bebida alcoólica e outros (IN 75/2020, Anexo XVI)' + (ctx.local ? '; e é opcional no preparado no próprio local.' : '.'),
        fato: F13 + 'com alto teor de ' + junta(fl2.map(function (x) { return x.nome; })) + ' sem a rotulagem nutricional frontal.' });
    } else if (lidas.length >= 6) add('lupa', T18, dl ? 'conferir' : 'na', { grupo: 'Nutrição', achado: dl && dl.t, n: ['n18', 'i15'], conferir: dl ? 'A frente traz “ALTO EM”, mas os números lidos não passam do limite. Confira a tabela.' : 'Pelos números lidos, nenhum limite foi atingido.', fato: F13 + 'com rotulagem nutricional frontal incompatível com a tabela.' });
    else add('lupa', T18, 'conferir', { grupo: 'Nutrição', achado: dl && dl.t, n: ['n18', 'i15'], conferir: 'Tabela não lida por completo. Veja açúcares adicionados, gorduras saturadas e sódio por 100 g ou ml contra os limites.', fato: F13 + 'com alto teor de nutriente sem a rotulagem nutricional frontal.' });

    /* contas */
    (ctx.contas || []).forEach(function (c) { if (c.ok) return; var cert = c.linhas.every(function (id) { return ctx.certo && ctx.certo[id]; });
      add('conta-' + c.id, c.titulo, cert && c.forte ? 'desacordo' : 'conferir', { grupo: 'Nutrição', achado: c.lido, n: c.n, conta: true, conferir: (cert ? '' : 'Primeiro confirme os números na tabela abaixo: pode ser erro de leitura. ') + c.texto, fato: F13 + c.fato }); });
    if (ctx.contas && ctx.contas.length && ctx.contas.every(function (c) { return c.ok; })) add('contas', 'Porcentagens e contas da tabela', 'ok', { grupo: 'Nutrição', achado: ctx.contas.length + ' contas feitas, todas batem', n: ['n12', 'i2'] });
    return L;
  }

  /* ---------- contas da tabela (arredondamento da IN 75/2020, Anexo III) ----------
     Cada número declarado representa um intervalo; só há divergência quando os
     intervalos não se encontram. Assim, arredondamento correto nunca é acusado. */
  var NS = { energia: 4, carboidrato: 0.5, acTotais: 0.5, acAdd: 0, proteina: 0.5, gordTotais: 0.5, gordSat: 0.1, gordTrans: 0.1, fibra: 0.5, sodio: 5 };
  function faixa(v, id) { if (v === 0) return [0, Math.max(NS[id] || 0, id === 'acAdd' ? 0.05 : 0)]; var m = id === 'energia' || v >= 10 ? 0.5 : id === 'sodio' && v < 1 ? 0.005 : 0.05; return [v - m, v + m]; }
  function arred(v) { return Math.floor(v + 0.5 + 1e-9); }
  function contas(tab, qt, forma, extra) {
    var C = [], RT = g.RotuloTabela, R1 = tab.rotulosColuna, i1 = R1.indexOf('Por 100 g/mL'), iP = R1.indexOf('Por porção'), iV = R1.indexOf('%VD'), un = forma === 'liquido' ? 'ml' : 'g';
    var lin = {}; tab.linhas.forEach(function (l) { lin[l.id] = l; });
    var v = function (id, c) { var x = c >= 0 && lin[id] && lin[id].valores[c]; return typeof x === 'number' ? x : null; };
    var bV = [], bP = [], bF = [], nV = 0, nP = 0, forteV = false;
    tab.linhas.forEach(function (l) {
      var a = v(l.id, i1), p = v(l.id, iP), d = v(l.id, iV), ref = RT.VDR[l.id];
      if (ref && p !== null && d !== null) { nV++; var e = arred(p / ref * 100), dif = Math.abs(p / ref * 100 - d) <= 0.5 + 1e-9 ? 0 : Math.abs(e - d); /* meio exato: aceita os dois lados */ if (dif && !(d === 0 && p <= (NS[l.id] || 0))) { bV.push({ l: l, t: l.rotulo + ': declarado ' + br(d) + '%, calculado ' + e + '%' }); if (dif > 1) forteV = true; } }
      if (a !== null && p !== null && qt.porcao) { nP++; var fa = faixa(a, l.id), fp = faixa(p, l.id), k = qt.porcao / 100; if (fa[0] * k > fp[1] + 1e-9 || fa[1] * k < fp[0] - 1e-9) bP.push({ l: l, t: l.rotulo + ': ' + br(a) + ' por 100 ' + un + ' daria ' + br(Math.round(a * k * 100) / 100) + ' na porção; declarado ' + br(p) }); }
      [a, p].forEach(function (x) { if (x !== null && x >= 10 && x % 1 && (l.ajustes || []).length === 0) bF.push({ l: l, t: l.rotulo + ': ' + br(x) + ' deveria ser número inteiro' }); });
      if (d !== null && d % 1) bF.push({ l: l, t: l.rotulo + ': %VD ' + br(d) + ' deveria ser número inteiro' });
    });
    var poe = function (id, titulo, b, n, forte, normas, pre, fato) { if (!n) return; C.push({ id: id, titulo: titulo, ok: !b.length, n: normas, forte: forte, linhas: b.map(function (x) { return x.l.id; }), lido: b.map(function (x) { return x.t; }).join(' · '), texto: pre, fato: fato }); };
    poe('vd', 'Porcentagens (%VD)', bV, nV, forteV, ['n12', 'i2'], 'O %VD é a quantidade da porção dividida pelo valor de referência. ' + (forteV ? '' : 'A diferença é de 1 ponto e pode ser arredondamento.'), 'com %VD que não corresponde à quantidade declarada na porção: ' + bV.map(function (x) { return x.t; }).join('; ') + '.');
    poe('porcao', 'Valores por 100 ' + un + ' × porção', bP, nP, true, ['n8', 'n7', 'r4i'], 'A coluna de 100 ' + un + ' vezes a porção (' + br(qt.porcao || 0) + ') tem de dar a coluna da porção. Se o alimento precisa de preparo com outros ingredientes, a coluna de 100 é do alimento pronto e a conta não se aplica.', 'com valores por 100 ' + un + ' e por porção que não correspondem entre si: ' + bP.map(function (x) { return x.t; }).join('; ') + '.');
    poe('formato', 'Arredondamento dos números', bF, nV + nP || (i1 >= 0 ? 1 : 0), true, ['n7', 'i3'], 'De 10 para cima o número é inteiro; de 1 a 10 tem uma casa decimal; %VD é sempre inteiro.', 'com números fora das regras de arredondamento: ' + bF.map(function (x) { return x.t; }).join('; ') + '.');
    var c = i1 >= 0 ? i1 : iP, q = function (id) { return v(id, c); }, H = [];
    var par = function (a, b, ta, tb) { var x = q(a), y = q(b); if (x !== null && y !== null && x > y + 0.05 && faixa(x, a)[0] > faixa(y, b)[1]) H.push({ l: lin[a], m: lin[b], t: ta + ' (' + br(x) + ') maior que ' + tb + ' (' + br(y) + ')' }); };
    par('acTotais', 'carboidrato', 'açúcares totais', 'carboidratos'); par('acAdd', 'acTotais', 'açúcares adicionados', 'açúcares totais'); par('gordSat', 'gordTotais', 'gorduras saturadas', 'gorduras totais');
    if (q('gordSat') !== null && q('gordTrans') !== null && q('gordTotais') !== null && faixa(q('gordSat'), 'gordSat')[0] + faixa(q('gordTrans'), 'gordTrans')[0] > faixa(q('gordTotais'), 'gordTotais')[1]) H.push({ l: lin.gordSat, m: lin.gordTotais, t: 'saturadas + trans maiores que gorduras totais' });
    if (q('carboidrato') !== null && q('acTotais') !== null || q('gordSat') !== null) C.push({ id: 'soma', titulo: 'Parte maior que o todo', ok: !H.length, forte: true, n: ['r4i', 'n5'], linhas: H.reduce(function (z, x) { return z.concat([x.l.id, x.m.id]); }, []), lido: H.map(function (x) { return x.t; }).join(' · '), texto: 'Uma parte não pode ser maior que o total.', fato: 'com informação nutricional incorreta: ' + H.map(function (x) { return x.t; }).join('; ') + '.' });
    var E = q('energia'), cb = q('carboidrato'), pr = q('proteina'), gt = q('gordTotais'), fb = q('fibra') || 0;
    if (E !== null && cb !== null && pr !== null && gt !== null) {
      var lo = 4 * faixa(cb, 'carboidrato')[0] + 4 * faixa(pr, 'proteina')[0] + 9 * faixa(gt, 'gordTotais')[0], hi = 4 * faixa(cb, 'carboidrato')[1] + 4 * faixa(pr, 'proteina')[1] + 9 * faixa(gt, 'gordTotais')[1] + 2 * fb, meio = 4 * cb + 4 * pr + 9 * gt;
      var d = E > hi ? (E - hi) / Math.max(hi, 1) : E < lo ? (lo - E) / Math.max(lo, 1) : 0, outros = extra && extra.outros;
      C.push({ id: 'energia', titulo: 'Valor energético', ok: d <= 0.1 || Math.abs(E - meio) <= 5, forte: d > 0.2 && !outros, n: ['i22', 'r4i'], linhas: ['energia', 'carboidrato', 'proteina', 'gordTotais'], lido: 'declarado ' + br(E) + ' kcal; pelos nutrientes, cerca de ' + arred(meio) + ' kcal',
        texto: 'Conta: 4 × carboidratos + 4 × proteínas + 9 × gorduras.' + (outros ? ' A lista tem ' + outros + ', que muda a conta.' : ' Álcool, poliois e fibras mudam a conta.'), fato: 'com valor energético (' + br(E) + ' kcal) incompatível com os nutrientes declarados (cerca de ' + arred(meio) + ' kcal).' });
    }
    if (qt.porcao && qt.porcoesEmbalagem && qt.pesoLiquido) { var x = qt.pesoLiquido / qt.porcao, es = arred(x), igual = Math.abs(es - qt.porcoesEmbalagem) < 0.5 || Math.abs(x - qt.porcoesEmbalagem) < 0.06;
      C.push({ id: 'porcoes', titulo: 'Porções por embalagem', ok: igual, forte: true, n: ['n10', 'i6'], linhas: ['_porcao'], lido: 'declarado ' + br(qt.porcoesEmbalagem) + '; conteúdo ' + br(qt.pesoLiquido) + ' ÷ porção ' + br(qt.porcao) + ' = ' + br(Math.round(x * 10) / 10), texto: 'Se o produto tem líquido para escorrer, use o peso drenado.', fato: 'com número de porções por embalagem (' + br(qt.porcoesEmbalagem) + ') que não corresponde ao conteúdo e à porção declarados.' }); }
    return C;
  }

  g.RotuloAvaliacao = { avalia: avalia, contas: contas, NORMAS: NORMAS, lista: lista, leData: leData, faixa: faixa };
})(typeof window !== 'undefined' ? window : globalThis);
