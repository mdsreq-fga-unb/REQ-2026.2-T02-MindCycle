import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { horaLocal } from '@mindcycle/shared';

import Animated from 'react-native-reanimated';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { FaseDoRegistro } from '@/features/ciclo/fase-do-registro';
import { useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Aviso, Botao, Confirmacao, Texto } from '@/ui/componentes';
import { useMovimentoReduzido } from '@/ui/movimento';
import { espaco, papeis, raio, sombra, tipos } from '@/ui/tema';
import { ajusteDeLayout, entradaDeEstado, saidaDeEstado } from '@/ui/transicoes';

import { useCheckinsDoDia } from './consulta';
import { FormularioCheckin } from './formulario-checkin';
import { ResumoCheckin } from './resumo-checkin';

/**
 * HU04, RNF04: o registro rápido da tela inicial. Sem registro hoje, o formulário
 * já está aberto; com um, o cartão mostra o vigente do dia.
 */
export function CartaoCheckin() {
  const { conta } = useSessao();
  const doDia = useCheckinsDoDia();
  const [novoRegistro, setNovoRegistro] = useState(false);
  const [confirmacao, setConfirmacao] = useState<string>();

  const vigente = doDia.data?.vigente;
  const reduzido = useMovimentoReduzido();
  return (
    <Animated.View style={styles.cartao} layout={ajusteDeLayout(reduzido)}>
      <Texto accessibilityRole="header" style={styles.titulo}>
        {textos.checkin.titulo}
      </Texto>
      {doDia.isPending && <Texto suave>{textos.checkin.carregando}</Texto>}
      {doDia.isError && (
        <View style={{ gap: espaco.sm }}>
          <Aviso>{mensagemDeErro(doDia.error)}</Aviso>
          <Botao
            titulo={textos.conexao.tentarDeNovo}
            variante="link"
            onPress={() => void doDia.refetch()}
          />
        </View>
      )}
      {doDia.data && (!vigente || novoRegistro) && (
        <Animated.View
          key="formulario"
          style={styles.bloco}
          entering={entradaDeEstado(reduzido)}
          exiting={saidaDeEstado}>
          {!vigente && <Texto suave>{textos.checkin.subtitulo}</Texto>}
          <FormularioCheckin
            aoConcluir={() => {
              setNovoRegistro(false);
              setConfirmacao(textos.checkin.registrado);
            }}
            aoCancelar={novoRegistro ? () => setNovoRegistro(false) : undefined}
          />
        </Animated.View>
      )}
      {vigente && !novoRegistro && (
        <Animated.View
          key="resumo"
          style={styles.bloco}
          entering={entradaDeEstado(reduzido)}
          exiting={saidaDeEstado}>
          <Confirmacao>{confirmacao}</Confirmacao>
          <Texto style={{ fontWeight: '600' }}>{textos.checkin.hoje.titulo}</Texto>
          {conta && (
            <Texto suave>
              {textos.checkin.hoje.registradoAs(horaLocal(new Date(vigente.criadoEm), conta.fuso))}
            </Texto>
          )}
          <FaseDoRegistro registro={vigente} />
          <ResumoCheckin checkin={vigente} />
          <Botao
            titulo={textos.checkin.hoje.corrigir}
            variante="link"
            onPress={() =>
              router.push({ pathname: '/registro-corrigir', params: { id: vigente.id } })
            }
          />
          <Botao
            titulo={textos.checkin.hoje.novo}
            variante="link"
            onPress={() => {
              setConfirmacao(undefined);
              setNovoRegistro(true);
            }}
          />
        </Animated.View>
      )}
      <Botao
        titulo={textos.checkin.hoje.verRegistros}
        variante="link"
        onPress={() => router.push('/registros')}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cartao: {
    padding: espaco.md,
    gap: espaco.md,
    borderRadius: raio.cartao,
    backgroundColor: papeis.superficie,
    ...sombra.cartao,
  },
  titulo: tipos.cartao,
  bloco: { gap: espaco.md },
});
