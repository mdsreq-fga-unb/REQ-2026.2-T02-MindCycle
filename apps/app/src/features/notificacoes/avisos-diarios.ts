import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { situacaoDoCiclo, type Ciclo, type SituacaoCiclo } from '@mindcycle/shared';

import { dataDoAparelho } from './horario';

// HU03 e HU14: o que os avisos diários (lembrete e resumo) têm em comum.

/** A fase no dia do disparo, que pode ser amanhã: não a de quando o app abriu. */
export function situacaoNoDia(ciclo: Ciclo | undefined, disparo: Date): SituacaoCiclo | null {
  if (!ciclo) {
    return null;
  }
  return situacaoDoCiclo({
    inicios: ciclo.inicios,
    perfil: ciclo.perfil,
    hoje: dataDoAparelho(disparo),
  });
}

/** Conta as voltas ao app: de um dia para o outro, o próximo disparo muda. */
export function useVoltasAoApp() {
  const [voltas, setVoltas] = useState(0);
  useEffect(() => {
    const ouvinte = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        setVoltas((n) => n + 1);
      }
    });
    return () => ouvinte.remove();
  }, []);
  return voltas;
}
