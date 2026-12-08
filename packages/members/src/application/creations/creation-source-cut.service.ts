import type {
  CreationCutSkips,
  CreationCutView,
  CreationSourceActivate,
  CreationSourceDeactivate,
} from '@sistemazero/core/creations/creation-source-cut'
import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityRecord,
  HistoryIdentityRecordSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { ZodError } from 'zod'
import {
  CreationHistoryConflictError,
  CreationHistoryUnavailableError,
} from '../../domain/creations/creation-history'
import {
  type CreationHistoryImportBlock,
  CreationHistoryImportBlockedError,
  type CreationHistoryImportSkip,
  type CreationHistoryRetainReason,
  CreationSourceDeactivationRefusedError,
  CreationSourceUnfreezeRefusedError,
  classifyCreationHistoryKeyFromFacts,
  creationHistoryAutoAttestation,
  creationHistoryImportNonce,
} from '../../domain/creations/creation-history-import'
import { CreationCutConflictError } from '../../domain/creations/creation-source-cut'
import type {
  CreationCutItemView,
  CreationHistoryImportRepository,
  CreationImportStatus,
  CreationNativeWriteProof,
  CreationSourceUnfreezePreview,
} from '../../domain/ports/creation-history-import.port'
import type {
  CreationHistoryAuthorityInput,
  CreationHistoryClassificationRepository,
  CreationSourceRepository,
} from '../../domain/ports/creation-history-repository.port'
import type { CreationSourceActivationRepository } from '../../domain/ports/creation-source-activation.port'
import type { CreationSourceCutRepository } from '../../domain/ports/creation-source-cut-repository.port'
import type { HistoryIdentitySource } from '../../domain/ports/history-identity-source.port'
import {
  type CreationHistoryActor,
  inspectCreationHistoryAuthority,
} from './creation-history-authority'

type Counts<K extends string> = Partial<Record<K, number>>
const bump = <K extends string>(counts: Counts<K>, key: K) => {
  counts[key] = (counts[key] ?? 0) + 1
}
/** Uma janela do Auth vale 2 s; a inspeção é reaproveitada só enquanto sobra folga. */
const AUTHORITY_REUSE_MS = 1200

export interface CreationPrecopyReport {
  subjects: number
  skipped: Counts<CreationHistoryImportSkip>
  rows: number
  objects: number
  planned: number
  alreadyPlanned: number
  measured: number
  blocked: Counts<CreationHistoryImportBlock>
  /** Lote V7b-admin: o tempo da chamada acabou antes do fim; repetir a mesma rodada continua. */
  partial?: number
}
export interface CreationCaptureReport {
  cut: CreationCutView
  begun: boolean
  pages: number
}
export interface CreationClassifyReport {
  items: number
  anchored: number
  assigned: number
  retained: Counts<CreationHistoryRetainReason>
  skipped: Counts<CreationHistoryImportSkip>
  pending: Counts<string>
  reconciled: number
  /** Lote V7a: chaves mudadas depois de uma volta ao legado, decididas de novo (renovação). */
  renewed: number
  /** Lote V7b-admin: o tempo da chamada acabou antes do fim; repetir a mesma rodada continua. */
  partial?: number
  /** Só no arquivo: cada chave decidida (sujeito, motivo); nunca na tela. */
  decisions: { keyHash: string; userId: string; decision: string }[]
}
/** Lote V7a: a prévia e a aplicação do selo (a lista dos pulados só no arquivo). */
export interface CreationSealReport {
  items: number
  skippedItems: number
  skippedUnresolved: number
  activeUnresolved: number
  reasons: Counts<string>
  skips: CreationCutSkips
  /** O estado do corte que a prévia viu: a aplicação do CLI sela exatamente este (CAS). */
  manifest: { revision: number; chainHash: string }
  sealed: number
  skipList: {
    keyHash: string
    subjectKind: string
    subjectId: string
    reason: string
    classification: string
  }[]
}
/** Lote V7a: o comando da prévia da ativação que a aplicação manda (as raízes e o manifesto). */
export type CreationActivationExpected = Pick<
  CreationSourceActivate,
  | 'cutId'
  | 'expectedRevision'
  | 'freeze'
  | 'manifestHash'
  | 'importsRoot'
  | 'objectsRoot'
  | 'drainReceiptHash'
  | 'retirementRoot'
