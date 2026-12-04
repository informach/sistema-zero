import type { EditorialErrorCode } from '@sistemazero/core/editorial'
import { DomainError } from '../shared/errors'

/** Erros da esteira de publicação; o status HTTP vem de `EDITORIAL_ERROR_STATUS` (Core). */
export class EditorialError extends DomainError {
  constructor(
    readonly code: EditorialErrorCode,
    message: string,
  ) {
    super(message)
  }
}

export const editorialNotFound = () =>
  new EditorialError('EDITORIAL_ITEM_NOT_FOUND', 'Não encontramos este item da Publicação.')

export const editorialConflict = () =>
  new EditorialError(
    'EDITORIAL_VERSION_CONFLICT',
    'Outra pessoa mudou este item enquanto você editava. Abra de novo para ver a versão atual.',
  )

export const editorialLocked = () =>
  new EditorialError('EDITORIAL_LOCKED', 'Este item já foi publicado e não muda mais.')

export const finalReviewNeedsAuthor = () =>
  new EditorialError(
    'EDITORIAL_INPUT_INVALID',
    'Registre quem fez o conteúdo antes da revisão final.',
  )

export const finalReviewSamePerson = () =>
  new EditorialError(
    'EDITORIAL_SAME_REVIEWER',
    'A revisão final é de outra pessoa: quem fez o conteúdo não marca a própria revisão.',
  )

export const notQualified = (missing: readonly string[]) =>
  new EditorialError('EDITORIAL_NOT_QUALIFIED', `Ainda falta qualificar: ${missing.join('; ')}.`)
