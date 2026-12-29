import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import {
  type HostingRulePreview,
  type PreviewEntry,
  type PreviewPublication,
  type PreviewState,
  previewHostingRule,
} from './hosting-rule-preview'

/**
 * MP-61: o plano da virada da regra de hospedagem dos jogos INDIVIDUAIS já publicados no Mural
 * (T + 12 meses, MP-26 a MP-28). O Multiplayer nunca foi para produção: não há sala nem
 * publicação multiplayer a migrar.
 *
 * A regra não grava nada (ela decide a cada pedido, na `HostedPlayService`). Por isso a "migração"
 * do que já está publicado é só a virada de `observed` para `enforced`, e o que precisa de cuidado
 * é a decisão: a dona aprova um retrato (a prévia da MP-28) e a virada só pode acontecer enquanto
 * esse retrato ainda é verdade. O plano guarda, por jogo, a impressão digital do que a prévia viu;
 * conferir um lote relê esses jogos agora e compara. Mudou dono, fonte, estado no Mural ou o
 * estado da regra (o tempo passou de T + 12 meses)? `PLAN_STALE`: o lote não é conferido e é
 * preciso um plano novo. Nada é apagado, nada é escrito no banco; o recibo do lote vai para o
 * livro do operador (arquivos, fora do banco).
 */
export const HOSTING_RULE_MIGRATION_VERSION = 1 as const

/** O recibo vale por uma hora: a última conferência de todos os lotes precisa ser de pouco antes. */
export const HOSTING_RULE_RECEIPT_MAX_AGE_MS = 60 * 60 * 1000

export type MigrationClass =
  /** Dono comprovado e alguma fonte (vigente ou que já acabou): existe T. */
  | 'fonte-conhecida'
  /** Dono não comprovado (perfil fora do registro ou conta divergente): não existe T. */
  | 'orfao'
  /** Dono comprovado, nenhuma fonte até hoje: não existe T. */
  | 'ambiguo'
  /** O post não está visível no Mural: a regra não se aplica. */
  | 'fora-do-mural'

export interface PublicationKey {
  playId: string
  audience: 'kids' | 'adult'
}

export interface PlannedEntry extends PublicationKey {
  state: PreviewState
  class: MigrationClass
  /** SHA-256 do que a prévia viu deste jogo (dono, fontes, estado, T e T + 12 meses). */
  fingerprint: string
}

export interface HostingRuleMigrationPlan {
  version: typeof HOSTING_RULE_MIGRATION_VERSION
  kind: 'regra-de-hospedagem'
  createdAt: string
  /** O hash da prévia da MP-28 de onde o plano saiu. */
  previewSha256: string
  batchSize: number
  totals: Record<PreviewState, number>
  classes: Record<MigrationClass, number>
  batches: { index: number; entries: PlannedEntry[] }[]
  sha256: string
}

export interface HostingRuleMigrationReceipt {
  version: typeof HOSTING_RULE_MIGRATION_VERSION
  planSha256: string
  batch: number
  entries: { playId: string; audience: 'kids' | 'adult'; fingerprint: string }[]
  /** Hash de plano + lote + impressões (sem horário): a mesma conferência dá o mesmo recibo. */
  sha256: string
  firstCheckedAt: string
  lastCheckedAt: string
}

/** O livro dos lotes conferidos (no ensaio e no operador, arquivos; no teste, memória). */
export interface HostingRuleMigrationLedger {
  read(planSha256: string, batch: number): Promise<HostingRuleMigrationReceipt | null>
  write(receipt: HostingRuleMigrationReceipt): Promise<void>
  /** Voltar atrás um lote: tira o recibo. `false` se não havia. */
  discard(planSha256: string, batch: number): Promise<boolean>
  list(planSha256: string): Promise<HostingRuleMigrationReceipt[]>
}

/** Relê agora os jogos pedidos, com a mesma conta da prévia. Jogo que sumiu não volta na lista. */
export type HostingRuleRevalidation = (
  keys: readonly PublicationKey[],
) => Promise<readonly PreviewEntry[]>

export type ApplyBatchResult =
  | { applied: true; alreadyApplied: boolean; receipt: HostingRuleMigrationReceipt }
  | { applied: false; code: 'PLAN_INVALID' | 'BATCH_UNKNOWN' }
  | { applied: false; code: 'PLAN_STALE'; changed: PublicationKey[] }

export function migrationClass(entry: PreviewEntry): MigrationClass {
  if (entry.state === 'fora-do-mural') return 'fora-do-mural'
  if (entry.ownership === 'unresolved') return 'orfao'
  if (entry.state === 'ambiguo') return 'ambiguo'
  return 'fonte-conhecida'
}

