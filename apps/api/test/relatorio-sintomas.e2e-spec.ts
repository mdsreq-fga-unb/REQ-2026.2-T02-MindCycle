import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { TERMOS } from '../src/modules/consent/termos.js';
import { cadastrar, criarApp } from './app.js';
import { RelogioFixo } from './relogio-fixo.js';

describe('Relatório de sintomas (HU35)', () => {
  let app: INestApplication<App>;
  // 15:00 UTC: meio-dia em São Paulo, onde as contas de teste estão.
  const meioDia = (data: string) => new Date(`${data}T15:00:00Z`);
  const HOJE = '2026-11-30';
  const relogio = new RelogioFixo(meioDia(HOJE));

  beforeAll(async () => {
    app = await criarApp({ relogio });
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    relogio.ajustar(meioDia(HOJE));
  });

  const servidor = () => app.getHttpServer();

  async function novaConta() {
    const { accessToken } = await cadastrar(app);
    const auth = (req: request.Test) =>
      req.auth(accessToken, { type: 'bearer' });
    await auth(request(servidor()).post('/termos/aceite'))
      .send({ versao: TERMOS.versao })
      .expect(204);
    const { body } = await auth(request(servidor()).get('/conta')).expect(200);
    return {
      id: body.id as string,
      /** Registra como se fosse meio-dia de `data`. */
      registrarEm: async (data: string, dados: object) => {
        relogio.ajustar(meioDia(data));
        await auth(request(servidor()).post('/checkins'))
          .send(dados)
          .expect(201);
        relogio.ajustar(meioDia(HOJE));
      },
      relatorio: (consulta = '') =>
        auth(request(servidor()).get(`/checkins/relatorio${consulta}`)),
    };
  }

  const comSintomas = (...sintomas: [string, number][]) => ({
    disposicao: 2,
    semSintomas: false,
    sintomas: sintomas.map(([sintoma, intensidade]) => ({
      sintoma,
      intensidade,
    })),
  });
  const semSintomas = { disposicao: 3, semSintomas: true, sintomas: [] };

  it('lista cada sintoma do período com a frequência em dias e a intensidade', async () => {
    const conta = await novaConta();
    await conta.registrarEm(
      '2026-11-20',
      comSintomas(['colica', 3], ['cansaco', 1]),
    );
    await conta.registrarEm('2026-11-21', comSintomas(['colica', 1]));
    // Outro registro no mesmo dia: conta um dia só, com a maior intensidade.
    await conta.registrarEm('2026-11-21', comSintomas(['colica', 2]));
    await conta.registrarEm('2026-11-22', semSintomas);

    const { body } = await conta.relatorio().expect(200);
    expect(body).toEqual({
      de: '2026-09-02',
      ate: HOJE,
      diasComRegistro: 3,
      diasSemSintomas: 1,
      sintomas: [
        {
          sintoma: 'colica',
          dias: 2,
          porIntensidade: { 1: 0, 2: 1, 3: 1 },
          primeiroDia: '2026-11-20',
          ultimoDia: '2026-11-21',
        },
        {
          sintoma: 'cansaco',
          dias: 1,
          porIntensidade: { 1: 1, 2: 0, 3: 0 },
          primeiroDia: '2026-11-20',
          ultimoDia: '2026-11-20',
        },
      ],
    });
  });

  it('cobre só os dias pedidos, terminando hoje', async () => {
    const conta = await novaConta();
    await conta.registrarEm('2026-10-31', comSintomas(['acne', 2]));
    await conta.registrarEm('2026-11-01', comSintomas(['inchaco', 1]));
    await conta.registrarEm(HOJE, comSintomas(['nausea', 1]));

    const { body } = await conta.relatorio('?dias=30').expect(200);
    expect(body).toMatchObject({ de: '2026-11-01', ate: HOJE });
    expect(body.sintomas.map((s: { sintoma: string }) => s.sintoma)).toEqual([
      'inchaco',
      'nausea',
    ]);
  });

  it('sem registros no período, devolve o relatório vazio', async () => {
    const conta = await novaConta();
    const { body } = await conta.relatorio('?dias=7').expect(200);
    expect(body).toEqual({
      de: '2026-11-24',
      ate: HOJE,
      diasComRegistro: 0,
      diasSemSintomas: 0,
      sintomas: [],
    });
  });

  it.each(['0', '366', 'abc'])('recusa dias=%s com 400', async (dias) => {
    const conta = await novaConta();
    await conta.relatorio(`?dias=${dias}`).expect(400);
  });

  it('não responde sem sessão', async () => {
    await request(servidor()).get('/checkins/relatorio').expect(401);
  });

  describe('RNF03: acesso exclusivo da usuária', () => {
    it('o relatório de uma conta não traz os sintomas da outra', async () => {
      const ana = await novaConta();
      const bia = await novaConta();
      await ana.registrarEm('2026-11-25', comSintomas(['colica', 3]));
      await bia.registrarEm('2026-11-25', comSintomas(['ansiedade', 1]));

      const daBia = await bia.relatorio().expect(200);
      expect(
        daBia.body.sintomas.map((s: { sintoma: string }) => s.sintoma),
      ).toEqual(['ansiedade']);
    });

    // O relatório é sempre o da sessão: não há como pedir o de outra conta.
    it('ignora a tentativa de pedir o relatório de outra conta pela query', async () => {
      const ana = await novaConta();
      const bia = await novaConta();
      await ana.registrarEm('2026-11-25', comSintomas(['colica', 3]));

      const { body } = await bia.relatorio(`?usuariaId=${ana.id}`).expect(200);
      expect(body.diasComRegistro).toBe(0);
      expect(body.sintomas).toEqual([]);
    });
  });
});
