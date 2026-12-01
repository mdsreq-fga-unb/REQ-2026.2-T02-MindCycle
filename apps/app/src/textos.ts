import {
  CodigoErro,
  MODELO_FASES,
  type Fase,
  type IdConteudo,
  type MensagemAcolhimentoId,
  type MotivoSemFase,
  type MotivoAdiamento,
  type PraticaAcolhimento,
  type Sintoma,
  SENHA_MINIMO,
} from '@mindcycle/shared';

function duracaoPorExtenso(minutos: number): string {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (horas === 0) {
    return `${resto} min`;
  }
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}

const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const DIAS_DA_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const NOMES_FASE = {
  menstrual: 'Menstrual',
  folicular: 'Folicular',
  ovulatoria: 'Ovulatória',
  lutea: 'Lútea',
} satisfies Record<Fase, string>;

/** "A", "A e B", "A, B e C". */
function listaPorExtenso(itens: string[]): string {
  if (itens.length <= 1) {
    return itens.join('');
  }
  return `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}`;
}

/** "1 dia", "3 dias". */
function emDias(dias: number): string {
  return dias === 1 ? '1 dia' : `${dias} dias`;
}

/** "a, b e c", em minúsculas, para listas no meio da frase. */
function emLista(nomes: string[]): string {
  const itens = nomes.map((n) => n.toLowerCase());
  const ultimo = itens.pop() ?? '';
  return itens.length ? `${itens.join(', ')} e ${ultimo}` : ultimo;
}

