import type {
  AdiamentoTarefaDto,
  AtividadeAcolhimento,
  AtividadesFavoritas,
  AtualizacaoContaDto,
  AtualizacaoTarefaDto,
  CadastroMedicacaoDto,
  CadastroDto,
  CadastroTarefaDto,
  Checkin,
  CheckinsDoDia,
  Ciclo,
  ConfirmacaoRecuperacaoDto,
  DataLocal,
  DefinicaoPinDto,
  Diagnostico,
  EntradaDto,
  EstimativaPorSintomas,
  EstimativaPorSintomasDto,
  ExclusaoContaDto,
  InicioMenstruacao,
  Medicacao,
  MensagemAcolhimentoDoDia,
  PedidoRecuperacaoDto,
  PerfilCiclo,
  PerfilCicloDto,
  PreferenciasNotificacao,
  PreferenciasNotificacaoDto,
  Pin,
  PraticaAcolhimento,
  RecomendacaoReajustada,
  RegistroAtividadeDto,
  RegistroDiagnosticoDto,
  RegistroCheckinDto,
  RelatorioSintomas,
  ComparacaoDTO,
  RetrospectivaDTO,
  SinalizacaoSobrecarga,
  SugestoesDoDia,
  Tarefa,
  Termos,
  Tokens,
  Usuaria,
} from '@mindcycle/shared';

import { pedir } from './cliente';

