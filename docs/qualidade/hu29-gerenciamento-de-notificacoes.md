# Verificação da HU29 — Gerenciamento de notificações

[Issue #135](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/135) · RF29 · RNF01 (sigilo das notificações)

## Comportamento

- Na aba **Conta**, os interruptores **Receber notificações** e **Mostrar informações do ciclo** começam desligados para uma conta nova. A API salva as duas preferências por conta. A permissão do Android é concedida por aparelho.
- Ao ativar **Receber notificações**, o app solicita a permissão do aparelho. Se a usuária fechar o diálogo ou negar a permissão, a escolha pode ficar ligada e a tela oferece **Tentar permitir notificações** e **Abrir configurações do aparelho**. Ao voltar ao app, a tela lê a permissão novamente.
- Ao desligar **Receber notificações**, o app tenta cancelar os agendamentos locais de imediato, antes de aguardar a API. Os demais aparelhos aplicam o desligamento quando recebem a preferência atualizada ao abrir ou voltar ao app. Reativar a opção permite novos agendamentos. Os cancelados não são restaurados. Sair da conta também limpa a agenda local.
- A composição compartilhada gera texto neutro quando os detalhes estão desligados, sem fase, sintomas ou disposição. A camada de agendamento só cria um aviso quando as notificações estão ligadas e o aparelho tem permissão.

## Persistência e integração

- `GET /notificacoes/preferencias` lê as preferências da conta autenticada. `PUT /notificacoes/preferencias` grava as duas escolhas. A tabela `preferencias_notificacao` tem uma linha por usuária, criada na primeira alteração e removida junto com a conta.
- A HU29 fornece composição, agendamento e cancelamento locais. A [HU03 (#123)](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/123) vai gerar o lembrete de registro. A [HU14 (#128)](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/128) vai gerar o resumo diário.

## Verificação automatizada

Resultados reportados pelo Coder Review após o merge `ee9b1aa`.

| Verificação | Resultado |
| --- | --- |
| Prisma, lint e TypeScript | Passaram. O pacote compartilhado foi compilado antes da checagem de tipos. |
| `npm test` | Pacote compartilhado e API passaram. No app, 160 testes passaram e 1 falhou. O teste de navegação para a proposta renderiza **Conta** sem o contexto de consulta que a seção de notificações usa. |
| Testes de integração da API | 56 passaram no banco de testes, nos cenários de proposta, acolhimento, notificações e exclusão de conta. |

Os testes da HU29 cobrem os valores iniciais, a persistência e o isolamento por conta na API. No app, usam permissões e agendamentos simulados para verificar a interface, a composição neutra, o bloqueio de novos agendamentos e o cancelamento local e por sincronização.

## Verificação no Android pendente

1. Abrir **Conta** com uma conta nova e conferir os dois interruptores desligados.
2. Ativar **Receber notificações**, fechar o diálogo sem escolher e conferir a opção de tentar novamente. Negar a permissão, concedê-la nas configurações e voltar ao app para confirmar que o aviso de bloqueio desaparece.
3. Alterar as duas preferências, reabrir o app e conferir a persistência. Abrir a mesma conta em outro aparelho e conferir a sincronização.

## Pendências

- [ ] Corrigir e rodar novamente o teste da aba **Conta** em `apps/app/src/features/proposta/proposta.spec.tsx`.
- [ ] Aplicar o sigilo também aos avisos já agendados. Hoje, desligar apenas **Mostrar informações do ciclo** afeta a composição de novos avisos. Um aviso pendente pode manter o texto detalhado.
- [ ] Validar no Android físico o roteiro acima, incluindo os controles com fonte ampliada e leitor de tela. Validar a entrega dos avisos reais nas histórias que os geram.
