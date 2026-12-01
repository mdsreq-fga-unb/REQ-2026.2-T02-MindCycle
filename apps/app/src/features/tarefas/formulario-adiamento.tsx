import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  CodigoErro,
  formatarDataBr,
  lerDataBr,
  mascararDataBr,
  somarDias,
  motivosAdiamento,
  LIMITE_MOTIVO_ADIAMENTO,
  type MotivoAdiamento,
  type AdiamentoTarefaDto,
  type Tarefa,
} from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { Aviso, Botao, Campo, Texto } from '@/ui/componentes';
import { Pressionavel } from '@/ui/pressionavel';
import { espaco, papeis, tipos } from '@/ui/tema';

import { chaveTarefas } from './consulta';
import { aplicarTarefa } from './cache';

export function FormularioAdiamento({
  tarefa,
  hoje,
  aoCancelar,
  aoConcluir,
}: {
  tarefa: Tarefa;
  hoje: string;
  aoCancelar: () => void;
  aoConcluir: (tarefa: Tarefa) => void;
}) {
  const queryClient = useQueryClient();
  const [data, setData] = useState(() =>
    formatarDataBr(somarDias(tarefa.dataPlanejada > hoje ? tarefa.dataPlanejada : hoje, 1)),
  );
  const [erroLocal, setErroLocal] = useState<string>();
  const [motivo, setMotivo] = useState<MotivoAdiamento>();
  const [descricaoMotivo, setDescricaoMotivo] = useState('');
  const novaData = lerDataBr(data);
  const adiamento = useMutation({
    mutationFn: (dados: AdiamentoTarefaDto) => api.adiarTarefa(tarefa.id, dados),
    onSuccess: async (atualizada) => {
      await aplicarTarefa(queryClient, atualizada);
      void queryClient.invalidateQueries({ queryKey: chaveTarefas });
      aoConcluir(atualizada);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: chaveTarefas });
    },
  });

  function salvar() {
    if (adiamento.isPending) return;
    const novaData = lerDataBr(data);
    if (!novaData) {
      setErroLocal(textos.tarefas.adiamento.dataInvalida);
      return;
    }
    if (novaData < hoje || novaData <= tarefa.dataPlanejada) {
      setErroLocal(textos.erros[CodigoErro.DataAdiamentoInvalida]);
      return;
    }
    if (motivo === 'outro' && !descricaoMotivo.trim()) {
      setErroLocal(textos.tarefas.adiamento.textoObrigatorio);
      return;
    }
    setErroLocal(undefined);
    adiamento.mutate({
      dataPlanejada: novaData,
      ...(motivo ? { motivo } : {}),
      ...(motivo === 'outro' ? { descricaoMotivo: descricaoMotivo.trim() } : {}),
    });
  }

  return (
    <View style={styles.formulario}>
      <Campo
        rotulo={textos.tarefas.adiamento.campoData}
        placeholder={textos.tarefas.adiamento.formatoData}
        value={data}
        keyboardType="number-pad"
        maxLength={10}
        editable={!adiamento.isPending}
        onChangeText={(valor) => {
          setData(mascararDataBr(valor));
          setErroLocal(undefined);
          adiamento.reset();
        }}
      />
      <Texto style={tipos.legenda}>
        {textos.tarefas.adiamento.limiteMantido(formatarDataBr(tarefa.prazo))}
      </Texto>
      {novaData && novaData > tarefa.prazo && (
        <Texto style={tipos.apoio}>{textos.tarefas.adiamento.depoisDoLimite}</Texto>
      )}
      <View
        style={styles.motivos}
        accessibilityRole="radiogroup"
        accessibilityLabel={textos.tarefas.adiamento.perguntaMotivo}
      >
        <Texto style={tipos.rotulo}>{textos.tarefas.adiamento.perguntaMotivo}</Texto>
        {motivosAdiamento.map((opcao) => (
          <Pressionavel
            key={opcao}
            accessibilityRole="radio"
            accessibilityLabel={textos.tarefas.adiamento.motivos[opcao]}
            accessibilityState={{
              checked: motivo === opcao,
              disabled: adiamento.isPending,
            }}
            disabled={adiamento.isPending}
            // Tocar de novo desmarca: o motivo é opcional (HU18, critério 2).
            onPress={() => {
              setMotivo((atual) => (atual === opcao ? undefined : opcao));
              setErroLocal(undefined);
              adiamento.reset();
            }}
            style={[styles.opcao, motivo === opcao && styles.selecionada]}
          >
            <View style={styles.radio} aria-hidden>
              {motivo === opcao && <View style={styles.radioMarcado} />}
            </View>
            <Texto style={styles.textoOpcao}>{textos.tarefas.adiamento.motivos[opcao]}</Texto>
          </Pressionavel>
        ))}
      </View>
      {motivo === 'outro' && (
        <Campo
          rotulo={textos.tarefas.adiamento.campoMotivo}
          value={descricaoMotivo}
          multiline
          maxLength={LIMITE_MOTIVO_ADIAMENTO}
          editable={!adiamento.isPending}
          style={styles.campoMotivo}
          onChangeText={(valor) => {
            setDescricaoMotivo(valor);
            setErroLocal(undefined);
            adiamento.reset();
          }}
        />
      )}
      <Aviso>{erroLocal ?? (adiamento.isError && mensagemDeErro(adiamento.error))}</Aviso>
      <Botao
        titulo={textos.tarefas.adiamento.salvar}
        carregando={adiamento.isPending}
        onPress={salvar}
      />
      <Botao
        titulo={textos.tarefas.adiamento.cancelar}
        variante="link"
        desabilitado={adiamento.isPending}
        onPress={() => {
          if (!adiamento.isPending) aoCancelar();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  formulario: {
    gap: espaco.md,
    borderTopWidth: 1,
    borderTopColor: papeis.superficieSuave,
    paddingTop: espaco.md,
  },
  campoMotivo: { minHeight: 88, textAlignVertical: 'top' },
  motivos: { gap: espaco.sm },
  opcao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    minHeight: 48,
    padding: espaco.sm,
    borderRadius: 8,
  },
  selecionada: { backgroundColor: papeis.superficieSuave },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: papeis.acentoTexto,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioMarcado: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: papeis.acentoTexto,
  },
  textoOpcao: { ...tipos.apoio, color: papeis.texto, flex: 1 },
});
