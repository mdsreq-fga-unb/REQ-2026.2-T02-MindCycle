import { View } from 'react-native';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { useSugestoesAcolhimento } from '@/features/acolhimento/consulta';
import { SecaoFavoritas, useFavoritas } from '@/features/acolhimento/favoritas';
import { ListaSugestoes } from '@/features/acolhimento/lista-sugestoes';
import { useCorDaFaseHoje } from '@/features/ciclo/cor-da-fase';
import { useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Aviso, Botao, Tela, Texto, Titulo } from '@/ui/componentes';
import { useAtualizarTela } from '@/ui/atualizar-tela';
import { espaco } from '@/ui/tema';

// HU21: as sugestões do dia. HU33: favoritas. HU24: registrar práticas.
export default function Acolhimento() {
  const corDaFase = useCorDaFaseHoje();
  const atualizar = useAtualizarTela();
  const sugestoes = useSugestoesAcolhimento();
  const favoritas = useFavoritas();
  const { conta } = useSessao();
  const t = textos.acolhimento.sugestoes;

  return (
    <Tela naAba aoAtualizar={atualizar} fundo="mare" corDaFase={corDaFase}>
      <Titulo>{textos.acolhimento.titulo}</Titulo>
      <Texto suave>{t.convite}</Texto>

      {sugestoes.isPending && <Texto suave>{t.carregando}</Texto>}
      {sugestoes.isError && (
        <View style={{ gap: espaco.sm }}>
          <Aviso>{mensagemDeErro(sugestoes.error)}</Aviso>
          <Botao
            titulo={textos.conexao.tentarDeNovo}
            variante="link"
            onPress={() => void sugestoes.refetch()}
          />
        </View>
      )}
      {sugestoes.data && conta && (
        <>
          <ListaSugestoes
            sugestoes={sugestoes.data.sugestoes}
            controle={favoritas.controle}
            hoje={conta.hoje}
          />
          <Texto suave>{t.rodape}</Texto>
        </>
      )}

      <SecaoFavoritas favoritas={favoritas} />
    </Tela>
  );
}
