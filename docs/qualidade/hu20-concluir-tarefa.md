# Verificacao da HU20 - concluir tarefa

Issue: [#80](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/80).
Branch: `feat/issue-80-concluir-tarefa`, iniciada na `main` em `82b02b0`, que ja
contem a edicao/exclusao da #79. A `main` em `54dbb13` (HU28, PR #106) foi
integrada depois, sem conflito. Este PR acrescenta apenas a conclusao de tarefas.

## Escopo e decisoes

- `POST /tarefas/:id/conclusao` marca a tarefa como concluida com o instante do
  `Relogio` injetado. O corpo e vazio: a usuaria nao fornece a data de conclusao.
- Repetir a operacao preserva a primeira data; chamadas simultaneas nao duplicam
  o registro. A escrita condicional ocorre dentro de uma transacao.
- Titulo, prazo, prioridade, energia, duracao e planejamento nao mudam.
- `GET /tarefas` continua trazendo apenas abertas; `GET /tarefas/concluidas`
  traz as concluidas da conta, da mais recente para a mais antiga.
- Ambas as novas rotas exigem sessao. Concluir uma tarefa de outra conta e
  negado; a lista nao expoe registros de outra usuaria (RNF03).
- O cartao oferece `Concluir tarefa`; apos a resposta confirmada, mostra a
  data no fuso da usuaria. O app separa `Em aberto` e `Concluidas`.
- Antes de enviar a conclusao, o app pede confirmacao. Cancelar nao envia a
  operacao. A reconsulta ocorre em segundo plano
  depois de atualizar o cache, sem manter os botoes bloqueados ate terminar.
- Na lista, a data e texto informativo, sem regiao viva nem estilo de sucesso.
- A tarefa concluida continua consultavel, editavel e excluivel, sem perder a
  data de conclusao. Adiar fica bloqueado enquanto ela estiver concluida.
- A pedido da equipe, `Reabrir tarefa` desfaz a conclusao pela rota autenticada
  `DELETE /tarefas/:id/conclusao`. Limpa somente `concluidaEm`, sem alterar prazo,
  planejamento, cadastro ou historico de adiamento. Repetir a reabertura e seguro.
- A tarefa reaberta volta a `Em aberto` e pode ser adiada. Se planejada ate hoje,
  volta tambem a recomendacao da HU13. Uma nova conclusao recebe uma nova data.
- O cache move a resposta confirmada entre as listas, sem duplicar, e remove
  uma exclusao tambem do historico de concluidas.

Nao ha migration, tabela, dependencia ou lockfile novo: `concluidaEm` ja existe
no banco e no contrato compartilhado integrado pela #79.

## Testes

- Caixa branca: testes de `concluir` e `listarConcluidas`, cobrindo conta dona,
  ausencia do registro, escrita condicional, relogio, repeticao e ordenacao.
- Caixa preta da API: HTTP com PostgreSQL local, cobrindo persistencia da data,
  listas, repeticao, chamadas concorrentes, corpo invalido, acesso indevido,
  identificadores invalidos e regressao de editar, excluir e adiar.
- A fixture da HU36 inclui uma tarefa adiada e concluida para verificar a
  remocao desses dados ao excluir a conta.
- Jest do app: amplia os testes de cache da #79 para movimentacao entre listas,
  repeticao, ordenacao, edicao de concluida e exclusao do historico.
- Testes de tela verificam a data no fuso da usuaria, o cartao da concluida,
  a mensagem de lista vazia e a disponibilidade de adiamento apenas nas abertas.
- Os testes de confirmacao verificam cancelamento sem envio e envio somente
  apos confirmar, sem bloquear os controles por uma reconsulta lenta.

Executar os comandos um por vez, com PostgreSQL e Mailpit locais:

```bash
npm run build -w @mindcycle/shared
npm run prisma:generate -w @mindcycle/api
npm run typecheck
npm run lint
npm run test -w @mindcycle/shared -- --maxWorkers=1
npm run test -w @mindcycle/api -- --maxWorkers=1
npm run test -w @mindcycle/app -- --runInBand
npm run test:e2e -w @mindcycle/api -- --maxWorkers=1
npm run build -w @mindcycle/api
npm exec -w @mindcycle/app -- expo export --platform android --max-workers 1 --output-dir /tmp/mindcycle-issue80-android
```

## Resultado local em 15/11/2026

- 98 testes unitarios aprovados apos integrar a HU28: 66 do pacote compartilhado
  e 32 da API, incluindo os seis novos testes do servico da HU20.
- Suite HTTP completa aprovada: 269 testes, no commit `c34b592`, antes da
  integracao da HU28. Essa integracao nao altera codigo nem testes da API.
- Depois da integracao, os 31 testes HTTP da HU20 e da exclusao de conta foram
  repetidos e aprovados no PostgreSQL local `mindcycle_test`.
- Doze verificacoes diretas de cache e data local aprovadas com `node:test`, em
  scripts temporarios fora do repositorio. Isso nao e uma execucao da suite Jest.
- Tipos e lint da API aprovados. Build da API e bundle Android aprovados depois
  da integracao com a HU28.
- Tipos e lint do codigo de producao do app aprovados com configuracao temporaria
  que exclui os arquivos de teste; as configuracoes do repositorio nao mudaram.
- A checagem completa de tipos do app falha por imports de teste ausentes no
  ambiente reaproveitado (`@jest/globals` e `@testing-library/react-native`).
  A suite Jest e as checagens completas de tipos/lint ficam pendentes no CI.
- Os testes de cache e tela seguem o Jest existente na main, sem outro framework.
  Nenhuma dependencia foi instalada. Comandos pesados foram executados um por
  vez, com um worker e limite de 512 MiB de heap por processo Node.

## Retorno visual e tatil (01/12/2026)

Apos a confirmacao da API, a lista mostra um check animado e uma mensagem
curta. O retorno tatil e opcional: falha ou ausencia de suporte nao impedem a
conclusao. Com movimento reduzido, o check aparece sem animacao. Abrir uma
tarefa ja concluida nao dispara novamente o retorno de sucesso.

`conclusao-tarefa.spec.tsx` cobre confirmacao, erro sem feedback, retorno no
Android mesmo sem suporte tatil e abertura de uma tarefa previamente concluida.
O efeito visual e a vibracao ainda precisam de conferencia no aparelho.

Adiamento, conclusao, reabertura e exclusao ficam nos proprios cartoes.
O toque no corpo do cartao inicia uma onda rosa a partir do ponto tocado e abre
uma tela de edicao nas abertas ou de consulta nas concluidas. A consulta nao
oferece campos editaveis, mesmo quando aberta diretamente pela rota. Com
movimento reduzido, a navegacao e imediata,
sem a onda. A caneta aparece apenas nas abertas; o check decorativo do titulo
foi removido. Tarefas
concluidas continuam identificadas pela aba e pela data de conclusao.
Salvar ou cancelar retorna a lista. O X pede confirmacao antes de excluir,
nas duas listas; reabrir tambem exige confirmacao.
As mensagens de conclusao, reabertura e exclusao permanecem visiveis mesmo
quando a acao retira o ultimo cartao da lista atual.

## Conferencia humana

- [ ] Concluir uma tarefa e conferir a data no cartao em `Concluidas`.
- [ ] Conferir que ela saiu de `Em aberto`, sem duplicar em `Concluidas`.
- [ ] Fechar/reabrir o app e verificar a persistencia da conclusao.
- [ ] Conferir a data perto da meia-noite no fuso do aparelho.
- [ ] Editar uma concluida e verificar que a data foi preservada.
- [ ] Excluir uma concluida e verificar sua remocao do historico.
- [ ] Reabrir uma concluida e conferir a lista, persistencia e recomendacao do dia.
- [ ] Conferir fonte ampliada, carregamento, rede indisponivel e envios repetidos.
- [x] Ana revisou os textos originais da HU20 na revisao do PR #115.
- [ ] Outro integrante revisar o aviso de confirmacao e os textos de reabertura.
- [ ] Ensaiar no APK de release e registrar evidencias na matriz Android.

Bundle e testes HTTP nao substituem a verificacao da interface no aparelho.
O APK usa a API hospedada: para ensaiar estas rotas nele, a API precisa conter
a HU20. O merge publica a imagem; o deploy no Render e manual, conforme
[deploy](../deploy.md). O ensaio pelo Expo Go pode usar a API local desta branch.
Quando a HU13 for integrada, verificar tambem a retirada da tarefa concluida da
recomendacao do dia; sua fonte de tarefas abertas ja filtra `concluidaEm: null`.

## Ajustes da revisao do PR #115

- A confirmacao evita concluir por um toque acidental. A equipe solicitou depois
  a reabertura, adicionada como complemento; os dois fluxos exigem conferencia
  no aparelho. A data de conclusao anterior nao e mantida apos reabrir.
- O teste HTTP simultaneo verifica sucesso das respostas e ausencia de duplicacao;
  nao comprova sozinho a preservacao do primeiro instante. Essa garantia e coberta
  pelo teste de repeticao com relogio alterado e pelo unitario da escrita condicional.
- Paginacao do historico de concluidas fica como melhoria futura do MVP.
- Conferencia no celular e APK continuam pendentes; validacoes anteriores no CI
  nao substituem os checks do novo commit.
- Nesta revisao, os 12 testes HTTP da HU20 passaram novamente no banco local,
  assim como tipos e lint do codigo de producao do app. Os novos testes Jest
  aguardam o CI: as dependencias de teste seguem ausentes no ambiente local.

## Complemento: reabrir tarefa (16/11/2026)

- 58 testes unitarios da API aprovados, incluindo cinco caminhos de reabertura.
- 27 testes HTTP de conclusao, reabertura e recomendacao aprovados no PostgreSQL
  local `mindcycle_test`. Incluem isolamento de conta, sessao obrigatoria, IDs
  invalidos, repeticao, nova conclusao, adiamento e retorno a recomendacao.
- Tipos da API e do codigo de producao do app aprovados; lint da API aprovado.
- Testes Jest acrescentados para o botao de reabertura e o retorno ao cache de
  abertas sem duplicacao. Execucao pendente no CI, sem instalar dependencias aqui.
- A reabertura complementa a HU20 por solicitacao da equipe. A mudanca precisa
  ser refletida nos criterios publicados e validada com a cliente.
