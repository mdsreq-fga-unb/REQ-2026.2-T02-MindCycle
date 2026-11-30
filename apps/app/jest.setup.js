// O Gesture Handler instala ligações nativas ao ser importado, e isso não roda no
// Jest (o resolver do Reanimated troca o runtime de worklets por um de JS puro).
// Nos testes de componente, os gestos viram passagem direta: a rolagem é a do RN, e
// o puxar para atualizar (ui/puxar-para-atualizar.tsx) renderiza só o conteúdo.
jest.mock('react-native-gesture-handler', () => {
  const { ScrollView, View } = require('react-native');
  return {
    GestureHandlerRootView: View,
    GestureDetector: ({ children }) => children,
    ScrollView,
    usePanGesture: () => ({}),
  };
});
