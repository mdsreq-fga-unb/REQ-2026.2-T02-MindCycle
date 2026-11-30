# UI, motion e fundos do app — design

Data: 30/11/2026 · Escopo: `apps/app` (Expo SDK 58, só Android) · Mockups de
referência: `.superpowers/brainstorm/370030-1796052924/content/` (`fundos.html` e
`interacoes.html`, abrir no navegador).

## Intenção e porquê

O app hoje é estático. Todas as telas usam o mesmo fundo liso, o toque só reduz a
opacidade para 0.8 e o único gráfico (o anel do ciclo) aparece já pronto. O
`react-native-reanimated` 4.7, o `react-native-gesture-handler` e o
`react-native-svg` já estão instalados, mas o Reanimated não é usado.

A meta é dar ao app uma identidade própria e uma sensação de cuidado, usando o que a
marca já tem (lua, as ondas do símbolo "Maré", o degradê rose→lilac, a fonte
Fraunces), com movimento simples que acompanha o que a usuária faz. O tom é o do
produto, "no seu ritmo, sem culpa": calmo e acolhedor.

## Objetivos

- Fundos com identidade, um por grupo de telas (tabela abaixo).
- Dez micro-interações que dão retorno ao toque e mostram o que mudou na tela.
- Tudo respeita a opção "remover animações" do Android.

## Não objetivos

- Modo escuro, mudança de paleta, de tipografia ou de layout das telas.
- Mudar regras de negócio, textos ou a API.
- Lottie, Skia ou outra biblioteca grande de animação.

## Anti-objetivos (falha mesmo funcionando)

- Movimento que cobra ou celebra demais: nada de confete, contagem de sequência,
  pontuação ou qualquer coisa com cara de jogo.
- Perder acessibilidade: contraste AA (RNF11), rótulos, estados e anúncios do leitor
  de tela devem continuar idênticos. A cor nunca vira a única pista.
- Animação que trava ou esquenta aparelho fraco (Android 7, API 24, da matriz de
  suporte), ou que atrasa a resposta ao toque.
- Fundo que atrapalha a leitura do conteúdo.

## Restrições

- Só Android (RNF10). iOS não precisa ser testado.
- WCAG 2.1 AA (RNF11): texto continua em `ink`/`plum`/`inkSoft` sobre fundos cujo
  contraste já passa. Os fundos animados ficam atrás de cartões brancos ou com
  opacidade baixa o bastante para não mudar o contraste do texto solto na tela.
- Movimento reduzido: com "remover animações" ligado no aparelho, nada se move. Os
  fundos ficam parados e visíveis, e as transições viram troca instantânea. Usar
  `useReducedMotion` / `ReduceMotion.System` do Reanimated.
- Expo muda a cada SDK: antes de usar uma API do Expo ou do RN, ler a documentação
  versionada (`https://docs.expo.dev/versions/v58.0.0/`), como pede
  `apps/app/AGENTS.md`. Instalar dependências só com `npx expo install`.
- React Compiler ligado (`app.json`): seguir as regras dele, como não mutar valores
  durante o render. Os shared values do Reanimated funcionam com ele.
- `npm run typecheck`, `npm run lint` e `npm test` passando. Os testes de componente
  existentes (jest-expo) não podem quebrar. Se o Reanimated precisar de mock ou setup
  no Jest, configurar em `apps/app/jest.config.js`.
- Commits e PRs sem nenhuma atribuição ou menção a IA. Mensagens no padrão do repo
  (`feat(app): …`, em português).

## Decisões da usuária

### Fundos por tela

| Fundo | Telas | Comportamento |
|---|---|---|
| **A · Maré viva** | As 5 abas: Hoje, Ciclo, Tarefas, Acolhimento, Conta | Três ondas em SVG (o traçado do símbolo `assets/brand/logo/symbol-mare`) numa faixa fixa logo acima da barra de abas. O conteúdo rola acima da faixa (ver "Contraste vence a opacidade"). Cada onda desliza na horizontal em loop contínuo, com períodos diferentes (cerca de 26 s, 34 s e 44 s, uma no sentido contrário). A onda do meio usa `coresFase[fase de hoje]`. Sem fase estimada, usa `rose`. Opacidades de 0.3 a 0.55. |
| **C · Céu lunar** | Entrar, Cadastro, Recuperar acesso, PIN (desbloqueio) | A lua do logo (`assets/brand/logo/icon-lua`, o mesmo traçado do Maré) grande e cortada no canto superior direito, em degradê rose→lilac com opacidade cerca de 0.5. Ela flutua devagar (cerca de 12 s, ±8 dp, ±3°). Oito a dez pontinhos em `plum` piscam de 0.08 a 0.55 de opacidade, defasados, em ciclos de cerca de 4 s. |
| **D · Papel quente** | Termos (aceite e consulta) e o futuro tutorial | Degradê vertical `#FBF1F5 → #F6E7EF` com uma textura de grão bem leve. Estático. |
| (nenhum) | As demais telas da pilha | Continuam com `ground` liso. |

