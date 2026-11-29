import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import {
  preferenciasNotificacaoSchema,
  type PreferenciasNotificacao,
  type PreferenciasNotificacaoDto,
} from '@mindcycle/shared';
import type { UsuariaAutenticada } from '../account/usuaria.js';
import { PreferenciasNotificacaoService } from './preferencias-notificacao.service.js';

// HU29. Sem ConsentGuard: desligar as notificações protege a usuária e não pode
// depender do aceite, como apagar o próprio dado. A rota exige sessão (guard global).
@Controller('notificacoes/preferencias')
export class PreferenciasNotificacaoController {
  constructor(private readonly preferencias: PreferenciasNotificacaoService) {}

  @Get()
  consultar(@CurrentUser() usuaria: UsuariaAutenticada): Promise<PreferenciasNotificacao> {
    return this.preferencias.consultar(usuaria.id);
  }

  @Put()
  atualizar(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Body({ schema: preferenciasNotificacaoSchema }) dados: PreferenciasNotificacaoDto,
  ): Promise<PreferenciasNotificacao> {
    return this.preferencias.atualizar(usuaria.id, dados);
  }
}
