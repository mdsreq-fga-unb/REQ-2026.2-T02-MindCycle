import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  CodigoErro,
  DURACAO_MAXIMA_PRATICA_MINUTOS,
  MENSAGENS_ACOLHIMENTO,
  PRATICAS_ACOLHIMENTO,
  SUGESTOES_POR_DIA,
  type AtividadeAcolhimento,
  type AtividadesFavoritas,
  type SugestaoAcolhimento,
} from '@mindcycle/shared';
import { TERMOS } from '../src/modules/consent/termos.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { cadastrar, criarApp } from './app.js';
import { RelogioFixo } from './relogio-fixo.js';

describe('Acolhimento: sugestões de atividades (HU21)', () => {
  let app: INestApplication<App>;
  // 02:30 UTC de 15/11: ainda 14/11 em São Paulo, já 15/11 em Tóquio.
  const INSTANTE = new Date('2026-11-15T02:30:00Z');
  const relogio = new RelogioFixo(INSTANTE);
  const HOJE = '2026-11-14';

  const IDS = PRATICAS_ACOLHIMENTO.map((pratica) => pratica.id) as string[];

  beforeAll(async () => {
    app = await criarApp({ relogio });
  });

  afterEach(() => {
    // Um teste adianta o relógio: os outros contam com o instante de origem.
    relogio.ajustar(INSTANTE);
  });

  afterAll(async () => {
    await app.close();
  });

  const servidor = () => app.getHttpServer();

  async function novaConta() {
    const { accessToken } = await cadastrar(app);
    const auth = (req: request.Test) => req.auth(accessToken, { type: 'bearer' });
    return {
      sugestoes: () => auth(request(servidor()).get('/acolhimento/sugestoes')),
      mudarFuso: (fuso: string) =>
        auth(request(servidor()).patch('/conta')).send({ fuso }).expect(200),
    };
  }

  it('devolve as sugestões do dia da usuária', async () => {
    const conta = await novaConta();

    const { body } = await conta.sugestoes().expect(200);

    expect(body.dataLocal).toBe(HOJE);
    expect(body.sugestoes).toHaveLength(SUGESTOES_POR_DIA);
    for (const sugestao of body.sugestoes as SugestaoAcolhimento[]) {
      expect(IDS).toContain(sugestao.id);
    }
  });

  // O critério de aceite da história: toda sugestão apresenta uma prática breve.
  it('só sugere prática dentro do teto de duração', async () => {
    const conta = await novaConta();

    const { body } = await conta.sugestoes().expect(200);

    for (const sugestao of body.sugestoes as SugestaoAcolhimento[]) {
      expect(sugestao.duracaoMinutos).toBeGreaterThanOrEqual(1);
      expect(sugestao.duracaoMinutos).toBeLessThanOrEqual(
        DURACAO_MAXIMA_PRATICA_MINUTOS,
      );
    }
  });

  it('não repete prática nas sugestões do mesmo dia', async () => {
    const conta = await novaConta();

    const { body } = await conta.sugestoes().expect(200);

    const ids = (body.sugestoes as SugestaoAcolhimento[]).map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('mantém as sugestões quando a usuária abre a aba de novo no mesmo dia', async () => {
    const conta = await novaConta();

    const primeira = await conta.sugestoes().expect(200);
    const segunda = await conta.sugestoes().expect(200);

    expect(segunda.body).toEqual(primeira.body);
  });

  it('troca as sugestões quando o dia da usuária vira', async () => {
    const conta = await novaConta();
    const hoje = await conta.sugestoes().expect(200);

    // 03:30 UTC de 16/11 já é 16/11 em São Paulo: dois dias depois de HOJE.
    relogio.ajustar(new Date('2026-11-16T03:30:00Z'));
    const outroDia = await conta.sugestoes().expect(200);

    expect(outroDia.body.dataLocal).not.toBe(hoje.body.dataLocal);
    expect(outroDia.body.sugestoes).not.toEqual(hoje.body.sugestoes);
  });

  // T2: o "hoje" é o do calendário da usuária, não o do servidor.
  it('dá a cada usuária o dia do fuso dela', async () => {
    const saoPaulo = await novaConta();
    const tokyo = await novaConta();
    await tokyo.mudarFuso('Asia/Tokyo');

    const daquiBody = (await saoPaulo.sugestoes().expect(200)).body;
    const deLaBody = (await tokyo.sugestoes().expect(200)).body;

    expect(daquiBody.dataLocal).toBe(HOJE);
    expect(deLaBody.dataLocal).toBe('2026-11-15');
    expect(deLaBody.sugestoes).not.toEqual(daquiBody.sugestoes);
  });

  it('recusa quem não está autenticada', async () => {
    await request(servidor()).get('/acolhimento/sugestoes').expect(401);
  });
});

describe('Acolhimento: mensagens de acolhimento (HU22)', () => {
  let app: INestApplication<App>;
  // 02:30 UTC de 15/11: ainda 14/11 em São Paulo, já 15/11 em Tóquio.
  const INSTANTE = new Date('2026-11-15T02:30:00Z');
  const relogio = new RelogioFixo(INSTANTE);
  const HOJE = '2026-11-14';
  const IDS = MENSAGENS_ACOLHIMENTO as readonly string[];

  beforeAll(async () => {
    app = await criarApp({ relogio });
  });

  afterEach(() => {
    relogio.ajustar(INSTANTE);
  });

  afterAll(async () => {
    await app.close();
  });

  const servidor = () => app.getHttpServer();

  async function novaConta() {
    const { accessToken } = await cadastrar(app);
    const auth = (req: request.Test) => req.auth(accessToken, { type: 'bearer' });
    return {
      mensagem: () => auth(request(servidor()).get('/acolhimento/mensagem')),
      mudarFuso: (fuso: string) =>
        auth(request(servidor()).patch('/conta')).send({ fuso }).expect(200),
    };
  }

  it('devolve a mensagem do dia da usuária', async () => {
    const conta = await novaConta();

    const { body } = await conta.mensagem().expect(200);

    expect(body.dataLocal).toBe(HOJE);
    expect(IDS).toContain(body.id);
  });

  it('mantém a mesma mensagem quando a usuária consulta de novo no mesmo dia', async () => {
    const conta = await novaConta();

    const primeira = await conta.mensagem().expect(200);
    const segunda = await conta.mensagem().expect(200);

    expect(segunda.body).toEqual(primeira.body);
  });

  it('troca a mensagem quando o dia da usuária vira', async () => {
    const conta = await novaConta();
    const hoje = await conta.mensagem().expect(200);

    // 00:30 de 15/11 em São Paulo, após a meia-noite do dia seguinte.
    relogio.ajustar(new Date('2026-11-15T03:30:00Z'));
    const amanha = await conta.mensagem().expect(200);

    expect(amanha.body.dataLocal).toBe('2026-11-15');
    expect(amanha.body.id).not.toBe(hoje.body.id);
  });

  // RNF/T2: o "hoje" é o do calendário da usuária, não o do servidor.
  it('dá a cada usuária a mensagem do fuso dela', async () => {
    const saoPaulo = await novaConta();
    const tokyo = await novaConta();
    await tokyo.mudarFuso('Asia/Tokyo');

    const daqui = (await saoPaulo.mensagem().expect(200)).body;
    const deLa = (await tokyo.mensagem().expect(200)).body;

    expect(daqui.dataLocal).toBe(HOJE);
    expect(deLa.dataLocal).toBe('2026-11-15');
    expect(deLa.id).not.toBe(daqui.id);
  });

  it('recusa quem não está autenticada', async () => {
    await request(servidor()).get('/acolhimento/mensagem').expect(401);
  });
});

describe('Acolhimento: atividades favoritas (HU33, RNF02, RNF03)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await criarApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const servidor = () => app.getHttpServer();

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
      favoritas: () => auth(request(servidor()).get('/acolhimento/favoritas')),
      marcar: (pratica: string) =>
        auth(request(servidor()).put(`/acolhimento/favoritas/${pratica}`)),
      desmarcar: (pratica: string) =>
        auth(request(servidor()).delete(`/acolhimento/favoritas/${pratica}`)),
    };
  }

  const ids = (body: AtividadesFavoritas) => body.favoritas.map((f) => f.id);

  it('começa sem favorita', async () => {
    const conta = await novaConta();

    const { body } = await conta.favoritas().expect(200);

    expect(body).toEqual({ favoritas: [] });
  });

  // O critério de aceite: a prática só é favorita quando fica marcada como de
  // preferência da usuária, e a marcação continua lá na consulta seguinte.
  it('guarda a prática marcada e a devolve com a duração', async () => {
    const conta = await novaConta();

    const { body: marcada } = await conta.marcar('caminhada_curta').expect(200);
    expect(marcada).toEqual({
      favoritas: [{ id: 'caminhada_curta', duracaoMinutos: 10 }],
    });

    const { body } = await conta.favoritas().expect(200);
    expect(body).toEqual(marcada);
  });

  it('lista as favoritas na ordem das práticas, sem repetir', async () => {
    const conta = await novaConta();
    await conta.marcar('musica_calma').expect(200);
    await conta.marcar('respiracao_lenta').expect(200);
    // Marcar de novo não cria outra favorita.
    await conta.marcar('musica_calma').expect(200);

    const { body } = await conta.favoritas().expect(200);

    expect(ids(body)).toEqual(['respiracao_lenta', 'musica_calma']);
  });

  it('desmarcar tira a prática das favoritas e mantém as outras', async () => {
    const conta = await novaConta();
    await conta.marcar('beber_agua').expect(200);
    await conta.marcar('pausa_sem_tela').expect(200);

    const { body: depois } = await conta.desmarcar('beber_agua').expect(200);
    expect(ids(depois)).toEqual(['pausa_sem_tela']);

    const { body } = await conta.favoritas().expect(200);
    expect(ids(body)).toEqual(['pausa_sem_tela']);
  });

  it('desmarcar o que não era favorita não muda nada', async () => {
    const conta = await novaConta();
    await conta.marcar('beber_agua').expect(200);

    const { body } = await conta.desmarcar('compressa_morna').expect(200);

    expect(ids(body)).toEqual(['beber_agua']);
  });

  it('recusa prática fora da lista com 400 e não grava', async () => {
    const conta = await novaConta();

    await conta.marcar('maratona').expect(400);
    await conta.desmarcar('maratona').expect(400);

    expect((await conta.favoritas().expect(200)).body).toEqual({ favoritas: [] });
  });

  // RNF02: a preferência é dado da usuária, e nada é gravado antes do aceite.
  it('sem o aceite dos termos, não marca, mas consulta e desmarca', async () => {
    const conta = await novaConta({ aceitar: false });

    const { body } = await conta.marcar('beber_agua').expect(403);
    expect(body.codigo).toBe(CodigoErro.ConsentimentoPendente);

    await conta.favoritas().expect(200);
    await conta.desmarcar('beber_agua').expect(200);
  });

  it('apaga as favoritas junto com a usuária', async () => {
    const conta = await novaConta();
    await conta.marcar('beber_agua').expect(200);
    const prisma = app.get(PrismaService);
    expect(
      await prisma.atividadeFavorita.count({ where: { usuariaId: conta.id } }),
    ).toBe(1);

    await prisma.usuaria.delete({ where: { id: conta.id } });

    expect(
      await prisma.atividadeFavorita.count({ where: { usuariaId: conta.id } }),
    ).toBe(0);
  });

  describe('RNF03: acesso exclusivo da usuária', () => {
    // A rota não leva id de conta: quem marca, desmarca e consulta é sempre a
    // conta da sessão, e a de outra pessoa não alcança as favoritas alheias.
    it('a sessão de outra conta não vê nem desmarca as favoritas alheias', async () => {
      const dona = await novaConta();
      const outra = await novaConta();
      await dona.marcar('respiracao_lenta').expect(200);
      await dona.marcar('caminhada_curta').expect(200);

      expect((await outra.favoritas().expect(200)).body).toEqual({ favoritas: [] });
      await outra.desmarcar('respiracao_lenta').expect(200);
      await outra.marcar('beber_agua').expect(200);

      expect(ids((await dona.favoritas().expect(200)).body)).toEqual([
        'respiracao_lenta',
        'caminhada_curta',
      ]);
      expect(ids((await outra.favoritas().expect(200)).body)).toEqual([
        'beber_agua',
      ]);
    });

    it('nega acesso sem sessão', async () => {
      await request(servidor()).get('/acolhimento/favoritas').expect(401);
      await request(servidor())
        .put('/acolhimento/favoritas/beber_agua')
        .expect(401);
      await request(servidor())
        .delete('/acolhimento/favoritas/beber_agua')
        .expect(401);
    });
  });
});

