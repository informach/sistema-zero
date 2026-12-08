import { randomUUID } from 'node:crypto'
import {
  CREATION_OBJECT_RELEASE_GRACE_MS,
  CREATION_STORAGE_TOOLS,
  creationStorageKey,
} from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, asc, eq, inArray, isNull, lt, lte, or, type SQL, sql } from 'drizzle-orm'
import { CreationHistoryUnavailableError } from '../../../domain/creations/creation-history'
import {
  CANONICAL_CREATION_ERASURE_TABLES,
  CREATION_SUBJECT_ERASURE_POLICY,
  type CreationErasureSubject,
  CreationErasureSubjectSchema,
  type CreationErasureTable,
  type CreationSourceMode,
  CreationSubjectErasureConflictError,
  type CreationSubjectErasurePending,
  type CreationSubjectErasureReceipt,
  LEGACY_CREATION_ERASURE_TABLES,
  type ParsedCreationErasureSubject,
} from '../../../domain/creations/creation-subject-erasure'
import { deterministicSourceId } from '../../../domain/gamification/source-id'
import type { CreationCleanupJob } from '../../../domain/ports/creation-cleanup-repository.port'
import { isAdultNamespaceClosed } from './adult-namespace-lifecycle'
import { lockCanonicalSubject } from './canonical-subject-lock'
import {
  creationSubjectErasurePrefixListPattern,
  creationSubjectErasures,
} from './creation-subject-erasure.schema'
import { readLearnerCreationFence } from './creation-subject-fence'
import type { Database } from './db'
import { galleryCopyAttemptPrefix } from './gallery-copy.repository'
import { galleryCopyAttempts, pensaDeletionJobs } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Budget = () => Promise<void>

const T = (table: string) => sql`${sql.identifier('members')}.${sql.identifier(table)}`

/** Sorteado uma vez (lote V7a2): o id da limpeza do jogo do Pensa adulto fora do lugar. */
const MISPLACED_PENSA_JOB_NAMESPACE = 'c4f1e2a9-6b3d-4f8e-9a71-2d5c8b0e3f46'

/**
 * Virada, lote V7a2 (portão 7): o jogo do Pensa do adulto que a restauração antiga gravou fora do
 * lugar (`creations/<conta>/studio/pensa-<projeto>/`, sem o `adult/`) fica fora do prefixo do
 * adulto que o apagamento agenda. A pasta exata de cada um vai para a limpeza do Pensa
 * (`pensa_deletion_jobs`, que apaga os prefixos dados), na transação do apagamento. Só a forma que
 * a importação mapeia: a linha V1 do adulto aponta para lá; com uma linha Kids do mesmo UUID e do
 * mesmo item (o perfil-padrão legado), nada é agendado.
 */
export function misplacedPensaAdultGamePrefix(accountId: string, itemId: string) {
  return `creations/${accountId}/studio/${itemId}/`
}

