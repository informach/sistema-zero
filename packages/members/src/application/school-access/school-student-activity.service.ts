import { randomUUID } from 'node:crypto'
import { deriveCompletionPolicy } from '@sistemazero/core/activity-attempts'
import type { SchoolStudentAttemptView } from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { ActivityRevisionWithdrawnError } from '../../domain/activity-library/errors'
import type {
  SchoolRecipientSource,
  SchoolSeatAuthority,
} from '../../domain/ports/school-student-lessons.port'
import {
  SchoolAccessUnavailableError,
  SchoolActivityNotFoundError,
  SchoolActivityUnavailableError,
  SchoolSeatRequiredError,
} from '../../domain/school-access/school-access.errors'
import { schoolLibraryResource } from '../../domain/school-access/school-license'
import type { DrizzleActivityAttemptRepository } from '../../infrastructure/persistence/drizzle/activity-attempts.repository'
import type { DrizzleActivityLibraryRepository } from '../../infrastructure/persistence/drizzle/activity-library.repository'
import type { SchoolStudent } from './school-student.service'

/**
 * Lote K (Sistema Zero Escola): a tentativa da escola na atividade da Biblioteca Escolar, pelo
 * tablet (sessão do crachá, perfil sem conta). O gravador que faltava desde o E5 (Members 0270, antes 0260):
 *
 * 1. o serviço das escolas confirma quem recebeu (a matrícula ATIVA do perfil na escola da sessão,
 *    o `recipientId` e a revisão PRESA de quando o aluno recebeu);
 * 2. a revisão presa existe, é dessa atividade e não foi retirada por segurança;
 * 3. a variante é a do aluno (a primeira `home` da revisão; a `professional` é da equipe);
 * 4. a vaga da escola da sessão cobre a biblioteca (`institution_contract`, a régua do E6), e a
 *    concessão usada vira a licença da tentativa;
 * 5. grava com família e conta nulas e a origem `institution_assignment`. A aberta volta como está.
 *
 * Sem XP nem conquistas (a biblioteca nunca dá). O resto do player (projeto, materiais, conferir)
 * continua só na sessão de estudo da família: ver "Limites" do lote K.
 */
export class SchoolStudentActivityService {
  constructor(
    private readonly deps: {
      recipients: SchoolRecipientSource
      library: Pick<DrizzleActivityLibraryRepository, 'pinnedRevision'>
      seats: SchoolSeatAuthority
      attempts: Pick<DrizzleActivityAttemptRepository, 'startSchoolAttempt'>
      clock: () => Date
      logger: Logger
      newId?: () => string
    },
  ) {}

  async start(student: SchoolStudent, activityId: string): Promise<SchoolStudentAttemptView> {
    const recipient = await this.deps.recipients.confirm({
      institutionId: student.institutionId,
      profileId: student.profileId,
      activityId,
    })
    if (recipient === null) throw new SchoolAccessUnavailableError()
    if (recipient === 'not_found' || recipient.institutionId !== student.institutionId)
      throw new SchoolActivityNotFoundError()
    const pinned = await this.deps.library.pinnedRevision(recipient.revisionId)
    if (!pinned || pinned.revision.activityId !== recipient.libraryActivityId)
      throw new SchoolActivityNotFoundError()
    if (pinned.revision.withdrawal?.blocksExecution) throw new ActivityRevisionWithdrawnError()
    const variant = pinned.content.variants.find((item) => item.audience === 'home')
    const policy = variant ? deriveCompletionPolicy(pinned.content, variant.id) : null
    if (!variant || !policy) throw new SchoolActivityUnavailableError()
    const seat = await this.deps.seats.covers({
      profileId: student.profileId,
      institutionId: student.institutionId,
      resource: schoolLibraryResource(pinned.revision.libraryId),
      action: 'start',
    })
    const licenseId = seat?.grantIds[0]
    if (!licenseId) throw new SchoolSeatRequiredError('Esta atividade ainda não está liberada.')
    const now = this.deps.clock()
    const { attempt, created } = await this.deps.attempts.startSchoolAttempt({
      id: (this.deps.newId ?? randomUUID)(),
      profileId: student.profileId,
      creatorAccountId: null,
      familyId: null,
      libraryId: pinned.revision.libraryId,
      activityId: pinned.revision.activityId,
      revisionId: pinned.revision.id,
      variantId: variant.id,
      origin: {
        kind: 'institution_assignment',
        institutionId: student.institutionId,
        enrollmentId: recipient.enrollmentId,
        assignmentId: recipient.activityId,
        recipientId: recipient.recipientId,
      },
      libraryLicenseId: licenseId,
      policy,
      state: 'created',
      completedAt: null,
      completionMode: null,
      closedReason: null,
      predecessorAttemptId: null,
      sharedSessionId: null,
      startedAt: now,
    })
    // A aberta de outro caminho (a da família, em casa, ou de outra atividade da escola) não é esta.
    if (
      attempt.origin.kind !== 'institution_assignment' ||
      attempt.origin.recipientId !== recipient.recipientId
    ) {
      this.deps.logger.info('members.school_student.attempt_elsewhere', {
        institutionId: student.institutionId,
      })
      throw new SchoolActivityUnavailableError(
        'Você já tem esta atividade aberta em outro lugar. Termine por lá ou peça ajuda à professora.',
      )
    }
    return {
      attemptId: attempt.id,
      state: attempt.state,
      startedAt: attempt.startedAt.toISOString(),
      created,
      activityTitle: pinned.content.title,
    }
  }
}
