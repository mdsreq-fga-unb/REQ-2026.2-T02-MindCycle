import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import {
  cadastroMedicacaoSchema,
  type CadastroMedicacaoDto,
  type Medicacao,
} from '@mindcycle/shared';
import type { UsuariaAutenticada } from '../account/usuaria.js';
import { ConsentGuard } from '../consent/consent.guard.js';
import { MedicacoesService } from './medicacoes.service.js';

// HU30. Medicação é dado de saúde: gravar exige o aceite dos termos (RNF02).
@Controller('medicacoes')
export class MedicacoesController {
  constructor(private readonly medicacoes: MedicacoesService) {}

  @Get()
  listar(@CurrentUser() usuaria: UsuariaAutenticada): Promise<Medicacao[]> {
    return this.medicacoes.listar(usuaria.id);
  }

  @Post()
  @UseGuards(ConsentGuard)
  cadastrar(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Body({ schema: cadastroMedicacaoSchema }) dados: CadastroMedicacaoDto,
  ): Promise<Medicacao> {
    return this.medicacoes.cadastrar(usuaria.id, dados);
  }

  @Put(':id')
  @UseGuards(ConsentGuard)
  alterar(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: cadastroMedicacaoSchema }) dados: CadastroMedicacaoDto,
  ): Promise<Medicacao> {
    return this.medicacoes.alterar(usuaria.id, id, dados);
  }

  // Sem ConsentGuard: apagar o próprio dado não pode depender do aceite.
  @Delete(':id')
  @HttpCode(204)
  excluir(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Param('id', { schema: z.uuid() }) id: string,
  ): Promise<void> {
    return this.medicacoes.excluir(usuaria.id, id);
  }
}
