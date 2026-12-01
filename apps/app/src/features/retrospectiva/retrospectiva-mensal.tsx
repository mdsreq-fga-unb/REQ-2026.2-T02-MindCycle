import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import {
  formatarDataBr,
  type DataLocal,
  type Nivel,
  type RetrospectivaDTO,
} from '@mindcycle/shared';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { Cartao } from '@/ui/cartao';
import { Aviso, Botao, Texto } from '@/ui/componentes';
import { Etiqueta } from '@/ui/etiqueta';
import { cores, coresFaseSuave, espaco, papeis, tipos } from '@/ui/tema';

import { useRetrospectivas } from './consulta';
import { BarrasPorMes, FaixaDoMes } from './graficos';
import {
  diasPorSintoma,
  diferenca,
  intervalosDoMes,
  mediaDosIntervalos,
  mesesAntes,
  totalDoMes,
  ultimosIntervalos,
  type MesAno,
  type Metrica,
} from './historico';

const t = textos.retrospectivaMensal;

/** Quantos meses a retrospectiva olha para trás, nas barras e nas comparações. */
const MESES_DE_HISTORICO = 4;

// ── Carregando ───────────────────────────────────────────────────────────────

function SkeletonBox({ largura = '100%', altura = 14 }: { largura?: `${number}%` | number; altura?: number }) {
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

function Carregando() {
  return (
    <View style={styles.conteudo} accessibilityLabel={t.carregando}>
      <SkeletonBox altura={180} />
      {[0, 1, 2].map((i) => (
        <Cartao key={i}>
          <SkeletonBox largura="40%" altura={16} />
          <SkeletonBox largura="90%" />
          <SkeletonBox largura="70%" />
        </Cartao>
      ))}
    </View>
  );
}

// ── Seu mês em números ───────────────────────────────────────────────────────

/** A linha neutra embaixo de um número: só quando o mês anterior tem registro. */
function comparadoAoAnterior(
  atual: RetrospectivaDTO,
  anterior: RetrospectivaDTO | undefined,
  metrica: Metrica,
): string | undefined {
  const antes = anterior ? totalDoMes(anterior, metrica) : null;
  if (!anterior || antes === null) {
    return undefined;
  }
  const { tipo, n } = diferenca(totalDoMes(atual, metrica) ?? 0, antes);
  return t.destaques.comparado(tipo, n, t.nomeMes(anterior.mes));
}

function Numero({ valor, rotulo, contexto }: { valor: string; rotulo: string; contexto?: string }) {
  return (
    <View
      style={styles.numero}
      accessible
      accessibilityLabel={[valor, rotulo, contexto].filter(Boolean).join(', ')}>
      <Text style={styles.numeroValor}>{valor}</Text>
      <Text style={tipos.legenda}>{rotulo}</Text>
      {contexto ? <Text style={styles.numeroContexto}>{contexto}</Text> : null}
    </View>
  );
}

function Destaques({
  atual,
  anterior,
  inicios,
}: {
  atual: RetrospectivaDTO;
  anterior?: RetrospectivaDTO;
  inicios: DataLocal[];
}) {
  const ultimoDoMes = intervalosDoMes(inicios, atual).at(-1);
  const media = mediaDosIntervalos(inicios);
  return (
    <View style={styles.destaques}>
      <Svg style={StyleSheet.absoluteFill} aria-hidden>
        <Defs>
          <LinearGradient id="fundoDestaques" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={coresFaseSuave.menstrual} />
            <Stop offset="0.45" stopColor={coresFaseSuave.folicular} />
            <Stop offset="1" stopColor={coresFaseSuave.lutea} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#fundoDestaques)" />
      </Svg>
      <Text accessibilityRole="header" style={styles.destaquesTitulo}>
        {t.destaques.titulo}
      </Text>
      <View style={styles.grade}>
        <Numero
          valor={String(atual.checkins?.diasComRegistro ?? 0)}
          rotulo={t.destaques.registros}
          contexto={comparadoAoAnterior(atual, anterior, 'registros')}
        />
        <Numero
          valor={ultimoDoMes?.dias != null ? String(ultimoDoMes.dias) : '–'}
          rotulo={ultimoDoMes?.dias != null ? t.destaques.ciclo : t.destaques.semInicio}
          contexto={media !== null ? t.destaques.media(media) : undefined}
        />
        <Numero
          valor={String(atual.tarefas?.concluidas ?? 0)}
          rotulo={t.destaques.tarefas}
          contexto={comparadoAoAnterior(atual, anterior, 'tarefas')}
        />
        <Numero
          valor={String(atual.atividades?.total ?? 0)}
          rotulo={t.destaques.acolhimento}
          contexto={comparadoAoAnterior(atual, anterior, 'acolhimento')}
        />
      </View>
    </View>
  );
}

// ── Seções ───────────────────────────────────────────────────────────────────

function SecaoCiclo({ mes, inicios }: { mes: MesAno; inicios: DataLocal[] }) {
  const doMes = intervalosDoMes(inicios, mes);
  const ultimos = ultimosIntervalos(inicios, mes, 5);
  return (
    <Cartao titulo={t.ciclo.titulo}>
      {doMes.length === 0 ? (
        <Texto suave>{t.ciclo.vazio}</Texto>
      ) : (
        doMes.map((intervalo) => (
          <View key={intervalo.inicio} style={styles.marco}>
            <View style={styles.gota} aria-hidden>
              <View style={styles.gotaMiolo} />
            </View>
            <View style={styles.flex}>
              <Text style={tipos.cartao}>{t.ciclo.inicio(formatarDataBr(intervalo.inicio))}</Text>
              <Text style={tipos.apoio}>
                {intervalo.dias !== null && intervalo.anterior
                  ? t.ciclo.desde(intervalo.dias, formatarDataBr(intervalo.anterior))
                  : t.ciclo.primeiro}
              </Text>
            </View>
          </View>
        ))
      )}
      {ultimos.length >= 2 ? (
        <>
          <View style={styles.divisor} />
          <Text style={tipos.legenda}>{t.ciclo.ultimos}</Text>
          <BarrasPorMes
            rotuloLido={t.ciclo.ultimosLidos(
              ultimos.map((i) => t.ciclo.item(i.dias, t.nomeMes(Number(i.inicio.slice(5, 7))))).join(', '),
            )}
            itens={ultimos.map((i) => ({
              chave: i.inicio,
              rotulo: t.mesCurto(Number(i.inicio.slice(5, 7))),
              valor: i.dias,
              atual: doMes.some((d) => d.inicio === i.inicio),
            }))}
          />
        </>
      ) : null}
    </Cartao>
  );
}

function SecaoCheckins({
  atual,
  anterior,
  inicios,
}: {
  atual: RetrospectivaDTO;
  anterior?: RetrospectivaDTO;
  inicios: DataLocal[];
}) {
  const checkins = atual.checkins;
  if (!checkins) {
    return (
      <Cartao titulo={t.checkins.titulo}>
        <Texto suave>{t.checkins.vazio}</Texto>
      </Cartao>
    );
  }
  const disposicoes = new Map<DataLocal, Nivel>(
    checkins.registros.map((r) => [r.dataLocal, r.disposicao]),
  );
  const conta = (nivel: Nivel) => checkins.registros.filter((r) => r.disposicao === nivel).length;
  const sintomas = diasPorSintoma(atual).slice(0, 3);
  const maior = sintomas[0]?.dias ?? 1;
  const antes = anterior?.checkins ? new Set(diasPorSintoma(anterior).map((s) => s.sintoma)) : null;
  return (
    <Cartao titulo={t.checkins.titulo}>
      <Texto suave>{t.checkins.resumo(checkins.diasComRegistro, checkins.diasSemSintomas)}</Texto>
      <FaixaDoMes
        ano={atual.ano}
        mes={atual.mes}
        disposicoes={disposicoes}
        inicios={inicios}
        rotuloLido={t.checkins.faixaLida(conta(3), conta(2), conta(1))}
      />
      <Text style={tipos.legenda}>{t.checkins.legenda}</Text>
      {sintomas.length > 0 ? (
        <>
          <View style={styles.divisor} />
          <Text style={tipos.legenda}>{t.checkins.maisApareceu}</Text>
          {sintomas.map(({ sintoma, dias }) => {
            const nome = textos.checkin.sintomas.nomes[sintoma];
            const relacao =
              antes && anterior
                ? antes.has(sintoma)
                  ? t.checkins.tambem(t.nomeMes(anterior.mes))
                  : t.checkins.novo
                : undefined;
            const detalhe = [t.checkins.dias(dias), relacao].filter(Boolean).join(' · ');
            return (
              <View key={sintoma} style={styles.sintoma} accessible accessibilityLabel={`${nome}, ${detalhe}`}>
                <View style={styles.linha}>
                  <Text style={tipos.corpo}>{nome}</Text>
                  <Text style={tipos.legenda}>{detalhe}</Text>
                </View>
                <View style={styles.trilho}>
                  <View style={[styles.preenchido, { width: `${(dias / maior) * 100}%` }]} />
                </View>
              </View>
            );
          })}
        </>
      ) : null}
    </Cartao>
  );
}

function SecaoTarefas({ historico }: { historico: (RetrospectivaDTO | undefined)[] }) {
  const [aberta, setAberta] = useState(false);
  const atual = historico.at(-1)!;
  const tarefas = atual.tarefas;
  const meses = historico.filter((r): r is RetrospectivaDTO => r !== undefined);
  const algumMes = meses.some((r) => r.tarefas !== null);
  return (
    <Cartao titulo={t.tarefas.titulo}>
      {tarefas === null ? <Texto suave>{t.tarefas.vazio}</Texto> : null}
      {algumMes && meses.length >= 2 ? (
        <BarrasPorMes
          rotuloLido={t.tarefas.barrasLidas(
            meses.map((r) => t.tarefas.item(totalDoMes(r, 'tarefas'), t.nomeMes(r.mes))).join(', '),
          )}
          itens={meses.map((r) => ({
            chave: `${r.ano}-${r.mes}`,
            rotulo: t.mesCurto(r.mes),
            valor: totalDoMes(r, 'tarefas'),
            atual: r === atual,
          }))}
        />
      ) : null}
      {tarefas ? (
        <>
          <Botao
            titulo={aberta ? t.tarefas.esconder : t.tarefas.ver(tarefas.concluidas)}
            variante="link"
            onPress={() => setAberta((a) => !a)}
          />
          {aberta
            ? tarefas.lista.map(({ titulo, concluidaEm }, i) => (
                <View key={i} style={styles.linha}>
                  <Text style={[tipos.corpo, styles.flex]}>{titulo}</Text>
                  <Text style={tipos.legenda}>{t.tarefas.concluidaEm(formatarDataBr(concluidaEm))}</Text>
                </View>
              ))
            : null}
        </>
      ) : null}
    </Cartao>
  );
}

function SecaoAtividades({ atividades }: { atividades: RetrospectivaDTO['atividades'] }) {
  const nomes = textos.acolhimento.sugestoes.nomes;
  return (
    <Cartao titulo={t.atividades.titulo}>
      {atividades === null ? (
        <Texto suave>{t.atividades.vazio}</Texto>
      ) : (
        <>
          <Texto suave>{t.atividades.resumo(atividades.total)}</Texto>
          <View style={styles.etiquetas}>
            {atividades.porPratica.map(({ pratica, vezes }) => (
              <Etiqueta key={pratica} fundo={coresFaseSuave.lutea}>
                {t.atividades.pratica(nomes[pratica], vezes)}
              </Etiqueta>
            ))}
          </View>
        </>
      )}
    </Cartao>
  );
}

// ── Componente principal ─────────────────────────────────────────────────────

/**
 * HU23: o mês em números e, por seção, o que a usuária registrou. Os meses
 * anteriores só entram nas comparações neutras e nas barras; se ainda não
 * carregaram, a tela aparece sem elas.
 */
export function RetrospectivaMensal({ mes, inicios }: { mes: MesAno; inicios: DataLocal[] }) {
  const consultas = useRetrospectivas([...mesesAntes(mes, MESES_DE_HISTORICO), mes]);
  const consultaAtual = consultas.at(-1)!;

  if (consultaAtual.isPending) {
    return <Carregando />;
  }
  if (consultaAtual.isError) {
    return (
      <View style={{ gap: espaco.sm }}>
        <Aviso>{mensagemDeErro(consultaAtual.error)}</Aviso>
        <Botao
          titulo={textos.conexao.tentarDeNovo}
          variante="link"
          onPress={() => void consultaAtual.refetch()}
        />
      </View>
    );
  }

  const atual = consultaAtual.data;
  const historico = consultas.map((c) => c.data);
  const anterior = historico.at(-2);

  return (
    <View style={styles.conteudo}>
      <Destaques atual={atual} anterior={anterior} inicios={inicios} />
      <SecaoCiclo mes={mes} inicios={inicios} />
      <SecaoCheckins atual={atual} anterior={anterior} inicios={inicios} />
      <SecaoTarefas historico={historico} />
      <SecaoAtividades atividades={atual.atividades} />
    </View>
  );
}

const styles = StyleSheet.create({
  conteudo: { gap: espaco.md },
  flex: { flex: 1 },
  // Raios concêntricos: 24 por fora, 12 de folga, 12 nos números.
  destaques: { borderRadius: 24, overflow: 'hidden', padding: 12, gap: espaco.sm },
  destaquesTitulo: { ...tipos.rotulo, color: papeis.acentoTexto, paddingHorizontal: 4, paddingTop: 4 },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm },
  numero: {
    flexGrow: 1,
    flexBasis: '45%',
    borderRadius: 12,
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.78)',
    gap: 2,
  },
  numeroValor: { fontFamily: 'Fraunces-SemiBold', fontSize: 34, lineHeight: 38, color: papeis.texto },
  numeroContexto: { ...tipos.legenda, color: papeis.acentoTexto, marginTop: 2 },
  marco: { flexDirection: 'row', gap: espaco.md, alignItems: 'center' },
  gota: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: coresFaseSuave.menstrual,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gotaMiolo: {
    width: 14,
    height: 14,
    borderTopLeftRadius: 7,
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
    backgroundColor: cores.roseDeep,
    transform: [{ rotate: '-45deg' }],
  },
  divisor: { height: 1, backgroundColor: cores.blush },
  linha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espaco.sm },
  sintoma: { gap: 4 },
  trilho: { height: 8, borderRadius: 4, backgroundColor: '#F3EAF0', overflow: 'hidden' },
  preenchido: { height: '100%', borderRadius: 4, backgroundColor: cores.roseDeep },
  etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm },
});
