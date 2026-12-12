import { randomUUID } from 'node:crypto'
import {
  type AttemptProjectSource,
  CommitAttemptProjectCommandSchema,
  deriveCompletionPolicy,
} from '@sistemazero/core/activity-attempts'
import { DemoPrivatePermitSchema } from '@sistemazero/core/activity-demo-private'
import {
  OWNED_ACTIVITY_DEMO_PURPOSE,
  type OwnedActivityDemoCursor,
  OwnedActivityDemoCursorSchema,
  OwnedActivityDemoPageQuerySchema,
} from '@sistemazero/core/activity-demos-list'
import {
  type ActivityDemoCapabilities,
  type GuardianActivityDemo,
  GuardianActivityDemoSchema,
  OpenGuardianActivityDemoCommandSchema,
} from '@sistemazero/core/activity-guidance'
import { toLearnerActivityContent } from '@sistemazero/core/activity-library'
import { ValidationError } from '@sistemazero/core/errors'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import { FamilyDependencySnapshot } from '../../domain/access-rights/family-dependency-snapshot'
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
  ActivityAccessUnavailableError,
  ActivityRevisionWithdrawnError,
} from '../../domain/activity-library/errors'
import type { ActivityDemoPrivateObjects } from '../../domain/ports/activity-demo-private.port'
import type { ActivityDemoStore } from '../../domain/ports/activity-demos.port'
import type { CurrentDemoDependencyReader } from '../../domain/ports/current-demo-dependency.port'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { DrizzleActivityAttemptRepository } from '../../infrastructure/persistence/drizzle/activity-attempts.repository'
import { lockDemoWorkSources } from '../../infrastructure/persistence/drizzle/activity-demo-continuity'
import type {
  DrizzleActivityLibraryRepository,
  PinnedActivityRevision,
} from '../../infrastructure/persistence/drizzle/activity-library.repository'
import { assertAdultNamespaceOpen } from '../../infrastructure/persistence/drizzle/adult-namespace-lifecycle'
import type { WorkContinuityService } from '../access-rights/work-continuity.service'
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
      dependency?: CurrentDemoDependencyReader
      continuity?: Pick<WorkContinuityService, 'prepareStart'>
      privateObjects: ActivityDemoPrivateObjects<Tx>
      clock: () => Date
    },
  ) {
    this.access = new GuardianActivityAccess(deps)
  }

  async list(context: Context, rawQuery: unknown = {}) {
    const query = OwnedActivityDemoPageQuerySchema.safeParse(rawQuery)
    if (!query.success) throw new ValidationError('Página de experimentos inválida.')
    const current = this.current(context)
    await this.access.organize(current, context.profileId)
    const scopeHash = sha256Hex(
      JSON.stringify([OWNED_ACTIVITY_DEMO_PURPOSE, current.actor.userId, context.profileId]),
    )
    let after: OwnedActivityDemoCursor | null = null
    if (query.data.after !== undefined) {
      try {
        after = OwnedActivityDemoCursorSchema.parse(JSON.parse(query.data.after))
      } catch {
        throw new ValidationError('Página de experimentos inválida.')
      }
      if (after.scopeHash !== scopeHash)
        throw new ValidationError('A página pertence a outro contexto.')
    }
    const page = await this.deps.repository.inGuardianRead(
      current,
      context.profileId,
      (tx, beforeSql) =>
        this.deps.demos.list(
          tx,
          current.actor.userId,
          scopeHash,
          query.data.limit,
          after,
          beforeSql,
        ),
    )
    current.assertCurrent()
    return page
  }

  /** Abre (ou reabre) a demonstração da revisão vigente. Sem variante: a primeira para casa. */
  async open(context: Context, raw: unknown): Promise<GuardianActivityDemo> {
    const parsed = OpenGuardianActivityDemoCommandSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Escolha a atividade para experimentar.')
    const command = parsed.data
    const current = this.current(context)
    const actor = current.actor
    await this.access.organize(current, context.profileId)
    const openingHash = requestHashOf('demo.open', actor.userId, {
      profileId: context.profileId,
      ...command,
    })
    const replay = await this.deps.repository.inGuardianRead(
      current,
      context.profileId,
      (tx, beforeSql) =>
        this.deps.demos.opening(tx, actor.userId, command.operationId, openingHash, beforeSql),
    )
    if (replay) {
      const owned = await this.mustOwn(current, context.profileId, replay)
      const dependency = await this.prepareDependency(current, context.profileId, owned)
      const capabilities = await this.capabilities(current, context.profileId, owned, dependency)
      this.assertCapability(capabilities, 'read', current)
      const view = await this.view(current, context.profileId, owned, dependency)
      current.assertCurrent()
      return view
    }
    const revision = await this.access.pinned(current, context.profileId, command.revisionId)
    if (!revision) throw new ActivityAccessDeniedError()
    const chosenVariant =
      command.variantId ?? revision.content.variants.find((item) => item.audience === 'home')?.id
    if (!chosenVariant) throw new ActivityAccessDeniedError()
    const existing = await this.deps.repository.inGuardianRead(
      current,
      context.profileId,
      (tx, beforeSql) =>
        this.deps.demos.findByTarget(
          tx,
          actor.userId,
          command.revisionId,
          chosenVariant,
          beforeSql,
        ),
    )
    if (existing) {
      if (existing.accountId !== actor.userId) throw demoNotFound()
      const owned = await this.mustOwn(current, context.profileId, existing.id)
      const dependency = await this.prepareDependency(current, context.profileId, owned)
      const canAssociate = await this.deps.repository.inGuardianRead(
        current,
        context.profileId,
        (tx, beforeSql) => this.deps.demos.hasOriginal(tx, owned, beforeSql),
      )
      const facts = await this.deps.repository.inGuardianRead(
        current,
        context.profileId,
        (tx, beforeSql) =>
          this.deps.demos.evidence(tx, context.profileId, owned.libraryId, beforeSql, dependency),
      )
      const covered = licenseCoverage(
        {
          profileId: context.profileId,
          resource: {
            kind: 'activity_library',
            libraryId: owned.libraryId,
            catalogAudience: 'family',
          },
          action: 'read',
        },
        facts,
        this.deps.clock(),
      )
      const original =
        canAssociate && covered.state === 'covered' && this.deps.continuity
          ? await this.deps.continuity.prepareStart(
              {
                profileId: context.profileId,
                owner: { kind: 'adult_account', accountId: actor.userId },
                admission: 'existing_work',
                work: { kind: 'activity_demo', demoId: owned.id, accountId: actor.userId },
                licensedResource: {
                  kind: 'activity_library',
                  libraryId: owned.libraryId,
                  catalogAudience: 'family',
                },
              },
              this.deps.clock(),
              undefined,
              { evidence: async () => facts },
              current.authorityWindow,
            )
          : null
      await this.deps.repository.inGuardianOperation(
        current,
        this.deps.library,
        { revisionId: owned.revisionId, profileIds: [context.profileId] },
        {
          actorId: actor.userId,
          operationId: command.operationId,
          kind: 'demo.reopen',
          requestHash: openingHash,
        },
        this.deps.clock(),
        async (tx, beforeSql) => {
          await this.deps.privateObjects.assertReady(tx, beforeSql)
          if (original) await this.deps.demos.recordStart(tx, owned, original, beforeSql)
          const capabilities = await this.deps.demos.capabilities(
            tx,
            owned,
            context.profileId,
            this.deps.clock(),
            beforeSql,
            dependency,
          )
          this.assertCapability(capabilities, 'read', current)
          return { demoId: owned.id }
        },
      )
      const capabilities = await this.capabilities(current, context.profileId, owned, dependency)
      this.assertCapability(capabilities, 'read', current)
      const view = await this.view(current, context.profileId, owned, dependency)
      current.assertCurrent()
      return view
    }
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
      id: demoIdFor(actor.userId, pinned.revision.id, variantId, command.operationId),
      accountId: actor.userId,
      libraryId: pinned.revision.libraryId,
      activityId: pinned.revision.activityId,
      revisionId: pinned.revision.id,
      variantId,
      operationId: command.operationId,
      createdAt: now,
    }
    if (!this.deps.continuity)
      throw new ActivityAccessUnavailableError('Continuidade temporariamente indisponível.')
    const dependency = await this.prepareDependency(current, context.profileId, demo)
    const original = await this.deps.continuity.prepareStart(
      {
        profileId: context.profileId,
        owner: { kind: 'adult_account', accountId: actor.userId },
        work: { kind: 'activity_demo', demoId: demo.id, accountId: actor.userId },
        licensedResource: {
          kind: 'activity_library',
          libraryId: demo.libraryId,
          catalogAudience: 'family',
        },
      },
      now,
      undefined,
      {
        evidence: () =>
          this.deps.repository.inGuardianRead(current, context.profileId, (tx, beforeSql) =>
            this.deps.demos.evidence(tx, context.profileId, demo.libraryId, beforeSql, dependency),
          ),
      },
      current.authorityWindow,
    )
    current.assertCurrent()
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
        await this.deps.privateObjects.assertReady(tx, beforeSql)
        const opened = await this.deps.demos.open(tx, demo, beforeSql)
        // A concurrent open may already have its own factual start; never backdate this one.
        if (opened.operationId === demo.operationId)
          await this.deps.demos.recordStart(tx, opened, original, beforeSql)
        return { demoId: opened.id }
      },
    )
    const owned = await this.mustOwn(current, context.profileId, String(response.demoId))
    const view = await this.view(current, context.profileId, owned, dependency)
    current.assertCurrent()
    return view
  }

  async get(context: Context, demoId: string): Promise<GuardianActivityDemo> {
    const { current, demo, dependency } = await this.admitted(context, demoId, 'read')
    const view = await this.view(current, context.profileId, demo, dependency)
    current.assertCurrent()
    return view
  }

  /** De onde o BFF lê o projeto da etapa: revisão salva do adulto ou o começo da atividade. */
  async projectSource(
    context: Context,
    demoId: string,
    stepId: string,
  ): Promise<AttemptProjectSource> {
    const { current, demo } = await this.admitted(context, demoId, 'read')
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
    const { current, demo, dependency } = await this.admitted(context, demoId, 'edit')
    projectStepOf(
      this.policy(await this.executable(current, context.profileId, demo), demo).steps,
      stepId,
    )
    if (!/^[0-9a-f]{64}$/.test(sha256)) throw new ValidationError('Projeto inválido.')
    current.assertCurrent()
    const operationId = randomUUID()
    const { response } = await this.deps.repository.inGuardianOperation(
      current,
      this.deps.library,
      { revisionId: demo.revisionId, profileIds: [context.profileId] },
      {
        actorId: demo.accountId,
        operationId,
        kind: 'demo.project-key',
        requestHash: requestHashOf('demo.project-key', `${demo.id}:${stepId}`, { sha256 }),
      },
      this.deps.clock(),
      async (tx, beforeSql) => {
        await lockDemoWorkSources(tx, demo, context.profileId, beforeSql)
        this.assertCapability(
          await this.deps.demos.capabilities(
            tx,
            demo,
            context.profileId,
            this.deps.clock(),
            beforeSql,
            dependency,
          ),
          'edit',
          current,
        )
        const permit = await this.deps.privateObjects.issue(
          tx,
          { accountId: demo.accountId, demoId: demo.id, stepId, sha256 },
          beforeSql,
        )
        this.assertCapability(
          await this.deps.demos.capabilities(
            tx,
            demo,
            context.profileId,
            this.deps.clock(),
            beforeSql,
            dependency,
          ),
          'edit',
          current,
        )
        return permit
      },
    )
    current.assertCurrent()
    return DemoPrivatePermitSchema.parse(response)
  }

  /** Confirma a revisão gravada pelo BFF. Duas abas na mesma revisão: a segunda, conflito. */
  async commitProject(context: Context, demoId: string, stepId: string, raw: unknown) {
    const parsed = CommitAttemptProjectCommandSchema.unwrap()
      .extend({ permit: DemoPrivatePermitSchema })
      .safeParse(raw)
    if (!parsed.success) throw new ValidationError('Projeto inválido. Abra a atividade de novo.')
    const command = parsed.data
    const { current, demo, dependency } = await this.admitted(context, demoId, 'edit')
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
        await lockDemoWorkSources(tx, demo, context.profileId, beforeSql)
        this.assertCapability(
          await this.deps.demos.capabilities(
            tx,
            demo,
            context.profileId,
            this.deps.clock(),
            beforeSql,
            dependency,
          ),
          'edit',
          current,
        )
        const permit = command.permit
        if (
          permit.accountId !== demo.accountId ||
          permit.demoId !== demo.id ||
          permit.stepId !== stepId ||
          permit.sha256 !== command.sha256
        )
          throw new ActivityAccessDeniedError()
        const storageKey = await this.deps.privateObjects.requireIssued(tx, permit, beforeSql)
        const revision = await this.deps.demos.insertRevision(
          tx,
          {
            id: revisionRowIdFor(demo.id, stepId, command.expectedRevision + 1),
            demoId: demo.id,
            stepId,
            expectedRevision: command.expectedRevision,
            sha256: command.sha256,
            bytes: command.bytes,
            storageKey,
            operationId: command.operationId,
          },
          now,
          beforeSql,
        )
        this.assertCapability(
          await this.deps.demos.capabilities(
            tx,
            demo,
            context.profileId,
            this.deps.clock(),
            beforeSql,
            dependency,
          ),
          'edit',
          current,
        )
        return {
          demoId: demo.id,
          accountId: demo.accountId,
          stepId,
          revision: revision.revision,
          sha256: revision.sha256,
        }
      },
    )
    current.assertCurrent()
    return { stepId, revision: Number(response.revision), sha256: String(response.sha256) }
  }

  /** Material da criança citado pela variante (nunca a solução nem o guia do adulto). */
  async material(context: Context, demoId: string, materialId: string) {
    const { current, demo } = await this.admitted(context, demoId, 'read')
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
  private async admitted(context: Context, demoId: string, action: 'edit' | 'read') {
    const current = this.current(context)
    await this.access.organize(current, context.profileId)
    const demo = await this.mustOwn(current, context.profileId, demoId)
    const dependency = await this.prepareDependency(current, context.profileId, demo)
    const capabilities = await this.capabilities(current, context.profileId, demo, dependency)
    if (capabilities.state === 'active') {
      const facts = await this.deps.repository.inGuardianRead(
        current,
        context.profileId,
        (tx, beforeSql) =>
          this.deps.demos.evidence(tx, context.profileId, demo.libraryId, beforeSql, dependency),
      )
      const local = licenseCoverage(
        {
          profileId: context.profileId,
          resource: {
            kind: 'activity_library',
            libraryId: demo.libraryId,
            catalogAudience: 'family',
          },
          action: 'read',
        },
        facts,
        this.deps.clock(),
      )
      if (local.state === 'covered')
        await this.access.assertCovered(current, context.profileId, demo.libraryId, 'read')
      await this.mustOwn(current, context.profileId, demo.id)
    }
    this.assertCapability(capabilities, action, current)
    return { current, demo, capabilities, dependency }
  }

  private assertCapability(
    capabilities: ActivityDemoCapabilities,
    action: 'edit' | 'read',
    current: CurrentActivityGuardian,
  ) {
    if (capabilities.state === 'legacy_unqualified')
      throw new ActivityAccessUnavailableError('A origem desta demonstração precisa ser conferida.')
    if (capabilities.state === 'security')
      throw new ActivityAccessDeniedError('Esta demonstração está bloqueada.')
    if (!(action === 'edit' ? capabilities.canEdit : capabilities.canRead))
      throw new ActivityAccessDeniedError('O prazo de acesso a esta demonstração terminou.')
    const end = action === 'edit' ? capabilities.editUntil : capabilities.readUntil
    if (end) current.shorten(end)
  }

  private capabilities(
    current: CurrentActivityGuardian,
    profileId: string,
    demo: ActivityDemoRecord,
    dependency: FamilyDependencySnapshot,
  ) {
    return this.deps.repository.inGuardianRead(current, profileId, (tx, beforeSql) =>
      this.deps.demos.capabilities(tx, demo, profileId, this.deps.clock(), beforeSql, dependency),
    )
  }

  private prepareDependency(
    current: CurrentActivityGuardian,
    profileId: string,
    demo: ActivityDemoRecord,
  ) {
    return this.deps.dependency
      ? this.deps.dependency.prepare(demo.id, current.authorityWindow, {
          accountId: current.actor.userId,
          profileId,
        })
      : Promise.resolve(new FamilyDependencySnapshot(current.authorityWindow, null))
  }

  private mustOwn(current: CurrentActivityGuardian, profileId: string, demoId: string) {
    return this.deps.repository.inGuardianRead(current, profileId, async (tx, beforeSql) => {
      await beforeSql()
      await assertAdultNamespaceOpen(tx, current.actor.userId)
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
    dependency: FamilyDependencySnapshot,
  ): Promise<GuardianActivityDemo> {
    const pinned = await this.executable(current, profileId, demo)
    const content = toLearnerActivityContent(pinned.content, demo.variantId)
    if (!content) throw new ActivityAccessDeniedError()
    const revisions = await this.revisions(current, profileId, demo.id)
    const capabilities = await this.capabilities(current, profileId, demo, dependency)
    this.assertCapability(capabilities, 'read', current)
    return GuardianActivityDemoSchema.parse({
      demoId: demo.id,
      libraryId: demo.libraryId,
      activityId: demo.activityId,
      revisionId: demo.revisionId,
      variantId: demo.variantId,
      revisionCurrent: pinned.revision.current && !pinned.revision.withdrawal,
      capabilities,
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
