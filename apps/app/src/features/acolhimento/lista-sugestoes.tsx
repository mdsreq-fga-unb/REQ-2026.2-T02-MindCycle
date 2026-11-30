import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { AtividadeAcolhimento, PraticaAcolhimento, SugestaoAcolhimento } from '@mindcycle/shared';
import { PRATICAS_ACOLHIMENTO, lerDataBr, mascararDataBr } from '@mindcycle/shared';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { Aviso, Botao, Campo, Texto } from '@/ui/componentes';
import { cores, espaco, raio } from '@/ui/tema';

import { useAtividadesDoDia, useRegistrarAtividade, useRemoverAtividade } from './consulta';
import { GuiaPratica, PRATICAS_COM_GUIA } from './guia-pratica';

const t = textos.acolhimento.sugestoes;
const tf = textos.acolhimento.favoritas;

/**
 * HU33: o que a lista precisa para cada cartão poder ser guardado como favorito.
 * Sem isso (as favoritas ainda carregando, por exemplo), o cartão não mostra a
 * opção, para nunca exibir como desmarcada uma prática que já é favorita.
 */
export interface ControleFavoritas {
  favoritas: ReadonlySet<PraticaAcolhimento>;
  aoAlternar: (pratica: PraticaAcolhimento, marcar: boolean) => void;
}

// Coração do Material Symbols ("favorite"), em caixa de 24.
const CORACAO =
  'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';
const TAMANHO_CORACAO = 28;

/**
 * HU33: o coração que guarda a prática como favorita. Vazado quando não é,
 * cheio na cor de destaque quando é: o estado muda o desenho, não só a cor.
 * Sem texto na tela, o leitor de tela recebe o que o toque faz e o estado
 * "selecionado" (RNF10). As duas cores passam de 3:1 sobre branco (RNF11):
 * plum 5,42 e roseDeep 3,80.
 */
function BotaoFavorita({
  nome,
  favorita,
  onPress,
}: {
  nome: string;
  favorita: boolean;
  onPress: () => void;
}) {
  const cor = favorita ? cores.roseDeep : cores.plum;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={favorita ? tf.tirar(nome) : tf.guardar(nome)}
      accessibilityState={{ selected: favorita }}
      onPress={onPress}
      style={({ pressed }) => [styles.coracao, pressed && styles.pressionado]}>
      <Svg
        testID={favorita ? 'coracao-cheio' : 'coracao-vazado'}
        width={TAMANHO_CORACAO}
        height={TAMANHO_CORACAO}
        viewBox="0 0 24 24">
        <Path
          d={CORACAO}
          fill={favorita ? cor : 'none'}
          stroke={cor}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}

/**
 * HU21: uma prática de acolhimento. O cartão mostra a prática e quanto tempo
 * ela leva — o "breve" do RF21 fica à vista, não só no contrato da API.
 */
export function CartaoPratica({
  pratica,
  controle,
}: {
  pratica: SugestaoAcolhimento;
  controle?: ControleFavoritas;
}) {
  const nome = t.nomes[pratica.id];
  const favorita = controle?.favoritas.has(pratica.id) ?? false;
  return (
    <View style={styles.cartao}>
      <View accessible accessibilityLabel={t.rotuloAcessivel(nome, pratica.duracaoMinutos)} style={styles.conteudo}>
        <View style={styles.cabecalho}>
          <Texto style={styles.nome}>{nome}</Texto>
          <Texto suave>{t.duracao(pratica.duracaoMinutos)}</Texto>
        </View>
        <Texto suave>{t.comoFazer[pratica.id]}</Texto>
      </View>
      {controle && (
        <BotaoFavorita
          nome={nome}
          favorita={favorita}
          onPress={() => controle.aoAlternar(pratica.id, !favorita)}
        />
      )}
    </View>
  );
}

const ta = textos.acolhimento.atividades;

// ── Cartão de uma sugestão do dia (HU21 + HU24 + HU33) ───────────────────────

