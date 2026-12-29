import { DomainError } from '../shared/errors'

export class StudioStorageProtocolError extends DomainError {
  readonly code = 'STUDIO_STORAGE_PROTOCOL_REQUIRED'
  constructor() {
    super('Esta operação precisa de um leitor compatível com o armazenamento do Estúdio.')
  }
}

/** O editor não entende o formato já guardado/reservado. Não deve refazer o upload. */
export class CreationClientOutdatedError extends DomainError {
  readonly code = 'CREATION_CLIENT_OUTDATED'
  constructor(readonly requiredVersion: number) {
    super('Atualize a página para editar esta criação; ela usa um formato mais novo')
  }
}

/**
 * Revisão do C3: o perfil que a família assumiu da escola (origem institucional) só tem o
 * armazenamento canônico, que ainda não guarda as ferramentas livres em casa. Os gravadores V1
 * (Estúdio, Pinta e Molda) recusam antes de gravar, em vez de cair na cerca do banco (500). → 409.
 */
export class SchoolOriginCreationsClosedError extends DomainError {
  readonly code = 'CREATION_PROFILE_SCHOOL_ORIGIN'
  constructor() {
    super(
      'Com o perfil que veio da escola, este trabalho ainda não fica guardado na conta. Ele continua guardado neste aparelho.',
    )
  }
}

/**
 * C3b: o transporte canônico de casa (rascunhos da aula) só serve o perfil de origem institucional
 * que a família assumiu da escola. Qualquer outro perfil segue no gravador V1 de sempre. → 409.
 */
export class SchoolOriginCreationSourceRequiredError extends DomainError {
  readonly code = 'CREATION_PROFILE_NOT_SCHOOL_ORIGIN'
  constructor() {
    super('Este perfil guarda os trabalhos pelo caminho de sempre.')
  }
}

/**
 * C3b: o perfil assumido da escola ainda não foi admitido no Members (registro canônico, âncora e
 * recibo das criações). O caminho de casa nunca admite nem materializa o perfil. → 409.
 */
export class SchoolOriginProfileNotAdmittedError extends DomainError {
  readonly code = 'CREATION_PROFILE_NOT_ADMITTED'
  constructor() {
    super('Este perfil ainda está sendo preparado. O trabalho continua guardado neste aparelho.')
  }
}

/**
 * Virada, lote V1: quanto o cliente espera antes de tentar de novo com a fonte das criações pausada
 * (`Retry-After` do 503). A pausa da virada dura minutos; 30 s mantém uma tentativa por aba a cada
 * meio minuto, e o cliente ainda limita a espera a 5 minutos.
 */
export const CREATION_SOURCE_RETRY_AFTER_SECONDS = 30

/**
 * Virada, lote V1: a fonte antiga está pausada para a virada (`frozen`). Nada foi gravado; o
 * cliente guarda o trabalho na fila deste aparelho e tenta de novo depois do `Retry-After`. → 503.
 */
export class CreationSourceMigratingError extends DomainError {
  readonly code = 'CREATION_SOURCE_MIGRATING'
  readonly retryAfterSeconds = CREATION_SOURCE_RETRY_AFTER_SECONDS
  constructor() {
    super(
      'Estamos organizando as criações. O trabalho continua neste aparelho e vai para a conta daqui a pouco.',
    )
  }
}

/**
 * Virada, lote V1: a fonte já é a nova (`canonical`). O gravador antigo não reabre; o editor abre a
 * criação de novo pelo caminho novo (o código que os clientes já conhecem). → 409.
 *
 * Lote V6: `creationSource` diz ao cliente de onde veio a recusa (vai em `details.creationSource`):
 * `canonical_subject` quando o gravador V1 recusa com a fonte em `canonical` (o cliente passa ao
 * transporte canônico) e `legacy` quando o transporte canônico recusa com a fonte em `legacy` (o
 * cliente volta ao V1). Sem o campo, a recusa de sempre (o Estúdio do plano restaurado).
 */
export type CreationSourceHint = 'canonical_subject' | 'legacy'
export class CreationReopenRequiredError extends DomainError {
  readonly code = 'CREATION_REOPEN_REQUIRED'
  constructor(readonly creationSource?: CreationSourceHint) {
    super('Abra a criação de novo para continuar. O que você fez continua neste aparelho.')
  }
}

/**
 * Virada, lote V1: o perfil foi removido (cerca da exclusão ou `deleted_at` canônico). Nenhuma
 * criação nova entra no armazenamento antigo dele. → 410.
 */
export class LearnerProfileRemovedError extends DomainError {
  readonly code = 'LEARNER_PROFILE_REMOVED'
  constructor() {
    super('Este perfil foi excluído.')
  }
}

/** Item inexistente OU de outro dono (nunca vaza existência). → 404. */
export class CreationNotFoundError extends DomainError {
  readonly code = 'CREATION_NOT_FOUND'
  constructor(message = 'Criação não encontrada') {
    super(message)
  }
}

/** Passou do teto por item, do total do perfil ou do número de itens. → 409. */
export class CreationQuotaExceededError extends DomainError {
  readonly code = 'CREATION_QUOTA_EXCEEDED'
  constructor(message = 'Sua conta chegou ao limite de espaço para guardar criações') {
    super(message)
  }
}

/**
 * A reserva veio com uma `baseRevision` que não é mais a corrente: outro aparelho subiu
 * este item depois da última vez que este viu a nuvem. → 409. O cliente resolve o
 * conflito do lado dele (guarda a versão da nuvem como cópia e sobe de novo com a base
 * certa) — nunca sobrescreve às cegas.
 */
export class CreationStaleBaseError extends DomainError {
  readonly code = 'CREATION_STALE_BASE'
  constructor(
    readonly currentRevision: number,
    message = 'Esse item mudou em outro aparelho; sincronize antes de guardar',
  ) {
    super(message)
  }
}

/**
 * A reserva veio com partes que o item ainda NÃO tem e SEM os bytes delas (o cliente
 * comprime só o que falta e reserva de novo). → 409, com `hashes` no corpo. Nada é
 * reservado até a segunda volta.
 */
export class CreationPartsNeedBytesError extends DomainError {
  readonly code = 'CREATION_PARTS_NEED_BYTES'
  constructor(
    readonly hashes: readonly string[],
    message = 'Faltam os bytes de partes novas; reserve de novo com eles',
  ) {
    super(message)
  }
}

/**
 * O `commit` chegou sem confirmar o envio de partes que a reserva exigia (ou o BFF não as
 * achou no R2). → 409, com `hashes`. A reserva NÃO morre: um retry honesto pode passar; o
 * cliente de qualquer modo reserva de novo.
 */
export class CreationPartMissingError extends DomainError {
  readonly code = 'CREATION_PART_MISSING'
  constructor(
    readonly hashes: readonly string[],
    message = 'Partes da revisão não foram enviadas; envie de novo',
  ) {
    super(message)
  }
}

/**
 * O `commit` chegou para uma revisão que não é a reservada (upload velho, dois
 * navegadores disputando, ou nada reservado). → 409. O cliente refaz o upload.
 */
export class CreationRevisionMismatchError extends DomainError {
  readonly code = 'CREATION_REVISION_MISMATCH'
  constructor(message = 'Essa versão já foi substituída; envie de novo') {
    super(message)
  }
}