>
/**
 * A ativação que a prévia da desativação mostrou (revisão de segurança, 08/12/2026): a aplicação
 * desativa exatamente essa, ou recusa.
 */
export type CreationDeactivationExpected = Pick<
  CreationSourceDeactivate,
  'activationOperationId' | 'cutId' | 'expectedRevision' | 'expectedChainHash'
>
export interface CreationImportReport {
  items: number
  committed: number
  admittedNow: number
  committedNow: number
  ready: number
  skipped: Counts<CreationHistoryImportSkip>
  blocked: Counts<CreationHistoryImportBlock>
  /** Chaves que falharam e não pararam a rodada: unavailable, conflict, integrity, error. */
  failed: Counts<string>
  /** Lote V7b-admin: o tempo da chamada acabou antes do fim; repetir a mesma rodada continua. */
  partial?: number
  /** Só no arquivo: chave e motivo de cada uma que ficou de fora. */
  outcomes: { keyHash: string; userId: string; state: string; reason?: string }[]
}

/**
 * Virada, lote V4 (escuro): o serviço do corte. Liga o freeze, a captura, a classificação
 * automática, a pré-cópia, a admissão e o commit de cada chave, o abort e a volta da pausa. Cada
 * passo tem nonce determinístico pela rodada (`run`): repetir a rodada repete as operações (replay)
 * e continua o resto. Nada vivo monta este serviço: só o CLI do operador. O lote V7a acrescenta o
 * selo com os pulados, a ativação e a desativação.
 */
export class CreationSourceCutService {
  #cached: { key: string; at: number; authority: CreationHistoryAuthorityInput } | null = null
  constructor(
    private readonly deps: {
      source: HistoryIdentitySource
      controls: CreationSourceRepository
      cuts: CreationSourceCutRepository
      classifier: CreationHistoryClassificationRepository
      imports: CreationHistoryImportRepository
      activation: CreationSourceActivationRepository
      clock: () => Date
    },
  ) {}

  /**
   * Lote V7b-admin: o prazo de uma aplicação longa chamada pela página da administração. Sem
   * orçamento, nunca acaba (o CLI). Cada passo é idempotente pela rodada: o que ficou para depois
   * continua na próxima chamada com a mesma rodada.
   */
  private budget(budgetMs: number | undefined) {
    if (!budgetMs || budgetMs <= 0) return () => false
    const until = this.deps.clock().getTime() + budgetMs
    return () => this.deps.clock().getTime() >= until
  }

  /**
   * Uma inspeção por janela; uma janela vencida no meio repete o passo uma vez, com outra. A
   * inspeção reaproveitada é da MESMA pessoa e da MESMA sessão (revisão de segurança, 08/12/2026):
   * a página da administração serve todas as administradoras com uma instância só, e a autoridade
   * de uma nunca vale para a outra (o recibo gravaria o ator errado).
   */
  private async withAuthority<T>(
    actor: CreationHistoryActor,
    ids: readonly string[],
    work: (authority: CreationHistoryAuthorityInput) => Promise<T>,
  ): Promise<T> {
    const key = JSON.stringify([actor.userId, actor.sessionId, ids])
    for (let attempt = 0; ; attempt++) {
      const now = this.deps.clock().getTime()
      const cached = this.#cached
      const authority =
        cached && cached.key === key && now - cached.at < AUTHORITY_REUSE_MS
          ? cached.authority
          : (await inspectCreationHistoryAuthority(this.deps, actor, ids)).authority
      this.#cached = { key, at: authority.startedAt, authority }
      try {
        return await work(authority)
      } catch (error) {
        this.#cached = null
        if (!(error instanceof CreationHistoryUnavailableError) || attempt > 0) throw error
      }
    }
  }

  /** O nonce já gravado é a prova do passo: devolve a visão dele sem gravar de novo. */
  private async recorded(actor: CreationHistoryActor, id: string) {
    return this.withAuthority(actor, [actor.userId], (authority) =>
      this.deps.cuts.readOperation(authority, id),
    )
  }

  async freeze(actor: CreationHistoryActor, input: { run: string }) {
    const id = creationHistoryImportNonce(input.run, 'freeze')
    return this.withAuthority(actor, [actor.userId], (authority) =>
      this.deps.controls.freeze(authority, { id, action: 'freeze', expectedVersion: 0 }),
    )
  }

