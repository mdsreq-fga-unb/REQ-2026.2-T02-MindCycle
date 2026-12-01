import { useMutation, useQueryClient } from '@tanstack/react-query';
import { View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';

import { api } from '@/api/endpoints';
import { ErroApi } from '@/api/cliente';
import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { Aviso, Botao, Texto } from '@/ui/componentes';
import { espaco, papeis } from '@/ui/tema';
import { aplicarTarefa, chaveTarefas, removerTarefa } from './cache';

export function AcaoNoCartao({
  id,
  titulo,
  tipo,
  aoCancelar,
  aoConcluir,
  aoOcupar,
}: {
  id: string;
  titulo: string;
  tipo: 'reabrir' | 'excluir';
  aoCancelar?: () => void;
  aoConcluir: () => void;
  aoOcupar: (ocupada: boolean) => void;
}) {
  const client = useQueryClient();
  const excluir = tipo === 'excluir';
  const [confirmandoReabertura, setConfirmandoReabertura] = useState(false);
  const acao = useMutation({
    mutationFn: async () => {
      if (excluir) {
        await api.excluirTarefa(id);
        return;
      }
      return api.reabrirTarefa(id);
    },
    onMutate: () => aoOcupar(true),
    onSuccess: async (tarefa) => {
      if (tarefa) await aplicarTarefa(client, tarefa);
      else await removerTarefa(client, id);
      aoConcluir();
      void client.invalidateQueries({ queryKey: chaveTarefas });
    },
    onError: async (erro) => {
      if (erro instanceof ErroApi && (erro.status === 404 || erro.status === 403)) {
        await removerTarefa(client, id);
      }
    },
    onSettled: () => aoOcupar(false),
  });

  return (
    <View style={{ gap: espaco.sm }}>
      {excluir && <Texto>{textos.tarefas.detalhe.avisoExclusao}</Texto>}
      {confirmandoReabertura && <Texto>{textos.tarefas.detalhe.avisoReabertura}</Texto>}
      <Aviso>{acao.error && mensagemDeErro(acao.error)}</Aviso>
      <Botao
        titulo={
          excluir
            ? textos.tarefas.detalhe.confirmarExclusao
            : confirmandoReabertura
              ? textos.tarefas.detalhe.confirmarReabertura
              : textos.tarefas.detalhe.reabrir
        }
        rotuloAcessivel={
          excluir || confirmandoReabertura
            ? undefined
            : `${textos.tarefas.detalhe.reabrir}: ${titulo}`
        }
        variante={excluir ? 'destrutivo' : 'secundario'}
        icone={
          excluir ? undefined : (
            <SymbolView
              name={{ ios: 'arrow.uturn.backward', android: 'undo', web: 'undo' }}
              size={18}
              tintColor={papeis.acentoTexto}
            />
          )
        }
        carregando={acao.isPending}
        onPress={() => {
          if (acao.isPending) return;
          if (!excluir && !confirmandoReabertura) {
            setConfirmandoReabertura(true);
            aoOcupar(true);
            return;
          }
          acao.mutate();
        }}
      />
      {(excluir || confirmandoReabertura) && (
        <Botao
          titulo={textos.tarefas.detalhe.cancelar}
          variante="link"
          desabilitado={acao.isPending}
          onPress={() => {
            acao.reset();
            setConfirmandoReabertura(false);
            aoOcupar(false);
            aoCancelar?.();
          }}
        />
      )}
    </View>
  );
}
