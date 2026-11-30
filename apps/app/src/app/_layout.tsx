import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { etapaDaSessao } from '@/sessao/etapa';
import { SessaoProvider, useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Botao, Tela, Texto, Titulo } from '@/ui/componentes';
import { cores } from '@/ui/tema';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
});

// No React Native não existe o evento de foco do navegador: sem isto, voltar ao
// app (no dia seguinte, por exemplo) não refaz nenhuma consulta, e a lista de
// tarefas do dia (HU13) ficaria com o "hoje" de quando foi buscada.
focusManager.setEventListener((aoMudarFoco) => {
  const ouvinte = AppState.addEventListener('change', (estado) => aoMudarFoco(estado === 'active'));
  return () => ouvinte.remove();
});

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <SessaoProvider>
          <StatusBar style="dark" />
          <Navegacao />
        </SessaoProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

// Cada grupo de telas só existe no estado certo da sessão; fora dele, o
// Expo Router leva para a primeira tela disponível.
function Navegacao() {
  const { carregando, autenticada, conta, erroConta, recarregarConta, travada } =
    useSessao();
  // Fraunces, a fonte do logotipo (assets/brand), nos títulos da aba Ciclo.
  const [fontesProntas, erroFontes] = useFonts({
    'Fraunces-SemiBold': require('../../assets/fonts/Fraunces-SemiBold.ttf'),
  });

  // Se a fonte falhar, o app segue com a fonte do sistema.
  if (carregando || (!fontesProntas && !erroFontes)) {
    return null;
  }
  SplashScreen.hide();

  if (erroConta) {
    return (
      <Tela>
        <Titulo>{textos.conexao.titulo}</Titulo>
        <Texto suave>{textos.conexao.texto}</Texto>
        <Botao titulo={textos.conexao.tentarDeNovo} onPress={recarregarConta} />
      </Tela>
    );
  }

  const etapa = etapaDaSessao({ autenticada, conta, travada });
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: cores.ground },
      }}>
      <Stack.Protected guard={etapa === 'entrada'}>
        <Stack.Screen name="entrar" />
        <Stack.Screen name="cadastro" />
        <Stack.Screen name="recuperar-acesso" />
      </Stack.Protected>
      {/* HU27: no primeiro uso, a usuária conhece a proposta do sistema. */}
      <Stack.Protected guard={etapa === 'proposta'}>
        <Stack.Screen name="proposta" />
      </Stack.Protected>
      {/* HU12, RNF02: nada é registrado antes do aceite dos termos. */}
      <Stack.Protected guard={etapa === 'termos'}>
        <Stack.Screen name="termos" />
      </Stack.Protected>
      {/* HU11: com PIN, o app só abre depois de a usuária digitá-lo. */}
      <Stack.Protected guard={etapa === 'pin'}>
        <Stack.Screen name="pin" />
      </Stack.Protected>
      <Stack.Protected guard={etapa === 'app'}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}
