// ===== Requisitos: a árvore do problema até as histórias =====
//
// O problema e os objetivos estão no HTML da página; daqui saem as
// características, as histórias da característica escolhida, os filtros e a
// busca. O estado fica no endereço (?cp=CP4&filtro=mvp), para o link abrir
// a mesma visão; ?hl=HU13 destaca uma história ("Ver na árvore").

(() => {
  const { esc, noMvp } = MC;
  const params = new URLSearchParams(location.search);
  // Filtros da árvore. Além de todas e do MVP, três recortes do MVP para
  // acompanhar o que falta (issues #150, #151 e #153):
  //   dod      DoD reprovado ou em verificação;
  //   cliente  requisito de saúde ainda não validado com a cliente;
  //   ajustes  com ajuste pedido pela cliente que falta implementar.
  const aImplementar = (h) => ((DADOS.pedidosCliente || {}).itens || [])
    .some((p) => p.situacao === 'A implementar' && p.historias.includes(h.id));
  const REGRA = {
    all: () => true,
    mvp: noMvp,
    dod: (h) => noMvp(h) && MC.situacaoDod(h.id) !== 'Verificada',
    cliente: (h) => noMvp(h) && MC.ehSaude(h.id) && MC.validacaoCliente(h.id) !== 'Validado',
    ajustes: (h) => noMvp(h) && aImplementar(h)
  };
  const FILTROS = Object.keys(REGRA);
  const VAZIO = {
    mvp: 'Nenhuma história desta característica está no MVP: a contribuição dela fica fora do recorte inicial. Em "Todas", aparecem as histórias planejadas para depois.',
    dod: 'Nenhuma história do MVP desta característica com DoD pendente.',
    cliente: 'Nenhum requisito de saúde do MVP desta característica com validação pendente com a cliente.',
    ajustes: 'Nenhuma história do MVP desta característica com ajuste pedido pela cliente a implementar.'
  };
  const estado = {
    cp: DADOS.caracteristicas.some((c) => c.id === params.get('cp')) ? params.get('cp') : 'CP1',
    filtro: FILTROS.includes(params.get('filtro')) ? params.get('filtro') : 'all',
    destaque: params.get('hl'),
    busca: ''
  };

  // Posição horizontal de cada nó no desenho das ligações (0 a 700).
  const X_OE = { OE1: 150, OE2: 350, OE3: 550 };
  const xCp = (id) => 50 + 100 * DADOS.caracteristicas.findIndex((c) => c.id === id);

  const passa = (h) => REGRA[estado.filtro](h);
  const conta = (f) => DADOS.historias.filter(f).length;

  const $ = (id) => document.getElementById(id);
  const ferramentas = $('ferramentas');

  // Rodapé da folha: os três estados da história (quadro Kanban, DoD e
  // validação com a cliente, em site.js) e quem está atribuída à issue no quadro.
  function rodapeQuadro(h) {
    const cartao = MC.noQuadro(h.id);
    const estados = MC.estadosFolha(h);
    if (!estados && !(cartao && cartao.responsaveis.length)) return '';
    return '<span class="qrod">' + estados +
      (cartao && cartao.responsaveis.length ? '<span class="qquem">' + esc(MC.responsavel(h)) + '</span>' : '') + '</span>';
  }

  function folha(h) {
    const cls = (noMvp(h) ? '' : ' off') + (estado.destaque === h.id ? ' hl' : '');
    return '<button class="leaf' + cls + '" type="button" data-historia="' + h.id + '">' +
      '<span class="k mono">' + h.id + '</span><span>' + esc(h.nome) + '</span>' + rodapeQuadro(h) + '</button>';
  }

  function desenharFiltros() {
    ferramentas.querySelectorAll('.btn').forEach((b) => b.remove());
    const rotulos = {
      all: 'Todas (' + DADOS.historias.length + ')',
      mvp: 'MVP (' + conta(noMvp) + ')',
      dod: 'DoD pendente (' + conta(REGRA.dod) + ')',
      cliente: 'Validação pendente com a cliente (' + conta(REGRA.cliente) + ')',
      ajustes: 'Ajustes da cliente a implementar (' + conta(REGRA.ajustes) + ')'
    };
    FILTROS.forEach((k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn f-' + k + (estado.filtro === k ? ' on' : '');
      b.setAttribute('aria-pressed', estado.filtro === k);
      b.textContent = rotulos[k];
      b.addEventListener('click', () => { estado.filtro = k; estado.destaque = null; irParaCpComHistoria(); atualizar(); });
      ferramentas.appendChild(b);
    });
  }

  function desenharArvore() {
    const sel = MC.caracteristica(estado.cp);
    const oeX = X_OE[sel.objetivo], cpX = xCp(sel.id);

    document.querySelectorAll('.node.oe').forEach((n) => n.classList.toggle('on', n.dataset.oe === sel.objetivo));
    $('caminho-oe').setAttribute('d', 'M350 0V20H' + oeX + 'V40');
    $('caminho-cp').setAttribute('d', 'M' + oeX + ' 0V20H' + cpX + 'V40');

    $('caracteristicas').innerHTML = DADOS.caracteristicas.map((c) => {
      const todas = DADOS.historias.filter((h) => h.caracteristica === c.id);
      const on = c.id === estado.cp;
      return '<button class="node cp' + (on ? ' on' : '') + '" type="button" data-cp="' + c.id + '" aria-pressed="' + on + '">' +
        '<span class="k mono">' + c.id + (c.habilitadora ? ' · hab.' : '') + '</span><span>' + esc(c.nome) + '</span>' +
        '<span class="c">' + todas.filter(passa).length + ' de ' + todas.length + ' HUs</span>' + MC.estadosCp(c.id) + '</button>';
    }).join('');

    const linhas = DADOS.historias.filter((h) => h.caracteristica === estado.cp && passa(h));
    const n = linhas.length;
    $('folhas').innerHTML = n === 0 ? '' :
      '<svg class="w" viewBox="0 0 700 40" preserveAspectRatio="none" aria-hidden="true"><path class="ln a" d="' +
      linhas.map((h, i) => 'M' + cpX + ' 0V20H' + ((i + 0.5) / n * 700) + 'V40').join('') + '"></path></svg>' +
      '<div class="leafs" style="grid-template-columns: repeat(' + n + ', minmax(0, 1fr))">' +
      linhas.map((h) => '<div class="lc">' + folha(h) + (h.rnfs.length
        ? '<i class="stem" aria-hidden="true"></i><div class="rnfs">' +
          h.rnfs.map((r) => '<button class="rnfc mono" type="button" data-rnf="' + r + '">' + r + '</button>').join('') + '</div>'
        : '') + '</div>').join('') + '</div>';
    $('sem-folhas').hidden = n > 0;
    $('sem-folhas').textContent = VAZIO[estado.filtro] || 'Nenhuma história desta característica nesta visão.';
  }

  // Num filtro que deixa a característica escolhida vazia, abre a primeira que
  // tem alguma história no filtro.
  function irParaCpComHistoria() {
    const tem = (id) => DADOS.historias.some((h) => h.caracteristica === id && passa(h));
    if (tem(estado.cp)) return;
    const cp = DADOS.caracteristicas.find((c) => tem(c.id));
    if (cp) estado.cp = cp.id;
  }

  function desenharBusca() {
    const q = estado.busca.trim().toLowerCase();
    $('resultados').hidden = !q;
    $('arvore').hidden = !!q;
    if (!q) return;
    const achadas = DADOS.historias.filter((h) =>
      (h.id + ' ' + h.nome + ' Como usuária, quero ' + h.historia + '.').toLowerCase().includes(q) && passa(h));
    $('resultados-titulo').textContent = achadas.length + ' resultado(s)';
    $('resultados-lista').innerHTML = achadas.map(folha).join('');
  }

  function atualizar() {
    const p = new URLSearchParams();
    if (estado.cp !== 'CP1') p.set('cp', estado.cp);
    if (estado.filtro !== 'all') p.set('filtro', estado.filtro);
    if (estado.destaque) p.set('hl', estado.destaque);
    history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '') + location.hash);
    desenharFiltros();
    desenharArvore();
    desenharBusca();
  }

  $('caracteristicas').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cp]');
    if (!b) return;
    estado.cp = b.dataset.cp;
    estado.destaque = null;
    atualizar();
  });
  $('busca').addEventListener('input', (e) => { estado.busca = e.target.value; desenharBusca(); });

  if (!estado.destaque && params.get('filtro') && !params.get('cp')) irParaCpComHistoria();
  atualizar();
  if (estado.destaque) {
    const alvo = document.querySelector('.leaf.hl');
    if (alvo) alvo.scrollIntoView({ block: 'center' });
  }
})();
