import type { PraticaAcolhimento } from '@mindcycle/shared';

import { GuiaPassos, type PraticaComPassos } from './guia-passos';
import { GuiaRespiracao, type PraticaRespiracao } from './guia-respiracao';

// Práticas que abrem um guia interativo em vez do botão "Eu fiz!" direto.
export const PRATICAS_COM_GUIA = new Set([
  'respiracao_478',
  'respiracao_lenta',
  'scan_corporal',
  'relaxamento_progressivo',
  'autocompaixao',
] as const satisfies readonly PraticaAcolhimento[]);

const PRATICAS_RESPIRACAO = new Set<string>(['respiracao_478', 'respiracao_lenta']);

/**
 * Escolhe e renderiza o guia certo para a prática. Chamado pelo CartaoSugestao
 * somente quando PRATICAS_COM_GUIA.has(pratica) é verdadeiro.
 */
export function GuiaPratica({
  pratica,
  visivel,
  onConcluir,
  onFechar,
}: {
  pratica: PraticaAcolhimento;
  visivel: boolean;
  onConcluir: () => void;
  onFechar: () => void;
}) {
  if (PRATICAS_RESPIRACAO.has(pratica)) {
    return (
      <GuiaRespiracao
        pratica={pratica as PraticaRespiracao}
        visivel={visivel}
        onConcluir={onConcluir}
        onFechar={onFechar}
      />
    );
  }
  return (
    <GuiaPassos
      pratica={pratica as PraticaComPassos}
      visivel={visivel}
      onConcluir={onConcluir}
      onFechar={onFechar}
    />
  );
}
