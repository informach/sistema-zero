import {
  type LearnerRemovalPeerReceipt,
  type LearnerRemovalPeerRequest,
  LearnerRemovalPeerRequestSchema,
  type LearnerRemovalPurpose,
  type LearnerRemovalPurposeRequest,
} from '@sistemazero/core/account-removal/learner'

/** O Auth não confirmou (ainda no prazo, cancelada, ou hash diferente): nada é apagado. → 409 */
export class ExclusaoNaoConfirmadaError extends Error {
  readonly code = 'LEARNER_REMOVAL_NOT_CONFIRMED'
  constructor() {
    super('A exclusão deste perfil não está confirmada para apagar agora.')
  }
}
/** O pedido não confere com o recibo já gravado ou com este serviço. → 409 */
export class ExclusaoEmConflitoError extends Error {
  readonly code = 'LEARNER_REMOVAL_PEER_CONFLICT'
  constructor() {
    super('O pedido de exclusão não confere com o que já foi feito.')
  }
}
/** O propósito não pôde ser lido ou a janela acabou: o Auth tenta de novo. → 503 */
export class PropositoIndisponivelError extends Error {
  readonly code = 'LEARNER_REMOVAL_PURPOSE_UNAVAILABLE'
  constructor() {
    super('A exclusão não pôde ser conferida agora.')
  }
}

export interface FonteDoProposito {
  ler(pedido: LearnerRemovalPurposeRequest): Promise<LearnerRemovalPurpose>
}
export interface JanelaDoProposito {
  validoAte: number
  conferir: () => number
  pedidoPor: string
}
export interface RepositorioDaExclusao {
  apagar(
    pedido: LearnerRemovalPeerRequest,
    janela: JanelaDoProposito,
  ): Promise<LearnerRemovalPeerReceipt>
}

/**
 * Par do jogo na exclusão definitiva do perfil da criança (lote 7). Relê o propósito no Auth (o
 * prazo dos 7 dias passou e a operação segue viva) e só então apaga, dentro da janela de 2 s.
 */
export class ServicoDaExclusaoDaCrianca {
  constructor(
    private readonly propositos: FonteDoProposito,
    private readonly repo: RepositorioDaExclusao,
    private readonly relogio: () => Date,
  ) {}

  async apagar(entrada: LearnerRemovalPeerRequest) {
    const pedido = LearnerRemovalPeerRequestSchema.parse(entrada)
    if (pedido.namespace !== 'arquipelago') throw new ExclusaoEmConflitoError()
    const proposito = await this.propositos.ler({
      purpose: 'learner_removal_purpose_v1',
      operationId: pedido.operationId,
      target: pedido.target,
    })
    const confirmacao = proposito.confirmation
    if (
      !confirmacao ||
      proposito.request.operationId !== pedido.operationId ||
      confirmacao.record.target.profileId !== pedido.target.profileId ||
      confirmacao.purposeHash !== pedido.expectedPurposeHash
    )
      throw new ExclusaoNaoConfirmadaError()
    const conferidoEm = Date.parse(proposito.checkedAt),
      validoAte = Date.parse(proposito.validUntil)
    const conferir = () => {
      const agora = this.relogio().getTime()
      if (!Number.isFinite(agora) || agora < conferidoEm || agora >= validoAte)
        throw new PropositoIndisponivelError()
      return agora
    }
    conferir()
    return this.repo.apagar(pedido, {
      validoAte,
      conferir,
      pedidoPor: confirmacao.record.requestedBy,
    })
  }
}
