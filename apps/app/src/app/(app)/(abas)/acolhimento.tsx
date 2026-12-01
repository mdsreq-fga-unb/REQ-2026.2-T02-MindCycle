import { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, Ellipse } from 'react-native-svg';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { useSugestoesAcolhimento } from '@/features/acolhimento/consulta';
import { SecaoFavoritas, useFavoritas } from '@/features/acolhimento/favoritas';
import { PRATICAS_COM_GUIA } from '@/features/acolhimento/guia-pratica';
import { ListaSugestoes } from '@/features/acolhimento/lista-sugestoes';
import { useCorDaFaseHoje } from '@/features/ciclo/cor-da-fase';
import { useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Aviso, Botao, Tela, Texto, Titulo } from '@/ui/componentes';
import { useAtualizarTela } from '@/ui/atualizar-tela';
import { cores, espaco } from '@/ui/tema';
import { PRATICAS_ACOLHIMENTO } from '@mindcycle/shared';

// Para a apresentação: fixa 3 das práticas com guia em vez do sorteio diário
// de SUGESTOES_POR_DIA. Reverter para o sorteio normal depois.
const IDS_APRESENTACAO = new Set(['respiracao_478', 'scan_corporal', 'relaxamento_progressivo']);
const sugestoesApresentacao = PRATICAS_ACOLHIMENTO.filter(
  (p) => IDS_APRESENTACAO.has(p.id) && PRATICAS_COM_GUIA.has(p.id as Parameters<typeof PRATICAS_COM_GUIA.has>[0]),
).map(({ id, duracaoMinutos }) => ({ id, duracaoMinutos }));

// Flor com quatro pétalas em rose, coral e lilac — representa o cuidado com si.
function IlustracaoAcolhimento() {
  const [respiro] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(respiro, { toValue: 1.04, duration: 2800, useNativeDriver: true }),
        Animated.timing(respiro, { toValue: 1,    duration: 2800, useNativeDriver: true }),
      ]),
    ).start();
  }, [respiro]);

  return (
    <Animated.View style={{ transform: [{ scale: respiro }] }}>
      <Svg width="100%" height={90} viewBox="0 0 320 90">
        {/* fundo suave */}
        <Circle cx="160" cy="45" r="42" fill={cores.blush} />
        <Circle cx="135" cy="38" r="26" fill={cores.rose}  opacity={0.10} />
        <Circle cx="185" cy="38" r="26" fill={cores.coral} opacity={0.10} />

        {/* flor central — 4 pétalas rotacionadas */}
        <Ellipse cx="160" cy="45" rx="20" ry="9"  fill={cores.rose}  opacity={0.60} />
        <Ellipse cx="160" cy="45" rx="9"  ry="20" fill={cores.coral} opacity={0.60} />
        <Ellipse cx="160" cy="45" rx="20" ry="9"  fill={cores.lilac} opacity={0.50} transform="rotate(45, 160, 45)" />
        <Ellipse cx="160" cy="45" rx="20" ry="9"  fill={cores.lilac} opacity={0.50} transform="rotate(-45, 160, 45)" />
        <Circle  cx="160" cy="45" r="6"           fill={cores.plum}  opacity={0.35} />

        {/* pontinhos dispersos */}
        <Circle cx="38"  cy="22" r="5"   fill={cores.rose}  opacity={0.65} />
        <Circle cx="282" cy="20" r="5"   fill={cores.coral} opacity={0.65} />
        <Circle cx="32"  cy="65" r="3.5" fill={cores.lilac} opacity={0.60} />
        <Circle cx="288" cy="68" r="4"   fill={cores.rose}  opacity={0.55} />
        <Circle cx="70"  cy="10" r="3"   fill={cores.coral} opacity={0.50} />
        <Circle cx="250" cy="12" r="3"   fill={cores.lilac} opacity={0.55} />
        <Circle cx="160" cy="8"  r="3.5" fill={cores.coral} opacity={0.40} />
        <Circle cx="160" cy="82" r="2.5" fill={cores.rose}  opacity={0.35} />

        {/* florinhas laterais */}
        <Ellipse cx="58"  cy="72" rx="4.5" ry="2.2" fill={cores.rose}  opacity={0.60} />
        <Ellipse cx="58"  cy="72" rx="2.2" ry="4.5" fill={cores.rose}  opacity={0.60} />
        <Ellipse cx="262" cy="72" rx="4.5" ry="2.2" fill={cores.coral} opacity={0.60} />
        <Ellipse cx="262" cy="72" rx="2.2" ry="4.5" fill={cores.coral} opacity={0.60} />
      </Svg>
    </Animated.View>
  );
}

// HU21: as sugestões do dia. HU33: favoritas. HU24: registrar práticas.
export default function Acolhimento() {
  const corDaFase = useCorDaFaseHoje();
  const atualizar = useAtualizarTela();
  const sugestoes = useSugestoesAcolhimento();
  const favoritas = useFavoritas();
  const { conta } = useSessao();
  const t = textos.acolhimento.sugestoes;

  return (
    <Tela naAba aoAtualizar={atualizar} fundo="mare" corDaFase={corDaFase}>
      <Titulo>{textos.acolhimento.titulo}</Titulo>
      <Texto suave>{t.convite}</Texto>

      <IlustracaoAcolhimento />

      {sugestoes.isPending && <Texto suave>{t.carregando}</Texto>}
      {sugestoes.isError && (
        <View style={{ gap: espaco.sm }}>
          <Aviso>{mensagemDeErro(sugestoes.error)}</Aviso>
          <Botao
            titulo={textos.conexao.tentarDeNovo}
            variante="link"
            onPress={() => void sugestoes.refetch()}
          />
        </View>
      )}
      {sugestoes.data && conta && (
        <>
          <ListaSugestoes
            sugestoes={sugestoesApresentacao}
            controle={favoritas.controle}
            hoje={conta.hoje}
          />
          <Texto suave>{t.rodape}</Texto>
        </>
      )}

      <SecaoFavoritas favoritas={favoritas} />
    </Tela>
  );
}
