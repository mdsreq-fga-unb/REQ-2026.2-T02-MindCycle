import { router, useLocalSearchParams } from 'expo-router';
import { dataLocal, formatarDataBr } from '@mindcycle/shared';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { useTarefa } from '@/features/tarefas/consulta';
import { FormularioTarefa } from '@/features/tarefas/formulario-tarefa';
import { DatasDaTarefa } from '@/features/tarefas/datas-da-tarefa';
import { MetadadosDaTarefa } from '@/features/tarefas/metadados-da-tarefa';
import { useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Aviso, Botao, Tela, Texto, Titulo } from '@/ui/componentes';

export default function Tarefa() {
  const params = useLocalSearchParams<{
    id?: string | string[];
    somenteLeitura?: string;
  }>();
  const id = typeof params.id === 'string' ? params.id : undefined;
  const consulta = useTarefa(id);
  const { conta } = useSessao();
  const somenteLeitura = params.somenteLeitura === '1' || !!consulta.data?.concluidaEm;
  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/tarefas');
  }

  return (
    <Tela noTopo fundo="papel">
      <Titulo>
        {somenteLeitura
          ? textos.tarefas.detalhe.titulo
          : textos.tarefas.detalhe.tituloEdicao}
      </Titulo>
      {!id && <Aviso>{textos.tarefas.detalhe.idInvalido}</Aviso>}
      {id && consulta.isPending && <Texto suave>{textos.tarefas.carregando}</Texto>}
      {consulta.isError && (
        <>
          <Aviso>{mensagemDeErro(consulta.error)}</Aviso>
          <Botao
            titulo={textos.conexao.tentarDeNovo}
            variante="link"
            onPress={() => void consulta.refetch()}
          />
        </>
      )}
      {id && consulta.data && conta && !consulta.isError ? (
        somenteLeitura ? (
          <>
            <Texto>{consulta.data.titulo}</Texto>
            {consulta.data.concluidaEm && (
              <Texto suave>
                {textos.tarefas.concluidaEm(
                  formatarDataBr(
                    dataLocal(new Date(consulta.data.concluidaEm), conta.fuso),
                  ),
                )}
              </Texto>
            )}
            <DatasDaTarefa tarefa={consulta.data} hoje={conta.hoje} />
            <MetadadosDaTarefa tarefa={consulta.data} />
            <Botao
              titulo={textos.tarefas.detalhe.voltar}
              variante="link"
              onPress={voltar}
            />
          </>
        ) : (
          <FormularioTarefa
            key={consulta.data.id}
            tarefa={consulta.data}
            hoje={conta.hoje}
            aoConcluir={voltar}
            aoCancelar={voltar}
          />
        )
      ) : (
        <Botao titulo={textos.tarefas.detalhe.voltar} variante="link" onPress={voltar} />
      )}
    </Tela>
  );
}
