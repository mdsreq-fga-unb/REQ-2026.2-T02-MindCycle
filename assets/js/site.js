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
    return '<span class="qs qs-' + c.classe + '" title="' + esc(titulo) + '">' + esc(c.rotulo) + '</span>';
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
            esc(s.decisao || 'Pendente de avaliação com a cliente e a usuária.') + '</p>' +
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
        'title="Abrir a issue no GitHub">Quadro: ' + esc(cartao.rotulo) + ' · #' + cartao.numero + '</a>');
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
      h.rnfs.forEach((r) => tags.push('<button class="ptag t-rnf" type="button" data-rnf="' + r + '">' + r + '</button>'));
    } else {
      tags.push('<button class="ptag t-rnf" type="button" data-rnf="RNF10">RNFs transversais</button>');
    }
    return tags.join('');
  }

  // Resultado de um critério do DoR como etiqueta colorida.
  const CLASSE_DOR = { 'SIM': 'r-sim', 'NÃO': 'r-nao', 'N/A': 'r-na', 'Pronta': 'r-sim',
    'Pronta com exceção': 'r-exc', 'Não pronta': 'r-nao', 'Verificada': 'r-sim', 'Reprovada': 'r-nao' };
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
      return '<details class="fold">' +
        '<summary class="foldh"><span><b>' + esc(titulo) + '</b><span class="state">' +
        esc(criterio.resultado || 'Não verificado') + '</span></span>' +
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
        '<div class="dlr"><dt>Avaliação externa</dt><dd>' + esc(aplicacao.avaliacaoExterna || 'Pendente') + '</dd></div>' +
      '</dl>' + itens.join('');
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
        (h.regras
          ? '<h3 style="margin-top: 16px">Regras de negócio</h3>' +
            '<p class="note" style="margin: 0 0 8px">' + esc(h.regras.situacao) + '</p>' +
            (h.regras.origem ? '<p><a class="lnk" href="https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/pull/' +
              esc(h.regras.origem) + '" target="_blank" rel="noopener">Origem: PR #' + esc(h.regras.origem) + '</a></p>' : '') +
            '<ol class="ol">' + h.regras.itens.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ol>' +
            (h.regras.pendencias
              ? '<h3 style="margin-top: 16px">Decisões pendentes</h3><ul class="ol">' +
                h.regras.pendencias.map((p) => '<li>' + esc(p) + '</li>').join('') + '</ul>' : '')
          : '') +
        cenariosValidacao(h) +
        (h.relacionadas && h.relacionadas.length
          ? '<h3 style="margin-top: 16px">Histórias relacionadas</h3><div class="rfl">' +
            h.relacionadas.map(chipHistoria).join('') + '</div>' : '') +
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
      (r.todasAsHistorias ? '<p style="margin: 0">Todas as histórias.</p>' : '') +
      '<div class="rfl">' + ligadas.map(chipHistoria).join('') + '</div>';
    abrirDialogo({ rotulo: r.nome, conteudo, hash: r.id, fecharRotulo: 'Fechar requisito' });
  }

  // Botão pequeno com o código da história (preenchido quando está no MVP).
  function chipHistoria(h) {
    if (typeof h === 'string') h = historia(h);
    return '<button class="rfb mono' + (noMvp(h) ? ' on' : '') + '" type="button" title="' + esc(h.nome) +
      '" data-historia="' + h.id + '">' + h.id + '</button>';
  }

  // ---------------------------------------------------------------------
  // Página DoR e DoD: critérios do DoR e quadro de aplicação por iteração
  // ---------------------------------------------------------------------
  const criteriosDor = document.getElementById('criterios-dor');
  if (criteriosDor) {
    criteriosDor.innerHTML = DADOS.dorCriterios.map((c) =>
      '<li><b>' + esc(c.titulo) + ':</b> ' + esc(c.descricao.charAt(0).toLowerCase() + c.descricao.slice(1)) +
      ' <span class="state">' + (c.admiteExcecao ? 'Admite exceção autorizada.' : 'Sem exceção.') + '</span></li>').join('');
  }

  const quadroDor = document.getElementById('quadro-dor');
  if (quadroDor) {
    const SIGLA = { 'SIM': 'S', 'NÃO': 'N', 'N/A': 'N/A' };
    const iteracoes = [...new Set(DADOS.historias.filter(noMvp).map((h) => h.iteracao))].sort((a, b) => a - b);
    quadroDor.innerHTML = iteracoes.map((n) => {
      const hs = DADOS.historias.filter((h) => h.iteracao === n);
      const prontas = hs.filter((h) => DADOS.dorAtendido.includes(h.id)).length;
      const conferencias = [...new Set(hs.map((h) => {
        const registro = DADOS.aplicacaoDor[h.id] || {};
        return registro.conferencia ? registro.conferencia + (registro.atualizadoEm ? ' · registros atualizados em ' + registro.atualizadoEm : '') : '';
      }).filter(Boolean))];
      const linhas = hs.map((h) => {
        const criterios = (DADOS.aplicacaoDor[h.id] || {}).criterios || {};
        return '<tr><th scope="row">' + chipHistoria(h) + '</th>' +
          DADOS.dorCriterios.map((c) => {
            const r = criterios[c.id] || {};
            const texto = r.excecao && r.resultado === 'NÃO' ? 'E' : (SIGLA[r.resultado] || '?');
            const classe = { S: 'r-sim', N: 'r-nao', E: 'r-exc', 'N/A': 'r-na' }[texto] || 'r-nc';
            return '<td><span class="rdor ' + classe + '" title="' + esc(c.titulo + ': ' + (r.resultado || 'Não conferido')) + '">' + texto + '</span></td>';
          }).join('') +
          '<td>' + resultadoDor(DADOS.situacaoDor(h.id)) + '</td></tr>';
      }).join('');
      return '<h4 style="margin: 18px 0 6px">Iteração ' + n + '</h4>' +
        '<p class="state" style="margin: 0 0 8px">' + prontas + ' de ' + hs.length + ' histórias prontas' +
        (conferencias.length ? ' · ' + esc(conferencias.join('; ')) : ' · conferência ainda não registrada') + '</p>' +
        '<div class="tblw" tabindex="0" role="region" aria-label="Aplicação do DoR na Iteração ' + n + '"><table class="qdor">' +
        '<thead><tr><th scope="col">HU</th>' + DADOS.dorCriterios.map((c) =>
          '<th scope="col" title="' + esc(c.titulo) + '">' + c.id + '</th>').join('') +
        '<th scope="col">Situação</th></tr></thead><tbody>' + linhas + '</tbody></table></div>';
    }).join('') +
    '<p class="state" style="margin-top: 10px">S sim · N não · E não, com exceção autorizada · N/A não se aplica · ? não conferido. Os números das colunas seguem a ordem dos critérios acima.</p>';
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
    const iteracoes = [...new Set(DADOS.historias.filter(noMvp).map((h) => h.iteracao))].sort((a, b) => a - b);
    quadroDod.innerHTML = iteracoes.map((n) => {
      const hs = DADOS.historias.filter((h) => h.iteracao === n);
      const verificadas = hs.filter((h) => situacaoDod(h.id) === 'Verificada').length;
      const linhas = hs.map((h) => {
        const criterios = (DADOS.aplicacaoDod[h.id] || {}).criterios || {};
        return '<tr><th scope="row">' + chipHistoria(h) + '</th>' +
          DADOS.dodCriterios.map((c) => {
            const r = criterios[c.id] || {};
            const texto = SIGLA[r.resultado] || '?';
            const classe = { S: 'r-sim', N: 'r-nao', 'N/A': 'r-na' }[texto] || 'r-nc';
            return '<td><span class="rdor ' + classe + '" title="' + esc(c.titulo + ': ' + (r.resultado || 'Não verificado')) + '">' + texto + '</span></td>';
          }).join('') +
          '<td>' + resultadoDor(situacaoDod(h.id)) + '</td></tr>';
      }).join('');
      return '<h4 style="margin: 18px 0 6px">Iteração ' + n + '</h4>' +
        '<p class="state" style="margin: 0 0 8px">' + verificadas + ' de ' + hs.length + ' histórias verificadas</p>' +
        '<div class="tblw" tabindex="0" role="region" aria-label="Aplicação do DoD na Iteração ' + n + '"><table class="qdor">' +
        '<thead><tr><th scope="col">HU</th>' + DADOS.dodCriterios.map((c) =>
          '<th scope="col" title="' + esc(c.titulo) + '">' + c.id + '</th>').join('') +
        '<th scope="col">Situação</th></tr></thead><tbody>' + linhas + '</tbody></table></div>';
    }).join('') +
    '<p class="state" style="margin-top: 10px">S aprovado · N reprovado · N/A não se aplica · ? não verificado. Os números das colunas seguem a ordem dos critérios acima.</p>';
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
    MOSCOW, abrirDialogo, fecharDialogo, abrirHistoria, abrirRnf, chipHistoria, botaoFechar
  };
})();
