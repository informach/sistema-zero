import type {
  GuardianSubjectContextFrame,
  GuardianSubjectContextRequest,
} from '@sistemazero/core/guardian-subject-context'

/** Fonte Auth de guarda + sujeito atuais. Não é Study, licença ou prova de dados históricos. */
export interface GuardianSubjectContextAuthority {
  read(
    request: GuardianSubjectContextRequest,
    window: { readonly deadline: number; readonly clock: () => Date },
  ): Promise<GuardianSubjectContextFrame>
}
