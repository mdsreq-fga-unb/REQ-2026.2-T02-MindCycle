# REQ-2026.2-T02-MindCycle

Repositório de projeto da disciplina de **Requisitos de Software (REQ) — Turma 02 — 2026.2**.

**MindCycle** é um aplicativo de organização de tarefas que adapta o planejamento diário
às variações de energia, foco e disposição ao longo do ciclo menstrual, desenvolvido na
disciplina de Requisitos de Software da FCTE/UnB.

📄 **Documentação publicada:** <https://mdsreq-fga-unb.github.io/REQ-2026.2-T02-MindCycle/>

---

## O que há neste repositório

Esta branch contém o **site de documentação** do projeto, feito em HTML, CSS e JavaScript
puros — sem gerador de site nem build — e publicado no GitHub Pages a cada `push` na branch
`gh-pages`. O site segue o protótipo *MindCycle — novo fluxo do site*: a página principal é a
árvore de requisitos, do problema até cada história de usuário, e as outras páginas contam
como a equipe trabalha.

A versão anterior, com o Documento de Visão dividido em Seções 1 a 15 e uma página por
iteração, fica guardada na branch `refactor/html-puro`, só para consulta. Os endereços dessas
seções continuam funcionando: o `404.html` leva cada um à página nova com o mesmo assunto.

```
.
├── index.html                     Requisitos: a árvore do problema até as histórias e o glossário com busca
├── visao/                         Visão de produto (figuras ampliáveis)
├── arquitetura/                   Arquitetura: diagrama, tecnologias e decisões
├── engenharia-de-requisitos/      Escolhas de processo e Catálogo de Metas
├── prototipo/                     Protótipo de baixa fidelidade (wireframes ligados às HUs)
├── mvp/                           Composição do MVP por característica
├── historico/                     O que mudou em cada história e RNF
├── reunioes/                      Gravações, com cada decisão no momento do vídeo
├── cronograma/                    Linha do tempo, releases e painel de fases
├── dor-e-dod/                     Definition of Ready e Definition of Done
├── priorizacao/                   Cálculo, MoSCoW e matriz impacto × esforço
├── licoes-aprendidas/             Lições de cada unidade
├── 404.html                       Página de erro; redireciona os endereços antigos
├── assets/
│   ├── css/site.css               Todo o visual (cores em variáveis no topo)
│   ├── css/prototipo.css          Os wireframes do protótipo de baixa fidelidade
│   ├── js/
│   │   ├── dados.js               Histórias, RNFs, glossário, reuniões, histórico, fases e cronograma
│   │   ├── site.js                Tema, diálogos, o detalhe da história e do RNF e o status do quadro
│   │   ├── kanban.js              Retrato do quadro kanban, GERADO pelo CI (não edite à mão)
│   │   ├── prototipo.js           As telas do protótipo de baixa fidelidade
│   │   ├── glossario.js           A busca de termos do glossário, na página Requisitos
│   │   └── requisitos.js, mvp.js, priorizacao.js, reunioes.js, historico.js, cronograma.js
│   │                              O que cada página monta a partir de dados.js
│   ├── img/                       Figuras (WebP em 480, 800 e 1280 px) e favicon
│   ├── brand/                     Marca (vem da branch main): paleta, logos, Fraunces
│   └── fonts/                     Fraunces SemiBold, subconjunto latino em WOFF2
└── .github/workflows/gh-pages.yml Publicação automática
```

## Atualização do DoD

Em `assets/js/dados.js`, edite `dodCriterios` para alterar o título, a descrição geral
e o protocolo de cada critério. A página DoR e DoD e os modais usam esse cadastro.
Preserve o `id` dos critérios existentes ao editar ou reordenar, pois ele identifica
os resultados registrados.

As histórias incluídas no MVP recebem os painéis automaticamente, com resultados
iniciais como **Não verificado**. Os RNFs exibidos vêm dos vínculos da história e dos
requisitos marcados com `todasAsHistorias`.

Para registrar uma verificação, adicione ou atualize a HU em `aplicacaoDod`.
Os resultados ficam em `criterios`, usando o ID do critério como chave.

```js
HU13: {
  versao: 'commit ou versão avaliada',
  avaliacaoExterna: 'Pendente',
  criterios: {
    '1': {
      resultado: 'Aprovado',
      executor: 'Nome',
      revisor: 'Nome',
      data: 'DD/MM/AAAA',
      evidencia: 'Referência ao resultado da verificação'
    }
  }
}
```

## Atualização do backlog

