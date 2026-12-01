# HU08 - estimativa experimental pelos sintomas

Issue #127. Base atual: `main` em `82612e9`, incluindo a interface e as
microinteracoes do PR #180, alem dos lembretes e resumos dos PRs #170 e #175.
Registro tecnico do prototipo em 30/11/2026.

## Contrato atual

- A tela Hoje usa o registro vigente da HU04, sem outro formulario de sintomas.
- Salvar ou corrigir o registro aciona `POST /ciclo/estimativa-sintomas`, enviando
  somente IDs de sintomas. Datas, disposicao e duracao do ciclo nao entram.
- A HU05 continua separada, assim como calendario e recomendacoes. Nao ha
  fallback para datas quando faltam marcadores ou a consulta falha.
- A rota exige sessao e termos vigentes e recusa campos extras e sintomas invalidos.
- A HU04 continua salvando sintomas e intensidades pelo fluxo existente. A
  estimativa nao e persistida e nao cria tabela ou migration.
- A intensidade continua visivel, mas nao vira um peso inventado na estimativa.
- Nao ha percentual de chance, diagnostico, fertilidade ou contracepcao.

## Regra proposta: hu08-compatibilidade-v2

Reutiliza `SINTOMAS_COMUNS_POR_FASE`, o rascunho da HU01. A regra inversa e uma
proposta de prototipo, nao um algoritmo extraido ou validado pelos artigos.

1. Sem sintomas: nao atribui fase e devolve lista vazia.
2. Havendo sintoma sem associacao no rascunho: mantem as quatro possibilidades
   abertas e explica que a tabela nao distingue as fases. Isso NAO significa
   associacao comprovada desse sintoma com todas elas.
3. Para sintomas com associacoes, calcula a intersecao das fases.
4. Uma fase em comum: sugestao experimental unica.
5. Mais de uma em comum: mostra essas possibilidades, sem escolher por datas.
6. Sem fase em comum: mostra a uniao das fases relacionadas aos sinais mistos,
   sem dizer que uma delas foi confirmada.

**Limite importante:** a tabela atual nao possui marcadores exclusivos das
fases folicular e ovulatoria. Elas podem aparecer entre as possibilidades, mas
nao como sugestoes unicas. Os testes verificam o software, nao a acuracia clinica.
O primeiro criterio da issue #127 ainda exige uma das quatro fases como resposta
unica; a implementacao permite varias possibilidades, conforme a decisao da equipe.

## Referencias e alcance

- Meaden PM, Hartlage SA, Cook-Karr J. *Timing and severity of symptoms associated
  with the menstrual cycle in a community-based sample in the Midwestern United
  States*. Psychiatry Research. 2005;134(1):27-36.
  <https://doi.org/10.1016/j.psychres.2005.01.003>.
  Descreve sintomas ao longo do ciclo; nao valida esta regra inversa.
- Li K et al. *Characterizing physiological and symptomatic variation in menstrual
  cycles using self-tracked mobile-health data*. npj Digital Medicine. 2020;3:79.
  <https://doi.org/10.1038/s41746-020-0269-8>.
  Analisa variacao em dados autorregistrados; nao fornece o nosso classificador.

## Interface

- Painel integrado ao registro da HU04, sem tela de comparacao de estilos.
- Intensidade e disposicao em tons progressivos de rosa, com rotulos e contraste AA.
- Dor nas pernas adicionada e Inchaco renomeado para Inchaco generalizado,
  preservando os IDs dos sintomas existentes e as animacoes da nova UI.

## Verificacao

- Shared: 186 testes aprovados, incluindo cada sintoma isoladamente e as
  possibilidades de sinais mistos ou sem associacao, sem pesos nem desempate.
- App: 316 testes aprovados em 43 suites, com encerramento normal. Cobrem sintomas sem HU05,
  correcao do registro, resposta atrasada, falha de rede, cores e
  contraste AA das tres intensidades.
- API: 111 testes unitarios aprovados em nove arquivos.
- HTTP: 89 testes aprovados em tres arquivos (40 de registro, 49 de estimativa
  e ciclo). Incluem salvar e recuperar dor nas pernas com intensidade no registro
  vigente, consentimento, isolamento entre contas e regressao da HU05.
- Tipos e lint dos workspaces e build da API aprovados.
- Exportacao do bundle Android aprovada. Testes HTTP executados no PostgreSQL local.
- RNF04: o registro exige disposicao, um sintoma e confirmacao no cenario minimo;
  a HU08 nao acrescenta outro toque. Rolagem e casos mais longos precisam de
  verificacao no aparelho, nao so contagem de eventos no teste.

Conferencia manual pendente: Android, fonte ampliada, TalkBack e evidencia no APK.
A exportacao do bundle nao substitui a verificacao de um APK no dispositivo.