// Todo texto exibido à usuária mora aqui, para a revisão de linguagem
// acolhedora do DoD (critério 5): sem cobrança, culpa ou contador de falhas.
export const textos = {
  faseDoRegistro: {
    tituloCartao: 'Seu momento hoje',
    titulo: 'Fase estimada pela data',
    origem: 'Pelas datas do seu ciclo.',
    diaDoCiclo: (dia: number) => `Dia ${dia} do ciclo`,
    registro: 'Seu registro de hoje',
    associacao: (fase: string) => `Sintomas comuns associados à fase ${fase.toLowerCase()}`,
    sintomasAssociados: (sintomas: string[]) => `No seu registro: ${emLista(sintomas)}.`,
    carregando: 'Consultando seu ciclo',
    consultando: 'Buscando as datas que você informou.',
    semEstimativa: 'Ainda não foi possível estimar sua fase',
    semSintomas: 'Você registrou estar sem sintomas.',
    semDados: 'As datas do seu ciclo ainda não estão disponíveis.',
    erro: 'Não foi possível consultar as datas agora. Seu registro continua salvo.',
    contexto: 'As associações dos sintomas não confirmam a fase nem alteram a estimativa pelas datas.',
  },
  marca: {
    nome: 'MindCycle',
    slogan: 'Produtividade no ritmo do seu ciclo.',
  },
  entrar: {
    titulo: 'Que bom te ver',
    email: 'E-mail',
    senha: 'Senha',
    botao: 'Entrar',
    esqueciSenha: 'Esqueci minha senha',
    irParaCadastro: 'Ainda não tem conta? Criar conta',
  },
  // HU26
  recuperar: {
    titulo: 'Vamos recuperar seu acesso',
    subtitulo:
      'Tudo bem, acontece. Enviamos um código para o seu e-mail e você escolhe uma nova senha. Seu histórico continua aqui.',
    email: 'E-mail',
    enviarCodigo: 'Enviar código',
    tituloCodigo: 'Confira seu e-mail',
    codigoEnviado: (email: string) =>
      `Enviamos um código para ${email}, se ele estiver cadastrado.`,
    codigo: 'Código de 6 dígitos',
    novaSenha: 'Nova senha (mínimo de 8 caracteres)',
    redefinir: 'Redefinir senha',
    reenviar: 'Reenviar código',
    reenviado:
      'Pedido feito. O código pode levar um minutinho para chegar; olhe também o spam.',
    voltar: 'Voltar',
  },
  cadastro: {
    titulo: 'Criar sua conta',
    subtitulo: 'Seu histórico fica só com você.',
    email: 'E-mail',
    senha: 'Senha',
    // O requisito fica embaixo do campo e muda enquanto a pessoa digita.
    requisito: {
      faltam: (n: number) =>
        `Pelo menos ${SENHA_MINIMO} caracteres · ${n === 1 ? 'falta 1' : `faltam ${n}`}`,
      cumprido: `Pelo menos ${SENHA_MINIMO} caracteres`,
      lidoCumprido: `Requisito cumprido: pelo menos ${SENHA_MINIMO} caracteres`,
    },
    erros: {
      senhaCurta: (n: number) =>
        `A senha precisa de pelo menos ${SENHA_MINIMO} caracteres. ${n === 1 ? 'Falta 1' : `Faltam ${n}`}.`,
      emailInvalido: 'Confira o e-mail. Ele precisa ser como nome@exemplo.com.',
    },
    botao: 'Criar conta',
    irParaEntrar: 'Já tem conta? Entrar',
  },
  // HU27: o objetivo do sistema, do "Sobre o projeto" do README.
  proposta: {
    titulo: 'Boas-vindas ao MindCycle',
    introducao:
      'Um jeito de organizar suas tarefas que acompanha o seu ritmo, em vez de tratar todos os dias como iguais.',
    dica: 'Toque em cada parte para ver como ela funciona.',
    // Dados fixos das prévias de cada tela: só ilustram, não são da usuária.
    exemplos: {
      email: 'ana@exemplo.com',
      tarefas: [
        { titulo: 'Revisar o relatório', detalhe: 'Prazo: 05/12 · Energia alta' },
        { titulo: 'Responder os e-mails', detalhe: 'Prazo: 01/12 · Energia baixa' },
      ],
    },
    // Um ponto por aba do app, na ordem da barra de abas. A prévia de cada um
    // é desenhada em features/proposta/miniaturas.
    itens: [
      {
        id: 'hoje',
        aba: 'Hoje',
        titulo: 'Um dia do tamanho da sua energia',
        texto:
          'O plano de hoje leva em conta como você está e pode ficar mais leve quando o dia pesa.',
        passos: [
          'Conte como você está: escolha sua disposição e marque o que está sentindo.',
          'Veja suas tarefas de hoje numa ordem sugerida pela sua disposição, pelos prazos e pelas prioridades.',
          'Se o dia pesar, avise que está sobrecarregada. O que pede mais energia pode ficar para amanhã, com o mesmo prazo.',
        ],
      },
      {
        id: 'ciclo',
        aba: 'Ciclo',
        titulo: 'Seu ciclo, fase a fase',
        texto: 'Acompanhe o dia e a fase do seu ciclo, sempre como uma estimativa, sem diagnóstico.',
        passos: [
          'Conte quando começou sua última menstruação e quantos dias o ciclo costuma durar. O app mostra o dia do ciclo e a fase estimada.',
          'Quando a menstruação começar de novo, toque em "Minha menstruação começou" para registrar o novo início.',
          'No calendário, cada dia mostra a cor e a inicial da fase. Embaixo, textos curtos ajudam a entender o seu momento.',
        ],
      },
      {
        id: 'tarefas',
        aba: 'Tarefas',
        titulo: 'Descanso também faz parte',
        texto:
          'Oscilar ao longo do ciclo é normal. Aqui não tem pontuação nem contagem do que ficou para depois.',
        passos: [
          'Crie uma tarefa e conte a prioridade, o prazo e quanta energia ela pede.',
          'Quando terminar, conclua a tarefa. As concluídas ficam numa lista à parte.',
          'Precisa de outro dia? Adie para a data que fizer sentido, sem aviso de atraso.',
        ],
      },
      {
        id: 'acolhimento',
        aba: 'Acolhimento',
        titulo: 'Um respiro quando precisar',
        texto: 'Práticas curtas de cuidado para o dia, como um convite, nunca como tarefa.',
        passos: [
          'Veja as práticas sugeridas para hoje, cada uma com o tempo que leva.',
          'Cada cartão explica, em poucas palavras, como fazer. Fazer ou não é escolha sua.',
          'As sugestões mudam a cada dia, e nada disso fica registrado.',
        ],
      },
      {
        id: 'conta',
        aba: 'Conta',
        titulo: 'Seus dados ficam com você',
        texto:
          'O que você registra sobre o ciclo e os sintomas é só seu, longe de gestores ou de qualquer outra pessoa.',
        passos: [
          'Proteja o app com um PIN: quatro dígitos ou quatro toques nas pétalas de uma flor.',
          'Releia quando quiser os termos de uso, que explicam como seus dados são usados.',
          'Se decidir sair de vez, exclua a conta e tudo o que você registrou é apagado.',
        ],
      },
    ] as const,
    onde: (aba: string) => `Na aba ${aba}`,
    abrir: 'Ver como funciona',
    fechar: 'Mostrar menos',
    // O leitor de tela lê o ponto inteiro de uma vez e anuncia se está aberto.
    rotuloPonto: ({ aba, titulo, texto }: { aba: string; titulo: string; texto: string }) =>
      `${titulo}. ${texto} Na aba ${aba}.`,
    dicaPonto: 'Mostra ou esconde os passos desta parte do app',
    comecar: 'Começar',
    consultar: 'Sobre o MindCycle',
    voltar: 'Voltar à conta',
  },
  termos: {
    titulo: 'Antes de começar',
    consultar: 'Termos de uso',
    versao: (versao: string) => `Versão ${versao}`,
    voltar: 'Voltar à conta',
    carregando: 'Carregando os termos...',
    subtitulo:
      'Leia como seus dados são usados. Nada é registrado antes do seu aceite.',
    botao: 'Li e aceito',
    sair: 'Agora não, sair',
  },
  abas: {
    hoje: 'Hoje',
    ciclo: 'Ciclo',
    tarefas: 'Tarefas',
    acolhimento: 'Acolhimento',
    conta: 'Conta',
  },
  hoje: {
    titulo: 'Hoje',
    /** "Segunda, 30 de novembro · fase lútea, dia 21"; sem fase, só a data. */
    subtitulo: (diaDaSemana: number, dia: number, mes: number, fase?: Fase, diaDoCiclo?: number) => {
      const data = `${DIAS_DA_SEMANA[diaDaSemana]}, ${dia} de ${MESES[mes - 1].toLowerCase()}`;
      return fase && diaDoCiclo
        ? `${data} · fase ${NOMES_FASE[fase].toLowerCase()}, dia ${diaDoCiclo}`
        : data;
    },
    // HU13
    plano: {
      titulo: 'Suas tarefas de hoje',
      subtitulo: 'Uma ordem sugerida para o seu dia, pela sua disposição, pelos prazos e pelas prioridades.',
      carregando: 'Preparando suas tarefas de hoje...',
      disposicao: (nivel: string) => `Considerando sua disposição ${nivel.toLowerCase()}.`,
      disposicaoAssumida:
        'Você ainda não registrou sua disposição hoje, então consideramos média. Se quiser, registre como você está.',
      vazio: {
        titulo: 'Nada planejado para hoje',
        texto: 'As tarefas aparecem aqui no dia planejado para elas.',
      },
      posicao: (numero: number) => `${numero}ª`,
      rotuloItem: (numero: number, titulo: string) => `${numero}ª tarefa sugerida: ${titulo}`,
      avisoAdiamento:
        'Esta tarefa pede mais energia do que a sua disposição de hoje. Se precisar, ela pode ser adiada.',
    },
  },
  // HU15. O reajuste cuida do dia, sem contador nem cobrança: a tarefa só muda
  // de dia, com o mesmo prazo, e a usuária decide se traz de volta.
  reajuste: {
    titulo: 'Ficaram para amanhã',
    explicacao:
      'Pedem mais energia do que a sua disposição de hoje. O prazo continua o mesmo.',
    diaLivre:
      'Pela sua disposição de hoje, as tarefas ficaram para amanhã. Se quiser, traga alguma de volta.',
    trazer: 'Trazer para hoje',
    rotuloTrazer: (titulo: string) => `Trazer a tarefa ${titulo} para hoje`,
    trazida: (titulo: string) => `${titulo} voltou para hoje.`,
    naoTrazida: (titulo: string) =>
      `${titulo} mudou de lugar enquanto você tocava. Sua lista será atualizada.`,
  },
  // HU04
  checkin: {
    titulo: 'Como você está agora?',
    subtitulo: 'Registre quando quiser. Se algo mudar no dia, é só fazer outro registro.',
    carregando: 'Carregando seu registro de hoje...',
    disposicao: {
      rotulo: 'Sua disposição',
      niveis: { 1: 'Baixa', 2: 'Média', 3: 'Alta' },
    },
    sintomas: {
      rotulo: 'O que você está sentindo?',
      dica: 'Um toque marca como leve. Toque de novo para moderada, intensa ou para desmarcar.',
      semSintomas: 'Sem sintomas',
      semSintomasDica: 'Marque se não está sentindo nenhum sintoma agora.',
      // Lista provisória: a cliente ainda vai revisá-la (reunião de 05/10).
      nomes: {
        colica: 'Cólica',
        dor_de_cabeca: 'Dor de cabeça',
        dor_nas_costas: 'Dor nas costas',
        dor_nas_pernas: 'Dor nas pernas',
        sensibilidade_nos_seios: 'Sensibilidade nos seios',
        inchaco: 'Inchaço generalizado',
        nausea: 'Enjoo',
        acne: 'Acne',
        cansaco: 'Cansaço',
        desanimo: 'Desânimo',
        irritabilidade: 'Irritabilidade',
        ansiedade: 'Ansiedade',
        alteracao_do_sono: 'Alteração do sono',
        dificuldade_de_concentracao: 'Dificuldade de concentração',
      } satisfies Record<Sintoma, string>,
      intensidades: { 1: 'leve', 2: 'moderada', 3: 'intensa' },
      // Dito pelo leitor de tela depois de cada toque no sintoma.
      anuncio: (nome: string, intensidade?: string) =>
        intensidade ? `${nome}, ${intensidade}` : `${nome}, desmarcado`,
    },
    registrar: 'Registrar',
    salvarCorrecao: 'Salvar correção',
    cancelar: 'Cancelar',
    disposicaoVazia: 'Escolha como está a sua disposição para registrar.',
    sintomasVazios: 'Marque o que está sentindo ou toque em "Sem sintomas".',
    registrado: 'Registro salvo. Obrigada por se escutar.',
    corrigido: 'Registro corrigido.',
    hoje: {
      titulo: 'Seu registro de hoje',
      registradoAs: (hora: string) => `Registrado às ${hora}`,
      corrigir: 'Corrigir este registro',
      novo: 'Fazer um novo registro',
      verRegistros: 'Meus registros',
    },
    resumo: {
      disposicao: (nivel: string) => `Disposição: ${nivel.toLowerCase()}`,
      semSintomas: 'Sem sintomas',
      sintoma: (nome: string, intensidade: string) => `${nome} (${intensidade})`,
    },
    corrigirTela: {
      titulo: 'Corrigir registro',
      subtitulo: 'Ajuste o que mudou. O horário do registro continua o mesmo.',
      voltar: 'Voltar',
    },
    registros: {
      titulo: 'Meus registros',
      subtitulo: 'Seus registros mais recentes, do último para o primeiro.',
      carregando: 'Carregando seus registros...',
      vazio: 'Você ainda não fez nenhum registro. Quando quiser, ele aparece aqui.',
      data: (data: string, hora: string) => `${data} às ${hora}`,
      corrigir: 'Corrigir',
      rotuloCorrigir: (data: string, hora: string) => `Corrigir o registro de ${data} às ${hora}`,
      voltar: 'Voltar',
      relatorio: 'Exportar relatório de sintomas',
    },
  },
  // HU35. O texto compartilhado vai para uma profissional de saúde: o cabeçalho,
  // as linhas dos sintomas e as notas finais saem destas mesmas frases.
  relatorioSintomas: {
    titulo: 'Relatório de sintomas',
    subtitulo:
      'Um resumo dos sintomas que você registrou, para levar a uma consulta se quiser.',
    rotuloPeriodo: 'Período',
    opcaoPeriodo: (dias: number) => `Últimos ${dias} dias`,
    carregando: 'Montando o seu relatório...',
    cabecalho: 'Relatório de sintomas (MindCycle)',
    periodo: (de: string, ate: string) => `De ${de} a ${ate}`,
    resumo: (diasComRegistro: number, diasSemSintomas: number) => {
      const comRegistro = `${emDias(diasComRegistro)} com registro`;
      return diasSemSintomas > 0
        ? `${comRegistro}, ${diasSemSintomas === 1 ? '1 deles' : `${diasSemSintomas} deles`} sem sintomas.`
        : `${comRegistro}.`;
    },
    sintoma: (nome: string, dias: number, intensidades: string[]) =>
      `${nome}: ${emDias(dias)} (${intensidades.join(', ')})`,
    porIntensidade: (intensidade: string, dias: number) => `${intensidade} em ${dias}`,
    primeiroEUltimo: (primeiro: string, ultimo: string) =>
      primeiro === ultimo ? `  Em ${primeiro}` : `  Primeiro em ${primeiro}, último em ${ultimo}`,
    comoLer:
      'Frequência em dias. Num dia com mais de um registro, vale a maior intensidade dele.',
    naoEDiagnostico: 'Feito a partir dos registros no aplicativo MindCycle. Não é um diagnóstico.',
    vazio: 'Não há registros nesse período. Quando você registrar como está, eles aparecem aqui.',
    semSintomasNoPeriodo: 'Nesse período, os seus registros não trazem sintomas.',
    privacidade:
      'O relatório só sai do MindCycle quando você escolhe com quem compartilhar.',
    compartilhar: 'Compartilhar relatório',
    erroAoCompartilhar: 'Não deu para abrir o compartilhamento agora. Tente de novo em instantes.',
    voltar: 'Voltar',
  },
  // HU02. A sinalização conta como disposição baixa até o próximo registro.
  sobrecarga: {
    titulo: 'O dia está pesado?',
    convite: 'Você pode avisar a qualquer hora.',
    abrir: 'Estou sobrecarregada ou indisposta',
    pergunta:
      'Suas tarefas de hoje passam a considerar uma disposição baixa até você fazer um novo registro. Quer avisar?',
    confirmar: 'Sim, avisar',
    cancelar: 'Agora não',
    // Confirma o aviso sem afirmar a disposição atual: um registro novo pode
    // mudá-la depois, e quem a mostra é a lista do dia.
    sinalizado: 'Tudo bem, anotado. Vá no seu ritmo.',
    // Na lista do dia (HU13), no lugar de "Considerando sua disposição...".
    disposicaoConsiderada:
      'Considerando uma disposição baixa, porque você avisou que está sobrecarregada ou indisposta. Quando se sentir diferente, é só fazer um novo registro.',
  },
  ciclo: {
    carregando: 'Carregando seu ciclo...',
    dataInvalida: 'Confira a data: use o formato dia/mês/ano, como 15/11/2026.',
    formatoData: 'DD/MM/AAAA',
    duracao: {
      rotulo: 'Quantos dias seu ciclo costuma durar',
      dias: (dias: number) => `${dias} dias`,
      vazio: 'Toque em − ou + para escolher',
      diminuir: 'Diminuir um dia',
      aumentar: 'Aumentar um dia',
      irregular: 'Meu ciclo é irregular',
    },
    // HU06 e HU07 juntas: aparece enquanto o ciclo não foi informado.
    formulario: {
      titulo: 'Sobre o seu ciclo',
      subtitulo: 'Essas informações ficam só com você e ajudam a entender o seu ritmo.',
      inicio: 'Quando começou sua última menstruação?',
      botao: 'Salvar meu ciclo',
      faltaData: 'Informe quando começou sua última menstruação, no formato dia/mês/ano.',
      faltaDuracao: 'Escolha quantos dias seu ciclo costuma durar, ou marque que ele é irregular.',
    },
    // Depois de informado: a tela do protótipo, que HU05 e HU10 completam.
    seuCiclo: {
      titulo: 'Seu ciclo',
      resumo: (data: string, duracao: number | null) =>
        duracao === null
          ? `Último início: ${data} · ciclo irregular`
          : `Último início: ${data} · ciclo de cerca de ${duracao} dias`,
      comecou: 'Minha menstruação começou',
      registradoHoje: 'Início de hoje registrado.',
      editar: 'Editar meu ciclo',
    },
    editar: {
      titulo: 'Editar meu ciclo',
      voltar: 'Voltar',
    },
    caracteristicas: {
      titulo: 'Duração do ciclo',
      botao: 'Salvar duração',
      salvo: 'Duração salva.',
    },
    inicio: {
      titulo: 'Registrar outro início',
      rotulo: 'Data de início (dia/mês/ano)',
      botao: 'Registrar início',
      registrado: (data: string) => `Início de ${data} registrado.`,
    },
    historico: {
      titulo: 'Inícios registrados',
      vazio: 'Nenhum início registrado ainda.',
      remover: 'Remover',
      rotuloRemover: (data: string) => `Remover o início de ${data}`,
    },
    // HU05. A fase é sempre apresentada como estimativa; o modelo aguarda a Dra. Cláudia.
    situacao: {
      dia: (dia: number) => `Você está no dia ${dia} do seu ciclo`,
      rotuloAnel: 'DIA',
      deDias: (duracao: number) => `de ${duracao}`,
      anelRotulo: (dia: number, duracao: number) => `Dia ${dia} de cerca de ${duracao}`,

      fase: (nome: string) => `Fase ${nome.toLowerCase()}`,
      estimativa: 'Estimativa a partir do que você informou, não um diagnóstico.',
      naoEstimada: 'Fase não estimada',
      motivos: {
        sem_inicio: 'Registre o início da sua última menstruação para ver a fase estimada.',
        sem_duracao: 'Informe quantos dias seu ciclo costuma durar para ver a fase estimada.',
        irregular: 'Com o ciclo irregular, não dá para estimar a fase só pela data.',
        fora_do_modelo: `A estimativa cobre ciclos de ${MODELO_FASES.duracaoMinima} a ${MODELO_FASES.duracaoMaxima} dias. Com a duração que você informou, ela não é feita.`,
        alem_da_duracao:
          'Seu ciclo passou da duração que você informou. Se a menstruação começou, registre o novo início.',
      } satisfies Record<MotivoSemFase, string>,
    },
    // HU01. Rascunho da equipe, a revisar com a Dra. Cláudia.
    sintomasDaFase: {
      // Revisão do PR #119: concordância, "e" antes do último e tom de possibilidade.
      lista: (nomes: string[]) => `Nesta fase, algumas pessoas sentem: ${emLista(nomes)}.`,
      // Na lútea, os sintomas vêm perto do fim, como diz a explicação da fase (HU28).
      listaFimDaFase: (nomes: string[]) =>
        `Perto do fim desta fase, algumas pessoas sentem: ${emLista(nomes)}.`,
      semSintomas: 'Nesta fase, os sintomas costumam ser mais leves.',
    },
    // HU09. Rascunho da equipe, a revisar com a Dra. Cláudia: informação geral,
    // não orientação médica.
    conteudos: {
      titulo: 'Para entender o seu momento',
      dicaAcessivel: 'Abre o conteúdo',
      fechar: 'Fechar',
      aviso: 'Informação geral, não substitui uma consulta.',
      porConteudo: {
        energia_lutea: {
          titulo: 'Por que a energia cai na fase lútea',
          paragrafos: [
            'Depois da ovulação, a progesterona sobe e o corpo gasta um pouco mais de energia. É comum sentir mais sono e menos disposição, principalmente perto da menstruação.',
            'Isso não é falta de esforço: é o ritmo do corpo. Dias mais leves e pausas curtas ajudam a atravessar essa fase.',
          ],
        },
        alivio_colica: {
          titulo: 'Cólica: o que costuma aliviar',
          paragrafos: [
            'A cólica vem das contrações do útero para eliminar o revestimento. Ela costuma ser mais forte nos primeiros dias.',
            'Calor na barriga, movimento leve e descanso ajudam muitas pessoas. Se a dor atrapalha a rotina todo mês, vale conversar com uma profissional de saúde.',
          ],
        },
        inchaco_antes: {
          titulo: 'Por que o corpo incha antes da menstruação',
          paragrafos: [
            'Na fase lútea, as mudanças hormonais podem fazer o corpo reter mais líquido. Inchaço e seios mais sensíveis são comuns.',
            'Costuma passar quando a menstruação começa.',
          ],
        },
        humor_no_ciclo: {
          titulo: 'Humor e emoções ao longo do ciclo',
          paragrafos: [
            'A queda dos hormônios no fim da fase lútea pode deixar as emoções mais intensas: irritação, ansiedade ou desânimo.',
            'Perceber esse padrão ajuda a se cobrar menos. Se os sintomas forem muito fortes, uma profissional de saúde pode ajudar.',
          ],
        },
        sono_e_ciclo: {
          titulo: 'O ciclo e o sono',
          paragrafos: [
            'Perto da menstruação e nos primeiros dias dela, o sono pode ficar mais leve ou agitado por causa das mudanças hormonais e do desconforto.',
            'Uma rotina mais calma à noite e menos telas antes de dormir costumam ajudar.',
          ],
        },
        dor_de_cabeca: {
          titulo: 'Dor de cabeça e hormônios',
          paragrafos: [
            'A queda do estrogênio antes e durante a menstruação pode trazer dor de cabeça e enjoo para algumas pessoas.',
            'Anotar quando ela aparece ajuda a perceber se segue o ciclo. Dores fortes ou frequentes merecem atenção de uma profissional.',
          ],
        },
        energia_volta: {
          titulo: 'A energia que volta depois da menstruação',
          paragrafos: [
            'Na fase folicular, o estrogênio sobe aos poucos e muitas pessoas sentem mais disposição e foco.',
            'Pode ser um bom momento para começar tarefas que pedem mais energia, sem obrigação de render mais.',
          ],
        },
        ovulacao: {
          titulo: 'O que acontece na ovulação',
          paragrafos: [
            'Por volta do meio do ciclo, o ovário libera um óvulo. O estrogênio chega ao ponto mais alto, e a disposição costuma acompanhar.',
            'Algumas pessoas sentem uma dor leve em um dos lados da barriga por algumas horas.',
          ],
        },
        foco_no_ciclo: {
          titulo: 'Foco e concentração ao longo do ciclo',
          paragrafos: [
            'Algumas pessoas percebem o foco variar ao longo do ciclo, com dias em que a concentração vem mais fácil e outros em que ela custa mais.',
            'Dividir tarefas em partes menores ajuda nos dias em que o foco falta.',
          ],
        },
      } satisfies Record<IdConteudo, { titulo: string; paragrafos: string[] }>,
    },
    // HU10. As cores seguem o modelo de fases da HU05.
    calendario: {
      titulo: 'Calendário do ciclo',
      mes: (ano: number, mes: number) => `${MESES[mes - 1]} de ${ano}`,
      mesAnterior: 'Mês anterior',
      proximoMes: 'Próximo mês',
      diasDaSemana: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'],
      legendaInicio: 'Início da menstruação',
      // Pista além da cor em cada dia pintado (WCAG 1.4.1).
      inicial: { menstrual: 'M', folicular: 'F', ovulatoria: 'O', lutea: 'L' } satisfies Record<Fase, string>,
      semCores: 'As cores das fases aparecem quando a fase puder ser estimada.',
      rotuloDia: ({
        data,
        fase,
        inicio,
        hoje,
      }: {
        data: string;
        fase: Fase | null;
        inicio: boolean;
        hoje: boolean;
      }) => {
        const [, mes, dia] = data.split('-').map(Number);
        const partes = [`${dia} de ${MESES[mes - 1].toLowerCase()}`];
        if (hoje) partes.push('hoje');
        if (inicio) partes.push('início da menstruação');
        if (fase) partes.push(`fase ${NOMES_FASE[fase].toLowerCase()} estimada`);
        return partes.join(', ');
      },
    },
    // HU28. Rascunho da equipe, a revisar com a Dra. Cláudia.
    fases: {
      titulo: 'Fases do ciclo',
      introducao:
        'O ciclo vai do primeiro dia de uma menstruação até a véspera da próxima. Costuma durar de 21 a 35 dias e passa por quatro fases.',
      dica: 'Toque em uma fase para saber mais.',
      rotuloAcessivel: (nome: string) => `Fase ${nome.toLowerCase()}`,
      tituloModal: (nome: string) => `Fase ${nome.toLowerCase()}`,
      atual: '· estimada',
      rotuloAtual: (nome: string) => `Fase ${nome.toLowerCase()}, fase atual estimada`,
      dicaAcessivel: 'Abre a explicação da fase',
      quando: 'Quando acontece',
      corpo: 'O que acontece no corpo',
      sentir: 'Como costuma ser',
      nota: 'Cada corpo tem o seu ritmo: as durações são aproximadas e podem mudar de um ciclo para outro.',
      fechar: 'Fechar',
      porFase: {
        menstrual: {
          nome: NOMES_FASE.menstrual,
          quando: 'Do primeiro dia da menstruação até ela terminar, em geral de 3 a 7 dias.',
          corpo:
            'O revestimento do útero, preparado no ciclo anterior, se desprende e sai como menstruação. Os hormônios estrogênio e progesterona estão no nível mais baixo do ciclo.',
          sentir:
            'Cólica, cansaço, dor nas costas ou de cabeça e menos disposição são comuns. Ir com mais calma nesses dias faz parte do ritmo.',
        },
        folicular: {
          nome: NOMES_FASE.folicular,
          quando:
            'Do fim da menstruação até a ovulação. Num ciclo de 28 dias, vai até por volta do 13º dia.',
          corpo:
            'O estrogênio sobe aos poucos enquanto um folículo amadurece no ovário, e o útero volta a se preparar.',
          sentir: 'Muitas pessoas sentem a energia e a concentração voltando.',
        },
        ovulatoria: {
          nome: NOMES_FASE.ovulatoria,
          quando: 'Poucos dias no meio do ciclo. Num ciclo de 28 dias, por volta do 14º dia.',
          corpo:
            'O ovário libera um óvulo. O estrogênio chega ao ponto mais alto e o hormônio LH tem um pico.',
          sentir:
            'É comum ter mais disposição e vontade de conversar. Algumas pessoas sentem os seios mais sensíveis, um leve inchaço ou uma dor leve em um dos lados da barriga.',
        },
        lutea: {
          nome: NOMES_FASE.lutea,
          quando: 'Da ovulação até a próxima menstruação, em geral por cerca de 14 dias.',
          corpo:
            'A progesterona sobe para manter o útero preparado. Sem gravidez, os hormônios caem no fim da fase e a menstruação começa.',
          sentir:
            'Perto do fim da fase podem aparecer cansaço, inchaço, sensibilidade nos seios e irritabilidade. Tudo bem precisar de mais pausas.',
        },
      } satisfies Record<Fase, { nome: string; quando: string; corpo: string; sentir: string }>,
    },
  },
  tarefas: {
    titulo: 'Tarefas',
    abertas: 'Em aberto',
    concluidas: 'Concluídas',
    concluidaEm: (data: string) => `Concluída em ${data}`,
    concluidasVazias: 'Nenhuma tarefa concluída por enquanto.',
    detalhe: {
      titulo: 'Sua tarefa',
      tituloEdicao: 'Editar tarefa',
      abrir: 'Ver tarefa',
      rotuloAbrir: (titulo: string) => `Ver a tarefa ${titulo}`,
      editar: 'Editar',
      salvar: 'Salvar alterações',
      salvo: 'Alterações salvas.',
      concluir: 'Concluir tarefa',
      confirmarConclusao: 'Confirmar conclusão',
      avisoConclusao: 'Marcar esta tarefa como concluída?',
      concluida: 'Tarefa concluída.',
      celebracao: 'Feito, no seu ritmo.',
      reabrir: 'Reabrir tarefa',
      confirmarReabertura: 'Confirmar reabertura',
      avisoReabertura: 'Reabrir esta tarefa? Ela voltará para Em aberto.',
      reaberta: 'Tarefa reaberta.',
      excluida: 'Tarefa excluída.',
      excluir: 'Excluir tarefa',
      confirmarExclusao: 'Confirmar exclusão',
      avisoExclusao: 'Excluir esta tarefa e seu histórico? Não é possível desfazer.',
      cancelar: 'Cancelar',
      voltar: 'Voltar às tarefas',
      idInvalido: 'Não foi possível identificar a tarefa.',
    },
    carregando: 'Carregando suas tarefas...',
    novaTarefa: 'Nova tarefa',
    vazio: {
      titulo: 'Sua lista está livre por enquanto',
      texto: 'Quando quiser, adicione uma tarefa e ela entra no seu planejamento.',
    },
    relativa: { hoje: 'hoje', amanha: 'amanhã', ontem: 'ontem' },
    item: {
      dataPlanejada: (data: string) => `Planejado para: ${data}`,
      prazo: (data: string) => `Data limite: ${data}`,
      rotuloPlanejamento: 'Planejado para',
      rotuloLimite: 'Data limite',
      depoisDoLimite: 'O dia escolhido está depois da data limite.',
      prioridade: (nivel: string) => `Prioridade ${nivel.toLowerCase()}`,
      energia: (nivel: string) => `Energia ${nivel.toLowerCase()}`,
      duracao: (minutos: number) => `Cerca de ${duracaoPorExtenso(minutos)}`,
    },
    niveis: { 1: 'Baixa', 2: 'Média', 3: 'Alta' },
    adiamento: {
      abrir: 'Adiar',
      rotuloAbrir: (titulo: string) => `Adiar a tarefa ${titulo}`,
      campoData: 'Nova data planejada',
      formatoData: 'DD/MM/AAAA',
      limiteMantido: (data: string) => `A data limite continua em ${data}.`,
      depoisDoLimite: 'Esse dia fica depois da data limite. Se precisar mudá-la, edite a tarefa.',
      perguntaMotivo: 'O que mudou para você?',
      campoMotivo: 'Escreva o motivo',
      textoObrigatorio: 'Escreva um motivo ou escolha outra opção.',
      motivos: {
        pausa: 'Preciso de uma pausa',
        imprevisto: 'Surgiu um imprevisto',
        prioridades: 'Minhas prioridades mudaram',
        mais_tempo: 'Preciso de mais tempo',
        outro: 'Outro motivo',
      } satisfies Record<MotivoAdiamento, string>,
      motivoObrigatorio: 'Escolha um motivo para adiar.',
      salvar: 'Confirmar adiamento',
      cancelar: 'Cancelar',
      dataInvalida: 'Confira a data: use o formato dia/mês/ano.',
      confirmado: 'Adiamento salvo.',
    },
    nova: {
      titulo: 'Nova tarefa',
      subtitulo: 'Conte o que precisa ser feito e quanto esforço isso pede.',
      campoTitulo: 'O que precisa ser feito?',
      campoPrazo: 'Data limite',
      campoPlanejada: 'Planejado para',
      planejadaInvalida: 'Confira a data planejada: use dia/mês/ano.',
      formatoPrazo: 'DD/MM/AAAA',
      campoPrioridade: 'Prioridade',
      campoEnergia: 'Energia necessária',
      campoDuracao: 'Duração estimada em minutos (opcional)',
      botao: 'Salvar tarefa',
      cancelar: 'Cancelar',
      tituloVazio: 'Dê um nome para a tarefa.',
      prazoInvalido: 'Confira a data limite: use o formato dia/mês/ano, como 15/11/2026.',
      prioridadeVazia: 'Escolha a prioridade da tarefa.',
      energiaVazia: 'Escolha a energia que a tarefa pede.',
      duracaoInvalida: (minimo: number, maximo: number) =>
        `Se for informar a duração, use minutos inteiros, entre ${minimo} e ${maximo}.`,
    },
  },
  acolhimento: {
    titulo: 'Acolhimento',
    // HU24. Sem contador nem cobrança: registrar é opcional e não gera pontuação.
    atividades: {
      registrar: 'Eu fiz!',
      iniciar: 'Iniciar',
      rotuloIniciar: (nome: string) => `Iniciar ${nome}`,
      rotuloRegistrar: (nome: string) => `Registrar que fiz ${nome}`,
      registrada: (nome: string) => `${nome} registrada.`,
      desfazer: (contagem: number) => `${contagem}×`,
      rotuloDesfazer: (nome: string) => `Desfazer último registro de ${nome}`,
      desfeita: (nome: string) => `Registro de ${nome} removido.`,
      // Seção para registrar práticas fora das sugestões do dia.
      outraAtividade: 'Registrar outra atividade',
      selecionarPratica: 'Qual prática você fez?',
      selecionarData: 'Quando foi?',
      formatoData: 'DD/MM/AAAA',
      salvar: 'Registrar',
      cancelar: 'Cancelar',
      dataInvalida: 'Confira a data: use o formato dia/mês/ano.',
      dataFutura: 'Essa data ainda não chegou. Escolha hoje ou um dia que já passou.',
    },
    // HU22. Mensagens de apoio sem linguagem de cobrança ou de culpa. Lista
    // provisória aguardando validação final da cliente (#77).
    mensagem: {
      rotulo: 'Para hoje',
      rotuloAcessivel: (texto: string) => `Mensagem de acolhimento: ${texto}`,
      textos: {
        ritmo_proprio: 'Cada dia tem um ritmo diferente, e o seu de hoje é suficiente.',
        descanso_legitimo: 'Descansar também é uma forma de cuidar de você.',
        dia_de_cada_vez: 'Você pode olhar só para o que cabe no dia de hoje, sem pressa.',
        gentileza_consigo: 'Se hoje estiver mais pesado, acolha seus limites com gentileza.',
        pausa_permitida: 'Fazer uma pausa agora é um gesto de cuidado com você.',
        seu_tempo_basta: 'Não há corrida aqui: siga no passo que fizer bem para você.',
        acolher_o_corpo: 'Ouça os sinais do seu corpo hoje; eles merecem atenção e respeito.',
        sem_comparacoes: 'Seu caminho tem o seu próprio ritmo, sem comparações.',
      } satisfies Record<MensagemAcolhimentoId, string>,
    },
    // HU21. Convite, nunca cobrança: a usuária não "deve" nada à aba. O convite
    // nomeia a seção e abre a tela numa linha só, para as práticas virem logo;
    // o que é contexto, e não conteúdo, desceu para o rodapé.
    sugestoes: {
      convite: 'Práticas para hoje, se fizerem sentido agora. Nada aqui é tarefa.',
      rodape: 'As sugestões mudam a cada dia. Só as práticas que você guardar ficam registradas.',
      carregando: 'Carregando as sugestões de hoje...',
      vazio: 'Hoje não há sugestões.',
      duracao: (minutos: number) => duracaoPorExtenso(minutos),
      // Lido pelo leitor de tela: o nome sozinho não diz quanto tempo leva.
      rotuloAcessivel: (nome: string, minutos: number) =>
        `${nome}, ${duracaoPorExtenso(minutos)}`,
      nomes: {
        // Existentes
        respiracao_lenta:        'Respiração lenta',
        alongamento_curto:       'Alongamento curto',
        pausa_sem_tela:          'Pausa sem tela',
        beber_agua:              'Um copo de água',
        caminhada_curta:         'Caminhada curta',
        musica_calma:            'Música calma',
        anotar_tres_coisas:      'Anotar três coisas',
        compressa_morna:         'Compressa morna',
        // Novas — com embasamento científico (refs em docs/qualidade/hu21-sugestoes-acolhimento.md)
        respiracao_478:          'Respiração 4-7-8',
        automassagem_abdominal:  'Automassagem abdominal',
        postura_legs_up:         'Pernas na parede',
        scan_corporal:           'Scan corporal',
        cha_de_ervas:            'Chá de ervas',
        escrita_expressiva:      'Escrita expressiva',
        autocompaixao:           'Pausa de autocompaixão',
        relaxamento_progressivo: 'Relaxamento progressivo',
        olhar_pela_janela:       'Olhar pela janela',
        movimento_livre:         'Movimento livre',
      } satisfies Record<PraticaAcolhimento, string>,
      comoFazer: {
        // Existentes
        respiracao_lenta:        'Inspire devagar por 4 s e expire por 4 s. O app guia cada ciclo.',
        alongamento_curto:       'Alongue ombros, pescoço e costas, sem forçar.',
        pausa_sem_tela:          'Deixe o celular de lado e olhe para longe um pouco.',
        beber_agua:              'Beba devagar, sem fazer outra coisa ao mesmo tempo.',
        caminhada_curta:         'Dê uma volta curta, na rua ou dentro de casa.',
        musica_calma:            'Escolha uma música que te acalme e ouça até o fim.',
        anotar_tres_coisas:      'Escreva três coisas boas de hoje, mesmo pequenas.',
        compressa_morna:         'Deixe uma bolsa ou toalha morna onde o corpo pedir.',
        // Novas
        respiracao_478:          'Inspire por 4 s, segure por 7 s, expire por 8 s. O app guia cada ciclo.',
        automassagem_abdominal:  'Com as palmas aquecidas, massageie o abdômen em círculos lentos, no sentido horário.',
        postura_legs_up:         'Deite no chão e apoie as pernas estendidas na parede por alguns minutos.',
        scan_corporal:           'Feche os olhos e percorra o corpo com a atenção, dos pés à cabeça, sem julgamento.',
        cha_de_ervas:            'Prepare um chá de gengibre ou camomila e beba devagar, sentindo o calor.',
        escrita_expressiva:      'Escreva livremente o que está sentindo agora, sem se preocupar com forma nem coerência.',
        autocompaixao:           'Coloque a mão no coração: "Estou passando por um momento difícil, e tudo bem."',
        relaxamento_progressivo: 'Contraia e solte cada grupo muscular, dos pés ao rosto, por cerca de 5 segundos cada.',
        olhar_pela_janela:       'Pare o que está fazendo, olhe para o céu ou para longe e deixe os pensamentos passarem.',
        movimento_livre:         'Coloque uma música e mova o corpo como quiser, sem coreografia nem meta.',
      } satisfies Record<PraticaAcolhimento, string>,
    },
    // Guia interativo da respiração 4-7-8 (Jerath et al., 2015).
    guiaRespiracao: {
      titulo: 'Respiração 4-7-8',
      instrucoes: 'Inspire por 4 s, segure por 7 s, expire por 8 s — repita 4 vezes.',
      comecar: 'Começar',
      pular: 'Pular',
      inspire: 'Inspire…',
      segure: 'Segure…',
      expire: 'Expire…',
      ciclo: (atual: number, total: number) => `Ciclo ${atual} de ${total}`,
      pronto: 'Pronto!',
      mensagemConcluido: 'Você completou os quatro ciclos.',
    },
    // Guia da respiração lenta (inspire 4 s / expire 4 s, 5 ciclos).
    guiaRespiracaoLenta: {
      titulo: 'Respiração lenta',
      instrucoes: 'Inspire devagar por 4 s e expire por 4 s — repita 5 vezes.',
      comecar: 'Começar',
      pular: 'Pular',
      inspire: 'Inspire…',
      expire: 'Expire…',
      ciclo: (atual: number, total: number) => `Ciclo ${atual} de ${total}`,
      pronto: 'Pronto!',
      mensagemConcluido: 'Você completou os cinco ciclos.',
    },
    // Guia do scan corporal (Kabat-Zinn, MBSR).
    guiaScanCorporal: {
      titulo: 'Scan corporal',
      instrucoes: 'Vamos percorrer o corpo com atenção gentil, de cima para baixo.',
      comecar: 'Começar',
      pular: 'Pular',
      passos: [
        'Feche os olhos.\nRespire fundo três vezes.',
        'Topo da cabeça e rosto.\nNote qualquer tensão sem julgamento.',
        'Pescoço e ombros.\nSe houver peso, apenas observe.',
        'Peito e coração.\nSinta a respiração subir e descer.',
        'Abdômen e lombar.\nPermita que se soltem a cada expiração.',
        'Braços e mãos.\nNote o contato com a superfície que apoia.',
        'Pernas e pés.\nO chão segura você.',
        'Respire fundo.\nPronto.',
      ],
      pronto: 'Pronto!',
      mensagemConcluido: 'Você percorreu o corpo inteiro com atenção.',
    },
    // Guia do relaxamento progressivo (Jacobson, 1938).
    guiaRelaxamentoProgressivo: {
      titulo: 'Relaxamento progressivo',
      instrucoes: 'Contraia cada grupo por 5 s e solte lentamente. Um de cada vez.',
      comecar: 'Começar',
      pular: 'Pular',
      contraia: 'Contraia…',
      solte: 'Solte.\nPerceba a diferença.',
      grupos: [
        'Mãos e antebraços',
        'Braços e ombros',
        'Rosto e pescoço',
        'Abdômen',
        'Pernas e pés',
      ],
      pronto: 'Pronto!',
      mensagemConcluido: 'Seu corpo soltou a tensão acumulada.',
    },
    // Guia da pausa de autocompaixão (Neff & Germer, 2013).
    guiaAutocompaixao: {
      titulo: 'Pausa de autocompaixão',
      instrucoes: 'Leia cada frase, respire fundo e deixe as palavras pousarem.',
      comecar: 'Começar',
      pular: 'Pular',
      frases: [
        'Sofrer faz parte\nde ser humana.',
        'Você não está\nsozinha nisso.',
        'Que você possa ser\ngentil consigo mesma.',
        'Você merece\ncuidado e compaixão.',
      ],
      pronto: 'Pronto!',
      mensagemConcluido: 'Obrigada por cuidar de você.',
    },
    // HU33. Guardar é escolha da usuária, nunca pedido do app: não há contagem
    // nem lembrete, e a seção vazia só explica para que ela serve.
    favoritas: {
      titulo: 'Suas favoritas',
      vazio: 'Quando uma prática fizer bem, você pode guardá-la aqui para encontrar depois.',
      carregando: 'Carregando as suas favoritas...',
      // O controle é só um coração: estes rótulos são o que o leitor de tela lê,
      // junto do estado "selecionado", e dizem o que o toque vai fazer.
      guardar: (nome: string) => `Guardar ${nome} como favorita`,
      tirar: (nome: string) => `Tirar ${nome} das favoritas`,
    },
  },
  conta: {
    titulo: 'Sua conta',
    email: (email: string) => `Conta: ${email}`,
    sair: 'Sair',
    excluir: 'Excluir minha conta',
    retrospectiva: 'Retrospectiva mensal',
    comparacao: 'Comparação de meses',
    saude: 'Sua saúde',
    seguranca: 'Segurança',
    sobre: 'Sobre',
    medicacoes: 'Medicações',
    diagnosticos: 'Diagnósticos',
  },
  // HU31. Compara de dois a quatro meses. Sem pontuação, ranking nem linguagem
  // de desempenho (DoD critério 5): as frases dizem só a diferença.
  comparacaoMensal: {
    titulo: 'Seus meses lado a lado',
    rotulo: 'Comparação de meses',
    subtitulo: 'Cada barra traz o nome do mês. Toque no × para tirar um mês.',
    mes: (ano: number, mes: number) => `${MESES[mes - 1]} de ${ano}`,
    nomeMes: (mes: number) => MESES[mes - 1]!,
    tirar: (nome: string) => `Tirar ${nome.toLowerCase()} da comparação`,
    adicionar: '+ Adicionar mês',
    adicionarLido: 'Adicionar um mês à comparação',
    folha: {
      titulo: 'Adicionar mês',
      dica: 'Os meses já escolhidos ficam marcados. O mês atual ainda não terminou.',
      anoAnterior: 'Ano anterior',
      proximoAno: 'Próximo ano',
      escolhido: (nome: string) => `${nome}, já está na comparação`,
      futuro: (nome: string) => `${nome}, ainda não terminou`,
      fechar: 'Fechar',
    },
    carregando: 'Montando a comparação...',
    semRegistro: 'sem registro',
    lido: (nome: string, valor: string) => `${nome}: ${valor}`,
    // `quantidade` já vem com a unidade: "4 dias", "2 tarefas".
    frase: (tipo: 'mais' | 'menos' | 'igual', quantidade: string, atual: string, anterior: string) =>
      tipo === 'igual'
        ? `${atual} e ${anterior.toLowerCase()} ficaram iguais.`
        : `${atual} teve ${quantidade} a ${tipo} que ${anterior.toLowerCase()}.`,
    registros: { titulo: 'Dias com registro', unidade: (n: number) => (n === 1 ? '1 dia' : `${n} dias`) },
    ciclo: {
      titulo: 'Ciclo',
      dica: 'Dias entre um início de menstruação e o seguinte.',
      inicios: (datas: string) => `Inícios: ${datas}.`,
      unidade: (n: number) => `${n} dias`,
    },
    tarefas: { titulo: 'Tarefas concluídas', unidade: (n: number) => (n === 1 ? '1 tarefa' : `${n} tarefas`) },
    sintomas: {
      titulo: 'Sintomas',
      dica: 'Os que mais apareceram, em dias.',
      unidade: (n: number) => (n === 1 ? '1 dia' : `${n} dias`),
      nenhum: 'Nenhum sintoma registrado nesses meses.',
    },
    acolhimento: {
      titulo: 'Acolhimento',
      unidade: (n: number) => (n === 1 ? '1 momento' : `${n} momentos`),
    },
    voltar: 'Voltar',
  },
  // HU23. Resumo do mês sem pontuação: o que a usuária registrou e, em frases
  // neutras, como isso se compara aos meses anteriores (só a diferença).
  retrospectivaMensal: {
    titulo: 'Retrospectiva mensal',
    rotulo: 'Sua retrospectiva',
    mes: (ano: number, mes: number) => `${MESES[mes - 1]} de ${ano}`,
    nomeMes: (mes: number) => MESES[mes - 1]!,
    mesCurto: (mes: number) => MESES[mes - 1]!.slice(0, 3).toLowerCase(),
    anterior: (mes: number) => `‹ ${MESES[mes - 1]}`,
    proximo: (mes: number) => `${MESES[mes - 1]} ›`,
    irPara: (ano: number, mes: number) => `Ver ${MESES[mes - 1]!.toLowerCase()} de ${ano}`,
    carregando: 'Montando sua retrospectiva...',
    semDados: 'Nenhum registro encontrado neste mês.',
    destaques: {
      titulo: 'Seu mês em números',
      registros: 'dias com registro',
      ciclo: 'dias de ciclo',
      tarefas: 'tarefas concluídas',
      acolhimento: 'momentos de acolhimento',
      semInicio: 'sem início neste mês',
      // Usado pela exportação (HU32): não há dado de meses anteriores para medir o
      // intervalo entre início, então mostra a contagem de início(s) no mês.
      inicios: (n: number) => (n === 1 ? '1 início de ciclo' : `${n} inícios de ciclo`),
      comparado: (tipo: 'mais' | 'menos' | 'igual', n: number, mesAnterior: string) =>
        tipo === 'igual'
          ? `igual a ${mesAnterior.toLowerCase()}`
          : `${n} a ${tipo} que em ${mesAnterior.toLowerCase()}`,
      media: (n: number) => `sua média é ${n} dias`,
    },
    ciclo: {
      titulo: 'Ciclo',
      vazio: 'Nenhum início de menstruação registrado neste mês.',
      inicio: (data: string) => `Começou em ${data}`,
      desde: (dias: number, anterior: string) => `${dias} dias depois do início anterior (${anterior})`,
      primeiro: 'É o primeiro início registrado, então ainda não há intervalo.',
      ultimos: 'Seus últimos intervalos entre ciclos',
      ultimosLidos: (lista: string) => `Seus últimos intervalos entre ciclos: ${lista}.`,
      item: (dias: number, mes: string) => `${dias} dias em ${mes}`,
    },
    checkins: {
      titulo: 'Sintomas e disposição',
      vazio: 'Nenhum registro de sintomas ou disposição neste mês.',
      resumo: (diasComRegistro: number, diasSemSintomas: number) => {
        const com = diasComRegistro === 1 ? '1 dia com registro' : `${diasComRegistro} dias com registro`;
        return diasSemSintomas > 0
          ? `${com}, ${diasSemSintomas === 1 ? '1 deles' : `${diasSemSintomas} deles`} sem sintomas.`
          : `${com}.`;
      },
      legenda: 'Lilás forte: disposição alta · claro: média · contorno: baixa · rosa: início da menstruação',
      faixaLida: (alta: number, media: number, baixa: number) =>
        `Disposição no mês: ${alta} dias alta, ${media} média e ${baixa} baixa.`,
      maisApareceu: 'O que mais apareceu',
      dias: (n: number) => (n === 1 ? '1 dia' : `${n} dias`),
      tambem: (mes: string) => `também em ${mes.toLowerCase()}`,
      novo: 'novo neste mês',
      // Usados pela exportação (HU32).
      semSintomas: 'Sem sintomas',
      disposicao: (nivel: string) => `Disposição: ${nivel.toLowerCase()}`,
    },
    tarefas: {
      titulo: 'Tarefas concluídas',
      vazio: 'Nenhuma tarefa concluída neste mês.',
      barrasLidas: (lista: string) => `Tarefas concluídas nos últimos meses: ${lista}.`,
      item: (n: number | null, mes: string) => (n === null ? `${mes} sem registro` : `${n} em ${mes}`),
      ver: (n: number) => (n === 1 ? 'Ver a tarefa' : `Ver as ${n} tarefas`),
      esconder: 'Esconder a lista',
      // Usados pela exportação (HU32).
      resumo: (n: number) =>
        n === 1 ? '1 tarefa concluída neste mês.' : `${n} tarefas concluídas neste mês.`,
      concluidaEm: (data: string) => `em ${data}`,
    },
    atividades: {
      titulo: 'Acolhimento',
      vazio: 'Nenhuma atividade de acolhimento registrada neste mês.',
      resumo: (n: number) =>
        n === 1 ? '1 momento para você neste mês.' : `${n} momentos para você neste mês.`,
      pratica: (nome: string, vezes: number) => `${nome} · ${vezes}`,
      vezes: (n: number) => (n === 1 ? '1 vez' : `${n} vezes`),
    },
    comparar: 'Comparar com outros meses ›',
    exportar: {
      botao: 'Exportar relatório',
      titulo: (ano: number, mes: number) => `Retrospectiva ${MESES[mes - 1]} ${ano}`,
      // Acolhedora e neutra: não condiciona o cuidado à quantidade de registros do mês.
      mensagem: 'Olhar para o seu mês já é um gesto de cuidado com você.',
      rodape: (data: string) => `Gerado pelo MindCycle em ${data}`,
      erro: 'Não foi possível exportar. Tente de novo.',
    },
    voltar: 'Voltar',
  },
  // HU34
  diagnosticos: {
    titulo: 'Seus diagnósticos',
    intro: 'As condições de saúde que você já tem, para consultar ao acompanhar seus sintomas.',
    carregando: 'Carregando seus diagnósticos...',
    vazio: {
      titulo: 'Nenhum diagnóstico registrado',
      texto: 'Se tiver alguma condição de saúde, registre aqui para consultar quando precisar.',
    },
    adicionar: 'Adicionar diagnóstico',
    novoTitulo: 'Novo diagnóstico',
    campoNome: 'Nome do diagnóstico',
    exemploNome: 'Ex.: Enxaqueca',
    salvar: 'Salvar diagnóstico',
    nomeVazio: 'Escreva o nome do diagnóstico.',
    registrado: 'Diagnóstico registrado.',
    removido: 'Diagnóstico removido.',
    remover: 'Remover',
    rotuloRemover: (nome: string) => `Remover ${nome}`,
    avisoRemocao: (nome: string) => `Remover ${nome} da sua lista?`,
    confirmarRemocao: 'Remover diagnóstico',
    cancelar: 'Cancelar',
    voltar: 'Voltar à conta',
  },
  // HU30
  medicacoes: {
    titulo: 'Suas medicações',
    intro: 'Uma lista para ter à mão quando precisar dizer o que você usa, como numa consulta.',
    carregando: 'Carregando suas medicações...',
    vazio: {
      titulo: 'Nenhuma medicação cadastrada',
      texto: 'Se usar alguma, cadastre aqui para consultar quando precisar.',
    },
    adicionar: 'Adicionar medicação',
    novaTitulo: 'Nova medicação',
    campoNome: 'Nome da medicação',
    exemploNome: 'Ex.: Losartana 50 mg',
    campoUso: 'Uso',
    usos: { diario: 'Diário', esporadico: 'Esporádico' },
    usoNaLista: { diario: 'Uso diário', esporadico: 'Uso esporádico' },
    salvarNova: 'Salvar medicação',
    salvarAlteracao: 'Salvar alterações',
    cancelar: 'Cancelar',
    nomeVazio: 'Escreva o nome da medicação.',
    usoVazio: 'Escolha se o uso é diário ou esporádico.',
    cadastrada: 'Medicação cadastrada.',
    alterada: 'Alterações salvas.',
    excluida: 'Medicação excluída.',
    alterar: 'Alterar',
    rotuloAlterar: (nome: string) => `Alterar ${nome}`,
    excluir: 'Excluir',
    rotuloExcluir: (nome: string) => `Excluir ${nome}`,
    avisoExclusao: (nome: string) => `Excluir ${nome} da sua lista?`,
    confirmarExclusao: 'Excluir medicação',
    voltar: 'Voltar à conta',
  },
  // HU29, RNF01
  notificacoes: {
    titulo: 'Notificações',
    intro: 'Você escolhe se o MindCycle pode te avisar e o que aparece na tela.',
    ativas: 'Receber notificações',
    detalhes: 'Mostrar informações do ciclo nas notificações',
    detalhesExplicacao:
      'Desligado, as notificações não mostram fase, sintomas nem disposição: só um aviso discreto.',
    bloqueadas:
      'As notificações estão bloqueadas nas configurações do aparelho. Enquanto estiverem, nenhum aviso aparece.',
    permissaoPendente: 'Permita as notificações no aparelho para receber os avisos.',
    tentarPermissao: 'Tentar permitir notificações',
    abrirConfiguracoes: 'Abrir configurações do aparelho',
    erro: 'Não deu para salvar agora. Confira a conexão e tente de novo.',
    // HU03. O neutro não diz que o registro é de ciclo, sintomas ou disposição:
    // quem vê a tela do aparelho não deve saber do que se trata (RNF01).
    lembrete: {
      titulo: 'MindCycle',
      neutro: 'Quando quiser, conte como está hoje.',
      comFase: (fase: Fase) =>
        `Fase ${NOMES_FASE[fase].toLowerCase()} (estimativa). Quando quiser, registre seus sintomas e sua disposição de hoje.`,
    },
    // HU14. Lista todas as tarefas abertas do dia, sem marcar atraso (DoD 5).
    resumo: {
      titulo: 'Seu dia',
      semTarefas: 'Nenhuma tarefa prevista para hoje.',
      tarefas: (titulos: string[]) =>
        `${titulos.length === 1 ? '1 tarefa' : `${titulos.length} tarefas`} para hoje: ${listaPorExtenso(titulos)}.`,
      comFase: (fase: Fase, corpo: string) =>
        `Fase ${NOMES_FASE[fase].toLowerCase()} (estimativa). ${corpo}`,
    },
  },
  excluirConta: {
    titulo: 'Excluir minha conta',
    intro:
      'Entendemos se você quer ir embora, e a decisão é sua. Antes de confirmar, veja o que acontece:',
    apagado: [
      'Seu ciclo e os registros dele',
      'Seus sintomas e a sua disposição de cada dia',
      'Suas tarefas',
      'Suas medicações e seus diagnósticos',
      'O aceite dos termos de uso, que fica revogado',
      'Seu e-mail e sua senha: a conta deixa de existir',
    ],
    semVolta:
      'Não há como desfazer. Depois de excluir, nada pode ser recuperado, nem por nós. Se quiser voltar um dia, será com uma conta nova, sem histórico.',
    senha: 'Sua senha, para confirmar que é você',
    senhaIncorreta: 'Essa senha não confere. Confira e tente de novo.',
    confirmar: 'Excluir tudo definitivamente',
    voltar: 'Voltar, quero manter minha conta',
  },
  // HU11, RNF09
  pin: {
    progresso: (toques: number, total: number) => `${toques} de ${total}`,
    petalas: {
      flor: 'Flor com 6 pétalas',
      petala: (numero: number) => `Pétala ${numero}`,
      apagar: 'Apagar último toque',
    },
    numerico: {
      teclado: 'Teclado numérico',
      digito: (digito: number) => `Dígito ${digito}`,
      apagar: 'Apagar último dígito',
    },
    tipos: {
      numerico: {
        nome: 'PIN numérico',
        descricao: 'Quatro dígitos, de 0 a 9, num teclado.',
      },
      petalas: {
        nome: 'Flor de pétalas',
        descricao: 'Quatro toques nas pétalas de uma flor.',
      },
    },
    trava: {
      titulo: 'Digite seu PIN',
      subtitulo: {
        numerico: 'Digite os 4 dígitos do seu PIN.',
        petalas: 'Toque nas pétalas da sua sequência.',
      },
      esqueci: 'Esqueci meu PIN',
      esqueciDica: 'Você volta a entrar com e-mail e senha e pode trocar o PIN.',
    },
    senhaIncorreta: 'A senha não confere. Confira e tente de novo.',
    definir: {
      tituloNovo: 'Proteger com PIN',
      tituloTroca: 'Trocar PIN ou tipo',
      tipo: 'Escolha o tipo de PIN',
      tipoSubtitulo: 'Você pode mudar de tipo quando quiser, na aba Conta.',
      continuar: 'Continuar',
      senhaSubtitulo: 'Para sua segurança, confirme a senha da conta.',
      senha: 'Senha da conta',
      escolher: 'Escolha seu PIN',
      escolherSubtitulo: {
        numerico: 'Digite 4 dígitos. Você pode repetir um dígito.',
        petalas: 'Toque em 4 pétalas. Você pode repetir uma pétala.',
      },
      confirmar: 'Confirme seu PIN',
      confirmarSubtitulo: 'Repita o mesmo PIN.',
      diferente: 'Os dois PINs não são iguais. Vamos escolher de novo.',
      cancelar: 'Agora não',
    },
    conta: {
      semPin: 'Peça uma trava extra para abrir o app.',
      tipoAtual: {
        numerico: 'PIN: numérico',
        petalas: 'PIN: flor de pétalas',
      },
      proteger: 'Proteger com PIN',
      trocar: 'Trocar PIN ou tipo',
      remover: 'Remover PIN',
      removerSubtitulo: 'Confirme a senha da conta para remover o PIN.',
      confirmarRemocao: 'Remover PIN',
      cancelar: 'Cancelar',
    },
  },
  conexao: {
    titulo: 'Não conseguimos conectar',
    texto: 'Verifique sua internet e tente de novo quando quiser.',
    tentarDeNovo: 'Tentar de novo',
  },
  erros: {
    [CodigoErro.CredenciaisInvalidas]:
      'E-mail ou senha não conferem. Confira e tente de novo.',
    [CodigoErro.EmailJaCadastrado]:
      'Já existe uma conta com esse e-mail. Que tal entrar?',
    [CodigoErro.ConsentimentoPendente]:
      'Para registrar seus dados, aceite os termos de uso.',
    [CodigoErro.VersaoTermosDesatualizada]:
      'Os termos foram atualizados. Leia a nova versão para continuar.',
    [CodigoErro.DataNoFuturo]:
      'Essa data ainda não chegou. Escolha hoje ou um dia que já passou.',
    [CodigoErro.AcessoNegado]: 'Você não tem acesso a esse registro.',
    [CodigoErro.NaoEncontrado]:
      'Não encontramos esse registro. Ele pode já ter sido removido.',
    [CodigoErro.CodigoRecuperacaoInvalido]:
      'Esse código não está valendo: ele pode ter vencido ou ter algum dígito diferente. Peça um novo código e tente de novo.',
    [CodigoErro.PrazoNoPassado]:
      'Essa data limite já passou. Escolha hoje ou um dia à frente.',
    [CodigoErro.DataAdiamentoInvalida]:
      'Escolha um dia depois daquele em que você ia fazer a tarefa, a partir de hoje.',
    [CodigoErro.DataPlanejamentoInvalida]: 'Escolha hoje ou um dia à frente para planejar a tarefa.',
    [CodigoErro.TarefaConcluida]: 'Essa tarefa já foi concluída. Sua lista será atualizada.',
    [CodigoErro.TarefaAlterada]:
      'Essa tarefa mudou enquanto você escolhia a data. Atualize a lista e tente de novo.',
    [CodigoErro.PinIncorreto]:
      'Essa sequência não confere. Respire e tente de novo quando quiser.',
    [CodigoErro.PinBloqueado]:
      'Vamos fazer uma pausa. Tente de novo em alguns minutos ou entre com seu e-mail e senha.',
    [CodigoErro.PinNaoDefinido]:
      'Sua conta não tem PIN. Você pode criar um na aba Conta.',
    [CodigoErro.SemReajusteParaDesfazer]:
      'Essa tarefa já não está entre as que ficaram para amanhã. Sua lista será atualizada.',
    validacao: 'Confira os campos destacados.',
    generico: 'Algo não saiu como esperado. Tente de novo em instantes.',
  },
} as const;
