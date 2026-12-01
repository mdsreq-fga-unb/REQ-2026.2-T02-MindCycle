// ===== Entregas e cronograma: linha do tempo e painel de fases =====

(() => {
  const { esc, url, video, tempo, abrirDialogo, botaoFechar, chipHistoria,
    noMvp, noQuadro, situacaoDod, resultadoDor, validacaoCliente, ehSaude } = MC;
  const $ = (id) => document.getElementById(id);
  const dia = (iso) => Date.parse(iso + 'T00:00:00Z');
  const ini = dia(DADOS.inicioDoSemestre), fim = dia(DADOS.fimDoSemestre), total = fim - ini;
  const pct = (t) => ((t - ini) / total * 100).toFixed(2);

  // ---- Linha do tempo: o traço vertical é o dia de hoje -----------------
  const agora = new Date();
  const hoje = Math.min(Math.max(Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate()), ini), fim);
  const hojeTexto = new Date(hoje).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  const fmt = (t) => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' });

  const linha = $('linha-do-tempo');
  linha.setAttribute('aria-label', 'Linha do tempo de ' + fmt(ini) + ' a ' + fmt(fim) +
    ' de 2026, com a data de hoje marcada em ' + fmt(hoje));
  linha.innerHTML = DADOS.cronograma.map((g) =>
    '<div class="gr"><span>' + esc(g.nome) + '</span><div class="track"><div class="bar' + (g.fechamento ? ' f' : '') +
    '" style="left: ' + pct(dia(g.inicio)) + '%; width: ' + ((dia(g.fim) - dia(g.inicio)) / total * 100).toFixed(2) + '%"></div>' +
    '<div class="now" style="left: ' + pct(hoje) + '%"></div></div></div>').join('');
  $('hoje').textContent = 'Traço vertical: hoje, ' + hojeTexto;

  // ---- Painel de fases --------------------------------------------------
  let fase = 1;

  function desenharPainel() {
    const cab = '<span></span>' + DADOS.fases.map((f, i) =>
      '<button class="mxh' + (i === fase ? ' on' : '') + '" type="button" data-fase="' + i + '" aria-pressed="' + (i === fase) + '">' +
      '<b>' + esc(f.nome) + '</b><small>' + esc(f.rotulo) + '</small></button>').join('');
    const linhas = DADOS.atividades.map((a, ai) => '<span class="mxl">' + esc(a) + '</span>' + DADOS.fases.map((f, fi) => {
      const n = f.praticas.filter((p) => p.atividade === ai).reduce((s, p) => s + p.tecnicas.length, 0);
      return '<span class="mxc' + (fi === fase ? ' on' : '') + (n ? '' : ' none') + '">' + (n || '–') + '</span>';
    }).join('')).join('');
    $('painel-fases').innerHTML = cab + linhas;

    const f = DADOS.fases[fase];
    $('fase-nome').textContent = f.nome + ' · ' + f.rotulo;
    $('fase-foco').textContent = f.foco;
    $('fase-iteracoes').innerHTML = f.iteracoes.map((it, i) =>
      '<button class="card cardb iter' + (it.atual ? ' cur' : '') + '" type="button" data-iteracao="' + i + '">' +
      '<span class="state">' + esc(it.estado) + '</span><b class="cardt">' + esc(it.nome) + '</b>' +
      '<span class="mono" style="font-size: 13px; color: var(--mut)">' + esc(it.periodo) + '</span>' +
      '<span class="cardg">' + (it.evidencias.length ? it.evidencias.length + ' evidências' : 'Ver iteração') + ' →</span></button>').join('');
  }

  // Planejado × realizado. Campo sem fonte aparece como sem registro, para a
  // lacuna ficar visível, inclusive quando falta o registro inteiro. Só a
  // iteração ainda prevista não tem o que registrar. As histórias planejadas e
  // o DoR vêm do catálogo.
  function registro(it) {
    const r = it.registro || {};
    // Só aparece o campo que tem registro.
    const linha = (rotulo, valor) => valor ? '<div class="dlr"><dt>' + rotulo + '</dt><dd>' + valor + '</dd></div>' : '';
    // Histórias feitas: as HUs dos PRs de história da iteração (tipo "PR #…") e as planejadas para ela.
    const ids = new Set(DADOS.historias.filter((h) => h.iteracao === it.numero).map((h) => h.id));
    it.evidencias.filter((e) => /^PR #/.test(e.tipo)).forEach((e) => (e.titulo.match(/HU\d{2}/g) || []).forEach((id) => ids.add(id)));
    const feitas = DADOS.historias.filter((h) => ids.has(h.id)).sort((a, b) => a.id.localeCompare(b.id));
    const corpo =
      linha('Compromisso', r.compromisso && esc(r.compromisso)) +
      linha(it.estado === 'Prevista' ? 'Histórias planejadas' : 'Histórias feitas', feitas.length && '<div class="rfl">' + feitas.map(chipHistoria).join('') + '</div>') +
      linha('Responsáveis', r.responsaveis && esc(r.responsaveis)) +
      linha('Resultado', r.resultado && esc(r.resultado)) +
      linha('Pendências', r.pendencias && r.pendencias.length && r.pendencias.map(esc).join('<br>')) +
      linha('Decisão para a próxima', r.decisaoProxima && esc(r.decisaoProxima));
    return corpo ? '<h3 style="margin-top: 18px">Planejado e realizado</h3><dl class="dl">' + corpo + '</dl>' : '';
  }

  function abrirIteracao(i) {
    const f = DADOS.fases[fase], it = f.iteracoes[i];
    const link = (e) => /^https?:/.test(e.link) ? e.link : url(e.link);
    const externo = (e) => /^https?:/.test(e.link) ? ' target="_blank" rel="noopener"' : '';
    abrirDialogo({
      rotulo: it.nome,
      fecharRotulo: 'Fechar iteração',
      reabrir: () => abrirIteracao(i),
      conteudo:
        '<div class="dh"><div><span class="phase">' + esc(f.nome) + '</span>' +
        '<h2 style="margin: 2px 0 4px; border: 0; padding: 0">' + esc(it.nome) + '</h2>' +
        '<span class="mono state">' + esc(it.periodo) + ' · ' + esc(it.estado) + '</span></div>' + botaoFechar + '</div>' +
        '<p style="margin: 14px 0 0">' + esc(it.objetivo) + '</p>' +
        (it.nota ? '<p class="note" style="margin: 10px 0 0">' + esc(it.nota) + '</p>' : '') +
        registro(it) +
        '<h3 style="margin-top: 18px">Evidências</h3>' +
        (it.evidencias.length ? '' : '<p class="ph" style="margin: 0">Sem evidência publicada ainda.</p>') +
        '<div class="evg">' + it.evidencias.map((e) =>
          '<a class="evb" href="' + esc(link(e)) + '"' + externo(e) + '><span class="evk">' + esc(e.tipo) + '</span><b>' +
          esc(e.titulo) + '</b></a>').join('') + '</div>' +
        '<h3 style="margin-top: 18px">Técnicas da fase</h3>' +
        '<dl class="dl">' + f.praticas.map((p) =>
          '<div class="dlr"><dt>' + esc(DADOS.atividades[p.atividade]) + '</dt><dd>' + esc(p.tecnicas.join(', ')) + '</dd></div>').join('') +
        '</dl>'
    });
  }

  // ---- Riscos investigados ---------------------------------------------
  // O efeito das investigações que mexeram numa história vem do histórico dela.
  const chipRnf = (id) => '<button class="rfb mono" type="button" data-rnf="' + id + '">' + id + '</button>';
  const celula = (texto, aberto, vazio) => texto
    ? '<td' + (aberto ? ' class="ph"' : '') + '>' + texto + '</td>'
    : '<td class="ph">' + vazio + '</td>';
  $('riscos').innerHTML = DADOS.riscos.map((r) => {
    // Correções de texto (correcao: true) e critérios completados depois
    // (foraDoRisco: true) ficam no histórico, mas não são efeito do risco.
    const efeito = r.efeitoEm ? DADOS.historico[r.efeitoEm].filter((e) => !e.correcao && !e.foraDoRisco).map((e) => e.alteracao).join(' ') : r.efeito;
    const trecho = r.video ? ' <a class="time mono" href="' + esc(video(r.video.id, r.video.tempo)) +
      '" target="_blank" rel="noopener" aria-label="Abrir o vídeo da reunião em ' + tempo(r.video.tempo) + '">▶ ' +
      tempo(r.video.tempo) + '</a>' : '';
    const ligados = r.historias.map(chipHistoria).concat(r.rnfs.map(chipRnf));
    return '<tr><td>' + esc(r.risco) + '</td>' +
      celula(r.quando && esc(r.quando) + trecho, false, 'Sem investigação técnica registrada') +
      celula(r.resultado && esc(r.resultado), r.aberto, 'Sem registro') +
      celula(efeito && esc(efeito), r.aberto, 'Sem registro') +
      '<td><span class="tag ' + (r.aberto ? 'tcor' : 'fill') + '" style="margin: 0">' + (r.aberto ? 'Aberto' : 'Encerrado') + '</span></td>' +
      '<td>' + (ligados.length ? '<div class="rfl">' + ligados.join('') + '</div>' : '') + '</td></tr>';
  }).join('');

  // ---- Execução depois do replanejamento (issue #152) -------------------
  // Para cada história do MVP: a iteração planejada, o dia em que o PR entrou
  // na main e os três estados da árvore (Quadro, DoD e Cliente), lidos de
  // kanban.js, aplicacaoDod e validacaoCliente.
  const corpoExecucao = $('execucao-historias');
  if (corpoExecucao && DADOS.execucao) {
    const repo = 'https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/pull/';
    const paraData = (d) => d.split('/').reverse().join('');
    const mvp = DADOS.historias.filter(noMvp).sort((a, b) => a.iteracao - b.iteracao || a.id.localeCompare(b.id));
    const numeroPr = (id) => (((DADOS.aplicacaoDod[id] || {}).versao || '').match(/PR #(\d+)/) || [])[1];
    // A data mais recente entre os critérios do DoD da história.
    const ultimaVerificacao = (id) => Object.values((DADOS.aplicacaoDod[id] || {}).criterios || {})
      .map((c) => c.data).filter(Boolean).sort((a, b) => paraData(a).localeCompare(paraData(b))).pop();
    corpoExecucao.innerHTML = mvp.map((h) => {
      const q = noQuadro(h.id);
      const pr = numeroPr(h.id);
      const verificada = ultimaVerificacao(h.id);
      return '<tr><td>' + chipHistoria(h) + ' ' + esc(h.nome) + '</td>' +
        '<td>Iteração ' + h.iteracao + '</td>' +
        '<td>' + esc(DADOS.execucao.integradaEm[h.id] || 'Sem registro') +
          (pr ? ' · <a href="' + repo + pr + '" target="_blank" rel="noopener">PR #' + pr + '</a>' : '') + '</td>' +
        '<td>' + (q ? esc(q.rotulo) : 'Sem issue no quadro') + '</td>' +
        '<td>' + resultadoDor(situacaoDod(h.id)) +
          (verificada ? '<span class="state" style="display: block">registro até ' + esc(verificada) + '</span>' : '') + '</td>' +
        '<td>' + resultadoDor(validacaoCliente(h.id)) + '</td></tr>';
    }).join('');

    // Resumo da Iteração 7, montado da tabela para não repetir números à mão.
    const da7 = mvp.filter((h) => h.iteracao === 7);
    const lista = (hs) => hs.map((h) => h.id).join(', ');
    const porDod = (s) => da7.filter((h) => situacaoDod(h.id) === s);
    const antes = da7.filter((h) => paraData(DADOS.execucao.integradaEm[h.id] || '99999999') < '20261117');
    const saudePendente = da7.filter((h) => ehSaude(h.id) && validacaoCliente(h.id) !== 'Validado');
    const partes = [
      ['Verificadas no DoD', porDod('Verificada')],
      ['Em verificação no DoD', porDod('Em verificação')],
      ['Reprovadas no DoD', porDod('Reprovada')],
      ['Dependem da validação com a cliente (saúde, ainda não validadas por completo)', saudePendente]
    ].filter(([, hs]) => hs.length);
    $('execucao-iteracao-7').innerHTML =
      '<li>Das ' + da7.length + ' histórias planejadas, ' + antes.length + ' já estavam integradas na main antes de 17/11/2026, e nenhuma história entrou na main durante a semana.</li>' +
      partes.map(([rotulo, hs]) => '<li>' + rotulo + ': ' + hs.length + ' (' + esc(lista(hs)) + ').</li>').join('');

    // Pedidos da validação de 25/11/2026, contados por situação.
    const pedidos = (DADOS.pedidosCliente || {}).itens || [];
    const conta = (s) => pedidos.filter((p) => p.situacao === s).length;
    $('execucao-pedidos').textContent = pedidos.length + ' pedidos sobre histórias que já existem: ' +
      conta('A implementar') + ' a implementar, ' + conta('Em decisão') + ' em decisão e ' + conta('Para depois') + ' para depois.';
  }

  $('painel-fases').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fase]');
    if (!b) return;
    fase = Number(b.dataset.fase);
    desenharPainel();
    $('painel-fases').querySelector('[data-fase="' + fase + '"]').focus();
  });
  $('fase-iteracoes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-iteracao]');
    if (b) abrirIteracao(Number(b.dataset.iteracao));
  });

  desenharPainel();
})();
