import { formatarDataBr, type RetrospectivaDTO } from '@mindcycle/shared';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { textos } from '@/textos';

import { diasPorSintoma } from './historico';

const t = textos.retrospectivaMensal;
const tc = textos.checkin;

/** Mesmas cores de disposição da faixa do mês da tela (graficos.tsx: corDisposicao). */
const corDisposicao: Record<number, string> = { 3: '#C9B3E6', 2: '#E3D6F2', 1: '#FFFFFF' };

function secao(titulo: string, conteudo: string, selo: string): string {
  return `
    <section class="cartao">
      <h2><span class="selo" style="background:${selo}"></span>${titulo}</h2>
      ${conteudo}
    </section>`;
}

function numero(valor: string, rotulo: string): string {
  return `
    <div class="numero">
      <div class="numero-valor">${valor}</div>
      <div class="numero-rotulo">${rotulo}</div>
    </div>`;
}

function gerarHtml(ano: number, mes: number, dados: RetrospectivaDTO): string {
  const titulo = t.exportar.titulo(ano, mes);
  const rodape = t.exportar.rodape(formatarDataBr(new Date().toISOString().slice(0, 10)));

  // Seu mês em números (mesmo bloco de destaque da tela, sem a comparação com o mês
  // anterior: a exportação só recebe os dados do mês, não o histórico).
  const qtdInicios = dados.ciclo?.inicios.length ?? 0;
  const destaquesHtml = `
    <div class="destaques">
      <p class="destaques-titulo">${t.destaques.titulo}</p>
      <div class="grade">
        ${numero(String(dados.checkins?.diasComRegistro ?? 0), t.destaques.registros)}
        ${numero(qtdInicios === 0 ? '–' : String(qtdInicios), qtdInicios === 0 ? t.destaques.semInicio : t.destaques.inicios(qtdInicios))}
        ${numero(String(dados.tarefas?.concluidas ?? 0), t.destaques.tarefas)}
        ${numero(String(dados.atividades?.total ?? 0), t.destaques.acolhimento)}
      </div>
    </div>`;

  // Ciclo
  let cicloHtml: string;
  if (dados.ciclo == null) {
    cicloHtml = `<p class="vazio">${t.ciclo.vazio}</p>`;
  } else {
    cicloHtml = dados.ciclo.inicios
      .map(
        (d) => `
        <div class="marco">
          <div class="gota"><div class="gota-miolo"></div></div>
          <p>${t.ciclo.inicio(formatarDataBr(d))}</p>
        </div>`,
      )
      .join('');
  }

  // Check-ins: a faixa do mês (um quadrado por dia, pintado pela disposição) no
  // lugar da lista dia a dia, igual à tela (graficos.tsx: FaixaDoMes).
  let checkinsHtml: string;
  if (dados.checkins == null) {
    checkinsHtml = `<p class="vazio">${t.checkins.vazio}</p>`;
  } else {
    const inicios = new Set(dados.ciclo?.inicios ?? []);
    const disposicoes = new Map(dados.checkins.registros.map((r) => [r.dataLocal, r.disposicao]));
    const totalDias = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
    const prefixo = `${ano}-${String(mes).padStart(2, '0')}`;

    const faixaHtml = Array.from({ length: totalDias }, (_, i) => {
      const dia = i + 1;
      const data = `${prefixo}-${String(dia).padStart(2, '0')}`;
      const nivel = disposicoes.get(data);
      const inicio = inicios.has(data);
      const fundo = inicio ? '#EC6F9C' : nivel !== undefined ? corDisposicao[nivel] : '#F3EAF0';
      const borda = !inicio && nivel === 1 ? 'border:2px solid #D8C5E8;' : '';
      const texto = inicio ? '#FFF4EC' : '#3E2338';
      return `<div class="dia" style="background:${fundo};${borda}color:${texto}">${dia}</div>`;
    }).join('');

    const maisFrequentes = diasPorSintoma(dados).slice(0, 3);
    const maior = maisFrequentes[0]?.dias ?? 1;
    const sintomasHtml = maisFrequentes
      .map(
        ({ sintoma, dias }) => `
        <div class="sintoma">
          <div class="linha">
            <span>${tc.sintomas.nomes[sintoma]}</span>
            <span class="legenda">${t.checkins.dias(dias)}</span>
          </div>
          <div class="trilho"><div class="preenchido" style="width:${Math.round((dias / maior) * 100)}%"></div></div>
        </div>`,
      )
      .join('');

    checkinsHtml = `
      <p>${t.checkins.resumo(dados.checkins.diasComRegistro, dados.checkins.diasSemSintomas)}</p>
      <div class="faixa">${faixaHtml}</div>
      <p class="legenda">${t.checkins.legenda}</p>
      ${
        maisFrequentes.length > 0
          ? `<div class="divisor"></div><p class="legenda">${t.checkins.maisApareceu}</p>${sintomasHtml}`
          : ''
      }`;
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
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, Helvetica, Arial, sans-serif;
      font-size: 14px;
      color: #3E2338;
      background: #FBF1F5;
      padding: 40px 48px;
      line-height: 1.6;
    }
    header {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 28px;
    }
    header .icone {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      flex-shrink: 0;
    }
    header h1 {
      font-family: 'Fraunces', serif;
      font-weight: 600;
      font-size: 26px;
      color: #3E2338;
      margin-bottom: 2px;
    }
    header p { color: #8A5C77; font-size: 13px; font-weight: 600; }
    .mensagem {
      font-style: italic;
      color: #8A5C77;
      margin-bottom: 24px;
    }
    /* Seu mês em números: mesmo gradiente de fases da tela (coresFaseSuave). */
    .destaques {
      border-radius: 24px;
      padding: 16px;
      margin-bottom: 20px;
      background: linear-gradient(135deg, #FBDDE8 0%, #FFE6DD 45%, #ECE4F6 100%);
    }
    .destaques-titulo {
      font-size: 14px;
      font-weight: 600;
      color: #8A5C77;
      padding: 4px;
      margin-bottom: 8px;
    }
    .grade {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .numero {
      border-radius: 12px;
      padding: 12px;
      background: rgba(255,255,255,0.78);
    }
    .numero-valor {
      font-family: 'Fraunces', serif;
      font-weight: 600;
      font-size: 30px;
      color: #3E2338;
    }
    .numero-rotulo { font-size: 13px; color: #7A5E71; }
    .cartao {
      background: #FFFFFF;
      border-radius: 20px;
      padding: 20px 24px;
      margin-bottom: 20px;
      box-shadow: 0 4px 12px rgba(62, 35, 56, 0.06);
    }
    h2 {
      display: flex;
      align-items: center;
      gap: 10px;
      font-family: 'Fraunces', serif;
      font-weight: 600;
      font-size: 18px;
      color: #3E2338;
      margin-bottom: 14px;
    }
    .selo {
      width: 12px;
      height: 12px;
      border-radius: 4px;
      flex-shrink: 0;
    }
    p { margin-bottom: 8px; }
    .vazio { color: #7A5E71; font-style: italic; }
    .marco {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 10px;
    }
    .gota {
      width: 36px;
      height: 36px;
      border-radius: 18px;
      background: #FBDDE8;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .gota-miolo {
      width: 13px;
      height: 13px;
      border-radius: 7px 7px 7px 0;
      background: #D6558A;
      transform: rotate(-45deg);
    }
    /* Faixa do mês: um quadrado por dia, igual à tela (graficos.tsx: FaixaDoMes). */
    .faixa {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin: 10px 0 6px;
    }
    .dia {
      width: 8.4%;
      aspect-ratio: 1;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
    }
    .legenda { font-size: 12px; color: #7A5E71; }
    .divisor { height: 1px; background: #F6E7EF; margin: 14px 0; }
    .sintoma { margin-bottom: 10px; }
    .sintoma .linha {
      display: flex;
      justify-content: space-between;
      margin-bottom: 4px;
      font-size: 13px;
    }
    .trilho { height: 8px; border-radius: 4px; background: #F3EAF0; overflow: hidden; }
    .preenchido { height: 100%; border-radius: 4px; background: #D6558A; }
    ul { list-style: none; padding: 0; }
    li {
      padding: 8px 0;
      border-bottom: 1px solid #F6E7EF;
      font-size: 13px;
    }
    li:last-child { border-bottom: none; }
    .detalhe { color: #7A5E71; }
    footer {
      margin-top: 32px;
      padding-top: 12px;
      font-size: 12px;
      color: #8A5C77;
      text-align: center;
    }
  </style>
</head>
<body>
  <header>
    <svg class="icone" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#EC6F9C"/><stop offset="1" stop-color="#A98BD1"/></linearGradient></defs>
      <rect width="120" height="120" rx="26" fill="url(#bg)"/>
      <path fill-rule="evenodd" fill="#FFF4EC" d="M58 30 a30 30 0 1 0 0 60 30 30 0 1 0 0 -60 z M74 22 a28 28 0 1 1 0 56 28 28 0 1 1 0 -56 z"/>
      <circle cx="82" cy="40" r="4.6" fill="#FF9E86"/>
    </svg>
    <div>
      <h1>${titulo}</h1>
      <p>MindCycle</p>
    </div>
  </header>
  <p class="mensagem">${t.exportar.mensagem}</p>
  ${destaquesHtml}
  ${secao(t.ciclo.titulo, cicloHtml, '#FBDDE8')}
  ${secao(t.checkins.titulo, checkinsHtml, '#D6558A')}
  ${secao(t.tarefas.titulo, tarefasHtml, '#A98BD1')}
  ${secao(t.atividades.titulo, atividadesHtml, '#ECE4F6')}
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
