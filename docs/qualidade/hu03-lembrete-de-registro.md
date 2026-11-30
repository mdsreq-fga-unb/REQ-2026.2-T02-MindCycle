# Verificação da HU03: receber lembrete de registro

[Issue #123](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/123) · RF03 · RNF01 (sigilo das notificações)

## Comportamento

- Com **Receber notificações** ligado (HU29) e a permissão do aparelho concedida, o app agenda lembretes para registrar sintomas e disposição às **12h** e às **20h**, no fuso do aparelho.
- Cada horário é um aviso próprio (`lembrete-12h` e `lembrete-20h`), com o próximo disparo sempre agendado. Assim, o das 20h sai mesmo que o app não seja aberto depois do meio-dia.
- Se já houver um registro hoje, os lembretes que ainda faltam hoje não saem, e os dois ficam para amanhã. Ninguém é lembrado do que já fez (DoD 5). Um registro feito depois das 12h cancela o das 20h daquele dia.
- "Hoje" é a data do aparelho: só conta o registro cuja `dataLocal` é a data de hoje no aparelho. Ao voltar ao app no dia seguinte, o cache ainda traz os registros de ontem até a consulta responder, e sem conexão eles ficam lá. Esses registros não pulam os lembretes de hoje. A API calcula o "hoje" no fuso da conta, que numa viagem pode ser diferente do fuso do aparelho.
- O app agenda só o **próximo** disparo de cada horário. Ele refaz o agendamento ao abrir, ao voltar ao app e quando mudam as preferências, os registros de hoje ou o ciclo. Um registro feito pelo app atualiza os registros de hoje na hora, então os lembretes do dia passam para amanhã sem outra ação.
- Textos, em `apps/app/src/textos.ts` (`notificacoes.lembrete`):
  - **Neutro**, quando **Mostrar informações do ciclo** está desligado: "Quando quiser, conte como está hoje." O texto não cita fase, sintomas, disposição nem ciclo, para que quem veja a tela do aparelho não saiba do que se trata.
  - **Com detalhes**, só quando a fase é estimada: "Fase folicular (estimativa). Quando quiser, registre seus sintomas e sua disposição de hoje."
  - A fase é a do **dia do disparo**, calculada no app por `situacaoDoCiclo` com os inícios e o perfil do ciclo. Assim, um lembrete agendado hoje para amanhã mostra a fase de amanhã. Sem estimativa (ciclo irregular, sem início ou fora do modelo), vale só o texto neutro.
- Com o app aberto, o aviso aparece como banner e na lista de notificações, sem som e sem contador no ícone (`mostrarAvisosComAppAberto`). Ao tocar no aviso, o app abre na tela em que estava. Se estava fechado, abre na aba Início, onde fica o cartão de registro. Não há tratamento de toque que leve a uma tela específica.
- Com as notificações desligadas, o app não agenda o lembrete nem consulta registros e ciclo para isso.
- **Atraso do Android.** Sem a permissão de alarme exato, que vem negada por padrão no Android 14, o `expo-notifications` usa um alarme inexato, e o sistema pode entregar o aviso alguns minutos depois do horário. Por isso, um aviso já vencido que o sistema ainda não entregou não é substituído pelo do dia seguinte quando a usuária volta ao app (`ATRASO_TOLERADO_MS`, 1h, em `controle.ts`). Antes dessa regra, abrir o app às 12h01 cancelava o lembrete das 12h, que estava atrasado. Isso aconteceu no primeiro ensaio no Expo Go, em 30/11. Se, nesse intervalo, as informações do ciclo forem desligadas, o aviso atrasado com texto de ciclo é cancelado (RNF01). Se a usuária registrar no dia enquanto o lembrete está atrasado, ele também é trocado pelo de amanhã (`substituirAtrasado`), porque ninguém deve ser lembrado do que já fez.
- **Depois de um lembrete atrasado.** Enquanto o aviso atrasado não sai, aquele horário não tem o próximo agendado. Quando ele é entregue com o app aberto, o app agenda na hora o do dia seguinte (`aoEntregar` no `agendador.ts`). Com o app em segundo plano ou fechado, o Expo não avisa o app da entrega, e o próximo só é agendado quando a usuária voltar ao app.
- **Limitação:** cada lembrete é um aviso de data única. Se o app ficar mais de um dia sem ser aberto, só o próximo de cada horário sai, e os dos dias seguintes não estão agendados. Há um caso mais curto: se a usuária abre o app enquanto um lembrete está atrasado e só volta no dia seguinte, depois daquele horário, ela perde o lembrete desse horário no dia seguinte. O gatilho diário do sistema repetiria o mesmo texto todo dia, e o texto depende da fase e do registro de cada dia.

Não há mudança na API nem tabela nova. O app usa as rotas existentes `GET /checkins/hoje`, `GET /ciclo` e `GET /notificacoes/preferencias`, que já têm e2e de acesso exclusivo (RNF03).

## Critérios de aceite

Da issue:

- [x] Com a exibição de informações do ciclo desativada, o lembrete não deve apresentar fase, sintomas nem disposição (RNF01). Coberto em `lembrete-registro.spec.tsx`: o texto neutro não contém nenhum desses termos, e o aviso agendado com os detalhes desligados é o neutro.

Refinados pela equipe e pendentes com a cliente:

- [x] Os lembretes saem às 12h e às 20h, no fuso do aparelho.
- [x] Com um registro feito no dia, os lembretes daquele dia que ainda faltam não saem.
- [x] Com as informações do ciclo ligadas, o lembrete mostra a fase estimada do dia do disparo, identificada como estimativa.
- [x] Sem a preferência ativa ou sem a permissão do aparelho, nada é agendado.

## Integração com a HU29

Os lembretes são agendados por `controleNotificacoes.agendar` com o tipo `'lembrete'` e um identificador por horário (`apps/app/src/features/notificacoes/lembrete-registro.ts`). Para isso, a HU03 estendeu a camada da HU29:

- `agendar` aceita um `id` opcional, que por padrão continua sendo o tipo;
- o registro cifrado guarda os avisos por esse `id`;
- registros antigos, sem `id`, seguem valendo pelo tipo.

Fora isso, os lembretes herdam as regras da HU29:

- um aviso pendente por identificador, e agendar de novo substitui o anterior;
- o payload leva só o tipo;
- a reescrita do texto quando a preferência de detalhes muda;
- o cancelamento ao desligar as notificações, inclusive vindo de outro aparelho;
- a limpeza da agenda ao sair da conta.

O cálculo do horário (`proximoDisparo`, `HORAS_LEMBRETE` e `HORAS_RESUMO`) fica em `apps/app/src/features/notificacoes/horario.ts`. A fase no dia do disparo (`situacaoNoDia`) e o contador de voltas ao app (`useVoltasAoApp`) ficam em `avisos-diarios.ts`. Os dois arquivos são compartilhados com a HU14.

## Verificação automatizada

Executada em 30/11/2026, depois dos ajustes da revisão do PR #170:

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | Passou em todos os workspaces. |
| `npm run lint` | Passou. |
| `npm test` (shared e API) | 133 e 111 testes passaram. |
| `npm test` (app) | 201 testes passaram, 26 deles novos: 5 em `horario.spec.ts`, 15 em `lembrete-registro.spec.tsx` e 6 em `controle.spec.ts` (ids próprios, registro antigo e aviso atrasado pelo sistema). |
| `npm run test:e2e` | 362 testes passaram, com PostgreSQL local. A API não mudou nesta história. |

Os testes cobrem:

- o horário de hoje e de amanhã, pular o dia, e a virada de mês e de ano;
- o aviso vencido e ainda não entregue mantido até 1h, substituído depois disso ou depois de entregue, e cancelado se tiver texto de ciclo e os detalhes forem desligados;
- dois avisos do mesmo tipo convivendo, ambos reescritos sem o ciclo quando os detalhes são desligados;
- o texto neutro sem termos do ciclo;
- o texto com detalhes só com a fase estimada;
- no hook, com agendador falso:
  - os lembretes às 12h e às 20h de hoje;
  - depois do meio-dia, o das 12h para amanhã e o das 20h ainda hoje;
  - com registro feito, os dois para amanhã;
  - um registro de ontem no cache não pula os lembretes de hoje;
  - o lembrete atrasado: mantido sem registro no dia, trocado pelo de amanhã com registro, e reagendado na hora quando é entregue com o app aberto (outro tipo de aviso não mexe nele);
  - o texto neutro com os detalhes desligados;
  - a fase do dia com os detalhes ligados;
  - nada agendado nem consultado com as notificações desligadas;
  - nada agendado sem permissão.

## Ensaio no Expo Go

Em 30/11/2026, num celular Android com o Expo Go, o horário do meio-dia foi trocado temporariamente por um horário alguns minutos à frente, e um log mostrou os avisos pendentes no sistema. A mudança e o log foram removidos antes do commit. Resultados:

- os lembretes foram agendados com `agendada: true` e apareceram nos pendentes do Android, com `delivery: bestEffort`, o alarme inexato;
- o aviso foi entregue e saiu dos pendentes, e o próximo do mesmo horário passou para o dia seguinte;
- a conta testada tem ciclo de 36 dias, fora do modelo de fases, que vai até 35. Por isso o texto foi o neutro, mesmo com as informações do ciclo ligadas, como esperado.
- Com o "Não perturbe" do aparelho ligado (`interruptionFilter: 2`), os avisos foram entregues sem aparecer na tela. Na hora de conferir, ele precisa estar desligado.

## Verificação no Android pendente

1. Ligar **Receber notificações**, permitir no aparelho e deixar **Mostrar informações do ciclo** desligado. Antes das 12h, sem registro no dia, conferir que chegam os lembretes das 12h e das 20h, com o texto neutro. Para não esperar, adiantar o relógio do aparelho.
2. Fazer um registro depois das 12h e conferir que o das 20h não chega e que os de amanhã chegam.
3. Ligar **Mostrar informações do ciclo** com um ciclo regular cadastrado e conferir a fase estimada no lembrete. Desligar de novo antes do disparo e conferir o texto neutro.
4. Com o app aberto no horário de um lembrete, conferir que o aviso aparece. Tocar nele e conferir que o app volta para a tela em que estava. Com o app fechado, conferir que abre na aba Início.
5. Desligar **Receber notificações** e conferir que nada chega.

## Pendências

- [x] Agendar o lembrete diário respeitando a preferência e a permissão da HU29.
- [x] Aplicar o sigilo ao texto do lembrete (RNF01).
- [x] Conferir no Expo Go, em celular Android, a entrega do lembrete numa conta sem registro no dia, depois da correção do aviso atrasado. A gravação está no PR.
- [x] Rodar `npm run test:e2e` com o PostgreSQL local ativo.
- [ ] Validar com a cliente os horários fixos das 12h e das 20h e a regra de pular o dia.
- [ ] Outro integrante revisar os textos em `apps/app/src/textos.ts` (DoD 5).
- [ ] Validar no Android físico o roteiro acima, incluindo leitor de tela e fonte ampliada na notificação.
