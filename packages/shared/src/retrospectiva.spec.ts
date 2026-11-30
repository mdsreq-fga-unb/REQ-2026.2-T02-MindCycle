import { describe, expect, it } from 'vitest';
import { montarRetrospectiva, type EntradaRetrospectiva } from './retrospectiva.js';

const BASE: EntradaRetrospectiva = {
  ano: 2026,
  mes: 11,
  inicios: [],
  checkins: [],
  tarefas: [],
  atividades: [],
};

describe('montarRetrospectiva', () => {
  it('retorna null em todas as seções quando não há dados', () => {
    const r = montarRetrospectiva(BASE);
    expect(r.ciclo).toBeNull();
    expect(r.checkins).toBeNull();
    expect(r.tarefas).toBeNull();
    expect(r.atividades).toBeNull();
  });

  it('preserva ano e mês na saída', () => {
    const r = montarRetrospectiva({ ...BASE, ano: 2026, mes: 11 });
    expect(r.ano).toBe(2026);
    expect(r.mes).toBe(11);
  });

  // ── Ciclo ────────────────────────────────────────────────────────────────

  it('ciclo lista os inícios em ordem crescente', () => {
    const r = montarRetrospectiva({ ...BASE, inicios: ['2026-11-15', '2026-11-01'] });
    expect(r.ciclo).toEqual({ inicios: ['2026-11-01', '2026-11-15'] });
  });

  it('ciclo é null sem nenhum início', () => {
    expect(montarRetrospectiva(BASE).ciclo).toBeNull();
  });

  // ── Check-ins ────────────────────────────────────────────────────────────

  it('checkins é null sem nenhum registro', () => {
    expect(montarRetrospectiva(BASE).checkins).toBeNull();
  });

  it('usa o vigente (mais recente) por dia', () => {
    const r = montarRetrospectiva({
      ...BASE,
      checkins: [
        {
          dataLocal: '2026-11-01',
          criadoEm: '2026-11-01T10:00:00Z',
          disposicao: 1,
          semSintomas: false,
          sintomas: [{ sintoma: 'colica', intensidade: 2 }],
        },
        {
          dataLocal: '2026-11-01',
          criadoEm: '2026-11-01T18:00:00Z',
          disposicao: 3,
          semSintomas: true,
          sintomas: [],
        },
      ],
    });
    expect(r.checkins?.registros).toHaveLength(1);
    expect(r.checkins?.registros[0]?.disposicao).toBe(3);
    expect(r.checkins?.registros[0]?.semSintomas).toBe(true);
    expect(r.checkins?.registros[0]?.sintomas).toHaveLength(0);
  });

  // CA1: dado ausente (seção null) ≠ registrado sem sintomas (semSintomas=true)
  it('distingue semSintomas de ausência de dados', () => {
    const r = montarRetrospectiva({
      ...BASE,
      checkins: [
        {
          dataLocal: '2026-11-01',
          criadoEm: '2026-11-01T10:00:00Z',
          disposicao: 2,
          semSintomas: true,
          sintomas: [],
        },
        {
          dataLocal: '2026-11-02',
          criadoEm: '2026-11-02T10:00:00Z',
          disposicao: 1,
          semSintomas: false,
          sintomas: [{ sintoma: 'cansaco', intensidade: 1 }],
        },
      ],
    });
    expect(r.checkins?.diasComRegistro).toBe(2);
    expect(r.checkins?.diasSemSintomas).toBe(1);
    expect(r.checkins?.registros.find((x) => x.dataLocal === '2026-11-01')?.semSintomas).toBe(true);
    expect(r.checkins?.registros.find((x) => x.dataLocal === '2026-11-02')?.semSintomas).toBe(false);
  });

  it('ordena os registros por data', () => {
    const r = montarRetrospectiva({
      ...BASE,
      checkins: [
        {
          dataLocal: '2026-11-15',
          criadoEm: '2026-11-15T10:00:00Z',
          disposicao: 2,
          semSintomas: false,
          sintomas: [],
        },
        {
          dataLocal: '2026-11-03',
          criadoEm: '2026-11-03T10:00:00Z',
          disposicao: 1,
          semSintomas: false,
          sintomas: [],
        },
      ],
    });
    expect(r.checkins?.registros[0]?.dataLocal).toBe('2026-11-03');
    expect(r.checkins?.registros[1]?.dataLocal).toBe('2026-11-15');
  });

  it('ordena sintomas pela lista SINTOMAS', () => {
    const r = montarRetrospectiva({
      ...BASE,
      checkins: [
        {
          dataLocal: '2026-11-01',
          criadoEm: '2026-11-01T10:00:00Z',
          disposicao: 1,
          semSintomas: false,
          sintomas: [
            { sintoma: 'cansaco', intensidade: 1 },
            { sintoma: 'colica', intensidade: 2 },
          ],
        },
      ],
    });
    const sintomas = r.checkins?.registros[0]?.sintomas ?? [];
    // colica vem antes de cansaco na lista SINTOMAS
    expect(sintomas[0]?.sintoma).toBe('colica');
    expect(sintomas[1]?.sintoma).toBe('cansaco');
  });

  // ── Tarefas ──────────────────────────────────────────────────────────────

  it('tarefas é null sem nenhuma concluída', () => {
    expect(montarRetrospectiva(BASE).tarefas).toBeNull();
  });

  it('conta e ordena as tarefas por data de conclusão', () => {
    const r = montarRetrospectiva({
      ...BASE,
      tarefas: [
        { titulo: 'B', concluidaEm: '2026-11-15' },
        { titulo: 'A', concluidaEm: '2026-11-01' },
        { titulo: 'C', concluidaEm: '2026-11-20' },
      ],
    });
    expect(r.tarefas?.concluidas).toBe(3);
    expect(r.tarefas?.lista.map((t) => t.titulo)).toEqual(['A', 'B', 'C']);
  });

  // ── Atividades ───────────────────────────────────────────────────────────

  it('atividades é null sem nenhuma registrada', () => {
    expect(montarRetrospectiva(BASE).atividades).toBeNull();
  });

  it('agrega por prática e ordena pela lista PRATICAS_ACOLHIMENTO', () => {
    const r = montarRetrospectiva({
      ...BASE,
      atividades: [
        { pratica: 'beber_agua' },
        { pratica: 'beber_agua' },
        { pratica: 'respiracao_lenta' },
      ],
    });
    expect(r.atividades?.total).toBe(3);
    const praticas = r.atividades?.porPratica.map((p) => p.pratica) ?? [];
    // respiracao_lenta vem antes de beber_agua na lista PRATICAS_ACOLHIMENTO
    expect(praticas.indexOf('respiracao_lenta')).toBeLessThan(praticas.indexOf('beber_agua'));
    expect(r.atividades?.porPratica.find((p) => p.pratica === 'beber_agua')?.vezes).toBe(2);
    expect(r.atividades?.porPratica.find((p) => p.pratica === 'respiracao_lenta')?.vezes).toBe(1);
  });
});