  /** Abre o corte do freeze atual (se faltar) e captura todas as páginas, de 200 em 200. */
  async capture(
    actor: CreationHistoryActor,
    input: { run: string },
  ): Promise<CreationCaptureReport> {
    const selection = await this.deps.imports.select()
    if (selection.sourceMode !== 'frozen' || !selection.freezeOperationId)
      throw new CreationCutConflictError()
    const freeze = selection.freezeOperationId
    let begun = false
    let view: CreationCutView
    if (selection.openCut) view = await this.view(actor, selection.openCut.id)
    else {
      const id = creationHistoryImportNonce(input.run, 'begin', freeze)
      const previous = await this.recorded(actor, id)
      view = previous
        ? previous.result.view
        : (
            await this.withAuthority(actor, [actor.userId], (authority) =>
              this.deps.cuts.execute(authority, {
                purpose: 'creation_source_cut_v1',
                action: 'begin',
                id,
                freeze: { operationId: freeze, version: 1 },
              }),
            )
          ).operation.result.view
      begun = !previous
    }
    let pages = 0
    while (view.state === 'capturing') {
      const id = creationHistoryImportNonce(input.run, 'capture', view.id, String(view.revision))
      const previous = await this.recorded(actor, id)
      const current = view
      view = previous
        ? previous.result.view
        : (
            await this.withAuthority(actor, [actor.userId], (authority) =>
              this.deps.cuts.execute(authority, {
                purpose: 'creation_source_cut_v1',
                action: 'capture',
                id,
                cutId: current.id,
                expectedRevision: current.revision,
                after: current.lastCursor,
                limit: 200,
              }),
            )
          ).operation.result.view
      pages++
    }
    return { cut: view, begun, pages }
  }

  private async view(actor: CreationHistoryActor, cutId: string) {
    return (
      await this.withAuthority(actor, [actor.userId], (authority) =>
        this.deps.cuts.status(authority, cutId),
      )
    ).manifest
  }

  private async *items(actor: CreationHistoryActor, cutId: string) {
    let after: string | null = null
    while (true) {
      const cursor = after
      const page: CreationCutItemView[] = await this.withAuthority(
        actor,
        [actor.userId],
        (authority) => this.deps.imports.listCutItems(authority, cutId, cursor, 200),
      )
      for (const item of page) yield item
      if (page.length < 200) return
      after = page.at(-1)?.keyHash ?? null
    }
  }

  private async skips() {
    const selection = await this.deps.imports.select()
    const skip = new Map<string, CreationHistoryImportSkip>()
    for (const entry of selection.subjects) {
      if (!entry.skip) continue
      const id =
        entry.subject.kind === 'adult_account' ? entry.subject.accountId : entry.subject.profileId
      skip.set(`${entry.subject.kind}:${id}`, entry.skip)
    }
    return { selection, skip }
  }

