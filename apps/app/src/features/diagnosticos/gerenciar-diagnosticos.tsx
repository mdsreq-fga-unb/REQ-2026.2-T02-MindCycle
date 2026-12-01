import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NOME_DIAGNOSTICO_MAXIMO, type Diagnostico } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { Aviso, Botao, Campo, Confirmacao, Texto } from '@/ui/componentes';
import { BlocoAnimado } from '@/ui/bloco-animado';
import { espaco, papeis, raio, sombra } from '@/ui/tema';

const t = textos.diagnosticos;
export const chaveDiagnosticos = ['diagnosticos'] as const;

/** HU34. A lista de diagnósticos prévios, com registro e remoção. */
export function GerenciarDiagnosticos() {
  const consulta = useQuery({ queryKey: chaveDiagnosticos, queryFn: api.diagnosticos });
  const queryClient = useQueryClient();
  const [nome, setNome] = useState('');
  const [erroLocal, setErroLocal] = useState<string>();
  const [confirmacao, setConfirmacao] = useState<string>();
  const [removendoId, setRemovendoId] = useState<string>();
  // Como nas medicações (HU30): o formulário só abre pelo botão "Adicionar".
  const [adicionando, setAdicionando] = useState(false);
  const atualizarLista = () => queryClient.invalidateQueries({ queryKey: chaveDiagnosticos });
  const registro = useMutation({
    mutationFn: (nomeDigitado: string) => api.registrarDiagnostico({ nome: nomeDigitado }),
    onSuccess: async () => {
      await atualizarLista();
      fecharFormulario();
      setConfirmacao(t.registrado);
    },
  });
  const remocao = useMutation({
    mutationFn: (id: string) => api.removerDiagnostico(id),
    onSuccess: () => {
      setRemovendoId(undefined);
      setConfirmacao(t.removido);
    },
    // Também depois de um erro: a lista volta a refletir o que a API tem.
    onSettled: atualizarLista,
  });
  const ocupado = registro.isPending || remocao.isPending;

  function mudarNome(novo: string) {
    if (registro.isPending) return;
    setNome(novo);
    setErroLocal(undefined);
    setConfirmacao(undefined);
    registro.reset();
  }

  function abrirFormulario() {
    if (ocupado) return;
    remocao.reset();
    setRemovendoId(undefined);
    setConfirmacao(undefined);
    setAdicionando(true);
  }

  function fecharFormulario() {
    setAdicionando(false);
    setNome('');
    setErroLocal(undefined);
    registro.reset();
  }

  function salvar() {
    if (ocupado) return;
    if (nome.trim() === '') {
      setErroLocal(t.nomeVazio);
      return;
    }
    registro.mutate(nome.trim());
  }

  function pedirRemocao(id: string) {
    if (ocupado) return;
    remocao.reset();
    setConfirmacao(undefined);
    fecharFormulario();
    setRemovendoId(id);
  }

  const diagnosticos = consulta.data;

  return (
    <>
      <Confirmacao>{confirmacao}</Confirmacao>
      {consulta.isPending && <Texto suave>{t.carregando}</Texto>}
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
      {diagnosticos?.length === 0 && !adicionando && (
        <View style={styles.vazio}>
          <Texto style={styles.nome}>{t.vazio.titulo}</Texto>
          <Texto suave>{t.vazio.texto}</Texto>
        </View>
      )}
      {diagnosticos?.map((diagnostico) => (
        <BlocoAnimado key={diagnostico.id}>
          <ItemDiagnostico
            diagnostico={diagnostico}
            confirmando={removendoId === diagnostico.id}
            removendo={remocao.isPending && remocao.variables === diagnostico.id}
            aoPedirRemocao={() => pedirRemocao(diagnostico.id)}
            aoConfirmar={() => remocao.mutate(diagnostico.id)}
            aoCancelar={() => {
              if (!remocao.isPending) setRemovendoId(undefined);
            }}
          />
        </BlocoAnimado>
      ))}
      <Aviso>{remocao.isError && mensagemDeErro(remocao.error)}</Aviso>
      {diagnosticos && !adicionando && (
        <BlocoAnimado key="adicionar">
          <Botao titulo={t.adicionar} onPress={abrirFormulario} />
        </BlocoAnimado>
      )}
      {diagnosticos && adicionando && (
        <BlocoAnimado key="novo" style={styles.cartao}>
          <Texto accessibilityRole="header" style={styles.nome}>
            {t.novoTitulo}
          </Texto>
          <Campo
            rotulo={t.campoNome}
            value={nome}
            onChangeText={mudarNome}
            placeholder={t.exemploNome}
            maxLength={NOME_DIAGNOSTICO_MAXIMO}
            editable={!registro.isPending}
            autoCapitalize="sentences"
            returnKeyType="done"
            onSubmitEditing={salvar}
          />
          <Aviso>{erroLocal ?? (registro.isError ? mensagemDeErro(registro.error) : undefined)}</Aviso>
          <Botao titulo={t.salvar} carregando={registro.isPending} onPress={salvar} />
          <Botao
            titulo={t.cancelar}
            variante="link"
            desabilitado={registro.isPending}
            onPress={fecharFormulario}
          />
        </BlocoAnimado>
      )}
    </>
  );
}

function ItemDiagnostico({
  diagnostico,
  confirmando,
  removendo,
  aoPedirRemocao,
  aoConfirmar,
  aoCancelar,
}: {
  diagnostico: Diagnostico;
  confirmando: boolean;
  removendo: boolean;
  aoPedirRemocao: () => void;
  aoConfirmar: () => void;
  aoCancelar: () => void;
}) {
  if (confirmando) {
    return (
      <View style={styles.cartao}>
        <Texto>{t.avisoRemocao(diagnostico.nome)}</Texto>
        <Botao titulo={t.confirmarRemocao} carregando={removendo} onPress={aoConfirmar} />
        <Botao titulo={t.cancelar} variante="link" desabilitado={removendo} onPress={aoCancelar} />
      </View>
    );
  }
  return (
    <View style={[styles.cartao, styles.linhaItem]}>
      <Texto style={[styles.nome, styles.nomeFlexivel]}>{diagnostico.nome}</Texto>
      <Botao
        titulo={t.remover}
        rotuloAcessivel={t.rotuloRemover(diagnostico.nome)}
        variante="link"
        onPress={aoPedirRemocao}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: {
    gap: espaco.sm,
    padding: espaco.md,
    borderRadius: raio.cartao,
    ...sombra.cartao,
    backgroundColor: papeis.superficie,
  },
  linhaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: espaco.xs,
  },
  vazio: { gap: espaco.xs, paddingVertical: espaco.sm },
  nome: { fontWeight: '700' },
  nomeFlexivel: { flexShrink: 1 },
});
