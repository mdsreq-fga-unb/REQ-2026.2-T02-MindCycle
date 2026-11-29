# Verificação da HU33: atividades de acolhimento favoritas

Referência: [issue #129](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/129).

## Comportamento

Na aba Acolhimento, cada prática sugerida para o dia tem a opção "Guardar como
favorita". Marcada, a opção passa a dizer "Favorita" (o estado fica no texto e
na borda, não só na cor) e a prática aparece na seção "Suas favoritas", logo
abaixo das sugestões. A seção mostra todas as favoritas da conta, inclusive as
que não são sugestão de hoje, e cada uma pode ser desmarcada ali mesmo. Sem
favorita, a seção só explica para que serve, sem contagem nem lembrete.

A marcação aparece na hora e volta atrás se a API não gravar; nesse caso a aba
mostra o motivo e o leitor de tela o anuncia. Enquanto as favoritas carregam, os
cartões não mostram a opção, para nunca exibir como desmarcada uma prática que
já é favorita.

## Decisões

- A tabela `atividades_favoritas` guarda só a usuária e o id da prática (chave
  composta), com exclusão em cascata pela usuária. Duração e textos continuam
  vindo de `PRATICAS_ACOLHIMENTO`: um id que sair da lista provisória (#78) deixa
  de aparecer sem virar erro.
- `PUT` e `DELETE /acolhimento/favoritas/:pratica` são idempotentes e devolvem a
  lista atualizada. Marcar exige o aceite dos termos (RNF02); desmarcar e
  consultar não, como a remoção de um início de menstruação.
- RNF03: a URL não leva id de conta nem de registro, então a sessão de outra
  conta não tem como apontar para as favoritas alheias. O e2e confirma que ela
  não as vê nem as desmarca, e que sem sessão as três rotas respondem 401.

## Verificação automatizada

Executada em 28/11/2026:

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | Passou em todos os workspaces |
| `npm run lint` | Passou |
| `npm test` | shared 112, API 111, app 116 testes passaram |
| `npm run test:e2e` | 341 testes passaram, com PostgreSQL local |

Os testes novos (4 no shared, 10 no e2e de acolhimento, 1 linha no e2e da HU36
e 7 no app) foram escritos antes do código e vistos falhando.

## Visualização

Sem emulador Android na máquina, a aba foi aberta no navegador com Expo Web
(dependências instaladas só para isso e desfeitas antes do commit), largura de
375 px: marcar "Um copo de água" mostrou a opção como "Favorita" e a prática na
seção; desmarcar "Caminhada curta" a tirou da seção; recarregar a página manteve
a marcação.

## Pendências humanas

- [ ] Outro integrante revisar os textos em `apps/app/src/textos.ts` (DoD 5).
- [ ] Ensaio em aparelho Android, com fonte normal e ampliada e com leitor de tela.
- [ ] A lista de práticas continua provisória (#78), aguardando a cliente.
