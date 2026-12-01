import { formatarDataBr, type RetrospectivaDTO } from '@mindcycle/shared';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { textos } from '@/textos';

const t = textos.retrospectivaMensal;
const tc = textos.checkin;

function secao(titulo: string, conteudo: string): string {
  return `
    <section>
      <h2>${titulo}</h2>
      ${conteudo}
    </section>`;
}

function gerarHtml(ano: number, mes: number, dados: RetrospectivaDTO): string {
  const titulo = t.exportar.titulo(ano, mes);
  const rodape = t.exportar.rodape(formatarDataBr(new Date().toISOString().slice(0, 10)));

  // Ciclo
  let cicloHtml: string;
  if (dados.ciclo == null) {
    cicloHtml = `<p class="vazio">${t.ciclo.vazio}</p>`;
  } else {
    cicloHtml = dados.ciclo.inicios
      .map((d) => `<p>${t.ciclo.inicio(formatarDataBr(d))}</p>`)
      .join('');
  }

  // Check-ins
  let checkinsHtml: string;
  if (dados.checkins == null) {
    checkinsHtml = `<p class="vazio">${t.checkins.vazio}</p>`;
  } else {
    const registros = dados.checkins.registros
      .map((dia) => {
        const sintomasLinha = dia.semSintomas
          ? `<span class="tag">${t.checkins.semSintomas}</span>`
          : dia.sintomas
              .map(
                ({ sintoma, intensidade }) =>
                  `<span class="tag">${tc.resumo.sintoma(tc.sintomas.nomes[sintoma], tc.sintomas.intensidades[intensidade])}</span>`,
              )
              .join('');
        return `
          <div class="registro">
            <strong>${formatarDataBr(dia.dataLocal)}</strong>
            <span>${t.checkins.disposicao(tc.disposicao.niveis[dia.disposicao])}</span>
            <div class="tags">${sintomasLinha}</div>
          </div>`;
      })
      .join('');
    checkinsHtml =
      `<p>${t.checkins.resumo(dados.checkins.diasComRegistro, dados.checkins.diasSemSintomas)}</p>` +
      registros;
  }

  // Tarefas
  let tarefasHtml: string;
  if (dados.tarefas == null) {
    tarefasHtml = `<p class="vazio">${t.tarefas.vazio}</p>`;
  } else {
    const lista = dados.tarefas.lista
      .map(
        ({ titulo: nome, concluidaEm }) =>
          `<li>${nome} <span class="detalhe">(${t.tarefas.concluidaEm(formatarDataBr(concluidaEm))})</span></li>`,
      )
      .join('');
    tarefasHtml = `<p>${t.tarefas.resumo(dados.tarefas.concluidas)}</p><ul>${lista}</ul>`;
  }

  // Atividades
  let atividadesHtml: string;
  if (dados.atividades == null) {
    atividadesHtml = `<p class="vazio">${t.atividades.vazio}</p>`;
  } else {
    const lista = dados.atividades.porPratica
      .map(
        ({ pratica, vezes }) =>
          `<li>${textos.acolhimento.sugestoes.nomes[pratica]} — <span class="detalhe">${t.atividades.vezes(vezes)}</span></li>`,
      )
      .join('');
    atividadesHtml = `<p>${t.atividades.resumo(dados.atividades.total)}</p><ul>${lista}</ul>`;
  }

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${titulo}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, Helvetica, Arial, sans-serif;
      font-size: 14px;
      color: #2d1b2e;
      padding: 40px 48px;
      line-height: 1.6;
    }
    header { margin-bottom: 32px; }
    header h1 {
      font-size: 22px;
      font-weight: 700;
      color: #9b5de5;
      margin-bottom: 4px;
    }
    header p { color: #7a6080; font-size: 13px; }
    section { margin-bottom: 28px; }
    h2 {
      font-size: 15px;
      font-weight: 600;
      color: #9b5de5;
      border-bottom: 1px solid #e8d5f5;
      padding-bottom: 6px;
      margin-bottom: 12px;
    }
    p { margin-bottom: 8px; }
    .vazio { color: #9e8fa5; font-style: italic; }
    .registro {
      border-left: 3px solid #e8d5f5;
      padding: 8px 12px;
      margin-bottom: 10px;
    }
    .registro strong { display: block; font-size: 13px; }
    .registro span { font-size: 13px; color: #7a6080; }
    .tags { margin-top: 4px; display: flex; flex-wrap: wrap; gap: 4px; }
    .tag {
      background: #f3e8ff;
      color: #6b21a8;
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 999px;
    }
    ul { list-style: none; padding: 0; }
    li {
      padding: 6px 0;
      border-bottom: 1px solid #f5eeff;
      font-size: 13px;
    }
    .detalhe { color: #9e8fa5; }
    footer {
      margin-top: 36px;
      padding-top: 12px;
      border-top: 1px solid #e8d5f5;
      font-size: 12px;
      color: #b0a0ba;
      text-align: center;
    }
  </style>
</head>
<body>
  <header>
    <h1>${titulo}</h1>
    <p>MindCycle</p>
  </header>
  ${secao(t.ciclo.titulo, cicloHtml)}
  ${secao(t.checkins.titulo, checkinsHtml)}
  ${secao(t.tarefas.titulo, tarefasHtml)}
  ${secao(t.atividades.titulo, atividadesHtml)}
  <footer>${rodape}</footer>
</body>
</html>`;
}

/** HU32: gera PDF da retrospectiva e abre menu de compartilhamento nativo. */
export async function exportarRetrospectiva(
  ano: number,
  mes: number,
  dados: RetrospectivaDTO,
): Promise<void> {
  const html = gerarHtml(ano, mes, dados);
  // O expo-print grava o PDF numa pasta que o resto do app não pode ler no Expo Go
  // ("Missing 'READ' permission" no expo-sharing e no expo-file-system). Por isso o
  // PDF volta em base64 e é gravado no cache do app, com um nome legível.
  const { base64 } = await Print.printToFileAsync({ html, base64: true });
  if (!base64) {
    throw new Error('O PDF veio sem conteúdo.');
  }
  const pdf = new File(Paths.cache, `retrospectiva-${ano}-${String(mes).padStart(2, '0')}.pdf`);
  await pdf.write(base64, { encoding: 'base64' });
  await Sharing.shareAsync(pdf.uri, {
    mimeType: 'application/pdf',
    dialogTitle: t.exportar.titulo(ano, mes),
    UTI: 'com.adobe.pdf',
  });
}