function CartaoSugestao({
  sugestao,
  hoje,
  atividadesHoje,
  controle,
}: {
  sugestao: SugestaoAcolhimento;
  hoje?: string;
  atividadesHoje: AtividadeAcolhimento[];
  controle?: ControleFavoritas;
}) {
  const nome = t.nomes[sugestao.id];
  const registradas = atividadesHoje.filter((a) => a.pratica === sugestao.id);
  const contagem = registradas.length;
  const favorita = controle?.favoritas.has(sugestao.id) ?? false;

  const registrar = useRegistrarAtividade();
  const remover = useRemoverAtividade();
  const ocupada = registrar.isPending || remover.isPending;
  const temGuia = PRATICAS_COM_GUIA.has(sugestao.id as Parameters<typeof PRATICAS_COM_GUIA.has>[0]);
  const [guiaAberto, setGuiaAberto] = useState(false);

  function aoRegistrar() {
    if (!hoje) return;
    registrar.mutate(
      { pratica: sugestao.id, dataLocal: hoje },
      { onSuccess: () => AccessibilityInfo.announceForAccessibility(ta.registrada(nome)) },
    );
  }

  function aoDesfazer() {
    const ultimo = registradas.at(-1);
    if (!ultimo) return;
    remover.mutate(ultimo.id, {
      onSuccess: () => AccessibilityInfo.announceForAccessibility(ta.desfeita(nome)),
    });
  }

  function aoConcluirGuia() {
    setGuiaAberto(false);
    if (hoje) {
      registrar.mutate(
        { pratica: sugestao.id, dataLocal: hoje },
        { onSuccess: () => AccessibilityInfo.announceForAccessibility(ta.registrada(nome)) },
      );
    }
  }

  return (
    <View style={styles.cartao}>
      <View accessible accessibilityLabel={t.rotuloAcessivel(nome, sugestao.duracaoMinutos)} style={styles.conteudo}>
        <View style={styles.cabecalho}>
          <Texto style={styles.nome}>{nome}</Texto>
          <Texto suave>{t.duracao(sugestao.duracaoMinutos)}</Texto>
        </View>
        <Texto suave>{t.comoFazer[sugestao.id]}</Texto>
        {hoje && (
          <>
            <View style={styles.acoes}>
              {temGuia ? (
                <Botao
                  titulo={ta.iniciar}
                  rotuloAcessivel={ta.rotuloIniciar(nome)}
                  variante="secundario"
                  desabilitado={ocupada}
                  onPress={() => setGuiaAberto(true)}
                />
              ) : (
                <Botao
                  titulo={ta.registrar}
                  rotuloAcessivel={ta.rotuloRegistrar(nome)}
                  variante="secundario"
                  carregando={registrar.isPending}
                  desabilitado={ocupada}
                  onPress={aoRegistrar}
                />
              )}
              {contagem > 0 && (
                <Botao
                  titulo={ta.desfazer(contagem)}
                  rotuloAcessivel={ta.rotuloDesfazer(nome)}
                  variante="link"
                  carregando={remover.isPending}
                  desabilitado={ocupada}
                  onPress={aoDesfazer}
                />
              )}
            </View>
            {registrar.isError && <Aviso>{mensagemDeErro(registrar.error)}</Aviso>}
            {remover.isError && <Aviso>{mensagemDeErro(remover.error)}</Aviso>}
            {temGuia && (
              <GuiaPratica
                pratica={sugestao.id}
                visivel={guiaAberto}
                onConcluir={aoConcluirGuia}
                onFechar={() => setGuiaAberto(false)}
              />
            )}
          </>
        )}
      </View>
      {controle && (
        <BotaoFavorita
          nome={nome}
          favorita={favorita}
          onPress={() => controle.aoAlternar(sugestao.id, !favorita)}
        />
      )}
    </View>
  );
}

// ── Formulário para registrar qualquer prática (incluindo dias passados) ──────

