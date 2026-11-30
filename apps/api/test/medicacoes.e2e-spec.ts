import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { CodigoErro } from '@mindcycle/shared';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { TERMOS } from '../src/modules/consent/termos.js';
import { cadastrar, criarApp } from './app.js';

describe('Medicações (HU30, RNF02, RNF03)', () => {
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
      listar: () => auth(request(servidor()).get('/medicacoes')),
      cadastrar: (dados: unknown) =>
        auth(request(servidor()).post('/medicacoes')).send(dados as object),
      alterar: (id: string, dados: unknown) =>
        auth(request(servidor()).put(`/medicacoes/${id}`)).send(dados as object),
      excluir: (id: string) => auth(request(servidor()).delete(`/medicacoes/${id}`)),
    };
  }

  const INEXISTENTE = '00000000-0000-4000-8000-000000000000';

  it('começa sem medicações', async () => {
    const conta = await novaConta();
    expect((await conta.listar().expect(200)).body).toEqual([]);
  });

  it('cadastra identificando pelo nome e pelo uso, e lista em ordem alfabética', async () => {
    const conta = await novaConta();
    const { body: losartana } = await conta
      .cadastrar({ nome: '  Losartana 50 mg ', uso: 'diario' })
      .expect(201);
    expect(losartana).toEqual({
      id: expect.any(String),
      nome: 'Losartana 50 mg',
      uso: 'diario',
      criadaEm: expect.any(String),
    });
    const { body: dipirona } = await conta
      .cadastrar({ nome: 'dipirona', uso: 'esporadico' })
      .expect(201);

    expect((await conta.listar().expect(200)).body).toEqual([dipirona, losartana]);
  });

  it('recusa cadastro sem nome ou com uso fora de diário e esporádico', async () => {
    const conta = await novaConta();
    for (const dados of [
      { uso: 'diario' },
      { nome: '  ', uso: 'diario' },
      { nome: 'Dipirona', uso: 'semanal' },
      { nome: 'Dipirona' },
    ]) {
      await conta.cadastrar(dados).expect(400);
    }
    expect((await conta.listar()).body).toEqual([]);
  });

  it('alterar substitui os dados na mesma medicação, sem duplicar', async () => {
    const conta = await novaConta();
    const { body: original } = await conta
      .cadastrar({ nome: 'Ibuprofeno', uso: 'esporadico' })
      .expect(201);

    const { body: alterada } = await conta
      .alterar(original.id, { nome: 'Ibuprofeno 400 mg', uso: 'diario' })
      .expect(200);

    expect(alterada).toEqual({ ...original, nome: 'Ibuprofeno 400 mg', uso: 'diario' });
    expect((await conta.listar()).body).toEqual([alterada]);
  });

  it('excluir tira a medicação da lista e só ela', async () => {
    const conta = await novaConta();
    const { body: fica } = await conta.cadastrar({ nome: 'Fica', uso: 'diario' }).expect(201);
    const { body: sai } = await conta.cadastrar({ nome: 'Sai', uso: 'diario' }).expect(201);

    await conta.excluir(sai.id).expect(204);

    expect((await conta.listar()).body).toEqual([fica]);
    await conta.excluir(sai.id).expect(404);
  });

  it('trata id inexistente como 404 e id que não é uuid como 400', async () => {
    const conta = await novaConta();
    const alterar = await conta.alterar(INEXISTENTE, { nome: 'X', uso: 'diario' }).expect(404);
    expect(alterar.body.codigo).toBe(CodigoErro.NaoEncontrado);
    await conta.excluir(INEXISTENTE).expect(404);
    await conta.excluir('nao-e-uuid').expect(400);
  });

  describe('consentimento (RNF02)', () => {
    it('não grava medicação antes do aceite dos termos', async () => {
      const conta = await novaConta({ aceitar: false });

      const { body } = await conta.cadastrar({ nome: 'Dipirona', uso: 'diario' }).expect(403);

      expect(body.codigo).toBe(CodigoErro.ConsentimentoPendente);
      const prisma = app.get(PrismaService);
      expect(await prisma.medicacao.count({ where: { usuariaId: conta.id } })).toBe(0);
    });
  });

  describe('acesso exclusivo da usuária (RNF03)', () => {
    it('a sessão de outra conta recebe acesso negado e a medicação não muda', async () => {
      const dona = await novaConta();
      const outra = await novaConta();
      const { body: medicacao } = await dona
        .cadastrar({ nome: 'Levotiroxina', uso: 'diario' })
        .expect(201);

      const alterar = await outra
        .alterar(medicacao.id, { nome: 'Trocada', uso: 'esporadico' })
        .expect(403);
      expect(alterar.body.codigo).toBe(CodigoErro.AcessoNegado);
      const excluir = await outra.excluir(medicacao.id).expect(403);
      expect(excluir.body.codigo).toBe(CodigoErro.AcessoNegado);

      expect((await dona.listar()).body).toEqual([medicacao]);
      expect((await outra.listar()).body).toEqual([]);
    });
  });
});
