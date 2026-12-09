/* Roteiro simples — motor genérico dos roteiros novos do site Medicamentos
   (EAC, vacinação e os que vierem). Dirigido por dados: window.ROTEIRO traz as
   seções, os itens, as perguntas com as frases do relatório, as infrações e o
   texto oficial dos dispositivos citados (montado em build/montar.cjs).

   Tela: componente padrão (UvisPadrao, injetado pela casca): seções › itens ›
   perguntas, com Cumpre / Não cumpre / Não se aplica (ou Sim / Não / Não se
   aplica, com D.respostas = 'simnao'), situação encontrada,
   foto, prévia “Como sai no relatório” e a citação clicável (data-voltar-nucleo
   fica no cabeçalho do componente). Em toda pergunta: anotação (digitada ou
   ditada; entra no relatório depois da frase) e foto. q.pontos: checklist da
   pergunta composta — cada ponto Atende / Não atende / N/A, e o resultado
   acompanha os pontos (algum “Não atende” → Não cumpre). Ponto com frase
   própria ([id, rótulo, frase]): o relatório traz só as frases dos pontos não
   atendidos, cada uma com o problema exato. Campo tipo 'ambientes': os
   ambientes que o estabelecimento possui e, em cada um, só as irregularidades
   encontradas (lista geral e lista própria do tipo de ambiente). Item em que
   o perfil exclui todas as verificações mostra o aviso “Não se aplica”.
   Toda irregularidade leva a Lei Municipal nº 13.725/2004 (D.leiBase; com
   D.leiSempre, em todas; sem ele, quando a irregularidade não cita a lei).
   Relatório: Word (.docx) montado no aparelho; fotos em PDF à parte (botão
   Fotos do cabeçalho). Estado em localStorage (ROTEIRO.store), levado pelas
   Salvas da casca. */
