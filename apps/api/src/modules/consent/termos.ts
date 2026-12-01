import type { Termos } from '@mindcycle/shared';

// HU12, RNF02: os termos descrevem a finalidade de cada tipo de dado.
// Revisão e aprovação pela cliente registradas na issue #69. As seções de
// medicações (HU30) e diagnósticos (HU34) entraram depois e aguardam a
// revisão da cliente, assim como o motivo do adiamento de tarefas (HU18).
// Mudar o texto exige nova versão, e quem aceitou a anterior aceita de novo.
export const TERMOS: Termos = {
  versao: '2026-12-01',
  secoes: [
    {
      titulo: 'Quem trata seus dados',
      texto:
        'O MindCycle guarda seus dados apenas para organizar sua rotina. Eles são acessíveis somente por você: ninguém mais, nem gestores, tem acesso.',
    },
    {
      titulo: 'Conta',
      texto:
        'Seu e-mail e sua senha servem para você entrar na sua conta e recuperar o acesso. O fuso horário do aparelho define qual é o seu dia.',
    },
    {
      titulo: 'Ciclo menstrual',
      texto:
        'As datas de início da menstruação e a duração do ciclo servem para estimar a fase em que você está e mostrar conteúdos sobre ela.',
    },
    {
      titulo: 'Sintomas e disposição',
      texto:
        'Os sintomas, suas intensidades e sua disposição servem para ordenar e reajustar as tarefas do dia de acordo com a sua capacidade real.',
    },
    {
      titulo: 'Tarefas',
      texto:
        'Título, prazo, prioridade e energia necessária de cada tarefa servem para montar a recomendação do dia. Quando você adia uma tarefa, a nova data e o motivo, se você quiser informar, ficam no histórico dela.',
    },
    {
      titulo: 'Medicações',
      texto:
        'O nome de cada medicação e se o uso é diário ou esporádico ficam guardados apenas para você consultar quando precisar informar o que usa. Eles não entram em nenhum cálculo do app.',
    },
    {
      titulo: 'Diagnósticos prévios',
      texto:
        'Os diagnósticos de saúde que você registrar, como diabetes ou enxaqueca, ficam guardados apenas para você consultar ao acompanhar seus sintomas. O app não faz diagnóstico, e eles não entram em nenhum cálculo.',
    },
    {
      titulo: 'Seus direitos',
      texto:
        'Você pode excluir sua conta a qualquer momento. A exclusão apaga todos os seus dados e revoga este consentimento.',
    },
  ],
};