  /**
   * Decide cada chave ainda sem decisão pelos fatos exatos do Auth (uma inspeção por sujeito) e
   * reconcilia o manifesto. Sujeito pulado não ganha decisão; nada vem da audiência.
   */
  async classify(
    actor: CreationHistoryActor,
    input: { run: string; cutId: string; apply: boolean; budgetMs?: number },
  ): Promise<CreationClassifyReport> {
    const exhausted = this.budget(input.apply ? input.budgetMs : undefined)
    const { skip } = await this.skips()
    const report: CreationClassifyReport = {
      items: 0,
      anchored: 0,
      assigned: 0,
      retained: {},
      skipped: {},
      pending: {},
      reconciled: 0,
      renewed: 0,
      decisions: [],
    }
    const candidates: CreationCutItemView[] = []
    for await (const item of this.items(actor, input.cutId)) {
      report.items++
      if (item.snapshot.classification.state === 'anchored') {
        report.anchored++
        continue
      }
      const kind = item.key.physicalAudience === 'adult' ? 'adult_account' : 'learner_profile'
      const skipped =
        skip.get(`${kind}:${item.key.userId}`) ??
        skip.get(
          `${kind === 'adult_account' ? 'learner_profile' : 'adult_account'}:${item.key.userId}`,
        )
      if (skipped) bump(report.skipped, skipped)
      else candidates.push(item)
    }
    // Reconcilia só o que mudaria: a decisão gravada agora, ou um retrato que a âncora, o vínculo
    // ou uma decisão anterior (um reconcile que caiu no meio) já mudam. Nunca de novo à toa.
    const toReconcile: CreationCutItemView[] = []
    for (let start = 0; start < candidates.length; start += 200) {
      const page = candidates.slice(start, start + 200)
      const recomputed = await this.withAuthority(actor, [actor.userId], (authority) =>
        this.deps.imports.recomputeCutItems(authority, input.cutId, page),
      )
      const changed = new Set(recomputed.filter((row) => row.changed).map((row) => row.keyHash))
      for (const item of page) {
        const classification = item.snapshot.classification
        if (changed.has(item.keyHash)) {
          toReconcile.push(item)
          continue
        }
        if (classification.state === 'anchored') continue
        // Lote V7a: a chave cujo V1 mudou depois de uma volta ao legado (a decisão da cabeça é de
        // outro hash) decide de novo; o vínculo revisado ganha uma renovação na mesma transação.
        const renewal =
          item.staleDecision &&
          (classification.reason === 'origin_unproven' ||
            classification.reason === 'binding_unproven')
        if (classification.reason !== 'unclassified' && !renewal) {
          bump(report.pending, classification.reason)
          continue
        }
        // Acabou o prazo: as decisões que faltam ficam para a próxima chamada da mesma rodada (o
        // retrato muda só com a decisão gravada, então nada se perde nem se repete à toa).
        if (input.apply && exhausted()) {
          report.partial = 1
          continue
        }
        if (renewal) report.renewed++
        const facts = await this.withAuthority(actor, [item.key.userId], async (authority) =>
          HistoryIdentityRecordSchema.parse(
            authority.inspection.records.find((record) => record.id === item.key.userId),
          ),
        )
        const decision = classifyCreationHistoryKeyFromFacts({
          key: item.key,
          origins: item.origins,
          originCount: item.originCount,
          facts,
        })
        report.decisions.push({
          keyHash: item.keyHash,
          userId: item.key.userId,
          decision:
            decision.kind === 'assign' ? decision.subject.kind : `retain:${decision.reason}`,
        })
        if (decision.kind === 'assign') report.assigned++
        else bump(report.retained, decision.reason)
        if (!input.apply) continue
        await this.recordDecision(actor, input.run, item, facts, decision)
        toReconcile.push(item)
      }
    }
    if (input.apply)
      report.reconciled = await this.reconcile(actor, input.run, input.cutId, toReconcile)
    else report.reconciled = 0
    return report
  }

  private async recordDecision(
    actor: CreationHistoryActor,
    run: string,
    item: CreationCutItemView,
    facts: HistoryIdentityRecord,
    decision: ReturnType<typeof classifyCreationHistoryKeyFromFacts>,
  ) {
    await this.withAuthority(actor, [item.key.userId], (authority) =>
      this.deps.classifier.classify(
        authority,
        {
          id: creationHistoryImportNonce(run, 'classify', item.keyHash, item.snapshot.sourceHash),
          planId: item.planId,
          key: item.key,
          expectedSourceHash: item.snapshot.sourceHash,
          expectedIdentityHash: sha256Hex(canonicalHistoryIdentityRecords([facts])),
          expectedHeadId: item.snapshot.classification.decisionId,
          decision:
            decision.kind === 'assign'
              ? {
                  kind: 'assign',
                  subject: decision.subject,
                  review: creationHistoryAutoAttestation({ key: item.key, facts, decision }),
                }
              : { kind: 'retain_review', reason: decision.reason },
        },
        { archivedProfiles: 'allow' },
      ),
    )
  }

  /** O manifesto passa a refletir as decisões (páginas de até 200 chaves). */
  private async reconcile(
    actor: CreationHistoryActor,
    run: string,
    cutId: string,
    items: readonly CreationCutItemView[],
  ) {
    let reconciled = 0
    for (let start = 0; start < items.length; start += 200) {
      const page = items.slice(start, start + 200)
      const view = await this.view(actor, cutId)
      const id = creationHistoryImportNonce(
        run,
        'reconcile',
        cutId,
        ...page.map((item) => item.itemHash),
      )
      if (await this.recorded(actor, id)) {
        reconciled += page.length
        continue
      }
      await this.withAuthority(actor, [actor.userId], (authority) =>
        this.deps.cuts.execute(authority, {
          purpose: 'creation_source_cut_v1',
          action: 'reconcile',
          id,
          cutId,
          expectedRevision: view.revision,
          items: page.map((item) => ({ key: item.key, expectedItemHash: item.itemHash })),
        }),
      )
      reconciled += page.length
    }
    return reconciled
  }

