import { router } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import { SecaoPin } from '@/features/conta/secao-pin';
import { SecaoNotificacoes } from '@/features/notificacoes/secao-notificacoes';
import { useSessao } from '@/sessao/sessao';
import { useCorDaFaseHoje } from '@/features/ciclo/cor-da-fase';
import { textos } from '@/textos';
import { useAtualizarTela } from '@/ui/atualizar-tela';
import { Cartao } from '@/ui/cartao';
import { Tela, Texto, Titulo, TituloSecao } from '@/ui/componentes';
import { LinhaDeLista } from '@/ui/linha-de-lista';
import { espaco, tipos } from '@/ui/tema';

// Dados da conta, saída, exclusão (HU36), PIN (HU11), notificações (HU29) e dados
// de saúde (HU30, HU34), em grupos como numa tela de ajustes.
export default function Conta() {
  const corDaFase = useCorDaFaseHoje();
  const atualizar = useAtualizarTela();
  const { conta, sair } = useSessao();

  return (
    <Tela naAba aoAtualizar={atualizar} fundo="mare" corDaFase={corDaFase}>
      <View style={{ gap: 2 }}>
        <Titulo>{textos.conta.titulo}</Titulo>
        {conta && <Texto style={tipos.apoio}>{textos.conta.email(conta.email)}</Texto>}
      </View>
      <Grupo titulo={textos.conta.seguranca}>
        <SecaoPin />
      </Grupo>
      <SecaoNotificacoes />
      <Grupo titulo={textos.conta.saude}>
        <Cartao>
          <LinhaDeLista titulo={textos.conta.medicacoes} onPress={() => router.push('/medicacoes')} />
          <LinhaDeLista titulo={textos.conta.diagnosticos} onPress={() => router.push('/diagnosticos')} />
        </Cartao>
      </Grupo>
      <Grupo titulo={textos.conta.sobre}>
        <Cartao>
          <LinhaDeLista titulo={textos.conta.retrospectiva} onPress={() => router.push('/retrospectiva-mensal')} />
          <LinhaDeLista titulo={textos.conta.comparacao} onPress={() => router.push('/comparacao-mensal')} />
          <LinhaDeLista titulo={textos.proposta.consultar} onPress={() => router.push('/proposta-consultar')} />
          <LinhaDeLista titulo={textos.termos.consultar} onPress={() => router.push('/termos-consultar')} />
        </Cartao>
      </Grupo>
      <Cartao>
        <LinhaDeLista titulo={textos.conta.sair} onPress={sair} />
        <LinhaDeLista titulo={textos.conta.excluir} destrutiva onPress={() => router.push('/excluir-conta')} />
      </Cartao>
    </Tela>
  );
}

function Grupo({ titulo, children }: PropsWithChildren<{ titulo: string }>) {
  return (
    <View style={{ gap: espaco.sm }}>
      <TituloSecao>{titulo}</TituloSecao>
      {children}
    </View>
  );
}