async function scheduleMisplacedPensaAdultGames(
  tx: Tx,
  accountId: string,
  due: Date,
  now: Date,
  beforeSql: Budget,
) {
  await beforeSql()
  const rows = await tx.execute<{ item: string }>(sql`select distinct a.item_id as item
    from ${T('creations')} a
    where a.user_id=${accountId}::uuid and a.audience='adult' and a.tool='studio'
      and a.item_id ~ '^pensa-[0-9a-f]{32}$'
      and starts_with(a.storage_ref, ${`creations/${accountId}/studio/`}::text || a.item_id || '/')
      and not exists(select 1 from ${T('creations')} k where k.user_id=a.user_id
        and k.audience='kids' and k.tool='studio' and k.item_id=a.item_id)
    order by a.item_id`)
  for (const row of rows) {
    await beforeSql()
    await tx
      .insert(pensaDeletionJobs)
      .values({
        id: deterministicSourceId(MISPLACED_PENSA_JOB_NAMESPACE, `${accountId}:${row.item}`),
        accountId,
        profileId: accountId,
        prefixes: [misplacedPensaAdultGamePrefix(accountId, row.item)],
        notBefore: due,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing()
  }
  return rows.length
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
/** Sondas só para derivar os prefixos das funções de chave existentes (nada é gravado nelas). */
const PROBE_ITEM = 'sz-erasure-probe'
const PROBE_BLOCK = '00000000-0000-4000-8000-000000000000'
const FREE_PROBE_TAIL = `studio/${PROBE_ITEM}/1.json.gz`
const LESSON_PROBE_TAIL = `lesson-studio/${PROBE_BLOCK}/1.json.gz`
/** Teto da lista de prefixos (as cópias exatas da galeria entram uma a uma no caso do UUID igual). */
const MAX_PREFIXES = 4096

function subjectIdOf(subject: ParsedCreationErasureSubject) {
  return subject.kind === 'adult_account' ? subject.accountId : subject.profileId
}
function legacyAudienceOf(subject: ParsedCreationErasureSubject) {
  return subject.kind === 'adult_account' ? ('adult' as const) : ('kids' as const)
}
function stripProbe(key: string, tail: string) {
  if (!key.endsWith(tail)) throw new Error('A régua de endereço das criações mudou.')
  return key.slice(0, -tail.length)
}
/**
 * As chaves canônicas dependem só do tipo e do id do sujeito (o criador e a proveniência não
 * entram no endereço). A sonda usa um criador qualquer só para passar no esquema da identidade.
 */
function probeIdentity(subject: ParsedCreationErasureSubject): LearningStorageIdentity {
  return subject.kind === 'adult_account'
    ? { kind: 'adult_account', accountId: subject.accountId }
    : {
        kind: 'learner_profile',
        profileId: subject.profileId,
        creatorAccountSnapshotId: subject.creatorAccountSnapshotId ?? subject.profileId,
      }
}

/** `creations/<perfil>/` ou `creations/adult/<conta>/`, pela régua das chaves V1. */
export function legacySubjectCreationPrefix(input: CreationErasureSubject): string {
  const subject = CreationErasureSubjectSchema.parse(input)
  return stripProbe(
    creationStorageKey(subjectIdOf(subject), 'studio', PROBE_ITEM, 1, legacyAudienceOf(subject)),
    FREE_PROBE_TAIL,
  )
}

/** `subject-creations/v1/<tipo>/creations/[adult/]<id>/`, por `canonicalCreationObjectKey`. */
export function canonicalSubjectCreationPrefix(input: CreationErasureSubject): string {
  const subject = CreationErasureSubjectSchema.parse(input)
  return stripProbe(
    canonicalCreationObjectKey(
      probeIdentity(subject),
      legacySubjectCreationPrefix(subject) + FREE_PROBE_TAIL,
    ),
    FREE_PROBE_TAIL,
  )
}

/**
 * `subject-lesson-creations/v1/<tipo>/<geração>/creations/[adult/]<id>/`, por
 * `canonicalLessonCreationObjectKey` e a âncora do sujeito (`creation_subject_generations`).
 */
export function canonicalSubjectLessonCreationPrefix(
  input: CreationErasureSubject,
  generation: string,
): string {
  const subject = CreationErasureSubjectSchema.parse(input)
  return stripProbe(
    canonicalLessonCreationObjectKey(
      probeIdentity(subject),
      generation,
      legacySubjectCreationPrefix(subject) + LESSON_PROBE_TAIL,
    ),
    LESSON_PROBE_TAIL,
  )
}

/** O texto do jsonb (`["a", "b"]`), como o CHECK da tabela o lê. */
function jsonbArrayText(values: readonly string[]) {
  return `[${values.map((value) => JSON.stringify(value)).join(', ')}]`
}

/** A mesma régua do CHECK `creation_subject_erasures_prefixes_ck`. */
export function creationSubjectErasurePrefixesValid(
  input: CreationErasureSubject,
  prefixes: readonly string[],
): boolean {
  const subject = CreationErasureSubjectSchema.parse(input)
  if (prefixes.length === 0 || prefixes.length > MAX_PREFIXES) return false
  const text = jsonbArrayText(prefixes)
  if (text.includes('@')) return false
  return new RegExp(creationSubjectErasurePrefixListPattern(subject.kind)).test(
    text.replaceAll(subjectIdOf(subject), '@'),
  )
}

/**
 * Os prefixos que o apagamento agenda. O perfil leva `creations/<perfil>/` inteiro, como a
 * limpeza da conta. No perfil-padrão legado com o UUID de uma conta (`sharedLegacyPrefix`), a mesma
 * pasta tem as cópias de galeria, o Pensa e a voz do adulto: só saem as pastas das ferramentas Kids
 * e as cópias exatas da galeria da criança. O adulto leva `creations/adult/<conta>/` e as cópias
 * exatas dele (que ficam em `creations/<conta>/`). Mais os dois prefixos canônicos.
 */
export function creationSubjectErasurePrefixes(input: {
  subject: CreationErasureSubject
  generation: string | null
  sharedLegacyPrefix: boolean
  galleryCopies: readonly string[]
}): { prefixes: string[]; legacySweep: 'whole_prefix' | 'kids_tools_only' } {
  const subject = CreationErasureSubjectSchema.parse(input.subject)
  const legacy = legacySubjectCreationPrefix(subject)
  const narrowed = subject.kind === 'learner_profile' && input.sharedLegacyPrefix
  const prefixes = new Set<string>([canonicalSubjectCreationPrefix(subject)])
  if (input.generation)
    prefixes.add(canonicalSubjectLessonCreationPrefix(subject, input.generation))
  if (narrowed) for (const tool of CREATION_STORAGE_TOOLS) prefixes.add(`${legacy}${tool}/`)
  else prefixes.add(legacy)
  if (narrowed || subject.kind === 'adult_account')
    for (const copy of input.galleryCopies) prefixes.add(copy)
  const sorted = [...prefixes].sort()
  if (!creationSubjectErasurePrefixesValid(subject, sorted))
    throw new Error('Prefixos do apagamento fora da régua do sujeito.')
  return { prefixes: sorted, legacySweep: narrowed ? 'kids_tools_only' : 'whole_prefix' }
}

/** A lista guardada já é a estreita (pastas das ferramentas Kids no lugar da pasta inteira). */
export function creationSubjectErasureNarrowed(
  input: CreationErasureSubject,
  prefixes: readonly string[],
): boolean {
  const subject = CreationErasureSubjectSchema.parse(input)
  if (subject.kind !== 'learner_profile') return false
  const legacy = legacySubjectCreationPrefix(subject)
  return CREATION_STORAGE_TOOLS.some((tool) => prefixes.includes(`${legacy}${tool}/`))
}

/**
 * A lista guardada mais a nova. Estreitar é para sempre: se esta chamada ou uma anterior viu o
 * UUID de uma conta, a pasta inteira `creations/<id>/` sai da lista (senão o trabalhador ainda
 * apagaria as coisas do adulto) e entram as pastas das ferramentas Kids. Recibo e lista concordam.
 */
export function mergeCreationSubjectErasurePrefixes(
  input: CreationErasureSubject,
  existing: readonly string[],
  plan: { prefixes: readonly string[]; legacySweep: 'whole_prefix' | 'kids_tools_only' },
): { prefixes: string[]; legacySweep: 'whole_prefix' | 'kids_tools_only' } {
  const subject = CreationErasureSubjectSchema.parse(input)
  const narrowed =
    subject.kind === 'learner_profile' &&
    (plan.legacySweep === 'kids_tools_only' || creationSubjectErasureNarrowed(subject, existing))
  const all = new Set([...existing, ...plan.prefixes])
  if (narrowed) {
    const legacy = legacySubjectCreationPrefix(subject)
    all.delete(legacy)
    for (const tool of CREATION_STORAGE_TOOLS) all.add(`${legacy}${tool}/`)
  }
  return { prefixes: [...all].sort(), legacySweep: narrowed ? 'kids_tools_only' : 'whole_prefix' }
}

async function count(tx: Tx, query: SQL) {
  const [row] = await tx.execute<{ count: number }>(
    sql`with changed as(${query}) select count(*)::int as count from changed`,
  )
  return row?.count ?? 0
}

/**
 * O perfil-padrão legado com o UUID de uma conta: a pasta `creations/<id>/` também é do adulto.
 * Conservador: qualquer sinal de conta com este UUID estreita a varredura.
 */
async function sharesAccountUuid(
  tx: Tx,
  subject: Extract<ParsedCreationErasureSubject, { kind: 'learner_profile' }>,
  accountIds: readonly string[],
  beforeSql: Budget,
) {
  const id = subject.profileId
  if (id === subject.creatorAccountSnapshotId || accountIds.some((a) => a.toLowerCase() === id))
    return true
  await beforeSql()
  const [row] = await tx.execute<{ shared: boolean }>(sql`select (
      exists(select 1 from ${T('adult_profiles')} where user_id=${id}::uuid)
      or exists(select 1 from ${T('canonical_learner_profiles')} where creator_account_snapshot_id=${id}::uuid)
      or exists(select 1 from ${T('creation_subject_generations')} where subject_kind='adult_account' and subject_id=${id}::uuid)
      or exists(select 1 from ${T('account_deletion_fences')} where account_id=${id}::uuid)
      or exists(select 1 from ${T('creations')} where user_id=${id}::uuid and audience='adult')
      or exists(select 1 from ${T('creation_inventory_floors')} where account_id=${id}::uuid)
      or exists(select 1 from ${T('studio_sealed_heads')} where account_id=${id}::uuid)
      or exists(select 1 from ${T('gallery_copy_attempts')} where user_id=${id}::uuid and subject_kind='adult_account')
    ) as shared`)
  return row?.shared === true
}

/**
 * Virada, peça 1: apaga TODAS as criações de UM sujeito (`learner_profile` ou `adult_account`) nos
 * dois armazenamentos, dentro da transação de quem chama (o par da exclusão da criança chama na
 * mesma transação, depois de gravar a cerca `canonical_learner_profiles.deleted_at`).
 *
 * - Travas: `members-account:<criador>` → `learner-profile:<id>` → `creation-quota:<id>`
 *   (`lockCanonicalSubject`), depois a fonte das criações em modo compartilhado. Só SQL: nada de
 *   R2 nem RPC aqui dentro. `beforeSql` (o orçamento de quem chama) roda antes de cada comando.
 * - Exige a cerca antes de gravar: perfil com a linha canônica e `deleted_at` (ou, sem linha
 *   canônica, `learner_profile_erasure_fences` e criador nulo); adulto com a cerca da conta ou a
 *   remoção adulta. Sem ela, `CreationSubjectErasureConflictError` e nada muda.
 * - Grava (ou repete) `creation_subject_erasures` ANTES dos DELETEs: as cercas da 0290 e a
 *   intenção do V1 fora do `legacy` (lote V2) só aceitam o DELETE das linhas deste sujeito nesta
 *   transação. A linha também agenda a retirada dos prefixos no R2 (escopo `subject-erasure`, sem
 *   finalizar a conta) depois do prazo das URLs. Quem chama: o par da exclusão da criança, a
 *   remoção adulta e a purga da conta (lote V2).
 * - Canônico (`learning_*`, intenções e filas): apagado em qualquer modo da fonte.
 * - Antigo (V1): apagado em qualquer modo da fonte (lote V2). Em `frozen`/`canonical`, a linha de
 *   `creation_subject_erasures` desta transação é a intenção que o gatilho 0219 (por comando) e o
 *   gatilho por linha da custom `legacy_creation_erasure_guard` aceitam: só as linhas deste
 *   sujeito (público `kids` do perfil, `adult` da conta) passam.
 * - Não apaga as âncoras (`creation_subject_generations`, `subject_domain_origins`,
 *   `creation_profile_origins`), o livro da virada (`creation_source_cut_items`) nem o Pensa.
 * - As cercas curtas do construtor do Estúdio (`*_studio_builder_project_deletions`) ficam até
 *   vencer; o recibo as conta em `kept`.
 * - Repetir é idempotente: a mesma linha e zero linhas na segunda vez. A lista é a união (estreita
 *   para sempre quando aparece o UUID de uma conta); se ela mudou, a versão sobe e a retirada reabre.
 */
export async function eraseCanonicalSubjectCreationsOn(
  tx: Tx,
  input: CreationErasureSubject,
  beforeSql: Budget,
  options: {
    now?: Date
    /** Contas que quem chama conhece (quem pediu, a criadora): o perfil com um desses UUIDs estreita. */
    accountIds?: readonly string[]
  } = {},
): Promise<CreationSubjectErasureReceipt> {
  const subject = CreationErasureSubjectSchema.parse(input)
  const now = options.now ?? new Date()
  if (!Number.isFinite(now.getTime())) throw new Error('Relógio inválido.')
  const id = subjectIdOf(subject),
    kind = subject.kind,
    audience = legacyAudienceOf(subject),
    creator =
      subject.kind === 'adult_account' ? subject.accountId : subject.creatorAccountSnapshotId

  // Sem criador (perfil sem linha canônica, cercado por `learner_profile_erasure_fences`), só
  // `learner-profile` → `creation-quota`: não há conta criadora para travar.
  await lockCanonicalSubject(tx, subject, beforeSql)

  // A cerca, antes de gravar qualquer coisa: sem ela, um escritor ainda salvaria trabalho novo que a
  // varredura levaria 20 minutos depois.
  // - Perfil com linha canônica: `deleted_at` e o mesmo criador da linha.
  // - Perfil sem linha canônica (só legado; a 0273 não aceita a linha sem criador nem origem da
  //   escola): a cerca `learner_profile_erasure_fences` que o par da Família grava antes, e quem
  //   chama passa `creatorAccountSnapshotId: null`.
  // - Adulto: a cerca da conta ou a remoção adulta (`isAdultNamespaceClosed`, a leitura dos
  //   escritores).
  await beforeSql()
  let canonicalProfile = false
  if (subject.kind === 'learner_profile') {
    const fence = await readLearnerCreationFence(tx, id)
    canonicalProfile = fence.canonical !== null
    if (
      fence.canonical
        ? !fence.canonical.fenced || fence.canonical.creator !== creator
        : !fence.erasureFence || creator !== null
    )
      throw new CreationSubjectErasureConflictError()
  } else if (!(await isAdultNamespaceClosed(tx, id)))
    throw new CreationSubjectErasureConflictError()

  // A âncora dá a geração dos endereços da aula. Com linha canônica (ou no adulto), o criador da
  // âncora tem de ser o mesmo. Sem linha canônica, a âncora (fato revisado e imutável) pode ter o
  // criador que a revisão do histórico achou: o apagamento escolhe as linhas e os prefixos só pelo
  // tipo e pelo id, e os escritores desse sujeito também passam pela trava `creation-quota`.
  await beforeSql()
  const [anchor] = await tx.execute<{ creator: string | null; generation: string }>(
    sql`select creator_account_snapshot_id::text as creator, to_char(auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as generation from ${T('creation_subject_generations')} where subject_kind=${kind} and subject_id=${id}::uuid`,
  )
  if (
    anchor &&
    anchor.creator !== creator &&
    (subject.kind === 'adult_account' || canonicalProfile)
  )
    throw new CreationSubjectErasureConflictError()
  const shared =
    subject.kind === 'learner_profile' &&
    (await sharesAccountUuid(tx, subject, options.accountIds ?? [], beforeSql))

  // A fonte das criações: a mesma trava e a mesma leitura do gatilho 0219 (o freeze não passa).
  await beforeSql()
  await tx.execute(
    sql`select pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0))`,
  )
  await beforeSql()
  const [control] = await tx.execute<{ mode: string }>(
    sql`select mode from ${T('creation_source_controls')} where id='creations' for share`,
  )
  const mode = control?.mode
  if (mode !== 'legacy' && mode !== 'frozen' && mode !== 'canonical')
    throw new CreationHistoryUnavailableError()
  const sourceMode: CreationSourceMode = mode

  // O registro durável de uma chamada anterior (estreitar é para sempre; ver o merge abaixo).
  await beforeSql()
  const [existing] = await tx
    .select()
    .from(creationSubjectErasures)
    .where(
      and(eq(creationSubjectErasures.subjectKind, kind), eq(creationSubjectErasures.subjectId, id)),
    )
    .for('update')
  if (existing && existing.creatorAccountSnapshotId !== creator)
    throw new CreationSubjectErasureConflictError()
  const narrow =
    shared || (existing !== undefined && creationSubjectErasureNarrowed(subject, existing.prefixes))

  // As cópias da galeria: a pasta exata de cada tentativa (precisa quando a pasta inteira não sai).
  const exactCopies = narrow || subject.kind === 'adult_account'
  await beforeSql()
  const copies = await tx.execute<{
    generation: string
    block_id: string
    request_id: string | null
  }>(
    sql`select generation::text as generation, block_id::text as block_id, snapshot->>'requestId' as request_id from ${T('gallery_copy_attempts')} where user_id=${id}::uuid and subject_kind=${kind} order by generation`,
  )
  const resolved: string[] = [],
    copyPrefixes: string[] = []
  let unresolved = 0
  for (const copy of copies) {
    if (copy.request_id && UUID.test(copy.request_id)) {
      resolved.push(copy.generation)
      copyPrefixes.push(
        galleryCopyAttemptPrefix({
          userId: id,
          blockId: copy.block_id,
          requestId: copy.request_id,
          generation: copy.generation,
        }),
      )
    } else unresolved += 1
  }
  const plan = creationSubjectErasurePrefixes({
    subject,
    generation: anchor?.generation ?? null,
    sharedLegacyPrefix: narrow,
    galleryCopies: copyPrefixes,
  })

  // O registro durável e a autorização desta transação, antes de qualquer DELETE.
  const merged = mergeCreationSubjectErasurePrefixes(subject, existing?.prefixes ?? [], plan)
  const prefixes = merged.prefixes
  if (prefixes.length > MAX_PREFIXES || !creationSubjectErasurePrefixesValid(subject, prefixes))
    throw new CreationSubjectErasureConflictError()
  const changed =
    !existing ||
    existing.prefixes.length !== prefixes.length ||
    [...existing.prefixes].sort().some((prefix, index) => prefix !== prefixes[index])
  const due = new Date(now.getTime() + CREATION_OBJECT_RELEASE_GRACE_MS)
  const notBefore = existing && (!changed || existing.notBefore > due) ? existing.notBefore : due
  const revision = !existing ? 1 : changed ? existing.revision + 1 : existing.revision
  const erasureId = existing?.id ?? randomUUID()
  await beforeSql()
  if (existing && changed)
    // A lista mudou: nova versão, retirada reaberta e reagendada. O ack de um claim da versão
    // anterior (a lista velha) não confirma mais nada; o próximo claim recebe a lista nova.
    await tx
      .update(creationSubjectErasures)
      .set({
        transactionId: sql`pg_current_xact_id()::text`,
        prefixes,
        revision,
        notBefore,
        lockedAt: null,
        lastError: null,
        completedAt: null,
        updatedAt: now,
      })
      .where(eq(creationSubjectErasures.id, erasureId))
  else if (existing)
    // A mesma lista: só a autorização desta transação. A retirada segue como estava (o sujeito
    // está cercado desde o primeiro apagamento; nada novo chega aos prefixos).
    await tx
      .update(creationSubjectErasures)
      .set({ transactionId: sql`pg_current_xact_id()::text`, updatedAt: now })
      .where(eq(creationSubjectErasures.id, erasureId))
  else
    await tx.insert(creationSubjectErasures).values({
      id: erasureId,
      subjectKind: kind,
      subjectId: id,
      creatorAccountSnapshotId: creator,
      prefixes,
      receipt: {},
      notBefore,
      createdAt: now,
      updatedAt: now,
    })

  const deleted: Partial<Record<CreationErasureTable, number>> = {}
  const pending: CreationSubjectErasurePending[] = []
  const bySubject = sql`subject_kind=${kind} and subject_id=${id}::uuid`
  // Filas e intenções antes das linhas (a FK dos objetos da aula aponta para a intenção).
  for (const table of CANONICAL_CREATION_ERASURE_TABLES) {
    await beforeSql()
    deleted[table] = await count(tx, sql`delete from ${T(table)} where ${bySubject} returning 1`)
  }

  // Lote V7a2: antes de apagar as linhas V1 (elas dizem onde está o jogo fora do lugar).
  if (subject.kind === 'adult_account')
    await scheduleMisplacedPensaAdultGames(tx, id, due, now, beforeSql)

  const legacyWhere = (table: (typeof LEGACY_CREATION_ERASURE_TABLES)[number]) =>
    table === 'creation_subject_bindings'
      ? sql`user_id=${id}::uuid and subject_kind=${kind}`
      : sql`user_id=${id}::uuid and audience=${audience}`
  // O antigo (V1) em qualquer modo da fonte (lote V2): fora do `legacy`, a linha de
  // `creation_subject_erasures` gravada acima é a intenção desta transação, e os gatilhos só
  // deixam passar as linhas deste sujeito. As linhas antes dos pisos e das cabeças (o gatilho do
  // grafo do Pinta lê o piso).
  for (const table of LEGACY_CREATION_ERASURE_TABLES) {
    await beforeSql()
    deleted[table] = await count(
      tx,
      sql`delete from ${T(table)} where ${legacyWhere(table)} returning 1`,
    )
  }

  // As cópias da galeria: todas quando a pasta inteira sai; só as de pasta conhecida no outro caso.
  await beforeSql()
  if (!exactCopies)
    deleted.gallery_copy_attempts = await count(
      tx,
      sql`delete from ${T('gallery_copy_attempts')} where user_id=${id}::uuid and subject_kind=${kind} returning 1`,
    )
  else {
    deleted.gallery_copy_attempts = resolved.length
      ? (
          await tx
            .delete(galleryCopyAttempts)
            .where(
              and(
                eq(galleryCopyAttempts.userId, id),
                eq(galleryCopyAttempts.subjectKind, kind),
                inArray(galleryCopyAttempts.generation, resolved),
              ),
            )
            .returning({ generation: galleryCopyAttempts.generation })
        ).length
      : 0
    if (unresolved)
      pending.push({
        part: 'gallery_copies',
        reason: 'gallery_copy_unresolved',
        counts: { gallery_copy_attempts: unresolved },
      })
  }
  await beforeSql()
  deleted.studio_builder_jobs = await count(
    tx,
    sql`delete from ${T('studio_builder_jobs')} where user_id=${id}::uuid and audience=${audience} returning 1`,
  )
  // As cercas curtas do construtor ficam até vencer (`purgeExpired`): apagá-las deixaria um pedido
  // em voo ressuscitar os trabalhos de um projeto removido. Só contadas.
  const fences =
    subject.kind === 'adult_account'
      ? ('adult_studio_builder_project_deletions' as const)
      : ('studio_builder_project_deletions' as const)
  await beforeSql()
  const [kept] = await tx.execute<{ count: number }>(
    sql`select count(*)::int as count from ${T(fences)} where user_id=${id}::uuid`,
  )

  const receipt: CreationSubjectErasureReceipt = {
    policy: CREATION_SUBJECT_ERASURE_POLICY,
    erasureId,
    subject:
      subject.kind === 'adult_account'
        ? { kind: 'adult_account', accountId: subject.accountId }
        : { kind: 'learner_profile', profileId: subject.profileId },
    sourceMode,
    deleted,
    kept:
      fences === 'adult_studio_builder_project_deletions'
        ? { adult_studio_builder_project_deletions: kept?.count ?? 0 }
        : { studio_builder_project_deletions: kept?.count ?? 0 },
    scheduled: {
      prefixes,
      legacySweep: merged.legacySweep,
      notBefore: notBefore.toISOString(),
      revision,
    },
    pending,
    erasedAt: now.toISOString(),
  }
  await beforeSql()
  await tx
    .update(creationSubjectErasures)
    .set({ receipt, updatedAt: now })
    .where(eq(creationSubjectErasures.id, erasureId))
  return receipt
}

/**
 * A fila da retirada dos prefixos (escopo `subject-erasure` da limpeza do member-shell). O job
 * nunca carrega conta nem perfis: o trabalhador só apaga os prefixos e confirma, sem finalizar.
 * O claim devolve a versão da lista (`revision`) e só ela confirma. Uma repetição do apagamento
 * que muda a lista sobe a versão: o ack do claim velho muda zero linhas e volta `false`, sem erro.
 * Um novo claim depois do prazo NÃO muda a versão: o primeiro trabalhador ainda confirma a mesma
 * lista (apagar é idempotente), e o segundo ack vira um `false` inofensivo.
 */
export class DrizzleCreationSubjectErasureQueue {
  constructor(private readonly db: Database) {}

  claim(now: Date, leaseExpiredBefore: Date): Promise<CreationCleanupJob | null> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(creationSubjectErasures)
        .where(
          and(
            isNull(creationSubjectErasures.completedAt),
            lte(creationSubjectErasures.notBefore, now),
            or(
              isNull(creationSubjectErasures.lockedAt),
              lt(creationSubjectErasures.lockedAt, leaseExpiredBefore),
            ),
          ),
        )
        .orderBy(asc(creationSubjectErasures.notBefore))
        .limit(1)
        .for('update', { skipLocked: true })
      if (!row) return null
      const attempts = row.attempts + 1
      await tx
        .update(creationSubjectErasures)
        .set({ lockedAt: now, attempts, updatedAt: now })
        .where(eq(creationSubjectErasures.id, row.id))
      return {
        id: row.id,
        scope: 'subject-erasure' as const,
        accountId: null,
        userIds: [],
        prefixes: row.prefixes,
        attempts,
        revision: row.revision,
      }
    })
  }

  /** Só a versão que o claim recebeu confirma (a lista que o trabalhador apagou). */
  async complete(id: string, now: Date, revision: number): Promise<boolean> {
    if (!Number.isSafeInteger(revision) || revision < 1) return false
    const rows = await this.db
      .update(creationSubjectErasures)
      .set({ completedAt: now, lockedAt: null, lastError: null, updatedAt: now })
      .where(
        and(
          eq(creationSubjectErasures.id, id),
          eq(creationSubjectErasures.revision, revision),
          isNull(creationSubjectErasures.completedAt),
        ),
      )
      .returning({ id: creationSubjectErasures.id })
    return rows.length === 1
  }

  /**
   * Falhar só solta o arrendamento e reagenda; nunca confirma. Com a versão, só a mesma versão;
   * sem ela (um job que voltou malformado), pelo id, para o erro não sumir com a linha presa.
   */
  async fail(
    id: string,
    error: string,
    now: Date,
    retryAt: Date,
    revision?: number,
  ): Promise<boolean> {
    if (revision !== undefined && (!Number.isSafeInteger(revision) || revision < 1)) return false
    const rows = await this.db
      .update(creationSubjectErasures)
      .set({ lockedAt: null, lastError: error.slice(0, 1000), notBefore: retryAt, updatedAt: now })
      .where(
        and(
          eq(creationSubjectErasures.id, id),
          revision === undefined ? undefined : eq(creationSubjectErasures.revision, revision),
          isNull(creationSubjectErasures.completedAt),
        ),
      )
      .returning({ id: creationSubjectErasures.id })
    return rows.length === 1
  }
}
