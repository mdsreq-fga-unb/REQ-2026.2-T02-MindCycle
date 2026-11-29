import { router } from 'expo-router';

import { RelatorioDeSintomas } from '@/features/checkin/relatorio-sintomas';
import { textos } from '@/textos';
import { Botao, Tela, Texto, Titulo } from '@/ui/componentes';

// HU35. Abre por cima das abas, a partir de Meus registros.
export default function RelatorioSintomasTela() {
  return (
    <Tela noTopo>
      <Titulo>{textos.relatorioSintomas.titulo}</Titulo>
      <Texto suave>{textos.relatorioSintomas.subtitulo}</Texto>
      <RelatorioDeSintomas />
      <Botao titulo={textos.relatorioSintomas.voltar} variante="link" onPress={voltar} />
    </Tela>
  );
}

function voltar() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/registros');
  }
}
