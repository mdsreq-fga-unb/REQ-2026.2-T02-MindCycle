# Verificacao da HU18: adiar tarefa

Referencia: [issue #81](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/81).

## Cobertura automatizada

| Camada | Arquivo | Verificacao |
|---|---|---|
| Contrato | `packages/shared/src/tarefas.spec.ts` | Data valida e recusa de campos que nao pertencem ao adiamento |
| Caixa branca | `apps/api/src/modules/tasks/tarefas.service.spec.ts` | Caminhos de autorizacao, validacao, concorrencia e propagacao de falha na transacao |
| Caixa preta da API | `apps/api/test/adiamento-tarefa.e2e-spec.ts` | HTTP com banco real: nova data, demais dados preservados, origem manual, historico, concorrencia e fuso |
| Exclusao de dados | `apps/api/test/exclusao-conta.e2e-spec.ts` | Historico removido em cascata, sem afetar outra conta |
| Interface | `apps/app/src/features/tarefas/formulario-adiamento.spec.tsx` | Motivo obrigatorio, opcao de nao detalhar, datas distintas, cancelamento, erro de rede e envio unico |

Comandos a partir da raiz, com PostgreSQL e Mailpit locais:

```bash
npm run build -w @mindcycle/shared
npm run prisma:generate -w @mindcycle/api
npm run typecheck
npm run lint
npm test
npm run test:e2e -w @mindcycle/api -- --maxWorkers=1
npm run build -w @mindcycle/api
npm exec -w @mindcycle/app -- expo export --platform android --max-workers 2 --output-dir /tmp/mindcycle-hu18-android
```

## Resultado local em 15/11/2026

Base integrada: `main` em `64bc067` (inclui HU04 e o timeout dos e2e).

- 53 testes unitarios e 223 testes e2e aprovados.
- Tipos, lint, build da API e bundle Android aprovados.
- Schema Prisma valido e sem divergencia com o banco local migrado.
- Imagem `mindcycle-api:hu18-precommit` construida com o Dockerfile do CI.
- O build apontou alertas de dependencias existentes; nenhum pacote ou lockfile foi alterado.

## Integracao com HU15

O adiamento manual usa `PATCH /tarefas/:id/adiamento`, com corpo
`{ "dataPlanejada": "AAAA-MM-DD", "motivo": "pausa" }`.
A resposta tem o mesmo formato de `Tarefa`.
O historico usa `MovimentacaoTarefa`, com datas anterior/nova, origem `usuaria`
e motivo escolhido. Movimentos antigos e automaticos mantem `motivo: null`.
Para `motivo: "outro"`, envie tambem `descricaoMotivo` com 1 a 300 caracteres
apos remover espacos das pontas. As demais opcoes nao aceitam esse campo.
A origem `reajuste` esta disponivel para HU15; as regras de reajuste e retorno
automatico nao sao implementadas pela HU18.

## Refinamento do adiamento em 01/12/2026

- Motivo opcional: pausa, imprevisto, mudanca de prioridades, mais tempo ou
  "Outro motivo". Perguntar o motivo esta "Em decisao" com a cliente (25/11) e
  nao pode virar cobranca (criterio 2), entao da para adiar sem escolher nada.
  Somente "Outro motivo" pede texto, com ate 300 caracteres.
- "Planejada para" e o dia de execucao. "Prazo" e quando a tarefa precisa
  estar pronta. Adiar muda apenas o primeiro.
- O formulario mostra o campo da nova data e uma linha do prazo
  preservada, sem repetir um resumo das datas. Se passar do limite, avisa e indica a edicao
  da tarefa para uma eventual mudanca do limite; nao muda essa data sozinha.
- O mesmo formulario aparece nos cartoes da lista, na edicao do cartao e no planejamento da Hoje.
  Na edicao, "Adiar" fica ao lado da data planejada e preserva os outros campos
  ainda nao salvos ao abrir, cancelar ou confirmar o adiamento.
- O cadastro permite escolher "Planejado para" (hoje por padrao). A API
  preserva hoje para clientes sem o novo campo e recusa planejamento passado.
  A edicao comum nao altera o planejamento; esse caminho segue no adiamento.
- As migracoes acrescentam motivo e descricao anulaveis ao historico,
  preservando os movimentos existentes. Data e motivo sao gravados na mesma transacao.

Os resultados de 15/11 acima sao historicos; nao representam o ensaio desta
interface refinada. O teste em aparelho continua necessario.

Verificacao anterior ao ajuste de texto livre e de data no cadastro, sobre `58ec354`:
209 testes de contrato/shared, 111 unitarios da API, 395 do app e 454 e2e
aprovados. Os e2e usaram apenas PostgreSQL e Mailpit locais, com o motivo
persistido no banco e os cenarios de recomendacao, reajuste e exclusao da conta.
Os testes da API e do shared foram executados antes do avanco da base, em
`b34eea2`; o merge posterior alterou apenas o app e sua documentacao. A suite
completa do app foi repetida apos essa integracao.

Apos os ajustes de texto livre e data no cadastro: 221 testes de shared,
111 unitarios da API, 403 do app e 142 e2e de tarefas, adiamento, manutencao,
recomendacao, reajuste e exclusao de conta aprovados, sobre a mesma base.
As demais suites e2e nao foram repetidas nesta segunda rodada.

Apos retirar a opcao de nao detalhar e refinar a interface: 221 testes de
shared, 427 testes do app, 111 unitarios da API e 31 e2e de adiamento aprovados.
Tipos e lint passaram em todos os workspaces. O contrato recusa
a opcao removida sem reescrever registros historicos. Os testes de edicao
cobrem a preservacao do rascunho ao cancelar e ao confirmar o adiamento.

## Pendencias humanas do DoD

- [ ] Outro integrante revisar os textos de adiamento em `apps/app/src/textos.ts`.
- [ ] Ensaiar o APK de release em aparelho fisico, conforme a [matriz Android](matriz-de-suporte-android.md).
- [ ] Conferir adiamento, cancelamento, erro de data, falha de rede e troca entre formularios de tarefas.
- [ ] Registrar capturas e resultados com fonte normal/ampliada, aparelho e commit do APK.

O bundle Android nao substitui o ensaio visual, de acessibilidade ou de desempenho no aparelho.
