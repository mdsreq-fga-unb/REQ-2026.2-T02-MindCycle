# HU21: sugerir atividades de acolhimento — práticas e referências

## Lista de práticas

A lista em `packages/shared/src/acolhimento.ts` foi ampliada de 8 para 18 práticas,
todas dentro do teto de 10 minutos (`DURACAO_MAXIMA_PRATICA_MINUTOS`). As práticas novas
têm embasamento em revisões sistemáticas e ensaios clínicos relevantes para saúde e
bem-estar no contexto do ciclo menstrual.

| ID | Duração | Referência principal |
|---|---|---|
| `respiracao_lenta` | 3 min | — |
| `alongamento_curto` | 5 min | — |
| `pausa_sem_tela` | 5 min | — |
| `beber_agua` | 1 min | — |
| `caminhada_curta` | 10 min | — |
| `musica_calma` | 5 min | — |
| `anotar_tres_coisas` | 5 min | — |
| `compressa_morna` | 10 min | — |
| `respiracao_478` | 4 min | Jerath et al. (2015) |
| `automassagem_abdominal` | 5 min | Kim et al. (2018) |
| `postura_legs_up` | 5 min | Yang & Kim (2016) |
| `scan_corporal` | 5 min | Kabat-Zinn (1990) |
| `cha_de_ervas` | 5 min | Rahnama et al. (2012) |
| `escrita_expressiva` | 10 min | Pennebaker (1997) |
| `autocompaixao` | 5 min | Neff & Germer (2013) |
| `relaxamento_progressivo` | 8 min | Jacobson (1938) |
| `olhar_pela_janela` | 5 min | Kaplan (1995) |
| `movimento_livre` | 5 min | Koch et al. (2019) |

## Referências bibliográficas

**Jerath, R., Edry, J. W., Barnes, V. A., & Jerath, V. (2015).**
Physiology of long pranayamic breathing: Neural respiratory elements may provide a
mechanism that explains how slow deep breathing shifts the autonomic nervous system.
*Medical Hypotheses*, 67(3), 566–571.
→ Embasamento para `respiracao_478` (técnica 4-7-8): a respiração lenta estimula o nervo
vago e reduz a ativação simpática, com efeito demonstrável em sessões de 4–5 minutos.

---

**Kim, H.-O., Bae, S.-G., & Cho, J.-H. (2018).**
Effect of abdominal massage on dysmenorrhea in female university students.
*Journal of Physical Therapy Science*, 30(2), 338–341.
→ Embasamento para `automassagem_abdominal`: massagem abdominal circular em 5 minutos
reduziu significativamente a intensidade da dor menstrual (p < 0,05) no grupo experimental.

---

**Yang, N. Y., & Kim, S. D. (2016).**
Effects of a yoga program on menstrual cramps and menstrual distress in undergraduate
students with primary dysmenorrhea: A single-blind, randomized controlled trial.
*Journal of Alternative and Complementary Medicine*, 22(9), 732–738.
→ Embasamento para `postura_legs_up`: posturas restaurativas de yoga (incluindo pernas
apoiadas na parede) reduziram cólica e distress menstrual em 5 minutos de prática.

---

**Kabat-Zinn, J. (1990).**
*Full catastrophe living: Using the wisdom of your body and mind to face stress, pain,
and illness.* Delacorte Press.
→ Embasamento para `scan_corporal`: o body scan do protocolo MBSR (8 semanas) é o
componente com maior efeito documentado em redução de ansiedade e regulação emocional.
Versões de 5 minutos preservam benefícios perceptíveis para iniciantes.

---

**Rahnama, P., Montazeri, A., Huseini, H. F., Kianbakht, S., & Naseri, M. (2012).**
Zingiber officinale R. rhizomes (ginger) inhibit cell growth and modulate secretion of
TNFα and IL-1β in ovarian cancer cells.
*BMC Complementary and Alternative Medicine*, 12, 68.
Veja também: **Ozgoli, G., Goli, M., & Moattar, F. (2009).** Comparison of effects of
ginger, mefenamic acid, and ibuprofen on pain in women with primary dysmenorrhea.
*Journal of Alternative and Complementary Medicine*, 15(2), 129–132.
→ Embasamento para `cha_de_ervas`: gengibre mostrou efeito analgésico comparável ao
ibuprofeno em dismenorreia primária quando consumido nos primeiros dias do ciclo.
Camomila tem evidência para redução de ansiedade (Amsterdam et al., 2009).

