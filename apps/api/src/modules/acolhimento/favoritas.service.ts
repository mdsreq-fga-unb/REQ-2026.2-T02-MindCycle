import { Injectable } from '@nestjs/common';
import {
  favoritasDaLista,
  type AtividadesFavoritas,
  type PraticaAcolhimento,
} from '@mindcycle/shared';
import { PrismaService } from '../../prisma/prisma.service.js';

/**
 * HU33: as práticas de acolhimento que a usuária marcou como de sua preferência.
 * Toda operação recebe o id da conta da sessão (RNF03): não há rota que aponte
 * para as favoritas de outra pessoa.
 */
@Injectable()
export class FavoritasService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(usuariaId: string): Promise<AtividadesFavoritas> {
    const linhas = await this.prisma.atividadeFavorita.findMany({
      where: { usuariaId },
      select: { pratica: true },
    });
    return { favoritas: favoritasDaLista(linhas.map((l) => l.pratica)) };
  }

  /**
   * Marcar de novo a mesma prática não cria outra linha nem dá erro. O
   * skipDuplicates vira um INSERT ... ON CONFLICT DO NOTHING: dois toques
   * seguidos no mesmo cartão não disputam a chave.
   */
  async marcar(
    usuariaId: string,
    pratica: PraticaAcolhimento,
  ): Promise<AtividadesFavoritas> {
    await this.prisma.atividadeFavorita.createMany({
      data: [{ usuariaId, pratica }],
      skipDuplicates: true,
    });
    return this.listar(usuariaId);
  }

  /** Desmarcar o que não era favorita não muda nada nem dá erro. */
  async desmarcar(
    usuariaId: string,
    pratica: PraticaAcolhimento,
  ): Promise<AtividadesFavoritas> {
    await this.prisma.atividadeFavorita.deleteMany({
      where: { usuariaId, pratica },
    });
    return this.listar(usuariaId);
  }
}
