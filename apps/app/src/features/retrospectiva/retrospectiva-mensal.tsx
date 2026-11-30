import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { formatarDataBr, type RetrospectivaDTO } from '@mindcycle/shared';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { Aviso, Botao, Texto, Titulo } from '@/ui/componentes';
import { cores, espaco, raio } from '@/ui/tema';

import { useRetrospectivaMensal } from './consulta';

const t = textos.retrospectivaMensal;
const tc = textos.checkin;

// ── Skeleton de carregamento ─────────────────────────────────────────────────

function SkeletonBox({
  largura = '100%',
  altura = 14,
}: {
  largura?: `${number}%` | number;
  altura?: number;
}) {
  const [opacity] = useState(() => new Animated.Value(0.3));

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 700, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={{ width: largura, height: altura, borderRadius: 6, backgroundColor: cores.blush, opacity }}
    />
  );
}

function SkeletonSecao() {
  return (
    <View style={styles.secao}>
      <SkeletonBox largura="40%" altura={16} />
      <SkeletonBox largura="90%" />
      <SkeletonBox largura="70%" />
    </View>
  );
}

function SkeletonRetrospectiva() {
  return (
    <View style={styles.conteudo}>
      <SkeletonSecao />
      <SkeletonSecao />
      <SkeletonSecao />
      <SkeletonSecao />
    </View>
  );
}

// ── Seções ───────────────────────────────────────────────────────────────────

function SecaoCiclo({ ciclo }: { ciclo: RetrospectivaDTO['ciclo'] }) {
  return (
    <View style={styles.secao}>
      <Texto style={styles.tituloSecao}>{t.ciclo.titulo}</Texto>
      {ciclo == null ? (
        <Texto suave>{t.ciclo.vazio}</Texto>
      ) : (
        ciclo.inicios.map((data) => (
          <Texto key={data}>{t.ciclo.inicio(formatarDataBr(data))}</Texto>
        ))
      )}
    </View>
  );
}

function SecaoCheckins({ checkins }: { checkins: RetrospectivaDTO['checkins'] }) {
  return (
    <View style={styles.secao}>
      <Texto style={styles.tituloSecao}>{t.checkins.titulo}</Texto>
      {checkins == null ? (
        <Texto suave>{t.checkins.vazio}</Texto>
      ) : (
        <>
          <Texto suave>
            {t.checkins.resumo(checkins.diasComRegistro, checkins.diasSemSintomas)}
          </Texto>
          {checkins.registros.map((dia) => (
            <View key={dia.dataLocal} style={styles.itemDia}>
              <Texto style={styles.dataItem}>{formatarDataBr(dia.dataLocal)}</Texto>
              <Texto suave>{t.checkins.disposicao(tc.disposicao.niveis[dia.disposicao])}</Texto>
              {dia.semSintomas ? (
                <Texto suave>{t.checkins.semSintomas}</Texto>
              ) : (
                dia.sintomas.map(({ sintoma, intensidade }) => (
                  <Texto key={sintoma} suave>
                    {tc.resumo.sintoma(
                      tc.sintomas.nomes[sintoma],
                      tc.sintomas.intensidades[intensidade],
                    )}
                  </Texto>
                ))
              )}
            </View>
          ))}
        </>
      )}
    </View>
  );
}

function SecaoTarefas({ tarefas }: { tarefas: RetrospectivaDTO['tarefas'] }) {
  return (
    <View style={styles.secao}>
      <Texto style={styles.tituloSecao}>{t.tarefas.titulo}</Texto>
      {tarefas == null ? (
        <Texto suave>{t.tarefas.vazio}</Texto>
      ) : (
        <>
          <Texto suave>{t.tarefas.resumo(tarefas.concluidas)}</Texto>
          {tarefas.lista.map(({ titulo, concluidaEm }, i) => (
            <View key={i} style={styles.itemDia}>
              <Texto>{titulo}</Texto>
              <Texto suave>{t.tarefas.concluidaEm(formatarDataBr(concluidaEm))}</Texto>
            </View>
          ))}
        </>
      )}
    </View>
  );
}

function SecaoAtividades({ atividades }: { atividades: RetrospectivaDTO['atividades'] }) {
  const nomePratica = textos.acolhimento.sugestoes.nomes;
  return (
    <View style={styles.secao}>
      <Texto style={styles.tituloSecao}>{t.atividades.titulo}</Texto>
      {atividades == null ? (
        <Texto suave>{t.atividades.vazio}</Texto>
      ) : (
        <>
          <Texto suave>{t.atividades.resumo(atividades.total)}</Texto>
          {atividades.porPratica.map(({ pratica, vezes }) => (
            <View key={pratica} style={styles.praticaRow}>
              <Texto>{nomePratica[pratica]}</Texto>
              <Texto suave>{t.atividades.vezes(vezes)}</Texto>
            </View>
          ))}
        </>
      )}
    </View>
  );
}

// ── Componente principal ─────────────────────────────────────────────────────

interface Props {
  ano: number;
  mes: number;
}

/** HU23: exibe o conteúdo mensal da usuária para o mês informado. */
export function RetrospectivaMensal({ ano, mes }: Props) {
  const query = useRetrospectivaMensal(ano, mes);

  if (query.isPending) {
    return <SkeletonRetrospectiva />;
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

  const dados = query.data;
  if (!dados) return null;

  const semDados =
    dados.ciclo == null &&
    dados.checkins == null &&
    dados.tarefas == null &&
    dados.atividades == null;

  return (
    <View style={styles.conteudo}>
      {semDados ? (
        <Texto suave>{t.semDados}</Texto>
      ) : (
        <>
          <SecaoCiclo ciclo={dados.ciclo} />
          <SecaoCheckins checkins={dados.checkins} />
          <SecaoTarefas tarefas={dados.tarefas} />
          <SecaoAtividades atividades={dados.atividades} />
        </>
      )}
    </View>
  );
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
  itemDia: { gap: espaco.xs },
  dataItem: { fontWeight: '600' },
  praticaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
