import type { StudyCodeInput } from '../../../domain/ports/study-access-repository.port'
import type { Database } from './db'
import { studyCodes } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Persistência mecânica: o chamador confere a autoridade parental OU própria na mesma TX. */
export async function persistStudyCode(tx: Transaction, input: StudyCodeInput) {
  await tx.insert(studyCodes).values(input)
}
