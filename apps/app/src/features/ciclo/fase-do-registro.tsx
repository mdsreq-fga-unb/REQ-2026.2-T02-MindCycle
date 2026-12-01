import { FASES, type Checkin, type Nivel } from '@mindcycle/shared';
import { ActivityIndicator, StyleSheet, View, useWindowDimensions } from 'react-native';

import { textos } from '@/textos';
import { Botao, Texto } from '@/ui/componentes';
import {
  cores,
  coresFase,
  coresFaseSuave,
  coresIntensidade,
  espaco,
  papeis,
  tipos,
} from '@/ui/tema';
import { useCiclo } from './consulta';
import { associacoesDoRegistro } from './associacoes-do-registro';

/** O registro descreve o dia; a fase vem da mesma consulta de datas usada pela HU05. */
export function FaseDoRegistro({ registro }: { registro: Checkin }) {
  const t = textos.faseDoRegistro;
  const { width, fontScale } = useWindowDimensions();
  const empilhar = width < 350 || fontScale > 1.3;
  const ciclo = useCiclo({ staleTime: Infinity });
  const situacao = ciclo.data?.situacao;
  const fase = situacao?.estimada ? situacao.fase : undefined;
  const carregando = !situacao && ciclo.isPending;
  const erro = !situacao && ciclo.isError;
  const associacoes = associacoesDoRegistro(registro);

  return (
    <View style={styles.secao}>
      <View
        style={[
          styles.estimativa,
          {
            borderLeftColor: fase ? coresFase[fase] : cores.blush,
            backgroundColor: fase ? coresFaseSuave[fase] : papeis.fundo,
          },
        ]}
        accessibilityLiveRegion="polite"
      >
        <Texto accessibilityRole="header" style={styles.rotulo}>
          {t.titulo}
        </Texto>
        <View style={styles.linhaDaFase}>
          <Texto style={[styles.fase, !fase && styles.faseVazia]}>
            {fase
              ? textos.ciclo.fases.porFase[fase].nome
              : carregando
                ? t.carregando
                : t.semEstimativa}
          </Texto>
          {carregando && <ActivityIndicator color={papeis.acentoTexto} />}
          {situacao?.estimada && (
            <Texto style={styles.dia}>{t.diaDoCiclo(situacao.diaDoCiclo)}</Texto>
          )}
        </View>
        <Texto style={styles.origem}>
          {fase
            ? t.origem
            : erro
              ? t.erro
              : situacao && !situacao.estimada
                ? textos.ciclo.situacao.motivos[situacao.motivo]
                : carregando
                  ? t.consultando
                  : t.semDados}
        </Texto>
        {fase && (
          <View
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            testID="faixa-fases-registro"
            style={styles.faixas}
          >
            {FASES.map((item) => (
              <View
                key={item}
                style={[
                  styles.traco,
                  { backgroundColor: item === fase ? coresFase[item] : cores.white },
                ]}
              />
            ))}
          </View>
        )}
        {erro && (
          <Botao
            titulo={textos.conexao.tentarDeNovo}
            variante="link"
            onPress={() => void ciclo.refetch()}
          />
        )}
      </View>

      {associacoes.length > 0 && (
        <View style={styles.associacoes} accessibilityLiveRegion="polite">
          {associacoes.map((associacao) => (
            <View
              key={associacao.fase}
              style={[styles.associacao, { borderLeftColor: coresFase[associacao.fase] }]}
            >
              <Texto accessibilityRole="header" style={styles.rotuloAssociacao}>
                {t.associacao(textos.ciclo.fases.porFase[associacao.fase].nome)}
              </Texto>
              <Texto suave style={styles.notaAssociacao}>
                {t.sintomasAssociados(
                  associacao.sintomas.map((sintoma) => textos.checkin.sintomas.nomes[sintoma]),
                )}
              </Texto>
            </View>
          ))}
        </View>
      )}

      <View style={styles.registro}>
        <Texto accessibilityRole="header" style={styles.rotulo}>
          {t.registro}
        </Texto>
        <View style={[styles.disposicao, empilhar && styles.linhaEmpilhada]}>
          <Texto style={[styles.nome, empilhar && styles.nomeEmpilhado]}>
            {textos.checkin.disposicao.rotulo}
          </Texto>
          <View style={styles.nivel}>
            <MarcasDeNivel nivel={registro.disposicao} cor={papeis.acentoTexto} />
            <Texto style={styles.valorDisposicao}>
              {textos.checkin.disposicao.niveis[registro.disposicao]}
            </Texto>
          </View>
        </View>
        {registro.semSintomas ? (
          <Texto suave style={styles.semSintomas}>
            {t.semSintomas}
          </Texto>
        ) : (
          <View style={styles.sintomas}>
            {registro.sintomas.map(({ sintoma, intensidade }, indice) => (
              <View
                key={sintoma}
                testID="sintoma-registro"
                style={[
                  styles.sintoma,
                  indice > 0 && styles.separador,
                  empilhar && styles.linhaEmpilhada,
                ]}
              >
                <Texto style={[styles.nome, empilhar && styles.nomeEmpilhado]}>
                  {textos.checkin.sintomas.nomes[sintoma]}
                </Texto>
                <View style={[styles.intensidade, empilhar && styles.intensidadeEmpilhada]}>
                  <MarcasDeNivel
                    nivel={intensidade}
                    cor={coresIntensidade[intensidade].fundo}
                  />
                  <Texto style={styles.valorIntensidade}>
                    {textos.checkin.sintomas.intensidades[intensidade]}
                  </Texto>
                </View>
              </View>
            ))}
          </View>
        )}
        <Texto suave style={styles.nota}>
          {t.contexto}
        </Texto>
      </View>
    </View>
  );
}

