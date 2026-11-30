import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import {
  registroDiagnosticoSchema,
  type Diagnostico,
  type RegistroDiagnosticoDto,
} from '@mindcycle/shared';
import type { UsuariaAutenticada } from '../account/usuaria.js';
import { ConsentGuard } from '../consent/consent.guard.js';
import { DiagnosticosService } from './diagnosticos.service.js';

// HU34. Nenhum diagnóstico é salvo antes do aceite dos termos (RNF02).
@Controller('diagnosticos')
export class DiagnosticosController {
  constructor(private readonly diagnosticos: DiagnosticosService) {}

  @Get()
  listar(@CurrentUser() usuaria: UsuariaAutenticada): Promise<Diagnostico[]> {
    return this.diagnosticos.listar(usuaria.id);
  }

  @Post()
  @UseGuards(ConsentGuard)
  registrar(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Body({ schema: registroDiagnosticoSchema }) dados: RegistroDiagnosticoDto,
  ): Promise<Diagnostico> {
    return this.diagnosticos.registrar(usuaria.id, dados);
  }

  // Sem ConsentGuard: apagar o próprio dado não pode depender do aceite.
  @Delete(':id')
  @HttpCode(204)
  remover(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Param('id', { schema: z.uuid() }) id: string,
  ): Promise<void> {
    return this.diagnosticos.remover(usuaria.id, id);
  }
}
