import { Module } from '@nestjs/common';
import { ConsentModule } from '../consent/consent.module.js';
import { DiagnosticosController } from './diagnosticos.controller.js';
import { DiagnosticosService } from './diagnosticos.service.js';

@Module({
  imports: [ConsentModule],
  controllers: [DiagnosticosController],
  providers: [DiagnosticosService],
})
export class DiagnosesModule {}
