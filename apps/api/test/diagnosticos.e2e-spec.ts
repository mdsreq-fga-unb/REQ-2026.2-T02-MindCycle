import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { CodigoErro } from '@mindcycle/shared';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { TERMOS } from '../src/modules/consent/termos.js';
import { cadastrar, criarApp } from './app.js';

describe('Diagnósticos prévios (HU34, RNF02, RNF03)', () => {
  let app: INestApplication<App>;
  const servidor = () => app.getHttpServer();

  beforeAll(async () => {
    app = await criarApp();
  });

  afterAll(async () => {
    await app.close();
  });

  async function novaConta({ aceitar = true } = {}) {
    const { accessToken } = await cadastrar(app);
    const auth = (req: request.Test) => req.auth(accessToken, { type: 'bearer' });
    if (aceitar) {
      await auth(request(servidor()).post('/termos/aceite'))
        .send({ versao: TERMOS.versao })
        .expect(204);
    }
    const { body } = await auth(request(servidor()).get('/conta')).expect(200);
    return {
      id: body.id as string,
      listar: () => auth(request(servidor()).get('/diagnosticos')),
      registrar: (dados: unknown) =>
        auth(request(servidor()).post('/diagnosticos')).send(dados as object),
      remover: (id: string) => auth(request(servidor()).delete(`/diagnosticos/${id}`)),
    };
  }

  it('começa sem diagnósticos', async () => {
    const conta = await novaConta();
    expect((await conta.listar().expect(200)).body).toEqual([]);
  });

  it('registra pelo nome e lista em ordem alfabética', async () => {
    const conta = await novaConta();
    const { body: hipertensao } = await conta.registrar({ nome: ' Hipertensão ' }).expect(201);
    expect(hipertensao).toEqual({
      id: expect.any(String),
      nome: 'Hipertensão',
      criadoEm: expect.any(String),
    });
    const { body: diabetes } = await conta.registrar({ nome: 'diabetes' }).expect(201);

    expect((await conta.listar().expect(200)).body).toEqual([diabetes, hipertensao]);
  });

  it('registrar de novo o mesmo diagnóstico devolve o existente, sem duplicar', async () => {
    const conta = await novaConta();
    const { body: primeiro } = await conta.registrar({ nome: 'Enxaqueca' }).expect(201);

    const { body: segundo } = await conta.registrar({ nome: '  ENXAQUECA ' }).expect(201);

    expect(segundo).toEqual(primeiro);
    expect((await conta.listar()).body).toEqual([primeiro]);
  });

  it('recusa registro sem nome', async () => {
    const conta = await novaConta();
    for (const dados of [{}, { nome: '   ' }, { nome: 42 }]) {
      await conta.registrar(dados).expect(400);
    }
    expect((await conta.listar()).body).toEqual([]);
  });

  it('remover tira o diagnóstico da lista', async () => {
    const conta = await novaConta();
    const { body: fica } = await conta.registrar({ nome: 'Asma' }).expect(201);
    const { body: sai } = await conta.registrar({ nome: 'Rinite' }).expect(201);

    await conta.remover(sai.id).expect(204);

    expect((await conta.listar()).body).toEqual([fica]);
    const { body } = await conta.remover(sai.id).expect(404);
    expect(body.codigo).toBe(CodigoErro.NaoEncontrado);
    await conta.remover('nao-e-uuid').expect(400);
  });

  describe('consentimento (RNF02)', () => {
    it('nenhum diagnóstico é salvo antes do aceite dos termos', async () => {
      const conta = await novaConta({ aceitar: false });

      const { body } = await conta.registrar({ nome: 'Diabetes' }).expect(403);

      expect(body.codigo).toBe(CodigoErro.ConsentimentoPendente);
      const prisma = app.get(PrismaService);
      expect(await prisma.diagnostico.count({ where: { usuariaId: conta.id } })).toBe(0);
    });
  });

  describe('acesso exclusivo da usuária (RNF03)', () => {
    it('a sessão de outra conta recebe acesso negado e não vê os diagnósticos alheios', async () => {
      const dona = await novaConta();
      const outra = await novaConta();
      const { body: diagnostico } = await dona.registrar({ nome: 'Endometriose' }).expect(201);

      const { body } = await outra.remover(diagnostico.id).expect(403);

      expect(body.codigo).toBe(CodigoErro.AcessoNegado);
      expect((await dona.listar()).body).toEqual([diagnostico]);
      expect((await outra.listar()).body).toEqual([]);
    });
  });
});