A árvore de requisitos mostra só a rastreabilidade: selecionar uma história abre o detalhe
dela no popup, como nas outras páginas. O acompanhamento do trabalho fica no
[GitHub Projects](https://github.com/orgs/mdsreq-fga-unb/projects/120), e a árvore
mostra o status de cada HU e quem está atribuída a ela a partir do retrato do quadro (veja
[Quadro kanban automático](#quadro-kanban-automático)).

O bloco `backlog` de `assets/js/dados.js` continua guardando o que não vem do quadro:

- `responsaveis` vale só para a HU cuja issue ainda não tem ninguém atribuído no quadro;
  sem nenhum dos dois, a HU aparece como **Não atribuído**.
- `itens[HU].situacao`, quando preenchida, vira uma etiqueta no detalhe da história.
- `tarefasPadrao`, `itens[HU].tarefas`, `bloqueios`, `dependencias`, `andamento` e
  `capacidadePorIteracao` eram do painel de planejamento que ficava abaixo da árvore e
  hoje não aparecem no site.

## Sobre os identificadores do Problema, OE, CP, RF e RNF

A origem dos identificadores é a **Matriz de Rastreabilidade de Requisitos v1.0**,
extraída do quadro *MindCycle – Figma* em 28/09/2026. Esse quadro é uma fotografia
histórica; o catálogo vigente fica em `assets/js/dados.js`, conforme a decisão
proposta no [PR #49](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/pull/49).
Os identificadores foram preservados:

| Nível | Conjunto válido |
|---|---|
| Problema | Sobrecarga Executiva |
| Objetivos específicos | `OE1` a `OE3` |
| Características de produto | `CP1` a `CP7` |
| Histórias de usuário | `HU01` a `HU36` |
| Requisitos não funcionais | `RNF01` a `RNF11`, **sem `RNF05`** (número não reaproveitado) |

No site, tudo isso vive num lugar só: `assets/js/dados.js`. A árvore, o MVP, o backlog, a
priorização, as reuniões, o histórico e o detalhe de cada história leem desse arquivo, então um
identificador ou uma nota alterados ali mudam em todas as páginas. Uma história nova recebe
sempre o próximo número livre, nunca um número já usado.

As referências `RFxx` da avaliação correspondem às atuais `HUxx` de mesmo número.
Regras e critérios ficam no cadastro da história responsável; `relacionadas` permite
navegar entre elas sem copiar a especificação. `regras.situacao` distingue propostas
de decisões validadas, `regras.origem` identifica o PR de origem e
`regras.pendencias` lista decisões ainda necessárias. `validadaCliente` continua
indicando a confirmação da prioridade, não a aprovação das novas regras.

Nesta revisão da issue #38 foram reaproveitadas apenas as regras de HU13/HU15, a
correção de HU17 e a apresentação das regras do PR #49. O DoD integrado pelo
[PR #51](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/pull/51) foi preservado.
O [PR #52](https://github.com/mdsreq-fga-unb/REQ-2026.2-T02-MindCycle/pull/52)
fornece os critérios, a aplicação e o cálculo da situação do DoR. O painel de
planejamento consulta esse mesmo resultado e abre seus detalhes no modal da HU.
Os motivos afetados pelos responsáveis e refinamentos foram atualizados em
14/11/2026, preservando a data da conferência retroativa e a pendência de avaliação
coletiva. Regra documentada não significa regra validada nem história pronta.

---

## Pendências para a equipe

| O que | Onde |
|---|---|
| **Registro da Iteração 5** | `registro` da iteração em `fases`, em `assets/js/dados.js`. As Iterações 6, 7 e 8 já têm compromisso, responsáveis, resultado e pendências. Falta a decisão para o ciclo seguinte nas Iterações 7 e 8, que precisa vir do grupo. |
| **Riscos sem investigação** | Página Entregas e cronograma: isolamento dos dados e arquitetura ainda não têm investigação técnica registrada. |
| **Validação do MVP consolidado com a cliente** | Páginas MVP e Priorização. A reunião de 05/10/2026 com a Dra. Cláudia Araújo Bottino tratou requisitos individuais; o conjunto do MVP e as notas ainda em hipótese aguardam a reunião de acompanhamento. |
| **Atribuições ainda incompletas** | Atribuir cada HU do MVP no Project: quem estiver atribuída à issue aparece na árvore e no detalhe da história. |
| **Conferência do DoR** | Verificação de 16/11/2026 no DoR revisado, sobre as 22 HUs do MVP de então: 21 estão prontas e falta a HU36, que não tem critérios de aceitação. A HU10, incluída no MVP depois, ainda não foi conferida no DoR (não está em `dorAtendido` nem em `aplicacaoDor`). |
| **Avaliação da usuária representativa** | Página Reuniões. O teste com a Daniela Soares cobriu usabilidade, linguagem e experiência de uso. Falta avaliar privacidade com ela, e a ordem das tarefas de HU13 não foi testada. |
| **Validação dos refinamentos da #38** | Regras nos detalhes de HU04, HU05, HU13, HU15, HU23, HU30 e HU32. A fórmula clínica e os limites das fases em HU05 continuam pendentes de revisão da cliente; a ampliação de HU23 e o formato de exportação são propostas. |
| **Token do quadro kanban** | Desde 16/11/2026 a publicação não consegue ler o Project (`gh project view 120 --owner mdsreq-fga-unb: unknown owner type`) e o site sai com o retrato antigo. Quem administra o repositório precisa gerar um token novo com leitura de projetos e da organização e salvá-lo no segredo `KANBAN_TOKEN`. |
| **RNF05** | Não existe no quadro: a numeração salta de RNF04 para RNF06. Confirmar se houve descarte e registrar, ou renumerar. |

---

## Como editar o site

Cada página é o `index.html` da pasta com o seu endereço. O conteúdo fica dentro de
`<main class="content">`; o menu lateral, a barra superior e o rodapé são iguais em todas as
páginas.

| Para mudar | Edite |
|---|---|
| Texto de Visão de produto, Engenharia de requisitos, DoR e DoD ou Lições aprendidas | O `index.html` da página |
| Uma história (nome, critérios, regras, relacionadas, nota MoSCoW, esforço, iteração) ou um RNF | `historias` ou `rnfs` em `assets/js/dados.js` |
| Responsável e status de uma HU na árvore | Nada à mão: atribua a pessoa e mova o cartão da issue no [Project](https://github.com/orgs/mdsreq-fga-unb/projects/120) (veja [Quadro kanban automático](#quadro-kanban-automático)). Um login novo na equipe entra em `pessoas`, em `assets/js/dados.js` |
| Capacidade, bloqueio ou exceção operacional do backlog | `backlog` em `assets/js/dados.js` (`backlog.responsaveis` só vale para a HU sem ninguém atribuído no quadro) |
| Uma reunião nova ou uma decisão | `reunioes` em `assets/js/dados.js` (código do vídeo no YouTube e o segundo de cada decisão) |
| Uma alteração no histórico | `historico` em `assets/js/dados.js` |
| A iteração atual ou as histórias prontas pelo DoR | `iteracaoAtual` e `dorAtendido` em `assets/js/dados.js` |
| Iterações, planejado e realizado, evidências e técnicas de cada fase | `fases` em `assets/js/dados.js` |
| Um risco investigado ou ainda aberto | `riscos` em `assets/js/dados.js` |
| Riscos investigados | Tabela no `index.html` de `cronograma/` |
| O quadro kanban da página Entregas e cronograma | Nada à mão: mude o [Project](https://github.com/orgs/mdsreq-fga-unb/projects/120). O site refaz o retrato sozinho (veja [Quadro kanban automático](#quadro-kanban-automático)); para ver localmente, rode `python3 .github/scripts/atualizar_kanban.py` (com o `gh` autenticado com o escopo `project`), que regrava `assets/js/kanban.js` |
| Uma tela do protótipo de baixa fidelidade | `TELAS` em `assets/js/prototipo.js` |
| Um termo do glossário | `glossario` em `assets/js/dados.js` (termo, definição e os códigos das HUs e RNFs em que aparece) |
| Cores e espaçamentos | As variáveis no topo de `assets/css/site.css` |

Os comentários no topo de `assets/js/dados.js` explicam cada campo.

### Revisão dos RNFs — issue #39

Os detalhes dos RNFs apresentam `criterio` (resumo), `condicoes`, `verificacao`,
`situacao` e `fontes`. São campos opcionais: os requisitos sem detalhamento continuam
abrindo normalmente. O protocolo compartilhado de desempenho fica uma única vez em
`protocolosRnf.desempenhoAndroid`; RNF06, RNF07 e RNF08 o referenciam por `protocoloComum`.
Para consultar, abra os RNFs na árvore ou por links como `…/#RNF06`.

Os protocolos avaliam o **aplicativo React Native para Android**. Testar este Pages
em navegador verifica a documentação, sem comprovar desempenho, contraste ou
compatibilidade do produto. Os resultados reais ficam no registro do DoD da respectiva história de usuário;
documentar um protocolo não equivale a executá-lo.

A meta de três toques depende de ensaio do protótipo e depois do app. A matriz de
aparelhos/versões Android e as decisões técnicas de criptografia permanecem pendentes.
Minimização, transparência e criptografia recuperam a proposta histórica `RNF-novo`,
distribuída entre RNF02 e RNF03 sem criar identificador adicional, e aguardam validação.

Esta revisão considera a aplicação de RNF04/RNF08 à HU02 proposta no PR #49 e
preserva a separação dos fluxos. Os refinamentos de HU04 na #38 devem ser conferidos
na integração. A cobertura de RNF03 também atende ao apontamento da #37; os registros
do DoR propostos no PR #52 precisarão ser sincronizados, sem marcar histórias como
prontas automaticamente. As mudanças por RNF e os novos vínculos das HUs constam no Histórico.

Uma história ou um RNF abre de qualquer página com `#` e o código no endereço — por exemplo,
`…/priorizacao/#HU13` ou `…/#RNF04`. Uma reunião abre com o código do vídeo
(`…/reunioes/#PKoWLngGSRg`); as figuras da Visão, com `#figura-1` a `#figura-3`; o Catálogo de
Metas, com `…/engenharia-de-requisitos/#metas`.

### Acrescentar uma página

1. Copie a pasta de uma página parecida com o novo nome e troque o `<title>`, a trilha
   (`<div class="crumb">`) e o conteúdo de `<main>`.
2. Inclua o link no menu (`<nav class="menu">`) de **todas** as páginas, inclusive o
   `404.html`, e marque a nova com `class="navb on"` e `aria-current="page"`.

## Rodando localmente

Não há build nem dependências. Sirva a pasta:

```bash
python3 -m http.server 8000
```

e abra `http://localhost:8000/`. O `404.html` e os redirecionamentos dos endereços antigos só
funcionam no GitHub Pages.

## Publicação

O workflow `.github/workflows/gh-pages.yml` publica os arquivos do site (tudo menos o
README, `.github` e `.claude`) no GitHub Pages a cada `push` na branch `gh-pages`, e também
sob demanda (*Run workflow*).

> **Configuração necessária uma única vez:** em **Settings → Pages**, definir
> **Source: GitHub Actions**.

### Quadro kanban automático

O quadro da página Entregas e cronograma é um retrato do
[Project](https://github.com/orgs/mdsreq-fga-unb/projects/120). Como o Project é privado, a
publicação lê o quadro com um token guardado no segredo `KANBAN_TOKEN` e refaz o retrato antes
de publicar. Isso acontece a cada publicação, e o workflow
`.github/workflows/atualizar-quadro-kanban.yml` dispara uma publicação quando um PR é aprovado,
quando um PR entra na `main`, quando uma issue muda (aberta, fechada, atribuída...) e às 8h, 11h,
14h, 17h e 20h, para o que muda só no Project. Esse workflow fica igual na `main` e na `gh-pages`:
mude os dois juntos. Sem o segredo, ou se a leitura falhar, o site sai com o retrato que está no
repositório, e a execução da publicação mostra o aviso **Quadro kanban não atualizado** com o motivo.

O mesmo retrato alimenta a árvore de requisitos. O `site.js` liga cada issue à história pelo
código do título — `[RF04 · HU04] …` é a HU04, `[RF06 · RF07] …` são a HU06 e a HU07 — e mostra
na folha da HU o status da coluna (Backlog, Pronta, Em andamento, Em revisão, Concluída) e quem
está atribuída à issue, que também aparece em **Quem faz** no planejamento e no detalhe da
história. A característica (CP) segue as HUs do MVP dela: concluída quando todas estão em Done,
em andamento quando alguma já começou. Assim, criar a issue de uma HU com esse código no título
e atribuir alguém basta: a próxima publicação cita a pessoa e o status na documentação. A HU
precisa existir em `historias`, em `assets/js/dados.js`, para aparecer na árvore.

> **Configuração necessária uma única vez:** criar um token *classic* em
> **Settings → Developer settings → Personal access tokens** só com o escopo `read:project` e
> salvá-lo em **Settings → Secrets and variables → Actions** do repositório como
> `KANBAN_TOKEN`. O token é de uma pessoa: se ele expirar ou for revogado, o quadro para de
> atualizar até que outro seja salvo.

---

## Equipe

| Integrante | Papéis |
|---|---|
| Ana Luisa Vieira Nunes | Gerente de Projeto · Analista de Requisitos (Gestora do Fluxo Kanban) |
| Allan Kelvin Dias Gomes Monteiro | Analista de Requisitos · Analista de Dados |
| Tiago Santos Bittencourt | Gerente de Projeto · Desenvolvedor Backend (Responsável pelo Backlog) |
| Gustavo Silva Rodrigues | Desenvolvedor Frontend · Analista de QA |
| Luana Carvalho de Almeida | Analista de Dados · Analista de Requisitos |
| Pedro Ian Guedes de Carvalho | Analista de QA · Analista de Dados |
| Arthur Palhares | Desenvolvedor Frontend · Analista de Requisitos |

## Marca

Os logos, a paleta e a tipografia vêm de `assets/brand/`, mantido na branch `main`.
O site usa o ícone da lua no menu lateral e a **Fraunces SemiBold** nos títulos —
subconjunto latino em WOFF2, 24 KB, servido pelo próprio site. As cores da marca que não
alcançavam 4,5:1 de contraste em texto foram escurecidas: Rose `#EC6F9C` → `#B84371`, Plum
`#8A5C77` → `#6E4A5F`.
