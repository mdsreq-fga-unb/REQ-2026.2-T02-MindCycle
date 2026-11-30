import { useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import type { PreferenciasNotificacaoDto } from '@mindcycle/shared';

import { textos } from '@/textos';
import { Aviso, Botao, Interruptor, Texto, TituloSecao } from '@/ui/componentes';
import { Cartao } from '@/ui/cartao';
import { espaco } from '@/ui/tema';

import { agendadorDoAparelho, type EstadoPermissao } from './agendador';
import {
  avisarEmDev,
  useAtualizarPreferenciasNotificacao,
  usePreferenciasNotificacao,
} from './consulta';

const t = textos.notificacoes;

// HU29: na aba Conta, ligar, desligar e escolher se o ciclo aparece nos avisos.
export function SecaoNotificacoes() {
  const preferencias = usePreferenciasNotificacao();
  const atualizacao = useAtualizarPreferenciasNotificacao();
  const permissao = usePermissaoDoAparelho();
  const [pedindoPermissao, setPedindoPermissao] = useState(false);

  if (!preferencias.data) {
    return null;
  }
  const atuais: PreferenciasNotificacaoDto = {
    ativas: preferencias.data.ativas,
    detalhesDoCiclo: preferencias.data.detalhesDoCiclo,
  };
  const faltaPermissao = atuais.ativas && permissao.estado !== null &&
    permissao.estado !== 'concedida';
  const bloqueada = permissao.estado === 'bloqueada';
  const ocupada = atualizacao.isPending || pedindoPermissao;

  async function pedirPermissao(): Promise<EstadoPermissao | null> {
    setPedindoPermissao(true);
    try {
      const estado = await agendadorDoAparelho.pedirPermissao();
      permissao.atualizar(estado);
      return estado;
    } catch (erro) {
      avisarEmDev(erro);
      return null;
    } finally {
      setPedindoPermissao(false);
    }
  }

  // A pessoa pediu para permitir. Se o sistema não mostra mais o diálogo, o único
  // caminho são as configurações: abre direto, em vez de um toque sem efeito.
  async function tentarPermitir() {
    if ((await pedirPermissao()) === 'bloqueada') {
      await Linking.openSettings().catch(avisarEmDev);
    }
  }

  async function mudarAtivas(ativas: boolean) {
    if (ocupada) {
      return;
    }
    if (ativas) {
      await pedirPermissao();
    }
    atualizacao.mutate({ ...atuais, ativas });
  }

  function mudarDetalhes(detalhesDoCiclo: boolean) {
    if (!ocupada) {
      atualizacao.mutate({ ...atuais, detalhesDoCiclo });
    }
  }

  return (
    <View style={{ gap: espaco.sm }}>
      <TituloSecao>{t.titulo}</TituloSecao>
      <Texto suave>{t.intro}</Texto>
      <Cartao>
      <Interruptor
        rotulo={t.ativas}
        valor={atuais.ativas}
        aoMudar={mudarAtivas}
        desabilitado={ocupada}
      />
      {faltaPermissao && (
        <>
          <Texto>{bloqueada ? t.bloqueadas : t.permissaoPendente}</Texto>
          {!bloqueada && (
            <Botao
              titulo={t.tentarPermissao}
              variante="secundario"
              desabilitado={ocupada}
              onPress={() => void tentarPermitir()}
            />
          )}
          <Botao
            titulo={t.abrirConfiguracoes}
            variante="secundario"
            onPress={() => void Linking.openSettings().catch(avisarEmDev)}
          />
        </>
      )}
      <Interruptor
        rotulo={t.detalhes}
        valor={atuais.detalhesDoCiclo}
        aoMudar={mudarDetalhes}
        desabilitado={ocupada}
      />
      <Texto suave>{t.detalhesExplicacao}</Texto>
      </Cartao>
      <Aviso>{atualizacao.isError && t.erro}</Aviso>
    </View>
  );
}

/** Lê a permissão ao abrir e a cada volta ao app: ela pode mudar nas configurações. */
function usePermissaoDoAparelho() {
  const [estado, setEstado] = useState<EstadoPermissao | null>(null);
  useEffect(() => {
    const ler = () => {
      agendadorDoAparelho
        .permissao()
        .then(setEstado)
        .catch(avisarEmDev);
    };
    ler();
    const ouvinte = AppState.addEventListener('change', (novo) => {
      if (novo === 'active') {
        ler();
      }
    });
    return () => ouvinte.remove();
  }, []);
  return { estado, atualizar: setEstado };
}
