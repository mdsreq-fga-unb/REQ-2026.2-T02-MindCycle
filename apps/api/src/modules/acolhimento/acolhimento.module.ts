import { Module } from '@nestjs/common';
import { ConsentModule } from '../consent/consent.module.js';
import { AcolhimentoController } from './acolhimento.controller.js';
import { AcolhimentoService } from './acolhimento.service.js';
import { AtividadeAcolhimentoController } from './atividade-acolhimento.controller.js';
import { AtividadeAcolhimentoService } from './atividade-acolhimento.service.js';
import { FavoritasService } from './favoritas.service.js';

@Module({
  imports: [ConsentModule],
  controllers: [AcolhimentoController, AtividadeAcolhimentoController],
  providers: [AcolhimentoService, AtividadeAcolhimentoService, FavoritasService],
})
export class AcolhimentoModule {}
