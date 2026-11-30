import { formatarDataBr, type RetrospectivaDTO } from '@mindcycle/shared';
import { Share } from 'react-native';

import { textos } from '@/textos';

const t = textos.retrospectivaMensal;
const tc = textos.checkin;

function linha(titulo: string): string {
  return `── ${titulo} ${'─'.repeat(Math.max(0, 42 - titulo.length - 4))}`;
}

function formatarRelatorio(ano: number, mes: number, dados: RetrospectivaDTO): string {
  const cabecalho = `MindCycle — Retrospectiva de ${t.mes(ano, mes)}`;
  const separador = '═'.repeat(cabecalho.length);
  const partes: string[] = [cabecalho, separador, ''];

  // Ciclo
  partes.push(linha(t.ciclo.titulo));
  if (dados.ciclo == null) {
    partes.push(t.ciclo.vazio);
  } else {
    for (const data of dados.ciclo.inicios) {
      partes.push(t.ciclo.inicio(formatarDataBr(data)));
    }
  }
  partes.push('');

  // Checkins
  partes.push(linha(t.checkins.titulo));
  if (dados.checkins == null) {
    partes.push(t.checkins.vazio);
  } else {
    partes.push(t.checkins.resumo(dados.checkins.diasComRegistro, dados.checkins.diasSemSintomas));
    for (const dia of dados.checkins.registros) {
      partes.push('');
      partes.push(`  ${formatarDataBr(dia.dataLocal)}`);
      partes.push(`  ${t.checkins.disposicao(tc.disposicao.niveis[dia.disposicao])}`);
      if (dia.semSintomas) {
        partes.push(`  ${t.checkins.semSintomas}`);
      } else {
        for (const { sintoma, intensidade } of dia.sintomas) {
          partes.push(
            `  ${tc.resumo.sintoma(tc.sintomas.nomes[sintoma], tc.sintomas.intensidades[intensidade])}`,
          );
        }
      }
    }
  }
  partes.push('');

  // Tarefas
  partes.push(linha(t.tarefas.titulo));
  if (dados.tarefas == null) {
    partes.push(t.tarefas.vazio);
  } else {
    partes.push(t.tarefas.resumo(dados.tarefas.concluidas));
    for (const { titulo, concluidaEm } of dados.tarefas.lista) {
      partes.push(`  ${titulo} (${t.tarefas.concluidaEm(formatarDataBr(concluidaEm))})`);
    }
  }
  partes.push('');

  // Atividades
  partes.push(linha(t.atividades.titulo));
  if (dados.atividades == null) {
    partes.push(t.atividades.vazio);
  } else {
    partes.push(t.atividades.resumo(dados.atividades.total));
    const nomePratica = textos.acolhimento.sugestoes.nomes;
    for (const { pratica, vezes } of dados.atividades.porPratica) {
      partes.push(`  ${nomePratica[pratica]} — ${t.atividades.vezes(vezes)}`);
    }
  }
  partes.push('');

  partes.push(separador);
  partes.push(t.exportar.rodape(formatarDataBr(new Date().toISOString().slice(0, 10))));

  return partes.join('\n');
}

/** HU32: abre o menu nativo de compartilhamento com o relatório formatado. */
export async function exportarRetrospectiva(
  ano: number,
  mes: number,
  dados: RetrospectivaDTO,
): Promise<void> {
  const texto = formatarRelatorio(ano, mes, dados);
  await Share.share({
    title: t.exportar.titulo(ano, mes),
    message: texto,
  });
}
