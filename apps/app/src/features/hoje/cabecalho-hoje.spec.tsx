import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { CabecalhoHoje } from './cabecalho-hoje';

describe('CabecalhoHoje', () => {
  it('mostra o dia da semana, a data e a fase estimada com o dia do ciclo', async () => {
    await render(
      <CabecalhoHoje
        hoje="2026-11-30"
        situacao={{ estimada: true, fase: 'lutea', diaDoCiclo: 21, duracao: 28 }}
      />,
    );
    expect(screen.getByRole('header', { name: 'Hoje' })).toBeTruthy();
    expect(screen.getByText('Segunda, 30 de novembro · fase lútea, dia 21')).toBeTruthy();
  });

  it('sem fase estimada, mostra só a data', async () => {
    await render(
      <CabecalhoHoje hoje="2026-12-06" situacao={{ estimada: false, motivo: 'sem_inicio', diaDoCiclo: null }} />,
    );
    expect(screen.getByText('Domingo, 6 de dezembro')).toBeTruthy();
  });

  it('sem os dados do ciclo ainda, mostra só a data', async () => {
    await render(<CabecalhoHoje hoje="2026-11-30" />);
    expect(screen.getByText('Segunda, 30 de novembro')).toBeTruthy();
  });
});
