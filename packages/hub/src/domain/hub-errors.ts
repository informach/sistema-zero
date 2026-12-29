import { DomainError } from './shared/errors'

// ── Não encontrado (404) ─────────────────────────────────────────────────────
export class SpaceNotFoundError extends DomainError {
  readonly code = 'SPACE_NOT_FOUND'
  constructor(message = 'Servidor não encontrado') {
    super(message)
  }
}
export class ChannelNotFoundError extends DomainError {
  readonly code = 'CHANNEL_NOT_FOUND'
  constructor(message = 'Canal não encontrado') {
    super(message)
  }
}
export class ThreadNotFoundError extends DomainError {
  readonly code = 'THREAD_NOT_FOUND'
  constructor(message = 'Tópico não encontrado') {
    super(message)
  }
}
export class CommentNotFoundError extends DomainError {
  readonly code = 'COMMENT_NOT_FOUND'
  constructor(message = 'Comentário não encontrado') {
    super(message)
  }
}
export class AttachmentNotFoundError extends DomainError {
  readonly code = 'ATTACHMENT_NOT_FOUND'
  constructor(message = 'Anexo não encontrado') {
    super(message)
  }
}
export class ReportNotFoundError extends DomainError {
  readonly code = 'REPORT_NOT_FOUND'
  constructor(message = 'Denúncia não encontrada') {
    super(message)
  }
}

// ── Acesso / permissão (403) ─────────────────────────────────────────────────
export class AccessDeniedError extends DomainError {
  readonly code = 'ACCESS_DENIED'
  constructor(message = 'Você não tem acesso a este recurso') {
    super(message)
  }
}
export class AccessUnavailableError extends DomainError {
  readonly code = 'ACCESS_UNAVAILABLE'
  constructor(message = 'Não foi possível verificar seu acesso agora') {
    super(message)
  }
}
export class LearningPublicationClassificationRequiredError extends DomainError {
  readonly code = 'LEARNING_PUBLICATION_CLASSIFICATION_REQUIRED'
  constructor() {
    super('A origem desta publicação precisa ser conferida pela equipe antes de continuar.')
  }
}
/** Canal só permite staff postar, ou tópico travado. → 403. */
export class PostingNotAllowedError extends DomainError {
  readonly code = 'POSTING_NOT_ALLOWED'
  constructor(message = 'Não é permitido postar aqui') {
    super(message)
  }
}
export class UserMutedError extends DomainError {
  readonly code = 'USER_MUTED'
  constructor(message = 'Você está silenciado neste servidor') {
    super(message)
  }
}
export class UserBannedError extends DomainError {
  readonly code = 'USER_BANNED'
  constructor(message = 'Você está banido deste servidor') {
    super(message)
  }
}

// ── Validação (400) ──────────────────────────────────────────────────────────
export class AttachmentTooLargeError extends DomainError {
  readonly code = 'ATTACHMENT_TOO_LARGE'
  constructor(message = 'Anexo acima do limite de tamanho') {
    super(message)
  }
}
export class AttachmentTypeNotAllowedError extends DomainError {
  readonly code = 'ATTACHMENT_TYPE_NOT_ALLOWED'
  constructor(message = 'Tipo de anexo não permitido') {
    super(message)
  }
}
export class TooManyAttachmentsError extends DomainError {
  readonly code = 'TOO_MANY_ATTACHMENTS'
  constructor(message = 'Número de anexos acima do limite') {
    super(message)
  }
}
export class EmojiNotAllowedError extends DomainError {
  readonly code = 'EMOJI_NOT_ALLOWED'
  constructor(message = 'Emoji não permitido') {
    super(message)
  }
}
export class InvalidReorderError extends DomainError {
  readonly code = 'VALIDATION_ERROR'
  constructor(message = 'Reordenação inválida (envie os ids exatos dos filhos atuais)') {
    super(message)
  }
}
/** Cursor emitido por OUTRA ordem da listagem (ex.: de "Novidades" pedido em "Mais jogados"). */
export class CursorSortMismatchError extends DomainError {
  readonly code = 'VALIDATION_ERROR'
  constructor(message = 'Este cursor é de outra ordem da listagem; recomece da primeira página') {
    super(message)
  }
}

// ── Conflito (409) ───────────────────────────────────────────────────────────
export class DuplicateSlugError extends DomainError {
  readonly code = 'DUPLICATE_SLUG'
  constructor(message = 'Já existe um recurso com esse identificador (slug)') {
    super(message)
  }
}
export class ConcurrencyConflictError extends DomainError {
  readonly code = 'CONCURRENCY_CONFLICT'
  constructor(message = 'Conflito de concorrência; tente novamente') {
    super(message)
  }
}
/** Recurso inexistente ou já decidido (Famílias e Escolas, lote 7). */
export class AppealNotFoundError extends DomainError {
  readonly code = 'APPEAL_NOT_FOUND'
  constructor(message = 'Pedido de revisão não encontrado') {
    super(message)
  }
}

