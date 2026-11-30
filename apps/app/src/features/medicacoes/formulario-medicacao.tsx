import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  NOME_MEDICACAO_MAXIMO,
  USOS_MEDICACAO,
  type CadastroMedicacaoDto,
  type Medicacao,
  type UsoMedicacao,
} from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { Aviso, Botao, Campo, SeletorOpcao } from '@/ui/componentes';

import { chaveMedicacoes } from './consulta';

const t = textos.medicacoes;
const opcoesUso = USOS_MEDICACAO.map((uso) => ({ valor: uso, rotulo: t.usos[uso] }));

/** HU30. Cadastra uma medicação nova ou, com `medicacao`, altera essa mesma. */
export function FormularioMedicacao({
  medicacao,
  aoConcluir,
  aoCancelar,
}: {
  medicacao?: Medicacao;
  aoConcluir: (salva: Medicacao) => void;
  aoCancelar: () => void;
}) {
  const queryClient = useQueryClient();
  const [nome, setNome] = useState(medicacao?.nome ?? '');
  const [uso, setUso] = useState<UsoMedicacao | undefined>(medicacao?.uso);
  const [erroLocal, setErroLocal] = useState<string>();
  const salvamento = useMutation({
    mutationFn: (dados: CadastroMedicacaoDto) =>
      medicacao ? api.alterarMedicacao(medicacao.id, dados) : api.cadastrarMedicacao(dados),
    onSuccess: async (salva) => {
      await queryClient.invalidateQueries({ queryKey: chaveMedicacoes });
      aoConcluir(salva);
    },
  });

  function salvar() {
    if (salvamento.isPending) return;
    if (nome.trim() === '') {
      setErroLocal(t.nomeVazio);
      return;
    }
    if (!uso) {
      setErroLocal(t.usoVazio);
      return;
    }
    setErroLocal(undefined);
    salvamento.mutate({ nome: nome.trim(), uso });
  }

  // Corrigir qualquer campo apaga o aviso anterior.
  const editando =
    <T,>(definir: (valor: T) => void) =>
    (valor: T) => {
      if (salvamento.isPending) return;
      definir(valor);
      setErroLocal(undefined);
      salvamento.reset();
    };

  return (
    <>
      <Campo
        rotulo={t.campoNome}
        value={nome}
        onChangeText={editando(setNome)}
        placeholder={t.exemploNome}
        maxLength={NOME_MEDICACAO_MAXIMO}
        editable={!salvamento.isPending}
        autoCapitalize="sentences"
        autoCorrect={false}
        returnKeyType="done"
      />
      <SeletorOpcao
        rotulo={t.campoUso}
        opcoes={opcoesUso}
        valor={uso}
        aoMudar={editando(setUso)}
        desabilitado={salvamento.isPending}
      />
      <Aviso>{erroLocal ?? (salvamento.isError ? mensagemDeErro(salvamento.error) : undefined)}</Aviso>
      <Botao
        titulo={medicacao ? t.salvarAlteracao : t.salvarNova}
        carregando={salvamento.isPending}
        onPress={salvar}
      />
      <Botao
        titulo={t.cancelar}
        variante="link"
        desabilitado={salvamento.isPending}
        onPress={aoCancelar}
      />
    </>
  );
}
