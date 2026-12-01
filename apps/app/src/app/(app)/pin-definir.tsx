import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import {
  CodigoErro,
  TIPOS_PIN,
  type DefinicaoPinDto,
  type Pin,
  type TipoPin,
} from '@mindcycle/shared';

import { ErroApi } from '@/api/cliente';
import { api } from '@/api/endpoints';
import { mensagemDeErroDeSenha } from '@/features/conta/erro-de-senha';
import { OpcaoTipoPin } from '@/features/conta/opcao-tipo-pin';
import { useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Aviso, Botao, Campo, Tela, Texto, Titulo } from '@/ui/componentes';
import { duracoes, useMovimentoReduzido } from '@/ui/movimento';
import type { RetornoPin } from '@/ui/pin-comum';
import { PinEntrada } from '@/ui/pin-entrada';
import { espaco } from '@/ui/tema';

type Etapa = 'tipo' | 'senha' | 'pin' | 'confirmacao';

// HU11: definir ou trocar o PIN e o tipo dele. Pede o tipo, a senha, o PIN e o
// mesmo PIN de novo. A senha é conferida logo na etapa dela, para ninguém
// escolher um PIN à toa com a senha errada, e de novo ao salvar. O tipo vem antes
// porque é a escolha que muda o resto da tela, e a senha só pesa quando a
// usuária já sabe o que vai fazer.
export default function DefinirPin() {
  const { conta, destravar } = useSessao();
  const queryClient = useQueryClient();
  const [etapa, setEtapa] = useState<Etapa>('tipo');
  // Ao trocar, o tipo atual já vem marcado.
  const [tipo, setTipo] = useState<TipoPin | undefined>(conta?.tipoPin ?? undefined);
  const [senha, setSenha] = useState('');
  const [primeiro, setPrimeiro] = useState<Pin>();
  const [aviso, setAviso] = useState<string>();
  const [retorno, setRetorno] = useState<RetornoPin>();
  const reduzido = useMovimentoReduzido();
  const volta = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (volta.current) {
        clearTimeout(volta.current);
      }
    },
    [],
  );

  // Mostra o balanço do erro na flor antes de trocar de etapa; com movimento
  // reduzido, troca na hora.
  function falhar(seguir: () => void) {
    setRetorno({ tipo: 'erro', chave: Date.now() });
    const trocar = () => {
      // A etapa seguinte nasce sem o erro, para a flor nova não balançar de novo.
      setRetorno(undefined);
      seguir();
    };
    if (reduzido) {
      trocar();
      return;
    }
    volta.current = setTimeout(trocar, duracoes.media);
  }

  const conferirSenha = useMutation({
    mutationFn: api.conferirSenha,
    onSuccess: () => {
      setAviso(undefined);
      setEtapa('pin');
    },
    onError: (e) => setAviso(mensagemDeErroDeSenha(e)),
  });

  function seguirDaSenha() {
    if (senha && !conferirSenha.isPending) {
      conferirSenha.mutate(senha);
    }
  }

  const salvar = useMutation({
    mutationFn: api.definirPin,
    onSuccess: () => setRetorno({ tipo: 'acerto', chave: Date.now() }),
    onError: (e) => {
      falhar(() => {
        setAviso(mensagemDeErroDeSenha(e));
        setPrimeiro(undefined);
        // Senha errada volta para a senha; qualquer outra falha, para o PIN.
        setEtapa(
          e instanceof ErroApi && e.codigo === CodigoErro.CredenciaisInvalidas
            ? 'senha'
            : 'pin',
        );
      });
    },
  });

  // Depois da animação de acerto: a sessão atual já provou quem é, e sem o
  // destravar a conta com PIN novo travaria o app na hora.
  async function concluir() {
    destravar();
    await queryClient.invalidateQueries({ queryKey: ['conta'] });
    router.back();
  }

  function escolher(pin: Pin) {
    setPrimeiro(pin);
    setAviso(undefined);
    setEtapa('confirmacao');
  }

  function confirmar(pin: Pin) {
    if (!tipo || !primeiro || primeiro.some((valor, i) => valor !== pin[i])) {
      falhar(() => {
        setPrimeiro(undefined);
        setAviso(textos.pin.definir.diferente);
        setEtapa('pin');
      });
      return;
    }
    // O servidor valida a faixa do tipo; aqui o tipo e o PIN vêm do mesmo componente.
    salvar.mutate({ tipo, pin, senha } as DefinicaoPinDto);
  }

  const titulo = conta?.tipoPin
    ? textos.pin.definir.tituloTroca
    : textos.pin.definir.tituloNovo;

  return (
    <Tela>
      <Titulo>{titulo}</Titulo>
      {etapa === 'tipo' && (
        <>
          <Texto>{textos.pin.definir.tipo}</Texto>
          <Texto suave>{textos.pin.definir.tipoSubtitulo}</Texto>
          <View accessibilityRole="radiogroup" style={{ gap: espaco.sm }}>
            {TIPOS_PIN.map((opcao) => (
              <OpcaoTipoPin
                key={opcao}
                tipo={opcao}
                marcada={tipo === opcao}
                onPress={() => setTipo(opcao)}
              />
            ))}
          </View>
          {tipo && (
            <Botao
              titulo={textos.pin.definir.continuar}
              onPress={() => setEtapa('senha')}
            />
          )}
        </>
      )}
      {etapa === 'senha' && (
        <>
          <Texto suave>{textos.pin.definir.senhaSubtitulo}</Texto>
          <Campo
            rotulo={textos.pin.definir.senha}
            value={senha}
            onChangeText={setSenha}
            secureTextEntry
            autoComplete="current-password"
            onSubmitEditing={seguirDaSenha}
          />
          <Aviso>{aviso}</Aviso>
          <Botao
            titulo={textos.pin.definir.continuar}
            carregando={conferirSenha.isPending}
            onPress={seguirDaSenha}
          />
        </>
      )}
      {etapa === 'pin' && tipo && (
        <>
          <Texto>{textos.pin.definir.escolher}</Texto>
          <Texto suave>{textos.pin.definir.escolherSubtitulo[tipo]}</Texto>
          <PinEntrada tipo={tipo} aoCompletar={escolher} />
          <Aviso>{aviso}</Aviso>
        </>
      )}
      {etapa === 'confirmacao' && tipo && (
        <>
          <Texto>{textos.pin.definir.confirmar}</Texto>
          <Texto suave>{textos.pin.definir.confirmarSubtitulo}</Texto>
          <PinEntrada
            tipo={tipo}
            aoCompletar={confirmar}
            desabilitado={salvar.isPending}
            retorno={retorno}
            aoTerminarAcerto={() => void concluir()}
          />
        </>
      )}
      <Botao
        titulo={textos.pin.definir.cancelar}
        variante="link"
        onPress={() => router.back()}
      />
    </Tela>
  );
}
