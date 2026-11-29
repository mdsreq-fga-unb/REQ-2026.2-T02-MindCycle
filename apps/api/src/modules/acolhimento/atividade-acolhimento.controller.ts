import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import {
  dataLocalSchema,
  registroAtividadeSchema,
  type AtividadeAcolhimento,
  type RegistroAtividadeDto,
} from '@mindcycle/shared';
import type { UsuariaAutenticada } from '../account/usuaria.js';
import { ConsentGuard } from '../consent/consent.guard.js';
import { AtividadeAcolhimentoService } from './atividade-acolhimento.service.js';

@Controller('acolhimento/atividades')
export class AtividadeAcolhimentoController {
  constructor(private readonly service: AtividadeAcolhimentoService) {}

  // HU24 CA1/CA2: registra que a usuária realizou uma prática.
  @Post()
  @UseGuards(ConsentGuard)
  registrar(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Body({ schema: registroAtividadeSchema }) dados: RegistroAtividadeDto,
  ): Promise<AtividadeAcolhimento> {
    return this.service.registrar(usuaria, dados);
  }

  // Retorna os registros do dia (padrão: hoje). Sem ConsentGuard: só leitura.
  @Get()
  doDia(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Query('dataLocal', { schema: dataLocalSchema.optional() }) dataLocal?: string,
  ): Promise<AtividadeAcolhimento[]> {
    return this.service.doDia(usuaria, dataLocal);
  }

  // HU24 CA3: remove um registro pelo id.
  @Delete(':id')
  @UseGuards(ConsentGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remover(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Param('id', { schema: z.uuid() }) id: string,
  ): Promise<void> {
    return this.service.remover(usuaria, id);
  }
}
