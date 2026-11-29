import { HttpStatus, Injectable } from '@nestjs/common';
import {
  CodigoErro,
  type AtividadeAcolhimento,
  type DataLocal,
  type RegistroAtividadeDto,
} from '@mindcycle/shared';
import { erro } from '../../common/erro.js';
import { Relogio } from '../../common/relogio.js';
import type { AtividadeAcolhimento as LinhaAtividade } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { UsuariaAutenticada } from '../account/usuaria.js';

// Colunas DATE chegam como meia-noite UTC: a data local é o prefixo do ISO.
const paraData = (data: DataLocal) => new Date(`${data}T00:00:00Z`);
const deData = (data: Date): DataLocal => data.toISOString().slice(0, 10);

function paraResposta(linha: LinhaAtividade): AtividadeAcolhimento {
  return {
    id: linha.id,
    pratica: linha.pratica as AtividadeAcolhimento['pratica'],
    dataLocal: deData(linha.dataLocal),
    registradoEm: linha.registradoEm.toISOString(),
  };
}

@Injectable()
export class AtividadeAcolhimentoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly relogio: Relogio,
  ) {}

  // HU24 CA1/CA2: registra a prática; datas futuras são rejeitadas (CA4).
  async registrar(
    usuaria: UsuariaAutenticada,
    dados: RegistroAtividadeDto,
  ): Promise<AtividadeAcolhimento> {
    const hoje = this.relogio.hoje(usuaria.fuso);
    if (dados.dataLocal > hoje) {
      throw erro(HttpStatus.BAD_REQUEST, CodigoErro.DataNoFuturo);
    }
    const linha = await this.prisma.atividadeAcolhimento.create({
      data: {
        usuariaId: usuaria.id,
        pratica: dados.pratica,
        dataLocal: paraData(dados.dataLocal),
      },
    });
    return paraResposta(linha);
  }

  // Retorna os registros de um dia específico (padrão: hoje).
  async doDia(
    usuaria: UsuariaAutenticada,
    dataLocal?: DataLocal,
  ): Promise<AtividadeAcolhimento[]> {
    const dia = dataLocal ?? this.relogio.hoje(usuaria.fuso);
    const linhas = await this.prisma.atividadeAcolhimento.findMany({
      where: { usuariaId: usuaria.id, dataLocal: paraData(dia) },
      orderBy: { registradoEm: 'asc' },
    });
    return linhas.map(paraResposta);
  }

  // HU24 CA3: remove um registro específico (toggle). Retorna 404 se não
  // pertencer à usuária ou não existir.
  async remover(usuaria: UsuariaAutenticada, id: string): Promise<void> {
    const linha = await this.prisma.atividadeAcolhimento.findUnique({
      where: { id },
      select: { usuariaId: true },
    });
    if (!linha || linha.usuariaId !== usuaria.id) {
      throw erro(HttpStatus.NOT_FOUND, CodigoErro.NaoEncontrado);
    }
    await this.prisma.atividadeAcolhimento.delete({ where: { id } });
  }
}