describe('Acolhimento: registrar atividades (HU24)', () => {
  let app: INestApplication<App>;
  // 02:30 UTC de 15/11: ainda 14/11 em São Paulo (UTC-3), já 15/11 em Tóquio.
  const INSTANTE = new Date('2026-11-15T02:30:00Z');
  const relogio = new RelogioFixo(INSTANTE);
  const HOJE_SP = '2026-11-14';

  beforeAll(async () => {
    app = await criarApp({ relogio });
  });

  afterEach(() => {
    relogio.ajustar(INSTANTE);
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
      registrar: (corpo: object) =>
        auth(request(servidor()).post('/acolhimento/atividades')).send(corpo),
      listar: (dataLocal?: string) => {
        const url = dataLocal
          ? `/acolhimento/atividades?dataLocal=${dataLocal}`
          : '/acolhimento/atividades';
        return auth(request(servidor()).get(url));
      },
      remover: (id: string) =>
        auth(request(servidor()).delete(`/acolhimento/atividades/${id}`)),
    };
  }

  // ── POST /acolhimento/atividades ─────────────────────────────────────────

  it('registra uma prática e devolve os dados com 201', async () => {
    const conta = await novaConta();

    const { body } = await conta
      .registrar({ pratica: 'respiracao_lenta', dataLocal: HOJE_SP })
      .expect(201);

    expect(body.id).toBeTruthy();
    expect(body.pratica).toBe('respiracao_lenta');
    expect(body.dataLocal).toBe(HOJE_SP);
    expect(body.registradoEm).toBeTruthy();
  });

  // CA2: pode registrar a mesma prática mais de uma vez no mesmo dia.
  it('aceita registrar a mesma prática várias vezes no mesmo dia', async () => {
    const conta = await novaConta();

    await conta.registrar({ pratica: 'beber_agua', dataLocal: HOJE_SP }).expect(201);
    await conta.registrar({ pratica: 'beber_agua', dataLocal: HOJE_SP }).expect(201);

    const { body } = await conta.listar(HOJE_SP).expect(200);
    expect((body as AtividadeAcolhimento[]).filter((a) => a.pratica === 'beber_agua')).toHaveLength(2);
  });

  // CA4: data futura é rejeitada (o "hoje" é calculado no fuso da usuária).
  it('rejeita data futura com 400', async () => {
    const conta = await novaConta();

    const { body } = await conta
      .registrar({ pratica: 'pausa_sem_tela', dataLocal: '2026-11-15' })
      .expect(400);

    expect(body.codigo).toBe(CodigoErro.DataNoFuturo);
  });

  // T2: "hoje" respeita o fuso da usuária. 2026-11-15 é passado para Tóquio mas
  // futuro para São Paulo — a rejeição depende de quem pergunta.
  it('usa o fuso da usuária para decidir se a data é futura', async () => {
    const saoPaulo = await novaConta('America/Sao_Paulo');
    const tokyo = await novaConta('Asia/Tokyo');

    await saoPaulo
      .registrar({ pratica: 'alongamento_curto', dataLocal: '2026-11-15' })
      .expect(400);

    await tokyo
      .registrar({ pratica: 'alongamento_curto', dataLocal: '2026-11-15' })
      .expect(201);
  });

  it('rejeita prática inválida com 400', async () => {
    const conta = await novaConta();

    await conta
      .registrar({ pratica: 'nao_existe', dataLocal: HOJE_SP })
      .expect(400);
  });

  it('exige autenticação para registrar', async () => {
    await request(servidor())
      .post('/acolhimento/atividades')
      .send({ pratica: 'beber_agua', dataLocal: HOJE_SP })
      .expect(401);
  });

  it('exige aceite dos termos para registrar (ConsentGuard)', async () => {
    const { accessToken } = await cadastrar(app);

    await request(servidor())
      .post('/acolhimento/atividades')
      .auth(accessToken, { type: 'bearer' })
      .send({ pratica: 'beber_agua', dataLocal: HOJE_SP })
      .expect(403);
  });

  // ── GET /acolhimento/atividades ──────────────────────────────────────────

  it('lista as atividades do dia atual da usuária por padrão', async () => {
    const conta = await novaConta();
    await conta.registrar({ pratica: 'musica_calma', dataLocal: HOJE_SP }).expect(201);

    const { body } = await conta.listar().expect(200);

    expect(Array.isArray(body)).toBe(true);
    expect((body as AtividadeAcolhimento[]).some((a) => a.pratica === 'musica_calma')).toBe(true);
  });

  it('devolve lista vazia quando não há atividades no dia', async () => {
    const conta = await novaConta();

    const { body } = await conta.listar(HOJE_SP).expect(200);

    expect(body).toEqual([]);
  });

  it('aceita dataLocal como parâmetro e lista só as atividades desse dia', async () => {
    const conta = await novaConta();
    await conta.registrar({ pratica: 'caminhada_curta', dataLocal: '2026-11-01' }).expect(201);
    await conta.registrar({ pratica: 'beber_agua', dataLocal: HOJE_SP }).expect(201);

    const { body } = await conta.listar('2026-11-01').expect(200);

    expect(body as AtividadeAcolhimento[]).toHaveLength(1);
    expect((body as AtividadeAcolhimento[])[0].pratica).toBe('caminhada_curta');
  });

  // RNF03: cada conta só enxerga suas próprias atividades.
  it('uma conta não vê as atividades da outra (RNF03)', async () => {
    const a = await novaConta();
    const b = await novaConta();

    await a.registrar({ pratica: 'anotar_tres_coisas', dataLocal: HOJE_SP }).expect(201);

    const { body } = await b.listar(HOJE_SP).expect(200);

    expect(body).toEqual([]);
  });

  it('exige autenticação para listar', async () => {
    await request(servidor()).get('/acolhimento/atividades').expect(401);
  });

  // ── DELETE /acolhimento/atividades/:id (CA3) ─────────────────────────────

  it('remove a atividade e responde 204', async () => {
    const conta = await novaConta();
    const { body: criada } = await conta
      .registrar({ pratica: 'compressa_morna', dataLocal: HOJE_SP })
      .expect(201);

    await conta.remover(criada.id).expect(204);

    const { body } = await conta.listar(HOJE_SP).expect(200);
    expect((body as AtividadeAcolhimento[]).find((a) => a.id === criada.id)).toBeUndefined();
  });

  it('responde 404 para id inexistente', async () => {
    const conta = await novaConta();
    const idFalso = '00000000-0000-0000-0000-000000000000';

    const { body } = await conta.remover(idFalso).expect(404);
    expect(body.codigo).toBe(CodigoErro.NaoEncontrado);
  });

  // RNF03/CA7: uma conta não pode remover a atividade de outra.
  it('responde 404 ao tentar remover atividade de outra conta (RNF03)', async () => {
    const a = await novaConta();
    const b = await novaConta();

    const { body: atividade } = await a
      .registrar({ pratica: 'pausa_sem_tela', dataLocal: HOJE_SP })
      .expect(201);

    const { body } = await b.remover(atividade.id).expect(404);
    expect(body.codigo).toBe(CodigoErro.NaoEncontrado);

    const { body: listaA } = await a.listar(HOJE_SP).expect(200);
    expect((listaA as AtividadeAcolhimento[]).find((x) => x.id === atividade.id)).toBeTruthy();
  });

  it('exige autenticação para remover', async () => {
    const idQualquer = '00000000-0000-0000-0000-000000000000';
    await request(servidor())
      .delete(`/acolhimento/atividades/${idQualquer}`)
      .expect(401);
  });

  it('exige aceite dos termos para remover (ConsentGuard)', async () => {
    const { accessToken } = await cadastrar(app);
    const idQualquer = '00000000-0000-0000-0000-000000000000';

    await request(servidor())
      .delete(`/acolhimento/atividades/${idQualquer}`)
      .auth(accessToken, { type: 'bearer' })
      .expect(403);
  });
});