(function(){
 'use strict';
 var D = window.ROTEIRO, STORE = D.store;
 var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
 function novo(){ return {v: 1, meta: {}, r: {}, sit: {}, fotos: {}, inf: {}, infNota: {}, concl: '', pt: {}, auto: {}}; }
 function carrega(){ try { var x = JSON.parse(localStorage.getItem(STORE) || 'null'); if(x && x.v === 1) return Object.assign(novo(), x); } catch(e){} return novo(); }
 var st = carrega();
 /* campo de equipamentos que substituiu um texto livre (c.legado): o texto antigo vira o primeiro equipamento */
 D.secoes.forEach(function(s){ s.itens.forEach(function(it){ (it.campos || []).forEach(function(c){ if(c.tipo !== 'equipamentos' || !c.legado) return;
  var ant = String(st.meta[c.legado] || '').trim(); if(!ant) return; if(!(Array.isArray(st.meta[c.id]) && st.meta[c.id].length)) st.meta[c.id] = [{obs: ant}]; delete st.meta[c.legado]; }); }); });
 function salva(){ st.em = new Date().toISOString(); try { localStorage.setItem(STORE, JSON.stringify(st)); } catch(e){ aviso('Não foi possível salvar no aparelho (memória cheia?). Remova fotos ou exporte pelas Salvas.'); } }
 function aviso(t){ var a = document.getElementById('rs-aviso'); if(!a){ a = document.createElement('div'); a.id = 'rs-aviso'; a.setAttribute('role', 'status'); document.body.appendChild(a); } a.textContent = t; a.classList.add('on'); clearTimeout(aviso.t); aviso.t = setTimeout(function(){ a.classList.remove('on'); }, 3500); }

 /* ---------- dados derivados ---------- */
 var PERG = {}, ONDE = {}, ORDEM = [];
 D.secoes.forEach(function(s, si){ s.itens.forEach(function(it, ii){ (it.perguntas || []).forEach(function(q, qi){ PERG[q.id] = q; ONDE[q.id] = {s: s, it: it, n: (si + 1) + '.' + (ii + 1) + '.' + (qi + 1)}; ORDEM.push(q.id); }); }); });
 var INF = {}; D.infracoes.forEach(function(i){ INF[i.id] = i; });
 /* condição do perfil: {campo, igual} | {campo, em: [...]} | {campo, inclui} (lista marcada) | {campo, incluiAlgum: [...]}
    | {campo, vazio: true} (sem resposta) | {todos: [cond...]} | {algum: [cond...]} | {nao: cond} */
 function cond(c){ if(!c) return true; if(c.todos) return c.todos.every(cond); if(c.algum) return c.algum.some(cond); if(c.nao) return !cond(c.nao);
  var v = st.meta[c.campo]; if(c.vazio) return Array.isArray(v) ? !v.length : (v == null || v === '');
  if(c.inclui) return Array.isArray(v) && v.indexOf(c.inclui) >= 0; if(c.incluiAlgum) return Array.isArray(v) && c.incluiAlgum.some(function(x){ return v.indexOf(x) >= 0; });
  if(c.em) return c.em.indexOf(v) >= 0; if(c.igual !== undefined) return v === c.igual; return true; }
 /* it.se: o item inteiro depende do perfil (sai da navegação e do relatório); i.se: a infração idem */
 function itemVisivel(it){ return cond(it.se); }
 function infVisivel(i){ return cond(i.se); }
 /* D.naOculta: a pergunta que o próprio perfil pôs em “Não se aplica” (q.naSe) sai da tela, como nos
    demais roteiros por perfil; a resposta dada pelo inspetor continua */
 function visivel(q){ var o = ONDE[q.id]; return (!o || itemVisivel(o.it)) && cond(q.se) && !(D.naOculta && q.naSe && st.auto && st.auto[q.id] && st.r[q.id] === 'na'); }
 /* D.refsSe {prefixo: condição}: dispositivo que só vale para parte do perfil (ex.: a lei do esteticista);
    fora da condição, sai dos botões de citação e do fundamento */
 function filtraRefs(refs){ var S = D.refsSe, r = [].concat(refs || []); if(!S) return r; return r.filter(function(id){ for(var p in S) if(id.indexOf(p) === 0 && !cond(S[p])) return false; return true; }); }
 /* D.filtroPerfil: o perfil filtra o roteiro — itens sem verificação visível saem da navegação e a numeração
    corre só entre seções, itens e perguntas visíveis (sem saltos) */
 function camposDe(it){ return (it.campos || []).filter(function(c){ return !c.se || cond(c.se); }); }
 function itemMostra(it){ return itemVisivel(it) && (!D.filtroPerfil || perguntasDe(it).length || camposDe(it).length || !!it.consulta); }
 function numero(id){ var o = ONDE[id]; if(!D.filtroPerfil) return o.n; var si = 0, ii = 0, qi = 0;
  D.secoes.some(function(s){ var its = s.itens.filter(itemMostra); if(!its.length) return false; si++;
   if(s !== o.s) return false; ii = its.indexOf(o.it) + 1; qi = perguntasDe(o.it).indexOf(PERG[id]) + 1; return true; });
  return si + '.' + ii + '.' + qi; }
 function perguntasDe(it){ return (it.perguntas || []).filter(visivel); }
 function campoPreenchido(c){ var v = st.meta[c.id]; return Array.isArray(v) ? v.some(function(x){ return x && typeof x === 'object' ? eqTem(x) : true; }) : !!String(v || '').trim(); }
 function progressoItem(it){ var ps = perguntasDe(it), cs = camposDe(it); return {feitos: ps.filter(function(q){ return st.r[q.id]; }).length + cs.filter(campoPreenchido).length, total: ps.length + cs.length}; }
 function nNC(){ return ORDEM.filter(function(id){ return st.r[id] === 'nc' && visivel(PERG[id]); }).length + ambIrr().length; }
 /* ---------- ambientes ----------
    c.ambientes: sugestões [nome, tipo] (ou só o nome); c.lista: irregularidades de qualquer
    ambiente [[id, irregularidade, [refs], inf?]]; c.tipos {tipo: {rotulo, lista}}: as próprias
    de cada tipo de ambiente; ['—', 'título'] na lista abre um grupo na tela. c.termo troca a
    palavra “ambiente” na tela e no relatório (ex.: 'veículo'); c.exemplo, o exemplo do nome;
    c.possui, o início da frase do relatório. Cada ambiente:
    {nome, tipo, m: {id: true}, outra, obs}. */
 function ambSug(c){ return (c.ambientes || []).map(function(x){ return Array.isArray(x) ? {nome: x[0], tipo: x[1] || 'geral'} : {nome: x, tipo: 'geral'}; }); }
 function ambTipo(c, a){ if(a.tipo && (a.tipo === 'geral' || (c.tipos || {})[a.tipo])) return a.tipo; var nm = String(a.nome || '').trim(), s = ambSug(c).filter(function(x){ return x.nome === nm; })[0]; return s ? s.tipo : 'geral'; }
 /* tipo com “omite”: itens da lista geral que o tipo já cobre na sua própria lista (sem pergunta repetida) */
 function ambGeral(c, T){ var om = (T && T.omite) || []; return (c.lista || []).filter(function(x){ return om.indexOf(x[0]) < 0; }); }
 function ambOpcoes(c, a){ var T = (c.tipos || {})[ambTipo(c, a)]; return ambGeral(c, T).concat(T && T.lista ? T.lista : []).filter(function(x){ return x[0] !== '—'; }); }
 function ambValidos(c){ return ambLista(c.id).map(function(a, i){ return {a: a, i: i}; }).filter(function(x){ return String(x.a.nome || '').trim() || Object.keys(x.a.m || {}).length || String(x.a.outra || '').trim(); }); }
 function ambIrrDe(c, a){ var m = a.m || {}, out = ambOpcoes(c, a).filter(function(x){ return m[x[0]]; }).map(function(x){ return {id: x[0], texto: x[1], refs: [].concat(x[2] || []), inf: x[3]}; });
  if(String(a.outra || '').trim()) out.push({id: '', texto: String(a.outra).trim().replace(/\.$/, ''), refs: [].concat(c.r || [])}); return out; }
 /* irregularidades dos ambientes, agrupadas pela irregularidade (cada uma com os ambientes onde foi vista): [{c, texto, refs, nomes, inf, outra}] */
 function ambIrr(){ var out = [], idx = {}; Object.keys(CAMPO).forEach(function(id){ var c = CAMPO[id]; if(c.tipo !== 'ambientes' || !itemVisivel(CAMPO_IT[id])) return;
  ambValidos(c).forEach(function(x){ var nome = ambNome(x.a, x.i, c); ambIrrDe(c, x.a).forEach(function(r){ var k = r.id ? id + '|' + r.id : id + '|outra|' + x.i;
   if(!idx[k]){ idx[k] = {c: c, texto: r.texto, refs: r.refs, nomes: [], inf: r.inf ? [].concat(r.inf) : (c.inf || []), outra: !r.id}; out.push(idx[k]); }
   idx[k].nomes.push(nome); }); }); }); return out; }
 function ambFrase(x){ return x.outra ? x.nomes[0] + ': ' + minus(x.texto) + '.' : x.texto + ': ' + lista(x.nomes.map(minus)) + '.'; }
 function minus(t){ t = String(t || ''); return /^[A-ZÀ-Ý]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }
 function sugeridas(){ var s = {}; ORDEM.forEach(function(id){ var q = PERG[id]; if(st.r[id] === 'nc' && visivel(q)) (q.inf || []).forEach(function(i){ (s[i] = s[i] || []).push(numero(id)); }); });
  ambIrr().forEach(function(x){ x.inf.forEach(function(i){ var l = s[i] = s[i] || []; x.nomes.forEach(function(n){ if(l.indexOf(n) < 0) l.push(n); }); }); }); return s; }
 function ambNome(a, i, c){ return String(a.nome || '').trim() || ((c && c.termo) || 'ambiente') + ' ' + (i + 1); }
 function campoPorId(id){ var r = null; D.secoes.forEach(function(s){ s.itens.forEach(function(it){ (it.campos || []).forEach(function(c){ if(c.id === id) r = c; }); }); }); return r; }
 function lista(xs){ return xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' e ' + xs[xs.length - 1]; }
 /* lista com trechos que já têm vírgula: separa por ponto e vírgula */
 function listaPV(xs){ return xs.length < 3 || !xs.some(function(x){ return /,/.test(x); }) ? lista(xs) : xs.slice(0, -1).join('; ') + '; e ' + xs[xs.length - 1]; }

 /* ---------- citações ---------- */
 function rotulo(id){ var l = D.legal[id]; return l ? l.norma.replace(/^(RDC|Lei) (Anvisa |Federal |Municipal )?nº /, '$1 ') + ' · ' + l.disp : id; }
 function citacao(id){ var l = D.legal[id]; return l ? l.norma + ', ' + l.disp : id; }
 /* irregularidade: soma a Lei 13.725/2004 (D.leiBase) — sempre, com D.leiSempre; senão, quando ela não cita a lei */
 function comLei(refs){ var r = filtraRefs(refs), tem = r.some(function(x){ return /^lei-municipal-13725-2004::/.test(x); });
  (D.leiBase || []).forEach(function(x){ if((D.leiSempre || !tem) && r.indexOf(x) < 0) r.push(x); }); return r; }
 function fundamento(refs){ /* agrupa por norma: “RDC Anvisa nº 978/2025, art. 10, I, e art. 173” */
  var g = [], m = {}; (refs || []).forEach(function(id){ var l = D.legal[id]; if(!l) return; if(!m[l.norma]){ m[l.norma] = []; g.push(l.norma); } if(m[l.norma].indexOf(l.disp) < 0) m[l.norma].push(l.disp); });
  /* vários itens do anexo da mesma norma: “Anexo, itens 3.1, 3.3 e 5.3” */
  return g.map(function(n){ var d = m[n], it = d.filter(function(x){ return /^Anexo, item /.test(x); });
   if(it.length > 1){ var resto = d.filter(function(x){ return it.indexOf(x) < 0; }); d = resto.concat(['Anexo, itens ' + lista(it.map(function(x){ return x.replace(/^Anexo, item /, ''); }))]); }
   return n + ', ' + d.join('; '); }).join('; '); }
 /* A janela padrão de citações (injetada pela casca) intercepta [data-legal] e
    pergunta o texto a window.UvisLocalReferences; o modal próprio fica de reserva. */
 window.UvisLocalReferences = function(b){ return String(b.dataset.legal || '').split(',').map(function(id){ return D.legal[id]; }).filter(Boolean).map(function(x){ return {law: x.norma, device: x.disp, text: x.texto, url: x.url}; }); };
 function botoesCit(refs){ return filtraRefs(refs).map(function(id){ return '<button type="button" class="rs-cit" data-legal="' + esc(id) + '">' + esc(rotulo(id)) + '</button>'; }).join(''); }
 function abreLegal(id){ var l = D.legal[id]; if(!l) return; var m = document.getElementById('rs-modal');
  if(!m){ m = document.createElement('div'); m.id = 'rs-modal'; m.innerHTML = '<div class="rs-modal-caixa" role="dialog" aria-modal="true"><header><b></b><button type="button" data-rs-fecha aria-label="Fechar">×</button></header><div class="rs-modal-corpo"></div></div>'; document.body.appendChild(m);
   m.addEventListener('click', function(e){ if(e.target === m || e.target.closest('[data-rs-fecha]')) m.classList.remove('on'); }); }
  m.querySelector('header b').textContent = l.norma + ' — ' + l.disp;
  m.querySelector('.rs-modal-corpo').innerHTML = l.texto.split('\n').map(function(p){ return '<p>' + esc(p) + '</p>'; }).join('') + (l.url ? '<p><a href="' + esc(l.url) + '" target="_blank" rel="noopener">Abrir a norma na fonte oficial ↗</a></p>' : '');
  m.classList.add('on'); }

 /* ---------- frases do relatório ---------- */
 /* q.checks: lista que abre com a resposta conforme e só complementa a frase (não gera infração).
    q.na em texto: frase própria do “Não se aplica” (ex.: “Não há produtos que exijam refrigeração.”) */
 function checksTxt(q){ var C = q.checks; if(!C) return ''; var a = Array.isArray(st.meta['chk_' + q.id]) ? st.meta['chk_' + q.id] : [], out = [];
  C.opcoes.forEach(function(o){ if(o[0] !== 'outro' && a.indexOf(o[0]) >= 0) out.push(o[2] || o[1].charAt(0).toLowerCase() + o[1].slice(1)); });
  var ou = String(st.meta['chk_' + q.id + '_outro'] || '').trim(); if(ou && (a.indexOf('outro') >= 0 || !C.opcoes.some(function(o){ return o[0] === 'outro'; }))) out.push(ou.replace(/\.$/, ''));
  return lista(out); }
 function cap(t){ t = String(t || '').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1).replace(/\.?$/, '.') : ''; }
 /* pontos do checklist marcados “Não atende” */
 function pontosNC(q){ var m = st.pt[q.id] || {}; return (q.pontos || []).filter(function(p){ return m[p[0]] === 'NC'; }); }
 /* frase dos pontos não atendidos: a frase própria de cada ponto ([id, rótulo, frase]); sem ela, a lista na frase da pergunta */
 function frasePontos(q, f){ var com = f.filter(function(p){ return p[2]; }), sem = f.filter(function(p){ return !p[2]; }).map(function(p){ return p[1]; });
  return com.map(function(p){ return cap(p[2]); }).concat(sem.length ? [q.ncPontos ? q.ncPontos.replace('{}', lista(sem)) : q.nc.replace(/\.$/, '') + ': ' + lista(sem) + '.'] : []).join(' '); }
 function frase(q){ var r = st.r[q.id], s = String(st.sit[q.id] || '').trim();
  if(r === 'c'){ var ck = checksTxt(q); return (ck ? (q.checks.frase ? q.checks.frase.replace('{}', ck) : q.c.replace(/\.$/, '') + ': ' + ck + '.') : q.c) + (s ? ' ' + cap(s) : ''); }
  if(r === 'na') return (typeof q.na === 'string' ? q.na : 'Não se aplica: ' + q.t.replace(/\?$/, '.')) + (s ? ' ' + cap(s) : '');
  if(r === 'nc'){ var f = pontosNC(q), b = f.length ? frasePontos(q, f) : q.nc;
   return b + (s ? ' Situação encontrada: ' + s.replace(/\.?$/, '.') : ''); }
  return ''; }

 /* ---------- tela do item ---------- */
 /* c.se: o campo só aparece (e só vai ao relatório) quando a condição do perfil vale */
 function campoHtml(c){ if(c.se && !cond(c.se)) return ''; var v = st.meta[c.id], cls = 'pu-campo rs-campo' + (c.largo ? ' rs-largo' : '');
  if(c.tipo === 'equipamentos') return equipHtml(c);
  if(c.tipo === 'ambientes') return ambHtml(c);
  if(c.tipo === 'checks'){ var a = Array.isArray(v) ? v : []; return '<fieldset class="' + cls + ' rs-largo"><legend>' + esc(c.rotulo) + '</legend><div class="rs-checks">' + c.opcoes.map(function(o){ return '<label><input type="checkbox" data-rs-check="' + esc(c.id) + '" value="' + esc(o[0]) + '"' + (a.indexOf(o[0]) >= 0 ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>'; }).join('') + '</div></fieldset>'; }
  if(c.tipo === 'select') return '<label class="' + cls + '"><span>' + esc(c.rotulo) + '</span><select data-rs-meta="' + esc(c.id) + '">' + [['', 'Selecione']].concat(c.opcoes).map(function(o){ return '<option value="' + esc(o[0]) + '"' + (v === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
  if(c.tipo === 'textarea') return '<label class="' + cls + '"><span>' + esc(c.rotulo) + '</span><textarea data-rs-meta="' + esc(c.id) + '" rows="3">' + esc(v || '') + '</textarea></label>';
  return '<label class="' + cls + '"><span>' + esc(c.rotulo) + '</span><input type="' + (c.tipo === 'date' ? 'date' : 'text') + '"' + (c.tipo === 'cnpj' ? ' inputmode="text" autocapitalize="characters" maxlength="18" data-rs-cnpj' : '') + ' data-rs-meta="' + esc(c.id) + '" value="' + esc(v || '') + '"></label>'; }
 /* ---------- listas de produtos com busca nas bases públicas da Anvisa ----------
    Campo tipo 'equipamentos' com c.perfil: 'refrigeracao' (equipamentos de
    refrigeração das vacinas), 'teste' (testes rápidos e reagentes do EAC) e
    'vacina' (vacinas do serviço), 'estetica' (equipamentos estéticos) e 'produto'
    (produtos em uso: a categoria escolhe a base — cosméticos, saneantes, medicamentos
    ou dispositivos médicos). Cada item: busca pelo registro ou pelo processo
    (dispositivos/, medicamentos/ e saneantes/<prefixo do registro>.json; processo pelo
    índice indices/processos, por medicamentos_processos/ e saneantes_processos/, e
    cosméticos só pelo processo, em cosmeticos/<dígitos 6 a 8>.json), preenchimento dos
    dados do registro e edição/digitação livre. Sai no relatório em tabela, sob o título do item. */
 var CAMPO = {}, CAMPO_IT = {}; D.secoes.forEach(function(s){ s.itens.forEach(function(it){ (it.campos || []).forEach(function(c){ CAMPO[c.id] = c; CAMPO_IT[c.id] = it; }); }); });
 /* ?campo=valor na abertura (window.__QS, da casca): preenche campo vazio do perfil — links diretos e testes */
 try { String(window.__QS || '').replace(/^\?/, '').split('&').forEach(function(kv){ var p = kv.split('='), k = decodeURIComponent(p[0] || ''), v = decodeURIComponent(p[1] || ''); if(k && v && CAMPO[k] && CAMPO[k].tipo === 'select' && !st.meta[k]) st.meta[k] = v; }); } catch(e){}
 function vencMA(v){ var m = /^(\d{2})(\d{4})$/.exec(String(v || '')); return m ? m[1] + '/' + m[2] : String(v || ''); }
 var PERFIS = {
  refrigeracao: {item: 'Equipamento', mais: '+ Adicionar equipamento', base: 'dispositivos',
   campos: [['tipo', 'Tipo', 'select'], ['nome', 'Nome comercial / produto'], ['modelo', 'Marca e modelo'], ['registro', 'Registro na Anvisa'], ['processo', 'Processo na Anvisa'],
    ['fabricante', 'Fabricante (país)'], ['detentor', 'Detentor do registro'], ['classe', 'Classe de risco'], ['serie', 'Nº de série / patrimônio'], ['local', 'Local e uso'], ['obs', 'Observações', 'textarea']],
   confere: function(x){ return /C[ÂA]MARA|REFRIGER|CONSERVA[ÇC][ÃA]O|FREEZER|CONGELA|GELADEIRA|T[ÉE]RMIC/i.test(x.produto || ''); }, estranho: 'o produto deste registro não parece ser equipamento de refrigeração',
   tipoAuto: function(x){ return /C[ÂA]MARA/i.test(x.produto || '') ? 'Câmara refrigerada para imunobiológicos' : ''; },
   head: ['Equipamento', 'Registro e processo na Anvisa', 'Fabricante e detentor', 'Série, local e observações'],
   linha: function(e){ return [[e.tipo, e.nome, e.modelo], [rot('Registro ', e.registro) || 'Registro não informado', rot('Processo ', e.processo), e.classe], [rot('Fabricante: ', e.fabricante), rot('Detentor: ', e.detentor)], [rot('Série / patrimônio: ', e.serie), rot('Local: ', e.local), e.obs]]; }},
  teste: {item: 'Produto', mais: '+ Adicionar teste ou reagente', base: 'dispositivos',
   campos: [['tipo', 'Tipo', 'select'], ['nome', 'Produto (nome comercial)'], ['exame', 'Exame / analito'], ['registro', 'Registro na Anvisa'], ['processo', 'Processo na Anvisa'],
    ['fabricante', 'Fabricante (país)'], ['detentor', 'Detentor do registro'], ['classe', 'Classe de risco'], ['lote', 'Lote'], ['validade', 'Validade do lote'], ['obs', 'Observações', 'textarea']],
   confere: function(x){ return /TESTE|R[ÁA]PID|IMUNO|REAGENTE|TIRA|GLIC|COLESTER|HEMOGLOB|LIP[ÍI]D|TRIGLI|ANALISADOR|MONITOR|CASSETE|KIT|SARS|COVID|HIV|HEPATITE|DENGUE|S[ÍI]FILIS|INFLUENZA|ANT[ÍI]GENO|ANTICORPO|IG[GM]|PCR|LACTATO|CETONA|[ÁA]CIDO [ÚU]RICO|BETA ?HCG|GRAVIDEZ|CONTROLE|CALIBRADOR/i.test(x.produto || ''); }, estranho: 'o produto deste registro não parece ser teste ou reagente para diagnóstico in vitro',
   head: ['Produto', 'Registro e processo na Anvisa', 'Fabricante e detentor', 'Lote, validade e observações'],
   linha: function(e){ return [[e.tipo, e.nome, rot('Exame: ', e.exame)], [rot('Registro ', e.registro) || 'Registro não informado', rot('Processo ', e.processo), e.classe], [rot('Fabricante: ', e.fabricante), rot('Detentor: ', e.detentor)], [rot('Lote: ', e.lote), rot('Validade: ', e.validade), e.obs]]; }},
  /* estética: equipamentos (laser, luz pulsada, radiofrequência…) — dispositivos médicos */
  estetica: {item: 'Equipamento', mais: '+ Adicionar equipamento', base: 'dispositivos',
   campos: [['tipo', 'Tipo', 'select'], ['nome', 'Nome comercial / produto'], ['modelo', 'Marca e modelo'], ['registro', 'Registro na Anvisa'], ['processo', 'Processo na Anvisa'],
    ['fabricante', 'Fabricante (país)'], ['detentor', 'Detentor do registro'], ['classe', 'Classe de risco'], ['serie', 'Nº de série / patrimônio'], ['manut', 'Última manutenção'], ['obs', 'Observações', 'textarea']],
   confere: function(){ return true; }, estranho: '',
   head: ['Equipamento', 'Registro e processo na Anvisa', 'Fabricante e detentor', 'Série, manutenção e observações'],
   linha: function(e){ return [[e.tipo, e.nome, e.modelo], [rot('Registro ', e.registro) || 'Registro não informado', rot('Processo ', e.processo), e.classe], [rot('Fabricante: ', e.fabricante), rot('Detentor: ', e.detentor)], [rot('Série / patrimônio: ', e.serie), rot('Última manutenção: ', e.manut), e.obs]]; }},
  /* diagnóstico por imagem: equipamentos (raios X, mamógrafo, tomógrafo, ressonância, ultrassom,
     angiógrafo) — dispositivos médicos, com as datas do último teste de constância e do levantamento radiométrico */
  /* c.omite: campos do perfil que o roteiro não usa (ex.: levantamento radiométrico fora dos raios X) */
  imagem: {item: 'Equipamento', mais: '+ Adicionar equipamento', base: 'dispositivos',
   campos: [['tipo', 'Tipo', 'select'], ['nome', 'Nome comercial / produto'], ['modelo', 'Marca e modelo'], ['registro', 'Registro na Anvisa'], ['processo', 'Processo na Anvisa'],
    ['fabricante', 'Fabricante (país)'], ['detentor', 'Detentor do registro'], ['classe', 'Classe de risco'], ['serie', 'Nº de série / patrimônio'], ['local', 'Sala'],
    ['constancia', 'Último teste de constância'], ['levantamento', 'Último levantamento radiométrico'], ['obs', 'Observações', 'textarea']],
   confere: function(){ return true; }, estranho: '',
   head: ['Equipamento', 'Registro e processo na Anvisa', 'Fabricante e detentor', 'Série, sala, testes e observações'],
   linha: function(e){ return [[e.tipo, e.nome, e.modelo], [rot('Registro ', e.registro) || 'Registro não informado', rot('Processo ', e.processo), e.classe], [rot('Fabricante: ', e.fabricante), rot('Detentor: ', e.detentor)], [rot('Série / patrimônio: ', e.serie), rot('Sala: ', e.local), rot('Teste de constância: ', e.constancia), rot('Levantamento radiométrico: ', e.levantamento), e.obs]]; }},
  /* estética: produtos em uso — a categoria escolhe a base da Anvisa */
  produto: {item: 'Produto', mais: '+ Adicionar produto', porTipo: {'Cosmético': 'cosmeticos', 'Saneante': 'saneantes', 'Medicamento': 'medicamentos', 'Dispositivo médico': 'dispositivos'},
   campos: [['tipo', 'Categoria', 'select'], ['nome', 'Produto (nome comercial)'], ['registro', 'Registro na Anvisa'], ['processo', 'Processo na Anvisa'], ['detentor', 'Empresa detentora'], ['situacao', 'Situação na Anvisa'], ['lote', 'Lote'], ['validade', 'Validade'], ['obs', 'Observações', 'textarea']],
   confere: function(){ return true; }, estranho: '',
   head: ['Produto', 'Regularização na Anvisa', 'Detentor e situação', 'Lote, validade e observações'],
   linha: function(e){ return [[e.tipo, e.nome], sv(e.registro) || sv(e.processo) ? [rot('Registro ', e.registro), rot('Processo ', e.processo)] : ['Regularização não informada'], [e.detentor, rot('Situação: ', e.situacao)], [rot('Lote: ', e.lote), rot('Validade: ', e.validade), e.obs]]; }},
  vacina: {item: 'Vacina', mais: '+ Adicionar vacina', base: 'medicamentos',
   campos: [['nome', 'Vacina (nome comercial)'], ['principio', 'Princípio ativo'], ['registro', 'Registro na Anvisa'], ['processo', 'Processo na Anvisa'], ['detentor', 'Detentor do registro'],
    ['situacao', 'Situação do registro'], ['vencimento', 'Vencimento do registro'], ['lote', 'Lote'], ['validade', 'Validade do lote'], ['obs', 'Observações', 'textarea']],
   confere: function(x){ return /VACINA/i.test([x.produto, x.principio_ativo, x.classe_terapeutica].join(' ')); }, estranho: 'o produto deste registro não parece ser vacina',
   head: ['Vacina', 'Registro e processo na Anvisa', 'Detentor e situação do registro', 'Lote, validade e observações'],
   linha: function(e){ return [[e.nome, e.principio], [rot('Registro ', e.registro) || 'Registro não informado', rot('Processo ', e.processo)], [e.detentor, rot('Situação: ', e.situacao), rot('Vencimento do registro: ', e.vencimento)], [rot('Lote: ', e.lote), rot('Validade: ', e.validade), e.obs]]; }}
 };
 function perfil(c){ return PERFIS[(c && c.perfil) || 'refrigeracao'] || PERFIS.refrigeracao; }
 function rot(pre, v){ return sv(v) ? pre + String(v).trim() : ''; }
 /* base da Anvisa do item: a do perfil ou, com P.porTipo, a da categoria escolhida */
 function baseDe(P, e){ return P.porTipo ? P.porTipo[(e || {}).tipo] || '' : P.base; }
 var NOME_BASE = {medicamentos: 'medicamentos', dispositivos: 'produtos para saúde', cosmeticos: 'cosméticos', saneantes: 'saneantes'};
 var DICA = {medicamentos: 'o registro (9 ou 13 dígitos) ou o processo', dispositivos: 'o registro (11 dígitos) ou o processo', saneantes: 'o registro (9 dígitos) ou o processo', cosmeticos: 'o número do processo (13 a 17 dígitos)'};
 var eqMsg = {};
 function eqLista(id){ return Array.isArray(st.meta[id]) ? st.meta[id] : []; }
 function eqTem(e){ return Object.keys(e || {}).some(function(k){ return !/^(busca|consulta|consultaReg|consultaBase)$/.test(k) && sv(e[k]); }); }
 function equipHtml(c){ var P = perfil(c), L = eqLista(c.id), n = Math.max(L.length, 1), h = '';
  /* com P.porTipo a categoria vem antes da busca: é ela que escolhe a base */
  var tipos = c.tipos || (P.porTipo ? Object.keys(P.porTipo) : []);
  function cmp(e, k, f){ var v = e[f[0]] || '', a = ' data-rs-eq="' + esc(k) + '|' + f[0] + '"';
   if(f[2] === 'select') return '<label class="pu-campo rs-campo"><span>' + f[1] + '</span><select' + a + '>' + [''].concat(tipos).map(function(o){ return '<option value="' + esc(o) + '"' + (v === o ? ' selected' : '') + '>' + esc(o || 'Selecione') + '</option>'; }).join('') + '</select></label>';
   if(f[2] === 'textarea') return '<label class="pu-campo rs-campo rs-largo"><span>' + f[1] + '</span><textarea rows="2"' + a + '>' + esc(v) + '</textarea></label>';
   return '<label class="pu-campo rs-campo"><span>' + f[1] + '</span><input type="text"' + a + ' value="' + esc(v) + '"></label>'; }
  for(var i = 0; i < n; i++){ var e = L[i] || {}, k = c.id + '|' + i, m = eqMsg[k], b = baseDe(P, e), antes = P.porTipo ? P.campos.filter(function(f){ return f[0] === 'tipo'; }) : [];
   h += '<div class="rs-eq"><div class="rs-eq-top"><b>' + esc(P.item) + ' ' + (i + 1) + '</b>' + (i < L.length ? '<button type="button" class="pu-btn" data-rs-eq-del="' + esc(k) + '">Remover</button>' : '') + '</div>'
    + (antes.length ? '<div class="rs-campos">' + antes.map(function(f){ return cmp(e, k, f); }).join('') + '</div>' : '')
    + '<div class="rs-eq-busca"><label class="pu-campo rs-campo"><span>Buscar na Anvisa pelo ' + (b === 'cosmeticos' ? 'processo' : 'registro ou processo') + '</span><input type="text" inputmode="numeric" data-rs-eq="' + esc(k) + '|busca" placeholder="' + (b === 'cosmeticos' ? 'Processo' : 'Registro ou processo') + ' para pesquisar" value="' + esc(e.busca || '') + '"></label><button type="button" class="pu-btn pu-btn-pri" data-rs-eq-buscar="' + esc(k) + '">Buscar</button></div>'
    + (m ? '<p class="rs-eq-msg' + (m.tipo ? ' rs-eq-' + m.tipo : '') + '" role="status">' + esc(m.t) + '</p>' : '')
    + '<div class="rs-campos">' + P.campos.filter(function(f){ return antes.indexOf(f) < 0 && (c.omite || []).indexOf(f[0]) < 0; }).map(function(f){ return cmp(e, k, f); }).join('') + '</div>'
    + (e.consulta ? '<p class="pu-q-ajuda">Dados do registro conferidos na base de ' + NOME_BASE[e.consultaBase || b] + ' da Anvisa em ' + esc(fmtData(e.consulta)) + '.</p>' : '') + '</div>'; }
  return '<fieldset class="pu-campo rs-campo rs-largo rs-eqs"><legend>' + esc(c.rotulo) + '</legend>' + h + '<div><button type="button" class="pu-btn" data-rs-eq-add="' + esc(c.id) + '">' + esc(P.mais) + '</button></div></fieldset>'; }
 function eqSet(k, dados){ var p = k.split('|'), id = p[0], i = +p[1], L = eqLista(id).slice(); while(L.length <= i) L.push({}); var e = Object.assign({}, L[i], dados);
  /* registro trocado à mão depois da busca: a nota de conferência deixa de valer */
  if(e.consulta && (dig(e.registro) !== e.consultaReg || (e.consultaBase && e.consultaBase !== baseDe(perfil(CAMPO[id]), e)))){ delete e.consulta; delete e.consultaReg; delete e.consultaBase; }
  L[i] = e; st.meta[id] = L; salva(); }
 var BASES = ['https://uvisvp.github.io/base-vigilancia/dados/', 'https://raw.githubusercontent.com/uvisvp/base-vigilancia/main/dados/'];
 function jget(path){ var i = 0; function tenta(){ var u = BASES[i++] + path; return fetch(u, {cache: 'no-store'}).then(function(r){ if(r.status === 404) return null; if(!r.ok) throw Error('HTTP ' + r.status); return r.json(); }).catch(function(e){ if(i < BASES.length) return tenta(); throw e; }); } return tenta(); }
 var manif = null; function prefixo(base){ if(!manif) manif = jget('manifest.json').catch(function(){ return null; }); return manif.then(function(m){ var n = Number(m && m.bases && m.bases[base] && m.bases[base].prefixo); return n > 0 && n < 10 ? n : (base === 'medicamentos' ? 4 : 5); }); }
 function dig(v){ return String(v || '').replace(/\D/g, ''); }
 function porRegistro(base, reg){ return prefixo(base).then(function(n){ return jget(base + '/' + reg.slice(0, n) + '.json'); }).then(function(d){ return (d || []).filter(function(x){ return dig(x.registro) === reg; }); }); }
 function buscaEquip(base, txt){ var d = dig(txt), proc = d.length >= 15 || (/^25/.test(d) && d.length >= 13);
  /* cosméticos (só processo na base aberta) e saneantes por processo: fragmento pelos dígitos 6 a 8 do processo */
  if(base === 'cosmeticos' || (base === 'saneantes' && proc)){ if(d.length < 13) return Promise.reject(Error('curto'));
   return jget((base === 'cosmeticos' ? 'cosmeticos/' : 'saneantes_processos/') + d.slice(5, 8) + '.json').then(function(a){ return {por: 'processo', achados: (a || []).filter(function(x){ return dig(x.processo) === d; })}; }); }
  if(proc) return jget('indices/processos/' + d.slice(5, 8) + '.json').then(function(idx){ var refs = (idx && idx[d]) || [];
   if(base === 'medicamentos') return (refs.length ? jget('medicamentos_processos/' + d.slice(5, 8) + '.json') : Promise.resolve([])).then(function(a){ return {por: 'processo', achados: (a || []).filter(function(x){ return dig(x.processo) === d; })}; });
   var regs = refs.filter(function(r){ return r && r.b === base; }).map(function(r){ return dig(r.r); });
   return Promise.all(regs.map(function(r){ return porRegistro(base, r); })).then(function(a){ return {por: 'processo', achados: [].concat.apply([], a).filter(function(x){ return dig(x.processo) === d; })}; }); });
  if(d.length < 7) return Promise.reject(Error('curto'));
  var curto = base === 'dispositivos' ? 11 : 9;
  return porRegistro(base, d).then(function(a){ return !a.length && d.length > curto ? porRegistro(base, d.slice(0, curto)) : a; }).then(function(a){ return {por: 'registro', achados: a}; }); }
 function eqBuscar(k){ var p = k.split('|'), c = CAMPO[p[0]], P = perfil(c), e = eqLista(p[0])[+p[1]] || {}, q = e.busca || e.registro || e.processo || '', base = baseDe(P, e);
  if(!base){ eqMsg[k] = {t: 'Escolha a categoria do produto antes de buscar.', tipo: 'aviso'}; redesenha(); return; }
  var dica = DICA[base];
  if(!dig(q)){ eqMsg[k] = {t: 'Digite ' + dica + '.', tipo: 'aviso'}; redesenha(); return; }
  eqMsg[k] = {t: 'Consultando a base da Anvisa…'}; redesenha();
  buscaEquip(base, q).then(function(r){ /* a base repete o mesmo registro (com e sem fabricante): fica a linha mais completa */
   var u = {}; r.achados.forEach(function(y){ var kr = dig(y.registro) || JSON.stringify(y); if(!u[kr] || Object.keys(y).length > Object.keys(u[kr]).length) u[kr] = y; }); r.achados = Object.keys(u).map(function(kr){ return u[kr]; }); var x = r.achados[0];
   if(!x){ eqMsg[k] = {t: (r.por === 'processo' ? 'Processo' : 'Registro') + ' não localizado na base de ' + NOME_BASE[base] + ' da Anvisa. Confira o número na consulta oficial; os dados podem ser digitados.', tipo: 'aviso'}; redesenha(); return; }
   var atual = eqLista(p[0])[+p[1]] || {}, dados, obs = [];
   if(base === 'medicamentos'){ dados = {registro: x.registro || '', processo: x.processo || '', nome: x.produto || '', principio: x.principio_ativo || '', detentor: String(x.detentor || '').replace(/^\d{14}\s*-\s*/, ''), situacao: x.situacao || '', vencimento: vencMA(x.vencimento)};
    if(x.situacao && !/^ativ/i.test(x.situacao)) obs.push('registro ' + String(x.situacao).toLowerCase());
    var mv = /^(\d{2})(\d{4})$/.exec(String(x.vencimento || '')), hoje = new Date(); if(mv && (+mv[2] < hoje.getFullYear() || (+mv[2] === hoje.getFullYear() && +mv[1] < hoje.getMonth() + 1))) obs.push('registro vencido em ' + vencMA(x.vencimento)); }
   /* cosméticos: tipo (Notificado, Registrado…) e situação; saneantes: IS_REGISTRADO e ST_PRODUTO_ATIVO (S/N) */
   else if(base === 'cosmeticos' || base === 'saneantes'){ var ativo = base === 'cosmeticos' ? (/^ativ/i.test(x.situacao || '') ? true : /^inativ/i.test(x.situacao || '') ? false : null) : (x.situacao === 'S' ? true : x.situacao === 'N' ? false : null);
    var forma = base === 'cosmeticos' ? String(x.tipo || '') : (x.registrado === '0' ? 'Notificado' : x.registrado === '1' || dig(x.registro) ? 'Registrado' : '');
    dados = {registro: x.registro || '', processo: x.processo || '', nome: x.produto || '', detentor: x.detentor || '', situacao: [forma, ativo === true ? 'ativo' : ativo === false ? 'inativo' : ''].filter(Boolean).join(', ')};
    if(ativo === false) obs.push('produto inativo na base da Anvisa'); }
   else { dados = {registro: x.registro || '', processo: x.processo || '', nome: x.produto || '', fabricante: [x.fabricante, x.pais].filter(Boolean).join(' — '), detentor: x.detentor || '', classe: x.classe ? 'Classe ' + x.classe : ''}; }
   if(P.tipoAuto && !atual.tipo && P.tipoAuto(x)) dados.tipo = P.tipoAuto(x);
   eqSet(k, dados); eqSet(k, {consulta: new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10), consultaReg: dig(x.registro), consultaBase: base});
   if(!P.confere(x)) obs.push(P.estranho);
   eqMsg[k] = {t: 'Encontrado: ' + String(x.produto || '').replace(/\.+$/, '') + (r.achados.length > 1 ? ' (' + r.achados.length + ' registros; usado o primeiro).' : '.') + (obs.length ? ' Atenção: ' + obs.join('; ') + '; confira.' : ''), tipo: obs.length ? 'aviso' : 'ok'};
   redesenha(); },
  function(err){ eqMsg[k] = {t: err && err.message === 'curto' ? 'Número curto demais: digite ' + dica + '.' : 'Não foi possível consultar a base agora (sem internet?). Preencha os dados à mão.', tipo: 'aviso'}; redesenha(); }); }
 function sv(x){ return !!String(x || '').trim(); }
 /* campo de item fora da identificação → blocos do relatório, sob o título do item */
 /* ---------- ambientes do estabelecimento e irregularidades por ambiente ----------
    No topo, os ambientes que o estabelecimento possui (toque liga/desliga; “Outro ambiente”
    para os demais). Cada ambiente abre a lista do seu tipo e a geral; marca-se só o que
    estiver irregular. Foto em st.fotos['amb:<campo>:<i>']. */
 var ambAberto = {};
 function ambLista(id){ return Array.isArray(st.meta[id]) ? st.meta[id] : []; }
 function ambHtml(c){ var TM = c.termo || 'ambiente', L = ambLista(c.id), sug = ambSug(c), nomes = L.map(function(a){ return String(a.nome || '').trim(); }), tipos = c.tipos || {};
  var chips = sug.map(function(x){ var on = nomes.indexOf(x.nome) >= 0; return '<button type="button" class="rs-amb-chip" aria-pressed="' + on + '" data-rs-amb-chip="' + esc(c.id) + '|' + esc(x.nome) + '|' + esc(x.tipo) + '">' + (on ? '✓ ' : '+ ') + esc(x.nome) + '</button>'; }).join('')
   + '<button type="button" class="rs-amb-chip rs-amb-outro" data-rs-amb-add="' + esc(c.id) + '">+ Outro ' + TM + '</button>';
  var ck = function(k, m){ return function(x){ if(x[0] === '—') return '</div><p class="rs-amb-grupo rs-amb-sub-grupo">' + esc(x[1]) + '</p><div class="rs-amb-lista">'; return '<label class="rs-amb-x"><input type="checkbox" data-rs-amb-m="' + esc(k) + '|' + esc(x[0]) + '"' + (m[x[0]] ? ' checked' : '') + '><span>' + esc(x[1]) + '</span></label>'; }; };
  var h = L.map(function(a, i){ var k = c.id + '|' + i, m = a.m || {}, t = ambTipo(c, a), T = tipos[t], f = st.fotos['amb:' + c.id + ':' + i], nm = String(a.nome || '').trim();
   var n = ambOpcoes(c, a).filter(function(x){ return m[x[0]]; }).length + (String(a.outra || '').trim() ? 1 : 0), ab = ambAberto[k] !== undefined ? ambAberto[k] : !nm;
   var sugerido = sug.some(function(x){ return x.nome === nm; });
   return '<details class="rs-amb' + (n ? ' rs-amb-irr' : '') + '" data-rs-amb-box="' + esc(k) + '"' + (ab ? ' open' : '') + '><summary><b>' + esc(ambNome(a, i, c)) + '</b><span class="rs-amb-n">' + (n ? n + ' irregularidade' + (n > 1 ? 's' : '') : 'nenhuma irregularidade marcada') + '</span></summary><div class="rs-amb-corpo">'
    + (sugerido ? '' : '<div class="rs-campos"><label class="pu-campo rs-campo"><span>Nome do ' + TM + '</span><input type="text" data-rs-amb="' + esc(k) + '|nome" value="' + esc(a.nome || '') + '" placeholder="' + esc(c.exemplo || 'Ex.: sala de pilates') + '"></label>'
      + (Object.keys(tipos).length ? '<label class="pu-campo rs-campo"><span>Tipo de ambiente</span><select data-rs-amb-tipo="' + esc(k) + '">' + [['geral', 'Outro']].concat(Object.keys(tipos).map(function(x){ return [x, tipos[x].rotulo]; })).map(function(o){ return '<option value="' + esc(o[0]) + '"' + (t === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>' : '') + '</div>')
    + '<p class="rs-amb-sub">Marque só o que estiver irregular neste ' + TM + '.</p>'
    + (T && T.lista && T.lista.length ? '<p class="rs-amb-grupo">' + esc(T.rotulo) + '</p><div class="rs-amb-lista">' + T.lista.map(ck(k, m)).join('') + '</div><p class="rs-amb-grupo">Em qualquer ambiente</p>' : '')
    + '<div class="rs-amb-lista">' + ambGeral(c, T).map(ck(k, m)).join('') + '</div>'
    + '<label class="pu-campo rs-campo rs-largo"><span>Outra irregularidade (descrever)</span><input type="text" data-rs-amb="' + esc(k) + '|outra" value="' + esc(a.outra || '') + '"></label>'
    + '<label class="pu-campo rs-campo rs-largo"><span>Anotação do ' + TM + ' <small>(digite ou dite)</small></span><textarea rows="2" data-rs-amb="' + esc(k) + '|obs">' + esc(a.obs || '') + '</textarea></label>'
    + fotosHtml('amb:' + c.id + ':' + i, TM) + '<div class="pu-foto-acoes"><button type="button" class="pu-btn" data-rs-amb-del="' + esc(k) + '">Remover ' + TM + '</button></div></div></details>'; }).join('');
  return '<fieldset class="pu-campo rs-campo rs-largo rs-ambs"><legend>' + esc(c.rotulo) + '</legend><p class="pu-q-ajuda">' + esc(c.ajuda || 'Toque nos ambientes que o estabelecimento possui. Depois abra cada um e marque só o que estiver irregular. No relatório saem a lista dos ambientes e as irregularidades encontradas.') + '</p>'
   + '<div class="rs-amb-chips">' + chips + '</div>' + h + '</fieldset>'; }
 /* remove o ambiente i (as fotos dos seguintes sobem uma posição) */
 function ambRemove(id, i){ var L = ambLista(id).slice(); L.splice(i, 1); st.meta[id] = L;
  for(var fi = i; fi <= L.length; fi++){ var ka = 'amb:' + id + ':' + fi, kb = 'amb:' + id + ':' + (fi + 1); fotosApaga(ka); fotosDe(kb).forEach(function(k){ st.fotos[ka + k.slice(kb.length)] = st.fotos[k]; delete st.fotos[k]; }); }
  var ab = {}; Object.keys(ambAberto).forEach(function(k){ var p = k.split('|'); if(p[0] !== id) ab[k] = ambAberto[k]; else if(+p[1] < i) ab[k] = ambAberto[k]; else if(+p[1] > i) ab[id + '|' + (+p[1] - 1)] = ambAberto[k]; }); ambAberto = ab; }
 function ambTemDados(id, i){ var a = ambLista(id)[i] || {}; return Object.keys(a.m || {}).length || String(a.outra || '').trim() || String(a.obs || '').trim() || st.fotos['amb:' + id + ':' + i]; }
 function ambSet(k, campo, v){ var p = k.split('|'), L = ambLista(p[0]).slice(), i = +p[1]; L[i] = Object.assign({}, L[i]); if(campo === 'm'){ L[i].m = Object.assign({}, L[i].m); if(v.on) L[i].m[v.id] = true; else delete L[i].m[v.id]; } else L[i][campo] = v; st.meta[p[0]] = L; salva(); }
 function campoRel(c){ var v = st.meta[c.id]; if(c.rel === false || (c.se && !cond(c.se))) return [];
  if(c.tipo === 'ambientes'){ var V = ambValidos(c); if(!V.length) return [];
   var out = [{t: 'p', x: (c.possui || 'O estabelecimento possui') + ' ' + lista(V.map(function(x){ return minus(ambNome(x.a, x.i, c)); })) + '.'}], irr = [], ano = [];
   V.forEach(function(x){ var ir = ambIrrDe(c, x.a).map(function(r){ return minus(r.texto); }), ob = String(x.a.obs || '').trim(), nm = ambNome(x.a, x.i, c);
    if(ir.length) irr.push({t: 'num', n: '•', x: nm + ': ' + ir.join('; ') + '.' + (ob ? ' ' + cap(ob) : '')}); else if(ob) ano.push({t: 'num', n: '•', x: nm + ': ' + cap(ob)}); });
   if(irr.length) out = out.concat([{t: 'p', x: 'Irregularidades constatadas nos ' + (c.termo || 'ambiente') + 's:'}], irr);
   if(ano.length) out = out.concat([{t: 'p', x: 'Anotações sobre os ' + (c.termo || 'ambiente') + 's:'}], ano);
   return out; }
  if(c.tipo === 'equipamentos'){ var P = perfil(c), L = (Array.isArray(v) ? v : []).filter(eqTem); if(!L.length) return [];
   var out = [{t: 'table', head: P.head, widths: [2500, 2200, 2500, 2100], rows: L.map(function(e){ return P.linha(e).map(function(cel){ return cel.filter(sv).join('\n') || '—'; }); })}];
   var cons = [], bs = []; L.forEach(function(e){ if(!e.consulta) return; var nb = NOME_BASE[e.consultaBase || baseDe(P, e)]; if(cons.indexOf(fmtData(e.consulta)) < 0) cons.push(fmtData(e.consulta)); if(nb && bs.indexOf(nb) < 0) bs.push(nb); });
   if(cons.length) out.push({t: 'small', x: 'Dados de registro conferidos na' + (bs.length > 1 ? 's bases' : ' base') + ' de ' + lista(bs) + ' da Anvisa em ' + lista(cons) + '.'});
   return out; }
  if(Array.isArray(v)) v = v.map(function(x){ var o = (c.opcoes || []).filter(function(p){ return p[0] === x; })[0]; return o ? o[1] : x; }).join(', ');
  if(c.tipo === 'select'){ var op = (c.opcoes || []).filter(function(o){ return o[0] === v; })[0]; if(op) v = op[1]; }
  if(c.tipo === 'date') v = fmtData(v);
  return sv(v) ? [{t: 'kv', k: c.rotulo.replace(/\?$/, ''), v: String(v).trim()}] : []; }
 var fotoAberta = '', previaAberta = {}, anotAberta = {};
 /* checklist da pergunta composta: cada ponto Atende / Não atende / N/A */
 var PT_OPTS = [['C', 'Atende', 'ok'], ['NC', 'Não atende', 'nao'], ['NA', 'N/A', 'na']];
 function pontosHtml(q){ if(!q.pontos) return ''; var m = st.pt[q.id] || {}, n = q.pontos.filter(function(p){ return m[p[0]]; }).length, x = q.pontos.filter(function(p){ return m[p[0]] === 'NC'; }).length;
  return '<div class="pu-bloco rs-pontos"><p class="rs-pontos-tit"><b>' + (D.pontosSeguem ? 'Itens exigidos' : 'Checklist') + '</b> <small>' + n + '/' + q.pontos.length + ' verificados' + (x ? ' · ' + x + ' não atende' + (x > 1 ? 'm' : '') : '') + (D.pontosSeguem ? ' — a resposta acompanha os itens' : ' — o resultado acompanha os pontos') + '</small></p>'
   + q.pontos.map(function(p){ return '<div class="rs-ponto' + (m[p[0]] === 'NC' ? ' rs-ponto-nc' : '') + '"><span>' + esc(p[1].charAt(0).toUpperCase() + p[1].slice(1)) + '</span><div class="rs-ponto-tog" role="group">' + PT_OPTS.map(function(o){ return '<button type="button" data-rs-pt="' + esc(q.id) + '|' + esc(p[0]) + '|' + o[0] + '" data-v="' + o[2] + '" aria-pressed="' + (m[p[0]] === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div></div>'; }).join('') + '</div>'; }
 /* resultado pelos pontos: algum “Não atende” → Não cumpre; todos marcados sem “Não atende” → Cumpre (ou N/A se todos N/A);
    lista incompleta sem “Não atende” → a resposta volta a pendente (15/11/2026: antes ficava a resposta anterior, e o
    relatório afirmava por inteiro o que teve a confirmação de um item retirada) */
 function autoPontos(q){ var m = st.pt[q.id] || {}, v = q.pontos.map(function(p){ return m[p[0]]; });
  if(v.indexOf('NC') >= 0) st.r[q.id] = 'nc'; else if(v.every(function(x){ return x === 'C' || x === 'NA'; })) st.r[q.id] = v.every(function(x){ return x === 'NA'; }) ? 'na' : 'c'; else delete st.r[q.id];
  delete st.auto[q.id]; }
 /* D.pontosSeguem (núcleo Medicamentos, 10/11/2026): a resposta e a lista de itens nunca se contradizem —
    Sim marca todos os itens como “Atende”; Não se aplica, todos como N/A; Não mantém os itens já marcados
    como “Não atende” (sem nenhum, limpa a lista, para marcar o que falta); resposta desfeita limpa a lista. */
 function sincPontos(q){ if(!D.pontosSeguem || !q || !q.pontos) return; var r = st.r[q.id], a = st.pt[q.id] || {}, m = {};
  if(r === 'c' || r === 'na') q.pontos.forEach(function(p){ m[p[0]] = r === 'c' ? 'C' : 'NA'; });
  else if(r === 'nc' && q.pontos.some(function(p){ return a[p[0]] === 'NC'; })) m = a;
  st.pt[q.id] = m; }
 /* anotação em toda pergunta (digitada ou ditada): entra no relatório depois da frase */
 function anotHtml(q, r){ var s = String(st.sit[q.id] || ''), ab = anotAberta[q.id] !== undefined ? anotAberta[q.id] : !!s.trim() || r === 'nc';
  return '<details class="pu-mais rs-anot" data-rs-anot="' + esc(q.id) + '"' + (ab ? ' open' : '') + '><summary>📝 ' + (r === 'nc' ? 'Situação encontrada' : 'Anotação') + (s.trim() ? ' ✓' : '') + '</summary><div><label class="pu-campo rs-campo rs-largo"><span>' + (r === 'nc' ? 'Situação encontrada' : 'Anotação') + ' <small>(digite ou dite; entra no relatório depois da frase)</small></span><textarea data-rs-sit="' + esc(q.id) + '" rows="2" placeholder="' + (r === 'nc' ? 'Ex.: não havia registro de temperatura nos últimos 15 dias.' : 'Observação ou consideração sobre esta verificação.') + '">' + esc(s) + '</textarea></label></div></details>'; }
 function perguntaHtml(q){ var r = st.r[q.id] || '', f = st.fotos[q.id], o = ONDE[q.id];
  var simnao = D.respostas === 'simnao', vs = q.sim === 'nc' ? 'nc' : 'c', vn = vs === 'c' ? 'nc' : 'c', temNa = q.na || D.naSempre;
  var bt = (simnao ? [[vs, 'Sim', vs === 'c' ? 'ok' : 'nao'], [vn, 'Não', vn === 'c' ? 'ok' : 'nao']] : [['c', 'Cumpre', 'ok'], ['nc', 'Não cumpre', 'nao']]).concat(temNa ? [['na', 'Não se aplica', 'na']] : []);
  return '<div class="pu-q rs-q" data-rs-q="' + esc(q.id) + '"><div><p class="pu-q-texto"><b>' + esc(numero(q.id)) + '</b> ' + esc(q.t) + '</p>' + (q.ajuda ? '<p class="pu-q-ajuda">' + esc(q.ajuda) + '</p>' : '') + '<div class="rs-cits">' + botoesCit(q.r) + '</div></div>'
   + '<div class="pu-resp" role="group" aria-label="Resultado"' + (bt.length === 2 ? ' style="grid-template-columns:repeat(2,minmax(0,1fr))"' : '') + '>' + bt.map(function(b){ return '<button type="button" data-rs-r="' + esc(q.id) + '|' + b[0] + '" data-v="' + b[2] + '" aria-pressed="' + (r === b[0]) + '">' + b[1] + '</button>'; }).join('') + '</div>'
   + pontosHtml(q)
   + (r === 'nc' && q.pontos && !pontosNC(q).length ? '<p class="pu-q-ajuda rs-pt-aviso">' + (D.pontosSeguem ? 'Marque na lista o item que não atende: é ele que vai ao relatório. Sem isso, sai a frase geral.' : 'Marque no checklist o ponto que não atende: é a frase dele que vai ao relatório. Sem isso, sai a frase geral.') + '</p>' : '')
   + (r === 'c' && q.checks ? (function(){ var a = Array.isArray(st.meta['chk_' + q.id]) ? st.meta['chk_' + q.id] : [], temOutro = q.checks.opcoes.some(function(o){ return o[0] === 'outro'; });
      return '<fieldset class="pu-bloco rs-sub"><legend>' + esc(q.checks.rotulo || 'Detalhe (vai ao relatório; não gera infração)') + '</legend><div class="rs-checks">' + q.checks.opcoes.map(function(o){ return '<label><input type="checkbox" data-rs-check="chk_' + esc(q.id) + '" value="' + esc(o[0]) + '"' + (a.indexOf(o[0]) >= 0 ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>'; }).join('') + '</div>'
       + (!q.checks.semOutro && (!temOutro || a.indexOf('outro') >= 0) ? '<label class="pu-campo rs-campo"><span>' + esc(q.checks.outro || 'Outro (descrever)') + '</span><input type="text" data-rs-meta="chk_' + esc(q.id) + '_outro" value="' + esc(st.meta['chk_' + q.id + '_outro'] || '') + '"></label>' : '') + '</fieldset>'; })() : '')
   + (r === 'nc' && (q.inf || []).length ? '<p class="pu-q-ajuda rs-nc-inf">Enquadramento sugerido na aba Infrações: ' + esc(q.inf.map(function(i){ return INF[i] ? INF[i].texto : i; }).join(' · ')) + '</p>' : '')
   + anotHtml(q, r)
   + '<details class="pu-mais"' + (fotoAberta === q.id ? ' open' : '') + '><summary>' + (function(n){ return n > 1 ? 'Fotos (' + n + ')' : 'Foto' + (n ? ' ✓' : ''); })(fotosDe(q.id).length) + '</summary><div>' + fotosHtml(q.id) + '<p class="pu-q-ajuda">As fotos saem à parte, no botão Fotos do cabeçalho.</p></div></details>'
   + (r ? '<details class="pu-mais rs-previa"' + (previaAberta[q.id] ? ' open' : '') + ' data-rs-previa="' + esc(q.id) + '"><summary>👁 Como sai no relatório</summary><div><p>' + esc(frase(q)) + '</p>' + (r === 'nc' ? '<p class="pu-q-ajuda">Fundamento: ' + esc(fundamento(comLei(q.r))) + '.</p>' : '') + '</div></details>' : '')
   + '</div>'; }
 /* item só de consulta (ex.: calendário de vacinação): texto e tabelas, sem respostas nem relatório */
 function consultaHtml(c){ return '<div class="pu-bloco rs-consulta">' + (c.nota ? '<p class="pu-q-ajuda">' + esc(c.nota) + '</p>' : '') + (c.blocos || []).map(function(b){
   return (b.h ? '<h4>' + esc(b.h) + '</h4>' : '') + (b.p ? '<p>' + esc(b.p) + '</p>' : '') + (b.rows ? '<div class="rs-tab"><table><thead><tr>' + b.head.map(function(x){ return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>'
    + b.rows.map(function(r){ return '<tr>' + r.map(function(x){ return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : ''); }).join('') + (c.fonte ? '<p class="rs-fonte">Fonte: ' + esc(c.fonte) + '</p>' : '') + '</div>'; }
 /* ---------- ações da identificação ----------
    anvisa_cnpj: dados da AFE/AE pelo CNPJ (base afe_ae, a mesma da Central de Consultas), e o
    cadastro no CNES (base mensal do DATASUS, município de São Paulo); sem AFE/AE, o CNES
    preenche a identificação e os dados públicos do CNPJ na Receita Federal (BrasilAPI)
    completam o que faltar. Sem CNPJ, busca pelo número do CNES, se o roteiro tiver o campo;
    ocr_crt: leitura da Certidão de Regularidade Técnica do CRF (OcrPadrao, embutido com D.ocr).
    Só preenchem campos vazios; o que já foi digitado fica. */
 var acaoMsg = null;
 function preenche(pares){ var n = 0; pares.forEach(function(p){ var v = String(p[1] || '').trim(); if(v && CAMPO[p[0]] && !String(st.meta[p[0]] || '').trim()){ st.meta[p[0]] = v; n++; } }); salva(); return n; }
 function acaoAnvisa(){ var c = cnpjId(st.meta.cnpj); if(c.length !== 14 && CAMPO.cnes && dig(st.meta.cnes).length >= 6){ acaoCnesCodigo(dig(st.meta.cnes)); return; }
  if(c.length !== 14){ acaoMsg = {t: 'Digite o CNPJ completo (14 caracteres) antes de buscar.', tipo: 'aviso'}; redesenha(); return; }
  acaoMsg = {t: 'Consultando a base da Anvisa (AFE/AE)…'}; redesenha();
  jget('afe_ae/' + c.slice(0, 3) + '.json').then(function(d){ var a = (Array.isArray(d) ? d : (d && (d.registros || d.dados)) || []).filter(function(x){ return dig(x.cnpj) === c; });
   if(!a.length){ acaoCnes(c); return; }
   var ativ = function(x){ return /^(sim|s|ativ)/i.test(String(x.ativo || x.situacao || '')); };
   a.sort(function(x, y){ return (ativ(y) - ativ(x)) || (String(x.tipo).toUpperCase() === 'AFE' ? -1 : 1); });
   var x = a[0], end = [x.endereco, x.bairro, x.municipio && (x.municipio + (x.uf ? '/' + x.uf : '')), x.cep && 'CEP ' + String(x.cep).replace(/^(\d{5})(\d{3})$/, '$1-$2')].filter(Boolean).join(', ');
   var aut = function(l){ return l.filter(function(y){ return y.autorizacao; }).map(function(y){ return (y.tipo || (/^s/i.test(String(y.autorizacao_especial || '')) ? 'AE' : 'AFE')) + ' ' + y.autorizacao + (y.situacao ? ' (' + String(y.situacao).toLowerCase() + ')' : ''); }).filter(function(v, i, l2){ return l2.indexOf(v) === i; }).join('; '); };
   var soAe = !!CAMPO.ae, afeL = soAe ? aut(a.filter(function(y){ return !/^s/i.test(String(y.autorizacao_especial || '')) && String(y.tipo || 'AFE').toUpperCase() !== 'AE'; })) : '', aeL = soAe ? aut(a.filter(function(y){ return /^s/i.test(String(y.autorizacao_especial || '')) || String(y.tipo || '').toUpperCase() === 'AE'; })) : '';
   var afe = a.filter(function(y){ return y.autorizacao; }).map(function(y){ return (y.tipo || 'AFE') + ' ' + y.autorizacao + (y.situacao ? ' (' + String(y.situacao).toLowerCase() + ')' : ''); }).filter(function(v, i, l){ return l.indexOf(v) === i; }).join('; ');
   var n = preenche([['razao', x.razao_social], ['fantasia', x.nome_fantasia], ['endereco', end], ['rl', x.responsavel_legal], ['rt', x.responsavel_tecnico], ['afe', soAe ? afeL : afe], ['ae', aeL]]);
   cnesBusca(c).then(function(l){ var p = l.filter(function(y){ return y.cnpj === c; }), k = p.length === 1 ? preenche([['cnes', p[0].cnes]].concat(cnesLic(p[0]))) : 0; n += k;
    acaoMsg = {t: 'Base da Anvisa: ' + (x.razao_social || 'estabelecimento') + (afe ? ' — ' + afe : '') + '.' + cnesFrase(p) + ' ' + (n ? n + ' campo(s) preenchido(s); confira.' : 'Os campos já estavam preenchidos; nada foi alterado.'), tipo: n ? 'ok' : ''};
    redesenha(); }); }, function(){ acaoMsg = {t: 'Não foi possível consultar a base agora (sem internet?). Preencha os dados à mão.', tipo: 'aviso'}; redesenha(); }); }
 /* CNES: índice por CNPJ (próprio ou da mantenedora) e estabelecimentos por número do CNES */
 function cnesBusca(c){ return jget('cnes/cnpj/' + c.slice(0, 3) + '.json').then(function(idx){ var cods = (idx && idx[c]) || [], sh = {};
   cods.forEach(function(k){ (sh[k.slice(0, 3)] = sh[k.slice(0, 3)] || []).push(k); });
   return Promise.all(Object.keys(sh).map(function(s){ return jget('cnes/estabelecimentos/' + s + '.json').then(function(d){ return sh[s].map(function(k){ return d && d[k]; }).filter(Boolean); }); })).then(function(l){ return [].concat.apply([], l); }); }).catch(function(){ return []; }); }
 function cnesCodigo(k){ k = String(k).padStart(7, '0'); return jget('cnes/estabelecimentos/' + k.slice(0, 3) + '.json').then(function(d){ return d && d[k] ? [d[k]] : []; }).catch(function(){ return []; }); }
 function brData(v){ var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
 /* Licença sanitária declarada no CNES (CMVS/CEVS): só de estabelecimento ativo, no campo de licença do roteiro.
    No EAC, laboratório ou posto de coleta (unidade de apoio diagnóstico) vai para a licença do EAC. */
 function cnesLic(x){ var l = x.licenca_sanitaria || {}; if(!l.numero || (x.situacao && x.situacao !== 'ativo')) return [];
  var k = CAMPO.licenca_eac && /diagnose|laborat|coleta/i.test(x.tipo_unidade || '') ? 'licenca_eac' : CAMPO.licenca ? 'licenca' : 'cmvs';
  return [[k, l.numero]]; }
 function cnesEnd(x){ return [[x.logradouro, x.numero].filter(Boolean).join(', '), x.complemento, x.bairro, 'São Paulo/SP', x.cep && 'CEP ' + String(x.cep).replace(/^(\d{5})(\d{3})$/, '$1-$2')].filter(Boolean).join(', '); }
 function cnesFrase(p){ if(!p.length) return ''; if(p.length > 1) return ' CNES: ' + p.length + ' estabelecimentos com este CNPJ (' + p.map(function(y){ return y.cnes; }).join(', ') + ').';
  var x = p[0], l = x.licenca_sanitaria || {}, eq = (x.equipamentos || []).length;
  return ' CNES ' + x.cnes + (x.tipo_unidade ? ' — ' + String(x.tipo_unidade).toLowerCase() : '') + (x.situacao && x.situacao !== 'ativo' ? ' (' + x.situacao + ')' : '') + (l.numero ? '; licença sanitária declarada no CNES nº ' + l.numero + (l.validade ? ', validade ' + brData(l.validade) : '') : '') + (eq ? '; ' + eq + ' tipo(s) de equipamento declarados' : '') + (x.data_atualizacao ? '; cadastro atualizado em ' + brData(x.data_atualizacao) : '') + '.'; }
 function acaoCnes(c){ acaoMsg = {t: 'Sem AFE/AE na Anvisa. Consultando o CNES…'}; redesenha();
  cnesBusca(c).then(function(l){ var p = l.filter(function(y){ return y.cnpj === c; }); if(!p.length){ acaoReceita(c); return; }
   var x = p[0], n = p.length === 1 ? preenche([['razao', x.razao_social], ['fantasia', x.nome_fantasia], ['endereco', cnesEnd(x)], ['cnes', x.cnes]].concat(cnesLic(x))) : preenche([['razao', x.razao_social]]);
   acaoReceita(c, 'Sem AFE/AE na Anvisa.' + cnesFrase(p), n); }); }
 function acaoCnesCodigo(k){ acaoMsg = {t: 'Consultando o CNES ' + k + '…'}; redesenha();
  cnesCodigo(k).then(function(p){ if(!p.length){ acaoMsg = {t: 'CNES ' + k + ' não encontrado na base (só estabelecimentos do município de São Paulo). Confira o número ou digite o CNPJ.', tipo: 'aviso'}; redesenha(); return; }
   var x = p[0], n = preenche([['cnpj', x.cnpj ? x.cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : ''], ['razao', x.razao_social], ['fantasia', x.nome_fantasia], ['endereco', cnesEnd(x)]].concat(cnesLic(x)));
   acaoMsg = {t: 'CNES (Ministério da Saúde): ' + (x.nome_fantasia || x.razao_social) + '.' + cnesFrase(p) + ' ' + (n ? n + ' campo(s) preenchido(s); confira.' : 'Os campos já estavam preenchidos; nada foi alterado.'), tipo: n ? 'ok' : ''}; redesenha(); }); }
 /* sem AFE/AE na Anvisa: dados públicos do CNPJ na Receita Federal (BrasilAPI) — razão social,
    fantasia, endereço, sócio administrador e atividade principal (CNAE) */
 function receita(c){ return fetch('https://brasilapi.com.br/api/cnpj/v1/' + c, {cache: 'no-store'}).then(function(r){ if(r.status === 404) return null; if(!r.ok) throw Error('HTTP ' + r.status); return r.json(); }).then(function(x){ if(!x || !x.razao_social) return null;
   var log = [x.descricao_tipo_de_logradouro, x.logradouro].filter(Boolean).join(' '), end = [[log, x.numero].filter(Boolean).join(', '), x.complemento, x.bairro, x.municipio && (x.municipio + (x.uf ? '/' + x.uf : '')), x.cep && 'CEP ' + String(x.cep).replace(/\D/g, '').replace(/^(\d{5})(\d{3})$/, '$1-$2')].filter(Boolean).join(', ');
   var adm = (x.qsa || []).filter(function(q){ return /administrador/i.test(q.qualificacao_socio || ''); })[0] || (x.qsa || [])[0];
   return {razao: x.razao_social, fantasia: x.nome_fantasia, endereco: end, rl: adm && adm.nome_socio, atividade: x.cnae_fiscal ? String(x.cnae_fiscal).replace(/^(\d{4})(\d)(\d{2})$/, '$1-$2/$3') + (x.cnae_fiscal_descricao ? ' — ' + x.cnae_fiscal_descricao : '') : '', situacao: x.descricao_situacao_cadastral}; }); }
 window.__uvsReceitaCnpj = receita;
 function acaoReceita(c, pre, n0){ n0 = n0 || 0; acaoMsg = {t: (pre ? pre + ' ' : 'Sem AFE/AE na Anvisa. ') + 'Consultando os dados públicos do CNPJ na Receita Federal…'}; redesenha();
  var fim = function(n){ return ' ' + (n ? n + ' campo(s) preenchido(s); confira.' : 'Os campos já estavam preenchidos; nada foi alterado.'); };
  receita(c).then(function(x){ if(!x){ acaoMsg = pre ? {t: pre + fim(n0), tipo: n0 ? 'ok' : ''} : {t: 'CNPJ sem AFE/AE na Anvisa, sem cadastro no CNES e não encontrado na Receita Federal. Confira o número; os dados podem ser digitados.', tipo: 'aviso'}; redesenha(); return; }
   var n = n0 + preenche([['razao', x.razao], ['fantasia', x.fantasia], ['endereco', x.endereco], ['rl', x.rl], ['atividade', x.atividade]]);
   acaoMsg = {t: (pre ? pre + ' ' : 'Sem AFE/AE na Anvisa. ') + 'Receita Federal (dados públicos do CNPJ, via BrasilAPI): ' + x.razao + (x.situacao ? ' — situação ' + String(x.situacao).toLowerCase() : '') + (x.atividade ? '; atividade principal ' + x.atividade : '') + '.' + fim(n), tipo: n ? 'ok' : ''}; redesenha(); },
   function(){ acaoMsg = pre ? {t: pre + fim(n0), tipo: n0 ? 'ok' : ''} : {t: 'CNPJ sem AFE/AE na Anvisa, e a Receita Federal não respondeu agora (sem internet?). Os dados podem ser digitados.', tipo: 'aviso'}; redesenha(); }); }
 function acaoCrt(){ if(!window.OcrPadrao){ acaoMsg = {t: 'Leitor de documentos indisponível neste roteiro.', tipo: 'aviso'}; redesenha(); return; }
  OcrPadrao.ler('certidao_regularidade_crf', {titulo: 'Ler Certidão de Regularidade Técnica — CRF', onApply: function(v, info){
   var rt = [v.responsavel_tecnico, v.numero_conselho_responsavel_tecnico && 'CRF ' + v.numero_conselho_responsavel_tecnico].filter(Boolean).join(' — ');
   var sub = [v.responsavel_tecnico_substituto, v.numero_conselho_responsavel_tecnico_substituto && 'CRF ' + v.numero_conselho_responsavel_tecnico_substituto].filter(Boolean).join(' — ');
   var crt = [v.numero_certidao && 'nº ' + v.numero_certidao, v.data_emissao && 'emitida em ' + v.data_emissao, v.ramo_atividade].filter(Boolean).join(', ');
   var n = preenche([['razao', v.razao_social], ['cnpj', v.cnpj && mascaraCnpj(v.cnpj)], ['rt', rt], ['rt_subst', sub], ['crt', crt], ['horario', v.rotina]]);
   acaoMsg = {t: 'Certidão do CRF lida: ' + (n ? n + ' campo(s) preenchido(s); confira.' : 'os campos já estavam preenchidos; nada foi alterado.'), tipo: n ? 'ok' : ''}; redesenha(); }}); }
 /* q.naSe {campo, igual}: ao escolher o valor no campo, a pergunta sem resposta passa a “Não se aplica” */
 /* condição {campo, igual} ou {campo, em: [valores]} */
 function bateCond(c){ if(c.todos || c.algum) return cond(c); var v = st.meta[c.campo]; return c.em ? c.em.indexOf(v) >= 0 : v === c.igual; }
 function naAuto(){ ORDEM.forEach(function(id){ var q = PERG[id], c = q.naSe; if(!c) return; var bate = bateCond(c);
   if(bate && !st.r[id]){ st.r[id] = 'na'; st.auto[id] = 1; }
   /* perfil desfeito: sai o “Não se aplica” que o próprio perfil pôs */
   else if(!bate && st.auto[id] && st.r[id] === 'na'){ delete st.r[id]; delete st.auto[id]; } }); }
 /* item em que o perfil exclui todas as verificações: o motivo (frase do “Não se aplica” e o campo do perfil) */
 function naItem(it){ var ps = perguntasDe(it); if(!ps.length || !ps.every(function(q){ return q.naSe && bateCond(q.naSe); })) return '';
  var q = ps[0], c = campoPorId(q.naSe.campo), v = st.meta[q.naSe.campo], op = c && (c.opcoes || []).filter(function(o){ return o[0] === v; })[0];
  return (typeof q.na === 'string' ? q.na + ' ' : '') + (c ? 'Perfil: ' + c.rotulo.replace(/\?$/, '') + ' — ' + (op ? op[1] : v) + '. ' : '') + 'As verificações deste item estão como “Não se aplica”; para reabrir, altere o perfil ou uma resposta.'; }
 function desenhaItem(s, it, el){
  var ps = perguntasDe(it), h = it.descricao ? '<p class="pu-desc">' + esc(it.descricao) + '</p>' : (s.descricao ? '<p class="pu-desc">' + esc(s.descricao) + '</p>' : '');
  if(it.orient && it.orient.length) h += '<details class="pu-mais rs-orient"><summary>📘 Orientação técnica</summary><div><ul>' + it.orient.map(function(o){ return '<li>' + esc(o.t) + (o.f ? ' <small class="rs-fonte">Fonte: ' + esc(o.f) + '</small>' : '') + '</li>'; }).join('') + '</ul></div></details>';
  if(it.consulta) h += consultaHtml(it.consulta);
  /* item com campo de CNPJ e sem ações próprias: busca do estabelecimento na base da Anvisa (D.buscaCnpj === false desliga) */
  var acoes = it.acoes || ((it.campos || []).some(function(c){ return c.tipo === 'cnpj'; }) && D.buscaCnpj !== false ? [{id: 'anvisa_cnpj', rotulo: 'Buscar dados pelo CNPJ (Anvisa, CNES e Receita)', pri: true}] : null);
  var acoesNota = it.acoesNota || (acoes && !it.acoes ? 'A busca usa primeiro a base de AFE/AE da Anvisa (a mesma da Central de Consultas), que só traz quem tem Autorização de Funcionamento; traz também o cadastro no CNES (Ministério da Saúde, município de São Paulo, declarado pelo próprio estabelecimento); sem AFE/AE, o CNES e os dados públicos do CNPJ na Receita Federal preenchem a identificação. Sem CNPJ, a busca usa o número do CNES. Só os campos vazios são preenchidos — confira antes de seguir.' : '');
  if(acoes && acoes.length) h += '<div class="pu-bloco rs-acoes"><div class="pu-acoes-item">' + acoes.map(function(a){ return '<button type="button" class="pu-btn' + (a.pri ? ' pu-btn-pri' : '') + '" data-rs-acao="' + esc(a.id) + '">' + esc(a.rotulo) + '</button>'; }).join('') + '</div>' + (acaoMsg ? '<p class="rs-eq-msg' + (acaoMsg.tipo ? ' rs-eq-' + acaoMsg.tipo : '') + '" role="status">' + esc(acaoMsg.t) + '</p>' : '') + (acoesNota ? '<p class="pu-q-ajuda">' + esc(acoesNota) + '</p>' : '') + '</div>';
  if(it.campos && it.campos.length) h += '<div class="pu-bloco"><div class="pu-campos rs-campos">' + it.campos.map(campoHtml).join('') + '</div></div>';
  var naI = naItem(it); if(naI) h = '<div class="pu-bloco rs-na-item"><b>Não se aplica a este estabelecimento</b><p>' + esc(naI) + '</p></div>' + h;
  h += ps.map(perguntaHtml).join('');
  if(!ps.length && !camposDe(it).length && !it.consulta) h += '<div class="pu-bloco pu-aviso"><p>' + esc(it.vazio || 'Nenhuma verificação se aplica a este item.') + '</p></div>';
  var todasNA = ps.length && ps.every(function(q){ return st.r[q.id] === 'na'; });
  if(ps.length) h += '<div class="pu-acoes-item">' + (ps.some(function(q){ return q.na || D.naSempre; }) ? '<button type="button" class="pu-btn" data-rs-item-na>' + (todasNA ? 'Reabrir o item (desfazer “Não se aplica”)' : 'O item todo não se aplica') + '</button>' : '') + (todasNA ? '' : '<button type="button" class="pu-btn" data-rs-lote="c">' + (D.respostas === 'simnao' ? 'Marcar pendentes como conformes' : 'Marcar pendentes como Cumpre') + '</button>') + '</div>';
  el.innerHTML = h; }
 function redesenha(){ var n = UvisPadrao.estado(), c = document.getElementById('pu-conteudo');
  if(n.aba === 'roteiro' && n.item && c){ var s = D.secoes.filter(function(x){ return x.id === n.secao; })[0], it = s && s.itens.filter(function(x){ return x.id === n.item; })[0]; if(it){ var y = window.scrollY; desenhaItem(s, it, c); window.scrollTo(0, y); } }
  UvisPadrao.atualiza(); }

 /* ---------- relatório (blocos → Word / prévia / texto) ---------- */
 function fmtData(v){ var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : (v || ''); }
 /* verificações aplicáveis (fora a identificação, seção 0) e o que foi respondido */
 function cobertura(){ var o = {total: 0, aval: 0, c: 0, nc: 0, na: 0};
  D.secoes.slice(1).forEach(function(s){ s.itens.forEach(function(it){ if(!itemVisivel(it)) return; perguntasDe(it).forEach(function(q){ o.total++; var r = st.r[q.id]; if(!r) return; o.aval++; if(r === 'c') o.c++; else if(r === 'nc') o.nc++; else if(r === 'na') o.na++; }); }); });
  o.pend = o.total - o.aval; return o; }
 function blocos(){ var B = [], R = D.relatorio, sec = 0, irr = [];
  B.push({t: 'title', x: R.titulo}, {t: 'sub', x: R.subtitulo});
  B.push({t: 'h1', x: (++sec) + ' IDENTIFICAÇÃO'});
  /* c.rel === false: campo só de perfil, fora do relatório. c.desc {valor: texto}: o perfil
     vira uma frase com o que o estabelecimento faz ou tem (só as respostas com texto);
     '{campo}' no texto puxa o desc de outro campo. Título da frase: D.perfilRotulo. */
  var descr = function(c){ var t = c.desc && c.desc[st.meta[c.id]]; return t ? t.replace(/\{(\w+)\}/g, function(m, k){ var o = campoPorId(k); return o && o.desc && o.desc[st.meta[k]] || ''; }) : ''; };
  var faz = [];
  D.secoes[0].itens.forEach(function(it){ (it.campos || []).forEach(function(c){ if(c.desc && c.rel !== false){ var t = descr(c); if(t) faz.push(t); return; } if(c.rel === false || (c.se && !cond(c.se))) return; var v = st.meta[c.id]; if(Array.isArray(v)) v = v.map(function(x){ var o = (c.opcoes || []).filter(function(p){ return p[0] === x; })[0]; return o ? o[1] : x; }).join(', '); if(c.tipo === 'select'){ var op = (c.opcoes || []).filter(function(o){ return o[0] === v; })[0]; if(op) v = op[1]; } if(c.tipo === 'date') v = fmtData(v); if(String(v || '').trim()) B.push({t: 'kv', k: c.rotulo.replace(/\?$/, ''), v: String(v).trim()}); }); });
  if(faz.length) B.push({t: 'kv', k: D.perfilRotulo || 'Atividades e estrutura', v: lista(faz)});
  /* sem a lista de legislação no início (pedido de 17/10/2026): cada irregularidade traz o seu fundamento */
  B.push({t: 'h1', x: (++sec) + ' OBJETIVO'}, {t: 'p', x: R.objetivo});
  /* cobertura (auditoria de 03/12/2026, P1-03): todo relatório diz quanto do roteiro foi avaliado;
     com verificação pendente, sai como minuta, e não como inspeção encerrada */
  var cob = cobertura();
  B.push({t: 'kv', k: 'Cobertura do roteiro', v: cob.aval + ' de ' + cob.total + ' verificações avaliadas (' + cob.c + ' conforme' + (cob.c === 1 ? '' : 's') + ', ' + cob.nc + ' não conforme' + (cob.nc === 1 ? '' : 's') + ', ' + cob.na + ' não aplicáve' + (cob.na === 1 ? 'l' : 'is') + '); ' + cob.pend + ' não avaliada' + (cob.pend === 1 ? '' : 's') + '.'});
  if(cob.pend) B.splice(2, 0, {t: 'p', x: 'MINUTA — ' + cob.pend + (cob.pend === 1 ? ' verificação aplicável não foi avaliada' : ' verificações aplicáveis não foram avaliadas') + '. Este documento não é o relatório final da inspeção.'});
  B.push({t: 'h1', x: (++sec) + ' VERIFICAÇÕES REALIZADAS'});
  var ns = 0;
  D.secoes.slice(1).forEach(function(s){ var partes = [];
   s.itens.forEach(function(it){ if(!itemVisivel(it)) return; var ps = perguntasDe(it).filter(function(q){ return st.r[q.id] && !(D.relSemNa && st.r[q.id] === 'na'); }), cps = [].concat.apply([], (it.campos || []).map(campoRel)); if(!ps.length && !cps.length) return;
    var psF = ps.filter(function(q){ return st.r[q.id] !== 'na' || typeof q.na === 'string'; }), fr = psF.map(frase);
    /* it.cJunta ('O estabelecimento dispõe de {}.') + q.cf (trecho): as conformidades do item saem numa frase só, em vez de
       uma frase por pergunta (“Há sanitário. Há sala…”); as demais (irregularidades, não se aplica) seguem com a frase própria */
    if(it.cJunta){ var jun = psF.filter(function(q){ return q.cf && st.r[q.id] === 'c' && !checksTxt(q); });
     if(jun.length > 1) fr = [it.cJunta.replace('{}', listaPV(jun.map(function(q){ return q.cf; })))].concat(jun.map(function(q){ return String(st.sit[q.id] || '').trim(); }).filter(Boolean).map(cap)).concat(psF.filter(function(q){ return jun.indexOf(q) < 0; }).map(frase)); }
    /* it.cTodos: todas as perguntas visíveis do item em “Atende” viram uma frase só, consolidada; as anotações seguem depois */
    var vis = perguntasDe(it);
    if(it.cTodos && vis.length > 1 && vis.every(function(q){ return st.r[q.id] === 'c' && !checksTxt(q); })) fr = [it.cTodos].concat(vis.map(function(q){ return String(st.sit[q.id] || '').trim(); }).filter(Boolean).map(cap));
    partes.push({t: 'h2', x: sec + '.' + (ns + 1) + '.' + (partes.filter(function(p){ return p.t === 'h2'; }).length + 1) + ' ' + it.titulo});
    cps.forEach(function(b){ partes.push(b); });
    if(fr.length) partes.push({t: 'p', x: fr.join(' ')});
    /* “Não se aplica” sem frase própria fica fora do texto corrido (diretriz de 20/10/2026): repetir a pergunta
       como frase poluía o relatório; o que explica o escopo é a frase do q.na. */
    ps.forEach(function(q){ if(st.r[q.id] === 'nc') irr.push({x: frase(q), r: q.r}); }); });
   if(partes.length){ ns++; B.push({t: 'h2', x: sec + '.' + ns + ' ' + s.titulo.toUpperCase()}); partes.forEach(function(p){ if(p.t === 'h2') p.x = p.x.replace(/^\d+\.\d+\.\d+/, function(m){ return m.split('.')[0] + '.' + ns + '.' + m.split('.')[2]; }); B.push(p); }); } });
  if(!ns) B.push({t: 'p', x: 'Nenhuma verificação foi registrada.'});
  ambIrr().forEach(function(a){ irr.push({x: ambFrase(a), r: a.refs}); });
  B.push({t: 'h1', x: (++sec) + ' IRREGULARIDADES OBSERVADAS'});
  if(irr.length) irr.forEach(function(q, i){ var f = fundamento(comLei(q.r)); B.push({t: 'num', n: i + 1, x: q.x + (f ? ' Fundamento: ' + f + '.' : '')}); });
  else B.push({t: 'p', x: 'Não foram registradas irregularidades nesta inspeção.'});
  var sel = D.infracoes.filter(function(i){ return st.inf[i.id] && infVisivel(i); });
  if(sel.length){ B.push({t: 'h1', x: (++sec) + ' ENQUADRAMENTO DAS INFRAÇÕES SANITÁRIAS'}); B.push({t: 'table', head: ['Nº', 'Infração sanitária', 'Dispositivos infringidos'], widths: [600, 4700, 4000], rows: sel.map(function(i, k){ return [String(k + 1), descInf(i), fundInf(i)]; })}); }
  /* sem nenhuma verificação, irregularidade ou infração registrada, a conclusão padrão (“foi avaliado conforme os itens
     acima”) não cabe: o relatório é um rascunho (auditoria de 14/11/2026, E04). A conclusão escrita pela equipe prevalece. */
  var vazio = !ns && !irr.length && !sel.length;
  B.push({t: 'h1', x: (++sec) + ' CONCLUSÃO'}, {t: 'p', x: String(st.concl || '').trim() || (vazio ? 'Nenhuma verificação foi registrada: este relatório é um rascunho e não permite concluir sobre as condições sanitárias do estabelecimento.' : R.conclusao)});
  if(st.meta.equipe) B.push({t: 'kv', k: 'Equipe de inspeção', v: st.meta.equipe});
  B.push({t: 'sign'});
  return B; }
 function blocosHtml(B){ return B.map(function(b){
  if(b.t === 'title') return '<h2 class="rs-r-tit">' + esc(b.x) + '</h2>'; if(b.t === 'sub') return '<p class="rs-r-sub">' + esc(b.x) + '</p>';
  if(b.t === 'h1') return '<h3 class="rs-r-h1">' + esc(b.x) + '</h3>'; if(b.t === 'h2') return '<h4 class="rs-r-h2">' + esc(b.x) + '</h4>';
  if(b.t === 'kv') return '<p><b>' + esc(b.k) + ':</b> ' + esc(b.v) + '</p>'; if(b.t === 'num') return '<p class="rs-r-num"><b>' + esc(b.n) + (b.n === '•' ? '' : '.') + '</b> ' + esc(b.x) + '</p>';
  if(b.t === 'small') return '<p class="rs-r-small">' + esc(b.x) + '</p>';
  if(b.t === 'table') return '<div class="rs-r-tab"><table><thead><tr>' + b.head.map(function(h){ return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + b.rows.map(function(r){ return '<tr>' + r.map(function(c){ return '<td>' + esc(c).replace(/\n/g, '<br>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  if(b.t === 'sign') return '<p class="rs-r-small">Local, data e assinaturas da autoridade sanitária e do responsável pelo estabelecimento.</p>';
  return '<p>' + esc(b.x) + '</p>'; }).join(''); }
 function blocosTexto(B){ var L = []; B.forEach(function(b){
  if(b.t === 'title') L.push(b.x, ''); else if(b.t === 'sub') L.push(b.x, ''); else if(b.t === 'h1') L.push('', b.x, ''); else if(b.t === 'h2') L.push('', b.x, '');
  else if(b.t === 'kv') L.push(b.k + ': ' + b.v); else if(b.t === 'num') L.push(b.n + (b.n === '•' ? ' ' : '. ') + b.x); else if(b.t === 'table'){ L.push(b.head.join(' | ')); b.rows.forEach(function(r){ L.push(r.map(function(c){ return String(c).replace(/\n/g, '; '); }).join(' | ')); }); L.push(''); }
  else if(b.t === 'sign') L.push('', 'Local e data: ______________________________', '', '________________________________', 'Autoridade sanitária', '', '________________________________', 'Responsável pelo estabelecimento');
  else L.push(b.x, ''); }); return L.join('\n').replace(/\n{3,}/g, '\n\n').trim(); }

 /* docx mínimo (mesma estrutura do relatório da odontologia) */
 var xe = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]; }); };
 function wRun(t, o){ o = o || {}; var pr = (o.bold ? '<w:b/>' : '') + (o.italic ? '<w:i/>' : ''); return String(t == null ? '' : t).split('\n').map(function(p, i){ return '<w:r>' + (pr ? '<w:rPr>' + pr + '</w:rPr>' : '') + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + xe(p) + '</w:t></w:r>'; }).join(''); }
 function wP(t, s, o){ return '<w:p><w:pPr><w:pStyle w:val="' + (s || 'Body') + '"/></w:pPr>' + wRun(t, o) + '</w:p>'; }
 function wMix(ps, s){ return '<w:p><w:pPr><w:pStyle w:val="' + (s || 'Body') + '"/></w:pPr>' + ps.map(function(p){ return wRun(p.text, p); }).join('') + '</w:p>'; }
 function wCell(c, w, sh){ return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (sh ? '<w:shd w:val="clear" w:fill="' + sh + '"/>' : '') + '</w:tcPr>' + c + '</w:tc>'; }
 function wTable(head, rows, widths, semBorda){ var total = widths.reduce(function(a, b){ return a + b; }, 0), c1 = PB ? '000000' : 'BFCBD2', c2 = PB ? '000000' : 'D6DEE3', bd = semBorda ? '<w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/>' : '<w:top w:val="single" w:sz="4" w:color="' + c1 + '"/><w:left w:val="single" w:sz="4" w:color="' + c1 + '"/><w:bottom w:val="single" w:sz="4" w:color="' + c1 + '"/><w:right w:val="single" w:sz="4" w:color="' + c1 + '"/><w:insideH w:val="single" w:sz="4" w:color="' + c2 + '"/><w:insideV w:val="single" w:sz="4" w:color="' + c2 + '"/>';
  return '<w:tbl><w:tblPr><w:tblW w:w="' + total + '" w:type="dxa"/><w:tblBorders>' + bd + '</w:tblBorders><w:tblCellMar><w:top w:w="70" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + widths.map(function(w){ return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>'
   + (head ? '<w:tr><w:trPr><w:tblHeader/></w:trPr>' + head.map(function(h, j){ return wCell(wP(h, 'CellHead', {bold: true}), widths[j], PB ? '' : 'E3ECF1'); }).join('') + '</w:tr>' : '')
   + rows.map(function(r){ return '<w:tr>' + r.map(function(c, j){ return wCell(wP(c, 'Cell'), widths[j]); }).join('') + '</w:tr>'; }).join('') + '</w:tbl>' + wP('', 'Gap'); }
 function toXml(B){ return B.map(function(b){
  if(b.t === 'title') return wP(b.x, 'Title'); if(b.t === 'sub') return wP(b.x, 'Subtitle'); if(b.t === 'h1') return wP(b.x, 'Heading1'); if(b.t === 'h2') return wP(b.x, 'Heading2');
  if(b.t === 'kv') return wMix([{text: b.k + ': ', bold: true}, {text: b.v}]); if(b.t === 'num') return wMix([{text: b.n + (b.n === '•' ? ' ' : '. '), bold: true}, {text: b.x}], 'Item');
  if(b.t === 'small') return wP(b.x, 'Small'); if(b.t === 'table') return wTable(b.head, b.rows, b.widths);
  if(b.t === 'sign') return wP('Local e data: ______________________________________________') + wP('', 'Gap') + wTable(null, [['\n________________________________________\nAutoridade sanitária', '\n________________________________________\nResponsável pelo estabelecimento']], [4650, 4650], true);
  return wP(b.x); }).join(''); }
 var PB = D.estilo === 'pb', COR = PB ? '000000' : String(D.cor || '#1E5A8A').replace('#', '').toUpperCase();
 var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>'
  + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Body"><w:name w:val="Body"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="both"/></w:pPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Item"><w:name w:val="Item"/><w:basedOn w:val="Body"/><w:pPr><w:spacing w:after="60"/><w:ind w:left="340" w:hanging="260"/></w:pPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="60"/><w:jc w:val="center"/></w:pPr><w:rPr><w:b/><w:color w:val="' + COR + '"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="240"/><w:jc w:val="center"/></w:pPr><w:rPr><w:color w:val="' + (PB ? '000000' : '4A5A64') + '"/><w:sz w:val="20"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Body"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="300" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="' + (PB ? '000000' : '1B262D') + '"/><w:sz w:val="23"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Body"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:color w:val="' + COR + '"/><w:sz w:val="22"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Small"><w:name w:val="Small"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="120"/></w:pPr><w:rPr>' + (PB ? '' : '<w:i/>') + '<w:color w:val="' + (PB ? '000000' : '5A6A72') + '"/><w:sz w:val="' + (PB ? '22' : '19') + '"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Cell"><w:name w:val="Cell"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="0"/></w:pPr><w:rPr><w:sz w:val="18"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="CellHead"><w:name w:val="Cell Head"/><w:basedOn w:val="Cell"/><w:rPr><w:b/><w:sz w:val="18"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Gap"><w:name w:val="Gap"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="0" w:line="120" w:lineRule="auto"/></w:pPr></w:style></w:styles>';
 function docx(B, titulo){ var z = new JSZip(), X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  z.file('[Content_Types].xml', X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>');
  z.folder('_rels').file('.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
  z.folder('word').file('document.xml', X + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + toXml(B) + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1418" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>').file('styles.xml', STYLES)
   .folder('_rels').file('document.xml.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
  var agora = new Date().toISOString();
  z.folder('docProps').file('core.xml', X + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + xe(titulo) + '</dc:title><dc:creator>Vigilância Sanitária</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + agora + '</dcterms:created></cp:coreProperties>');
  return z.generateAsync({type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE'}); }
 function nomeArq(ext){ var b = String(st.meta.fantasia || st.meta.razao || 'inspecao').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'inspecao'; return 'Relatorio_' + D.tituloCurto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_') + '_' + b + '_' + new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10) + '.' + ext; }
 function baixa(blob, nome){ var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 2000); }

 /* ---------- abas Infrações e Relatório ---------- */
 /* D.constatacao: a infração marcada abre o campo “Constatação”; preenchido, ele descreve a infração no enquadramento */
 function notaInf(i){ return D.constatacao ? String((st.infNota || {})[i.id] || '').trim() : ''; }
 /* i.fund: capitulação já redigida no catálogo (“art. 63 da Lei 13.725/2004 c/c art. 39 da RDC 63/2011”) */
 /* i.fundSe [[condição, capitulação]]: a capitulação que vale para o perfil (a primeira condição que bate) */
 function fundInf(i){ var a = (i.fundSe || []).filter(function(x){ return cond(x[0]); })[0]; return a ? a[1] : (i.fund || fundamento(comLei(i.r))); }
 /* D.avisoInf [{se, t}]: aviso no alto da aba Infrações enquanto a condição vale (ex.: perfil ainda sem a resposta que define a capitulação) */
 function avisoInf(){ return (D.avisoInf || []).filter(function(a){ return cond(a.se); }).map(function(a){ return '<div class="pu-bloco pu-aviso rs-aviso-inf"><p>' + esc(a.t) + '</p></div>'; }).join(''); }
 function descInf(i){ var n = notaInf(i); return n ? n.charAt(0).toUpperCase() + n.slice(1) + (/[.!?]$/.test(n) ? '' : '.') : i.texto; }
 function abaInfracoes(el){ var sug = sugeridas(), grupos = [], INFS = D.infracoes.filter(infVisivel);
  INFS.forEach(function(i){ if(grupos.indexOf(i.grupo) < 0) grupos.push(i.grupo); });
  var nsug = Object.keys(sug).filter(function(k){ return !st.inf[k]; }).length;
  el.innerHTML = avisoInf() + '<div class="pu-bloco"><h3>Enquadramento das infrações</h3><p>Marque as infrações que serão enquadradas. As sugeridas vêm dos itens marcados como “Não cumpre”. O enquadramento sai no relatório, em tabela própria.</p>'
   + (nsug ? '<div class="pu-acoes-item"><button type="button" class="pu-btn pu-btn-pri" data-rs-sugeridas>Marcar as ' + nsug + ' sugeridas</button></div>' : '') + '</div>'
   + grupos.map(function(g){ return '<div class="pu-bloco rs-inf-grupo"><h3>' + esc(g) + '</h3>' + INFS.filter(function(i){ return i.grupo === g; }).map(function(i){
     return '<label class="rs-inf' + (sug[i.id] ? ' rs-sug' : '') + '"><input type="checkbox" data-rs-inf="' + esc(i.id) + '"' + (st.inf[i.id] ? ' checked' : '') + '><span><b>' + esc(i.texto) + '</b><small>' + esc(fundInf(i)) + '</small>'
      + (sug[i.id] ? '<em>Sugerida — itens ' + esc(sug[i.id].join(', ')) + ' não cumpridos</em>' : '') + '</span></label>'
      + (D.constatacao && st.inf[i.id] ? '<label class="pu-campo rs-campo rs-largo rs-inf-nota"><span>Constatação <small>(o fato encontrado; descreve a infração no relatório)</small></span><textarea data-rs-inf-nota="' + esc(i.id) + '" rows="2" placeholder="Ex.: produto X, lote Y, vencido em 08/2026, na sala 2.">' + esc((st.infNota || {})[i.id] || '') + '</textarea></label>' : ''); }).join('') + '</div>'; }).join(''); }
 function abaRelatorio(el){ var tot = ORDEM.filter(function(id){ return visivel(PERG[id]); }), resp = tot.filter(function(id){ return st.r[id]; }).length, ninf = D.infracoes.filter(function(i){ return st.inf[i.id] && infVisivel(i); }).length;
  el.innerHTML = '<div class="pu-bloco"><h3>Resumo</h3><div class="pu-campos"><div class="pu-campo">Respondidas<b>' + resp + ' de ' + tot.length + '</b></div><div class="pu-campo">' + (D.respostas === 'simnao' ? 'Irregulares' : 'Não cumpre') + '<b>' + nNC() + '</b></div><div class="pu-campo">Pendentes<b>' + (tot.length - resp) + '</b></div><div class="pu-campo">Infrações enquadradas<b>' + ninf + '</b></div></div>'
   + '<label class="pu-campo rs-largo"><span>Conclusão (se vazio, sai o texto padrão)</span><textarea data-rs-concl rows="4" placeholder="' + esc(D.relatorio.conclusao) + '">' + esc(st.concl || '') + '</textarea></label>'
   + '<div class="pu-acoes-item"><button type="button" class="pu-btn pu-btn-pri" data-rs-word>' + (D.pop011 ? 'Baixar relatório (Anexo I) em Word' : 'Baixar relatório em Word') + '</button><button type="button" class="pu-btn" data-rs-copia>Copiar texto</button>' + (resp < tot.length ? '<button type="button" class="pu-btn" data-rs-pendente>Ir à próxima pendente</button>' : '') + '</div>'
   + '<p class="pu-q-ajuda">As fotos saem à parte, em PDF, no botão Fotos do cabeçalho.</p></div>'
   + '<div class="pu-bloco rs-relatorio' + (PB ? ' rs-pb' : '') + '"><h3>Prévia do relatório</h3>' + (D.pop011 && window.RsPop011 ? '' : blocosHtml(blocos())) + '</div>';
  /* D.pop011: documentos nos modelos do POP-O-SNVS-011 (roteiro-simples/pop011.js). O relatório é o
     Anexo I (pedido de 23/11/2026): o botão principal, o texto copiado e a prévia saem dele. */
  if(D.pop011 && window.RsPop011){ window.RsPop011.painel(el, {D: D, st: function(){ return st; }, salva: salva, visivel: visivel, ORDEM: ORDEM, PERG: PERG, ONDE: ONDE, frase: frase, fundamento: fundamento, esc: esc, fmtData: fmtData, baixa: baixa});
   var pv = el.querySelector('.rs-relatorio'); if(pv) pv.insertAdjacentHTML('beforeend', '<div class="rs-p11-previa" style="white-space:pre-wrap">' + esc(window.RsPop011.texto('I').replace(/^\s+/, '')) + '</div>'); } }

 /* ---------- fotos ---------- */
 /* Várias fotos por verificação (23/11/2026): a primeira fica em st.fotos[id] (como antes); as
    seguintes em st.fotos[id + '#2'], '#3'… */
 function fotosDe(base){ var o = st.fotos[base] ? [base] : [], pre = base + '#';
  Object.keys(st.fotos).filter(function(k){ return k.indexOf(pre) === 0 && st.fotos[k]; }).sort(function(a, b){ return +a.slice(pre.length) - +b.slice(pre.length); }).forEach(function(k){ o.push(k); }); return o; }
 function fotoLivre(base){ if(!st.fotos[base]) return base; for(var n = 2; ; n++) if(!st.fotos[base + '#' + n]) return base + '#' + n; }
 function fotoBase(k){ return String(k).split('#')[0]; }
 function fotosApaga(base){ fotosDe(base).forEach(function(k){ delete st.fotos[k]; }); }
 function fotosHtml(base, nome){ var L = fotosDe(base);
  return '<div class="pu-foto-acoes"><button type="button" class="pu-btn" data-rs-foto="' + esc(base) + '">📷 ' + (L.length ? 'Adicionar outra foto' : (nome ? 'Foto do ' + nome : 'Tirar ou anexar foto')) + '</button></div>'
   + L.map(function(k, i){ return '<figure class="rs-foto-item"><img class="rs-foto" alt="Foto ' + (i + 1) + (nome ? ' do ' + esc(nome) : ' vinculada à verificação') + '" src="' + esc(st.fotos[k]) + '"><figcaption>' + (L.length > 1 ? 'Foto ' + (i + 1) + ' ' : '') + '<button type="button" class="pu-btn" data-rs-sem-foto="' + esc(k) + '">Remover' + (L.length > 1 ? '' : ' foto') + '</button></figcaption></figure>'; }).join(''); }
 function foto(base){ var id = fotoLivre(base); var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none'; document.body.appendChild(inp);
  inp.onchange = function(){ var f = inp.files && inp.files[0]; inp.remove(); if(!f) return; var r = new FileReader();
   r.onload = function(){ var grava = function(url){ var ant = st.fotos[id]; st.fotos[id] = url; fotoAberta = fotoBase(id); try { localStorage.setItem(STORE, JSON.stringify(st)); } catch(e){ if(ant) st.fotos[id] = ant; else delete st.fotos[id]; aviso('Sem espaço para a foto neste aparelho. Remova fotos antigas ou exporte as Salvas.'); } redesenha(); };
    if(window.__uvsReduzFoto) window.__uvsReduzFoto(r.result, grava); else grava(r.result); };
   r.readAsDataURL(f); };
  inp.click(); }
 window.__uvsFotosMeta = function(){ return {estab: st.meta.fantasia || st.meta.razao || '', data: st.meta.data || ''}; };
 /* aba Infrações → documentos (infracoes-saida.js): as infrações marcadas, com a constatação e os dispositivos do relatório */
 window.__uvsInfracoes = function(){ return {roteiro: D.titulo, meta: st.meta, itens: D.infracoes.filter(function(i){ return st.inf[i.id] && infVisivel(i); }).map(function(i){ return {grupo: i.grupo, texto: i.texto, constatacao: notaInf(i), fundamento: fundInf(i)}; })}; };
 window.__uvsFotosItens = function(){ var out = []; ORDEM.forEach(function(id){ var o = ONDE[id], L = fotosDe(id); L.forEach(function(k, i){ out.push({src: st.fotos[k], legenda: o.s.titulo + ' — ' + o.it.titulo + ' — ' + numero(id) + ' ' + PERG[id].t + (L.length > 1 ? ' (foto ' + (i + 1) + ')' : '')}); }); });
  Object.keys(CAMPO).forEach(function(id){ if(CAMPO[id].tipo !== 'ambientes') return; ambLista(id).forEach(function(a, i){ var L = fotosDe('amb:' + id + ':' + i); L.forEach(function(k, j){ out.push({src: st.fotos[k], legenda: CAMPO[id].rotulo + ' — ' + ambNome(a, i, CAMPO[id]) + (L.length > 1 ? ' (foto ' + (j + 1) + ')' : '')}); }); }); }); return out; };
 if(window.UvsFotosPDF && window.UvsFotosPDF.adaptadores) window.UvsFotosPDF.adaptadores[D.app] = {titulo: 'Relatório fotográfico — ' + D.titulo, meta: window.__uvsFotosMeta, fotos: function(){ return Promise.resolve(window.__uvsFotosItens()); }};

 /* ---------- eventos ---------- */
 /* CNPJ numérico ou alfanumérico (Receita Federal, desde julho de 2026): letras maiúsculas e dígitos, sem perder caractere */
 function cnpjId(v){ return String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14); }
 function mascaraCnpj(v){ var d = cnpjId(v); return d.slice(0, 2) + (d.length > 2 ? '.' + d.slice(2, 5) : '') + (d.length > 5 ? '.' + d.slice(5, 8) : '') + (d.length > 8 ? '/' + d.slice(8, 12) : '') + (d.length > 12 ? '-' + d.slice(12) : ''); }
 document.addEventListener('click', function(e){ var b;
  if((b = e.target.closest('[data-legal]'))){ e.preventDefault(); abreLegal(b.dataset.legal); return; }
  if((b = e.target.closest('[data-rs-r]'))){ var p = b.dataset.rsR.split('|'); st.r[p[0]] = st.r[p[0]] === p[1] ? '' : p[1]; if(!st.r[p[0]]) delete st.r[p[0]]; delete st.auto[p[0]]; sincPontos(PERG[p[0]]); salva(); redesenha(); return; }
  if((b = e.target.closest('[data-rs-pt]'))){ var pp = b.dataset.rsPt.split('|'), qq = PERG[pp[0]], mm = st.pt[pp[0]] = Object.assign({}, st.pt[pp[0]]); if(mm[pp[1]] === pp[2]) delete mm[pp[1]]; else mm[pp[1]] = pp[2]; autoPontos(qq); salva(); redesenha(); return; }
  if((b = e.target.closest('[data-rs-item-na]'))){ var ni = UvisPadrao.estado(), si = D.secoes.filter(function(x){ return x.id === ni.secao; })[0], ii = si && si.itens.filter(function(x){ return x.id === ni.item; })[0];
   if(ii){ var pi = perguntasDe(ii), reabre = pi.every(function(q){ return st.r[q.id] === 'na'; }); pi.forEach(function(q){ if(reabre){ delete st.r[q.id]; delete st.auto[q.id]; } else st.r[q.id] = 'na'; sincPontos(q); }); } salva(); redesenha(); return; }
  if((b = e.target.closest('[data-rs-amb-chip]'))){ var pc = b.dataset.rsAmbChip.split('|'), Lc = ambLista(pc[0]), ic = Lc.map(function(a){ return String(a.nome || '').trim(); }).indexOf(pc[1]);
   if(ic >= 0){ if(ambTemDados(pc[0], ic) && !confirm('O ambiente “' + pc[1] + '” tem irregularidades, anotação ou foto. Remover do estabelecimento?')) return; ambRemove(pc[0], ic); }
   else { st.meta[pc[0]] = Lc.concat([{nome: pc[1], tipo: pc[2] || 'geral', m: {}}]); }
   salva(); redesenha(); return; }
  if((b = e.target.closest('[data-rs-amb-add]'))){ var La2 = ambLista(b.dataset.rsAmbAdd).concat([{nome: '', tipo: 'geral', m: {}}]); st.meta[b.dataset.rsAmbAdd] = La2; ambAberto[b.dataset.rsAmbAdd + '|' + (La2.length - 1)] = true; salva(); redesenha(); return; }
  if((b = e.target.closest('[data-rs-amb-del]'))){ var pd2 = b.dataset.rsAmbDel.split('|'), Ld2 = ambLista(pd2[0]); var Cd2 = CAMPO[pd2[0]] || {}; if(!confirm('Remover o ' + (Cd2.termo || 'ambiente') + ' “' + ambNome(Ld2[+pd2[1]] || {}, +pd2[1], Cd2) + '”?')) return; ambRemove(pd2[0], +pd2[1]); salva(); redesenha(); return; }
  if((b = e.target.closest('[data-rs-lote]'))){ var n = UvisPadrao.estado(), s = D.secoes.filter(function(x){ return x.id === n.secao; })[0], it = s && s.itens.filter(function(x){ return x.id === n.item; })[0];
   if(it) perguntasDe(it).forEach(function(q){ if(!st.r[q.id] && (b.dataset.rsLote === 'c' || q.na || D.naSempre)){ st.r[q.id] = b.dataset.rsLote; sincPontos(q); } }); salva(); redesenha(); return; }
  if((b = e.target.closest('[data-rs-acao]'))){ if(b.dataset.rsAcao === 'anvisa_cnpj') acaoAnvisa(); else if(b.dataset.rsAcao === 'ocr_crt') acaoCrt(); return; }
  if((b = e.target.closest('[data-rs-eq-buscar]'))){ eqBuscar(b.dataset.rsEqBuscar); return; }
  if((b = e.target.closest('[data-rs-eq-add]'))){ var La = eqLista(b.dataset.rsEqAdd).slice(); if(!La.length) La.push({}); La.push({}); st.meta[b.dataset.rsEqAdd] = La; salva(); redesenha(); return; }
  if((b = e.target.closest('[data-rs-eq-del]'))){ var pd = b.dataset.rsEqDel.split('|'), Ld = eqLista(pd[0]).slice(); Ld.splice(+pd[1], 1); st.meta[pd[0]] = Ld; eqMsg = {}; salva(); redesenha(); return; }
  if((b = e.target.closest('[data-rs-foto]'))){ foto(b.dataset.rsFoto); return; }
  if((b = e.target.closest('[data-rs-sem-foto]'))){ var kf = b.dataset.rsSemFoto, bf = fotoBase(kf), Lf = fotosDe(bf), pf = Lf.indexOf(kf);
   /* as fotos seguintes sobem uma posição: a primeira continua em st.fotos[base] */
   if(pf >= 0){ for(var j = pf; j < Lf.length - 1; j++) st.fotos[Lf[j]] = st.fotos[Lf[j + 1]]; delete st.fotos[Lf[Lf.length - 1]]; } else delete st.fotos[kf];
   fotoAberta = bf; salva(); redesenha(); return; }
  if((b = e.target.closest('[data-rs-sugeridas]'))){ Object.keys(sugeridas()).forEach(function(k){ st.inf[k] = true; }); salva(); abaInfracoes(document.getElementById('pu-aba')); UvisPadrao.atualiza(); return; }
  if((b = e.target.closest('[data-rs-word]')) && D.pop011 && window.RsPop011){ b.disabled = true; Promise.resolve(window.RsPop011.emite('I')).then(function(){ b.disabled = false; }, function(){ b.disabled = false; aviso('Não foi possível gerar o Word.'); }); return; }
  if((b = e.target.closest('[data-rs-word]'))){ b.disabled = true; docx(blocos(), D.relatorio.titulo + ' — ' + D.titulo).then(function(blob){ baixa(blob, nomeArq('docx')); aviso('Relatório em Word gerado.'); }, function(){ aviso('Não foi possível gerar o Word.'); }).then(function(){ b.disabled = false; }); return; }
  if((b = e.target.closest('[data-rs-copia]'))){ var t = D.pop011 && window.RsPop011 ? window.RsPop011.texto('I') : blocosTexto(blocos()); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){ aviso('Texto do relatório copiado.'); }, function(){ var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); aviso('Texto do relatório copiado.'); } catch(x){} ta.remove(); }); return; }
  if((b = e.target.closest('[data-rs-pendente]'))){ var id = ORDEM.filter(function(k){ return visivel(PERG[k]) && !st.r[k]; })[0]; if(id) UvisPadrao.vai({aba: 'roteiro', secao: ONDE[id].s.id, item: ONDE[id].it.id}); return; }
 });
 document.addEventListener('keydown', function(e){ var t = e.target; if(e.key === 'Enter' && t && t.matches && t.matches('[data-rs-eq$="|busca"]')){ e.preventDefault(); var q = t.dataset.rsEq.split('|'); eqBuscar(q[0] + '|' + q[1]); } });
 document.addEventListener('toggle', function(e){ var d = e.target; if(d && d.matches && d.matches('[data-rs-previa]')) previaAberta[d.dataset.rsPrevia] = d.open; if(d && d.matches && d.matches('[data-rs-anot]')) anotAberta[d.dataset.rsAnot] = d.open; if(d && d.matches && d.matches('[data-rs-amb-box]')) ambAberto[d.dataset.rsAmbBox] = d.open; }, true);
 document.addEventListener('input', function(e){ var t = e.target;
  if(t.matches('[data-rs-meta]')){ if(t.hasAttribute('data-rs-cnpj')){ var pos = t.value.length; t.value = mascaraCnpj(t.value); } st.meta[t.dataset.rsMeta] = t.value; salva(); UvisPadrao.atualiza(); return; }
  if(t.matches('[data-rs-eq]')){ var qe = t.dataset.rsEq.split('|'), de = {}; de[qe[2]] = t.value; eqSet(qe[0] + '|' + qe[1], de); UvisPadrao.atualiza(); return; }
  if(t.matches('[data-rs-inf-nota]')){ st.infNota = st.infNota || {}; st.infNota[t.dataset.rsInfNota] = t.value; salva(); return; }
  if(t.matches('[data-rs-sit]')){ st.sit[t.dataset.rsSit] = t.value; salva(); var pv = t.closest('.rs-q').querySelector('.rs-previa p'); if(pv) pv.textContent = frase(PERG[t.dataset.rsSit]); return; }
  if(t.matches('[data-rs-amb]')){ var qa = t.dataset.rsAmb.split('|'); ambSet(qa[0] + '|' + qa[1], qa[2], t.value);
   if(qa[2] === 'nome'){ var sb = t.closest('.rs-amb'), bb = sb && sb.querySelector('summary b'); if(bb) bb.textContent = t.value.trim() || ((CAMPO[qa[0]] || {}).termo || 'ambiente') + ' ' + (+qa[1] + 1); }
   UvisPadrao.atualiza(); return; }
  if(t.matches('[data-rs-concl]')){ st.concl = t.value; salva(); return; } });
 document.addEventListener('change', function(e){ var t = e.target;
  if(t.matches('[data-rs-amb-m]')){ var qm = t.dataset.rsAmbM.split('|'); ambSet(qm[0] + '|' + qm[1], 'm', {id: qm[2], on: t.checked}); var box = t.closest('.rs-amb'); if(box){ var am = ambLista(qm[0])[+qm[1]] || {}, nn = box.querySelectorAll('[data-rs-amb-m]:checked').length + (String(am.outra || '').trim() ? 1 : 0); box.classList.toggle('rs-amb-irr', nn > 0); var lb = box.querySelector('.rs-amb-n'); if(lb) lb.textContent = nn ? nn + ' irregularidade' + (nn > 1 ? 's' : '') : 'nenhuma irregularidade marcada'; } UvisPadrao.atualiza(); return; }
  if(t.matches('[data-rs-amb-tipo]')){ var qt = t.dataset.rsAmbTipo.split('|'); ambSet(qt[0] + '|' + qt[1], 'tipo', t.value); salva(); redesenha(); return; }
  if(t.matches('[data-rs-check]')){ var a = Array.isArray(st.meta[t.dataset.rsCheck]) ? st.meta[t.dataset.rsCheck].slice() : [], v = t.value; if(t.checked){ if(a.indexOf(v) < 0) a.push(v); } else a = a.filter(function(x){ return x !== v; }); st.meta[t.dataset.rsCheck] = a; salva(); if(/^chk_/.test(t.dataset.rsCheck) || (campoPorId(t.dataset.rsCheck) || {}).refaz) redesenha(); else UvisPadrao.atualiza(); return; }
  if(t.matches('select[data-rs-eq]')){ var qs = t.dataset.rsEq.split('|'), ds = {}; ds[qs[2]] = t.value; eqSet(qs[0] + '|' + qs[1], ds);
   /* categoria do produto: muda a base e o rótulo da busca */
   if(qs[2] === 'tipo' && perfil(CAMPO[qs[0]]).porTipo){ delete eqMsg[qs[0] + '|' + qs[1]]; redesenha(); return; }
   UvisPadrao.atualiza(); return; }
  if(t.matches('select[data-rs-meta]')){ st.meta[t.dataset.rsMeta] = t.value; naAuto(); salva(); redesenha(); return; }
  if(t.matches('[data-rs-inf]')){ st.inf[t.dataset.rsInf] = t.checked; if(!t.checked) delete st.inf[t.dataset.rsInf]; salva(); if(D.constatacao) abaInfracoes(document.getElementById('pu-aba')); UvisPadrao.atualiza(); return; }
  if(t.matches('[data-rs-concl]')){ var r = document.querySelector('.rs-relatorio'); if(r) abaRelatorio(document.getElementById('pu-aba')); } });

 /* ---------- apagar dados da inspeção (tela inicial do roteiro) ----------
    Apaga a inspeção em andamento; as inspeções guardadas em Salvas ficam. */
 document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-rs-apagar]'); if(!b) return; e.preventDefault();
  if(!confirm('Apagar todos os dados desta inspeção?\n\nRespostas, anotações e fotos serão apagadas deste aparelho. As inspeções guardadas em Salvas não são afetadas. Não há como desfazer.')) return;
  var fim = function(){ st = novo(); try { localStorage.removeItem(STORE); } catch(err){} UvisPadrao.vai({aba: 'roteiro', secao: null, item: null}); aviso('Dados da inspeção apagados.'); };
  var S = null; try { S = parent !== window && parent.UvisSalvas; } catch(err){}
  if(S && S.novaInspecao && D.app) Promise.resolve(S.novaInspecao(D.app)).catch(function(){}).then(fim); else fim(); });

 /* ---------- montagem ---------- */
 /* cor do núcleo vinda da casca (paleta única); sem casca, a cor do roteiro */
 function corNucleo(){ try { var t = parent !== window && parent.__uvisTemaApp ? parent.__uvisTemaApp(D.app) : null; if(t && t[0] && String(t[0]).toLowerCase() !== '#' + '2f' + '4655') return t[0]; } catch(e){} return D.cor; }
 function inicia(){
  var raiz = document.createElement('div'); raiz.id = 'pu-raiz'; document.body.insertBefore(raiz, document.body.firstChild);
  UvisPadrao.monta({
   raiz: raiz, titulo: D.titulo, cor: corNucleo(),
   abas: [{id: 'roteiro', rotulo: 'Roteiro'}, {id: 'infracoes', rotulo: 'Infrações'}, {id: 'relatorio', rotulo: 'Relatório'}],
   secoes: function(){ return D.secoes.map(function(s){ return {id: s.id, titulo: s.titulo, curto: s.curto, icone: s.icone, descricao: s.descricao, itens: s.itens.filter(itemMostra).map(function(it){ var p = progressoItem(it), na = naItem(it); return {id: it.id, titulo: it.titulo, curto: it.curto, resumo: na ? 'Não se aplica a este estabelecimento (perfil).' : it.descricao, feitos: p.feitos, total: p.total}; })}; }).filter(function(s){ return s.itens.length; }); },
   item: function(s, it, el){ var S = D.secoes.filter(function(x){ return x.id === s.id; })[0], I = S.itens.filter(function(x){ return x.id === it.id; })[0]; desenhaItem(S, I, el); },
   aba: function(id, el){ if(id === 'infracoes') abaInfracoes(el); else if(id === 'relatorio') abaRelatorio(el); },
   contagem: function(id){ return id === 'roteiro' ? nNC() : id === 'infracoes' ? D.infracoes.filter(function(i){ return st.inf[i.id] && infVisivel(i); }).length : 0; },
   depois: function(nav){ if(nav.aba !== 'roteiro' || nav.secao) return; var g = document.querySelector('.pu-secoes-grade'); if(!g || g.querySelector('[data-rs-apagar]')) return;
    var z = document.createElement('div'); z.className = 'rs-apagar'; z.innerHTML = '<div class="rs-apagar-txt"><strong>Apagar dados da inspeção</strong><span>Remove todas as respostas, anotações, fotos e dados desta inspeção salvos neste aparelho. Não há como desfazer; para guardar, use antes o botão Salvas.</span></div><button type="button" class="rs-apagar-btn" data-rs-apagar><span aria-hidden="true">🗑</span> Apagar dados</button>'; g.appendChild(z); },
   limpar: function(s, it){ var S = D.secoes.filter(function(x){ return x.id === s.id; })[0];
    (it ? S.itens.filter(function(x){ return x.id === it.id; }) : S.itens).forEach(function(I){ (I.campos || []).forEach(function(c){ delete st.meta[c.id]; }); (I.perguntas || []).forEach(function(q){ delete st.r[q.id]; delete st.sit[q.id]; fotosApaga(q.id); delete st.pt[q.id]; delete st.auto[q.id]; }); (I.campos || []).forEach(function(c){ Object.keys(st.fotos).forEach(function(k){ if(k.indexOf('amb:' + c.id + ':') === 0) delete st.fotos[k]; }); }); });
    salva(); }
  });
  try { parent.postMessage({__casca: 'pronto'}, '*'); } catch(e){}
 }
 if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inicia); else inicia();
})();