export const api = {
  estimarFasePorSintomas: (dados: EstimativaPorSintomasDto) =>
    pedir<EstimativaPorSintomas>('/ciclo/estimativa-sintomas', { metodo: 'POST', corpo: dados }),
  cadastrar: (dados: CadastroDto) =>
    pedir<Tokens>('/auth/cadastro', { metodo: 'POST', corpo: dados, publica: true }),
  entrar: (dados: EntradaDto) =>
    pedir<Tokens>('/auth/entrada', { metodo: 'POST', corpo: dados, publica: true }),
  pedirRecuperacao: (dados: PedidoRecuperacaoDto) =>
    pedir<void>('/auth/recuperacao', { metodo: 'POST', corpo: dados, publica: true }),
  confirmarRecuperacao: (dados: ConfirmacaoRecuperacaoDto) =>
    pedir<Tokens>('/auth/recuperacao/confirmacao', {
      metodo: 'POST',
      corpo: dados,
      publica: true,
    }),
  sair: (refreshToken: string) =>
    pedir<void>('/auth/saida', { metodo: 'POST', corpo: { refreshToken }, publica: true }),
  conta: () => pedir<Usuaria>('/conta'),
  atualizarConta: (dados: AtualizacaoContaDto) =>
    pedir<Usuaria>('/conta', { metodo: 'PATCH', corpo: dados }),
  marcarPropostaVista: () => pedir<void>('/conta/proposta-vista', { metodo: 'POST' }),
  excluirConta: (dados: ExclusaoContaDto) =>
    pedir<void>('/conta/exclusao', { metodo: 'POST', corpo: dados }),
  definirPin: (dados: DefinicaoPinDto) =>
    pedir<void>('/conta/pin', { metodo: 'PUT', corpo: dados }),
  conferirSenha: (senha: string) =>
    pedir<void>('/conta/pin/senha', { metodo: 'POST', corpo: { senha } }),
  removerPin: (senha: string) =>
    pedir<void>('/conta/pin', { metodo: 'DELETE', corpo: { senha } }),
  verificarPin: (pin: Pin) =>
    pedir<void>('/conta/pin/verificacao', { metodo: 'POST', corpo: { pin } }),
  termos: () => pedir<Termos>('/termos', { publica: true }),
  aceitarTermos: (versao: string) =>
    pedir<void>('/termos/aceite', { metodo: 'POST', corpo: { versao } }),
  ciclo: () => pedir<Ciclo>('/ciclo'),
  registrarInicio: (data: string) =>
    pedir<InicioMenstruacao>('/ciclo/inicios', { metodo: 'POST', corpo: { data } }),
  removerInicio: (id: string) => pedir<void>(`/ciclo/inicios/${id}`, { metodo: 'DELETE' }),
  informarPerfil: (dados: PerfilCicloDto) =>
    pedir<PerfilCiclo>('/ciclo/perfil', { metodo: 'PUT', corpo: dados }),
  diagnosticos: () => pedir<Diagnostico[]>('/diagnosticos'),
  registrarDiagnostico: (dados: RegistroDiagnosticoDto) =>
    pedir<Diagnostico>('/diagnosticos', { metodo: 'POST', corpo: dados }),
  removerDiagnostico: (id: string) => pedir<void>(`/diagnosticos/${id}`, { metodo: 'DELETE' }),
  medicacoes: () => pedir<Medicacao[]>('/medicacoes'),
  cadastrarMedicacao: (dados: CadastroMedicacaoDto) =>
    pedir<Medicacao>('/medicacoes', { metodo: 'POST', corpo: dados }),
  alterarMedicacao: (id: string, dados: CadastroMedicacaoDto) =>
    pedir<Medicacao>(`/medicacoes/${id}`, { metodo: 'PUT', corpo: dados }),
  excluirMedicacao: (id: string) => pedir<void>(`/medicacoes/${id}`, { metodo: 'DELETE' }),
  tarefas: () => pedir<Tarefa[]>('/tarefas'),
  tarefasConcluidas: () => pedir<Tarefa[]>('/tarefas/concluidas'),
  tarefa: (id: string) => pedir<Tarefa>(`/tarefas/${id}`),
  editarTarefa: (id: string, dados: AtualizacaoTarefaDto) =>
    pedir<Tarefa>(`/tarefas/${id}`, { metodo: 'PUT', corpo: dados }),
  excluirTarefa: (id: string) => pedir<void>(`/tarefas/${id}`, { metodo: 'DELETE' }),
  concluirTarefa: (id: string) =>
    pedir<Tarefa>(`/tarefas/${id}/conclusao`, { metodo: 'POST', corpo: {} }),
  reabrirTarefa: (id: string) =>
    pedir<Tarefa>(`/tarefas/${id}/conclusao`, { metodo: 'DELETE' }),
  cadastrarTarefa: (dados: CadastroTarefaDto) =>
    pedir<Tarefa>('/tarefas', { metodo: 'POST', corpo: dados }),
  checkinsDeHoje: () => pedir<CheckinsDoDia>('/checkins/hoje'),
  historicoCheckins: () => pedir<Checkin[]>('/checkins'),
  relatorioSintomas: (dias: number) =>
    pedir<RelatorioSintomas>(`/checkins/relatorio?dias=${dias}`),
  registrarCheckin: (dados: RegistroCheckinDto) =>
    pedir<Checkin>('/checkins', { metodo: 'POST', corpo: dados }),
  sugestoesAcolhimento: () => pedir<SugestoesDoDia>('/acolhimento/sugestoes'),
  mensagemAcolhimento: () => pedir<MensagemAcolhimentoDoDia>('/acolhimento/mensagem'),
  favoritasAcolhimento: () => pedir<AtividadesFavoritas>('/acolhimento/favoritas'),
  marcarFavorita: (pratica: PraticaAcolhimento) =>
    pedir<AtividadesFavoritas>(`/acolhimento/favoritas/${pratica}`, { metodo: 'PUT' }),
  desmarcarFavorita: (pratica: PraticaAcolhimento) =>
    pedir<AtividadesFavoritas>(`/acolhimento/favoritas/${pratica}`, { metodo: 'DELETE' }),
  atividadesDeHoje: (dataLocal?: DataLocal) =>
    pedir<AtividadeAcolhimento[]>(
      dataLocal
        ? `/acolhimento/atividades?dataLocal=${dataLocal}`
        : '/acolhimento/atividades',
    ),
  registrarAtividade: (dados: RegistroAtividadeDto) =>
    pedir<AtividadeAcolhimento>('/acolhimento/atividades', { metodo: 'POST', corpo: dados }),
  removerAtividade: (id: string) =>
    pedir<void>(`/acolhimento/atividades/${id}`, { metodo: 'DELETE' }),
  corrigirCheckin: (id: string, dados: RegistroCheckinDto) =>
    pedir<Checkin>(`/checkins/${id}`, { metodo: 'PUT', corpo: dados }),
  sinalizarSobrecarga: () =>
    pedir<SinalizacaoSobrecarga>('/sobrecarga', { metodo: 'POST' }),
  adiarTarefa: (id: string, dados: AdiamentoTarefaDto) =>
    pedir<Tarefa>(`/tarefas/${id}/adiamento`, {
      metodo: 'PATCH',
      corpo: dados,
    }),
  preferenciasNotificacao: () =>
    pedir<PreferenciasNotificacao>('/notificacoes/preferencias'),
  atualizarPreferenciasNotificacao: (dados: PreferenciasNotificacaoDto) =>
    pedir<PreferenciasNotificacao>('/notificacoes/preferencias', {
      metodo: 'PUT',
      corpo: dados,
    }),
  recomendacaoDoDia: () => pedir<RecomendacaoReajustada>('/planejamento/hoje'),
  desfazerReajuste: (tarefaId: string) =>
    pedir<RecomendacaoReajustada>(
      `/planejamento/hoje/movidas/${tarefaId}/desfazimento`,
      { metodo: 'POST' },
    ),
  retrospectivaMensal: (ano: number, mes: number) =>
    pedir<RetrospectivaDTO>(`/retrospectiva/${ano}/${mes}`),
  comparacaoMensal: (ano1: number, mes1: number, ano2: number, mes2: number) =>
    pedir<ComparacaoDTO>(`/retrospectiva/comparacao?ano1=${ano1}&mes1=${mes1}&ano2=${ano2}&mes2=${mes2}`),
};
