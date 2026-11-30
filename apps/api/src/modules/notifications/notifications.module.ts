import { Module } from '@nestjs/common';
import { PreferenciasNotificacaoController } from './preferencias-notificacao.controller.js';
import { PreferenciasNotificacaoService } from './preferencias-notificacao.service.js';

@Module({
  controllers: [PreferenciasNotificacaoController],
  providers: [PreferenciasNotificacaoService],
  exports: [PreferenciasNotificacaoService],
})
export class NotificationsModule {}
