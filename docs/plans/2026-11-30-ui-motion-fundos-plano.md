# UI, motion e fundos — plano de implementação

> **Para agentes:** implemente tarefa a tarefa, na ordem. Os passos usam checkbox
> (`- [ ]`). Leia o design inteiro antes de começar.

**Objetivo:** dar ao app os fundos Maré, Céu e Papel e as onze micro-interações
aprovadas, sem perder acessibilidade.

**Arquitetura:** uma base em `src/ui/movimento.ts` (tempos, curvas, molas e o hook de
movimento reduzido) que tudo usa. Os fundos são componentes de `src/ui/fundos/` que a
`Tela` escolhe por uma prop. As micro-interações ficam dentro dos componentes que já
existem, com Reanimated 4 e transições de layout. Duas branches e dois PRs: o PR 2 é
empilhado sobre o PR 1.

**Tecnologia:** Expo SDK 58, React Native 0.88, `react-native-reanimated` 4.7,
`react-native-worklets`, `react-native-gesture-handler` 3.3, `react-native-svg` 15,
`expo-haptics` (entra no PR 2), Jest com `jest-expo` e `@testing-library/react-native`
14 (o `render` é assíncrono).

**Spec:** [`2026-11-30-ui-motion-fundos-design.md`](2026-11-30-ui-motion-fundos-design.md).

## Restrições globais

- Só Android (RNF10). O mínimo é a API 24.
- WCAG 2.1 AA (RNF11): texto ≥ 4,5:1. Nenhum texto passa por cima de decoração.
  Rótulos, papéis, estados e anúncios de acessibilidade continuam idênticos.
- Com "remover animações" ligado (`useReducedMotion` do Reanimated), nada se move e
  nada espera.
- Antes de usar uma API do Expo/RN, leia `https://docs.expo.dev/versions/v58.0.0/`.
  Instale pacotes só com `npx expo install` (dentro de `apps/app`).
- O React Compiler está ligado: não mutar valores no render.
- Textos novos para o usuário vão em `src/textos.ts`. Este pacote não precisa de
  nenhum.
- Comentários e mensagens de commit em português, no estilo do repo
  (`feat(app): …`). **Nenhuma menção a IA nem linha `Co-Authored-By` em commit ou
  PR.**
- No máximo 2 commits por PR.
- Cada tarefa termina verde, rodando da raiz do repositório:
  `npm run typecheck -w @mindcycle/app && npm run lint -w @mindcycle/app && npm test -w @mindcycle/app`.

## Pontos de atenção na revisão

1. **Movimento reduzido ligado**: tudo fica parado e visível, o PIN destrava na hora e
   o contador troca o número na hora. Testes nas tarefas 2 e 5.
2. **Fonte ampliada (escala 2)**: o odômetro e o anel não cortam o texto. O odômetro
   mede a altura pelo `onLayout`, não por um número fixo. Teste na tarefa 4.
3. **Toques rápidos durante uma animação**: as pétalas ignoram toques enquanto a flor
   gira no acerto, e um segundo toque no seletor de nível vale sem travar. Teste na
   tarefa 5.
4. **Leitor de tela**: as decorações (ondas, lua, estrelas, grão, pílula das abas)
   ficam escondidas da acessibilidade. As abas continuam com `tab` e o estado
   `selected`. Testes nas tarefas 2 e 7.
5. **Erro do servidor**: ao concluir uma tarefa com erro, nenhum check é desenhado e o
   aviso aparece como hoje. No puxar para atualizar com falha de rede, a lua para e a
   lista volta. Testes nas tarefas 6 e 8.

---

## PR 1 — Fundação de movimento e fundos

Crie a branch `feat/app-fundos-e-movimento` a partir do commit `ce7beb9` (o HEAD
atual do worktree, igual a `origin/main`).

### Tarefa 1: base de movimento, contraste e Jest

**Arquivos:**
- Criar: `apps/app/src/ui/movimento.ts`
- Criar: `apps/app/src/ui/contraste.ts`
- Teste: `apps/app/src/ui/contraste.spec.ts`
- Modificar: `apps/app/jest.config.js` (só se o Reanimated pedir setup)
- Modificar: `.gitignore` (adicionar `.superpowers/`)

