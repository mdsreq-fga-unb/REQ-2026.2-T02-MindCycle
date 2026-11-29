import { Controller, Delete, Get, Param, Put, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import {
  praticaAcolhimentoSchema,
  type AtividadesFavoritas,
  type MensagemAcolhimentoDoDia,
  type PraticaAcolhimento,
  type SugestoesDoDia,
} from '@mindcycle/shared';
import type { UsuariaAutenticada } from '../account/usuaria.js';
import { ConsentGuard } from '../consent/consent.guard.js';
import { AcolhimentoService } from './acolhimento.service.js';
import { FavoritasService } from './favoritas.service.js';

@Controller('acolhimento')
export class AcolhimentoController {
  constructor(
    private readonly acolhimento: AcolhimentoService,
    private readonly favoritasService: FavoritasService,
  ) {}

  // Leitura, sem ConsentGuard: o guard protege o que grava dado da usuária, e
  // aqui nada é gravado. O guard global de autenticação segue valendo.
  @Get('sugestoes')
  sugestoes(@CurrentUser() usuaria: UsuariaAutenticada): SugestoesDoDia {
    return this.acolhimento.doDia(usuaria);
  }

  // HU22: leitura da mensagem diária, também sem gravação nem ConsentGuard.
  @Get('mensagem')
  mensagem(@CurrentUser() usuaria: UsuariaAutenticada): MensagemAcolhimentoDoDia {
    return this.acolhimento.mensagem(usuaria);
  }

  // HU33. A conta vem só do token (RNF03); a URL leva apenas a prática.
  @Get('favoritas')
  favoritas(@CurrentUser() usuaria: UsuariaAutenticada): Promise<AtividadesFavoritas> {
    return this.favoritasService.listar(usuaria.id);
  }

  // Marcar grava preferência da usuária: só depois do aceite dos termos (RNF02).
  @Put('favoritas/:pratica')
  @UseGuards(ConsentGuard)
  marcar(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Param('pratica', { schema: praticaAcolhimentoSchema }) pratica: PraticaAcolhimento,
  ): Promise<AtividadesFavoritas> {
    return this.favoritasService.marcar(usuaria.id, pratica);
  }

  // Desmarcar só apaga, e apagar o próprio dado não depende do aceite (como
  // remover um início de menstruação, HU06).
  @Delete('favoritas/:pratica')
  desmarcar(
    @CurrentUser() usuaria: UsuariaAutenticada,
    @Param('pratica', { schema: praticaAcolhimentoSchema }) pratica: PraticaAcolhimento,
  ): Promise<AtividadesFavoritas> {
    return this.favoritasService.desmarcar(usuaria.id, pratica);
  }
}
