import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { DomainError } from '@sistemazero/core/errors'
import { z } from 'zod'
import type { CreationCutInventory } from '../../domain/creations/creation-cut-inventory'
import {
  type CreationAnchoringPreview,
  CreationAnchoringPreviewSchema,
  type CreationAnchoringResult,
  countBy,
} from '../../domain/creations/creation-subject-anchoring'
import type { CreationHistoryImportRepository } from '../../domain/ports/creation-history-import.port'
import {
  CREATION_CUT_ACCEPT_SKIPS_CONFIRMATION,
  CREATION_CUT_QUALIFY_CONFIRMATION,
  CREATION_CUT_STEP_COMMANDS,
  CREATION_CUT_STEP_CONFIRMATIONS,
  CREATION_CUT_UNFREEZE_FORCE_CONFIRMATION,
  type CreationCutStep,
  type CreationCutStepFile,
  CreationCutStepRefusedError,
  parseCreationCutStepPreview,
  runCreationCutStep,
} from './creation-cut-steps'
import type { CreationHistoryActor } from './creation-history-authority'
import type { CreationSourceCutService } from './creation-source-cut.service'
import { CreationSubjectAnchoringService } from './creation-subject-anchoring.service'

/**
 * Virada das criações, lote V7b-admin: a página "Virada das criações" da administração conduz os
 * passos do corte pelas rotas do Members, com a sessão da administradora que o Gateway confere e
 * repassa (nunca o banco direto, nunca um id de sessão colado). Os passos são os mesmos do CLI
 * (\`runCreationCutStep\` e o serviço do corte), com as mesmas conferências e as mesmas palavras.
 *
 * - A prévia volta como um selo opaco: o arquivo inteiro da prévia (com os ids, que nunca vão para
 *   a tela) cifrado e autenticado com uma chave derivada do token interno do Members. A aplicação
 *   abre o selo, confere o passo, a administradora e o prazo, e o executor confere de novo a
 *   prévia contra o banco de agora. O navegador nunca monta nem altera uma prévia.
 * - Os passos que mudam a fonte viva ou apagam (freeze, abort, unfreeze, activate, deactivate)
 *   pedem login recente (15 min, a mesma régua do Auth para o responsável).
 * - Os passos longos (pré-cópia, classificação, importação e ancoragem) têm um prazo por chamada;
 *   o que faltou continua na chamada seguinte com a mesma prévia e a mesma operação.
 * - Só na staging e no banco local: fora deles a rota recusa.
 */
export const CREATION_CUT_ADMIN_STEPS = ['qualify', ...CREATION_CUT_STEP_COMMANDS] as const
export type CreationCutAdminStep = (typeof CREATION_CUT_ADMIN_STEPS)[number]
export const CREATION_CUT_RECENT_LOGIN_STEPS: ReadonlySet<CreationCutAdminStep> = new Set([
  'freeze',
  'abort',
  'unfreeze',
  'activate',
  'deactivate',
])
export const CREATION_CUT_RECENT_LOGIN_MS = 15 * 60_000
/** O tempo de uma chamada longa: abaixo do prazo do Gateway (120 s), com folga. */
export const CREATION_CUT_ADMIN_BUDGET_MS = 60_000
const SEAL_TTL_MS = 6 * 60 * 60_000
const SEAL_PURPOSE = 'creation-cut-admin-binding-v1'
const QUALIFY_PAUSE_MS = 200
const QUALIFY_LOCK_TIMEOUT_MS = 300

export function creationCutAdminConfirmation(step: CreationCutAdminStep) {
  return step === 'qualify'
    ? CREATION_CUT_QUALIFY_CONFIRMATION
    : CREATION_CUT_STEP_CONFIRMATIONS[step]
}

export class CreationCutAdminRefusedError extends DomainError {
  readonly code = 'CREATION_CUT_STEP_REFUSED'
}
export class CreationCutRecentLoginRequiredError extends DomainError {
  readonly code = 'CREATION_CUT_RECENT_LOGIN_REQUIRED'
  constructor() {
    super('Para este passo, confirme a sua identidade de novo (entrou há mais de 15 minutos).')
  }
}
export class CreationCutAdminEnvironmentError extends DomainError {
  readonly code = 'CREATION_CUT_ADMIN_ENVIRONMENT'
  constructor() {
    super('A virada pela administração só existe na staging e no banco local.')
  }
}

const SealSchema = z.strictObject({
  purpose: z.literal(SEAL_PURPOSE),
  step: z.enum(CREATION_CUT_ADMIN_STEPS),
  actorId: z.uuid(),
  operation: z.uuid(),
  environment: z.enum(['staging', 'local']),
  issuedAt: z.number().int(),
  /** Só na ancoragem: quantos lotes da prévia já foram aplicados (a retomada). */
  resume: z.number().int().min(0),
  file: z.unknown(),
})
type Seal = z.infer<typeof SealSchema>