/** A impressão digital do que a prévia viu de um jogo (sem o horário da prévia). */
export function entryFingerprint(entry: PreviewEntry): Promise<string> {
  return sha256Hex(
    canonicalJson({
      playId: entry.playId,
      audience: entry.audience,
      muralStatus: entry.muralStatus,
      authorId: entry.authorId,
      accountId: entry.accountId,
      ownership: entry.ownership,
      state: entry.state,
      rightsEnd: entry.rightsEnd,
      singlePlayerEnd: entry.singlePlayerEnd,
      sources: entry.sources,
    }),
  )
}

const keyOf = (entry: PublicationKey) => `${entry.audience}:${entry.playId}`

function planBody(plan: HostingRuleMigrationPlan) {
  const { sha256: _sha256, ...body } = plan
  return body
}

/** O plano, em lotes, a partir da prévia. Mesma prévia e mesmo tamanho de lote, mesmo hash. */
export async function planHostingRuleMigration(
  preview: HostingRulePreview,
  options: { batchSize: number },
): Promise<HostingRuleMigrationPlan> {
  if (!Number.isInteger(options.batchSize) || options.batchSize < 1 || options.batchSize > 500)
    throw new Error('O lote tem de 1 a 500 jogos.')
  const entries: PlannedEntry[] = []
  for (const account of preview.accounts)
    for (const entry of account.entries)
      entries.push({
        playId: entry.playId,
        audience: entry.audience,
        state: entry.state,
        class: migrationClass(entry),
        fingerprint: await entryFingerprint(entry),
      })
  const classes: Record<MigrationClass, number> = {
    'fonte-conhecida': 0,
    orfao: 0,
    ambiguo: 0,
    'fora-do-mural': 0,
  }
  for (const entry of entries) classes[entry.class]++
  const batches: HostingRuleMigrationPlan['batches'] = []
  for (let start = 0; start < entries.length; start += options.batchSize)
    batches.push({
      index: batches.length,
      entries: entries.slice(start, start + options.batchSize),
    })
  const body = {
    version: HOSTING_RULE_MIGRATION_VERSION,
    kind: 'regra-de-hospedagem' as const,
    createdAt: preview.generatedAt,
    previewSha256: preview.sha256,
    batchSize: options.batchSize,
    totals: preview.totals,
    classes,
    batches,
  }
  return { ...body, sha256: await sha256Hex(canonicalJson(body)) }
}

/** O plano é o que diz ser (o hash bate com o corpo)? */
export async function verifyHostingRuleMigrationPlan(
  plan: HostingRuleMigrationPlan,
): Promise<boolean> {
  return (
    plan.version === HOSTING_RULE_MIGRATION_VERSION &&
    /^[a-f0-9]{64}$/.test(plan.sha256) &&
    (await sha256Hex(canonicalJson(planBody(plan)))) === plan.sha256
  )
}

/**
 * Confere um lote: relê agora os jogos dele e compara com o plano. Igual: grava (ou renova o
 * horário de) o recibo. Diferente em qualquer jogo: `PLAN_STALE`, sem recibo novo, e o recibo
 * antigo do lote deixa de valer (é tirado), porque o retrato aprovado não é mais verdade.
 */
export async function applyHostingRuleMigrationBatch(input: {
  plan: HostingRuleMigrationPlan
  batch: number
  revalidate: HostingRuleRevalidation
  ledger: HostingRuleMigrationLedger
  now: Date
}): Promise<ApplyBatchResult> {
  const { plan, ledger } = input
  if (!(await verifyHostingRuleMigrationPlan(plan))) return { applied: false, code: 'PLAN_INVALID' }
  const batch = plan.batches.find((b) => b.index === input.batch)
  if (!batch) return { applied: false, code: 'BATCH_UNKNOWN' }
  const fresh = await input.revalidate(
    batch.entries.map(({ playId, audience }) => ({ playId, audience })),
  )
  const freshByKey = new Map<string, PreviewEntry>()
  for (const entry of fresh) freshByKey.set(keyOf(entry), entry)
  const changed: PublicationKey[] = []
  for (const planned of batch.entries) {
    const now = freshByKey.get(keyOf(planned))
    if (!now || (await entryFingerprint(now)) !== planned.fingerprint)
      changed.push({ playId: planned.playId, audience: planned.audience })
  }
  if (changed.length) {
    await ledger.discard(plan.sha256, batch.index)
    return { applied: false, code: 'PLAN_STALE', changed }
  }
  const entries = batch.entries.map(({ playId, audience, fingerprint }) => ({
    playId,
    audience,
    fingerprint,
  }))
  const sha256 = await sha256Hex(
    canonicalJson({ planSha256: plan.sha256, batch: batch.index, entries }),
  )
  const checkedAt = input.now.toISOString()
  const previous = await ledger.read(plan.sha256, batch.index)
  if (previous && previous.sha256 === sha256) {
    const receipt = { ...previous, lastCheckedAt: checkedAt }
    await ledger.write(receipt)
    return { applied: true, alreadyApplied: true, receipt }
  }
  const receipt: HostingRuleMigrationReceipt = {
    version: HOSTING_RULE_MIGRATION_VERSION,
    planSha256: plan.sha256,
    batch: batch.index,
    entries,
    sha256,
    firstCheckedAt: checkedAt,
    lastCheckedAt: checkedAt,
  }
  await ledger.write(receipt)
  return { applied: true, alreadyApplied: false, receipt }
}

