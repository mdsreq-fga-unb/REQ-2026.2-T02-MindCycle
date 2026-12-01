import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { CodigoErro, FASES, SINTOMAS } from '@mindcycle/shared';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { TERMOS } from '../src/modules/consent/termos.js';
import { cadastrar, criarApp } from './app.js';

describe('HU08: simulacao de fase por sintomas', () => {
  let app: INestApplication<App>;
  const rota = '/ciclo/estimativa-sintomas';
  const servidor = () => app.getHttpServer();
  beforeAll(async () => {
    app = await criarApp();
  });
  afterAll(async () => {
    await app.close();
  });

  async function conta(aceitar = true) {
    const tokens = await cadastrar(app);
    const auth = (req: request.Test) => req.auth(tokens.accessToken, { type: 'bearer' });
    if (aceitar) {
      await auth(request(servidor()).post('/termos/aceite'))
        .send({ versao: TERMOS.versao })
        .expect(204);
    }
    return {
      auth,
      estimar: (corpo: object) => auth(request(servidor()).post(rota)).send(corpo),
    };
  }

  it('sugere uma fase com identificacao explicita do modelo experimental', async () => {
    const c = await conta();
    const { body } = await c.estimar({ sintomas: ['colica'] }).expect(200);
    expect(body).toEqual({
      experimental: true,
      modelo: 'hu08-compatibilidade-v2',
      sugerida: true,
      fase: 'menstrual',
    });
  });
  it.each(SINTOMAS)(
    'retorna fase ou possibilidades para o sintoma %s sem perfil de ciclo',
    async (sintoma) => {
      const c = await conta();
      const { body } = await c.estimar({ sintomas: [sintoma] }).expect(200);
      const fases = body.sugerida ? [body.fase] : body.fasesCompativeis;
      expect(fases.length).toBeGreaterThan(0);
      expect(fases.every((fase: string) => (FASES as readonly string[]).includes(fase))).toBe(true);
    },
  );
  it.each([
    [[], 'sem_sintomas', []],
    [['cansaco'], 'ambiguos', ['menstrual', 'lutea']],
    [['colica', 'irritabilidade'], 'contraditorios', ['menstrual', 'lutea']],
    [['ansiedade'], 'sem_associacao', ['menstrual', 'folicular', 'ovulatoria', 'lutea']],
  ])(
    'devolve possibilidades sem forcar uma fase para %j',
    async (sintomas, motivo, fasesCompativeis) => {
      const c = await conta();
      const { body } = await c.estimar({ sintomas }).expect(200);
      expect(body).toEqual({
        experimental: true,
        modelo: 'hu08-compatibilidade-v2',
        sugerida: false,
        motivo,
        fasesCompativeis,
      });
      expect(body).not.toHaveProperty('fase');
    },
  );
  it.each([
    {},
    { sintomas: ['nao_existe'] },
    { sintomas: ['colica', 'colica'] },
    { sintomas: [], usuariaId: 'outra-conta' },
    { sintomas: [], fase: 'lutea' },
  ])('recusa corpo invalido ou tentativa de escolher outra conta: %j', async (corpo) => {
    const c = await conta();
    await c.estimar(corpo).expect(400);
  });
  it('nao usa dados de outra conta nem guarda o resultado ou altera a HU05', async () => {
    const a = await conta();
    const b = await conta();
    const { body: dona } = await a.auth(request(servidor()).get('/conta')).expect(200);
    await a
      .auth(request(servidor()).post('/ciclo/inicios'))
      .send({ data: '2026-11-01' })
      .expect(201);
    await a
      .auth(request(servidor()).put('/ciclo/perfil'))
      .send({ irregular: false, duracaoMedia: 28 })
      .expect(200);
    const antes = (await a.auth(request(servidor()).get('/ciclo')).expect(200)).body;
    await a.estimar({ sintomas: ['colica'] }).expect(200);
    expect((await a.auth(request(servidor()).get('/ciclo')).expect(200)).body).toEqual(antes);
    expect((await b.estimar({ sintomas: [] }).expect(200)).body).toMatchObject({
      sugerida: false,
      motivo: 'sem_sintomas',
    });
    const prisma = app.get(PrismaService);
    expect(await prisma.checkin.count({ where: { usuariaId: dona.id } })).toBe(0);
    expect((await b.auth(request(servidor()).get('/ciclo')).expect(200)).body.inicios).toEqual([]);
  });
  it('exige os termos vigentes antes de processar sintomas (RNF02)', async () => {
    const c = await conta(false);
    const { body } = await c.estimar({ sintomas: ['colica'] }).expect(403);
    expect(body.codigo).toBe(CodigoErro.ConsentimentoPendente);
  });
  it('exige sessao (RNF03)', async () => {
    await request(servidor())
      .post(rota)
      .send({ sintomas: ['colica'] })
      .expect(401);
  });
});