/** A publicação já tem um pedido de revisão (um por publicação). */
export class AppealExistsError extends DomainError {
  readonly code = 'APPEAL_EXISTS'
  constructor(message = 'Você já pediu a revisão desta publicação.') {
    super(message)
  }
}

/** Só publicação escondida ou recusada pode ter pedido de revisão (apagada é final). */
export class AppealNotAllowedError extends DomainError {
  readonly code = 'APPEAL_NOT_ALLOWED'
  constructor(message = 'Esta publicação não pode ter pedido de revisão.') {
    super(message)
  }
}

/** Conteúdo já moderado/em estado que não permite a transição pedida. → 409. */
export class InvalidModerationStateError extends DomainError {
  readonly code = 'INVALID_MODERATION_STATE'
  constructor(message = 'Ação de moderação inválida para o estado atual') {
    super(message)
  }
}

// ── O mural de cada instituição (Famílias e Escolas, lote 17) ──────────────────
/**
 * Publicar no mural da instituição recusado (403). O MESMO código e a mesma frase para outra
 * instituição, mural desligado, pausado ou sem autorização: nada se revela.
 */
export class WallClosedError extends DomainError {
  readonly code = 'WALL_CLOSED'
  constructor(message = 'Este mural não está aberto para publicar agora.') {
    super(message)
  }
}

/**
 * P1-14: o responsável recusou a publicação de criações da criança nos espaços do Sistema Zero.
 * A entrega privada à equipe continua disponível. → 403.
 */
export class SocialPublicationRefusedError extends DomainError {
  readonly code = 'SOCIAL_PUBLICATION_REFUSED'
  constructor(
    message = 'Seu responsável escolheu não publicar criações no Mural. Você pode enviar o projeto só para a equipe ver.',
  ) {
    super(message)
  }
}

/** P1-14: não deu para conferir a escolha do responsável agora; nada é publicado. → 503. */
export class PublicationConsentUnavailableError extends DomainError {
  readonly code = 'PUBLICATION_CONSENT_UNAVAILABLE'
  constructor(message = 'Não deu para publicar agora. Tente de novo em instantes.') {
    super(message)
  }
}

/** Escola sem o ano no vínculo da criança (regra adotada 60). → 403. */
export class WallGradeMissingError extends DomainError {
  readonly code = 'WALL_GRADE_MISSING'
  constructor(message = 'Para publicar no mural da escola, a escola precisa informar o seu ano.') {
    super(message)
  }
}

/** "Publicar como jogo novo" com o post em outro mural (um jogo fica em um mural só). → 409. */
export class ShowcaseOtherWallError extends DomainError {
  readonly code = 'SHOWCASE_OTHER_WALL'
  constructor(
    message = 'Este jogo já está em outro mural. Escolha esse mural para atualizar, ou mude o jogo de mural.',
  ) {
    super(message)
  }
}

/** Trocar de mural: o post do próprio autor não existe. → 404. */
export class ShowcaseNotFoundError extends DomainError {
  readonly code = 'SHOWCASE_NOT_FOUND'
  constructor(message = 'Publicação não encontrada') {
    super(message)
  }
}

/** Trocar de mural: post fora do ar, pendente ou de mural adulto. → 409. */
export class ShowcaseMoveNotAllowedError extends DomainError {
  readonly code = 'SHOWCASE_MOVE_NOT_ALLOWED'
  constructor(message = 'Este jogo está fora do ar e não pode mudar de mural agora.') {
    super(message)
  }
}

/** O mural da instituição não muda pelo Admin do hub. → 409. */
export class InstitutionWallManagedError extends DomainError {
  readonly code = 'INSTITUTION_WALL_MANAGED'
  constructor(message = 'Este mural é da instituição: muda pelo Admin das instituições.') {
    super(message)
  }
}

/** As rotas de quem cuida do mural da instituição (tirar do ar). → 403. */
export class NotWallStaffError extends DomainError {
  readonly code = 'NOT_WALL_STAFF'
  constructor(message = 'Esta parte é de quem cuida do mural da instituição.') {
    super(message)
  }
}

/** `GET /hub/my-walls` é só da sessão de perfil Kids. → 403. */
export class KidsOnlyError extends DomainError {
  readonly code = 'KIDS_ONLY'
  constructor(message = 'Esta parte é só da área da criança.') {
    super(message)
  }
}

export class MuralBandChangedError extends DomainError {
  readonly code = 'MURAL_BAND_CHANGED'
  constructor() {
    super('Sua faixa mudou. Atualize o mural para continuar.')
  }
}