/**
 * A virada (`observed` → `enforced`) só está liberada com TODOS os lotes do MESMO plano conferidos
 * há menos de `maxAgeMs` (padrão: uma hora).
 */
export function hostingRuleActivationReadiness(
  plan: HostingRuleMigrationPlan,
  receipts: readonly HostingRuleMigrationReceipt[],
  now: Date,
  maxAgeMs = HOSTING_RULE_RECEIPT_MAX_AGE_MS,
): { ready: boolean; missing: number[]; expired: number[] } {
  const byBatch = new Map(
    receipts.filter((r) => r.planSha256 === plan.sha256).map((r) => [r.batch, r]),
  )
  const missing: number[] = []
  const expired: number[] = []
  for (const batch of plan.batches) {
    const receipt = byBatch.get(batch.index)
    if (!receipt) missing.push(batch.index)
    else if (now.getTime() - Date.parse(receipt.lastCheckedAt) > maxAgeMs) expired.push(batch.index)
  }
  return { ready: missing.length === 0 && expired.length === 0, missing, expired }
}

/** A releitura pela MESMA conta da prévia (a `HostedPlayService` com a regra ligada). */
export function previewRevalidation(
  deps: Omit<Parameters<typeof previewHostingRule>[0], 'publications'> & {
    /** Os posts de agora no Mural destes jogos (um post apagado não volta). */
    publications(keys: readonly PublicationKey[]): Promise<readonly PreviewPublication[]>
  },
): HostingRuleRevalidation {
  return async (keys) => {
    const { publications, ...rest } = deps
    const preview = await previewHostingRule({ ...rest, publications: await publications(keys) })
    return preview.accounts.flatMap((account) => account.entries)
  }
}

export function memoryHostingRuleMigrationLedger(): HostingRuleMigrationLedger {
  const receipts = new Map<string, HostingRuleMigrationReceipt>()
  const key = (plan: string, batch: number) => `${plan}:${batch}`
  return {
    async read(plan, batch) {
      const found = receipts.get(key(plan, batch))
      return found ? structuredClone(found) : null
    },
    async write(receipt) {
      receipts.set(key(receipt.planSha256, receipt.batch), structuredClone(receipt))
    },
    async discard(plan, batch) {
      return receipts.delete(key(plan, batch))
    },
    async list(plan) {
      return [...receipts.values()]
        .filter((r) => r.planSha256 === plan)
        .sort((a, b) => a.batch - b.batch)
        .map((r) => structuredClone(r))
    },
  }
}

const CLASS_LABEL: Record<MigrationClass, string> = {
  'fonte-conhecida': 'Fonte conhecida',
  orfao: 'Órfão (dono não comprovado)',
  ambiguo: 'Ambíguo (sem fonte)',
  'fora-do-mural': 'Fora do Mural',
}

/** O plano em Markdown, para a dona aprovar pelo hash. Só totais e identificadores de jogo. */
export function hostingRuleMigrationPlanMarkdown(plan: HostingRuleMigrationPlan): string {
  const lines = [
    '# Plano da virada da regra de hospedagem (jogos individuais do Mural)',
    '',
    `Plano \`${plan.sha256}\`, da prévia \`${plan.previewSha256}\` de ${plan.createdAt}.`,
    `${plan.batches.length} lotes de até ${plan.batchSize} jogos. Nada é escrito nem apagado no banco.`,
    '',
    '| Classe | Jogos |',
    '| --- | --- |',
    ...(Object.keys(CLASS_LABEL) as MigrationClass[]).map(
      (name) => `| ${CLASS_LABEL[name]} | ${plan.classes[name]} |`,
    ),
    '',
    '| Estado com a regra ligada | Jogos |',
    '| --- | --- |',
    ...(Object.keys(plan.totals) as PreviewState[]).map(
      (state) => `| ${state} | ${plan.totals[state]} |`,
    ),
    '',
  ]
  return lines.join('\n')
}
