import { Injectable } from '@nestjs/common';
import {
  PREFERENCIAS_NOTIFICACAO_PADRAO,
  type PreferenciasNotificacao,
  type PreferenciasNotificacaoDto,
} from '@mindcycle/shared';
import { PrismaService } from '../../prisma/prisma.service.js';

/** HU29: preferências globais da conta; sem linha gravada, valem os padrões. */
@Injectable()
export class PreferenciasNotificacaoService {
  constructor(private readonly prisma: PrismaService) {}

  async consultar(usuariaId: string): Promise<PreferenciasNotificacao> {
    const registro = await this.prisma.preferenciasNotificacao.findUnique({
      where: { usuariaId },
    });
    if (!registro) {
      return { ...PREFERENCIAS_NOTIFICACAO_PADRAO, atualizadoEm: null };
    }
    return paraResposta(registro);
  }

  /** O id vem só da sessão (RNF03): o corpo não tem como apontar outra conta. */
  async atualizar(
    usuariaId: string,
    dados: PreferenciasNotificacaoDto,
  ): Promise<PreferenciasNotificacao> {
    const valores = { ativas: dados.ativas, detalhesDoCiclo: dados.detalhesDoCiclo };
    const registro = await this.prisma.preferenciasNotificacao.upsert({
      where: { usuariaId },
      create: { usuariaId, ...valores },
      update: valores,
    });
    return paraResposta(registro);
  }
}

function paraResposta(registro: {
  ativas: boolean;
  detalhesDoCiclo: boolean;
  atualizadoEm: Date;
}): PreferenciasNotificacao {
  return {
    ativas: registro.ativas,
    detalhesDoCiclo: registro.detalhesDoCiclo,
    atualizadoEm: registro.atualizadoEm.toISOString(),
  };
}
