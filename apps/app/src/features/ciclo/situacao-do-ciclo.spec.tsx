import { describe, expect, it, jest } from '@jest/globals';
import { PixelRatio } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { FASES, type MotivoSemFase } from '@mindcycle/shared';

import { textos } from '@/textos';

import { FasesDoCiclo } from './fases-do-ciclo';
import { SituacaoDoCiclo } from './situacao-do-ciclo';

// Com movimento reduzido o número do anel já nasce no valor final (sem contar de 0).
jest.mock('@/ui/movimento', () => ({
  ...jest.requireActual<typeof import('@/ui/movimento')>('@/ui/movimento'),
  useMovimentoReduzido: () => true,
}));

// Na @testing-library/react-native 14, render é assíncrono.
const t = textos.ciclo.situacao;
const nomes = textos.ciclo.fases.porFase;

describe('SituacaoDoCiclo (HU05)', () => {
  it('mostra o dia do ciclo e a fase, identificada como estimativa', async () => {
    await render(
      <SituacaoDoCiclo
        situacao={{ estimada: true, diaDoCiclo: 6, fase: 'folicular', duracao: 28 }}
      />,
    );

    // Visível na tela, mas fora do leitor de tela: o anel já anuncia o dia.
    expect(screen.getByText(t.dia(6), { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText(t.fase(nomes.folicular.nome))).toBeTruthy();
    expect(screen.getByText(t.estimativa)).toBeTruthy();
  });

  // Revisão do PR #118, ponto 4: o anel diz o dia e a duração, e o dia não é lido duas vezes.
  it('o anel é lido com o dia e a duração', async () => {
    await render(
      <SituacaoDoCiclo
        situacao={{ estimada: true, diaDoCiclo: 9, fase: 'folicular', duracao: 28 }}
      />,
    );

    expect(screen.getByLabelText(t.anelRotulo(9, 28))).toBeTruthy();
    expect(screen.queryAllByLabelText(t.dia(9))).toHaveLength(0);
  });

  // Critério 2: sem estimativa, informa o motivo e não atribui fase nenhuma.
  it.each<MotivoSemFase>(['sem_inicio', 'sem_duracao', 'irregular', 'fora_do_modelo', 'alem_da_duracao'])(
    'sem estimativa (%s), informa o motivo e não mostra fase',
    async (motivo) => {
      await render(
        <SituacaoDoCiclo
          situacao={{ estimada: false, motivo, diaDoCiclo: motivo === 'sem_inicio' ? null : 3 }}
        />,
      );

      expect(t.motivos[motivo]?.trim()).toBeTruthy();
      expect(screen.getByText(t.naoEstimada)).toBeTruthy();
      expect(screen.getByText(t.motivos[motivo])).toBeTruthy();
      for (const fase of FASES) {
        expect(screen.queryByText(t.fase(nomes[fase].nome))).toBeNull();
      }
    },
  );

  it('sem estimativa, ainda mostra o dia do ciclo quando há início', async () => {
    await render(
      <SituacaoDoCiclo situacao={{ estimada: false, motivo: 'irregular', diaDoCiclo: 9 }} />,
    );

    expect(screen.getByLabelText(t.dia(9))).toBeTruthy();
  });
});

describe('anel do ciclo com a fonte ampliada', () => {
  // Ponto de atenção 2: com a fonte em escala 2, o anel ainda mostra o número do dia.
  it('mostra o número do dia', async () => {
    const espiao = jest.spyOn(PixelRatio, 'getFontScale').mockReturnValue(2);
    await render(
      <SituacaoDoCiclo
        situacao={{ estimada: true, diaDoCiclo: 14, fase: 'ovulatoria', duracao: 28 }}
      />,
    );

    expect(screen.getByText('14')).toBeTruthy();
    expect(screen.getByLabelText(t.anelRotulo(14, 28))).toBeTruthy();
    espiao.mockRestore();
  });
});

describe('FasesDoCiclo com a fase atual (HU05)', () => {
  it('marca a fase atual com texto, não só com cor', async () => {
    await render(<FasesDoCiclo faseAtual="lutea" />);

    expect(screen.getByText(textos.ciclo.fases.atual)).toBeTruthy();
    expect(
      screen.getByRole('button', { name: textos.ciclo.fases.rotuloAtual(nomes.lutea.nome) }),
    ).toBeTruthy();
  });

  it('sem fase atual, não marca nenhuma', async () => {
    await render(<FasesDoCiclo />);

    expect(screen.queryByText(textos.ciclo.fases.atual)).toBeNull();
  });
});