**Interfaces que esta tarefa cria:**
- `duracoes`, um objeto `as const` com `{ toque: 80, curta: 300, odometro: 380, media: 450, entrada: 550, layout: 600, flor: 400, anel: 1100 }`, em ms.
- `curvaSuave`, que é `Easing.bezier(0.22, 1, 0.36, 1)`.
- `molaToque` e `molaSuave`, do tipo `WithSpringConfig`. Valores à escolha, com o
  caráter "leve passagem do ponto" do design.
- `useMovimentoReduzido(): boolean`, que embrulha o `useReducedMotion()` do
  Reanimated.
- Em `contraste.ts`: `razaoDeContraste(texto: string, fundo: string): number` (WCAG
  2.1, hex `#RRGGBB`) e `misturar(fundo: string, cor: string, alfa: number): string`.

- [ ] **Passo 1: escrever o teste que falha** (`contraste.spec.ts`)
  - `razaoDeContraste(cores.inkSoft, cores.ground)` fica entre 5,17 e 5,19, e
    `razaoDeContraste(cores.plum, cores.ground)` entre 4,89 e 4,91. São os valores
    documentados em `tema.ts`.
  - `misturar('#FFFFFF', '#000000', 0.5)` dá `#808080`. Arredondar cada canal com
    `Math.round`.
- [ ] **Passo 2:** `npm test -w @mindcycle/app -- contraste` falha porque o módulo
  não existe.
- [ ] **Passo 3:** implementar `contraste.ts` e `movimento.ts`. Adicionar
  `.superpowers/` ao `.gitignore`.
- [ ] **Passo 4:** confirmar que o Jest carrega o Reanimated. Escrever um teste
  temporário que importa `@/ui/movimento` e renderiza um componente chamando
  `useMovimentoReduzido()`. Se falhar, configurar o setup de testes do Reanimated 4 em
  `jest.config.js`, seguindo a doc do Reanimated 4.7 para Jest. Depois apagar o teste
  temporário.
- [ ] **Passo 5:** a verificação global passa.

### Tarefa 2: fundos Maré, Céu e Papel na `Tela`

**Arquivos:**
- Criar: `apps/app/src/ui/fundos/fundo-mare.tsx`, `fundo-ceu.tsx`, `fundo-papel.tsx`
- Criar: `apps/app/src/features/ciclo/cor-da-fase.ts`
- Modificar: `apps/app/src/ui/componentes.tsx` (`Tela`)
- Modificar as telas:
  - Maré: as 5 abas em `src/app/(app)/(abas)/`.
  - Céu: `src/app/entrar.tsx`, `cadastro.tsx`, `recuperar-acesso.tsx` e `pin.tsx`.
  - Papel: `src/app/termos.tsx` e `src/app/(app)/termos-consultar.tsx`.
- Testes: `apps/app/src/ui/fundos/fundos.spec.tsx` e
  `apps/app/src/features/ciclo/cor-da-fase.spec.ts`

**Interfaces:**
- Usa: `duracoes`, `curvaSuave` e `useMovimentoReduzido` (tarefa 1);
  `razaoDeContraste` (só nos testes).
- Cria:
  - `FundoMare({ cor }: { cor: string })`, com `ALTURA_MARE = 64` exportado e
    `testID="fundo-mare"`.
  - `FundoCeu()`, com `ALTURA_CEU = 140` e `testID="fundo-ceu"`.
  - `FundoPapel()`, com `CORES_PAPEL = ['#FBF1F5', '#F6E7EF'] as const` e
    `testID="fundo-papel"`.
  - Na `Tela`, as props novas `fundo?: 'mare' | 'ceu' | 'papel'` e
    `corDaFase?: string` (só vale para `mare`; o padrão é `cores.rose`).
  - `corDaFase(situacao: SituacaoCiclo | undefined): string` e
    `useCorDaFaseHoje(): string`, que lê `useCiclo().data?.situacao`.

Layout de cada fundo (do design, seção "Contraste vence a opacidade"):
- **Maré**: uma faixa fixa de `ALTURA_MARE` entre o `ScrollView` e a margem inferior.
  Ela fica irmã do `ScrollView`, fora da rolagem. Três ondas em loop de cerca de 26 s,
  34 s e 44 s, uma no sentido contrário, com opacidade de 0.3 a 0.55. A onda do meio
  usa `cor`.
  - A primeira onda é o traço coral `M22 92 C 36 84 46 100 60 92 C 74 84 84 100 98 92`
    do `assets/brand/logo/symbol-mare`, repetido na largura.
  - A segunda é preenchida com `cor`.
  - A terceira é preenchida com `lilac`.
