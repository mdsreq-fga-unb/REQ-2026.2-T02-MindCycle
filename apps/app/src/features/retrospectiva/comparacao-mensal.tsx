import { StyleSheet, View } from 'react-native';
import { type ComparacaoDTO, type RetrospectivaDTO } from '@mindcycle/shared';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { Aviso, Botao, Texto } from '@/ui/componentes';
import { cores, espaco, raio } from '@/ui/tema';

import { useComparacaoMensal } from './consulta';

const t = textos.comparacaoMensal;

// ── Seção com duas colunas (mês A | mês B) ───────────────────────────────────

function SecaoComparacao({
  titulo,
  textoA,
  textoB,
}: {
  titulo: string;
  textoA: string;
  textoB: string;
}) {
  return (
    <View style={styles.secao}>
      <Texto style={styles.tituloSecao}>{titulo}</Texto>
      <View style={styles.colunas}>
        <View style={styles.coluna}>
          <Texto style={styles.labelMes}>{t.mesA}</Texto>
          <Texto suave>{textoA}</Texto>
        </View>
        <View style={styles.separadorVertical} />
        <View style={styles.coluna}>
          <Texto style={styles.labelMes}>{t.mesB}</Texto>
          <Texto suave>{textoB}</Texto>
        </View>
      </View>
    </View>
  );
}

// ── Helpers para resumir cada seção ──────────────────────────────────────────

function resumoCiclo(ciclo: RetrospectivaDTO['ciclo']): string {
  if (ciclo == null) return t.semDados;
  return t.ciclo.resumo(ciclo.inicios.length);
}

function resumoCheckins(checkins: RetrospectivaDTO['checkins']): string {
  if (checkins == null) return t.semDados;
  return t.checkins.resumo(checkins.diasComRegistro, checkins.diasSemSintomas);
}

function resumoTarefas(tarefas: RetrospectivaDTO['tarefas']): string {
  if (tarefas == null) return t.semDados;
  return t.tarefas.resumo(tarefas.concluidas);
}

function resumoAtividades(atividades: RetrospectivaDTO['atividades']): string {
  if (atividades == null) return t.semDados;
  return t.atividades.resumo(atividades.total);
}

// ── Comparação completa ───────────────────────────────────────────────────────

function Comparacao({ dados }: { dados: ComparacaoDTO }) {
  return (
    <View style={styles.conteudo}>
      <SecaoComparacao
        titulo={t.ciclo.titulo}
        textoA={resumoCiclo(dados.a.ciclo)}
        textoB={resumoCiclo(dados.b.ciclo)}
      />
      <SecaoComparacao
        titulo={t.checkins.titulo}
        textoA={resumoCheckins(dados.a.checkins)}
        textoB={resumoCheckins(dados.b.checkins)}
      />
      <SecaoComparacao
        titulo={t.tarefas.titulo}
        textoA={resumoTarefas(dados.a.tarefas)}
        textoB={resumoTarefas(dados.b.tarefas)}
      />
      <SecaoComparacao
        titulo={t.atividades.titulo}
        textoA={resumoAtividades(dados.a.atividades)}
        textoB={resumoAtividades(dados.b.atividades)}
      />
    </View>
  );
}

// ── Componente principal ──────────────────────────────────────────────────────

interface Props {
  ano1: number;
  mes1: number;
  ano2: number;
  mes2: number;
}

/** HU31: exibe a comparação lado a lado dos dois meses escolhidos. */
export function ComparacaoMensal({ ano1, mes1, ano2, mes2 }: Props) {
  const mesesIguais = ano1 === ano2 && mes1 === mes2;

  const query = useComparacaoMensal(ano1, mes1, ano2, mes2);

  if (mesesIguais) {
    return <Aviso>{t.mesesIguais}</Aviso>;
  }

  if (query.isPending) {
    return <Texto suave>{t.carregando}</Texto>;
  }

  if (query.isError) {
    return (
      <View style={{ gap: espaco.sm }}>
        <Aviso>{mensagemDeErro(query.error)}</Aviso>
        <Botao
          titulo={textos.conexao.tentarDeNovo}
          variante="link"
          onPress={() => void query.refetch()}
        />
      </View>
    );
  }

  if (!query.data) return null;

  return <Comparacao dados={query.data} />;
}

const styles = StyleSheet.create({
  conteudo: { gap: espaco.md },
  secao: {
    padding: espaco.md,
    gap: espaco.sm,
    borderRadius: raio.campo,
    backgroundColor: cores.white,
    borderWidth: 1,
    borderColor: cores.blush,
  },
  tituloSecao: { fontWeight: '700' },
  colunas: { flexDirection: 'row', gap: espaco.sm },
  coluna: { flex: 1, gap: espaco.xs },
  separadorVertical: { width: 1, backgroundColor: cores.blush },
  labelMes: { fontWeight: '600', fontSize: 12, color: cores.plum },
});