function MarcasDeNivel({ nivel, cor }: { nivel: Nivel; cor: string }) {
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.marcas}
    >
      {([1, 2, 3] as const).map((item) => (
        <View
          key={item}
          style={[styles.marca, { backgroundColor: item <= nivel ? cor : cores.blush }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  secao: { gap: espaco.md },
  estimativa: {
    marginHorizontal: -espaco.md,
    borderLeftWidth: 4,
    padding: espaco.md,
    gap: espaco.sm,
  },
  rotulo: { ...tipos.rotulo, color: papeis.textoSuave },
  linhaDaFase: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: espaco.md,
    rowGap: espaco.xs,
  },
  fase: { ...tipos.secao, flexShrink: 1 },
  faseVazia: { ...tipos.cartao },
  dia: { ...tipos.legenda, color: papeis.texto },
  origem: { ...tipos.apoio, color: papeis.texto },
  faixas: { flexDirection: 'row', gap: espaco.xs, marginTop: espaco.xs },
  traco: { flex: 1, height: 4, borderRadius: 2 },
  registro: { gap: espaco.sm },
  associacoes: { gap: espaco.md },
  associacao: { borderLeftWidth: 3, paddingLeft: espaco.sm, gap: espaco.xs },
  rotuloAssociacao: { ...tipos.rotulo, color: papeis.acentoTexto },
  notaAssociacao: { ...tipos.apoio },
  disposicao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    paddingVertical: espaco.sm,
  },
  nome: { ...tipos.corpo, flex: 1, flexShrink: 1 },
  nomeEmpilhado: { flex: 0 },
  nivel: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, flexShrink: 0 },
  valorDisposicao: { ...tipos.rotulo, color: papeis.acentoTexto },
  sintomas: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: cores.blush },
  sintoma: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.md,
    paddingVertical: espaco.sm,
  },
  separador: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: cores.blush },
  intensidade: { alignItems: 'flex-end', gap: espaco.xs, minWidth: 70, maxWidth: '40%' },
  linhaEmpilhada: { flexDirection: 'column', alignItems: 'stretch', gap: espaco.sm },
  intensidadeEmpilhada: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    gap: espaco.sm,
  },
  valorIntensidade: { ...tipos.legenda, color: papeis.textoSuave, textAlign: 'right' },
  marcas: { flexDirection: 'row', gap: 3 },
  marca: { height: 5, width: 12, borderRadius: 2 },
  semSintomas: { ...tipos.corpo, paddingVertical: espaco.sm },
  nota: { ...tipos.legenda, paddingTop: espaco.sm },
});
