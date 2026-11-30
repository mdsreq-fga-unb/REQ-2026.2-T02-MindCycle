import { View } from 'react-native';
import type { DataLocal, SituacaoCiclo } from '@mindcycle/shared';

import { useCiclo } from '@/features/ciclo/consulta';
import { useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Texto, Titulo } from '@/ui/componentes';
import { tipos } from '@/ui/tema';

/**
 * Título da aba Hoje com a data por extenso e, quando o ciclo estima, a fase e o
 * dia do ciclo (HU05), para a usuária se situar sem trocar de aba.
 */
export function CabecalhoHoje({ hoje, situacao }: { hoje: DataLocal; situacao?: SituacaoCiclo }) {
  const [ano, mes, dia] = hoje.split('-').map(Number) as [number, number, number];
  // Meio-dia em UTC: o dia da semana não muda com o fuso.
  const diaDaSemana = new Date(Date.UTC(ano, mes - 1, dia, 12)).getUTCDay();
  const subtitulo = situacao?.estimada
    ? textos.hoje.subtitulo(diaDaSemana, dia, mes, situacao.fase, situacao.diaDoCiclo)
    : textos.hoje.subtitulo(diaDaSemana, dia, mes);
  return (
    <View style={{ gap: 2 }}>
      <Titulo>{textos.hoje.titulo}</Titulo>
      <Texto style={tipos.apoio}>{subtitulo}</Texto>
    </View>
  );
}

/** O cabeçalho da aba Hoje com o dia da sessão e a situação do ciclo. */
export function CabecalhoDaHoje() {
  const { conta } = useSessao();
  const ciclo = useCiclo();
  if (!conta) return <Titulo>{textos.hoje.titulo}</Titulo>;
  return <CabecalhoHoje hoje={conta.hoje} situacao={ciclo.data?.situacao} />;
}