- **Céu**: o primeiro filho do conteúdo rolável, com altura `ALTURA_CEU`. A lua é o
  traçado `M60 20 a30 30 0 1 0 0 60 30 30 0 1 0 0 -60 z M74 14 a27 27 0 1 1 0 54 27 27 0 1 1 0 -54 z`
  (`fill-rule="evenodd"`), em degradê rose→lilac com opacidade cerca de 0.5, cortada
  à direita. Ela flutua (cerca de 12 s, ±8 dp, ±3°). As 8 a 10 estrelas `plum` piscam
  de 0.08 a 0.55, defasadas, em ciclos de cerca de 4 s.
- **Papel**: preenche a tela atrás do `ScrollView`, com um degradê vertical entre as
  `CORES_PAPEL` e um grão de opacidade ≤ 0.04.
- Todo fundo leva `pointerEvents="none"`, `accessibilityElementsHidden` e
  `importantForAccessibility="no-hide-descendants"`.

- [ ] **Passo 1: escrever os testes que falham**
  - `fundos.spec.tsx`:
    - `<Tela fundo="mare">` renderiza `fundo-mare`. O mesmo para `ceu` e `papel`.
    - Sem `fundo`, nenhum dos três aparece.
    - `getByTestId(...)` exige `{ includeHiddenElements: true }`, e
      `queryByTestId` sem essa opção retorna `null`, o que prova que o fundo está
      escondido do leitor de tela.
    - Para as duas `CORES_PAPEL`: `razaoDeContraste(cores.inkSoft, c) >= 4.5` e
      `razaoDeContraste(cores.plum, c) >= 4.5`.
  - `cor-da-fase.spec.ts`:
    - `corDaFase(undefined)` dá `cores.rose`.
    - Para uma situação `{ estimada: false, ... }`, dá `cores.rose`.
    - Para `{ estimada: true, fase: 'folicular', diaDoCiclo: 6, duracao: 28 }`, dá
      `coresFase.folicular`.
    - Para `lutea`, dá `coresFase.lutea`.
- [ ] **Passo 2:** os testes falham.
- [ ] **Passo 3:** implementar os três fundos, as props da `Tela` e `cor-da-fase.ts`.
  Aplicar nas telas listadas: as 5 abas com
  `fundo="mare" corDaFase={useCorDaFaseHoje()}`, as 4 de autenticação com
  `fundo="ceu"` e as 2 de termos com `fundo="papel"`.
  - Com `useMovimentoReduzido()` verdadeiro, nenhum loop começa.
  - Use `withRepeat` sobre `withTiming` com `Easing.linear` nas ondas e
    `Easing.inOut(Easing.sin)` na lua.
- [ ] **Passo 4:** a verificação global passa e os testes existentes continuam
  verdes.
- [ ] **Passo 5: commits do PR 1.**
  1. `docs: design e plano de UI, motion e fundos do app`, com os dois arquivos de
     `docs/plans/2026-11-30-ui-motion-fundos-*.md`.
  2. `feat(app): fundos Maré, Céu e Papel e base de movimento`, com o resto.

---

## PR 2 — Micro-interações

Crie a branch `feat/app-micro-interacoes` a partir de `feat/app-fundos-e-movimento`.
Rode `cd apps/app && npx expo install expo-haptics`.

### Tarefa 3: toque com mola

**Arquivos:**
- Criar: `apps/app/src/ui/pressionavel.tsx`
- Modificar: `apps/app/src/ui/componentes.tsx` (`Botao`, `Chip`, as opções de
  `SeletorNivel` e `PassoContador`) e `apps/app/src/features/ciclo/fases-do-ciclo.tsx`
- Teste: `apps/app/src/ui/pressionavel.spec.tsx`

**Interfaces:**
- Cria `Pressionavel(props: PressableProps & { escalaPressionado?: number; style?: StyleProp<ViewStyle> })`.
  - É um `Pressable` com escala animada: vai a `escalaPressionado` (o padrão é 0.96)
    em `duracoes.toque` no `onPressIn` e volta com `molaToque` no `onPressOut`.
  - Com movimento reduzido, a escala não muda.
  - `style` é um estilo fixo, não uma função. Quem usa passa o estado marcado e o
    desabilitado no `style`.
