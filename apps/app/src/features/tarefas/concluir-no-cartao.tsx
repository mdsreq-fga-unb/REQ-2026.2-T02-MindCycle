import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Platform, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { api } from '@/api/endpoints';
import { ErroApi } from '@/api/cliente';
import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { Aviso, Botao, Texto } from '@/ui/componentes';
import { espaco } from '@/ui/tema';
import { aplicarTarefa, chaveTarefas, removerTarefa } from './cache';

/** Montado apenas durante a confirmação, sem transformar o cartão inteiro em ação. */
export function ConcluirNoCartao({
  id,
  aoCancelar,
  aoConcluir,
}: {
  id: string;
  aoCancelar: () => void;
  aoConcluir: () => void;
}) {
  const client = useQueryClient();
  const concluir = useMutation({
    mutationFn: () => api.concluirTarefa(id),
    onSuccess: async (tarefa) => {
      await aplicarTarefa(client, tarefa);
      const toque =
        Platform.OS === 'android'
          ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm)
          : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      void toque.catch(() => {});
      aoConcluir();
      void client.invalidateQueries({ queryKey: chaveTarefas });
    },
    onError: async (erro) => {
      if (erro instanceof ErroApi && (erro.status === 404 || erro.status === 403)) {
        await removerTarefa(client, id);
      }
    },
  });

  return (
    <View style={{ gap: espaco.sm }}>
      <Texto>{textos.tarefas.detalhe.avisoConclusao}</Texto>
      <Aviso>{concluir.error && mensagemDeErro(concluir.error)}</Aviso>
      <Botao
        titulo={textos.tarefas.detalhe.confirmarConclusao}
        carregando={concluir.isPending}
        onPress={() => {
          if (!concluir.isPending) concluir.mutate();
        }}
      />
      <Botao
        titulo={textos.tarefas.detalhe.cancelar}
        variante="link"
        desabilitado={concluir.isPending}
        onPress={aoCancelar}
      />
    </View>
  );
}
