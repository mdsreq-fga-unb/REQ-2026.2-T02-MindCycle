# Verificação da HU29 — Gerenciamento de notificações

[Issue #135](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/135) · RF29 · RNF01 (sigilo das notificações)

## Comportamento

- Na aba **Conta**, os interruptores **Receber notificações** e **Mostrar informações do ciclo** começam desligados para uma conta nova. A API salva as duas preferências por conta. A permissão do Android é concedida por aparelho.
- Ao ativar **Receber notificações**, o app solicita a permissão do aparelho. Se a usuária fechar o diálogo ou negar a permissão, a escolha pode ficar ligada e a tela oferece **Tentar permitir notificações** e **Abrir configurações do aparelho**. Quando o Android deixa de mostrar o diálogo (`canAskAgain` falso, depois de recusas), a tela mostra só o caminho das configurações, e uma nova tentativa sem diálogo abre as configurações direto. Ao voltar ao app, a tela lê a permissão novamente.
- Ao desligar **Receber notificações**, o app tenta cancelar os agendamentos locais de imediato, antes de aguardar a API. Os demais aparelhos aplicam o desligamento quando recebem a preferência atualizada ao abrir ou voltar ao app. Reativar a opção permite novos agendamentos. Os cancelados não são restaurados. Sair da conta também limpa a agenda local.
- A composição compartilhada gera texto neutro quando os detalhes estão desligados, sem fase, sintomas ou disposição. A camada de agendamento só cria um aviso quando as notificações estão ligadas e o aparelho tem permissão.
- **Avisos já agendados (RNF01).** O texto de um aviso é fixado quando ele é agendado. Por isso o app guarda, cifrado no SecureStore, o conteúdo de cada aviso pendente (as versões neutra e com detalhes) e o horário. Quando a preferência muda, os pendentes são reescritos com o texto certo, no mesmo horário. Desligar as informações do ciclo vale na hora neste aparelho, antes da resposta da API: se a gravação falhar, os avisos ficam mais discretos que a tela, nunca menos. Ligar só reescreve depois de gravado. Um aviso que não puder ser reagendado é cancelado.

## Persistência e integração

- `GET /notificacoes/preferencias` lê as preferências da conta autenticada. `PUT /notificacoes/preferencias` grava as duas escolhas. A tabela `preferencias_notificacao` tem uma linha por usuária, criada na primeira alteração e removida junto com a conta.
- A HU29 fornece composição, agendamento e cancelamento locais. A [HU03 (#123)](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/123) gera o lembrete de registro. A [HU14 (#128)](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/128) gera o resumo do dia ([hu14-resumo-do-dia.md](hu14-resumo-do-dia.md)).

## Como a HU03 e a HU14 agendam

Todo aviso passa por `controleNotificacoes.agendar` (`apps/app/src/features/notificacoes/consulta.ts`). Nenhuma história chama o `expo-notifications` diretamente.

```ts
await controleNotificacoes.agendar(
  {
    tipo: 'lembrete', // HU03; a HU14 usa 'resumo'
    neutro: { titulo: '…', corpo: '…' }, // nunca cita fase, sintomas nem disposição
    comDetalhes: { titulo: '…', corpo: '…' }, // opcional; só aparece com a preferência ligada
  },
  { em: proximoHorario }, // Date: quem chama decide o horário
  preferencias, // as da conta, de usePreferenciasNotificacao()
);
```

- O resultado diz se o aviso foi agendado ou por que não foi (`desativadas` ou `sem-permissao`).
- Há um aviso pendente por identificador, que por padrão é o tipo. Agendar de novo o mesmo identificador substitui o anterior, então a HU14 pode refazer o resumo quando o plano do dia mudar sem afetar o lembrete da HU03.
- Um aviso vencido que o Android ainda não entregou (alarme inexato, sem a permissão de alarme exato) não é substituído por até 1h: `agendar` devolve `aguardando-entrega`. Se os detalhes forem desligados nesse intervalo, ele é cancelado.
- O payload leva só o tipo, nunca dados do ciclo.
- O cancelamento, a sincronização entre aparelhos, a limpeza ao sair da conta e a reescrita ao mudar a preferência já valem para qualquer tipo.

Cada história define o próprio horário e a regra de repetição. O gatilho é uma data única, e o app reagenda o próximo aviso a cada abertura (`apps/app/src/features/notificacoes/horario.ts`). A HU03 fixou os lembretes às 12h e às 20h, pulando o dia que já tem registro, passou um `id` por horário a `agendar` (por padrão, o id é o tipo) e começou a mostrar os avisos com o app aberto (`mostrarAvisosComAppAberto`). Ver [hu03-lembrete-de-registro.md](hu03-lembrete-de-registro.md). A HU14 fixou o resumo às 10h e às 18h, com um `id` por horário. Ver [hu14-resumo-do-dia.md](hu14-resumo-do-dia.md). Se um tipo novo for criado, ele entra em `TipoNotificacao` (`packages/shared/src/notificacoes.ts`).

## Verificação automatizada

Resultados após a correção do sigilo dos avisos já agendados. Os testes de integração da API são os do merge `ee9b1aa`: a API não mudou desde então.

| Verificação | Resultado |
| --- | --- |
| Prisma, lint e TypeScript | Passaram. O pacote compartilhado foi compilado antes da checagem de tipos. |
| `npm test` (app) | 175 passaram. |
| Testes de integração da API | 56 passaram no banco de testes, nos cenários de proposta, acolhimento, notificações e exclusão de conta. |

Os testes da HU29 cobrem os valores iniciais, a persistência e o isolamento por conta na API. No app, usam permissões e agendamentos simulados para verificar a interface, a composição neutra, o bloqueio de novos agendamentos, o cancelamento local e por sincronização, os estados da permissão (`canAskAgain`), a substituição de um aviso pelo tipo e a reescrita dos avisos pendentes quando a preferência muda.

## Verificação no Android pendente

1. Abrir **Conta** com uma conta nova e conferir os dois interruptores desligados.
2. Ativar **Receber notificações**, fechar o diálogo sem escolher e conferir a opção de tentar novamente. Negar a permissão, concedê-la nas configurações e voltar ao app para confirmar que o aviso de bloqueio desaparece.
3. Alterar as duas preferências, reabrir o app e conferir a persistência. Abrir a mesma conta em outro aparelho e conferir a sincronização.

No Expo Go, a entrega de um aviso local, o texto neutro e com detalhes, o cancelamento ao desligar e a permissão já foram conferidos com um botão de teste temporário, removido depois. Lá, a permissão é a do Expo Go, então o roteiro acima continua valendo para o APK.

## Pendências

- [x] Corrigir e rodar novamente o teste da aba **Conta** em `apps/app/src/features/proposta/proposta.spec.tsx`.
- [x] Aplicar o sigilo também aos avisos já agendados.
- [ ] Validar no Android físico o roteiro acima, incluindo os controles com fonte ampliada e leitor de tela. Validar a entrega dos avisos reais nas histórias que os geram.