- Nos componentes que usam `Pressionavel`, sai `styles.pressionado`
  (`opacity: 0.8`). Ele continua só onde ainda houver `Pressable` comum.

- [ ] **Passo 1: escrever o teste que falha.** `Pressionavel` repassa
  `accessibilityRole`, `accessibilityLabel` e `accessibilityState`, chama `onPress`
  com `fireEvent.press`, e não chama `onPress` quando `disabled`.
- [ ] **Passo 2:** o teste falha.
- [ ] **Passo 3:** implementar e trocar o `Pressable` nos componentes listados.
- [ ] **Passo 4:** a verificação global passa. Os specs existentes de formulário,
  check-in, ciclo e tarefas continuam verdes.

### Tarefa 4: seletor deslizante, chip e odômetro

**Arquivos:**
- Modificar: `apps/app/src/ui/componentes.tsx`
- Teste: `apps/app/src/ui/contador.spec.tsx` (já existe; acrescente casos) e
  `apps/app/src/ui/seletor-nivel.spec.tsx` (novo)

**Comportamento (tempos do design, itens 3 a 5):**
- `SeletorNivel`: um indicador absoluto (fundo `rose`, borda `plum` de 3 dp) desliza
  até a opção marcada com `molaSuave`. A largura de cada opção vem do `onLayout`. Sem
  valor, o indicador fica escondido. O texto marcado continua em negrito.
- `Chip`: ao virar `marcado`, faz um pop de escala até 1.08. O `detalhe` abre e fecha
  com `entering`/`exiting` de layout em `duracoes.curta`.
- `Contador`: o valor novo entra por baixo no "+" e por cima no "−", e o antigo sai
  ao contrário, em `duracoes.odometro`. A altura da janela vem do `onLayout` do texto.
  O `Text` com `accessibilityLiveRegion="polite"` mostra sempre o valor atual.

- [ ] **Passo 1: escrever os testes que falham**
  - `seletor-nivel.spec.tsx`: tocar em "Alta" chama `aoMudar(3)`, e a opção fica com
    `accessibilityState.checked === true`. Tocar em "Baixa" logo em seguida chama
    `aoMudar(1)`, o que cobre o ponto de atenção 3.
  - `contador.spec.tsx`:
    - Depois do "+", `getByText(formatar(29))` existe.
    - Com `maxFontSizeMultiplier` ausente e o mock de `PixelRatio.getFontScale`
      retornando 2, o valor continua encontrável pelo texto, o que cobre o ponto de
      atenção 2.
- [ ] **Passo 2:** os testes falham onde o comportamento é novo.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** a verificação global passa.

### Tarefa 5: anel, entrada da Hoje e PIN

**Arquivos:**
- Modificar: `apps/app/src/features/ciclo/situacao-do-ciclo.tsx`
- Modificar: `apps/app/src/app/(app)/(abas)/index.tsx`
- Modificar: `apps/app/src/ui/pin-comum.tsx`, `pin-petalas.tsx`, `pin-numerico.tsx`
  e `pin-entrada.tsx`
- Modificar: `apps/app/src/app/pin.tsx` e `apps/app/src/app/(app)/pin-definir.tsx`
- Teste: `apps/app/src/ui/pin-entrada.spec.tsx` (novo) e
  `situacao-do-ciclo.spec.tsx` (os casos existentes continuam verdes)

**Interfaces:**
- `PinEntrada` ganha duas props:
  - `retorno?: { tipo: 'acerto' | 'erro'; chave: number }`. A `chave` muda a cada
    tentativa, para o mesmo erro tocar de novo.
  - `aoTerminarAcerto?: () => void`, chamada ao fim da animação de acerto, em até
    `duracoes.flor`. Com movimento reduzido, é chamada na hora.
- `PinEntrada` repassa as duas props para `PinPetalas` e para o componente numérico.
- Comportamento:
  - Erro: a flor (ou o teclado) balança, `useSequenciaPin` zera os toques e os
    marcadores esvaziam.
  - Acerto: a flor gira 60° e encolhe para 0.9. Toques ficam ignorados até o fim.
  - A cada toque válido, `Haptics.selectionAsync()`.
  - Cada marcador que enche dá um pop.
