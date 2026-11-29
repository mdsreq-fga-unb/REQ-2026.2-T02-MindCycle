import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { cadastrar, criarApp } from './app.js';
import { RelogioFixo } from './relogio-fixo.js';

describe('Proposta do sistema no primeiro uso (HU27, RNF03)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const relogio = new RelogioFixo(new Date('2026-11-28T12:00:00Z'));
  const servidor = () => app.getHttpServer();

  beforeAll(async () => {
    app = await criarApp({ relogio });
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  const conta = (accessToken: string) =>
    request(servidor())
      .get('/conta')
      .auth(accessToken, { type: 'bearer' })
      .expect(200);

  const marcarVista = (accessToken: string) =>
    request(servidor())
      .post('/conta/proposta-vista')
      .auth(accessToken, { type: 'bearer' });

  it('uma conta nova ainda não viu a proposta', async () => {
    const { accessToken } = await cadastrar(app);

    const { body } = await conta(accessToken);
    expect(body.propostaVista).toBe(false);
  });

  // A apresentação vem antes dos termos: marcar não depende do aceite, e não é
  // dado de ciclo, sintoma ou disposição (RNF02).
  it('marca a proposta como vista antes do aceite dos termos', async () => {
    const { accessToken } = await cadastrar(app);

    await marcarVista(accessToken).expect(204);

    const { body } = await conta(accessToken);
    expect(body).toMatchObject({ propostaVista: true, termosAceitos: false });
  });

  it('marcar de novo não muda quando a proposta foi vista', async () => {
    const { accessToken } = await cadastrar(app);
    await marcarVista(accessToken).expect(204);
    const { body } = await conta(accessToken);
    const primeira = await prisma.usuaria.findUniqueOrThrow({
      where: { id: body.id },
      select: { propostaVistaEm: true },
    });
    expect(primeira.propostaVistaEm).toEqual(relogio.agora());

    relogio.ajustar(new Date('2026-11-29T12:00:00Z'));
    await marcarVista(accessToken).expect(204);

    const depois = await prisma.usuaria.findUniqueOrThrow({
      where: { id: body.id },
      select: { propostaVistaEm: true },
    });
    expect(depois.propostaVistaEm).toEqual(primeira.propostaVistaEm);
    expect((await conta(accessToken)).body.propostaVista).toBe(true);
  });

  // Sem id na rota: a sessão só marca a própria conta.
  it('a sessão de uma conta não marca a proposta de outra (RNF03)', async () => {
    const ana = await cadastrar(app);
    const bia = await cadastrar(app);

    await marcarVista(ana.accessToken).expect(204);

    expect((await conta(ana.accessToken)).body.propostaVista).toBe(true);
    expect((await conta(bia.accessToken)).body.propostaVista).toBe(false);
  });

  it('recusa marcar sem sessão ou com sessão inválida (RNF03)', async () => {
    await request(servidor()).post('/conta/proposta-vista').expect(401);
    await request(servidor())
      .post('/conta/proposta-vista')
      .auth('token-que-nao-existe', { type: 'bearer' })
      .expect(401);
  });
});