function FormularioOutraAtividade({ hoje, aoFechar }: { hoje: string; aoFechar: () => void }) {
  const entradaY       = useRef(new Animated.Value(16)).current;
  const entradaOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(entradaY,       { toValue: 0, duration: 260, useNativeDriver: true }),
      Animated.timing(entradaOpacity, { toValue: 1, duration: 260, useNativeDriver: true }),
    ]).start();
  }, [entradaY, entradaOpacity]);

  const [praticaSelecionada, setPraticaSelecionada] = useState<PraticaAcolhimento | null>(null);
  const [textoData, setTextoData] = useState('');
  const [erroData, setErroData] = useState<string>();
  const registrar = useRegistrarAtividade();

  function aoSalvar() {
    if (!praticaSelecionada) return;
    const dataLocal = lerDataBr(textoData);
    if (!dataLocal) { setErroData(ta.dataInvalida); return; }
    if (dataLocal > hoje) { setErroData(ta.dataFutura); return; }
    setErroData(undefined);
    registrar.mutate({ pratica: praticaSelecionada, dataLocal }, { onSuccess: aoFechar });
  }

  return (
    <Animated.View
      style={[
        styles.formulario,
        { transform: [{ translateY: entradaY }], opacity: entradaOpacity },
      ]}
    >
      <Texto style={styles.titulo}>{ta.selecionarPratica}</Texto>
      <View style={styles.gradeParaticas}>
        {PRATICAS_ACOLHIMENTO.map((p) => {
          const marcada = praticaSelecionada === p.id;
          return (
            <Botao key={p.id} titulo={t.nomes[p.id]} variante={marcada ? 'primario' : 'secundario'} onPress={() => setPraticaSelecionada(p.id)} />
          );
        })}
      </View>
      <Campo
        rotulo={ta.selecionarData}
        placeholder={ta.formatoData}
        value={textoData}
        onChangeText={(v) => { setTextoData(mascararDataBr(v)); setErroData(undefined); }}
        keyboardType="numeric"
        maxLength={10}
      />
      {erroData && <Aviso>{erroData}</Aviso>}
      {registrar.isError && <Aviso>{mensagemDeErro(registrar.error)}</Aviso>}
      <Botao titulo={ta.salvar} carregando={registrar.isPending} desabilitado={!praticaSelecionada || textoData.length < 10} onPress={aoSalvar} />
      <Botao titulo={ta.cancelar} variante="link" onPress={aoFechar} />
    </Animated.View>
  );
}

// ── Componente principal exportado ────────────────────────────────────────────

export function ListaSugestoes({
  sugestoes,
  controle,
  hoje,
}: {
  sugestoes: SugestaoAcolhimento[];
  controle?: ControleFavoritas;
  hoje?: string;
}) {
  const [abrindoOutra, setAbrindoOutra] = useState(false);
  const atividadesHoje = useAtividadesDoDia();

  if (sugestoes.length === 0) {
    return <Texto suave>{t.vazio}</Texto>;
  }

  return (
    <View style={styles.lista}>
      {sugestoes.map((sugestao) => (
        <CartaoSugestao
          key={sugestao.id}
          sugestao={sugestao}
          hoje={hoje}
          atividadesHoje={atividadesHoje.data ?? []}
          controle={controle}
        />
      ))}

      {hoje && (
        abrindoOutra ? (
          <FormularioOutraAtividade hoje={hoje} aoFechar={() => setAbrindoOutra(false)} />
        ) : (
          <Botao titulo={ta.outraAtividade} variante="link" onPress={() => setAbrindoOutra(true)} />
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  lista: { gap: espaco.sm },
  // O coração fica no canto de cima, à direita do texto, que quebra linha ao
  // lado dele na fonte ampliada.
  cartao: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: espaco.md,
    gap: espaco.sm,
    borderRadius: raio.campo,
    backgroundColor: cores.white,
    borderWidth: 1,
    borderColor: cores.blush,
  },
  conteudo: { flex: 1, gap: espaco.xs },
  cabecalho: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: espaco.sm,
  },
  nome: { fontWeight: '700' },
  coracao: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -espaco.sm,
    marginRight: -espaco.sm,
    borderRadius: raio.botao,
  },
  pressionado: { opacity: 0.6 },
  acoes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    marginTop: espaco.xs,
  },
  formulario: {
    gap: espaco.sm,
    padding: espaco.md,
    borderRadius: raio.campo,
    backgroundColor: cores.blush,
    borderWidth: 1,
    borderColor: cores.lilac,
  },
  titulo: { fontWeight: '700' },
  gradeParaticas: { gap: espaco.xs },
});
