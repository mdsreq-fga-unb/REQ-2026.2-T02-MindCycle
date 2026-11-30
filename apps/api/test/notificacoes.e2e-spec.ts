import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { PreferenciasNotificacao } from '@mindcycle/shared';
import { cadastrar, criarApp } from './app.js';

describe('Preferências de notificação (HU29, RNF01, RNF03)', () => {
  let app: INestApplication<App>;
  const servidor = () => app.getHttpServer();

  beforeAll(async () => {
    app = await criarApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const consultar = (token: string) =>
    request(servidor()).get('/notificacoes/preferencias').auth(token, { type: 'bearer' });
  const atualizar = (token: string, corpo: object) =>
    request(servidor())
      .put('/notificacoes/preferencias')
      .auth(token, { type: 'bearer' })
      .send(corpo);

  it('uma conta nova começa com tudo desligado', async () => {
    const { accessToken } = await cadastrar(app);
    const { body } = await consultar(accessToken).expect(200);
    expect(body).toEqual({ ativas: false, detalhesDoCiclo: false, atualizadoEm: null });
  });

  it('liga, desliga e guarda as duas preferências', async () => {
    const { accessToken } = await cadastrar(app);

    const ligada = await atualizar(accessToken, { ativas: true, detalhesDoCiclo: true }).expect(
      200,
    );
    expect(ligada.body).toMatchObject({ ativas: true, detalhesDoCiclo: true });
    expect((ligada.body as PreferenciasNotificacao).atualizadoEm).toBeTruthy();

    await atualizar(accessToken, { ativas: false, detalhesDoCiclo: true }).expect(200);
    const { body } = await consultar(accessToken).expect(200);
    expect(body).toMatchObject({ ativas: false, detalhesDoCiclo: true });
  });

  it('não depende do aceite dos termos para desligar', async () => {
    // `cadastrar` não aceita os termos.
    const { accessToken } = await cadastrar(app);
    await atualizar(accessToken, { ativas: false, detalhesDoCiclo: false }).expect(200);
  });

  it('recusa corpo inválido com 400 e não muda nada', async () => {
    const { accessToken } = await cadastrar(app);
    await atualizar(accessToken, { ativas: true, detalhesDoCiclo: false }).expect(200);
    for (const corpo of [{}, { ativas: true }, { ativas: 'sim', detalhesDoCiclo: false }]) {
      await atualizar(accessToken, corpo).expect(400);
    }
    const { body } = await consultar(accessToken).expect(200);
    expect(body).toMatchObject({ ativas: true, detalhesDoCiclo: false });
  });

  it('sem sessão responde 401', async () => {
    await request(servidor()).get('/notificacoes/preferencias').expect(401);
    await request(servidor())
      .put('/notificacoes/preferencias')
      .send({ ativas: true, detalhesDoCiclo: true })
      .expect(401);
  });

  describe('RNF03: cada conta vê e muda só as próprias preferências', () => {
    it('a mudança de A não alcança B, nem com o id de B no corpo', async () => {
      const a = await cadastrar(app);
      const b = await cadastrar(app);
      const contaB = await request(servidor())
        .get('/conta')
        .auth(b.accessToken, { type: 'bearer' })
        .expect(200);
      await atualizar(b.accessToken, { ativas: true, detalhesDoCiclo: false }).expect(200);

      await atualizar(a.accessToken, {
        ativas: false,
        detalhesDoCiclo: true,
        usuariaId: contaB.body.id,
      }).expect(200);

      const deA = await consultar(a.accessToken).expect(200);
      expect(deA.body).toMatchObject({ ativas: false, detalhesDoCiclo: true });
      const deB = await consultar(b.accessToken).expect(200);
      expect(deB.body).toMatchObject({ ativas: true, detalhesDoCiclo: false });
    });
  });
});
