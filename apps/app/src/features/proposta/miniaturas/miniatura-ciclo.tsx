import type { SituacaoCiclo } from '@mindcycle/shared';

import { CalendarioDoCiclo } from '@/features/ciclo/calendario-do-ciclo';
import { SituacaoDoCiclo } from '@/features/ciclo/situacao-do-ciclo';
import { textos } from '@/textos';
import { Botao, Titulo } from '@/ui/componentes';

import { Destaque, Moldura, type PropsMiniatura } from './moldura';

// Um ciclo de exemplo: começou em 09/11 e hoje é o 20º dia, na fase lútea.
const HOJE = '2026-11-28';
const situacao: SituacaoCiclo = { estimada: true, diaDoCiclo: 20, fase: 'lutea', duracao: 28 };
const inicios = [{ id: 'exemplo', data: '2026-11-09' }];
const perfil = { duracaoMedia: 28, irregular: false };
const nada = () => {};

/** Aba Ciclo: o dia e a fase estimada, o registro do início e o calendário. */
export function MiniaturaCiclo({ largura, destacar }: PropsMiniatura) {
  return (
    <Moldura id="ciclo" largura={largura}>
      <Titulo>{textos.ciclo.seuCiclo.titulo}</Titulo>
      <Destaque numero={1} visivel={destacar}>
        <SituacaoDoCiclo situacao={situacao} />
      </Destaque>
      <Destaque numero={2} visivel={destacar}>
        <Botao titulo={textos.ciclo.seuCiclo.comecou} variante="secundario" onPress={nada} />
      </Destaque>
      <Destaque numero={3} visivel={destacar}>
        <CalendarioDoCiclo inicios={inicios} perfil={perfil} hoje={HOJE} faseAtual="lutea" />
      </Destaque>
    </Moldura>
  );
}