### Micro-interações (todas aprovadas)

Os tempos são os dos mockups e servem de ponto de partida. "Mola" é uma mola com
leve passagem do ponto (o equivalente a `cubic-bezier(.34,1.56,.64,1)`). "Suave" é
uma saída desacelerada (`cubic-bezier(.22,1,.36,1)`).

1. **Anel do ciclo** (`features/ciclo/situacao-do-ciclo.tsx`): ao montar, o arco se
   preenche de 0 até o progresso em cerca de 1100 ms (suave), e o número do dia conta
   de 0 até o valor. O rótulo acessível continua o valor final desde o início.
2. **Toque com mola** (`ui/componentes.tsx`: `Botao`, `Chip`, opções do
   `SeletorNivel`, passos do `Contador`, etiquetas de `fases-do-ciclo.tsx`): ao
   pressionar, a escala vai a cerca de 0.95–0.97 em 80 ms e volta com mola. Substitui
   a opacidade 0.8. Os estados de desabilitado continuam como estão.
3. **Seletor de nível deslizante** (`SeletorNivel`): a marcação (fundo `rose`, borda
   `plum` de 3 dp) vira um indicador que desliza até a opção tocada (cerca de 450 ms,
   mola). O texto da opção marcada continua em negrito.
4. **Chip de sintoma** (`Chip`): ao marcar, um "pop" de escala até 1.08. O `detalhe`
   (intensidade) abre e fecha com a altura animada (cerca de 300 ms).
5. **Contador odômetro** (`Contador`): no "+" o valor novo entra por baixo e o antigo
   sai por cima; no "−" ao contrário (cerca de 380 ms). A região viva continua
   anunciando o valor.
6. **Flor do PIN** (`ui/pin-petalas.tsx`, `ui/pin-comum.tsx`): pétala pressionada
   encolhe para 0.86 e volta com mola; ao soltar, um brilho rápido. Cada marcador
   enche com um pop. Vibração leve a cada toque (`expo-haptics`). Ao completar com
   acerto, a flor gira 60° e encolhe para 0.9 (até cerca de 400 ms) antes de seguir.
   Com erro, a flor balança na horizontal (cerca de 450 ms) e os marcadores esvaziam.
   Vale para o desbloqueio (`pin.tsx`) e para a definição (`pin-definir.tsx`).
7. **Concluir tarefa**: o check é desenhado (traço animado, cerca de 350 ms), uma
   linha risca o título (cerca de 350 ms, 250 ms depois) e o item sai da lista com a
   altura e a opacidade animadas. *Como encaixa no fluxo da HU20: ver as respostas no
   fim.*
8. **Entrada dos cartões da Hoje** (`app/(app)/(abas)/index.tsx`): os cartões entram
   em sequência, subindo 12 dp com fade (cerca de 550 ms, 70 ms entre um e outro).
   Só na primeira vez que a aba monta na sessão, não a cada troca de aba.
9. **Barra de abas** (`app/(app)/(abas)/_layout.tsx`): uma pílula `blush` atrás da
   aba ativa desliza até a aba tocada (cerca de 450 ms, mola), e o ícone ativo dá um
   salto de 4 dp com escala 1.15. Cores e rótulos de acessibilidade continuam os
   atuais.
10. **Puxar para atualizar com a lua**: ao puxar a lista para baixo, a lua aparece e
    vai de minguante a cheia conforme a distância. Passado o limite (cerca de 60 dp),
    ao soltar ela gira enquanto as consultas da tela são refeitas, e a lista volta com
    mola. Vale para as 5 abas. *Detalhes nas respostas no fim.*
11. **Reajuste do dia** (`features/plano-do-dia/plano-do-dia.tsx`,
    `tarefas-movidas.tsx`): quando a lista do dia muda (novo registro de disposição,
    "trazer para hoje"), os itens se movem até a nova posição, inclusive entre "Suas
    tarefas de hoje" e "Ficaram para amanhã" (cerca de 600 ms, suave), com transições
    de layout do Reanimated.

(O item 2 do mockup juntava "toque com mola" e "seletor deslizante". Aqui eles estão
separados como 2 e 3, por isso são onze itens.)

## Entrega (decisão da usuária)

- A implementação é delegada a agentes Sonnet 5.5 em esforço médio.
- Poucos PRs grandes, com 1 ou 2 commits cada.
- Divisão:
  - **PR 1 — Fundação de movimento e fundos**: tokens de movimento (durações e
    molas) em `ui/`, o hook de movimento reduzido, os fundos A, C e D e a forma de
    cada tela escolher o seu fundo (uma prop em `Tela`). O componente-base de toque
    com mola fica no PR 2, que é onde ele é usado.
  - **PR 2 — Micro-interações**: os itens 1 a 11, sobre a base do PR 1 (branch
    empilhada ou aberta depois do merge do PR 1).

## Deixado para quem constrói

- A API exata dos componentes novos e onde cada arquivo fica dentro de `src/ui/`.
- Se a onda e a lua são componentes SVG animados com `useAnimatedProps` ou `View`s
  animadas com o SVG dentro. Vale o que performar melhor no Android.