export interface CreationCutAdminDeps {
  environment: 'staging' | 'local' | null
  /** O token interno do Members: a chave do selo da prévia sai dele. */
  secret: string
  cut: CreationSourceCutService
  imports: CreationHistoryImportRepository
  anchoring: CreationSubjectAnchoringService
  inventory: () => Promise<CreationCutInventory>
  precopies: () => Promise<{ planned: number; measured: number }>
  clock: () => Date
}

type Summary = Record<string, number | Record<string, number>>

export interface CreationCutAdminPreview {
  step: CreationCutAdminStep
  operation: string
  token: string
  expiresAt: string
  takenAt: string
  sourceMode: 'legacy' | 'frozen' | 'canonical' | null
  summary: Summary
  /** Só na ativação: quando a folga da drenagem (20 min desde o freeze) acaba. */
  drainReadyAt: string | null
  requires: {
    confirmation: string
    acceptSkips: string | null
    force: string | null
    recentLogin: boolean
  }
}

export interface CreationCutAdminApply {
  step: CreationCutAdminStep
  operation: string
  sourceMode: 'legacy' | 'frozen' | 'canonical' | null
  summary: Summary
  /** O prazo da chamada acabou antes do fim: aplicar de novo continua de onde parou. */
  partial: boolean
  /** Na ancoragem parcial, o selo novo (com a retomada) para a próxima chamada. */
  token: string | null
}

export class CreationCutAdminService {
  private readonly key: Buffer
  constructor(private readonly deps: CreationCutAdminDeps) {
    this.key = createHash('sha256').update(`${SEAL_PURPOSE}\n`).update(deps.secret).digest()
  }

  private environment(): 'staging' | 'local' {
    const environment = this.deps.environment
    if (!environment) throw new CreationCutAdminEnvironmentError()
    return environment
  }

  async inventory(_actor: CreationHistoryActor) {
    this.environment()
    return this.deps.inventory()
  }

  async status(actor: CreationHistoryActor) {
    const environment = this.environment()
    const selection = await this.deps.imports.select()
    const precopies = await this.deps.precopies()
    const cut = selection.openCut ? await this.deps.cut.status(actor, selection.openCut.id) : null
    return {
      environment,
      database: selection.database,
      takenAt: selection.takenAt,
      sourceMode: selection.sourceMode,
      subjects: {
        total: selection.subjects.length,
        importable: selection.subjects.filter((entry) => !entry.skip).length,
        skipped: countBy(
          selection.subjects.flatMap((entry) => (entry.skip ? [entry.skip] : [])),
        ) as Record<string, number>,
      },
      precopies,
      cut: cut
        ? {
            state: cut.cut.state,
            revision: cut.cut.revision,
            items: cut.cut.itemCount,
            unresolved: cut.cut.unresolvedCount,
            anchored: cut.items.anchored,
            needsResolution: cut.items.needsResolution,
            admissions: cut.admissions,
            commits: cut.commits,
            objects: cut.objects,
            importedRows: cut.importedRows,
            adoptedRows: cut.adoptedRows,
          }
        : null,
    }
  }

  async preview(
    actor: CreationHistoryActor,
    step: CreationCutAdminStep,
    input: { operation: string },
  ): Promise<CreationCutAdminPreview> {
    const environment = this.environment()
    const operation = z.uuid().parse(input.operation)
    const confirmation = creationCutAdminConfirmation(step)
    const recentLogin = CREATION_CUT_RECENT_LOGIN_STEPS.has(step)
    if (step === 'qualify') {
      const preview = await refusals(() =>
        this.deps.anchoring.preview(actor, { operation, environment }),
      )
      return {
        step,
        operation,
        ...this.seal({
          step,
          actorId: actor.userId,
          operation,
          environment,
          resume: 0,
          file: preview,
        }),
        takenAt: preview.takenAt,
        sourceMode: preview.sourceMode,
        summary: qualifyPreviewSummary(preview),
        drainReadyAt: null,
        requires: { confirmation, acceptSkips: null, force: null, recentLogin },
      }
    }
    const file = await refusals(() =>
      runCreationCutStep(
        { command: step, phase: 'preview', operation, environment, actor },
        { service: this.deps.cut, imports: this.deps.imports },
      ),
    )
    const report = (file.report ?? {}) as Record<string, unknown>
    const activeSkipped = step === 'activate' ? Number(report.activeSkippedSubjects ?? 0) : 0
    const changedHash = step === 'unfreeze' ? report.changedHash : null
    return {
      step,
      operation,
      ...this.seal({ step, actorId: actor.userId, operation, environment, resume: 0, file }),
      takenAt: file.takenAt,
      sourceMode: file.sourceMode,
      summary: file.summary,
      drainReadyAt:
        step === 'activate' && typeof report.drainReadyAt === 'string' ? report.drainReadyAt : null,
      requires: {
        confirmation,
        acceptSkips: activeSkipped > 0 ? CREATION_CUT_ACCEPT_SKIPS_CONFIRMATION : null,
        force: typeof changedHash === 'string' ? CREATION_CUT_UNFREEZE_FORCE_CONFIRMATION : null,
        recentLogin,
      },
    }
  }

