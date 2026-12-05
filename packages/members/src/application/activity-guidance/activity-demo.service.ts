import {
  type AttemptProjectSource,
  CommitAttemptProjectCommandSchema,
  deriveCompletionPolicy,
} from '@sistemazero/core/activity-attempts'
import {
  activityDemoProjectKey,
  type GuardianActivityDemo,
  GuardianActivityDemoSchema,
  OpenGuardianActivityDemoCommandSchema,
} from '@sistemazero/core/activity-guidance'
import { toLearnerActivityContent } from '@sistemazero/core/activity-library'
import { ValidationError } from '@sistemazero/core/errors'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { CurrentActivityGuardian } from '../../domain/activity-attempts/activity-guardian-context'
import { requestHashOf, revisionRowIdFor } from '../../domain/activity-attempts/attempt'
import {
  citedLearnerMaterial,
  latestRevisionOf,
  projectStepOf,
  resolveProjectSource,
} from '../../domain/activity-attempts/project-source'
import { type ActivityDemoRecord, demoIdFor, demoNotFound } from '../../domain/activity-demos/demo'
import {
  ActivityAccessDeniedError,
  ActivityRevisionWithdrawnError,
} from '../../domain/activity-library/errors'
import type { ActivityDemoStore } from '../../domain/ports/activity-demos.port'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { DrizzleActivityAttemptRepository } from '../../infrastructure/persistence/drizzle/activity-attempts.repository'
import type {
  DrizzleActivityLibraryRepository,
  PinnedActivityRevision,
} from '../../infrastructure/persistence/drizzle/activity-library.repository'
import type { GuardianCoverageSource } from '../activity-attempts/guardian-catalogue'
import { GuardianActivityAccess } from './guardian-activity-access'

type Tx = Parameters<Parameters<DrizzleActivityAttemptRepository['inGuardianOperation']>[5]>[0]

type Context = Readonly<{
  actor: ParentProfileActor
  profileId: string
  sessionExpiresAt?: string
}>

/**
 * "Experimentar como adulto" (bibliotecas no Família, Etapa 3). O responsável abre a versão para
 * casa da revisão vigente e mexe no projeto como a criança mexeria, sem concluir nada por ela:
 * nenhuma tentativa, evidência, conclusão ou XP; o avaliador do servidor não roda para o adulto.
 *
 * O filho da rota é só o contexto da autorização: toda leitura e escrita confere
 * `organize_activities` dele no Auth e a cobertura atual da licença da biblioteca para ele. A
 * demonstração é da CONTA do adulto (outra conta = não encontrada). Projeto e material seguem a
 * mesma régua da tentativa (`project-source`): só material da criança citado pela variante.
 */
export class ActivityDemoService {
  private readonly access: GuardianActivityAccess

  constructor(
    private readonly deps: {
      demos: ActivityDemoStore<Tx>
      repository: Pick<DrizzleActivityAttemptRepository, 'inGuardianOperation' | 'inGuardianRead'>
      library: Pick<DrizzleActivityLibraryRepository, 'pinnedRevision'>
      guardian: GuardianAuthorizationAuthority | undefined
      coverage: GuardianCoverageSource
      clock: () => Date
    },
  ) {
    this.access = new GuardianActivityAccess(deps)
  }

  /** Abre (ou reabre) a demonstração da revisão vigente. Sem variante: a primeira para casa. */
  async open(context: Context, raw: unknown): Promise<GuardianActivityDemo> {
    const parsed = OpenGuardianActivityDemoCommandSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Escolha a atividade para experimentar.')
    const command = parsed.data
    const current = this.current(context)
    const actor = current.actor
    await this.access.organize(current, context.profileId)
    const { pinned, home } = await this.access.currentHomeRevision(
      current,
      context.profileId,
      command.revisionId,
      command.variantId,
    )
    await this.access.assertCovered(current, context.profileId, pinned.revision.libraryId)
    const variantId = command.variantId ?? home[0]?.id
    if (!variantId) throw new ActivityAccessDeniedError()
    const now = this.deps.clock()
    const demo: ActivityDemoRecord = {
      id: demoIdFor(actor.userId, pinned.revision.id, variantId),
      accountId: actor.userId,
      libraryId: pinned.revision.libraryId,
      activityId: pinned.revision.activityId,
      revisionId: pinned.revision.id,
      variantId,
      operationId: command.operationId,
      createdAt: now,
    }
    const { response } = await this.deps.repository.inGuardianOperation(
      current,
      this.deps.library,
      { revisionId: pinned.revision.id, profileIds: [context.profileId] },
      {
        actorId: actor.userId,
        operationId: command.operationId,
        kind: 'demo.open',
        requestHash: requestHashOf('demo.open', actor.userId, {
          profileId: context.profileId,
          ...command,
        }),
      },
      now,
      async (tx, beforeSql) => {
        const opened = await this.deps.demos.open(tx, demo, beforeSql)
        return { demoId: opened.id }
      },
    )
    const view = await this.view(
      current,
      context.profileId,
      await this.mustOwn(current, context.profileId, String(response.demoId)),
    )
    current.assertCurrent()
    return view
  }

  async get(context: Context, demoId: string): Promise<GuardianActivityDemo> {
    const { current, demo } = await this.admitted(context, demoId)
    const view = await this.view(current, context.profileId, demo)
    current.assertCurrent()
    return view
  }

  /** De onde o BFF lê o projeto da etapa: revisão salva do adulto ou o começo da atividade. */
  async projectSource(
    context: Context,
    demoId: string,
    stepId: string,
  ): Promise<AttemptProjectSource> {
    const { current, demo } = await this.admitted(context, demoId)
    const pinned = await this.executable(current, context.profileId, demo)
    const revisions = await this.revisions(current, context.profileId, demo.id)
    const source = resolveProjectSource({
      steps: this.policy(pinned, demo).steps,
      materials: pinned.materials,
      latest: (id) => latestRevisionOf(revisions, id),
      stepId,
    })
    current.assertCurrent()
    return source
  }

