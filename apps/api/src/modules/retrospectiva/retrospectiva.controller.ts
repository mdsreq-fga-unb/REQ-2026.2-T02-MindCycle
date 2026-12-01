import { Controller, Get, Param, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import { type ComparacaoDTO, type RetrospectivaDTO } from '@mindcycle/shared';
import type { UsuariaAutenticada } from '../account/usuaria.js';
import { RetrospectivaService } from './retrospectiva.service.js';

const anoSchema = z.coerce.number().int().min(2000).max(2100);
const mesSchema = z.coerce.number().int().min(1).max(12);

@Controller('retrospectiva')
export class RetrospectivaController {
  constructor(private readonly service: RetrospectivaService) {}

  // HU31. Rota estática declarada antes de :ano/:mes para evitar conflito de roteamento.
  @Get('comparacao')
  comparar(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Query('ano1', { schema: anoSchema }) ano1: number,
    @Query('mes1', { schema: mesSchema }) mes1: number,
    @Query('ano2', { schema: anoSchema }) ano2: number,
    @Query('mes2', { schema: mesSchema }) mes2: number,
  ): Promise<ComparacaoDTO> {
    return this.service.comparar(usuaria, ano1, mes1, ano2, mes2);
  }

  // HU23. Sem id de conta na rota: o relatório é sempre o da sessão (RNF03).
  @Get(':ano/:mes')
  gerar(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Param('ano', { schema: anoSchema }) ano: number,
    @Param('mes', { schema: mesSchema }) mes: number,
  ): Promise<RetrospectivaDTO> {
    return this.service.gerar(usuaria, ano, mes);
  }
}
