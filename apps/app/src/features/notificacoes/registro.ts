import type { ConteudoNotificacao } from '@mindcycle/shared';

import { gravarItem, lerItem } from '@/sessao/armazenamento';

// HU29 (RNF01). O texto de um aviso é fixado quando ele é agendado. Para que
// mudar "Mostrar informações do ciclo" valha também para os avisos já
// agendados, o app guarda o conteúdo de cada um (as duas versões do texto) e o
// horário, e recompõe os pendentes quando a preferência muda.
//
// Fica no SecureStore, cifrado como os tokens: a versão com detalhes cita o
// ciclo. Um aviso por identificador: agendar de novo o mesmo substitui o anterior.

export interface AvisoRegistrado {
  /**
   * O identificador do agendamento. Por padrão, o tipo (um aviso por tipo); a
   * HU03 usa um por horário do lembrete. Ausente em registros antigos: vale o tipo.
   */
  id?: string;
  conteudo: ConteudoNotificacao;
  /** Instante do disparo, em ISO 8601. */
  em: string;
}

/** O identificador do aviso no agendador do sistema. */
export const idDoAviso = (aviso: AvisoRegistrado): string => aviso.id ?? aviso.conteudo.tipo;

export interface RegistroNotificacoes {
  ler(): Promise<AvisoRegistrado[]>;
  guardar(aviso: AvisoRegistrado): Promise<void>;
  remover(id: string): Promise<void>;
  limpar(): Promise<void>;
}

type Mapa = Partial<Record<string, AvisoRegistrado>>;

const CHAVE = 'mindcycle.notificacoes.agendadas';

/** Registro sobre um armazenamento de texto; os testes passam um em memória. */
export function criarRegistro(armazenamento: {
  ler(): Promise<string | null>;
  gravar(valor: string | null): Promise<void>;
}): RegistroNotificacoes {
  async function lerMapa(): Promise<Mapa> {
    const bruto = await armazenamento.ler();
    if (!bruto) {
      return {};
    }
    try {
      return JSON.parse(bruto) as Mapa;
    } catch {
      return {};
    }
  }

  async function gravarMapa(mapa: Mapa) {
    await armazenamento.gravar(Object.keys(mapa).length ? JSON.stringify(mapa) : null);
  }

  return {
    ler: async () => Object.values(await lerMapa()).filter((a) => a !== undefined),
    guardar: async (aviso) => {
      await gravarMapa({ ...(await lerMapa()), [idDoAviso(aviso)]: aviso });
    },
    remover: async (id) => {
      const mapa = await lerMapa();
      delete mapa[id];
      await gravarMapa(mapa);
    },
    limpar: () => armazenamento.gravar(null),
  };
}

export function criarRegistroEmMemoria(): RegistroNotificacoes {
  let valor: string | null = null;
  return criarRegistro({
    ler: async () => valor,
    gravar: async (novo) => {
      valor = novo;
    },
  });
}

export const registroDoAparelho = criarRegistro({
  ler: () => lerItem(CHAVE),
  gravar: (valor) => gravarItem(CHAVE, valor),
});
