import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { ComparacaoDTO } from '@mindcycle/shared';
import { TERMOS } from '../src/modules/consent/termos.js';
import { cadastrar, criarApp } from './app.js';
import { RelogioFixo } from './relogio-fixo.js';

describe('Comparação de relatórios mensais (HU31)', () => {
  let app: INestApplication<App>;
  const INSTANTE = new Date('2026-11-15T12:00:00Z');
  const relogio = new RelogioFixo(INSTANTE);

  beforeAll(async () => {
    app = await criarApp({ relogio });
  });

  afterAll(async () => {
    await app.close();
  });

  const servidor = () => app.getHttpServer();

  async function novaConta() {
    const tokens = await cadastrar(app);
    const auth = (req: request.Test) => req.auth(tokens.accessToken, { type: 'bearer' });
    await auth(request(servidor()).post('/termos/aceite'))
      .send({ versao: TERMOS.versao })
      .expect(204);
    return { auth };
  }

  const url = (ano1: number, mes1: number, ano2: number, mes2: number) =>
    `/retrospectiva/comparacao?ano1=${ano1}&mes1=${mes1}&ano2=${ano2}&mes2=${mes2}`;

  it('retorna todas as seções null quando não há dados em nenhum dos meses', async () => {
    const { auth } = await novaConta();
    const res = await auth(request(servidor()).get(url(2026, 9, 2026, 10))).expect(200);
    const corpo = res.body as ComparacaoDTO;
    expect(corpo.a.ciclo).toBeNull();
    expect(corpo.a.checkins).toBeNull();
    expect(corpo.a.tarefas).toBeNull();
    expect(corpo.a.atividades).toBeNull();
    expect(corpo.b.ciclo).toBeNull();
    expect(corpo.b.checkins).toBeNull();
  });

  it('retorna checkin em a e null em b quando só o mês a tem registro', async () => {
    const { auth } = await novaConta();

    await auth(request(servidor()).post('/checkins')).send({
      disposicao: 2,
      semSintomas: true,
      sintomas: [],
    }).expect(201);

    const res = await auth(request(servidor()).get(url(2026, 11, 2026, 10))).expect(200);
    const corpo = res.body as ComparacaoDTO;
    expect(corpo.a.checkins).not.toBeNull();
    expect(corpo.a.checkins!.diasComRegistro).toBe(1);
    expect(corpo.b.checkins).toBeNull();
  });

  it('retorna os meses na ordem correta (a=mês1, b=mês2)', async () => {
    const { auth } = await novaConta();

    await auth(request(servidor()).post('/ciclo/inicios')).send({ data: '2026-10-05' }).expect(201);

    const res = await auth(request(servidor()).get(url(2026, 10, 2026, 9))).expect(200);
    const corpo = res.body as ComparacaoDTO;
    expect(corpo.a.ciclo).not.toBeNull();
    expect(corpo.a.ano).toBe(2026);
    expect(corpo.a.mes).toBe(10);
    expect(corpo.b.ciclo).toBeNull();
    expect(corpo.b.mes).toBe(9);
  });

  it('RNF03: outra conta não vê os dados', async () => {
    const { auth: authA } = await novaConta();
    const { auth: authB } = await novaConta();

    await authA(request(servidor()).post('/checkins')).send({
      disposicao: 3,
      semSintomas: true,
      sintomas: [],
    }).expect(201);

    const res = await authB(request(servidor()).get(url(2026, 11, 2026, 10))).expect(200);
    const corpo = res.body as ComparacaoDTO;
    expect(corpo.a.checkins).toBeNull();
  });

  it('401 sem autenticação', async () => {
    await request(servidor()).get(url(2026, 9, 2026, 10)).expect(401);
  });

  it('400 para parâmetros inválidos (mes1=13)', async () => {
    const { auth } = await novaConta();
    await auth(request(servidor()).get(url(2026, 13, 2026, 10))).expect(400);
  });

  it('400 para ano fora do intervalo (ano2=1999)', async () => {
    const { auth } = await novaConta();
    await auth(request(servidor()).get(url(2026, 9, 1999, 10))).expect(400);
  });
});