  /** Chave onde o BFF grava os bytes antes da confirmação (a mesma que o Members confirma). */
  async projectKey(context: Context, demoId: string, stepId: string, sha256: string) {
    const { current, demo } = await this.admitted(context, demoId)
    projectStepOf(
      this.policy(await this.executable(current, context.profileId, demo), demo).steps,
      stepId,
    )
    if (!/^[0-9a-f]{64}$/.test(sha256)) throw new ValidationError('Projeto inválido.')
    current.assertCurrent()
    return { storageKey: activityDemoProjectKey(demo.id, stepId, sha256) }
  }

  /** Confirma a revisão gravada pelo BFF. Duas abas na mesma revisão: a segunda, conflito. */
  async commitProject(context: Context, demoId: string, stepId: string, raw: unknown) {
    const parsed = CommitAttemptProjectCommandSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Projeto inválido. Abra a atividade de novo.')
    const command = parsed.data
    const { current, demo } = await this.admitted(context, demoId)
    projectStepOf(
      this.policy(await this.executable(current, context.profileId, demo), demo).steps,
      stepId,
    )
    const now = this.deps.clock()
    const { response } = await this.deps.repository.inGuardianOperation(
      current,
      this.deps.library,
      { revisionId: demo.revisionId, profileIds: [context.profileId] },
      {
        actorId: demo.accountId,
        operationId: command.operationId,
        kind: 'demo.project',
        requestHash: requestHashOf('demo.project', `${demo.id}:${stepId}`, command),
      },
      now,
      async (tx, beforeSql) => {
        const revision = await this.deps.demos.insertRevision(
          tx,
          {
            id: revisionRowIdFor(demo.id, stepId, command.expectedRevision + 1),
            demoId: demo.id,
            stepId,
            expectedRevision: command.expectedRevision,
            sha256: command.sha256,
            bytes: command.bytes,
            storageKey: activityDemoProjectKey(demo.id, stepId, command.sha256),
            operationId: command.operationId,
          },
          now,
          beforeSql,
        )
        return { stepId, revision: revision.revision, sha256: revision.sha256 }
      },
    )
    current.assertCurrent()
    return { stepId, revision: Number(response.revision), sha256: String(response.sha256) }
  }

  /** Material da criança citado pela variante (nunca a solução nem o guia do adulto). */
  async material(context: Context, demoId: string, materialId: string) {
    const { current, demo } = await this.admitted(context, demoId)
    const pinned = await this.executable(current, context.profileId, demo)
    const material = citedLearnerMaterial({
      content: pinned.content,
      variantId: demo.variantId,
      materials: pinned.materials,
      materialId,
    })
    current.assertCurrent()
    return material
  }

  private current(context: Context) {
    return new CurrentActivityGuardian(context.actor, context.sessionExpiresAt, this.deps.clock)
  }

  /** Autorização do filho, posse da demonstração e cobertura atual da biblioteca. */
  private async admitted(context: Context, demoId: string) {
    const current = this.current(context)
    await this.access.organize(current, context.profileId)
    const demo = await this.mustOwn(current, context.profileId, demoId)
    await this.access.assertCovered(current, context.profileId, demo.libraryId)
    return { current, demo }
  }

  private mustOwn(current: CurrentActivityGuardian, profileId: string, demoId: string) {
    return this.deps.repository.inGuardianRead(current, profileId, async (tx, beforeSql) => {
      const demo = await this.deps.demos.find(tx, demoId, beforeSql)
      if (!demo || demo.accountId !== current.actor.userId) throw demoNotFound()
      return demo
    })
  }

  private revisions(current: CurrentActivityGuardian, profileId: string, demoId: string) {
    return this.deps.repository.inGuardianRead(current, profileId, (tx, beforeSql) =>
      this.deps.demos.latest(tx, demoId, beforeSql),
    )
  }

  private async executable(
    current: CurrentActivityGuardian,
    profileId: string,
    demo: ActivityDemoRecord,
  ) {
    const pinned = await this.access.pinned(current, profileId, demo.revisionId)
    if (!pinned) throw demoNotFound()
    if (pinned.revision.withdrawal?.blocksExecution) throw new ActivityRevisionWithdrawnError()
    return pinned
  }

  private policy(pinned: PinnedActivityRevision, demo: ActivityDemoRecord) {
    const policy = deriveCompletionPolicy(pinned.content, demo.variantId)
    if (!policy) throw new ActivityAccessDeniedError()
    return policy
  }

  private async view(
    current: CurrentActivityGuardian,
    profileId: string,
    demo: ActivityDemoRecord,
  ): Promise<GuardianActivityDemo> {
    const pinned = await this.executable(current, profileId, demo)
    const content = toLearnerActivityContent(pinned.content, demo.variantId)
    if (!content) throw new ActivityAccessDeniedError()
    const revisions = await this.revisions(current, profileId, demo.id)
    return GuardianActivityDemoSchema.parse({
      demoId: demo.id,
      libraryId: demo.libraryId,
      activityId: demo.activityId,
      revisionId: demo.revisionId,
      variantId: demo.variantId,
      revisionCurrent: pinned.revision.current && !pinned.revision.withdrawal,
      content,
      steps: this.policy(pinned, demo).steps.map((step) => ({
        stepId: step.stepId,
        kind: step.workspace,
        projectStepId: step.projectStepId,
        latestRevision: step.projectStepId
          ? (latestRevisionOf(revisions, step.projectStepId)?.revision ?? 0)
          : 0,
      })),
    })
  }
}
