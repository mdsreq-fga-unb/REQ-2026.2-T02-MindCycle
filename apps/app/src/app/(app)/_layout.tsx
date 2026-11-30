import { Stack } from 'expo-router';

import { mostrarAvisosComAppAberto } from '@/features/notificacoes/agendador';
import { useSincronizarNotificacoes } from '@/features/notificacoes/consulta';
import { useAgendarLembrete } from '@/features/notificacoes/lembrete-registro';
import { useAgendarResumo } from '@/features/notificacoes/resumo-do-dia';
import { cores } from '@/ui/tema';

mostrarAvisosComAppAberto();

// Telas da usuária autenticada e com os termos aceitos.
export default function AppLayout() {
  // HU29: aplica neste aparelho as preferências da conta, ao abrir e ao voltar.
  useSincronizarNotificacoes();
  // HU03: o próximo lembrete de registro, com o texto do dia do disparo.
  useAgendarLembrete();
  // HU14: o próximo resumo do dia, com as tarefas do dia do disparo.
  useAgendarResumo();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: cores.ground },
      }}>
      {/* HU28: a explicação da fase sobe por cima da aba Ciclo. */}
      <Stack.Screen
        name="fase/[fase]"
        options={{
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.75, 1],
        }}
      />
      {/* HU09: o conteúdo recomendado também sobe por cima da aba. */}
      <Stack.Screen
        name="conteudo/[id]"
        options={{
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.75, 1],
        }}
      />
    </Stack>
  );
}
