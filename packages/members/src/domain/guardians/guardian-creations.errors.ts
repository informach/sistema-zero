import { DomainError } from '@sistemazero/core/errors'

/** A criação não está entre as vivas da criança (apagada, de outro perfil ou de outra ferramenta). */
export class GuardianCreationNotFoundError extends DomainError {
  readonly code = 'GUARDIAN_CREATION_NOT_FOUND'
  constructor() {
    super('Esta criação não está mais na conta da criança.')
  }
}

/** A criação está guardada em partes (só o Estúdio faz isso): a aba não monta o arquivo. */
export class GuardianCreationUnsupportedError extends DomainError {
  readonly code = 'GUARDIAN_CREATION_UNSUPPORTED'
  constructor() {
    super('Esta criação ainda não pode ser baixada por aqui.')
  }
}

/** O envio não está esperando (já veio, foi cancelado ou é de outro perfil). */
export class GuardianCreationDropNotFoundError extends DomainError {
  readonly code = 'GUARDIAN_CREATION_DROP_NOT_FOUND'
  constructor() {
    super('Este arquivo não está mais esperando a criança.')
  }
}

/** Já há envios demais esperando a criança. */
export class GuardianCreationDropsFullError extends DomainError {
  readonly code = 'GUARDIAN_CREATION_DROPS_FULL'
  constructor(readonly max: number) {
    super(`Já há ${max} arquivos esperando a criança. Espere ela abrir ou cancele algum.`)
  }
}

/** O pedido de envio não confere (chave, nome, tamanho ou id repetido). */
export class GuardianCreationDropInvalidError extends DomainError {
  readonly code = 'GUARDIAN_CREATION_DROP_INVALID'
  constructor(message = 'O arquivo enviado não confere.') {
    super(message)
  }
}

/** Só o perfil da criança, na própria sessão, recebe e confirma os envios. */
export class CreationDropSoDaCriancaError extends DomainError {
  readonly code = 'CREATION_DROP_SO_DA_CRIANCA'
  constructor() {
    super('Só o perfil da criança recebe os arquivos do responsável.')
  }
}

/** O serviço dos envios não foi montado. */
export class GuardianCreationsUnavailableError extends DomainError {
  readonly code = 'GUARDIAN_CREATIONS_UNAVAILABLE'
  constructor() {
    super('Não foi possível ler as criações agora. Tente de novo.')
  }
}