  /** Com o legado vivo ou na pausa: planeja a pré-cópia dos sujeitos importáveis. */
  async precopy(
    actor: CreationHistoryActor,
    input: { run: string; apply: boolean; budgetMs?: number },
  ): Promise<CreationPrecopyReport> {
    const exhausted = this.budget(input.apply ? input.budgetMs : undefined)
    const { selection } = await this.skips()
    const report: CreationPrecopyReport = {
      subjects: 0,
      skipped: {},
      rows: 0,
      objects: 0,
      planned: 0,
      alreadyPlanned: 0,
      measured: 0,
      blocked: {},
    }
    const operationId = creationHistoryImportNonce(input.run, 'precopy')
    for (const entry of selection.subjects) {
      if (entry.skip) {
        bump(report.skipped, entry.skip)
        continue
      }
      if (exhausted()) {
        report.partial = 1
        break
      }
      report.subjects++
      const result = await this.withAuthority(actor, [actor.userId], (authority) =>
        this.deps.imports.planPrecopy(authority, {
          operationId,
          subject: entry.subject,
          apply: input.apply,
        }),
      )
      report.rows += result.rows
      report.objects += result.objects
      report.planned += result.planned
      report.alreadyPlanned += result.alreadyPlanned
      report.measured += result.measured
      for (const reason of result.blocked) bump(report.blocked, reason)
    }
    return report
  }

  /**
   * Admite e confirma cada chave ancorada, uma transação por passo. Uma chave sem os recibos da
   * pré-cópia fica `objects_pending`; repetir depois continua dela.
   */
  async import(
    actor: CreationHistoryActor,
    input: { run: string; cutId: string; apply: boolean; budgetMs?: number },
  ): Promise<CreationImportReport> {
    const exhausted = this.budget(input.apply ? input.budgetMs : undefined)
    const report: CreationImportReport = {
      items: 0,
      committed: 0,
      admittedNow: 0,
      committedNow: 0,
      ready: 0,
      skipped: {},
      blocked: {},
      failed: {},
      outcomes: [],
    }
    for await (const item of this.items(actor, input.cutId)) {
      if (exhausted()) {
        report.partial = 1
        break
      }
      report.items++
      const classification = item.snapshot.classification
      const subjectId =
        classification.state === 'anchored'
          ? classification.target.identity.kind === 'adult_account'
            ? classification.target.identity.accountId
            : classification.target.identity.profileId
          : item.key.userId
      try {
        const outcome = await this.importKey(actor, input, item, subjectId)
        if (outcome.state === 'committed') report.committed++
        if (outcome.state === 'ready') report.ready++
        if (outcome.admitted) report.admittedNow++
        if (outcome.committedNow) report.committedNow++
        if (outcome.state === 'skipped' && outcome.reason)
          bump(report.skipped, outcome.reason as CreationHistoryImportSkip)
        if (outcome.state === 'blocked' && outcome.reason)
          bump(report.blocked, outcome.reason as CreationHistoryImportBlock)
        if (outcome.state !== 'committed')
          report.outcomes.push({
            keyHash: item.keyHash,
            userId: item.key.userId,
            state: outcome.state,
            ...(outcome.reason ? { reason: outcome.reason } : {}),
          })
      } catch (error) {
        if (error instanceof CreationHistoryImportBlockedError) {
          bump(report.blocked, error.reason)
          report.outcomes.push({
            keyHash: item.keyHash,
            userId: item.key.userId,
            state: 'blocked',
            reason: error.reason,
          })
          continue
        }
        // Uma chave ruim não para a rodada: só um conflito no corte inteiro para.
        const reason = await this.keyFailure(actor, input.cutId, error)
        bump(report.failed, reason)
        report.outcomes.push({
          keyHash: item.keyHash,
          userId: item.key.userId,
          state: 'failed',
          reason,
        })
      }
    }
    return report
  }

