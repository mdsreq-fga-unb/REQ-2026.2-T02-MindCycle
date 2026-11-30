import { router } from 'expo-router';
import { View } from 'react-native';

import { SecaoPin } from '@/features/conta/secao-pin';
import { SecaoNotificacoes } from '@/features/notificacoes/secao-notificacoes';
import { useSessao } from '@/sessao/sessao';
import { useCorDaFaseHoje } from '@/features/ciclo/cor-da-fase';
import { textos } from '@/textos';
import { Botao, Tela, Texto, Titulo } from '@/ui/componentes';
import { useAtualizarTela } from '@/ui/atualizar-tela';
import { espaco } from '@/ui/tema';

// Dados da conta, saída, exclusão (HU36), PIN (HU11), notificações (HU29) e dados de saúde (HU30, HU34).
export default function Conta() {
  const corDaFase = useCorDaFaseHoje();
  const atualizar = useAtualizarTela();
  const { conta, sair } = useSessao();

  return (
    <Tela naAba aoAtualizar={atualizar} fundo="mare" corDaFase={corDaFase}>
      <Titulo>{textos.conta.titulo}</Titulo>
      {conta && <Texto>{textos.conta.email(conta.email)}</Texto>}
      <SecaoPin />
      <SecaoNotificacoes />
      <View style={{ gap: espaco.xs }}>
        <Texto accessibilityRole="header" style={{ fontWeight: '700' }}>
          {textos.conta.saude}
        </Texto>
        <Botao
          titulo={textos.conta.medicacoes}
          variante="secundario"
          onPress={() => router.push('/medicacoes')}
        />
        <Botao
          titulo={textos.conta.diagnosticos}
          variante="secundario"
          onPress={() => router.push('/diagnosticos')}
        />
      </View>
      <Botao
        titulo={textos.proposta.consultar}
        variante="link"
        onPress={() => router.push('/proposta-consultar')}
      />
      <Botao titulo={textos.termos.consultar} variante="link" onPress={() => router.push('/termos-consultar')} />
      <Botao titulo={textos.conta.sair} variante="link" onPress={sair} />
      <Botao
        titulo={textos.conta.excluir}
        variante="link"
        onPress={() => router.push('/excluir-conta')}
      />
    </Tela>
  );
}
