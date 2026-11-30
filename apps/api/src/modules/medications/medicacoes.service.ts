import { HttpStatus, Injectable } from '@nestjs/common';
import { CodigoErro, type CadastroMedicacaoDto, type Medicacao } from '@mindcycle/shared';
import { erro } from '../../common/erro.js';
import type { Medicacao as LinhaMedicacao } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

function paraResposta(medicacao: LinhaMedicacao): Medicacao {
  return {
    id: medicacao.id,
    nome: medicacao.nome,
    uso: medicacao.uso,
    criadaEm: medicacao.criadaEm.toISOString(),
  };
}

// HU30. Cadastro só para consulta da usuária: nada no app depende dele.
@Injectable()
export class MedicacoesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Em ordem alfabética, sem diferenciar maiúsculas e acentos. */
  async listar(usuariaId: string): Promise<Medicacao[]> {
    const medicacoes = await this.prisma.medicacao.findMany({ where: { usuariaId } });
    return medicacoes
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }))
      .map(paraResposta);
  }

  async cadastrar(usuariaId: string, dados: CadastroMedicacaoDto): Promise<Medicacao> {
    const medicacao = await this.prisma.medicacao.create({
      data: { usuariaId, nome: dados.nome, uso: dados.uso },
    });
    return paraResposta(medicacao);
  }

  /** Substitui nome e uso na mesma linha: não cria cadastro novo. */
  async alterar(usuariaId: string, id: string, dados: CadastroMedicacaoDto): Promise<Medicacao> {
    await this.exigirDona(usuariaId, id);
    const { count } = await this.prisma.medicacao.updateMany({
      where: { id, usuariaId },
      data: { nome: dados.nome, uso: dados.uso },
    });
    if (count !== 1) throw erro(HttpStatus.NOT_FOUND, CodigoErro.NaoEncontrado);
    return paraResposta(await this.prisma.medicacao.findUniqueOrThrow({ where: { id } }));
  }

  async excluir(usuariaId: string, id: string): Promise<void> {
    await this.exigirDona(usuariaId, id);
    // deleteMany: se outra requisição apagou no meio, não falha.
    await this.prisma.medicacao.deleteMany({ where: { id, usuariaId } });
  }

  private async exigirDona(usuariaId: string, id: string): Promise<void> {
    const medicacao = await this.prisma.medicacao.findUnique({
      where: { id },
      select: { usuariaId: true },
    });
    if (!medicacao) throw erro(HttpStatus.NOT_FOUND, CodigoErro.NaoEncontrado);
    if (medicacao.usuariaId !== usuariaId) {
      throw erro(HttpStatus.FORBIDDEN, CodigoErro.AcessoNegado);
    }
  }
}
