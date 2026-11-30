import { HttpStatus, Injectable } from '@nestjs/common';
import {
  CodigoErro,
  normalizarNomeDiagnostico,
  type Diagnostico,
  type RegistroDiagnosticoDto,
} from '@mindcycle/shared';
import { erro } from '../../common/erro.js';
import type { Diagnostico as LinhaDiagnostico } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

function paraResposta(diagnostico: LinhaDiagnostico): Diagnostico {
  return {
    id: diagnostico.id,
    nome: diagnostico.nome,
    criadoEm: diagnostico.criadoEm.toISOString(),
  };
}

// HU34. Registro só para consulta da usuária: nada no app depende dele.
@Injectable()
export class DiagnosticosService {
  constructor(private readonly prisma: PrismaService) {}

  /** Em ordem alfabética, sem diferenciar maiúsculas e acentos. */
  async listar(usuariaId: string): Promise<Diagnostico[]> {
    const diagnosticos = await this.prisma.diagnostico.findMany({ where: { usuariaId } });
    return diagnosticos
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }))
      .map(paraResposta);
  }

  /** Registrar de novo o mesmo diagnóstico devolve o registro que já existe. */
  async registrar(usuariaId: string, dados: RegistroDiagnosticoDto): Promise<Diagnostico> {
    const nomeNormalizado = normalizarNomeDiagnostico(dados.nome);
    const diagnostico = await this.prisma.diagnostico.upsert({
      where: { usuariaId_nomeNormalizado: { usuariaId, nomeNormalizado } },
      update: {},
      create: { usuariaId, nome: dados.nome, nomeNormalizado },
    });
    return paraResposta(diagnostico);
  }

  async remover(usuariaId: string, id: string): Promise<void> {
    const diagnostico = await this.prisma.diagnostico.findUnique({
      where: { id },
      select: { usuariaId: true },
    });
    if (!diagnostico) throw erro(HttpStatus.NOT_FOUND, CodigoErro.NaoEncontrado);
    if (diagnostico.usuariaId !== usuariaId) {
      throw erro(HttpStatus.FORBIDDEN, CodigoErro.AcessoNegado);
    }
    // deleteMany: se outra requisição apagou no meio, não falha.
    await this.prisma.diagnostico.deleteMany({ where: { id, usuariaId } });
  }
}
