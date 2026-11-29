import { ListaSugestoes } from '@/features/acolhimento/lista-sugestoes';
import { textos } from '@/textos';
import { Texto, Titulo } from '@/ui/componentes';
import { espaco } from '@/ui/tema';

import { Destaque, Moldura, type PropsMiniatura } from './moldura';

const t = textos.acolhimento.sugestoes;

/** Aba Acolhimento: as práticas do dia, cada uma com tempo e jeito de fazer. */
export function MiniaturaAcolhimento({ largura, destacar }: PropsMiniatura) {
  return (
    <Moldura id="acolhimento" largura={largura}>
      <Titulo>{textos.acolhimento.titulo}</Titulo>
      <Texto suave>{t.convite}</Texto>
      <Destaque numero={1} visivel={destacar}>
        <ListaSugestoes sugestoes={[{ id: 'respiracao_lenta', duracaoMinutos: 3 }]} />
      </Destaque>
      <Destaque numero={2} visivel={destacar}>
        <ListaSugestoes sugestoes={[{ id: 'alongamento_curto', duracaoMinutos: 5 }]} />
      </Destaque>
      <ListaSugestoes sugestoes={[{ id: 'pausa_sem_tela', duracaoMinutos: 5 }]} />
      <Destaque numero={3} visivel={destacar}>
        {/* Folga à direita para o número do passo não cobrir o texto. */}
        <Texto suave style={{ paddingVertical: espaco.sm, paddingRight: espaco.xl }}>
          {t.rodape}
        </Texto>
      </Destaque>
    </Moldura>
  );
}
