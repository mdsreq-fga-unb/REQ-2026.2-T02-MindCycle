import { View } from 'react-native';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { useSugestoesAcolhimento } from '@/features/acolhimento/consulta';
import { SecaoFavoritas, useFavoritas } from '@/features/acolhimento/favoritas';
import { ListaSugestoes } from '@/features/acolhimento/lista-sugestoes';
import { useCorDaFaseHoje } from '@/features/ciclo/cor-da-fase';
import { textos } from '@/textos';
import { Aviso, Botao, Tela, Texto, Titulo } from '@/ui/componentes';
import { useAtualizarTela } from '@/ui/atualizar-tela';
import { espaco } from '@/ui/tema';

// HU21: as sugestões do dia. Título, uma linha de convite e já as práticas; o
// que é contexto fica embaixo delas. HU33: cada prática pode ser guardada como
// favorita, e as favoritas ficam numa seção própria depois das sugestões.
export default function Acolhimento() {
  const corDaFase = useCorDaFaseHoje();
  const atualizar = useAtualizarTela();
  const sugestoes = useSugestoesAcolhimento();
  const favoritas = useFavoritas();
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
      {sugestoes.data && (
        <>
          <ListaSugestoes sugestoes={sugestoes.data.sugestoes} controle={favoritas.controle} />
          <Texto suave>{t.rodape}</Texto>
        </>
      )}

      <SecaoFavoritas favoritas={favoritas} />
    </Tela>
  );
}
