import type { Checkin } from '@mindcycle/shared';
import { FASES } from '@mindcycle/shared';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { api } from '@/api/endpoints';
import { chaveCheckins } from '@/features/checkin/consulta';
import { textos } from '@/textos';
import { Aviso, Botao, Texto } from '@/ui/componentes';
import { cores, coresFase, espaco, papeis, tipos } from '@/ui/tema';

/** HU08: só os sintomas do registro vigente alimentam a estimativa, nunca as datas da HU05. */
export function FaseDoRegistro({ registro }: { registro: Checkin }) {
  const t = textos.faseDoRegistro;
  const sintomas = registro.semSintomas ? [] : registro.sintomas.map(({ sintoma }) => sintoma);
  const consulta = useQuery({
    queryKey: [
      ...chaveCheckins,
      'estimativa-sintomas',
      registro.id,
      registro.atualizadoEm,
      sintomas,
    ],
    queryFn: () => api.estimarFasePorSintomas({ sintomas }),
    retry: false,
  });
  const resultado = consulta.data;
  const fases = resultado
    ? resultado.sugerida
      ? [resultado.fase]
      : resultado.fasesCompativeis
    : [];

  return (
    <View style={styles.secao} accessibilityLiveRegion="polite">
      <Texto accessibilityRole="header" style={styles.titulo}>
        {t.titulo}
      </Texto>
      {consulta.isPending && <Texto suave>{t.carregando}</Texto>}
      {consulta.isError && (
        <>
          <Aviso>{mensagemDeErro(consulta.error)}</Aviso>
          <Botao
            titulo={textos.conexao.tentarDeNovo}
            variante="link"
            onPress={() => {
              void consulta.refetch();
            }}
          />
        </>
      )}
      {!consulta.isError && resultado && (
        <>
          <View accessibilityLabel={t.fases} style={styles.faixas}>
            {FASES.map((fase) => (
              <View key={fase} style={styles.marcador}>
                <View
                  style={[
                    styles.traco,
                    { backgroundColor: fases.includes(fase) ? coresFase[fase] : cores.blush },
                  ]}
                />
                <Texto
                  suave={!fases.includes(fase)}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  numberOfLines={1}
                  style={{ fontSize: 12, fontWeight: fases.includes(fase) ? '700' : '400' }}
                >
                  {textos.ciclo.fases.porFase[fase].nome}
                </Texto>
              </View>
            ))}
          </View>
          <Texto style={styles.fase}>
            {resultado.sugerida
              ? textos.ciclo.fases.porFase[resultado.fase].nome
              : fases.length
                ? t.variasFases
                : t.semSintomas}
          </Texto>
          {resultado.sugerida ? (
            <Texto>{t.associados(sintomas.map((s) => textos.checkin.sintomas.nomes[s]))}</Texto>
          ) : (
            <>
              {fases.length > 0 && (
                <Texto>
                  {t.fasesCompativeis(fases.map((fase) => textos.ciclo.fases.porFase[fase].nome))}
                </Texto>
              )}
              <Texto suave>{t.motivos[resultado.motivo]}</Texto>
            </>
          )}
          <Texto suave style={styles.nota}>
            {t.nota}
          </Texto>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  secao: { gap: espaco.sm, borderTopWidth: 1, borderTopColor: cores.blush, paddingTop: espaco.md },
  titulo: tipos.rotulo,
  fase: { ...tipos.cartao, color: papeis.acentoTexto },
  nota: tipos.legenda,
  faixas: { flexDirection: 'row', gap: espaco.sm, paddingVertical: espaco.sm },
  marcador: { flex: 1, minWidth: 0, gap: espaco.xs },
  traco: { height: 5, borderRadius: 2 },
});