  async apply(
    actor: CreationHistoryActor,
    step: CreationCutAdminStep,
    input: {
      token: string
      confirmation: string
      acceptSkipsConfirmation?: string
      forceConfirmation?: string
    },
    /** A hora (segundos) da última autenticação de verdade da sessão, do Gateway; null = antiga. */
    authTime: number | null,
  ): Promise<CreationCutAdminApply> {
    const environment = this.environment()
    const seal = this.open(input.token)
    if (seal.step !== step || seal.actorId !== actor.userId || seal.environment !== environment)
      throw new CreationCutAdminRefusedError(
        'A prévia é de outro passo, de outra pessoa ou de outro ambiente. Faça a prévia de novo. Nada foi feito.',
      )
    const word = creationCutAdminConfirmation(step)
    if (input.confirmation !== word)
      throw new CreationCutAdminRefusedError(`Para aplicar, digite ${word}. Nada foi feito.`)
    if (CREATION_CUT_RECENT_LOGIN_STEPS.has(step)) {
      const now = this.deps.clock().getTime()
      if (authTime === null || now - authTime * 1000 > CREATION_CUT_RECENT_LOGIN_MS)
        throw new CreationCutRecentLoginRequiredError()
    }
    if (step === 'qualify') return this.applyQualify(actor, seal)
    if (
      input.acceptSkipsConfirmation !== undefined &&
      (step !== 'activate' ||
        input.acceptSkipsConfirmation !== CREATION_CUT_ACCEPT_SKIPS_CONFIRMATION)
    )
      throw new CreationCutAdminRefusedError(
        `Para aceitar os sujeitos pulados, digite ${CREATION_CUT_ACCEPT_SKIPS_CONFIRMATION} (só na ativação). Nada foi feito.`,
      )
    if (
      input.forceConfirmation !== undefined &&
      (step !== 'unfreeze' || input.forceConfirmation !== CREATION_CUT_UNFREEZE_FORCE_CONFIRMATION)
    )
      throw new CreationCutAdminRefusedError(
        `Para forçar a volta, digite ${CREATION_CUT_UNFREEZE_FORCE_CONFIRMATION} (só na volta ao legado). Nada foi feito.`,
      )
    // Um selo de antes do vínculo (a versão 1 do arquivo) recusa com o recado de refazer a prévia.
    const preview = await refusals(async () => parseCreationCutStepPreview(seal.file))
    const file: CreationCutStepFile = await refusals(() =>
      runCreationCutStep(
        {
          command: step as CreationCutStep,
          phase: 'apply',
          operation: seal.operation,
          environment,
          actor,
          preview,
          acceptSkips: input.acceptSkipsConfirmation !== undefined,
          force: input.forceConfirmation !== undefined,
          budgetMs: CREATION_CUT_ADMIN_BUDGET_MS,
        },
        { service: this.deps.cut, imports: this.deps.imports },
      ),
    )
    return {
      step,
      operation: seal.operation,
      sourceMode: file.sourceMode,
      summary: file.summary,
      partial: file.summary.partial === 1,
      token: null,
    }
  }

