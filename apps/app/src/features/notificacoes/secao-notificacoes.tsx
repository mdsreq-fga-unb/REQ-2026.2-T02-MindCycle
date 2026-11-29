import { useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import type { PreferenciasNotificacaoDto } from '@mindcycle/shared';

import { textos } from '@/textos';
import { Aviso, Botao, Interruptor, Texto, Titulo } from '@/ui/componentes';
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
  const ocupada = atualizacao.isPending || pedindoPermissao;

  async function pedirPermissao() {
    setPedindoPermissao(true);
    try {
      permissao.atualizar(await agendadorDoAparelho.pedirPermissao());
    } catch (erro) {
      avisarEmDev(erro);
    } finally {
      setPedindoPermissao(false);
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
      <Titulo>{t.titulo}</Titulo>
      <Texto suave>{t.intro}</Texto>
      <Interruptor
        rotulo={t.ativas}
        valor={atuais.ativas}
        aoMudar={mudarAtivas}
        desabilitado={ocupada}
      />
      {faltaPermissao && (
        <>
          <Texto>{permissao.estado === 'negada' ? t.bloqueadas : t.permissaoPendente}</Texto>
          <Botao
            titulo={t.tentarPermissao}
            variante="secundario"
            desabilitado={ocupada}
            onPress={() => void pedirPermissao()}
          />
          <Botao
            titulo={t.abrirConfiguracoes}
            variante="secundario"
            onPress={() => void Linking.openSettings()}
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
