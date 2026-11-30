# Verificação da HU24: registrar atividade de acolhimento

Referências: issue #? e PR aberto neste branch.

## Comportamento implementado

A usuária registra que realizou uma prática de acolhimento a partir do botão
"Registrei" em cada cartão de sugestão da aba Acolhimento. Um contador aparece
ao lado do botão quando ela registra mais de uma vez (CA2). Tocar no contador
desfaz o registro mais recente daquela prática no dia (CA3). Um link "Registrar
outra atividade" abre um formulário com a lista completa de práticas e um campo
de data para registros retroativos (CA5). Datas futuras são rejeitadas com
mensagem sem cobrança (CA4). O "hoje" é calculado no fuso da usuária (T2).

## Decisões de design

- **Repete e desfaz, não toggle**: cada toque em "Registrei" adiciona um
  registro; o contador mostra quantas vezes. Tocar no contador remove o mais
  recente, sem perder os anteriores.
- **Sem pontuação nem cobrança**: o botão diz "Eu fiz!" — sem streaks,
  percentuais nem frases de incentivo.
- **Data do cartão vem do servidor**: `conta.hoje` é o dia da usuária calculado
  pela API no fuso correto; o componente não usa `new Date()` local.

## Verificação automatizada

Executada em 2026-11-29:

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | Passou em todos os workspaces |
| `npm run lint` | Passou |
| `npm run test -w @mindcycle/app` | 109 testes passaram (5 do spec HU21 continuam passando com hooks mockados) |
| `npm run test:e2e -w @mindcycle/api -- acolhimento.e2e-spec.ts` | Pendente (precisa do PostgreSQL local) |
| `npm run test:e2e -w @mindcycle/api -- exclusao-conta.e2e-spec.ts` | Pendente (cascata HU36/CA8 adicionada) |

Os e2e da HU24 cobrem:

- POST: registro bem-sucedido, mesma prática várias vezes no mesmo dia (CA2),
  data futura rejeitada (CA4), prática inválida, sem autenticação, sem termos.
- Fuso: data que é hoje para Tóquio e futura para São Paulo (T2).
- GET: lista de hoje por padrão, lista vazia, filtro por `dataLocal`, isolamento
  entre contas (RNF03).
- DELETE: remoção bem-sucedida com 204 (CA3), id inexistente com 404,
  id de outra conta com 404 (RNF03), sem autenticação, sem termos.
- HU36/CA8: exclusão de conta remove atividades em cascata
  (`exclusao-conta.e2e-spec.ts`).

## Pendências humanas

- [ ] Executar `npm run test:e2e` com PostgreSQL local e registrar o resultado.
- [ ] Outro integrante revisar os textos em `apps/app/src/textos.ts`
  (seção `acolhimento.atividades`) — sem cobrança, culpa nem contador de falha
  (DoD 5).
- [ ] Validar com a cliente: botão "Registrei" vs fluxo expandir-e-confirmar
  ainda está em aberto (pergunta feita na sessão de implementação).
- [ ] Registrar o ensaio manual no aparelho Android abaixo.

| Dado do ensaio manual | Registro |
| --- | --- |
| Aparelho e versão do Android | Samsung Galaxy, Android |
| Data e responsável | 2026-11-29, Luana |
| Commit | 822b7aa |
| Botão "Eu fiz!" registra e exibe contador | ✅ ver `hu24-lista-sugestoes.jpeg` |
| Contador incrementa a cada toque (1×, 2×…) | ✅ ver `hu24-lista-sugestoes.jpeg` |
| "Registrar outra atividade" abre o formulário | ✅ ver `hu24-outra-atividade.jpeg` |
| Formulário lista todas as 8 práticas | ✅ ver `hu24-outra-atividade.jpeg` |
| Falha de rede mostra aviso sem perder o estado | Pendente |
| Evidências | ![lista de sugestões](assets/hu24-lista-sugestoes.jpeg) ![formulário outra atividade](assets/hu24-outra-atividade.jpeg) |