  /** A ancoragem (lote V3) com o prazo da chamada e a retomada pelo selo. */
  private async applyQualify(
    actor: CreationHistoryActor,
    seal: Seal,
  ): Promise<CreationCutAdminApply> {
    const parsed = CreationAnchoringPreviewSchema.safeParse(seal.file)
    if (!parsed.success)
      throw new CreationCutAdminRefusedError('A prévia não pôde ser lida. Faça a prévia de novo.')
    const preview = parsed.data
    const remaining = preview.batches.slice(seal.resume)
    const result: CreationAnchoringResult = CreationSubjectAnchoringService.emptyResult({
      operation: seal.operation,
      database: preview.database,
      previewSha256: CreationSubjectAnchoringService.previewSha256(preview),
      pauseMs: QUALIFY_PAUSE_MS,
      lockTimeoutMs: QUALIFY_LOCK_TIMEOUT_MS,
      startedAt: this.deps.clock().toISOString(),
    })
    if (remaining.length)
      await refusals(() =>
        this.deps.anchoring.apply(
          actor,
          { ...preview, batches: remaining },
          {
            operation: seal.operation,
            environment: seal.environment,
            pauseMs: QUALIFY_PAUSE_MS,
            lockTimeoutMs: QUALIFY_LOCK_TIMEOUT_MS,
            budgetMs: CREATION_CUT_ADMIN_BUDGET_MS,
          },
          result,
        ),
      )
    else result.finishedAt = this.deps.clock().toISOString()
    // Os lotes inteiros desta chamada: a soma dos tamanhos chega aos sujeitos tratados.
    let done = 0,
      subjects = 0
    for (const batch of remaining) {
      if (subjects + batch.length > result.stats.subjects) break
      subjects += batch.length
      done++
    }
    const partial = result.finishedAt === null
    const summary: Summary = {
      planned: preview.batches.reduce((sum, batch) => sum + batch.length, 0),
      handledBefore: preview.batches.slice(0, seal.resume).reduce((sum, b) => sum + b.length, 0),
      handledNow: subjects,
      outcomes: countBy(result.outcomes.map((outcome) => outcome.state)) as Record<string, number>,
      partial: partial ? 1 : 0,
    }
    return {
      step: 'qualify',
      operation: seal.operation,
      sourceMode: preview.sourceMode,
      summary,
      partial,
      token: partial
        ? this.seal({
            step: seal.step,
            actorId: seal.actorId,
            operation: seal.operation,
            environment: seal.environment,
            resume: seal.resume + done,
            file: seal.file,
          }).token
        : null,
    }
  }

  private seal(input: Omit<Seal, 'purpose' | 'issuedAt'>) {
    const issuedAt = this.deps.clock().getTime()
    const payload: Seal = { purpose: SEAL_PURPOSE, issuedAt, ...input }
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', this.key, iv)
    cipher.setAAD(Buffer.from(SEAL_PURPOSE))
    const body = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()])
    return {
      token: Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url'),
      expiresAt: new Date(issuedAt + SEAL_TTL_MS).toISOString(),
    }
  }

  private open(token: string): Seal {
    let payload: unknown
    try {
      const raw = Buffer.from(token, 'base64url')
      const decipher = createDecipheriv('aes-256-gcm', this.key, raw.subarray(0, 12))
      decipher.setAAD(Buffer.from(SEAL_PURPOSE))
      decipher.setAuthTag(raw.subarray(12, 28))
      payload = JSON.parse(
        Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8'),
      )
    } catch {
      throw new CreationCutAdminRefusedError(
        'A prévia não confere. Faça a prévia de novo. Nada foi feito.',
      )
    }
    const seal = SealSchema.safeParse(payload)
    if (!seal.success)
      throw new CreationCutAdminRefusedError(
        'A prévia não confere. Faça a prévia de novo. Nada foi feito.',
      )
    if (this.deps.clock().getTime() - seal.data.issuedAt > SEAL_TTL_MS)
      throw new CreationCutAdminRefusedError(
        'A prévia passou de 6 horas. Faça a prévia de novo. Nada foi feito.',
      )
    return seal.data
  }
}

/** As recusas do executor e da ancoragem (fora do domínio) viram a recusa da página. */
async function refusals<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (error instanceof CreationCutStepRefusedError || error instanceof RangeError)
      throw new CreationCutAdminRefusedError(error.message)
    throw error
  }
}

/**
 * Só contagens: os ids da prévia ficam no selo, nunca na tela. Depois da virada, a mesma prévia em
 * `canonical` planeja só quem tem histórico sem âncora e sem V1 (`historyOnly`); o dono V1 sem a
 * origem creations aparece nos pulados (`canonical_v1_history`).
 */
function qualifyPreviewSummary(preview: CreationAnchoringPreview): Summary {
  return {
    owners: { ...preview.owners },
    historyOnly: { ...preview.historyOnly },
    alreadyAnchored: { ...preview.alreadyAnchored },
    planned: preview.batches.reduce((sum, batch) => sum + batch.length, 0),
    batches: preview.batches.length,
    skipped: countBy(preview.skipped.map((entry) => entry.reason)) as Record<string, number>,
    // Por motivo (sem ids): a revisão recusada se diagnostica pela tela, sem o arquivo do CLI.
    needsReview: countBy(preview.needsReview.map((entry) => entry.reason)) as Record<
      string,
      number
    >,
  }
}
