import { Module } from '@nestjs/common';
import { RetrospectivaController } from './retrospectiva.controller.js';
import { RetrospectivaService } from './retrospectiva.service.js';

// HU23. Prisma e Relogio são globais: nenhum import extra necessário.
@Module({
  controllers: [RetrospectivaController],
  providers: [RetrospectivaService],
  exports: [RetrospectivaService],
})
export class RetrospectivaModule {}
