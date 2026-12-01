import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import {
  DURACAO_MAXIMA_PRATICA_MINUTOS,
  PRATICAS_ACOLHIMENTO,
  sugestoesDoDia,
  type SugestaoAcolhimento,
} from '@mindcycle/shared';

import { textos } from '@/textos';

import { ListaSugestoes } from './lista-sugestoes';

// Os testes de HU21 verificam apenas a renderização de nome/duração/instrução.
// Os hooks de HU24 são mockados para que o componente renderize sem QueryClient.
jest.mock('./consulta', () => ({
  useAtividadesDoDia: jest.fn(() => ({ data: [] })),
  useRegistrarAtividade: jest.fn(() => ({ mutate: jest.fn(), isPending: false, isError: false })),
  useRemoverAtividade: jest.fn(() => ({ mutate: jest.fn(), isPending: false, isError: false })),
}));

// O render da @testing-library/react-native 14 é assíncrono: sem o await, o
// screen fica vazio e todo caso falha com "`render` function has not been called".
const t = textos.acolhimento.sugestoes;

describe('ListaSugestoes (HU21)', () => {
  it('mostra o nome, a duração e como fazer cada prática', async () => {
    const sugestoes = sugestoesDoDia('2026-11-15');
    await render(<ListaSugestoes sugestoes={sugestoes} hoje="2026-11-15" />);

    for (const sugestao of sugestoes) {
      expect(screen.getByText(t.nomes[sugestao.id])).toBeTruthy();
      expect(screen.getByText(t.comoFazer[sugestao.id])).toBeTruthy();
    }
  });

  // O RF21 pede que a sugestão APRESENTE a prática breve: a duração na tela é o
  // que cumpre isso para a usuária. O teste da API garante o teto; este garante
  // que ela chega aos olhos dela.
  it('põe a duração de cada prática na tela', async () => {
    const sugestoes: SugestaoAcolhimento[] = [
      { id: 'respiracao_lenta', duracaoMinutos: 3 },
      { id: 'caminhada_curta', duracaoMinutos: 10 },
    ];
    await render(<ListaSugestoes sugestoes={sugestoes} hoje="2026-11-15" />);

    expect(screen.getByText('3 min')).toBeTruthy();
    expect(screen.getByText('10 min')).toBeTruthy();
  });

  // O leitor de tela precisa do tempo junto do nome: ouvir "Caminhada curta"
  // sozinho não diz se ela cabe na pausa (RNF11).
  it('anuncia nome e duração juntos para o leitor de tela', async () => {
    await render(
      <ListaSugestoes sugestoes={[{ id: 'caminhada_curta', duracaoMinutos: 10 }]} hoje="2026-11-15" />,
    );

    expect(screen.getByLabelText('Caminhada curta, 10 min')).toBeTruthy();
  });

  // HU33: enquanto as favoritas não chegam, a opção some em vez de aparecer
  // desmarcada para uma prática que talvez já seja favorita.
  it('só oferece guardar como favorita quando sabe quais já são', async () => {
    const sugestoes: SugestaoAcolhimento[] = [{ id: 'beber_agua', duracaoMinutos: 1 }];
    await render(<ListaSugestoes sugestoes={sugestoes} />);
    expect(screen.queryByRole('button')).toBeNull();

    await render(
      <ListaSugestoes
        sugestoes={sugestoes}
        controle={{ favoritas: new Set(['beber_agua']), aoAlternar: () => {} }}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Tirar Um copo de água das favoritas' }).props
        .accessibilityState,
    ).toMatchObject({ selected: true });
  });

  // O controle é só um coração, sem texto ao lado: o desenho muda (vazado ou
  // cheio) e o leitor de tela recebe o nome da prática e o que o toque faz.
  it('mostra um coração vazado para guardar e cheio para a favorita', async () => {
    const aoAlternar = jest.fn();
    await render(
      <ListaSugestoes
        sugestoes={[
          { id: 'beber_agua', duracaoMinutos: 1 },
          { id: 'respiracao_lenta', duracaoMinutos: 3 },
        ]}
        controle={{ favoritas: new Set(['beber_agua']), aoAlternar }}
      />,
    );

    const vazado = screen.getByRole('button', { name: 'Guardar Respiração lenta como favorita' });
    const cheio = screen.getByRole('button', { name: 'Tirar Um copo de água das favoritas' });
    expect(vazado.props.accessibilityState).toMatchObject({ selected: false });
    expect(within(vazado).getByTestId('coracao-vazado')).toBeTruthy();
    expect(within(cheio).getByTestId('coracao-cheio')).toBeTruthy();
    expect(screen.queryByText('Favorita')).toBeNull();

    await fireEvent.press(vazado);
    expect(aoAlternar).toHaveBeenCalledWith('respiracao_lenta', true);
    await fireEvent.press(cheio);
    expect(aoAlternar).toHaveBeenCalledWith('beber_agua', false);
  });

  // RNF10: a área de toque do coração tem pelo menos 48 x 48.
  it('dá ao coração uma área de toque de pelo menos 48 x 48', async () => {
    await render(
      <ListaSugestoes
        sugestoes={[{ id: 'beber_agua', duracaoMinutos: 1 }]}
        controle={{ favoritas: new Set(), aoAlternar: () => {} }}
      />,
    );

    const estilo = StyleSheet.flatten(
      screen.getByRole('button', { name: 'Guardar Um copo de água como favorita' }).props.style,
    );
    expect(estilo.minWidth).toBeGreaterThanOrEqual(48);
    expect(estilo.minHeight).toBeGreaterThanOrEqual(48);
  });

  it('avisa quando o dia não tem sugestão', async () => {
    await render(<ListaSugestoes sugestoes={[]} hoje="2026-11-15" />);

    expect(screen.getByText(t.vazio)).toBeTruthy();
  });

  // O typecheck garante que os mapas de texto cobrem a lista de práticas, mas só
  // em tempo de compilação. Este caso renderiza a lista inteira e cobra texto não
  // vazio, que é o que a usuária veria se um rótulo faltasse.
  it('tem rótulo e instrução para toda prática da lista', async () => {
    const todas = PRATICAS_ACOLHIMENTO.map((pratica) => ({
      id: pratica.id,
      duracaoMinutos: pratica.duracaoMinutos,
    }));
    await render(<ListaSugestoes sugestoes={todas} hoje="2026-11-15" />);

    for (const pratica of PRATICAS_ACOLHIMENTO) {
      expect(t.nomes[pratica.id]?.trim()).toBeTruthy();
      expect(t.comoFazer[pratica.id]?.trim()).toBeTruthy();
      expect(screen.getByText(t.nomes[pratica.id])).toBeTruthy();
      expect(pratica.duracaoMinutos).toBeLessThanOrEqual(
        DURACAO_MAXIMA_PRATICA_MINUTOS,
      );
    }
  });
});
