import { Module } from '@nestjs/common';
import { ConsentModule } from '../consent/consent.module.js';
import { AcolhimentoController } from './acolhimento.controller.js';
import { AcolhimentoService } from './acolhimento.service.js';
import { FavoritasService } from './favoritas.service.js';

@Module({
  imports: [ConsentModule],
  controllers: [AcolhimentoController],
  providers: [AcolhimentoService, FavoritasService],
})
export class AcolhimentoModule {}
