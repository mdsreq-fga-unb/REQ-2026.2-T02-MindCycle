import { Injectable } from '@nestjs/common';
import {
  dataLocal,
  montarRetrospectiva,
  somarDias,
  type ComparacaoDTO,
  type DataLocal,
  type Intensidade,
  type Nivel,
  type PraticaAcolhimento,
  type RetrospectivaDTO,
  type Sintoma,
} from '@mindcycle/shared';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { UsuariaAutenticada } from '../account/usuaria.js';

// DATE chega como meia-noite UTC: a data local é o prefixo do ISO.
const paraData = (data: DataLocal) => new Date(`${data}T00:00:00Z`);
const deData = (data: Date): DataLocal => data.toISOString().slice(0, 10);

// Margem de 15 h para cobrir qualquer deslocamento de fuso (máximo ±14 h)
// ao filtrar concluidaEm (Timestamptz) no banco antes do ajuste local.
const BUFFER_MS = 15 * 60 * 60 * 1000;

@Injectable()
export class RetrospectivaService {
  constructor(private readonly prisma: PrismaService) {}

  async gerar(
    usuaria: UsuariaAutenticada,
    ano: number,
    mes: number,
  ): Promise<RetrospectivaDTO> {
    const mesPadded = String(mes).padStart(2, '0');
    const de: DataLocal = `${ano}-${mesPadded}-01`;

    const anoProx = mes === 12 ? ano + 1 : ano;
    const mesProx = mes === 12 ? 1 : mes + 1;
    const primeiroDiaProx: DataLocal = `${anoProx}-${String(mesProx).padStart(2, '0')}-01`;
    const ate: DataLocal = somarDias(primeiroDiaProx, -1);

    // Para concluidaEm (Timestamptz), consulta com buffer e filtra localmente.
    const deBuscaUtc = new Date(paraData(de).getTime() - BUFFER_MS);
    const ateBuscaUtc = new Date(paraData(primeiroDiaProx).getTime() + BUFFER_MS);

    const [inicios, checkins, tarefasDb, atividades] = await Promise.all([
      this.prisma.inicioMenstruacao.findMany({
        where: {
          usuariaId: usuaria.id,
          data: { gte: paraData(de), lte: paraData(ate) },
        },
        select: { data: true },
      }),
      this.prisma.checkin.findMany({
        where: {
          usuariaId: usuaria.id,
          dataLocal: { gte: paraData(de), lte: paraData(ate) },
        },
        select: {
          dataLocal: true,
          criadoEm: true,
          disposicao: true,
          semSintomas: true,
          sintomas: { select: { sintoma: true, intensidade: true } },
        },
      }),
      this.prisma.tarefa.findMany({
        where: {
          usuariaId: usuaria.id,
          concluidaEm: { gte: deBuscaUtc, lt: ateBuscaUtc },
        },
        select: { titulo: true, concluidaEm: true },
      }),
      this.prisma.atividadeAcolhimento.findMany({
        where: {
          usuariaId: usuaria.id,
          dataLocal: { gte: paraData(de), lte: paraData(ate) },
        },
        select: { pratica: true },
      }),
    ]);

    // Filtra tarefas pelo dia local da usuária (ajuste de fuso).
    const tarefas = tarefasDb
      .filter((t) => t.concluidaEm != null)
      .map((t) => ({
        titulo: t.titulo,
        concluidaEm: dataLocal(t.concluidaEm!, usuaria.fuso),
      }))
      .filter((t) => t.concluidaEm >= de && t.concluidaEm <= ate);

    return montarRetrospectiva({
      ano,
      mes,
      inicios: inicios.map((i) => deData(i.data)),
      checkins: checkins.map((c) => ({
        dataLocal: deData(c.dataLocal),
        criadoEm: c.criadoEm.toISOString(),
        disposicao: c.disposicao as Nivel,
        semSintomas: c.semSintomas,
        sintomas: c.sintomas.map((s) => ({
          sintoma: s.sintoma as Sintoma,
          intensidade: s.intensidade as Intensidade,
        })),
      })),
      tarefas,
      atividades: atividades.map((a) => ({
        pratica: a.pratica as PraticaAcolhimento,
      })),
    });
  }

  // HU31. Reutiliza gerar() duas vezes em paralelo (CA3 do HU23).
  async comparar(
    usuaria: UsuariaAutenticada,
    ano1: number,
    mes1: number,
    ano2: number,
    mes2: number,
  ): Promise<ComparacaoDTO> {
    const [a, b] = await Promise.all([
      this.gerar(usuaria, ano1, mes1),
      this.gerar(usuaria, ano2, mes2),
    ]);
    return { a, b };
  }
}