  /**
   * O motivo de uma chave que falhou, para o relatório. Indisponível (depois da repetição), um
   * conflito só desta chave ou um erro de integridade seguem para a próxima; um corte que não está
   * mais capturado (abortado, selado) ou uma fonte que mudou param a rodada.
   */
  private async keyFailure(actor: CreationHistoryActor, cutId: string, error: unknown) {
    if (
      error instanceof CreationCutConflictError ||
      error instanceof CreationHistoryConflictError
    ) {
      // Só a linha de controle da fonte e o corte: nada de varrer a seleção a cada chave.
      const { source, view } = await this.withAuthority(
        actor,
        [actor.userId],
        async (authority) => ({
          source: await this.deps.controls.read(authority),
          view: (await this.deps.cuts.status(authority, cutId)).manifest,
        }),
      )
      if (
        view.state !== 'captured' ||
        source.mode !== 'frozen' ||
        source.operationId !== view.freeze.operationId
      )
        throw error
      return 'conflict'
    }
    if (error instanceof CreationHistoryUnavailableError) return 'unavailable'
    if (error instanceof ZodError) return 'integrity'
    return 'error'
  }

  private async importKey(
    actor: CreationHistoryActor,
    input: { run: string; cutId: string; apply: boolean },
    item: CreationCutItemView,
    subjectId: string,
  ): Promise<{ state: string; reason?: string; admitted?: boolean; committedNow?: boolean }> {
    const ids = [subjectId]
    let state = await this.withAuthority(actor, ids, (authority) =>
      this.deps.imports.keyState(authority, { cutId: input.cutId, keyHash: item.keyHash }),
    )
    if (state.state === 'skipped' || state.state === 'blocked')
      return { state: state.state, reason: state.reason }
    if (state.state === 'committed') return { state: 'committed' }
    if (!input.apply) return { state: state.state }
    let admitted = false
    if (state.state === 'ready') {
      const ready = state
      const id = creationHistoryImportNonce(
        input.run,
        'admission',
        input.cutId,
        item.keyHash,
        item.itemHash,
      )
      if (!(await this.recorded(actor, id))) {
        const view = await this.view(actor, input.cutId)
        await this.withAuthority(actor, ids, (authority) =>
          this.deps.imports.admit(authority, {
            purpose: 'creation_source_cut_v1',
            action: 'import_admission',
            id,
            expectedRevision: view.revision,
            ...ready.admission,
          }),
        )
        admitted = true
      }
      state = await this.withAuthority(actor, ids, (authority) =>
        this.deps.imports.keyState(authority, { cutId: input.cutId, keyHash: item.keyHash }),
      )
    }
    if (state.state !== 'admitted')
      return state.state === 'skipped' || state.state === 'blocked'
        ? { state: state.state, reason: state.reason, admitted }
        : { state: state.state, admitted }
    const admittedState = state
    const id = creationHistoryImportNonce(input.run, 'commit', admittedState.admissionId)
    if (!(await this.recorded(actor, id))) {
      const view = await this.view(actor, input.cutId)
      await this.withAuthority(actor, ids, (authority) =>
        this.deps.imports.commit(authority, {
          purpose: 'creation_source_cut_v1',
          action: 'import_commit',
          id,
          cutId: input.cutId,
          expectedRevision: view.revision,
          admissionId: admittedState.admissionId,
          admissionHash: admittedState.admissionHash,
          objectReceiptsRoot: admittedState.objectReceiptsRoot,
          targetRecordHash: admittedState.targetRecordHash,
          retirementPlanHash: admittedState.retirementPlanHash,
        }),
      )
    }
    return { state: 'committed', admitted, committedNow: true }
  }

  async abort(actor: CreationHistoryActor, input: { run: string; cutId: string }) {
    const id = creationHistoryImportNonce(input.run, 'abort', input.cutId)
    const previous = await this.recorded(actor, id)
    if (previous) return previous.result.view
    const view = await this.view(actor, input.cutId)
    return (
      await this.withAuthority(actor, [actor.userId], (authority) =>
        this.deps.cuts.execute(authority, {
          purpose: 'creation_source_cut_v1',
          action: 'abort',
          id,
          cutId: input.cutId,
          expectedRevision: view.revision,
          expectedChainHash: view.chainHash,
        }),
      )
    ).operation.result.view
  }