- `pin.tsx`:
  - `onSuccess` passa `retorno={{ tipo: 'acerto', ... }}`, e `destravar` vai para
    `aoTerminarAcerto`.
  - `onError` passa `{ tipo: 'erro', chave: Date.now() }`.
- `pin-definir.tsx`:
  - Erro quando a confirmação não bate ou o servidor recusa.
  - Acerto no `onSuccess` do `salvar`. Lá, `destravar`, a invalidação e
    `router.back()` rodam depois de `aoTerminarAcerto`.
- Anel: o arco anima o `strokeDashoffset` de cheio até o progresso em
  `duracoes.anel` com `curvaSuave` (`useAnimatedProps` no `Circle`).
  - O número conta de 0 até `diaDoCiclo` só na tela. O `accessibilityLabel` do anel
    continua `t.anelRotulo(dia, duracao)` desde o primeiro quadro.
  - Com movimento reduzido, o número já nasce no valor final.
- Hoje: cada filho da `Tela` entra com `FadeInDown`, de 12 dp, em `duracoes.entrada`,
  com atraso de `70 * índice` ms. Só na primeira montagem da aba na sessão: guarde
  uma flag em um módulo, não em estado.

- [ ] **Passo 1: escrever os testes que falham** (`pin-entrada.spec.tsx`, com
  `expo-haptics` mockado)
  - Tocar 2 pétalas e renderizar de novo com `retorno={{ tipo: 'erro', chave: 1 }}`:
    o rótulo dos marcadores vira `textos.pin.progresso(0, 4)`.
  - `Haptics.selectionAsync` é chamado uma vez por toque.
  - Com `retorno={{ tipo: 'acerto', chave: 1 }}`: tocar numa pétala não muda o
    progresso.
  - Com movimento reduzido mockado como verdadeiro, `aoTerminarAcerto` é chamado sem
    avançar timers. Com ele falso, é chamado depois de
    `jest.advanceTimersByTime(400)` e não antes de 1 ms.
  - Com a fonte em escala 2, o anel do ciclo ainda mostra o número do dia.
- [ ] **Passo 2:** os testes falham.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** a verificação global passa. Os specs de `situacao-do-ciclo` e
  `seu-ciclo` continuam verdes.
- [ ] **Passo 5: primeiro commit do PR 2:**
  `feat(app): micro-interações de toque, contador, anel e PIN`.

### Tarefa 6: concluir tarefa e listas

**Arquivos:**
- Modificar: `apps/app/src/app/(app)/tarefa-detalhe.tsx`
- Modificar: `apps/app/src/features/tarefas/lista-tarefas.tsx`
- Teste: `apps/app/src/features/tarefas/conclusao-tarefa.spec.tsx` (acrescente
  casos)

**Comportamento (design, resposta 1):** o fluxo não muda e não há navegação nova.
- Com `tarefa.concluidaEm` preenchido, a tela de detalhe mostra um check SVG ao lado
  do título. O traço é desenhado em `duracoes.curta`.
- Uma linha risca o título em `duracoes.curta`, começando 250 ms depois do check.
- Ao reabrir, o check e o risco somem.
- Na lista, cada cartão usa `entering={FadeIn}`, `exiting={FadeOut}` e
  `layout={LinearTransition}` em `duracoes.layout`.

- [ ] **Passo 1: escrever os testes que falham**
  - Depois de confirmar com sucesso, um elemento com `testID="check-concluida"`
    existe (com `includeHiddenElements`, porque ele é decorativo e fica escondido da
    acessibilidade).
  - Com `api.concluirTarefa` rejeitando, `check-concluida` não existe e o aviso de
    erro atual aparece. Isso cobre o ponto de atenção 5.
- [ ] **Passo 2:** o teste falha. **Passo 3:** implementar. **Passo 4:** a
  verificação global passa.

### Tarefa 7: reajuste do dia e barra de abas

**Arquivos:**
- Modificar: `apps/app/src/features/plano-do-dia/plano-do-dia.tsx` e
  `tarefas-movidas.tsx`
- Criar: `apps/app/src/ui/barra-de-abas.tsx`
- Modificar: `apps/app/src/app/(app)/(abas)/_layout.tsx` (prop `tabBar`)
- Teste: `apps/app/src/ui/barra-de-abas.spec.tsx` (novo) e `reajuste.spec.tsx` (os
  casos existentes continuam verdes)

