import type {
  SchoolWallHubCount,
  SchoolWallHubCounts,
  SchoolWallHubDecide,
  SchoolWallHubPage,
  SchoolWallHubPost,
  SchoolWallHubQuery,
  SchoolWallHubSubmit,
  SchoolWallHubWithdraw,
} from '@sistemazero/core/institutions'
import { DomainError } from '../shared/errors'

/**
 * C4 (Sistema Zero Escola, S03): o mural da escola no hub. O hub guarda o envio e a decisão da
 * equipe da escola; quem pode ver ou decidir vem do serviço das escolas a cada pedido (a lista de
 * autores que a autoridade de agora alcança). O hub nunca devolve nem muda o envio de um autor fora
 * dessa lista, e nunca decide sem a revisão e a impressão do jogo que a pessoa viu.
 */

/** 404: o envio não existe nesta escola ou o autor está fora do alcance de quem pede. */
export class SchoolWallPostNotFoundError extends DomainError {
  readonly code = 'SCHOOL_WALL_POST_NOT_FOUND'
  constructor() {
    super('Este jogo não está no mural que você alcança.')
  }
}

/** 409: o envio já foi decidido de outro jeito (ou não está mais esperando). */
export class SchoolWallAlreadyDecidedError extends DomainError {
  readonly code = 'SCHOOL_WALL_ALREADY_DECIDED'
  constructor() {
    super('Este jogo já foi decidido. Atualize a página para ver como está.')
  }
}

/** 409: a decisão veio com outra revisão ou outra impressão do jogo. */
export class SchoolWallSourceChangedError extends DomainError {
  readonly code = 'SCHOOL_WALL_SOURCE_CHANGED'
  constructor() {
    super('O jogo mudou depois do envio. O aluno precisa mandar de novo.')
  }
}

/** 409: o mesmo pedido de envio chegou com outro jogo, ou outro envio venceu ao mesmo tempo. */
export class SchoolWallRequestConflictError extends DomainError {
  readonly code = 'SCHOOL_WALL_REQUEST_CONFLICT'
  constructor() {
    super('Outro envio deste jogo chegou ao mesmo tempo. Tente de novo.')
  }
}

export interface SchoolWallRepository {
  /**
   * Um envio novo. O mesmo pedido devolve o mesmo envio (`created: false`); o mesmo jogo na mesma
   * revisão e impressão, ainda vivo, também (a aprovação não volta a esperar). Outra versão marca
   * o envio vivo anterior `substituido` na mesma transação.
   */
  submit(
    input: SchoolWallHubSubmit & { id: string; now: Date },
  ): Promise<{ post: SchoolWallHubPost; created: boolean }>
  /**
   * Os envios dos autores pedidos, nas situações pedidas, do mais novo ao mais antigo. Com
   * `latestPerGame`, só o envio mais novo de cada jogo. O cursor torto é recusado (nunca ignorado).
   */
  query(input: SchoolWallHubQuery): Promise<SchoolWallHubPage>
  /** Revisão do C4: quantos envios cada autor tem, com o mesmo filtro da consulta. */
  count(input: SchoolWallHubCount): Promise<SchoolWallHubCounts>
  /** A decisão da equipe (trava a linha). Repetir a mesma decisão devolve o mesmo envio. */
  decide(input: SchoolWallHubDecide & { now: Date }): Promise<SchoolWallHubPost>
  /** O próprio aluno tira o envio vivo. Repetir devolve o mesmo envio. */
  withdraw(input: SchoolWallHubWithdraw & { now: Date }): Promise<SchoolWallHubPost>
}
