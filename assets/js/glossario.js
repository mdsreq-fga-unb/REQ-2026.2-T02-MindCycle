// ===== Glossário: busca de termos (página Requisitos) =====
//
// Agrupa DADOS.glossario pela característica (CP) da primeira história de
// cada termo, na ordem da árvore; o termo sem história fica em "Geral". Dentro
// do grupo, a ordem é alfabética. Filtra enquanto a pessoa digita, pelo termo
// e pela definição, sem diferenciar maiúsculas nem acentos ("disposicao" acha
// "Disposição"). O trecho achado fica marcado, os termos cujo nome bate
// aparecem antes dos que só batem na definição e o grupo vazio some.

(() => {
  const lista = document.getElementById('glossario-lista');
  if (!lista) return;
  const { esc, chipHistoria, historia } = MC;
  const $ = (id) => document.getElementById(id);
  const campo = $('busca-termo');
  const termos = DADOS.glossario.slice().sort((a, b) => a.termo.localeCompare(b.termo, 'pt-BR'));

  // Tira acentos e caixa letra a letra, mantendo o tamanho do texto, para que
  // a posição achada no texto simplificado sirva para marcar o original.
  const base = (s) => s.split('').map((c) => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().charAt(0) || c).join('');

  function marcar(texto, q) {
    if (!q) return esc(texto);
    const b = base(texto);
    let saida = '', i = 0, k;
    while ((k = b.indexOf(q, i)) !== -1) {
      saida += esc(texto.slice(i, k)) + '<mark>' + esc(texto.slice(k, k + q.length)) + '</mark>';
      i = k + q.length;
    }
    return saida + esc(texto.slice(i));
  }

  // Grupo do termo: a característica da primeira história ligada a ele.
  const grupoDe = (t) => {
    const h = (t.historias || []).map(historia).find(Boolean);
    return h ? h.caracteristica : 'geral';
  };
  const grupos = [{ id: 'geral', nome: 'Geral', rotulo: 'Geral' }]
    .concat(DADOS.caracteristicas.map((c) => ({ id: c.id, cp: true, nome: c.nome, rotulo: c.id + ' · ' + c.nome })));

  const codigos = (t) => {
    const hus = (t.historias || []).map(chipHistoria).join('');
    const rnfs = (t.rnfs || []).map((r) => '<button class="rnfc mono" type="button" data-rnf="' + r + '">' + r + '</button>').join('');
    return hus || rnfs ? '<div class="rfl">' + hus + rnfs + '</div>' : '';
  };

  function desenhar() {
    const digitado = campo.value.trim();
    const q = base(digitado);
    const noTermo = (t) => base(t.termo).includes(q);
    const achados = termos.filter((t) => !q || noTermo(t) || base(t.definicao).includes(q))
      .sort((a, b) => (q ? noTermo(b) - noTermo(a) : 0));
    const blocos = grupos.map((g) => ({ g, ts: achados.filter((t) => grupoDe(t) === g.id) })).filter((b) => b.ts.length);
    $('glossario-grupos').innerHTML = blocos.map((b) =>
      '<a class="ptag plain" href="#gl-' + b.g.id + '">' + esc(b.g.rotulo) + ' <span class="mono">' + b.ts.length + '</span></a>').join('');
    lista.innerHTML = blocos.map((b) =>
      '<section class="gl-g" id="gl-' + b.g.id + '" aria-labelledby="gl-t-' + b.g.id + '">' +
        '<h3 id="gl-t-' + b.g.id + '">' + (b.g.cp ? '<span class="k mono">' + b.g.id + '</span> ' : '') + esc(b.g.nome) + '</h3>' +
        '<dl class="gl-l">' + b.ts.map((t) =>
          '<div class="gl-i"><dt>' + marcar(t.termo, q) + '</dt><dd><p>' + marcar(t.definicao, q) + '</p>' + codigos(t) + '</dd></div>').join('') +
        '</dl></section>').join('');
    $('glossario-total').textContent = q
      ? achados.length + (achados.length === 1 ? ' termo' : ' termos') + ' de ' + termos.length
      : termos.length + ' termos';
    $('glossario-vazio').hidden = achados.length > 0;
    $('glossario-vazio').textContent = 'Nenhum termo nem definição com "' + digitado + '".';
  }

  campo.addEventListener('input', desenhar);
  desenhar();
  // O glossário fica abaixo da árvore, que é montada por JavaScript: quem
  // chega por #glossario só vai ao lugar certo depois de tudo desenhado.
  if (location.hash === '#glossario') $('glossario').scrollIntoView();
})();