  /**
   * Antes da ativação: volta ao legado com todo corte do freeze abortado. `force` (o hash das
   * linhas mudadas da prévia, confirmado pelo operador) apaga também a cópia que mudou.
   * `expectedFreezeOperationId` (o freeze que a prévia mostrou) recusa outro freeze; o comando
   * leva esse freeze, e o repositório confere de novo sob a trava exclusiva da fonte.
   */
  async unfreeze(
    actor: CreationHistoryActor,
    input: { run: string; force?: { changedHash: string }; expectedFreezeOperationId?: string },
  ) {
    const freezeOperationId = await this.currentFreeze()
    if (
      input.expectedFreezeOperationId !== undefined &&
      input.expectedFreezeOperationId !== freezeOperationId
    )
      throw new CreationSourceUnfreezeRefusedError(
        'A fonte foi pausada de novo desde a prévia (outro freeze). Faça a prévia de novo. Nada foi feito.',
      )
    return this.withAuthority(actor, [actor.userId], (authority) =>
      this.deps.imports.unfreeze(authority, {
        id: creationHistoryImportNonce(input.run, 'unfreeze', freezeOperationId),
        action: 'unfreeze',
        freezeOperationId,
        ...(input.force ? { force: { changedHash: input.force.changedHash } } : {}),
      }),
    )
  }

  /** A prévia da volta: o que ela apagaria e as linhas importadas que mudaram (só hashes). */
  async unfreezePreview(actor: CreationHistoryActor): Promise<CreationSourceUnfreezePreview> {
    const freezeOperationId = await this.currentFreeze()
    return this.withAuthority(actor, [actor.userId], (authority) =>
      this.deps.imports.unfreezePreview(authority, freezeOperationId),
    )
  }

  private async currentFreeze() {
    const selection = await this.deps.imports.select()
    if (selection.sourceMode !== 'frozen' || !selection.freezeOperationId)
      throw new CreationSourceUnfreezeRefusedError('A fonte não está pausada. Nada foi feito.')
    return selection.freezeOperationId
  }

  /**
   * Virada, lote V7a: o selo do manifesto. A prévia mostra os pulados (com o motivo) e as chaves
   * pendentes de sujeito ativo; a aplicação sela com os pulados da prévia (`expected`, o arquivo
   * do operador) e recusa se mudaram ou se sobrou chave pendente de sujeito ativo.
   */
  async seal(
    actor: CreationHistoryActor,
    input: {
      run: string
      cutId: string
      apply: boolean
      expected?: CreationCutSkips
      /** Revisão do lote V7a: a revisão e a cadeia da prévia; sem elas, as da leitura de agora. */
      expectedManifest?: { revision: number; chainHash: string }
    },
  ): Promise<CreationSealReport> {
    const preview = await this.withAuthority(actor, [actor.userId], (authority) =>
      this.deps.cuts.previewSeal(authority, input.cutId),
    )
    const reasons: Counts<string> = {}
    for (const entry of preview.skips) bump(reasons, entry.reason)
    const report: CreationSealReport = {
      items: preview.items,
      skippedItems: preview.summary.items,
      skippedUnresolved: preview.summary.unresolved,
      activeUnresolved: preview.activeUnresolved,
      reasons,
      skips: preview.summary,
      manifest: { revision: preview.manifest.revision, chainHash: preview.manifest.chainHash },
      sealed: 0,
      skipList: preview.skips.map((entry) => ({
        keyHash: entry.keyHash,
        subjectKind: entry.subjectKind,
        subjectId: entry.subjectId,
        reason: entry.reason,
        classification: entry.classification,
      })),
    }
    if (!input.apply) return report
    const id = creationHistoryImportNonce(input.run, 'seal', input.cutId)
    const previous = await this.recorded(actor, id)
    if (previous) {
      report.sealed = previous.result.view.state === 'manifest_sealed' ? 1 : 0
      return report
    }
    const view = preview.manifest
    await this.withAuthority(actor, [actor.userId], (authority) =>
      this.deps.cuts.execute(authority, {
        purpose: 'creation_source_cut_v1',
        action: 'seal_manifest',
        id,
        cutId: input.cutId,
        expectedRevision: input.expectedManifest?.revision ?? view.revision,
        expectedChainHash: input.expectedManifest?.chainHash ?? view.chainHash,
        expectedSkips: input.expected ?? preview.summary,
      }),
    )
    report.sealed = 1
    return report
  }

