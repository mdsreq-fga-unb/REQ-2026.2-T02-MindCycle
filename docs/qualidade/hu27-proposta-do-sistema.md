# Verificação da HU27: conhecer a proposta do sistema

Referência: [issue #134](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/134).
Branch: `feat/hu27-proposta-do-sistema`, baseada em `main` (`ce7beb9`).

## Comportamento

- Numa conta nova, logo depois do cadastro, a primeira tela é a apresentação:
  o objetivo do MindCycle em uma frase e três pontos (plano pela energia e pela
  fase, descanso sem pontuação, dados só da usuária). O texto vem do "Sobre o
  projeto" do README e fica em `textos.proposta`.
- "Começar" grava na conta que a apresentação foi vista e segue para os termos
  (HU12). Daí em diante a ordem é a mesma de antes: termos, PIN (HU11) e app.
- A marca fica no servidor (`usuarias.proposta_vista_em`), então a apresentação
  não volta ao reabrir o app, ao sair e entrar de novo nem ao trocar de aparelho.
- As contas que já existiam são marcadas como vistas na migration: quem já usa
  o app não é interrompida.
- Em `Conta > Sobre o MindCycle` dá para reler o mesmo texto, sem gravar nada.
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

## Verificação automatizada

Executada em 28/11/2026, com PostgreSQL local:

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | Passou em todos os workspaces |
| `npm run lint` | Passou |
| `npm test` | shared 108, API 111, app 120 testes passaram |
| `npm run test:e2e` | 335 testes passaram, 5 deles novos em `proposta.e2e-spec.ts` |

No app, `sessao/etapa.spec.ts` cobre a ordem das etapas (a proposta só no
primeiro uso, nunca depois de vista) e `features/proposta/proposta.spec.tsx`
cobre a tela, o toque em "Começar", a falha de rede e a releitura pela Conta.
Os testes foram vistos falhando antes do código.

## Conferência visual

Sem emulador Android na máquina, o fluxo foi aberto no navegador com Expo Web,
com dependências instaladas só para isso e retiradas antes do commit: cadastro,
apresentação, "Começar", termos; recarregar a página voltou aos termos, sem
repetir a apresentação; depois do aceite, `Conta > Sobre o MindCycle`.

## Conferência no aparelho

- [ ] Em conta nova no APK, conferir a apresentação logo depois do cadastro.
- [ ] Fechar e reabrir o app, sair e entrar: a apresentação não volta.
- [ ] Ensaiar o fluxo nos aparelhos da matriz Android (RNF10), com fonte ampliada.
- [ ] Medir o contraste do texto e do botão da apresentação (RNF11). A tela só usa
  `Titulo`, `Texto` e `Botao`, com as cores já usadas nas outras telas.
- [ ] Outro integrante revisar os textos apresentados (DoD, critério 5).
