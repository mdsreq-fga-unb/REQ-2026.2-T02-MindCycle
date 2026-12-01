# HU08 — revisão do painel de registro e fase

Issue #127. Base: `main` em `b078ff2`.

## Decisão — 01/12/2026

Arthur aprovou separar duas informações no painel: **Fase estimada pela data**
e **Sintomas comuns associados à fase…**, a partir dos sintomas do registro.
As associações educativas não substituem o resultado da HU05, não recebem
pontuação e não são apresentadas como uma segunda fase estimada.

A pontuação v3 ensaiada nesta branch foi retirada. Ela favorecia menstrual e
lútea e não distinguia as quatro fases. Os artigos consultados descrevem
associações, mas não fornecem pesos nem validam aquele classificador.

## Comportamento

- A fase e o dia do ciclo vêm da consulta compartilhada `useCiclo`, a mesma do
  cabeçalho da Hoje e da HU05. Não existe outro cálculo de fase neste painel.
- O título é **Fase estimada pela data**, com a origem **Pelas datas do seu ciclo**.
- As associações dos sintomas aparecem em grupos independentes das datas,
  inclusive quando o calendário está indisponível. Cada grupo mostra a fase
  associada e quais sintomas registrados correspondem a ela.
- Uma associação compartilhada é mostrada em cada grupo relevante, sem escolher
  uma fase por pontuação, intensidade, disposição ou ordem de seleção.
- Cólica, dor nas costas, dor nas pernas, outros sintomas e qualquer intensidade
  não mudam a fase. A disposição alta, média ou baixa também não a determina.
- Sem sintomas significa ausência registrada, não falta de seleção, e não
  presume ovulação.
- Sem estimativa pelas datas, o painel apresenta o motivo devolvido pela HU05,
  mantendo o registro. Não adivinha uma fase pelos sintomas.
- Carregamento não exibe fase provisória. Erro de consulta mantém o registro e
  oferece tentar novamente. Com dados em cache, o painel continua disponível.
- Corrigir as datas atualiza o painel pelo cache. Corrigir o registro atualiza
  sintomas e disposição sem alterar as datas.
- O app não chama o POST experimental de sintomas. O endpoint legado e a função
  antiga do shared são preservados sem alteração, por compatibilidade, e não
  participam deste fluxo.

### Catálogo de associações

O helper do app reutiliza a lista educativa da HU01 para os sintomas já
contemplados, sem duplicar essas relações. Complementa os outros itens da HU04:
dor nas pernas na menstrual; náusea, acne, desânimo, ansiedade, alteração do sono
e dificuldade de concentração na menstrual e na lútea. São associações comuns,
não exclusivas nem exaustivas, e não permitem confirmar a fase da usuária.

Os complementos se apoiam no estudo brasileiro sobre dismenorreia (2024), em
Bernstein et al. (2014), Meaden et al. (2005) e no estudo sobre acne (2014),
listados nas referências. O código não converte frequências populacionais em
probabilidades individuais. A fase folicular não recebe uma associação
artificial pela ausência de sintomas ou pela disposição alta.

## Apresentação

O registro vigente é reunido no cartão **Seu momento hoje**. Uma faixa contínua
com a cor da fase apresenta a estimativa, sua origem e o dia do ciclo. Abaixo,
a disposição e os sintomas aparecem em linhas, com intensidade escrita e
marcadores de cor; não se depende apenas de cor para comunicar os níveis.
Os marcadores decorativos ficam fora da árvore de acessibilidade.

O resumo anterior não é repetido. As ações de corrigir, fazer novo registro e
consultar o histórico são preservadas. As cores, dor nas pernas e rótulos
da HU04 já integrados não são revertidos.

## Escopo e rastreabilidade

Esta revisão NÃO cumpre literalmente o critério original da HU08, que pedia
estimar a fase somente pelos sintomas. O comportamento foi alterado com
autorização de Arthur, sem atribuir aceite à cliente. A HU05 não é alterada.

A descrição da HU08, o critério correspondente e a publicação do site precisam
ser alinhados a esta decisão. A classificação no MVP e a iteração não foram
alteradas nesta branch. Não se declara a issue concluída automaticamente.

## Referências consultadas

Fundamentam os limites discutidos; não validam um classificador de fase:

- Meaden PM, Hartlage SA, Cook-Karr J. *Timing and severity of symptoms associated
  with the menstrual cycle in a community-based sample in the Midwestern United
  States* (2005). <https://doi.org/10.1016/j.psychres.2005.01.003>.
- *Prevalence, pain intensity and symptoms associated with primary
  dysmenorrhea: a cross-sectional study* (2024).
  <https://pmc.ncbi.nlm.nih.gov/articles/PMC10840141/>.
- Bernstein MT et al. *Gastrointestinal symptoms before and during menses
  in healthy women* (2014). <https://doi.org/10.1186/1472-6874-14-14>.
- *Breast tenderness and swelling experiences related to menstrual cycles
  and ovulation in healthy premenopausal women: Secondary analysis of the
  1-year Prospective Ovulation Cohort* (2025).
  <https://doi.org/10.1371/journal.pone.0321205>.
- *Perimenstrual Flare of Adult Acne* (2014).
  <https://pmc.ncbi.nlm.nih.gov/articles/PMC4142818/>.
- *28 days later: A prospective daily study on psychological well-being
  across the menstrual cycle and the effects of hormones and oral contraceptives*
  (2025). <https://doi.org/10.1017/S003329172400357X>.
- Li K et al. *Characterizing physiological and symptomatic variation in menstrual
  cycles using self-tracked mobile-health data* (2020).
  <https://doi.org/10.1038/s41746-020-0269-8>.

## Verificação

Os testes do painel estão em
`apps/app/src/features/checkin/fase-integrada.spec.tsx`: quatro fases, três
disposições, todos os sintomas e intensidades, alterações de registro e datas,
sem sintomas, motivos de não estimativa, carregamento, cache sem rede, erro,
nova tentativa e preservação do formulário da HU04. As associações têm testes
em `apps/app/src/features/ciclo/associacoes-do-registro.spec.ts`, cobrindo os
14 sintomas, compartilhamento, ausência de sintomas, ordem e intensidades.

Nesta revisão: 378 testes do app aprovados em 49 suítes. Typecheck de todos os
workspaces e lint aprovados. Há casos de
layout empilhado para largura de 320 px e fonte ampliada em 2 vezes.
Os testes de pontuação removidos e os resultados anteriores não comprovam esta
versão. Os testes verificam o comportamento do software, não acurácia clínica.
Conferência física de TalkBack e fonte ampliada permanece separada dos testes
automatizados; gerar um bundle Android não equivale a testar um APK no aparelho.
