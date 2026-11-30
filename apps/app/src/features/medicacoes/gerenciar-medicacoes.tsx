import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Medicacao } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { Aviso, Botao, Confirmacao, Texto } from '@/ui/componentes';
import { cores, espaco, papeis, raio, sombra } from '@/ui/tema';

import { BlocoAnimado } from '@/ui/bloco-animado';

import { chaveMedicacoes, useMedicacoes } from './consulta';
import { FormularioMedicacao } from './formulario-medicacao';

const t = textos.medicacoes;

// Uma ação por vez: abrir outra fecha a anterior.
type Acao = { tipo: 'nova' } | { tipo: 'alterar'; id: string } | { tipo: 'excluir'; id: string };

/** HU30. A lista de medicações, com cadastro, alteração e exclusão no mesmo lugar. */
export function GerenciarMedicacoes() {
  const consulta = useMedicacoes();
  const queryClient = useQueryClient();
  const [acao, setAcao] = useState<Acao>();
  const [confirmacao, setConfirmacao] = useState<string>();
  const exclusao = useMutation({
    mutationFn: (id: string) => api.excluirMedicacao(id),
    onSuccess: () => {
      setAcao(undefined);
      setConfirmacao(t.excluida);
    },
    // Também depois de um erro: a lista volta a refletir o que a API tem.
    onSettled: () => queryClient.invalidateQueries({ queryKey: chaveMedicacoes }),
  });

  function abrir(nova: Acao) {
    if (exclusao.isPending) return;
    exclusao.reset();
    setConfirmacao(undefined);
    setAcao(nova);
  }

  function concluir(mensagem: string) {
    setAcao(undefined);
    setConfirmacao(mensagem);
  }

  const medicacoes = consulta.data;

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
      {medicacoes?.length === 0 && acao?.tipo !== 'nova' && (
        <View style={styles.vazio}>
          <Texto style={styles.nome}>{t.vazio.titulo}</Texto>
          <Texto suave>{t.vazio.texto}</Texto>
        </View>
      )}
      {medicacoes?.map((medicacao) => (
        <BlocoAnimado key={medicacao.id}>
          {acao?.tipo === 'alterar' && acao.id === medicacao.id ? (
            <View style={styles.cartao}>
              <FormularioMedicacao
                medicacao={medicacao}
                aoCancelar={() => setAcao(undefined)}
                aoConcluir={() => concluir(t.alterada)}
              />
            </View>
          ) : (
            <ItemMedicacao
              medicacao={medicacao}
              confirmandoExclusao={acao?.tipo === 'excluir' && acao.id === medicacao.id}
              excluindo={exclusao.isPending && exclusao.variables === medicacao.id}
              aoAlterar={() => abrir({ tipo: 'alterar', id: medicacao.id })}
              aoPedirExclusao={() => abrir({ tipo: 'excluir', id: medicacao.id })}
              aoConfirmarExclusao={() => exclusao.mutate(medicacao.id)}
              aoCancelarExclusao={() => {
                if (!exclusao.isPending) setAcao(undefined);
              }}
            />
          )}
        </BlocoAnimado>
      ))}
      <Aviso>{exclusao.isError && mensagemDeErro(exclusao.error)}</Aviso>
      {acao?.tipo === 'nova' ? (
        <BlocoAnimado key="nova" style={styles.cartao}>
          <Texto accessibilityRole="header" style={styles.nome}>
            {t.novaTitulo}
          </Texto>
          <FormularioMedicacao
            aoCancelar={() => setAcao(undefined)}
            aoConcluir={() => concluir(t.cadastrada)}
          />
        </BlocoAnimado>
      ) : (
        medicacoes && (
          <BlocoAnimado key="adicionar">
            <Botao titulo={t.adicionar} onPress={() => abrir({ tipo: 'nova' })} />
          </BlocoAnimado>
        )
      )}
    </>
  );
}

function ItemMedicacao({
  medicacao,
  confirmandoExclusao,
  excluindo,
  aoAlterar,
  aoPedirExclusao,
  aoConfirmarExclusao,
  aoCancelarExclusao,
}: {
  medicacao: Medicacao;
  confirmandoExclusao: boolean;
  excluindo: boolean;
  aoAlterar: () => void;
  aoPedirExclusao: () => void;
  aoConfirmarExclusao: () => void;
  aoCancelarExclusao: () => void;
}) {
  return (
    <View style={styles.cartao}>
      <View style={styles.cabecalho}>
        <Texto style={[styles.nome, styles.nomeFlexivel]}>{medicacao.nome}</Texto>
        <View style={styles.etiqueta}>
          <Text style={styles.etiquetaTexto}>{t.usoNaLista[medicacao.uso]}</Text>
        </View>
      </View>
      {confirmandoExclusao ? (
        <>
          <Texto>{t.avisoExclusao(medicacao.nome)}</Texto>
          <Botao titulo={t.confirmarExclusao} carregando={excluindo} onPress={aoConfirmarExclusao} />
          <Botao
            titulo={t.cancelar}
            variante="link"
            desabilitado={excluindo}
            onPress={aoCancelarExclusao}
          />
        </>
      ) : (
        <View style={styles.acoes}>
          <Botao
            titulo={t.alterar}
            rotuloAcessivel={t.rotuloAlterar(medicacao.nome)}
            variante="link"
            onPress={aoAlterar}
          />
          <Botao
            titulo={t.excluir}
            rotuloAcessivel={t.rotuloExcluir(medicacao.nome)}
            variante="link"
            onPress={aoPedirExclusao}
          />
        </View>
      )}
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
  vazio: { gap: espaco.xs, paddingVertical: espaco.sm },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, flexWrap: 'wrap' },
  nome: { fontWeight: '700' },
  // O nome quebra linha antes de empurrar a etiqueta para fora do cartão.
  nomeFlexivel: { flexShrink: 1 },
  etiqueta: {
    paddingHorizontal: espaco.sm,
    paddingVertical: 2,
    borderRadius: raio.botao,
    backgroundColor: cores.blush,
  },
  etiquetaTexto: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: cores.ink },
  acoes: { flexDirection: 'row', gap: espaco.lg },
});