  /**
   * Virada, lote V7a: a ativação (CAS de frozen com o corte selado para canonical). A prévia mostra
   * as provas, os bloqueios e o comando; a aplicação manda o comando da prévia (`expected`) e o
   * repositório confere tudo de novo sob a trava exclusiva da fonte.
   */
  async activate(
    actor: CreationHistoryActor,
    input: {
      run: string
      cutId: string
      apply: boolean
      expected?: CreationActivationExpected
      /**
       * A raiz da lista de sujeitos pulados ativos com histórico, aceita expressamente pelo
       * operador (a da prévia). Só na staging; em produção cada um é resolvido antes.
       */
      acceptedSkipsRoot?: string
    },
  ) {
    const preview = await this.withAuthority(actor, [actor.userId], (authority) =>
      this.deps.activation.preview(authority, input.cutId),
    )
    if (!input.apply) return { preview, state: null }
    const command = {
      ...preview.command,
      ...(input.expected ?? {}),
      ...(input.acceptedSkipsRoot ? { acceptedSkipsRoot: input.acceptedSkipsRoot } : {}),
    }
    const result = await this.withAuthority(actor, [actor.userId], (authority) =>
      this.deps.activation.activate(authority, {
        purpose: 'creation_source_cut_v1',
        action: 'activate',
        id: creationHistoryImportNonce(input.run, 'activate', input.cutId),
        ...command,
      }),
    )
    return { preview, state: result.state }
  }

  /**
   * Virada, lote V7a: a desativação (canonical de volta à pausa), só com a prova SQL de nenhuma
   * escrita nativa desde a ativação. Depois de escrita nativa, só para frente: recusa.
   * `expected` (a ativação que a prévia mostrou) recusa outra ativação ou outro estado do corte; o
   * comando leva exatamente esses valores, que o repositório confere sob a trava exclusiva.
   */
  async deactivate(
    actor: CreationHistoryActor,
    input: { run: string; apply: boolean; expected?: CreationDeactivationExpected },
  ) {
    const preview = await this.withAuthority(actor, [actor.userId], (authority) =>
      this.deps.activation.deactivationPreview(authority),
    )
    if (!input.apply) return { preview, state: null }
    const target: CreationDeactivationExpected = input.expected ?? {
      activationOperationId: preview.activation.command.id,
      cutId: preview.cut.id,
      expectedRevision: preview.cut.revision,
      expectedChainHash: preview.cut.chainHash,
    }
    if (
      target.activationOperationId !== preview.activation.command.id ||
      target.cutId !== preview.cut.id ||
      target.expectedRevision !== preview.cut.revision ||
      target.expectedChainHash !== preview.cut.chainHash
    )
      throw new CreationSourceDeactivationRefusedError(
        'A ativação que a prévia mostrou não é mais a de agora (a fonte foi desativada, ou desativada e ativada de novo). Faça a prévia de novo. Nada foi feito.',
      )
    if (!preview.proof.zeroNativeWrites)
      throw new CreationSourceDeactivationRefusedError(
        'Houve escrita nativa depois da virada: depois de escrita nativa, só para frente. Nada foi feito.',
      )
    const result = await this.withAuthority(actor, [actor.userId], (authority) =>
      this.deps.activation.deactivate(authority, {
        purpose: 'creation_source_cut_v1',
        action: 'deactivate',
        id: creationHistoryImportNonce(input.run, 'deactivate', target.activationOperationId),
        cutId: target.cutId,
        expectedRevision: target.expectedRevision,
        activationOperationId: target.activationOperationId,
        expectedChainHash: target.expectedChainHash,
      }),
    )
    return { preview, state: result.state }
  }

  async status(actor: CreationHistoryActor, cutId: string): Promise<CreationImportStatus> {
    return this.withAuthority(actor, [actor.userId], (authority) =>
      this.deps.imports.status(authority, cutId),
    )
  }

  async proof(actor: CreationHistoryActor): Promise<CreationNativeWriteProof> {
    return this.withAuthority(actor, [actor.userId], (authority) =>
      this.deps.imports.nativeWriteProof(authority),
    )
  }
}
