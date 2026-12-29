import { DomainError } from '../shared/errors'

// Sistema Zero Escola, lote E6: as vagas, as licenças e o aluno no tablet da escola.

/** 400 `SCHOOL_ACCESS_INVALID`: o pedido do serviço das escolas fora da forma do fio. */
export class SchoolAccessInvalidError extends DomainError {
  readonly code = 'SCHOOL_ACCESS_INVALID'
  constructor(message = 'Confira o pedido das vagas da escola.') {
    super(message)
  }
}

/** 403 `SCHOOL_SEAT_REQUIRED`: o aluno não tem vaga vigente nesta escola para este conteúdo. */
export class SchoolSeatRequiredError extends DomainError {
  readonly code = 'SCHOOL_SEAT_REQUIRED'
  constructor(message = 'Esta aula ainda não está liberada para você na escola.') {
    super(message)
  }
}

/**
 * Lote K: 404 `SCHOOL_ACTIVITY_NOT_FOUND`: o aluno do tablet não recebeu esta atividade da biblioteca
 * nesta escola (ou ela não está aberta). Não diz qual.
 */
export class SchoolActivityNotFoundError extends DomainError {
  readonly code = 'SCHOOL_ACTIVITY_NOT_FOUND'
  constructor(message = 'Não encontramos esta atividade para você no tablet da escola.') {
    super(message)
  }
}

/**
 * Lote K: 409 `SCHOOL_ACTIVITY_UNAVAILABLE`: a atividade da biblioteca não tem a versão para o aluno
 * fazer, ou o perfil já tem esta atividade aberta por outro caminho (em casa, pela família).
 */
export class SchoolActivityUnavailableError extends DomainError {
  readonly code = 'SCHOOL_ACTIVITY_UNAVAILABLE'
  constructor(message = 'Esta atividade não abre no tablet da escola agora.') {
    super(message)
  }
}

/** 503 `SCHOOL_ACCESS_UNAVAILABLE`: não deu para conferir a escola agora (nunca libera). */
export class SchoolAccessUnavailableError extends DomainError {
  readonly code = 'SCHOOL_ACCESS_UNAVAILABLE'
  constructor(message = 'Não deu para conferir a escola agora. Tente de novo daqui a pouco.') {
    super(message)
  }
}

/**
 * C2b: 403 `SCHOOL_PUBLICATION_CLOSED`: a sessão do crachá não publica além da entrega da aula
 * (Mural dos Criadores, galeria pública, Hub, remix e links de jogar). C4: o mural DA ESCOLA é outro
 * caminho (o serviço das escolas, com a aprovação da professora), que lê a fonte por
 * `SchoolWallSourceService`; esta recusa continua para a publicação de sempre.
 */
export class SchoolPublicationClosedError extends DomainError {
  readonly code = 'SCHOOL_PUBLICATION_CLOSED'
  constructor(
    message = 'No tablet da escola o trabalho não vai para o Mural dos Criadores nem para a galeria.',
  ) {
    super(message)
  }
}

/**
 * C2b: 403 `SCHOOL_GALLERY_DELIVERY_CLOSED`: a galeria de sempre escolhe trabalhos da galeria de
 * casa (ferramenta livre), que o crachá não tem. A fonte da entrega da escola só pode ser o objeto
 * canônico da aula. D3: a galeria da aula do crachá tem o caminho próprio (os trabalhos desta aula,
 * `CanonicalGalleryLessonDelivery`); esta recusa fica na rota da galeria de sempre.
 */
export class SchoolGalleryDeliveryClosedError extends DomainError {
  readonly code = 'SCHOOL_GALLERY_DELIVERY_CLOSED'
  constructor(message = 'Esta entrega usa a galeria de casa e não abre no tablet da escola.') {
    super(message)
  }
}

/**
 * Revisão do C3b: 403 `SCHOOL_ORIGIN_GALLERY_DELIVERY_CLOSED`: em casa, o perfil que a família
 * assumiu da escola não entrega pela galeria, pelo mesmo motivo do C2b: a galeria escolhe trabalhos
 * das ferramentas livres, que esse perfil ainda não guarda na conta (o corte global), e a fonte da
 * entrega dele só pode ser o objeto canônico da aula. Recusa explícita, antes de qualquer cópia. D3:
 * a galeria da aula desse perfil tem o caminho próprio (os trabalhos desta aula); esta recusa fica na
 * galeria de sempre.
 */
export class SchoolOriginGalleryDeliveryClosedError extends DomainError {
  readonly code = 'SCHOOL_ORIGIN_GALLERY_DELIVERY_CLOSED'
  constructor(
    message = 'Com o perfil que veio da escola, a entrega pela galeria ainda não abre em casa.',
  ) {
    super(message)
  }
}
