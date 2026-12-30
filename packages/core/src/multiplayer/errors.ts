type ErrorDefinition = {
  httpStatus: 400 | 401 | 403 | 404 | 409 | 410 | 422 | 429 | 503
  child: string
  guardian: string
  operator: string
}

/** Mensagens estáticas: nunca interpolar identidade, motivo privado ou exceção do servidor. */
export const MULTIPLAYER_ERRORS = {
  COMPOSITION_CONFLICT: {
    httpStatus: 422,
    child: 'Escolha um motor para o jogo. Multiplayer pode acompanhar esse motor.',
    guardian: 'O projeto aceita uma extensão principal e Multiplayer como complemento.',
    operator: 'A declaração de extensões não atende à política de composição.',
  },
  ADAPTER_UNSUPPORTED: {
    httpStatus: 422,
    child: 'Esta versão do jogo ainda não está pronta para Multiplayer. Seu projeto foi guardado.',
    guardian: 'Esta combinação de motor e versão ainda não foi aprovada para Multiplayer.',
    operator: 'O catálogo aprovado não contém uma combinação compatível de motor e adaptador.',
  },
  RULES_INVALID: {
    httpStatus: 422,
    child: 'Não foi possível usar essa ação. Confira os blocos do jogo e tente de novo.',
    guardian: 'A ação ou as regras do jogo precisam ser conferidas antes de continuar.',
    operator: 'A mensagem ou referência não atende ao contrato de regras desta publicação.',
  },
  RULES_BUDGET_EXCEEDED: {
    httpStatus: 422,
    child: 'Este jogo tem mais tarefas de uma vez do que a sala consegue fazer. Ajuste os blocos.',
    guardian: 'As regras ultrapassam o limite de trabalho permitido para uma sala.',
    operator: 'O orçamento calculado do artefato ultrapassa os limites da versão.',
  },
  PROTOCOL_MISMATCH: {
    httpStatus: 409,
    child: 'O jogo precisa ser atualizado para entrar nesta sala. Feche e abra o jogo novamente.',
    guardian: 'As versões do jogo e da sala são diferentes. Reabra o jogo para atualizar.',
    operator: 'A versão de protocolo, formato ou limites não é suportada neste ambiente.',
  },
  PREDICTION_RESYNC_REQUIRED: {
    httpStatus: 409,
    child: 'Vamos atualizar a partida para você continuar. Só um instante.',
    guardian: 'A partida precisa receber um estado atualizado antes de continuar.',
    operator: 'O histórico limitado de previsão exige uma nova confirmação autoritativa.',
  },
  PUBLICATION_HIDDEN: {
    httpStatus: 404,
    child: 'Este jogo não está disponível agora. Você pode escolher outro jogo.',
    guardian: 'Esta publicação não está disponível para execução neste momento.',
    operator: 'A publicação não pode ser oferecida neste contexto de visibilidade.',
  },
  OWNERSHIP_UNRESOLVED: {
    httpStatus: 503,
    child: 'Não conseguimos preparar este jogo agora. Tente novamente daqui a pouco.',
    guardian: 'Não foi possível confirmar os dados necessários para preparar o jogo.',
    operator: 'A prova atual de propriedade da publicação não pôde ser resolvida.',
  },
  HOSTING_UNAVAILABLE: {
    httpStatus: 403,
    child:
      'Este jogo está guardado, mas não pode abrir uma sala agora. Peça ajuda a um responsável.',
    guardian: 'O jogo está preservado, mas o acesso atual do autor não permite hospedá-lo.',
    operator: 'A política efetiva de hospedagem não autoriza uma nova execução.',
  },
  EXTENSION_LOCKED: {
    httpStatus: 403,
    child:
      'Este jogo usa ferramentas que você ainda vai ganhar nas aventuras. Ele continua guardado e vai abrir quando você ganhar essas ferramentas.',
    guardian:
      'O jogo usa uma ferramenta do Estúdio que a criança ainda não conquistou nos cursos. O projeto continua guardado.',
    operator: 'O projeto declara uma extensão que a regra do editor ainda não libera para o autor.',
  },
  ACCESS_ENDED: {
    httpStatus: 410,
    child: 'O tempo de acesso deste jogo terminou. Seu projeto continua guardado.',
    guardian: 'O período de execução terminou. A publicação e o código continuam preservados.',
    operator: 'O prazo efetivo da capacidade de execução foi atingido.',
  },
  PARENT_PERMISSION_REQUIRED: {
    httpStatus: 403,
    child: 'Peça a um responsável para ajudar você a entrar nesta sala.',
    guardian: 'É necessária uma autorização atual do responsável para esta participação.',
    operator: 'A participação depende de consentimento ou autorização contextual vigente.',
  },
  SPACE_FORBIDDEN: {
    httpStatus: 403,
    child: 'Não foi possível entrar nesta sala. Peça ajuda a um responsável.',
    guardian: 'Esta participação não está autorizada no espaço solicitado.',
    operator: 'A política de espaço e vínculo não autoriza a operação solicitada.',
  },
  INVITE_INVALID: {
    httpStatus: 404,
    child: 'Este convite não está disponível. Peça um novo convite a quem abriu a sala.',
    guardian: 'O convite não está disponível. Solicite outro à pessoa que abriu a sala.',
    operator: 'O convite não pode ser resolvido para uma participação autorizada.',
  },
  TICKET_INVALID: {
    httpStatus: 401,
    child: 'Não conseguimos conectar você. Volte ao convite e tente entrar novamente.',
    guardian: 'A conexão não foi autorizada. Inicie uma nova entrada pelo convite.',
    operator: 'A capacidade de conexão está ausente, vencida ou já foi consumida.',
  },
  ADMISSION_PENDING: {
    httpStatus: 409,
    child: 'Seu pedido foi enviado. Aguarde a autorização para entrar na sala.',
    guardian: 'A entrada aguarda as aprovações necessárias para esta participação.',
    operator: 'A solicitação de participação ainda não concluiu o fluxo de admissão.',
  },
  PLAYER_LIMIT: {
    httpStatus: 409,
    child: 'Esta sala já tem quatro pessoas. Aguarde uma vaga ou combine outra partida.',
    guardian: 'Os quatro lugares desta sala estão ocupados ou reservados.',
    operator: 'O limite de participantes, incluindo reservas e reconexões, foi atingido.',
  },
  AUTHOR_ROOM_LIMIT: {
    httpStatus: 409,
    child: 'Os jogos deste autor já têm três salas abertas. Aguarde uma delas terminar.',
    guardian:
      'O perfil autor já usa os três lugares de salas simultâneas entre todos os seus jogos.',
    operator: 'Os três slots globais de sala do perfil autor estão ocupados.',
  },
  HOST_ROOM_LIMIT: {
    httpStatus: 409,
    child: 'Você já está cuidando de uma sala. Termine essa partida antes de abrir outra.',
    guardian: 'Esta pessoa já hospeda uma sala. Encerre a sala atual antes de criar outra.',
    operator: 'O limite simultâneo de salas do perfil anfitrião foi atingido.',
  },
  CAPACITY_REACHED: {
    httpStatus: 503,
    child: 'Não temos espaço para uma nova sala agora. Tente novamente daqui a pouco.',
    guardian: 'A capacidade do serviço está ocupada. Tente criar a sala mais tarde.',
    operator: 'A admissão foi recusada pelo limite global de capacidade do serviço.',
  },
  RATE_LIMITED: {
    httpStatus: 429,
    child: 'Foram muitas tentativas seguidas. Espere um pouquinho e tente de novo.',
    guardian: 'O limite de tentativas foi atingido. Aguarde antes de tentar novamente.',
    operator: 'A operação ultrapassou o orçamento de frequência ou rajada permitido.',
  },
  STALE_GENERATION: {
    httpStatus: 409,
    child: 'A sala mudou enquanto você entrava. Volte ao convite para conectar de novo.',
    guardian: 'A conexão usa uma versão antiga da sala. Faça uma nova entrada.',
    operator: 'A geração ou época recebida não corresponde à posse atual da sala.',
  },
  RECONNECT_EXPIRED: {
    httpStatus: 410,
    child: 'O tempo para voltar passou. Combine uma nova entrada com quem abriu a sala.',
    guardian: 'O período de reconexão terminou. Uma nova entrada depende de admissão.',
    operator: 'A reserva de reconexão expirou e não permite restaurar a participação.',
  },
  ROOM_OUTPUT_EXCEEDED: {
    httpStatus: 422,
    child:
      'Este jogo tem coisas demais se mexendo ao mesmo tempo para jogar online. Tire algumas e tente de novo. Seu projeto está guardado.',
    guardian:
      'O jogo enviaria às telas mais dados por segundo do que a sala online permite. Diminua o que se mexe ao mesmo tempo.',
    operator:
      'A saída projetada das regras com deltas (projectRoomOutput) passa de roomOutputBytesPerSecond.',
  },
  RUNTIME_BUDGET_EXCEEDED: {
    httpStatus: 422,
    child: 'A sala precisou parar porque o jogo ficou pesado demais. Seu projeto está guardado.',
    guardian: 'A execução atingiu um limite técnico e a sala foi encerrada com segurança.',
    operator: 'A execução ultrapassou o orçamento de memória, trabalho ou saída permitido.',
  },
  RECOVERY_FAILED: {
    httpStatus: 503,
    child: 'Não conseguimos recuperar esta partida. Você pode combinar uma nova sala.',
    guardian: 'A sala não pôde ser recuperada. Abra outra sala para uma nova partida.',
    operator: 'A recuperação da sala não concluiu a validação do estado durável no prazo.',
  },
  SERVICE_UNAVAILABLE: {
    httpStatus: 503,
    child: 'Não conseguimos abrir o Multiplayer agora. Tente novamente daqui a pouco.',
    guardian: 'O serviço de Multiplayer está indisponível neste momento. Tente mais tarde.',
    operator:
      'Uma dependência necessária está indisponível. Consulte os registros correlacionados.',
  },
} as const satisfies Record<string, ErrorDefinition>

export type MultiplayerErrorCode = keyof typeof MULTIPLAYER_ERRORS
export type MultiplayerErrorAudience = 'child' | 'guardian' | 'operator'

export function multiplayerErrorView(
  code: MultiplayerErrorCode,
  audience: MultiplayerErrorAudience,
) {
  const definition = MULTIPLAYER_ERRORS[code]
  return { code, httpStatus: definition.httpStatus, message: definition[audience] }
}
