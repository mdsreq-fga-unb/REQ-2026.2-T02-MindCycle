import { Controller, Get, Param } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import { type RetrospectivaDTO } from '@mindcycle/shared';
import type { UsuariaAutenticada } from '../account/usuaria.js';
import { RetrospectivaService } from './retrospectiva.service.js';

const anoSchema = z.coerce.number().int().min(2000).max(2100);
const mesSchema = z.coerce.number().int().min(1).max(12);

@Controller('retrospectiva')
export class RetrospectivaController {
  constructor(private readonly service: RetrospectivaService) {}

  // HU23. Sem id de conta na rota: o relatório é sempre o da sessão (RNF03).
  // Leitura pura dos próprios dados; não exige aceite dos termos (como relatorio).
  @Get(':ano/:mes')
  gerar(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Param('ano', { schema: anoSchema }) ano: number,
    @Param('mes', { schema: mesSchema }) mes: number,
  ): Promise<RetrospectivaDTO> {
    return this.service.gerar(usuaria, ano, mes);
  }
}