**Interfaces:**
- `BarraDeAbas(props)`: recebe as props do `tabBar` do navegador de abas de
  `expo-router/js-tabs` (confirme o tipo na doc do SDK 58).
  - Mantém cores, ícones (`SymbolView`) e rótulos de `_layout.tsx`.
  - Cada aba tem `accessibilityRole="tab"`, `accessibilityState={{ selected }}` e
    `accessibilityLabel={options.tabBarAccessibilityLabel}`.
  - A pílula `blush` desliza com `molaSuave`.
  - O ícone ativo salta 4 dp, com escala 1.15.
  - Fundo branco com borda superior `blush`, como hoje.
- Reajuste: as tarefas de hoje e as movidas são renderizadas sob o mesmo pai
  `Animated.View`, cada item com `key={tarefa.id}` e `layout={LinearTransition}` em
  `duracoes.layout`. Isso faz o item que passa de uma seção para a outra deslizar.
  - Os títulos de seção, textos e botões continuam os mesmos.
  - A lista aparece assim que os dados chegam (RNF07). A animação roda depois.

- [ ] **Passo 1: escrever os testes que falham** (`barra-de-abas.spec.tsx`): com 5
  rotas e o índice 1 ativo, existem 5 elementos com papel `tab`, só o de `Ciclo` com
  `selected: true`. Um `fireEvent.press` em `Tarefas` chama `navigation.navigate`
  com a rota `tarefas`. A pílula é encontrada só com `includeHiddenElements`.
- [ ] **Passo 2:** o teste falha. **Passo 3:** implementar. **Passo 4:** a
  verificação global passa, incluindo os 7 casos de `reajuste.spec.tsx`.

### Tarefa 8: puxar para atualizar com a lua

**Arquivos:**
- Criar: `apps/app/src/ui/puxar-para-atualizar.tsx` e
  `apps/app/src/ui/atualizar-tela.ts`
- Modificar: `apps/app/src/ui/componentes.tsx` (`Tela` ganha
  `aoAtualizar?: () => Promise<unknown>`)
- Modificar: `apps/app/src/app/_layout.tsx` (envolver em `GestureHandlerRootView`
  com `flex: 1`)
- Modificar: as 5 abas, para passar `aoAtualizar={useAtualizarTela()}`
- Teste: `apps/app/src/ui/atualizar-tela.spec.tsx` (novo)

**Interfaces:**
- `useAtualizarTela(): () => Promise<void>` devolve
  `() => queryClient.refetchQueries({ type: 'active' })`.
- `PuxarParaAtualizar` é usado pela `Tela` quando há `aoAtualizar`. Ele combina um
  `Gesture.Pan()` com `Gesture.Native()` do `ScrollView`, e o puxão só começa com a
  rolagem no topo.
  - A lua (o mesmo traçado do Céu, 34 dp) aparece e vai de minguante a cheia
    conforme a distância (a sombra desliza).
  - Com 60 dp ou mais ao soltar, a lua gira enquanto a promessa não resolve, e o
    conteúdo volta com `molaSuave` quando ela resolve ou rejeita.
  - Com movimento reduzido, mostra a lua cheia parada enquanto atualiza.
  - A lua fica escondida da acessibilidade. O "Tentar de novo" das telas não muda.

- [ ] **Passo 1: escrever o teste que falha** (`atualizar-tela.spec.tsx`): com um
  `QueryClient` de teste e `jest.spyOn(queryClient, 'refetchQueries')`, chamar a
  função do hook chama `refetchQueries` com `{ type: 'active' }`. Se o spy rejeitar,
  a promessa do hook rejeita, e o componente trata o fim do giro nos dois casos
  (ponto de atenção 5).
- [ ] **Passo 2:** o teste falha. **Passo 3:** implementar. **Passo 4:** a
  verificação global passa.
- [ ] **Passo 5: segundo commit do PR 2:**
  `feat(app): transições de tarefas e do reajuste, barra de abas e puxar para atualizar`.

---

## Depois dos dois PRs (fora dos agentes)

- O PR é revisado e então aberto: o PR 1 para `main` e o PR 2 para
  `feat/app-fundos-e-movimento`.
- No aparelho de API mais baixa da matriz Android:
  - rolar as 5 abas;
  - puxar para atualizar;
  - testar o PIN com acerto e com erro;
  - testar com "remover animações" ligado e com a fonte ampliada.
- Registrar as razões de contraste nos pontos piores no PR 1.
