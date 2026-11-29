# Verificação da HU27: conhecer a proposta do sistema

Referência: [issue #134](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/134).
Branch: `feat/hu27-proposta-do-sistema`, baseada em `main` (`ce7beb9`).

## Comportamento

- Numa conta nova, logo depois do cadastro, a primeira tela é a apresentação:
  o objetivo do MindCycle em uma frase e cinco pontos, um por aba do app, na
  ordem da barra de abas:
  - **Hoje**: "Um dia do tamanho da sua energia" (registro de disposição e
    sintomas, tarefas do dia, aviso de sobrecarga);
  - **Ciclo**: "Seu ciclo, fase a fase" (dia e fase estimada, registro do
    início, calendário e conteúdos);
  - **Tarefas**: "Descanso também faz parte" (nova tarefa, concluídas, adiar
    sem aviso de atraso);
  - **Acolhimento**: "Um respiro quando precisar" (práticas do dia, sem registro);
  - **Conta**: "Seus dados ficam com você" (PIN, termos de uso, exclusão).

  A mensagem continua a do "Sobre o projeto" do README, e os textos ficam em
  `textos.proposta`.
- Cada ponto mostra uma prévia da tela: uma miniatura de celular com a barra de
  abas, montada com os componentes reais do app (`SeletorNivel`, `Chip`,
  `Botao`, `SituacaoDoCiclo`, `CalendarioDoCiclo`, `ListaSugestoes`) e dados de
  exemplo fixos (`textos.proposta.exemplos`). Não há imagem PNG dentro do app.
- Tocar no ponto abre o detalhe: a prévia fica maior, as partes da tela ganham
  contorno e um número, e abaixo vêm três passos numerados que explicam como
  usar aquela tela. Tocar de novo fecha. Abrir e fechar não grava nada.
- "Começar" grava na conta que a apresentação foi vista e segue para os termos
  (HU12). Daí em diante a ordem é a mesma de antes: termos, PIN (HU11) e app.
- A marca fica no servidor (`usuarias.proposta_vista_em`), então a apresentação
  não volta ao reabrir o app, ao sair e entrar de novo nem ao trocar de aparelho.
- As contas que já existiam são marcadas como vistas na migration: quem já usa
  o app não é interrompida.
- Em `Conta > Sobre o MindCycle` dá para reler o mesmo conteúdo, com as
  prévias e os detalhes, sem gravar nada.
- Sem conexão ao tocar em "Começar", aparece o aviso genérico e o botão continua
  disponível para tentar de novo.

## Regras transversais

- Não há tabela nova: a marca é uma coluna de `usuarias` e sai junto com a conta.
  O e2e da HU36 passa a marcar a proposta na conta que é excluída.
- RNF03: a rota `POST /conta/proposta-vista` não recebe id. O e2e confere que a
  sessão de uma conta não marca a de outra e que sem sessão, ou com token
  inválido, a resposta é 401.
- RNF02: a rota fica sem `ConsentGuard`, porque a apresentação vem antes dos
  termos e a marca não é dado de ciclo, sintoma ou disposição.
- RNF10 e RNF11 na apresentação:
  - cada ponto é um botão com `accessibilityState={{ expanded }}`; o leitor de
    tela lê título, resumo e aba uma vez só e anuncia se está aberto;
  - a prévia é decorativa (`aria-hidden` e `importantForAccessibility`
    `no-hide-descendants`) e não recebe toque: o texto carrega a informação;
  - o botão cobre o cabeçalho do ponto por cima, em vez de envolvê-lo, porque a
    prévia usa botões reais e um botão não pode conter outro;
  - com a fonte ampliada (escala 1,3 ou mais), a prévia sobe e o texto ganha a
    largura toda; a tela inteira rola;
  - o cabeçalho do ponto tem bem mais de 48 × 48 de área de toque;
  - os números dos passos são brancos sobre plum, e o texto segue em ink e
    inkSoft sobre branco, as combinações já medidas em `ui/tema.ts`;
  - os passos surgem num esmaecer de 200 ms, que não acontece com "reduzir
    movimento" ligado no aparelho.

## Verificação automatizada

Executada em 28/11/2026, com PostgreSQL local, depois da revisão visual:

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | Passou em todos os workspaces |
| `npm run lint` | Passou |
| `npm test` | shared 108, API 111, app 122 testes passaram |
| `npm run test:e2e` | 335 testes passaram, 5 deles novos em `proposta.e2e-spec.ts` |

No app, `sessao/etapa.spec.ts` cobre a ordem das etapas (a proposta só no
primeiro uso, nunca depois de vista) e `features/proposta/proposta.spec.tsx`
cobre a tela: os cinco pontos visíveis e recolhidos, abrir e fechar cada um com
o estado `expanded` correto e os passos à vista, a prévia fora da árvore de
acessibilidade, o toque em "Começar", a falha de rede e a releitura pela Conta
sem gravar nada. Os testes foram vistos falhando antes do código.

## Conferência visual

Sem emulador Android na máquina, o fluxo foi aberto no navegador com Expo Web
e Chrome headless, a 390 × 844, com dependências instaladas só para isso e
retiradas antes do commit: cadastro; apresentação com os pontos recolhidos;
cada um dos cinco pontos aberto, com a prévia numerada e os passos; "Começar"
levando aos termos; recarregar a página voltando direto aos termos, sem repetir
a apresentação; depois do aceite, `Conta > Sobre o MindCycle` com o mesmo
conteúdo e "Voltar à conta" no lugar de "Começar".

## Conferência no aparelho

- [ ] Em conta nova no APK, conferir a apresentação logo depois do cadastro.
- [ ] Fechar e reabrir o app, sair e entrar: a apresentação não volta.
- [ ] Ensaiar o fluxo nos aparelhos da matriz Android (RNF10), com fonte ampliada.
- [ ] Com o TalkBack, conferir que cada ponto é lido uma vez, como botão, com
  "recolhido" ou "expandido", e que a prévia não é lida nem recebe foco.
- [ ] Com a fonte no máximo, conferir a prévia acima do texto e os passos sem corte.
- [ ] Com "remover animações" ligado, os passos aparecem sem esmaecer.
- [ ] Medir o contraste do texto, dos números dos passos e do botão da
  apresentação (RNF11). As cores são as já usadas nas outras telas.
- [ ] Conferir no aparelho que as prévias, reduzidas, ficam legíveis o bastante
  para reconhecer cada tela.
- [ ] Outro integrante revisar os textos apresentados (DoD, critério 5).
- [ ] A cliente revisar os cinco pontos, os passos de cada tela e os dados de exemplo das prévias, que são rascunho da equipe.