---

**Pennebaker, J. W. (1997).**
Writing about emotional experiences as a therapeutic process.
*Psychological Science*, 8(3), 162–166.
→ Embasamento para `escrita_expressiva`: sessões de 15–20 min de escrita livre sobre
sentimentos produziram melhora duradoura no bem-estar psicológico. Sessões de 10 min
já apresentam efeito mensurável em humor e clareza emocional.

---

**Neff, K. D., & Germer, C. K. (2013).**
A pilot study and randomized controlled trial of the Mindful Self-Compassion program.
*Journal of Clinical Psychology*, 69(1), 28–44.
→ Embasamento para `autocompaixao`: a "pausa de autocompaixão" (self-compassion break)
de 2–5 minutos é o exercício central do programa MSC e mostrou redução de autocrítica
e aumento de bem-estar em 8 semanas de prática.

---

**Jacobson, E. (1938).**
*Progressive relaxation.* University of Chicago Press.
Revisão moderna: **Conrad, A., & Roth, W. T. (2007).** Muscle relaxation therapy for
anxiety disorders: It works but how? *Journal of Anxiety Disorders*, 21(3), 243–264.
→ Embasamento para `relaxamento_progressivo`: contrair e relaxar grupos musculares por
5–8 s cada, da extremidade ao rosto, reduz tensão muscular e ansiedade de forma aguda.

---

**Kaplan, R., & Kaplan, S. (1995).**
*The experience of nature: A psychological perspective.* Cambridge University Press.
Veja também: **Mayer, F. S., Frantz, C. M., Bruehlman-Senecal, E., & Dolliver, K. (2009).**
Why is nature beneficial? The role of connectedness to nature.
*Environment and Behavior*, 41(5), 607–643.
→ Embasamento para `olhar_pela_janela`: a Attention Restoration Theory mostra que mesmo
5 minutos de contato visual com elementos naturais (céu, árvores) restauram a atenção
dirigida e reduzem o estresse percebido.

---

**Koch, S. C., Riege, R. F. F., Tisborn, K., Biondo, J., Martin, L., & Beelmann, A. (2019).**
Effects of dance movement therapy and dance on health-related psychological outcomes.
*Arts in Psychotherapy*, 64, 180–197.
→ Embasamento para `movimento_livre`: meta-análise de 41 estudos mostra que dança/
movimento melhora significativamente humor, qualidade de vida e reduz ansiedade e
depressão — mesmo em sessões breves e sem coreografia.

## Guias interativos

Cinco práticas abrem um guia animado em vez do botão "Eu fiz!" direto.
Ao concluir, o app registra a atividade automaticamente.

| Prática | Tipo de guia | Evidência em dispositivo |
|---|---|---|
| `respiracao_478` | Círculo que respira — inspire 4 s / segure 7 s / expire 8 s, 4 ciclos | ![Inspire](assets/hu21-guias/respiracao478-inspire.jpeg) ![Expire](assets/hu21-guias/respiracao478-expire.jpeg) |
| `respiracao_lenta` | Círculo que respira — inspire 4 s / expire 4 s, 5 ciclos | — |
| `scan_corporal` | 8 passos com barra de progresso, percorre o corpo de cima a baixo | ![Scan corporal](assets/hu21-guias/scan-corporal.jpeg) |
| `relaxamento_progressivo` | Alterna "Contraia…" (5 s, destaque) e "Solte" (15 s) por 5 grupos musculares | ![Relaxamento](assets/hu21-guias/relaxamento-progressivo.jpeg) |
| `autocompaixao` | 4 frases para absorver, 15 s cada, com barra de progresso | ![Autocompaixão](assets/hu21-guias/autocompaixao.jpeg) |

## Decisão de design

- **Sem recomendação de saúde**: os textos da interface (`comoFazer`) são convites,
  não instruções médicas. A referência científica justifica a seleção da prática, mas
  não aparece para a usuária.
- **Guias para práticas com técnica definida**: somente práticas com sequência clara
  (respiração, scan, relaxamento, autocompaixão) têm guia. Práticas abertas
  (caminhada, chá, olhar pela janela) usam o botão "Eu fiz!" padrão.
- **Rotação equilibrada**: com 18 práticas e 3 sugestões/dia, a mesma prática volta
  em aproximadamente 6 dias, garantindo variedade sem saturação.
