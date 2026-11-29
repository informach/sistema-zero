import { DomainError } from '../shared/errors'

/** Resgate de uma missão inexistente no catálogo. → 404. */
export class MissionNotFoundError extends DomainError {
  readonly code = 'MISSION_NOT_FOUND'
  constructor(message = 'Missão não encontrada') {
    super(message)
  }
}

/** Resgate antes de concluir a missão. → 409. */
export class MissionNotCompletedError extends DomainError {
  readonly code = 'MISSION_NOT_COMPLETED'
  constructor(message = 'Essa missão ainda não foi concluída') {
    super(message)
  }
}

/** Abrir o baú antes de terminar todas as aulas da unidade. → 409. */
export class UnitNotCompletedError extends DomainError {
  readonly code = 'UNIT_NOT_COMPLETED'
  constructor(message = 'Essa unidade ainda não foi concluída') {
    super(message)
  }
}

/** Janela de férias inválida (datas malformadas, invertidas ou longa demais). → 400. */
export class VacationInvalidError extends DomainError {
  readonly code = 'VACATION_INVALID'
  constructor(message = 'Período de férias inválido') {
    super(message)
  }
}

/** Mês do desafio fora da janela editável (corrente + 11 seguintes). → 400. */
export class ChallengeMonthInvalidError extends DomainError {
  readonly code = 'CHALLENGE_MONTH_INVALID'
  constructor(message = 'Mês fora da janela editável do desafio') {
    super(message)
  }
}

/** Tentativa de definir tema para um mês que já passou. → 400. */
export class ChallengeMonthPastError extends DomainError {
  readonly code = 'CHALLENGE_MONTH_PAST'
  constructor(message = 'Não dá para definir tema de um mês que já passou') {
    super(message)
  }
}

/** Tema (fixo ou da biblioteca) inexistente. → 404. */
export class ChallengeThemeNotFoundError extends DomainError {
  readonly code = 'CHALLENGE_THEME_NOT_FOUND'
  constructor(message = 'Tema do desafio não encontrado') {
    super(message)
  }
}

/** Tema arquivado não pode ser escolhido para um mês novo. → 409. */
export class ChallengeThemeArchivedError extends DomainError {
  readonly code = 'CHALLENGE_THEME_ARCHIVED'
  constructor(message = 'Esse tema está arquivado; reative-o para usá-lo') {
    super(message)
  }
}

/**
 * O protetor de sequência não é mais vendido (Famílias e Escolas, lote 3: o ECA Digital veda
 * mecanismo pago que force o retorno). Os protetores já guardados continuam valendo. → 410.
 */
export class StreakFreezeRetiredError extends DomainError {
  readonly code = 'STREAK_FREEZE_RETIRED'
  constructor(
    message = 'O protetor da sequência não é mais vendido. Os que você já tem continuam valendo.',
  ) {
    super(message)
  }
}

/**
 * Ranking e liga GERAIS fora do acesso da conta (Famílias e Escolas, lote 12): a conta tem só
 * matrículas da instituição e/ou do plano pelo código. Motivo PRÓPRIO, para a tela da criança
 * mostrar um recado neutro em vez de "tente de novo" (não é falha). → 403.
 */
export class RankingNotInPlanError extends DomainError {
  readonly code = 'RANKING_NOT_IN_PLAN'
  constructor(message = 'O ranking geral não faz parte deste acesso') {
    super(message)
  }
}

/**
 * Os pais desligaram "Deixar <nome> aparecer no ranking" (Famílias e Escolas, lote 12): o perfil
 * está fora do ranking e da liga gerais. Motivo PRÓPRIO, para a tela da criança mostrar um recado
 * neutro, sem "tente de novo" e sem tom de castigo (não é falha). → 403.
 */
export class RankingHiddenByParentError extends DomainError {
  readonly code = 'RANKING_HIDDEN_BY_PARENT'
  constructor(message = 'O ranking está desligado para este perfil') {
    super(message)
  }
}
