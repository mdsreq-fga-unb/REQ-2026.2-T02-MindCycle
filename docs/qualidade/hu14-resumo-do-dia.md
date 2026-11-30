# Verificação da HU14: receber resumo do dia

[Issue #128](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/128) · RF14 · RNF01 (sigilo das notificações) · RNF03 (acesso exclusivo)

## Comportamento

- Com **Receber notificações** ligado (HU29) e a permissão do aparelho concedida, o app agenda um resumo do dia às **10h** e outro às **18h**, no fuso do aparelho.
- Cada horário é um aviso próprio (`resumo-10h` e `resumo-18h`), com o próximo disparo sempre agendado. Assim, o das 18h sai mesmo que o app não seja aberto depois das 10h.
- **O que entra no resumo:** as tarefas abertas com data planejada até o dia do disparo, com as atrasadas incluídas. É o mesmo filtro do plano do dia da HU13 (`recomendar`, na API). As concluídas e as planejadas para depois ficam fora.
- **Ordem:** prazo mais próximo, depois prioridade maior, energia menor e cadastro mais antigo. É o desempate do plano do dia, mas **não é a ordem do plano**: o plano primeiro separa as tarefas em grupos pela disposição do dia (urgentes, as que cabem na disposição e as acima dela), e o resumo não usa a disposição. Com disposição baixa, as duas ordens podem divergir.
- **Sem marca de atraso:** o resumo não destaca as tarefas atrasadas (DoD 5).
- **O resumo das 18h** lista o que ainda está aberto no dia. As tarefas concluídas até lá saem dele.
- **O resumo é refeito antes de sair** ao abrir o app, ao voltar a ele e quando mudam as preferências, as tarefas ou o ciclo. A lista de tarefas é atualizada ao cadastrar, editar, concluir ou adiar uma tarefa, e também pelo reajuste da HU15. Assim, o resumo pendente acompanha o plano. Na revisão do PR #175 apareceu que o reajuste não atualizava a lista: o plano do dia invalidava a chave `['tarefas']`, que não é de nenhuma consulta. Agora ele invalida `['tarefas', 'abertas']`, a lista da aba Tarefas e do resumo. O defeito vinha da HU15 e também deixava a aba Tarefas desatualizada.
- Textos, em `apps/app/src/textos.ts` (`notificacoes.resumo`):
  - **Neutro**, quando **Mostrar informações do ciclo** está desligado. O título é "Seu dia" e o corpo, por exemplo: "3 tarefas para hoje: Revisar o relatório, Reunião do projeto e Organizar a mesa." Sem tarefas, o corpo é "Nenhuma tarefa prevista para hoje.". O texto não cita fase, sintomas nem disposição.
  - **Com detalhes**, só quando a fase é estimada: "Fase folicular (estimativa). 3 tarefas para hoje: …". A fase é a do **dia do disparo**, calculada por `situacaoDoCiclo`. Sem estimativa, vale só o texto neutro.
  - **Todas as tarefas** entram no corpo, como pede o critério de aceite. No Android, um corpo longo aparece cortado na notificação recolhida e completo ao expandi-la.
- **Sem a lista de tarefas,** por exemplo sem conexão ao abrir o app, nenhum resumo novo é agendado, porque um resumo incompleto não atende o critério. O resumo pendente fica como estava até a próxima vez que a lista chegar. O mesmo vale quando a consulta falha ao voltar ao app: a lista do cache pode ter tarefas concluídas em outro aparelho ou não ter as novas, então o resumo não é reagendado com ela.
- Com as notificações desligadas, o app não agenda o resumo nem consulta tarefas e ciclo para isso.
- **Limitações,** as mesmas da HU03:
  - se o app ficar mais de um dia sem ser aberto, só o próximo resumo de cada horário sai;
  - com o alarme inexato do Android, o aviso pode chegar alguns minutos depois do horário.

Não há mudança na API nem tabela nova. O app usa as rotas existentes `GET /tarefas`, `GET /ciclo` e `GET /notificacoes/preferencias`, que já têm e2e de acesso exclusivo (RNF03). O resumo só lista as tarefas da conta da sessão, e sair da conta apaga os avisos agendados no aparelho (HU29).

## Critérios de aceite

Da issue:

- [x] O resumo só será considerado completo quando listar todas as tarefas do dia. Coberto em `resumo-do-dia.spec.tsx`:
  - todas as tarefas abertas do dia entram, inclusive as atrasadas;
  - as concluídas e as de outro dia ficam fora;
  - sem a lista de tarefas, nada é agendado.
- [x] Com a exibição de informações do ciclo desativada, o resumo não deve apresentar fase, sintomas nem disposição (RNF01). O texto neutro não contém nenhum desses termos, e o resumo agendado com os detalhes desligados é o neutro.

Refinados pela equipe e pendentes com a cliente:

- [x] O resumo sai às 10h e às 18h, no fuso do aparelho.
- [x] As tarefas previstas são as abertas com data planejada até o dia, com as atrasadas, ordenadas por prazo, prioridade, energia e cadastro.
- [x] Sem tarefas, o resumo diz que nada está previsto.
- [x] Com as informações do ciclo ligadas, o resumo mostra a fase estimada do dia do disparo, identificada como estimativa.

## Integração com a HU29 e a HU03

O resumo é agendado por `controleNotificacoes.agendar` com o tipo `'resumo'` e um identificador por horário (`apps/app/src/features/notificacoes/resumo-do-dia.ts`). Ele herda as regras da HU29:

- um aviso pendente por identificador;
- o payload leva só o tipo;
- a reescrita quando a preferência de detalhes muda;
- o cancelamento ao desligar as notificações;
- a limpeza ao sair da conta;
- a tolerância a avisos atrasados pelo Android.

Da HU03, reaproveita:
- `proximoDisparo` e `HORAS_RESUMO`, de `horario.ts`;
- `situacaoNoDia` e `useVoltasAoApp`, de `avisos-diarios.ts`.

## Verificação automatizada

Executada em 30/11/2026, depois dos ajustes da revisão do PR #175:

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | Passou em todos os workspaces. |
| `npm run lint` | Passou. |
| `npm test` (shared e API) | 133 e 111 testes passaram. |
| `npm test` (app) | 218 testes passaram, 17 deles novos em `resumo-do-dia.spec.tsx`. `reajuste.spec.tsx` passou a conferir a chave `['tarefas', 'abertas']`. |
| `npm run test:e2e` | 362 testes passaram, com PostgreSQL local. A API não mudou nesta história. |

Os testes cobrem:

- **as tarefas previstas:** as do dia e as atrasadas, sem as concluídas nem as de outro dia; as abertas de hoje continuam previstas no dia seguinte; a ordem por prazo e prioridade;
- **o texto:** a lista completa com "e" antes da última tarefa, o singular, o texto sem tarefas, o neutro sem termos do ciclo e o com detalhes só com a fase estimada;
- **o hook, com agendador falso:**
  - antes das 10h, os dois resumos de hoje com as tarefas de hoje;
  - depois das 10h, o das 10h amanhã com as tarefas de amanhã;
  - uma tarefa nova refaz o resumo pendente;
  - o texto neutro com os detalhes desligados e a fase com os detalhes ligados;
  - nada agendado nem consultado com as notificações desligadas;
  - nada agendado sem a lista de tarefas;
  - o reajuste da HU15 refazendo o resumo: a tarefa passada para amanhã sai do resumo de hoje;
  - com a consulta das tarefas em erro, nada agendado com a lista antiga do cache.

## Ensaio no Expo Go

Em 30/11/2026, num celular Android com o Expo Go, os dois horários do resumo foram trocados temporariamente por horários alguns minutos à frente, com dois minutos entre eles. A mudança foi desfeita antes do commit. A conta usada tinha ciclo regular de 28 dias, no 21º dia (fase lútea), e 6 tarefas abertas até o dia, 3 delas atrasadas. Resultados:

- com **Mostrar informações do ciclo** ligado, o primeiro resumo chegou com "Fase lútea (estimativa)." antes da lista das tarefas;
- a opção foi desligada entre os dois disparos, e o segundo resumo chegou só com a lista, sem a fase. O resumo já agendado foi reescrito na hora (RNF01);
- os dois listaram todas as tarefas abertas até o dia, inclusive as atrasadas.

Os vídeos estão no PR. No ensaio também apareceram duas armadilhas:
- uma conta com ciclo de 36 dias, fora do modelo de fases, só recebe o texto neutro, porque não há fase estimada;
- trocar de conta apaga os avisos da conta anterior no aparelho.

## Verificação no Android pendente

1. Com **Receber notificações** ligado e a permissão concedida, cadastrar tarefas para hoje, uma delas atrasada. Conferir que o resumo das 10h ou das 18h lista todas, por prazo e prioridade. Para não esperar, adiantar o relógio do aparelho.
2. Concluir uma tarefa antes das 18h e conferir que ela não aparece no resumo das 18h.
3. Cadastrar muitas tarefas e conferir que o resumo expandido mostra todas.
4. Ligar **Mostrar informações do ciclo** com um ciclo regular e conferir a fase estimada. Desligar antes do disparo e conferir o texto neutro.
5. Desligar **Receber notificações** e conferir que nada chega. O **Não perturbe** do aparelho precisa estar desligado durante o ensaio, porque ele silencia os avisos.

## Pendências

- [x] Agendar o resumo diário respeitando a preferência e a permissão da HU29.
- [x] Listar todas as tarefas do dia e aplicar o sigilo ao texto (RNF01).
- [x] Conferir no Expo Go, em celular Android, o resumo com e sem as informações do ciclo. Os vídeos estão no PR.
- [ ] Validar com a cliente os horários fixos das 10h e das 18h e o que entra no resumo, incluindo as tarefas atrasadas.
- [ ] Validar com a cliente os títulos das tarefas no texto neutro. Com "Mostrar informações do ciclo" desligado, o RNF01 não cobre os títulos, mas um título como "Consulta ginecológica" aparece na tela bloqueada e revela o assunto.
- [ ] Outro integrante revisar os textos em `apps/app/src/textos.ts` (DoD 5).
- [ ] Validar no Android físico o roteiro acima, incluindo o leitor de tela e a fonte ampliada na notificação.
