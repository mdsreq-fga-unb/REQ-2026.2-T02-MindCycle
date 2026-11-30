import { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import {
  DIAS_PADRAO_RELATORIO,
  PERIODOS_RELATORIO,
  formatarDataBr,
  type FrequenciaSintoma,
  type Intensidade,
  type RelatorioSintomas,
} from '@mindcycle/shared';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { Aviso, Botao, Chip, Texto } from '@/ui/componentes';
import { cores, espaco, raio } from '@/ui/tema';

import { useRelatorioSintomas } from './consulta';

const t = textos.relatorioSintomas;
const INTENSIDADES: Intensidade[] = [1, 2, 3];

function linhaDoSintoma(frequencia: FrequenciaSintoma): string {
  const intensidades = INTENSIDADES.filter((i) => frequencia.porIntensidade[i] > 0).map((i) =>
    t.porIntensidade(textos.checkin.sintomas.intensidades[i], frequencia.porIntensidade[i]),
  );
  return t.sintoma(textos.checkin.sintomas.nomes[frequencia.sintoma], frequencia.dias, intensidades);
}

function linhaDosDias(frequencia: FrequenciaSintoma): string {
  return t.primeiroEUltimo(
    formatarDataBr(frequencia.primeiroDia),
    formatarDataBr(frequencia.ultimoDia),
  );
}

/**
 * HU35: o relatório em texto puro, que qualquer app de mensagem ou e-mail abre
 * e que a usuária pode imprimir ou mostrar na consulta.
 */
export function relatorioEmTexto(relatorio: RelatorioSintomas): string {
  const sintomas = relatorio.sintomas.flatMap((s) => [linhaDoSintoma(s), linhaDosDias(s)]);
  return [
    t.cabecalho,
    t.periodo(formatarDataBr(relatorio.de), formatarDataBr(relatorio.ate)),
    t.resumo(relatorio.diasComRegistro, relatorio.diasSemSintomas),
    '',
    ...(sintomas.length > 0 ? sintomas : [t.semSintomasNoPeriodo]),
    '',
    t.comoLer,
    t.naoEDiagnostico,
  ].join('\n');
}

/**
 * HU35, RNF02: a usuária vê o relatório antes de compartilhar, e ele só sai do
 * aparelho pelo menu de compartilhamento, para quem ela escolher.
 */
export function RelatorioDeSintomas() {
  const [dias, setDias] = useState<number>(DIAS_PADRAO_RELATORIO);
  const [erroAoCompartilhar, setErroAoCompartilhar] = useState(false);
  const relatorio = useRelatorioSintomas(dias);

  async function compartilhar(dados: RelatorioSintomas) {
    setErroAoCompartilhar(false);
    try {
      await Share.share({ title: t.cabecalho, message: relatorioEmTexto(dados) });
    } catch {
      setErroAoCompartilhar(true);
    }
  }

  const dados = relatorio.data;
  return (
    <View style={styles.relatorio}>
      <Texto style={{ fontWeight: '600' }}>{t.rotuloPeriodo}</Texto>
      <View style={styles.periodos}>
        {PERIODOS_RELATORIO.map((opcao) => (
          <Chip
            key={opcao}
            rotulo={t.opcaoPeriodo(opcao)}
            marcado={opcao === dias}
            onPress={() => setDias(opcao)}
          />
        ))}
      </View>

      {relatorio.isPending && <Texto suave>{t.carregando}</Texto>}
      {relatorio.isError && (
        <View style={{ gap: espaco.sm }}>
          <Aviso>{mensagemDeErro(relatorio.error)}</Aviso>
          <Botao
            titulo={textos.conexao.tentarDeNovo}
            variante="link"
            onPress={() => void relatorio.refetch()}
          />
        </View>
      )}

      {dados && (
        <>
          <View style={styles.cartao}>
            <Texto style={{ fontWeight: '700' }}>
              {t.periodo(formatarDataBr(dados.de), formatarDataBr(dados.ate))}
            </Texto>
            {dados.diasComRegistro === 0 ? (
              <Texto suave>{t.vazio}</Texto>
            ) : (
              <>
                <Texto suave>{t.resumo(dados.diasComRegistro, dados.diasSemSintomas)}</Texto>
                {dados.sintomas.length === 0 && <Texto>{t.semSintomasNoPeriodo}</Texto>}
                {dados.sintomas.map((frequencia) => (
                  <View key={frequencia.sintoma} style={styles.sintoma}>
                    <Texto>{linhaDoSintoma(frequencia)}</Texto>
                    <Texto suave>{linhaDosDias(frequencia).trim()}</Texto>
                  </View>
                ))}
                <Texto suave>{t.comoLer}</Texto>
              </>
            )}
          </View>

          {dados.diasComRegistro > 0 && (
            <>
              <Texto suave>{t.privacidade}</Texto>
              <Aviso>{erroAoCompartilhar ? t.erroAoCompartilhar : null}</Aviso>
              <Botao titulo={t.compartilhar} onPress={() => void compartilhar(dados)} />
            </>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  relatorio: { gap: espaco.md },
  periodos: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm },
  cartao: {
    padding: espaco.md,
    gap: espaco.sm,
    borderRadius: raio.campo,
    backgroundColor: cores.white,
    borderWidth: 1,
    borderColor: cores.blush,
  },
  sintoma: { gap: espaco.xs },
});
