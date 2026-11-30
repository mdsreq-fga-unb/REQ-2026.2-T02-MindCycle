import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { RetrospectivaDTO } from '@mindcycle/shared';
import { TERMOS } from '../src/modules/consent/termos.js';
import { cadastrar, criarApp } from './app.js';
import { RelogioFixo } from './relogio-fixo.js';

describe('Retrospectiva mensal (HU23)', () => {
  let app: INestApplication<App>;
  // 02:30 UTC de 15/11: ainda 14/11 em São Paulo (UTC-3), já 15/11 em Tóquio.
  const INSTANTE = new Date('2026-11-15T02:30:00Z');
  const relogio = new RelogioFixo(INSTANTE);

  beforeAll(async () => {
    app = await criarApp({ relogio });
  });

  afterAll(async () => {
    await app.close();
  });

  const servidor = () => app.getHttpServer();

  async function novaConta(fuso = 'America/Sao_Paulo') {
    const tokens = await cadastrar(app);
    const auth = (req: request.Test) => req.auth(tokens.accessToken, { type: 'bearer' });

    if (fuso !== 'America/Sao_Paulo') {
      await auth(request(servidor()).patch('/conta')).send({ fuso }).expect(200);
    }
    await auth(request(servidor()).post('/termos/aceite'))
      .send({ versao: TERMOS.versao })
      .expect(204);

    return {
      retrospectiva: (ano: number, mes: number) =>
        auth(request(servidor()).get(`/retrospectiva/${ano}/${mes}`)),
      checkin: (corpo: object) =>
        auth(request(servidor()).post('/checkins')).send(corpo),
      tarefa: (corpo: object) =>
        auth(request(servidor()).post('/tarefas')).send(corpo),
      concluirTarefa: (id: string) =>
        auth(request(servidor()).post(`/tarefas/${id}/conclusao`)),
      inicio: (data: string) =>
        auth(request(servidor()).post('/ciclo/inicios')).send({ data }),
      atividade: (corpo: object) =>
        auth(request(servidor()).post('/acolhimento/atividades')).send(corpo),
    };
  }

  // ── Estrutura base ───────────────────────────────────────────────────────

  it('devolve todas as seções null quando não há dados no mês', async () => {
    const conta = await novaConta();

    const { body } = await conta.retrospectiva(2026, 11).expect(200);
    const r = body as RetrospectivaDTO;

    expect(r.ano).toBe(2026);
    expect(r.mes).toBe(11);
    expect(r.ciclo).toBeNull();
    expect(r.checkins).toBeNull();
    expect(r.tarefas).toBeNull();
    expect(r.atividades).toBeNull();
  });

  // ── Check-ins ────────────────────────────────────────────────────────────

  it('inclui check-in do mês e conta diasSemSintomas corretamente', async () => {
    const conta = await novaConta();

    await conta.checkin({ disposicao: 2, semSintomas: true, sintomas: [] }).expect(201);

    const { body } = await conta.retrospectiva(2026, 11).expect(200);
    const r = body as RetrospectivaDTO;

    expect(r.checkins).not.toBeNull();
    expect(r.checkins?.diasComRegistro).toBe(1);
    expect(r.checkins?.diasSemSintomas).toBe(1);
    expect(r.checkins?.registros[0]?.semSintomas).toBe(true);
  });

  it('não inclui check-in de outro mês', async () => {
    const conta = await novaConta();
    await conta.checkin({ disposicao: 1, semSintomas: false, sintomas: [] }).expect(201);

    // Pede outubro — o check-in é de novembro
    const { body } = await conta.retrospectiva(2026, 10).expect(200);
    expect((body as RetrospectivaDTO).checkins).toBeNull();
  });

  // ── Tarefas ──────────────────────────────────────────────────────────────

  it('inclui tarefas concluídas no mês', async () => {
    const conta = await novaConta();

    const { body: tarefa } = await conta
      .tarefa({
        titulo: 'Revisar relatório',
        prazo: '2026-11-30',
        prioridade: 2,
        energia: 2,
      })
      .expect(201);

    await conta.concluirTarefa(tarefa.id as string).expect(200);

    const { body } = await conta.retrospectiva(2026, 11).expect(200);
    const r = body as RetrospectivaDTO;

    expect(r.tarefas).not.toBeNull();
    expect(r.tarefas?.concluidas).toBe(1);
    expect(r.tarefas?.lista[0]?.titulo).toBe('Revisar relatório');
  });

  // ── Ciclo ────────────────────────────────────────────────────────────────

  it('inclui início de menstruação registrado no mês', async () => {
    const conta = await novaConta();
    await conta.inicio('2026-11-01').expect(201);

    const { body } = await conta.retrospectiva(2026, 11).expect(200);
    const r = body as RetrospectivaDTO;

    expect(r.ciclo).not.toBeNull();
    expect(r.ciclo?.inicios).toContain('2026-11-01');
  });

  // ── Atividades ───────────────────────────────────────────────────────────

  it('inclui atividades de acolhimento realizadas no mês', async () => {
    const conta = await novaConta();
    await conta.atividade({ pratica: 'beber_agua', dataLocal: '2026-11-14' }).expect(201);
    await conta.atividade({ pratica: 'beber_agua', dataLocal: '2026-11-14' }).expect(201);
    await conta.atividade({ pratica: 'respiracao_lenta', dataLocal: '2026-11-14' }).expect(201);

    const { body } = await conta.retrospectiva(2026, 11).expect(200);
    const r = body as RetrospectivaDTO;

    expect(r.atividades).not.toBeNull();
    expect(r.atividades?.total).toBe(3);
    const beber = r.atividades?.porPratica.find((p) => p.pratica === 'beber_agua');
    expect(beber?.vezes).toBe(2);
  });

  // ── RNF03: acesso exclusivo ───────────────────────────────────────────────

  it('a sessão de outra conta não enxerga os dados alheios (RNF03)', async () => {
    const dona = await novaConta();
    const outra = await novaConta();

    await dona.checkin({ disposicao: 3, semSintomas: false, sintomas: [] }).expect(201);
    await dona.inicio('2026-11-05').expect(201);

    const { body } = await outra.retrospectiva(2026, 11).expect(200);
    const r = body as RetrospectivaDTO;

    expect(r.checkins).toBeNull();
    expect(r.ciclo).toBeNull();
  });

  it('exige autenticação', async () => {
    await request(servidor()).get('/retrospectiva/2026/11').expect(401);
  });

  it('rejeita parâmetros inválidos com 400', async () => {
    const conta = await novaConta();
    await conta.retrospectiva(2026, 13).expect(400);
    await conta.retrospectiva(1999, 1).expect(400);
  });
});
