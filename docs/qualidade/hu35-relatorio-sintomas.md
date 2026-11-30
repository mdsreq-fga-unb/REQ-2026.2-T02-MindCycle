# Verificação da HU35: exportar relatório de sintomas

Referência: [issue #126](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/issues/126).

## Comportamento

Em Meus registros, o botão "Exportar relatório de sintomas" abre a tela do
relatório. A usuária escolhe o período (últimos 30, 90 ou 180 dias; 90 por
padrão), vê o relatório e toca em "Compartilhar relatório", que abre o menu de
compartilhamento do aparelho (`Share` do React Native) com o relatório em texto.

O relatório sai de `GET /checkins/relatorio?dias=N` (1 a 365), calculado a partir
dos check-ins da HU04 por `montarRelatorioSintomas()` do shared. Ele conta dias,
não registros: vários registros no mesmo dia contam um dia só, com a maior
intensidade daquele dia. Para cada sintoma: em quantos dias apareceu, quantos
desses dias foram leves, moderados ou intensos, e o primeiro e o último dia.

Não há tabela nova: o relatório é só leitura. A exclusão em cascata dos
check-ins e dos sintomas já é coberta pelo e2e da HU36.

## Critérios de aceite (definidos pela equipe, pendentes com a cliente)

- [x] O relatório lista cada sintoma registrado no período, com a frequência em
  dias e a intensidade (`relatorio-sintomas.spec.ts`, e2e e teste do app).
- [x] O período é escolhido pela usuária e termina hoje, no fuso dela (e2e).
- [x] Só entram os dados da própria usuária; a rota não aceita outra conta e
  responde 401 sem sessão (RNF03, e2e).
- [x] O relatório só sai do aparelho quando a usuária compartilha, para quem ela
  escolher (RNF02); a tela diz isso antes do botão.
- [x] Sem registros no período, a tela diz isso sem cobrança e não oferece o
  compartilhamento (DoD 5).

## Verificação automatizada

Executada em 28/11/2026:

| Comando | Resultado |
| --- | --- |
| `npm test -w @mindcycle/shared` | 122 testes passaram (14 novos) |
| `npm test -w @mindcycle/api` | 111 testes passaram |
| `npm test -w @mindcycle/app` | 117 testes passaram (8 novos) |
| `npm run test:e2e` | 339 testes passaram (9 novos em `relatorio-sintomas.e2e-spec.ts`), com PostgreSQL local |
| `npm run typecheck` | Passou em todos os workspaces |
| `npm run lint` | Passou |

## Visualização

Sem emulador Android na máquina, a tela foi vista no navegador com Expo Web
(dependências web instaladas só para o ensaio e removidas antes do commit), com
a API local e uma conta de teste com 11 dias de registros. A troca de período
refez o relatório. No navegador embutido não há `navigator.share`, então o toque
em "Compartilhar relatório" mostrou o aviso de que não deu para abrir o
compartilhamento, sem perder o relatório, como previsto.

## Pendências humanas

- [ ] Validar com a cliente os critérios de aceite acima e o formato do relatório
  (texto puro; PDF fica para depois, se ela pedir).
- [ ] Outro integrante revisar os textos em `apps/app/src/textos.ts` (DoD 5).
- [ ] Ensaio no Android: abrir o menu de compartilhamento e enviar o relatório
  para um app de mensagem ou e-mail, com fonte normal e ampliada.
