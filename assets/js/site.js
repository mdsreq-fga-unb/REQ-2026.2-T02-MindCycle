// ===== Comportamento comum a todas as páginas =====
//
// Tema claro/escuro, diálogos (janelas sobre a página) e os dois detalhes que
// abrem de qualquer página: o de uma história de usuário e o de um RNF.
//
// Qualquer elemento com data-historia="HU13" abre a história; com
// data-rnf="RNF04", o RNF; com data-dialogo="metas", o <template id="metas">
// da página. O endereço acompanha: #HU13, #RNF04 ou #metas abrem o mesmo
// diálogo quando a página carrega, então dá para mandar o link.

const MC = (() => {
  // A raiz do site é a pasta acima de assets/js/: funciona no GitHub Pages
  // (/REQ-2026.2-T02-MindCycle/) e num servidor local.
  const RAIZ = new URL('../../', document.currentScript.src).href;
  const pagina = document.body.dataset.pagina;

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (texto) => String(texto).replace(/[&<>"']/g, (c) => ESC[c]);

  const url = (caminho) => RAIZ + caminho;
  const tempo = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const video = (id, s) => 'https://www.youtube.com/watch?v=' + id + (s ? '&t=' + s + 's' : '');

  const historia = (id) => DADOS.historias.find((h) => h.id === id);
  const rnf = (id) => DADOS.rnfs.find((r) => r.id === id);
  const caracteristica = (id) => DADOS.caracteristicas.find((c) => c.id === id);
  const noMvp = (h) => h.iteracao > 0;
  const noBacklog = (h) => noMvp(h) && DADOS.dorAtendido.includes(h.id);
  const naIteracaoAtual = (h) => noMvp(h) && h.iteracao === DADOS.iteracaoAtual;
  const itemBacklog = (h) => ((DADOS.backlog || {}).itens || {})[h.id] || {};

  // Status no quadro Kanban (GitHub Projects). O CI grava o retrato do quadro
  // em assets/js/kanban.js a cada publicação; aqui cada issue é ligada à HU ou à
  // característica pelo código do título: "[RF04 · HU04] …" é a HU04,
  // "[RF06 · RF07] …" são a HU06 e a HU07, "[CP1] …" é a CP1.
  const STATUS_QUADRO = {
    'Backlog': ['Backlog', 'backlog'],
    'Ready': ['Pronta', 'pronta'],
    'In progress': ['Em andamento', 'andamento'],
    'In review': ['Em revisão', 'revisao'],
    'Done': ['Concluída', 'concluida']
  };
  const cartoes = {};
  if (typeof KANBAN !== 'undefined') {
    KANBAN.colunas.forEach((coluna) => coluna.itens.forEach((item) => {
      const codigo = item.tipo === 'Issue' && (item.titulo || '').match(/^\[([^\]]+)\]/);
      if (!codigo) return;
      const [rotulo, classe] = STATUS_QUADRO[coluna.nome] || [coluna.nome, 'outro'];
      const cartao = { status: coluna.nome, rotulo, classe, numero: item.numero, url: item.url,
        responsaveis: item.responsaveis || [] };
      const ids = [...codigo[1].matchAll(/\b(?:HU|RF)(\d{2})\b/g)].map((m) => 'HU' + m[1])
        .concat([...codigo[1].matchAll(/\bCP(\d+)\b/g)].map((m) => 'CP' + m[1]));
      ids.forEach((id) => { if (!cartoes[id]) cartoes[id] = cartao; });
    }));
  }
  const noQuadro = (id) => cartoes[id] || null;
  // A característica segue as HUs do MVP dela no quadro, para não depender de
  // alguém mover o cartão da CP: concluída quando todas estão em Done, em
  // andamento quando alguma já começou. Sem HU no quadro, vale o cartão da CP.
  function statusCp(id) {
    const hus = DADOS.historias.filter((h) => h.caracteristica === id && noMvp(h));
    const das = hus.map((h) => cartoes[h.id]).filter(Boolean);
    if (!das.length) return cartoes[id] || null;
    const feitas = das.filter((c) => c.status === 'Done').length;
    const status = feitas === hus.length ? 'Done'
      : das.some((c) => c.status === 'In progress' || c.status === 'In review' || c.status === 'Done') ? 'In progress'
      : das.some((c) => c.status === 'Ready') ? 'Ready' : 'Backlog';
    const [rotulo, classe] = STATUS_QUADRO[status];
    return { status, rotulo, classe, derivado: true, feitas, total: hus.length };
  }
  function chipStatus(id) {
    const c = /^CP/.test(id) ? statusCp(id) : noQuadro(id);
    // Backlog é o estado de partida: a etiqueta só aparece depois que o trabalho anda.
    if (!c || c.status === 'Backlog') return '';
    const titulo = c.derivado ? 'Pelas HUs do MVP no quadro Kanban: ' + c.feitas + ' de ' + c.total + ' concluídas'
      : 'Status no quadro Kanban (issue #' + c.numero + ')';
    // O estado vem do retrato do quadro: a data e a ressalva vão junto, no título.
    const retrato = ' · retrato de ' + KANBAN.atualizadoEm.slice(0, 10).split('-').reverse().join('/') + '; não equivale ao DoD';
    return '<span class="qs qs-' + c.classe + '" title="' + esc(titulo + retrato) + '">' + esc(c.rotulo) + '</span>';
  }

  // ---------------------------------------------------------------------
  // Três estados separados de cada história (issues #143, #150 e #153):
  //   Quadro: a issue no Kanban. Concluída quer dizer código integrado.
  //   DoD:    a verificação técnica da equipe (aplicacaoDod).
  //   Cliente: a validação com a cliente, só para requisitos de saúde
  //            (validacaoCliente, decisão de 30/11/2026); as outras não dependem dela.
  // Um estado não vale pelo outro, por isso a árvore mostra os três.
  // ---------------------------------------------------------------------
  // Fora do DoD por enquanto: tempos de resposta, sem ferramenta de medição, e
  // o ensaio em aparelho Android físico do RNF10.
  const RNF_TEMPO = ['RNF06', 'RNF07', 'RNF08'];
  const semMedicao = (h) => h.rnfs.filter((r) => RNF_TEMPO.includes(r));
  // Validação com a cliente: só os requisitos de saúde passam por ela.
  const NAO_DEPENDE = 'Não depende da cliente';
  const registroCliente = (id) => ((DADOS.validacaoCliente || {}).historias || {})[id] || null;
  const ehSaude = (id) => !!registroCliente(id);
  const validacaoCliente = (id) => (registroCliente(id) ? registroCliente(id).situacao : NAO_DEPENDE);
  const SIMBOLO = { ok: '✓', and: '…', no: '✗', pen: '—', na: 'n/a' };

  function estadosHistoria(h) {
    const c = cartoes[h.id];
    const quadro = !c || c.status === 'Backlog' ? 'pen' : c.status === 'Done' ? 'ok' : 'and';
    const dod = !noMvp(h) ? 'pen'
      : { 'Verificada': 'ok', 'Reprovada': 'no' }[situacaoDod(h.id)] || 'and';
    const v = validacaoCliente(h.id);
    const av = { 'Validado': 'ok', 'Em parte': 'and', 'Pendente': 'pen' }[v] || 'na';
    const tempo = dod === 'ok' ? semMedicao(h) : [];
    return {
      quadro: { e: quadro, texto: c ? 'Quadro Kanban: ' + c.rotulo + ' (issue #' + c.numero + ')' : 'Sem issue no quadro Kanban' },
      dod: { e: dod, ressalva: tempo.length > 0,
        texto: noMvp(h) ? 'DoD: ' + situacaoDod(h.id) + (tempo.length ? ', sem medir ' + tempo.join(' e ') : '') : 'DoD: fora do MVP, não se aplica ainda' },
      aval: { e: av, texto: av === 'na' ? 'Cliente: não é requisito de saúde, não depende da validação dela'
        : 'Validação com a cliente (requisito de saúde): ' + v }
    };
  }
  const linhaEstado = (rotulo, s, extra) => '<span class="esl e-' + s.e + '" title="' + esc(s.texto) + '">' +
    '<span class="sr">' + esc(s.texto) + '</span><span aria-hidden="true">' + rotulo + ' ' + (extra || SIMBOLO[s.e]) + '</span></span>';

  // Rodapé da folha da árvore. A HU fora do MVP e ainda no Backlog fica sem rodapé.
  function estadosFolha(h) {
    const c = cartoes[h.id];
    if (!noMvp(h) && (!c || c.status === 'Backlog')) return '';
    const s = estadosHistoria(h);
    return '<span class="est">' + linhaEstado('Quadro', s.quadro) +
      linhaEstado('DoD', s.dod, SIMBOLO[s.dod.e] + (s.dod.ressalva ? '*' : '')) + linhaEstado('Cliente', s.aval) + '</span>';
  }

  // Na característica, a contagem é sobre as HUs dela que estão no MVP.
  function estadosCp(id) {
    const hs = DADOS.historias.filter((h) => h.caracteristica === id && noMvp(h));
    if (!hs.length) {
      return '<span class="est"><span class="esl e-pen" title="Nenhuma história desta característica está no MVP: a contribuição dela fica fora do recorte inicial.">Fora do MVP</span></span>';
    }
    const conta = (lista, k, nome, frase) => {
      if (!lista.length) {
        return linhaEstado(nome, { e: 'na', texto: 'Nenhuma história de saúde no MVP desta característica: não depende da cliente' });
      }
      const es = lista.map(estadosHistoria);
      const ok = es.filter((s) => s[k].e === 'ok').length;
      const e = es.some((s) => s[k].e === 'no') ? 'no' : ok === lista.length ? 'ok' : ok > 0 ? 'and' : 'pen';
      return linhaEstado(nome, { e, texto: frase + ': ' + ok + ' de ' + lista.length }, ok + '/' + lista.length);
    };
    const saude = hs.filter((h) => ehSaude(h.id));
    return '<span class="est">' + conta(hs, 'quadro', 'Quadro', 'Concluídas no quadro Kanban, entre as histórias do MVP') +
      conta(hs, 'dod', 'DoD', 'Verificadas no DoD, entre as histórias do MVP') +
      conta(saude, 'aval', 'Cliente', 'Validadas pela cliente, entre as histórias de saúde do MVP') + '</span>';
  }

  // Situação de um vínculo HU–RNF. O vínculo diz que o RNF se aplica; o
  // atendimento depende do resultado do critério 2 do DoD da história, cuja
  // evidência cita cada RNF verificado. Num critério 2 reprovado,
  // `rnfsReprovados` diz quais RNFs falharam; sem a lista, todos reprovam.
  function situacaoVinculo(h, idRnf) {
    if (!noMvp(h)) return 'Fora do MVP';
    if (RNF_TEMPO.includes(idRnf)) return 'Não medido';
    if (idRnf === 'RNF10') return 'Sem ensaio físico';
    const c = ((DADOS.aplicacaoDod[h.id] || {}).criterios || {})['2'];
    if (!c || !c.resultado) return 'Não verificado';
    if (c.resultado === 'Reprovado' && (!c.rnfsReprovados || c.rnfsReprovados.includes(idRnf))) return 'Reprovado';
    return (c.evidencia || '').includes(idRnf) ? 'Verificado' : 'Sem evidência';
  }

  // Quem faz a HU: quem está atribuída à issue no quadro; sem ninguém lá, o
  // planejamento de dados.js; sem nenhum dos dois, "Não atribuído".
  const nomePessoa = (login) => (DADOS.pessoas || {})[login] || '@' + login;
  const responsavel = (h) => {
    const c = cartoes[h.id];
    if (c && c.responsaveis.length) return c.responsaveis.map(nomePessoa).join(', ');
    return ((DADOS.backlog || {}).responsaveis || {})[h.id] || (DADOS.backlog || {}).responsavelPadrao || 'Não atribuído';
  };
  const MOSCOW = { 4: 'Must have', 3: 'Should have', 2: 'Could have', 1: "Won't have now" };

  const criteriosDod = document.getElementById('criterios-dod');
  if (criteriosDod) {
    criteriosDod.innerHTML = DADOS.dodCriterios.map((criterio) =>
      '<li>' + esc(criterio.descricao) + '</li>').join('');
  }

  // ---------------------------------------------------------------------
  // Tema
  // ---------------------------------------------------------------------
  const botaoTema = document.getElementById('tema');
  function aplicarTema(tema) {
    document.documentElement.setAttribute('data-theme', tema);
    if (botaoTema) botaoTema.textContent = tema === 'dark' ? '☀ Tema claro' : '☾ Tema escuro';
  }
  aplicarTema(document.documentElement.getAttribute('data-theme') || 'light');
  if (botaoTema) {
    botaoTema.addEventListener('click', () => {
      const novo = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      aplicarTema(novo);
      try { localStorage.setItem('tema', novo); } catch (e) { /* modo privado: vale só nesta página */ }
    });
  }

  // ---------------------------------------------------------------------
  // Diálogos
  // ---------------------------------------------------------------------
  const ICONE_FECHAR = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>';
  const botaoFechar = '<button class="x" type="button" aria-label="Fechar" data-fechar>' + ICONE_FECHAR + '</button>';

  let aberto = null;

  function fecharDialogo() {
    if (!aberto) return;
    const { el, voltarFoco, hash, voltar } = aberto;
    aberto = null;
    el.remove();
    document.body.classList.remove('com-dialogo');
    if (hash && location.hash === '#' + hash) history.replaceState(null, '', location.pathname + location.search);
    if (voltarFoco && document.contains(voltarFoco)) voltarFoco.focus();
    if (voltar) voltar();
  }

  // conteudo: o HTML de dentro da caixa (cabeçalho com botaoFechar incluso).
  // reabrir: função que desenha este diálogo de novo. Com ela, o que for aberto
  // de dentro dele (uma história, um RNF) volta para ele ao fechar.
  function abrirDialogo({ rotulo, conteudo, largo, hash, fecharRotulo, reabrir }) {
    const voltarFoco = aberto ? aberto.voltarFoco : document.activeElement;
    const voltar = aberto ? aberto.reabrir || aberto.voltar : null;
    if (aberto) { aberto.hash = null; aberto.voltar = null; fecharDialogo(); }
    const el = document.createElement('div');
    el.className = 'over';
    el.innerHTML = '<button class="shade" type="button" aria-label="' + esc(fecharRotulo || 'Fechar') + '" data-fechar></button>' +
      '<section class="dlg' + (largo ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(rotulo) + '">' +
      conteudo + '</section>';
    document.body.appendChild(el);
    document.body.classList.add('com-dialogo');
    aberto = { el, voltarFoco, hash, reabrir, voltar };
    if (hash) history.replaceState(null, '', '#' + hash);
    const x = el.querySelector('.x');
    if (x) x.focus();
    return el.querySelector('.dlg');
  }

  document.addEventListener('keydown', (e) => {
    if (!aberto) return;
    if (e.key === 'Escape') { fecharDialogo(); return; }
    if (e.key !== 'Tab') return;
    // O foco não sai do diálogo enquanto ele está aberto.
    const focaveis = aberto.el.querySelectorAll('.dlg a[href], .dlg button, .dlg input');
    if (!focaveis.length) return;
    const primeiro = focaveis[0], ultimo = focaveis[focaveis.length - 1];
    if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
  });

  // Diálogo cujo conteúdo está num <template> da página (figuras, metas).
  function abrirTemplate(id) {
    const t = document.getElementById(id);
    if (!t || t.tagName !== 'TEMPLATE') return false;
    const dlg = abrirDialogo({ rotulo: t.dataset.rotulo || '', conteudo: '', largo: 'largo' in t.dataset, hash: id,
      fecharRotulo: t.dataset.fechar });
    dlg.appendChild(t.content.cloneNode(true));
    const x = dlg.querySelector('.x');
    if (x) x.focus();
    return true;
  }

  // ---------------------------------------------------------------------
  // História de usuário
  // ---------------------------------------------------------------------
  function beneficio(h) {
    return 'P' + h.historia.slice(h.historia.lastIndexOf(', para ') + 3) + '.';
  }

  // Issue #157: cenários concretos para a avaliação externa da HU13 e da HU15.
  // As tarefas são comuns aos cenários; cada cenário traz a situação, o que o app
  // mostra, a pergunta e a decisão (pendente até a avaliação).
  function cenariosValidacao(h) {
    const c = DADOS.cenariosValidacao;
    if (!h.cenarios || !h.cenarios.length || !c) return '';
    return '<h3 style="margin-top: 16px">Cenários para validação</h3>' +
      '<p class="note" style="margin: 0 0 8px">' + esc(c.apresentacao) + '</p>' +
      '<div class="tblw"><table>' +
        '<thead><tr><th>Tarefa</th><th>Prazo</th><th>Prioridade</th><th>Energia</th></tr></thead>' +
        '<tbody>' + c.tarefas.map((t) => '<tr><td>' + esc(t.titulo) + '</td><td>' + esc(t.prazo) + '</td><td>' +
          esc(t.prioridade) + '</td><td>' + esc(t.energia) + '</td></tr>').join('') + '</tbody>' +
      '</table></div>' +
      h.cenarios.map((s, i) =>
        '<div class="card" style="padding: 12px 14px; margin-top: 10px">' +
          '<p style="margin: 0 0 6px"><b>' + (i + 1) + '. ' + esc(s.titulo) + '</b></p>' +
          '<p style="margin: 0 0 6px">' + esc(s.situacao) + '</p>' +
          '<p style="margin: 0 0 4px"><b>O que o MindCycle mostra</b></p>' +
          '<ul class="ol">' + s.resultado.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul>' +
          '<p style="margin: 8px 0 0"><b>Pergunta:</b> ' + esc(s.pergunta) + '</p>' +
          '<p class="note" style="margin: 6px 0 0"><b>Decisão:</b> ' +
            esc(s.decisao || 'Pendente de avaliação pela equipe e com a usuária representativa.') + '</p>' +
        '</div>').join('') +
      '<p class="note" style="margin: 10px 0 0"><b>Tempo:</b> ' + esc(c.tempo) + '</p>' +
      '<p class="note" style="margin: 6px 0 0">Versão usada: ' + esc(c.versao) + '. Issue #' + esc(c.issue) + '.</p>';
  }

  function decisoes(h) {
    const lista = [];
    DADOS.reunioes.forEach((m) => m.decisoes.forEach((d) => {
      if (d.historias.includes(h.id)) lista.push({ data: m.nome, texto: d.texto, tempo: tempo(d.tempo), url: video(m.id, d.tempo) });
    }));
    // As alterações com vídeo já aparecem acima, como decisões da reunião.
    (DADOS.historico[h.id] || []).filter((x) => !x.video).forEach((x) => {
      lista.push({ data: x.data, texto: x.alteracao + ' ' + x.motivo });
    });
    return lista;
  }

  function etiquetas(h) {
    const link = (texto, caminho, classe) => '<a class="ptag ' + classe + '" href="' + esc(url(caminho)) + '">' + esc(texto) + '</a>';
    const tags = [];
    const cartao = noQuadro(h.id);
    if (cartao && cartao.status !== 'Backlog') {
      tags.push('<a class="ptag qs-tag qs-' + cartao.classe + '" href="' + esc(cartao.url) + '" target="_blank" rel="noopener" ' +
        'title="' + esc('Estado da issue no quadro Kanban, retrato de ' + KANBAN.atualizadoEm.slice(0, 10).split('-').reverse().join('/') +
        '. Concluída quer dizer código integrado, não aceite.') + '">Quadro: ' +
        esc(cartao.rotulo) + ' · #' + cartao.numero + '</a>');
    }
    // A verificação técnica e a validação com a cliente ficam ao lado do quadro,
    // para "Concluída" não ser lida como aceite.
    if (noMvp(h)) {
      const s = situacaoDod(h.id);
      const tempo = s === 'Verificada' ? semMedicao(h) : [];
      tags.push(link('DoD: ' + s + (tempo.length ? ', sem medir ' + tempo.join(' e ') : ''), 'dor-e-dod/#aplicacao-do-dod',
        'dod-' + ({ 'Verificada': 'ok', 'Reprovada': 'no' }[s] || 'and')));
      tags.push('<span class="ptag plain">Cliente: ' + esc(ehSaude(h.id) ? validacaoCliente(h.id) : 'não depende (não é saúde)') + '</span>');
    }
    if (noBacklog(h)) tags.push(link('DoR atendido', 'dor-e-dod/', 't-bk'));
    if (naIteracaoAtual(h)) tags.push(link('Iteração atual', 'cronograma/', 't-cur'));
    if (itemBacklog(h).situacao) tags.push(link(itemBacklog(h).situacao,
      '?' + new URLSearchParams({ cp: h.caracteristica, hl: h.id }), 't-out'));
    tags.push(noMvp(h) ? link('MVP', 'mvp/', 't-mvp') : link('Fora do MVP', 'mvp/', 't-out'));
    if (noMvp(h)) {
      tags.push(link('Planejada: Iteração ' + h.iteracao, 'cronograma/', 't-rel'));
      tags.push(link('Release 3', 'cronograma/', 't-rel'));
    }
    tags.push(link(MOSCOW[h.valor], 'priorizacao/', 't-p' + h.valor));
    tags.push(link('Esforço ' + h.esforco.consolidado, 'priorizacao/', 't-rel'));
    tags.push(h.validadaCliente ? link('Prioridade confirmada pela cliente', 'reunioes/#PKoWLngGSRg', 't-val')
      : '<span class="ptag plain">Hipótese da equipe</span>');
    if (h.rnfs.length) {
      h.rnfs.forEach((r) => tags.push('<button class="ptag t-rnf" type="button" data-rnf="' + r + '" title="' +
        esc(r + ' nesta história: ' + situacaoVinculo(h, r)) + '">' + r + '</button>'));
    } else {
      tags.push('<button class="ptag t-rnf" type="button" data-rnf="RNF10">RNFs transversais</button>');
    }
    return tags.join('');
  }

  // Resultado de um critério do DoR como etiqueta colorida.
  const CLASSE_DOR = { 'SIM': 'r-sim', 'NÃO': 'r-nao', 'N/A': 'r-na', 'Pronta': 'r-sim',
    'Pronta com exceção': 'r-exc', 'Não pronta': 'r-nao', 'Verificada': 'r-sim', 'Reprovada': 'r-nao',
    'Verificado': 'r-sim', 'Reprovado': 'r-nao', 'Aprovada': 'r-sim', 'Fora do MVP': 'r-na',
    'Validado': 'r-sim', 'Em parte': 'r-exc', 'Não depende da cliente': 'r-na' };
  function resultadoDor(texto) {
    return '<span class="rdor ' + (CLASSE_DOR[texto] || 'r-nc') + '">' + esc(texto) + '</span>';
  }

  function aplicacaoDor(h) {
    if (!noMvp(h)) {
      return '<h3 style="margin: 0 0 12px">Aplicação do DoR</h3>' +
        '<p class="ph">Sem conferência de DoR: a história não foi planejada para nenhuma iteração.</p>';
    }
    const registro = DADOS.aplicacaoDor[h.id] || {};
    const itens = DADOS.dorCriterios.map((definicao) => {
      const criterio = (registro.criterios || {})[definicao.id] || {};
      const resultado = criterio.resultado || 'Não conferido';
      const excecao = criterio.excecao;
      return '<details class="fold">' +
        '<summary class="foldh"><span><b>' + definicao.id + '. ' + esc(definicao.titulo) + '</b>' +
        resultadoDor(excecao && resultado === 'NÃO' ? 'NÃO, com exceção' : resultado) + '</span>' +
        '<span class="chev" aria-hidden="true"></span></summary>' +
        '<div class="foldb">' +
        '<p>' + esc(definicao.descricao) + '</p>' +
        '<dl class="dl">' +
          '<div class="dlr"><dt>Como conferir</dt><dd>' + esc(definicao.conferencia) + '</dd></div>' +
          '<div class="dlr"><dt>Motivo</dt><dd>' + esc(criterio.motivo || (resultado === 'SIM' ? 'Atende ao critério.' : 'Não informado')) + '</dd></div>' +
          '<div class="dlr"><dt>Exceção</dt><dd>' + (definicao.admiteExcecao ? 'Admite exceção autorizada' : 'Não admite exceção') + '</dd></div>' +
          (excecao
            ? '<div class="dlr"><dt>Autorizada por</dt><dd>' + esc(excecao.autorizadaPor || 'Não informado') + '</dd></div>' +
              '<div class="dlr"><dt>Risco aceito</dt><dd>' + esc(excecao.risco || 'Não informado') + '</dd></div>' +
              '<div class="dlr"><dt>Prazo</dt><dd>' + esc(excecao.prazo || 'Não informado') + '</dd></div>'
            : '') +
        '</dl></div></details>';
    });
    return '<h3 style="margin: 0 0 12px">Aplicação do DoR</h3>' +
      '<dl class="dl">' +
        '<div class="dlr"><dt>Iteração</dt><dd>Iteração ' + h.iteracao + '</dd></div>' +
        '<div class="dlr"><dt>Conferência</dt><dd>' + esc(registro.conferencia || 'Ainda não realizada') + '</dd></div>' +
        (registro.atualizadoEm ? '<div class="dlr"><dt>Atualização dos registros</dt><dd>' + esc(registro.atualizadoEm) + '</dd></div>' : '') +
        '<div class="dlr"><dt>Situação</dt><dd>' + resultadoDor(DADOS.situacaoDor(h.id)) + '</dd></div>' +
      '</dl>' + itens.join('');
  }

  function aplicacaoDod(h) {
    const registro = DADOS.aplicacaoDod[h.id];
    if (!registro && !noMvp(h)) {
      return '<p class="ph">Sem registro de aplicação do DoD para esta história.</p>';
    }

    const aplicacao = registro || {};
    const transversais = DADOS.rnfs.filter((r) => r.todasAsHistorias).map((r) => r.id);
    // Ficam fora do DoD, por enquanto, os RNFs de tempo de resposta (sem ferramenta
    // de medição escolhida) e o ensaio em aparelho físico do RNF10.
    const rnfs = [...new Set([...h.rnfs, ...transversais])].filter((r) => !['RNF06', 'RNF07', 'RNF08', 'RNF10'].includes(r));
    const itens = DADOS.dodCriterios.map((definicao) => {
      const numero = definicao.id;
      const criterio = (aplicacao.criterios || {})[numero] || {};
      const titulo = definicao.titulo;
      const protocolo = definicao.protocolo.replace('{rnfs}', rnfs.join(', '));
      // No critério 2, os RNFs de tempo ligados à história continuam pendentes
      // mesmo com o critério aprovado: o resultado diz quais.
      const tempo = numero === '2' ? semMedicao(h) : [];
      const resultado = (criterio.resultado || 'Não verificado') +
        (tempo.length ? (criterio.resultado ? ' para ' + rnfs.join(', ') : '') +
          ' · pendente: ' + tempo.join(' e ') + ' (tempo de resposta, fora do DoD)' : '');
      return '<details class="fold">' +
        '<summary class="foldh"><span><b>' + esc(titulo) + '</b><span class="state">' +
        esc(resultado) + '</span></span>' +
        '<span class="chev" aria-hidden="true"></span></summary>' +
        '<div class="foldb">' +
        '<p class="ph">DOD-' + esc(h.id) + '-' + numero + '</p>' +
        '<p>' + esc(protocolo) + '</p>' +
        '<dl class="dl">' +
          '<div class="dlr"><dt>Data</dt><dd>' + esc(criterio.data || 'Não informada') + '</dd></div>' +
          '<div class="dlr"><dt>Evidência ou justificativa N/A</dt><dd>' +
            esc((criterio.evidencia || 'Não informada') + (criterio.revisor ? ' Aprovado por ' + criterio.revisor + '.' : '')) + '</dd></div>' +
        '</dl></div></details>';
    });
    return '<h3 style="margin: 24px 0 12px">Aplicação do DoD</h3>' +
      '<dl class="dl">' +
        '<div class="dlr"><dt>Versão ou commit</dt><dd>' + esc(aplicacao.versao || 'Não informado') + '</dd></div>' +
        '<div class="dlr"><dt>Situação no DoD</dt><dd>' + resultadoDor(situacaoDod(h.id)) + '</dd></div>' +
        (((DADOS.mvp || {}).pendencias || {})[h.id]
          ? '<div class="dlr"><dt>O que falta</dt><dd>' + esc(DADOS.mvp.pendencias[h.id]) + '</dd></div>' : '') +
      '</dl>' + itens.join('') + blocoValidacaoCliente(h);
  }

  // Validação com a cliente, fora do DoD: só para requisitos de saúde.
  function blocoValidacaoCliente(h) {
    const r = registroCliente(h.id);
    if (!r) {
      return '<h3 style="margin: 24px 0 8px">Validação com a cliente</h3><p class="ph" style="margin: 0">Não é requisito de saúde: a equipe valida, sem depender da cliente (decisão de ' +
        esc(DADOS.validacaoCliente.decididoEm) + ').</p>';
    }
    const nomeReuniao = (id) => (DADOS.reunioes.find((m) => m.id === id) || {}).nome || 'Reunião';
    return '<h3 style="margin: 24px 0 8px">Validação com a cliente</h3>' +
      '<p class="state" style="margin: 0 0 8px">Requisito de saúde: é validado com a Dra. Cláudia, sem travar o DoR nem o DoD.</p>' +
      '<dl class="dl"><div class="dlr"><dt>Situação</dt><dd>' + resultadoDor(r.situacao) + '</dd></div>' +
      (r.nota ? '<div class="dlr"><dt>Observação</dt><dd>' + esc(r.nota) + '</dd></div>' : '') +
      '<div class="dlr"><dt>Evidência</dt><dd>' + (r.evidencias.length
        ? r.evidencias.map((ev) => '<a class="time mono" href="' + esc(video(ev.reuniao, ev.tempo)) + '" target="_blank" rel="noopener">▶ ' +
            esc(nomeReuniao(ev.reuniao)) + ', ' + tempo(ev.tempo) + '</a>').join(' ')
        : '<span class="ph">Ainda sem registro</span>') + '</dd></div></dl>';
  }

  // Ligações da jornada do MVP em que a história entra (DADOS.mvp.ligacoes,
  // issue #151), com o teste de integração que mostra cada uma.
  function ligacoesNaJornada(h) {
    const ls = ((DADOS.mvp || {}).ligacoes || []).filter((l) => l.de === h.id || l.para === h.id);
    if (!ls.length) return '';
    return '<h3 style="margin-top: 16px">Ligações na jornada do MVP</h3>' +
      '<ul class="evs lig-h">' + ls.map((l) => '<li><span class="ligc">' + chipHistoria(l.de) +
        '<span aria-label="para">→</span>' + chipHistoria(l.para) + '</span>' +
        '<span>' + esc(l.comportamento) + '<span class="state" style="display: block; margin-top: 2px">Verificado em ' +
        esc(l.evidencia) + '</span></span></li>').join('') + '</ul>' +
      '<p class="state" style="margin-top: 6px"><a class="lnk" href="' + esc(url('mvp/')) + '">Ver a jornada inteira na página do MVP</a></p>';
  }

  // Pedidos da cliente sobre a história (DADOS.pedidosCliente), com a situação
  // de cada um e o momento do vídeo.
  // `app` diz o que o app tem hoje para o pedido, na versão de P.conferencia.
  const CLASSE_PEDIDO = { 'Implementado': 'fill', 'A implementar': 'tcor', 'Para depois': 'ghost', 'Em decisão': 'tbk' };
  function pedidosDaCliente(h) {
    const P = DADOS.pedidosCliente;
    const itens = P ? P.itens.filter((p) => p.historias.includes(h.id)) : [];
    if (!itens.length) return '';
    const C = P.conferencia;
    return '<h3 style="margin-top: 16px">Pedidos da cliente em ' + esc(P.data) + '</h3>' +
      '<ul class="evs ped">' + itens.map((p) => '<li><span class="tag ' + (CLASSE_PEDIDO[p.situacao] || '') + '" style="margin: 0">' +
        esc(p.situacao) + '</span><span>' + esc(p.texto) +
        (p.app ? '<span class="state" style="display: block; margin-top: 2px">No app: ' + esc(p.app) + '</span>' : '') + '</span>' +
        '<a class="time mono" href="' + esc(video(P.reuniao, p.tempo)) + '" target="_blank" rel="noopener" aria-label="Abrir o vídeo da reunião em ' +
        tempo(p.tempo) + '">▶ ' + tempo(p.tempo) + '</a></li>').join('') + '</ul>' +
      '<p class="state" style="margin-top: 6px">Implementado: o app já atende ao pedido. A implementar: o critério já foi atualizado e falta o app. Para depois e em decisão: a história ainda não mudou.' +
        (C ? ' Situação do app conferida em ' + esc(C.data) + ', no código da ' + esc(C.versao) + '.' : '') + '</p>';
  }

  // RNFs da história com a situação de cada vínculo: o vínculo mostra que o RNF
  // se aplica; o atendimento depende do resultado e da evidência do DoD.
  function vinculosRnf(h) {
    const transversais = DADOS.rnfs.filter((r) => r.todasAsHistorias).map((r) => r.id);
    const todos = [...new Set([...h.rnfs, ...transversais])];
    return '<h3 style="margin-top: 16px">Requisitos não funcionais</h3>' +
      '<div class="tblw"><table class="vrnf"><thead><tr><th scope="col">RNF</th><th scope="col">Situação neste vínculo</th></tr></thead><tbody>' +
      todos.map((r) => '<tr><td><button class="rnfc mono" type="button" data-rnf="' + r + '">' + r + '</button> ' +
        esc(rnf(r).nome) + (transversais.includes(r) ? ' <span class="state">(vale para todas)</span>' : '') + '</td>' +
        '<td>' + resultadoDor(situacaoVinculo(h, r)) + '</td></tr>').join('') +
      '</tbody></table></div>' +
      '<p class="state" style="margin-top: 6px">Verificado: a evidência do critério 2 do DoD cita o RNF. Não medido e sem ensaio físico: fora do DoD por enquanto (tempos de resposta e aparelho Android físico).</p>';
  }

  function abrirHistoria(id, aba) {
    const h = historia(id);
    if (!h) return;
    const ev = decisoes(h);
    const ABAS = [['res', 'História de usuário'], ['pro', 'DoR e DoD'], ['his', 'Decisões']];
    aba = aba || 'res';
    const conteudo =
      '<div class="dh"><div><div class="crumbs"><span class="mono">' + h.id + '</span></div>' +
      '<h2 style="margin: 2px 0 8px">' + esc(h.nome) + '</h2></div>' + botaoFechar + '</div>' +
      '<div class="ptags">' + etiquetas(h) + '</div>' +
      '<div class="tabs" role="tablist">' + ABAS.map(([k, t]) =>
        '<button class="tab' + (k === aba ? ' on' : '') + '" type="button" role="tab" aria-selected="' + (k === aba) +
        '" data-aba="' + k + '">' + t + '</button>').join('') + '</div>' +
      '<div class="pane" data-painel="res"' + (aba === 'res' ? '' : ' hidden') + '>' +
        '<p class="story">Como usuária, quero ' + esc(h.historia) + '.</p>' +
        '<dl class="dl">' +
          '<div class="dlr"><dt>Requisito funcional</dt><dd>' + esc(h.descricao) + '</dd></div>' +
          '<div class="dlr"><dt>Benefício</dt><dd><b>' + esc(beneficio(h)) + '</b></dd></div>' +
          '<div class="dlr"><dt>Ator</dt><dd>Usuária</dd></div>' +
          '<div class="dlr"><dt>Responsável</dt><dd' +
            (responsavel(h) === 'Não atribuído' ? ' class="ph"' : '') + '>' + esc(responsavel(h)) + '</dd></div>' +
          '<div class="dlr"><dt>' + (noMvp(h) ? 'Papel no MVP' : 'Por que ficou fora') + '</dt><dd>' + esc(h.nota) + '</dd></div>' +
        '</dl>' +
        '<h3 style="margin-top: 16px">Critérios de aceitação</h3>' +
        (h.criterios.length
          ? '<ol class="ol">' + h.criterios.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ol>'
          : '<p class="ph" style="margin: 0">Sem critérios registrados no Story Map.</p>') +
        (h.observacoes
          ? '<h3 style="margin-top: 16px">Observações</h3><ul class="ol">' + h.observacoes.map((o) => '<li>' + esc(o) + '</li>').join('') + '</ul>' : '') +
        (h.regras
          ? '<h3 style="margin-top: 16px">Regras de negócio</h3>' +
            '<p class="note" style="margin: 0 0 8px">' + esc(h.regras.situacao) + '</p>' +
            (h.regras.origem ? '<p><a class="lnk" href="https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/pull/' +
              esc(h.regras.origem) + '" target="_blank" rel="noopener">Origem: PR #' + esc(h.regras.origem) + '</a></p>' : '') +
            '<ol class="ol">' + h.regras.itens.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ol>' +
            (h.regras.cenarios
              ? '<h3 style="margin-top: 16px">Cenários de verificação</h3>' +
                (h.regras.justificativa ? '<p class="note" style="margin: 0 0 8px">' + esc(h.regras.justificativa) + '</p>' : '') +
                '<ol class="ol">' + h.regras.cenarios.map((c) =>
                  '<li><b>' + esc(c.tipo) + ': ' + esc(c.nome) + '.</b> Dado ' + esc(c.dado) + ', quando ' + esc(c.quando) +
                  ', então ' + esc(c.entao) + '.</li>').join('') + '</ol>' : '') +
            (h.regras.pendencias
              ? '<h3 style="margin-top: 16px">Decisões pendentes</h3><ul class="ol">' +
                h.regras.pendencias.map((p) => '<li>' + esc(p) + '</li>').join('') + '</ul>' : '')
          : '') +
        cenariosValidacao(h) +
        (h.relacionadas && h.relacionadas.length
          ? '<h3 style="margin-top: 16px">Histórias relacionadas</h3><div class="rfl">' +
            h.relacionadas.map(chipHistoria).join('') + '</div>' : '') +
        ligacoesNaJornada(h) +
        pedidosDaCliente(h) +
        vinculosRnf(h) +
      '</div>' +
      '<div class="pane" data-painel="pro"' + (aba === 'pro' ? '' : ' hidden') + '>' +
        aplicacaoDor(h) +
        aplicacaoDod(h) +
        '<p><a class="lnk" href="' + url('dor-e-dod/') + '">Consultar critérios gerais de DoR e DoD</a></p>' +
      '</div>' +
      '<div class="pane" data-painel="his"' + (aba === 'his' ? '' : ' hidden') + '>' +
        (ev.length
          ? '<ul class="evs">' + ev.map((e) => '<li><span class="state">' + esc(e.data) + '</span><span>' + esc(e.texto) + '</span>' +
              (e.url ? '<a class="time mono" href="' + esc(e.url) + '" target="_blank" rel="noopener" aria-label="Abrir o vídeo da reunião em ' + e.tempo + '">▶ ' + e.tempo + '</a>' : '') +
              '</li>').join('') + '</ul>'
          : '<p style="margin: 0; color: var(--mut)">Sem alteração ou decisão registrada.</p>') +
        '<div class="tools" style="margin-top: 10px"><a class="lnk" href="' + url('historico/') + '">Ver no Histórico</a>' +
        '<a class="lnk" href="' + url('reunioes/') + '">Ver em Reuniões</a></div>' +
      '</div>' +
      '<div class="tools" style="margin-top: 18px; justify-content: flex-end">' +
        (pagina === 'requisitos' ? '' : '<a class="go" href="' +
          esc(url('?cp=' + h.caracteristica + '&hl=' + h.id)) + '">Ver na árvore</a>') + '</div>';

    const dlg = abrirDialogo({ rotulo: 'Detalhes da história de usuário', conteudo, hash: h.id, fecharRotulo: 'Fechar detalhes' });
    dlg.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
      dlg.querySelectorAll('.tab').forEach((o) => {
        const on = o === t;
        o.classList.toggle('on', on);
        o.setAttribute('aria-selected', on);
      });
      dlg.querySelectorAll('.pane').forEach((p) => { p.hidden = p.dataset.painel !== t.dataset.aba; });
    }));
  }

  // ---------------------------------------------------------------------
  // Requisito não funcional
  // ---------------------------------------------------------------------
  function abrirRnf(id) {
    const r = rnf(id);
    if (!r) return;
    const ligadas = r.todasAsHistorias ? [] : DADOS.historias.filter((h) => h.rnfs.includes(r.id));
    const conteudo =
      '<div class="dh"><div><span class="k mono" style="font-size: 13px">' + r.id + '</span>' +
      '<h2 style="margin: 2px 0 8px; border: 0; padding: 0">' + esc(r.nome) + '</h2></div>' + botaoFechar + '</div>' +
      '<p class="story">' + esc(r.descricao) + '</p>' +
      '<dl class="dl"><div class="dlr"><dt>Classificação</dt><dd>' + esc(r.classificacao) + '</dd></div>' +
      '<div class="dlr"><dt>Critério verificável</dt><dd>' + esc(r.criterio) + '</dd></div></dl>' +
      (r.situacao ? '<h3 style="margin-top: 16px">Situação da verificação</h3><p class="note">' + esc(r.situacao) + '</p>' : '') +
      (r.condicoes ? '<h3 style="margin-top: 16px">Condições de aceitação</h3><ol class="ol">' +
        r.condicoes.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ol>' : '') +
      (r.verificacao ? '<h3 style="margin-top: 16px">Protocolo de verificação</h3><ol class="ol">' +
        r.verificacao.map((v) => '<li>' + esc(v) + '</li>').join('') + '</ol>' : '') +
      (r.protocoloComum ? '<h3 style="margin-top: 16px">Protocolo comum de desempenho Android</h3><ol class="ol">' +
        DADOS.protocolosRnf[r.protocoloComum].map((v) => '<li>' + esc(v) + '</li>').join('') + '</ol>' : '') +
      (r.fontes ? '<h3 style="margin-top: 16px">Fontes</h3><ul class="ol">' +
        r.fontes.map((f) => '<li><a class="lnk" href="' + esc(f.url) + '" target="_blank" rel="noopener">' +
          esc(f.titulo) + '</a></li>').join('') + '</ul>' : '') +
      (r.verificacao ? '<p><a class="lnk" href="' + url('dor-e-dod/#metodos-de-verificacao') + '">Consultar o registro de evidências do DoD</a></p>' : '') +
      '<h3 style="margin-top: 16px">Histórias ligadas</h3>' +
      (r.todasAsHistorias ? '<p style="margin: 0 0 8px">Vale para todas as histórias. Abaixo, a situação nas do MVP.</p>' : '') +
      // O vínculo mostra que o RNF se aplica; a coluna diz se o atendimento foi verificado.
      '<div class="tblw"><table class="vrnf"><thead><tr><th scope="col">História</th><th scope="col">Situação neste vínculo</th></tr></thead><tbody>' +
      (r.todasAsHistorias ? DADOS.historias.filter(noMvp) : ligadas).map((h) =>
        '<tr><td>' + chipHistoria(h) + ' ' + esc(h.nome) + '</td><td>' + resultadoDor(situacaoVinculo(h, r.id)) + '</td></tr>').join('') +
      '</tbody></table></div>' +
      '<p class="state" style="margin-top: 6px">Verificado: a evidência do critério 2 do DoD da história cita este RNF. Não medido e sem ensaio físico: fora do DoD por enquanto.</p>';
    abrirDialogo({ rotulo: r.nome, conteudo, hash: r.id, fecharRotulo: 'Fechar requisito' });
  }

  // Botão pequeno com o código da história (preenchido quando está no MVP).
  function chipHistoria(h) {
    if (typeof h === 'string') h = historia(h);
    return '<button class="rfb mono' + (noMvp(h) ? ' on' : '') + '" type="button" title="' + esc(h.nome) +
      '" data-historia="' + h.id + '">' + h.id + '</button>';
  }

  // ---------------------------------------------------------------------
  // Página DoR e DoD: critérios do DoR e os quadros de aplicação no MVP
  // ---------------------------------------------------------------------
  const criteriosDor = document.getElementById('criterios-dor');
  if (criteriosDor) {
    criteriosDor.innerHTML = DADOS.dorCriterios.map((c) =>
      '<li><b>' + esc(c.titulo) + ':</b> ' + esc(c.descricao.charAt(0).toLowerCase() + c.descricao.slice(1)) +
      ' <span class="state">' + (c.admiteExcecao ? 'Admite exceção autorizada.' : 'Sem exceção.') + '</span></li>').join('');
  }

  // Uma tabela só, com todas as histórias do MVP na situação atual. A iteração
  // fica como coluna, na ordem das iterações e, dentro delas, na de DADOS.historias.
  const historiasDoMvp = () => DADOS.historias.filter(noMvp)
    .map((h, ordem) => ({ h, ordem }))
    .sort((a, b) => a.h.iteracao - b.h.iteracao || a.ordem - b.ordem)
    .map(({ h }) => h);

  const quadroDor = document.getElementById('quadro-dor');
  if (quadroDor) {
    const SIGLA = { 'SIM': 'S', 'NÃO': 'N', 'N/A': 'N/A' };
    const hs = historiasDoMvp();
    const prontas = hs.filter((h) => DADOS.dorAtendido.includes(h.id)).length;
    const conferencias = [...new Set(hs.map((h) => (DADOS.aplicacaoDor[h.id] || {}).conferencia).filter(Boolean))];
    const atualizacoes = [...new Set(hs.map((h) => (DADOS.aplicacaoDor[h.id] || {}).atualizadoEm).filter(Boolean))];
    const linhas = hs.map((h) => {
      const criterios = (DADOS.aplicacaoDor[h.id] || {}).criterios || {};
      return '<tr><th scope="row">' + chipHistoria(h) + '</th><td>' + h.iteracao + '</td>' +
        DADOS.dorCriterios.map((c) => {
          const r = criterios[c.id] || {};
          const texto = r.excecao && r.resultado === 'NÃO' ? 'E' : (SIGLA[r.resultado] || '?');
          const classe = { S: 'r-sim', N: 'r-nao', E: 'r-exc', 'N/A': 'r-na' }[texto] || 'r-nc';
          return '<td><span class="rdor ' + classe + '" title="' + esc(c.titulo + ': ' + (r.resultado || 'Não conferido')) + '">' + texto + '</span></td>';
        }).join('') +
        '<td>' + resultadoDor(DADOS.situacaoDor(h.id)) + '</td></tr>';
    }).join('');
    quadroDor.innerHTML =
      '<p class="state" style="margin: 0 0 8px">' + prontas + ' de ' + hs.length + ' histórias do MVP prontas</p>' +
      '<div class="tblw" tabindex="0" role="region" aria-label="Aplicação do DoR nas histórias do MVP"><table class="qdor">' +
      '<thead><tr><th scope="col">HU</th><th scope="col" title="Iteração planejada">Iteração</th>' + DADOS.dorCriterios.map((c) =>
        '<th scope="col" title="' + esc(c.titulo) + '">' + c.id + '</th>').join('') +
      '<th scope="col">Situação</th></tr></thead><tbody>' + linhas + '</tbody></table></div>' +
      '<p class="state" style="margin-top: 10px">S sim · N não · E não, com exceção autorizada · N/A não se aplica · ? não conferido. Os números das colunas seguem a ordem dos critérios acima.' +
        (conferencias.length ? ' Conferências: ' + esc(conferencias.join('; ')) + '.' : ' Conferência ainda não registrada.') +
        (atualizacoes.length ? ' Registros atualizados em ' + esc(atualizacoes.join('; ')) + '.' : '') + '</p>';
  }

  // Situação de uma história no DoD: Verificada com todos os critérios aprovados
  // (ou N/A), Reprovada com algum reprovado, Em verificação no resto.
  function situacaoDod(id) {
    const criterios = (DADOS.aplicacaoDod[id] || {}).criterios || {};
    const resultados = DADOS.dodCriterios.map((c) => (criterios[c.id] || {}).resultado);
    if (resultados.includes('Reprovado')) return 'Reprovada';
    return resultados.every((r) => r === 'Aprovado' || r === 'N/A') ? 'Verificada' : 'Em verificação';
  }

  const quadroDod = document.getElementById('quadro-dod');
  if (quadroDod) {
    const SIGLA = { 'Aprovado': 'S', 'Reprovado': 'N', 'N/A': 'N/A' };
    const hs = historiasDoMvp();
    const verificadas = hs.filter((h) => situacaoDod(h.id) === 'Verificada').length;
    const linhas = hs.map((h) => {
      const criterios = (DADOS.aplicacaoDod[h.id] || {}).criterios || {};
      return '<tr><th scope="row">' + chipHistoria(h) + '</th><td>' + h.iteracao + '</td>' +
        DADOS.dodCriterios.map((c) => {
          const r = criterios[c.id] || {};
          const texto = SIGLA[r.resultado] || '?';
          const classe = { S: 'r-sim', N: 'r-nao', 'N/A': 'r-na' }[texto] || 'r-nc';
          return '<td><span class="rdor ' + classe + '" title="' + esc(c.titulo + ': ' + (r.resultado || 'Não verificado')) + '">' + texto + '</span></td>';
        }).join('') +
        '<td>' + resultadoDor(situacaoDod(h.id)) +
          (situacaoDod(h.id) === 'Verificada' && semMedicao(h).length
            ? '<span class="state" style="display: block">sem medir ' + semMedicao(h).join(' e ') + '</span>' : '') + '</td></tr>';
    }).join('');
    quadroDod.innerHTML =
      '<p class="state" style="margin: 0 0 8px">' + verificadas + ' de ' + hs.length + ' histórias do MVP verificadas</p>' +
      '<div class="tblw" tabindex="0" role="region" aria-label="Aplicação do DoD nas histórias do MVP"><table class="qdor qdod">' +
      '<thead><tr><th scope="col">HU</th><th scope="col" title="Iteração planejada">Iteração</th>' + DADOS.dodCriterios.map((c) =>
        '<th scope="col" title="' + esc(c.titulo) + '">' + c.id + '</th>').join('') +
      '<th scope="col">Situação</th></tr></thead><tbody>' + linhas + '</tbody></table></div>' +
    '<p class="state" style="margin-top: 10px">S aprovado · N reprovado · N/A não se aplica · ? não verificado. Os números das colunas seguem a ordem dos critérios acima. ' +
    '"Sem medir" marca os RNFs de tempo de resposta ligados à história, que ficam fora do DoD por enquanto: a história está verificada, mas esses RNFs continuam pendentes. ' +
    'Uma história concluída no quadro Kanban tem o código integrado, e a situação aqui é a verificação da equipe. A validação com a cliente vale só para requisitos de saúde, fica fora do DoD e aparece na árvore como "Cliente".</p>';
  }

  // ---------------------------------------------------------------------
  // Cliques e endereço
  // ---------------------------------------------------------------------
  document.addEventListener('click', (e) => {
    const alvo = e.target.closest('[data-fechar], [data-historia], [data-rnf], [data-dialogo]');
    if (!alvo) return;
    if ('fechar' in alvo.dataset) fecharDialogo();
    else if (alvo.dataset.historia) abrirHistoria(alvo.dataset.historia, alvo.hasAttribute('data-dor') ? 'pro' : undefined);
    else if (alvo.dataset.rnf) abrirRnf(alvo.dataset.rnf);
    else if (alvo.dataset.dialogo) abrirTemplate(alvo.dataset.dialogo);
  });

  function abrirPeloEndereco() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    if (historia(id)) abrirHistoria(id);
    else if (rnf(id)) abrirRnf(id);
    else abrirTemplate(id);
  }
  window.addEventListener('hashchange', abrirPeloEndereco);
  abrirPeloEndereco();

  return {
    RAIZ, pagina, esc, url, tempo, video, historia, rnf, caracteristica, noMvp, noBacklog, naIteracaoAtual,
    responsavel, noQuadro, statusCp, chipStatus,
    MOSCOW, abrirDialogo, fecharDialogo, abrirHistoria, abrirRnf, chipHistoria, botaoFechar,
    situacaoDod, resultadoDor, estadosHistoria, estadosFolha, estadosCp, situacaoVinculo, semMedicao, validacaoCliente, ehSaude
  };
})();