- A textura de grão do fundo D: PNG em mosaico ou padrão SVG, desde que seja leve.
- Os valores finos de mola e duração, dentro do caráter descrito.
- Testes: um teste por comportamento que tenha lógica (por exemplo, o hook de
  movimento reduzido e o fundo de cada tela). Animação visual não precisa de teste de
  quadro a quadro.

## Decisões tomadas no design (conferir)

Estas decisões são do autor do design, não da usuária. Ficam aqui para ela conferir.

- **Contraste vence a opacidade, e o texto nunca passa sobre a decoração.** O RNF11 é
  requisito. A conta mostra que o texto `plum` sobre `ground` misturado a `rose` só
  passa no AA até cerca de 9% de opacidade, o que apagaria as ondas. Em vez de apagar
  a decoração, ela fica fora do caminho do texto:
  - **A · Maré**: as ondas ocupam uma faixa fixa de cerca de 64 dp logo acima da barra
    de abas, fora da área de rolagem. O conteúdo rola acima da faixa e não passa por
    cima dela. Na faixa, as ondas mantêm as opacidades do mockup (0.3 a 0.55).
  - **C · Céu**: a lua e as estrelas são um cabeçalho decorativo de cerca de 140 dp
    no topo do conteúdo. Elas rolam junto com a tela, e o texto começa abaixo delas.
    A lua mantém a opacidade do mockup e flutua dentro do próprio espaço.
  - **D · Papel**: o degradê vai de `#FBF1F5` para `#F6E7EF` (blush). O `#F3DDE8` do
    mockup reprova `inkSoft` (4,45) e `plum` (4,21). O grão é bem leve, e as duas
    cores de ponta são testadas com `inkSoft` e `plum` (≥ 4,5).
  - Medir as razões nos pontos piores e registrá-las no PR, como pede a matriz
    Android.
- **Tutorial fora do escopo.** O fundo D entra como uma opção reutilizável de `Tela`,
  aplicada a `termos.tsx` e `termos-consultar.tsx`. O tutorial usa essa opção quando
  existir.
- **PIN.**
  - Acerto no desbloqueio (`pin.tsx`) é o servidor aceitar. A flor gira enquanto o
    app destrava, e o destravamento nunca espera mais que cerca de 400 ms por causa da
    animação.
  - Na definição (`pin-definir.tsx`), acerto é o servidor salvar o PIN, e erro é a
    confirmação não bater ou o servidor recusar.
  - O teclado numérico (`pin-numerico.tsx`) também ganha o balanço no erro, o pop nos
    marcadores e a vibração.
- **Movimento nunca atrasa conteúdo.** Nenhuma animação adia a lista ou a mensagem.
  O RNF07 (lista reajustada em até 2 s) e o RNF08 são medidos até o conteúdo
  aparecer, e a transição roda depois. A única espera de propósito é curta e
  acontece depois do sucesso no servidor: a flor do PIN antes de destravar (até cerca
  de 400 ms). Com movimento reduzido, ela não espera.

## Notas para quem constrói

- O símbolo "Maré" tem só duas ondas. A terceira repete uma delas com outro
  deslocamento e outra opacidade.
- A pílula da barra de abas pede um `tabBar` próprio, porque o app usa
  `expo-router/js-tabs`.
- No item 11, a passagem de um item entre as duas seções pede as duas listas sob o
  mesmo pai para a transição de layout funcionar.
- O `expo-haptics` ainda não está instalado (`npx expo install expo-haptics`).

## Respostas às questões em aberto (decisões da usuária)

1. **Concluir tarefa: o fluxo da HU20 fica como está.** A conclusão continua na tela
   de detalhe, com o passo de confirmação. Depois de "Confirmar" e do sucesso no
   servidor, o check é desenhado e o título riscado na própria tela de detalhe, junto
   da confirmação "concluída" que já existe. A tela continua onde está, como hoje (o
   código não volta para `/tarefas` ao concluir, e isso não muda). Ao reabrir, o risco
   e o check saem. Nas listas de tarefas, os itens entram e saem com animação de
   layout (concluída, reaberta, excluída, adiada). Não há checkbox na lista, nem
   textos ou rótulos novos.
2. **Puxar para atualizar: lua nas 5 abas.** Hoje, Ciclo, Tarefas, Acolhimento e
   Conta ganham o gesto. Ele refaz as consultas da tela (TanStack Query
   `refetch`/`invalidateQueries` das chaves que a aba usa). No Android, o
   `RefreshControl` nativo não aceita conteúdo próprio, então a lua pede um gesto
   próprio (Gesture Handler + Reanimated) dentro da rolagem de `Tela`. É o item de
   maior risco em aparelho antigo: testar no aparelho de API mais baixa da matriz.
   Para o leitor de tela, o gesto não substitui nada: o "Tentar de novo" continua
   onde está. Com movimento reduzido, o puxar ainda funciona, mas sem a lua girando
   (mostra a lua cheia parada enquanto atualiza).
