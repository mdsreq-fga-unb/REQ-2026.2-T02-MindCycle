import { Module } from '@nestjs/common';
import { ConsentModule } from '../consent/consent.module.js';
import { MedicacoesController } from './medicacoes.controller.js';
import { MedicacoesService } from './medicacoes.service.js';

@Module({
  imports: [ConsentModule],
  controllers: [MedicacoesController],
  providers: [MedicacoesService],
})
export class MedicationsModule {}
