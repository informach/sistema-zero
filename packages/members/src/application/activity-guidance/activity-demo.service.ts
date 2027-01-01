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
  type OpenGuardianActivityDemoCommand,
  OpenGuardianActivityDemoCommandSchema,
  ResumeGuardianDemoQuerySchema,
} from '@sistemazero/core/activity-guidance'
import { toLearnerActivityContent } from '@sistemazero/core/activity-library'
import { ValidationError } from '@sistemazero/core/errors'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import type { Logger } from '@sistemazero/core/logging'
import { sha256Hex } from '@sistemazero/core/security'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import { CurrentActivityGuardian } from '../../domain/activity-attempts/activity-guardian-context'
import { requestHashOf, revisionRowIdFor } from '../../domain/activity-attempts/attempt'
import {
  citedLearnerMaterial,
  latestRevisionOf,
  projectStepOf,
  resolveProjectSource,
} from '../../domain/activity-attempts/project-source'
import { type ActivityDemoRecord, demoIdFor, demoNotFound } from '../../domain/activity-demos/demo'
import { DemoOpenTiming } from '../../domain/activity-demos/open-timing'
import {
  ActivityAccessDeniedError,
  ActivityAccessUnavailableError,
  ActivityRevisionWithdrawnError,
} from '../../domain/activity-library/errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { ActivityDemoPrivateObjects } from '../../domain/ports/activity-demo-private.port'
import type { ActivityDemoStore } from '../../domain/ports/activity-demos.port'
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
      measureOpen?: boolean
      logger: Logger
      demos: ActivityDemoStore<Tx>
      repository: Pick<DrizzleActivityAttemptRepository, 'inGuardianOperation' | 'inGuardianRead'>
      library: Pick<DrizzleActivityLibraryRepository, 'pinnedRevision'>
      guardian: GuardianAuthorizationAuthority | undefined
      coverage: GuardianCoverageSource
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
  async open(context: Context, raw: unknown, signal?: AbortSignal): Promise<GuardianActivityDemo> {
    const parsed = OpenGuardianActivityDemoCommandSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Escolha a atividade para experimentar.')
    return this.authorizedOpening(context, signal, (current) =>
      this.openAuthorized(context, parsed.data, current, signal),
    )
  }

  /** A retomada não cria operação, não associa fontes nem muda o início já registrado. */
  async resume(context: Context, raw: unknown, signal?: AbortSignal) {
    const parsed = ResumeGuardianDemoQuerySchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Retomada inválida.')
    return this.authorizedOpening(context, signal, async (current) => {
      const target = await this.openingTarget(current, context.profileId, {
        revisionId: parsed.data.resume,
        variantId: parsed.data.variantId ?? null,
      })
      if (target.kind !== 'existing' || !target.recorded) return { demo: null }
      const original = await this.existingStart(
        context.profileId,
        target.owned,
        target.canAssociate,
        target.facts,
      )
      // Perfil novo, nova cobertura ou fonte ainda sem recibo: só o POST pode admitir.
      const recorded = target.recorded
      if (!original?.rows.every((row) => recorded.has(row.id))) return { demo: null }
      signal?.throwIfAborted()
      return { demo: await this.view(current, context.profileId, target.owned) }
    })
  }

  private async authorizedOpening<T>(
    context: Context,
    signal: AbortSignal | undefined,
    run: (current: CurrentActivityGuardian) => Promise<T>,
  ): Promise<T> {
    signal?.throwIfAborted()
    const started = performance.now()
    const current = this.current(context)
    const timing = this.deps.measureOpen ? new DemoOpenTiming(current) : undefined
    const version = await this.access.organize(current, context.profileId)
    timing?.mark('app')
    const deadline = Date.parse(current.validUntil)
    try {
      return await run(current)
    } catch (error) {
      // Só uma janela do Auth esgotada com a sessão original ainda válida.
      // Nunca prolongar a prova, repetir uma recusa ou reaproveitar fatos da transação.
      const now = this.deps.clock().getTime()
      const elapsed = performance.now() - started
      if (
        !(error instanceof ParentAuthorityUnavailableError) ||
        !(now >= deadline && now < Date.parse(context.sessionExpiresAt ?? '')) ||
        elapsed >= 5000 ||
        signal?.aborted
      )
        throw error
      this.deps.logger.info('activity_demo.authorization_window_elapsed', {
        elapsedMs: Math.round(elapsed),
      })
      const fresh = this.current(context)
      const confirmed = await this.access.organize(fresh, context.profileId)
      if (confirmed !== version) throw error
      // A mesma operação consulta primeiro o recibo. Se houve COMMIT, só relê a
      // demonstração. Se houve rollback, passa novamente pelas travas e licenças.
      return run(fresh)
    } finally {
      if (timing) this.deps.logger.info('activity_demo.open_timing', timing.result())
    }
  }

  private async openAuthorized(
    context: Context,
    command: OpenGuardianActivityDemoCommand,
    current: CurrentActivityGuardian,
    signal?: AbortSignal,
  ): Promise<GuardianActivityDemo> {
    signal?.throwIfAborted()
    const actor = current.actor
    const openingHash = requestHashOf('demo.open', actor.userId, {
      profileId: context.profileId,
      ...command,
    })
    const target = await this.openingTarget(current, context.profileId, command, {
      operationId: command.operationId,
      openingHash,
    })
    if (target.kind === 'replay') {
      const owned = await this.mustOwn(current, context.profileId, target.demoId)
      const capabilities = await this.capabilities(current, context.profileId, owned)
      this.assertCapability(capabilities, 'read', current)
      return this.view(current, context.profileId, owned)
    }
    if (target.kind === 'existing') {
      const { owned, canAssociate, facts } = target
      const original = await this.existingStart(context.profileId, owned, canAssociate, facts)
      signal?.throwIfAborted()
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
          )
          this.assertCapability(capabilities, 'read', current)
          return { demoId: owned.id }
        },
      )
      // A escrita já conferiu a leitura sob as travas. A resposta volta a conferir
      // os direitos em uma transação nova, depois de carregar o material.
      return this.view(current, context.profileId, owned)
    }
    // A consulta inicial já leu a revisão. A transação de escrita volta a
    // conferir a vigência sob as travas da biblioteca e da atividade.
    const { pinned, home } = this.access.requireCurrentHomeRevision(
      target.revision,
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
          this.deps.repository.inGuardianRead(
            current,
            context.profileId,
            (tx, beforeSql) =>
              this.deps.demos.evidence(tx, context.profileId, demo.libraryId, beforeSql),
            'demo',
          ),
      },
    )
    current.assertCurrent()
    signal?.throwIfAborted()
    const { response } = await this.deps.repository.inGuardianOperation(
      current,
      this.deps.library,
      { revisionId: pinned.revision.id, profileIds: [context.profileId], proposedDemoId: demo.id },
      {
        actorId: actor.userId,
        operationId: command.operationId,
        kind: 'demo.open',
        requestHash: openingHash,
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
    return this.view(current, context.profileId, String(response.demoId))
  }

  private existingStart(
    profileId: string,
    owned: ActivityDemoRecord,
    canAssociate: boolean,
    facts: Awaited<ReturnType<ActivityDemoStore<Tx>['evidence']>>,
  ) {
    const covered = licenseCoverage(
      {
        profileId,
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
    return canAssociate && covered.state === 'covered' && this.deps.continuity
      ? this.deps.continuity.prepareStart(
          {
            profileId,
            owner: { kind: 'adult_account', accountId: owned.accountId },
            admission: 'existing_work',
            work: { kind: 'activity_demo', demoId: owned.id, accountId: owned.accountId },
            licensedResource: {
              kind: 'activity_library',
              libraryId: owned.libraryId,
              catalogAudience: 'family',
            },
          },
          this.deps.clock(),
          undefined,
          { evidence: async () => facts },
        )
      : null
  }

  /** Uma única fotografia para decidir o caminho. Sem rede nem escrita nesta transação.
   * A operação continua travando e revalidando a conta e a revisão por conta própria. */
  private openingTarget(
    current: CurrentActivityGuardian,
    profileId: string,
    command: Pick<OpenGuardianActivityDemoCommand, 'revisionId' | 'variantId'>,
    operation?: { operationId: string; openingHash: string },
  ) {
    const accountId = current.actor.userId
    return this.deps.repository.inGuardianRead(
      current,
      profileId,
      async (tx, beforeSql) => {
        if (operation) {
          const demoId = await this.deps.demos.opening(
            tx,
            accountId,
            operation.operationId,
            operation.openingHash,
            beforeSql,
          )
          if (demoId) return { kind: 'replay', demoId } as const
        }
        const revision = await this.deps.library.pinnedRevision(command.revisionId, tx, beforeSql)
        if (!revision) throw new ActivityAccessDeniedError()
        const variantId =
          command.variantId ??
          revision.content.variants.find((item) => item.audience === 'home')?.id
        if (!variantId) throw new ActivityAccessDeniedError()
        const owned = await this.deps.demos.findByTarget(
          tx,
          accountId,
          command.revisionId,
          variantId,
          beforeSql,
        )
        if (!owned) return { kind: 'new', revision } as const
        if (owned.accountId !== accountId) throw demoNotFound()
        await beforeSql()
        await assertAdultNamespaceOpen(tx, accountId)
        const canAssociate = await this.deps.demos.hasOriginal(tx, owned, beforeSql)
        const facts = await this.deps.demos.evidence(tx, profileId, owned.libraryId, beforeSql)
        if (!operation) await this.deps.privateObjects.assertReady(tx, beforeSql)
        const recorded = operation
          ? null
          : await this.deps.demos.recordedStarts(tx, owned, profileId, beforeSql)
        return { kind: 'existing', owned, canAssociate, facts, recorded } as const
      },
      'demo',
    )
  }

  async get(context: Context, demoId: string): Promise<GuardianActivityDemo> {
    const { current, demo } = await this.admitted(context, demoId, 'read')
    return this.view(current, context.profileId, demo)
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
    const { current, demo } = await this.admitted(context, demoId, 'edit')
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
    const { current, demo } = await this.admitted(context, demoId, 'edit')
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
    const capabilities = await this.capabilities(current, context.profileId, demo)
    if (capabilities.state === 'active') {
      const facts = await this.deps.repository.inGuardianRead(
        current,
        context.profileId,
        (tx, beforeSql) =>
          this.deps.demos.evidence(tx, context.profileId, demo.libraryId, beforeSql),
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
    return { current, demo, capabilities }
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
  ) {
    return this.deps.repository.inGuardianRead(
      current,
      profileId,
      (tx, beforeSql) =>
        this.deps.demos.capabilities(tx, demo, profileId, this.deps.clock(), beforeSql),
      'demo',
    )
  }

  private mustOwn(current: CurrentActivityGuardian, profileId: string, demoId: string) {
    return this.deps.repository.inGuardianRead(current, profileId, (tx, beforeSql) =>
      this.ownedIn(tx, beforeSql, current.actor.userId, demoId),
    )
  }

  private async ownedIn(tx: Tx, beforeSql: () => Promise<void>, accountId: string, demoId: string) {
    await beforeSql()
    await assertAdultNamespaceOpen(tx, accountId)
    const demo = await this.deps.demos.find(tx, demoId, beforeSql)
    if (!demo || demo.accountId !== accountId) throw demoNotFound()
    return demo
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
    return this.requireExecutable(await this.access.pinned(current, profileId, demo.revisionId))
  }

  private requireExecutable(pinned: PinnedActivityRevision | null) {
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
    target: ActivityDemoRecord | string,
  ): Promise<GuardianActivityDemo> {
    const { demo, pinned, revisions } = await this.deps.repository.inGuardianRead(
      current,
      profileId,
      async (tx, beforeSql) => {
        // Após o commit, conferir a posse e montar a visão na mesma fotografia.
        const demo =
          typeof target === 'string'
            ? await this.ownedIn(tx, beforeSql, current.actor.userId, target)
            : target
        const pinned = this.requireExecutable(
          await this.deps.library.pinnedRevision(demo.revisionId, tx, beforeSql),
        )
        const revisions = await this.deps.demos.latest(tx, demo.id, beforeSql)
        return { demo, pinned, revisions }
      },
      'demo',
    )
    const content = toLearnerActivityContent(pinned.content, demo.variantId)
    if (!content) throw new ActivityAccessDeniedError()
    // Não reutilizar a fotografia anterior para autorizar a saída do conteúdo.
    const capabilities = await this.capabilities(current, profileId, demo)
    this.assertCapability(capabilities, 'read', current)
    const result = GuardianActivityDemoSchema.parse({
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
    current.assertCurrent()
    return result
  }
}
