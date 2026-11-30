// ===== MVP: números, jornada e cobertura =====
//
// Implementada e verificada saem do registro do DoD (aplicacaoDod); a validação
// com a cliente, de DADOS.validacaoCliente (só requisitos de saúde); a jornada,
// as ligações e as pendências vêm de DADOS.mvp.

(() => {
  const { esc, url, noMvp, chipHistoria, situacaoDod, validacaoCliente, ehSaude } = MC;
  const M = DADOS.mvp;
  const mvp = DADOS.historias.filter(noMvp);
  const registro = (id) => DADOS.aplicacaoDod[id] || {};

  const pr = (id) => ((registro(id).versao || '').match(/PR #(\d+)/) || [])[1];

  // Números do topo, tirados dos dados para não ficarem desatualizados.
  const preencher = (nome, valor) => document.querySelectorAll('[data-conta="' + nome + '"]')
    .forEach((el) => { el.textContent = valor; });
  preencher('mvp', mvp.length);
  preencher('total', DADOS.historias.length);
  preencher('fora', DADOS.historias.length - mvp.length);
  preencher('validadas', mvp.filter((h) => h.validadaCliente).length);
  preencher('implementadas', mvp.filter((h) => pr(h.id)).length);
  preencher('verificadas', mvp.filter((h) => situacaoDod(h.id) === 'Verificada').length);
  document.getElementById('versao-mvp').textContent = M.versao;
  document.getElementById('atualizado-mvp').textContent = M.atualizadoEm;

  // Jornada: cada etapa com suas histórias e quantas passaram no DoD.
  const chips = (ids) => '<div class="rfl">' + ids.map(chipHistoria).join('') + '</div>';
  document.getElementById('jornada').innerHTML = M.jornada.map((etapa, i) => {
    const ok = etapa.historias.filter((id) => situacaoDod(id) === 'Verificada').length;
    const saude = etapa.historias.filter(ehSaude);
    const validadas = saude.filter((id) => validacaoCliente(id) === 'Validado').length;
    return '<li><span class="dot">' + (i + 1) + '</span><b>' + esc(etapa.titulo) + '</b>' + chips(etapa.historias) +
      '<span class="state">' + ok + ' de ' + etapa.historias.length + ' verificadas' +
      (saude.length ? ' · ' + validadas + (saude.length > 1 ? ' das ' + saude.length + ' de saúde validadas' : ' de 1 de saúde validada') + ' pela cliente' : '') + '</span></li>';
  }).join('');
  document.getElementById('percurso').innerHTML = 'Em todo o percurso: linguagem acolhedora, sem cobrança. ' +
    M.emTodoOPercurso.map(chipHistoria).join(' ');

  document.getElementById('ligacoes').innerHTML = M.ligacoes.map((l) =>
    '<tr><th scope="row"><span class="ligc">' + chipHistoria(l.de) + '<span aria-label="para">→</span>' + chipHistoria(l.para) + '</span></th>' +
    '<td>' + esc(l.comportamento) + '</td><td class="state">' + esc(l.evidencia) + '</td></tr>').join('');

  document.getElementById('limites').innerHTML = M.limites.map((t) => '<li>' + esc(t) + '</li>').join('');
  document.getElementById('fora').innerHTML = DADOS.historias.filter((h) => !noMvp(h))
    .sort((a, b) => (a.id < b.id ? -1 : 1)).map(chipHistoria).join('');

  // Cada quadrado é uma história; a linha abre a característica na árvore.
  document.getElementById('cobertura').innerHTML = DADOS.caracteristicas.map((c) => {
    const todas = DADOS.historias.filter((h) => h.caracteristica === c.id);
    const dentro = todas.filter(noMvp).length;
    const quadrados = todas.map((h, i) => '<i class="sq' + (i < dentro ? ' on' : '') + '"></i>').join('');
    return '<a class="covr" href="' + esc(url('?cp=' + c.id + '&filtro=mvp')) + '" aria-label="' +
      esc(c.id + ', ' + c.nome + ': ' + dentro + ' de ' + todas.length + ' no MVP. Abrir na árvore.') + '">' +
      '<span class="k mono">' + c.id + '</span><span class="covn">' + esc(c.nome) + '</span>' +
      '<span class="waf" aria-hidden="true">' + quadrados + '</span>' +
      '<b class="mono covc">' + dentro + '/' + todas.length + '</b></a>';
  }).join('');
})();
