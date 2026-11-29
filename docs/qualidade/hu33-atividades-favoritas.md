# Verificação da HU33: atividades de acolhimento favoritas

Referência: [issue #129](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/129).

## Comportamento

Na aba Acolhimento, cada prática sugerida para o dia tem um coração no canto
de cima do cartão. Vazado, a prática não é favorita; tocar nele o deixa cheio,
na cor de destaque do app, e põe a prática na seção "Suas favoritas", logo
abaixo das sugestões. O estado muda o desenho (vazado ou cheio), não só a cor.
A seção mostra todas as favoritas da conta, inclusive as que não são sugestão
de hoje, e cada uma pode ser desmarcada ali mesmo, pelo mesmo coração. Sem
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
- O controle é um botão só com o coração, desenhado com `react-native-svg`
  (já usado no anel da situação do ciclo). O `SymbolView` do `expo-symbols`
  foi descartado porque o coração vazado e o cheio precisariam de dois nomes
  por plataforma, e no Android e na web ele depende de uma fonte que carrega
  depois do primeiro desenho; o SVG é igual em todas as plataformas.
- Acessibilidade (RNF10/RNF11): o botão tem papel `button`, rótulo que diz o
  que o toque faz ("Guardar <prática> como favorita" ou "Tirar <prática> das
  favoritas") e o estado `selected`. A área de toque tem 48 x 48 e o coração
  tem 28 px. O contorno vazado usa plum (5,42:1 sobre branco) e o cheio usa
  roseDeep (3,80:1), os dois acima dos 3:1 pedidos para elementos gráficos.
  Com a fonte ampliada, o texto do cartão quebra linha ao lado do coração, que
  tem tamanho fixo.
- RNF03: a URL não leva id de conta nem de registro, então a sessão de outra
  conta não tem como apontar para as favoritas alheias. O e2e confirma que ela
  não as vê nem as desmarca, e que sem sessão as três rotas respondem 401.

## Verificação automatizada

Executada em 28/11/2026, depois da troca do texto pelo coração:

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | Passou em todos os workspaces |
| `npm run lint` | Passou |
| `npm test` | shared 112, API 111, app 118 testes passaram |
| `npm run test:e2e` | 341 testes passaram, com PostgreSQL local |

Os testes novos (4 no shared, 10 no e2e de acolhimento, 1 linha no e2e da HU36
e 9 no app) foram escritos antes do código e vistos falhando. Na troca pelo
coração, os testes de tela passaram a procurar o botão pelo rótulo e pelo
estado `selected`, e dois casos novos conferem o desenho vazado e cheio e a
área de toque de 48 x 48.

## Visualização

Sem emulador Android na máquina, a aba foi aberta no navegador com Expo Web
(dependências instaladas só para isso e desfeitas antes do commit), largura de
390 px. Os cartões abriram com o coração vazado; tocar no de "Um copo de água"
o deixou cheio e pôs a prática na seção; marcar também "Alongamento curto" pôs
as duas na seção; tocar no coração dela na seção a tirou de lá e esvaziou o
coração da sugestão; recarregar a página manteve "Um copo de água" marcada.

## Pendências humanas

- [ ] Outro integrante revisar os textos em `apps/app/src/textos.ts` (DoD 5).
- [ ] Ensaio em aparelho Android, com fonte normal e ampliada e com leitor de tela.
- [ ] A lista de práticas continua provisória (#78), aguardando a cliente.
