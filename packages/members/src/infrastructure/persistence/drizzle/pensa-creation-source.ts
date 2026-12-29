import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type * as P from '@sistemazero/core/pensa'
import { and, eq, isNull, sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import {
  type CreationTool,
  creationPartStorageKey,
  creationStorageKey,
} from '../../../domain/creations/creation'
import { CreationSourceMigratingError } from '../../../domain/creations/creation.errors'
import {
  CreationHistoryConflictError,
  CreationHistoryUnavailableError,
  type CreationSourceState,
  CreationSourceStateSchema,
} from '../../../domain/creations/creation-history'
import type { CreationSourceMode } from '../../../domain/ports/creation-source-mode.port'
import { canonicalPensaGameKey, canonicalPensaPartKey } from './canonical-pensa-game-writer'
import type { CreationHistoryTransaction } from './creation-history-context'
import { assertCreationSourceActivation } from './creation-source-gate'
import type { Database } from './db'
import { creationSourceControls, creations, learningCreations } from './schema'

/**
 * Virada, lote V6b: o ÚNICO leitor do modo da fonte das criações no Pensa.
 *
 * - `snapshot` (leituras: carregar o projeto, o contexto da equipe): a linha de controle da
 *   fotografia, sem trava. Sem a linha, ou com ela inválida, fica o V1, como em
 *   `subjectCreationReadSelection` (o leitor de hoje não dependia dela).
 * - `share` (a cópia, a restauração, as missões e as artes): a mesma trava compartilhada e a mesma
 *   linha de controle `FOR SHARE` do gatilho 0219 e dos gravadores canônicos
 *   (`assertCanonicalCreationSource`). O freeze, a ativação e a volta esperam esta transação.
 *
 * Em `canonical`, os dois acessos conferem o registro da ativação com a mesma função da régua dos
 * transportes (`assertCreationSourceActivation`, lote V7a): o V2 íntegro pelo leitor versionado e o
 * estado prometido igual ao da linha de controle; senão, `CreationHistoryConflictError`. Em
 * `legacy` e `frozen` nada muda: nenhum registro é lido. Na fotografia, como na régua desde a
 * revisão da V7a: um conflito relê a linha de controle uma vez; igual, o conflito fica; mudou, vale
 * o estado novo (`legacy` e `frozen` são o V1; `canonical` confere de novo).
 */
export async function readPensaCreationSourceMode(
  tx: CreationHistoryTransaction,
  access: 'snapshot' | 'share',
): Promise<CreationSourceMode> {
  if (access === 'share') {
    await tx.execute(
      sql`select pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0))`,
    )
    const state = await readPensaSourceControl(tx, 'share')
    if (state === 'missing') throw new CreationHistoryUnavailableError()
    if (state === 'invalid') throw new CreationHistoryConflictError()
    if (state.mode === 'canonical') await assertCreationSourceActivation(tx, noBudget, state)
    return state.mode
  }
  const state = await readPensaSourceControl(tx, 'snapshot')
  if (state === 'missing' || state === 'invalid') return 'legacy'
  if (state.mode !== 'canonical') return state.mode
  try {
    await assertCreationSourceActivation(tx, noBudget, state)
    return 'canonical'
  } catch (error) {
    if (!(error instanceof CreationHistoryConflictError)) throw error
    const again = await readPensaSourceControl(tx, 'snapshot')
    if (again === 'missing' || again === 'invalid') return 'legacy'
    if (
      again.mode === state.mode &&
      again.version === state.version &&
      again.operationId === state.operationId
    )
      throw error
    if (again.mode !== 'canonical') return again.mode
    await assertCreationSourceActivation(tx, noBudget, again)
    return 'canonical'
  }
}

const noBudget = async () => {}

/** A linha de controle (o estado validado), ou por que ela não vale. */
async function readPensaSourceControl(
  tx: CreationHistoryTransaction,
  access: 'snapshot' | 'share',
): Promise<CreationSourceState | 'missing' | 'invalid'> {
  const query = tx
    .select({
      mode: creationSourceControls.mode,
      version: creationSourceControls.version,
      operationId: creationSourceControls.operationId,
    })
    .from(creationSourceControls)
    .where(eq(creationSourceControls.id, 'creations'))
    .limit(1)
  const [row] = access === 'share' ? await query.for('share') : await query
  if (!row) return 'missing'
  const state = CreationSourceStateSchema.safeParse(row)
  return state.success ? state.data : 'invalid'
}

/**
 * Lote V6b: quem grava confere o modo de novo sob a trava. Se a fotografia (a carga do projeto, no
 * começo da transação) leu outro modo, a fonte mudou no meio do pedido: o 503 da pausa, com o
 * `retry-after`; o cliente repete o mesmo pedido.
 */
export async function lockPensaCreationSource(
  tx: CreationHistoryTransaction,
  snapshot: CreationSourceMode,
): Promise<CreationSourceMode> {
  const mode = await readPensaCreationSourceMode(tx, 'share')
  if (mode !== snapshot) throw new CreationSourceMigratingError()
  return mode
}

/**
 * O armazenamento que o Pensa lê e grava para o jogo e as artes: a mesma regra de
 * `subjectCreationReadSelection` para a família e o adulto (o V1 em `legacy` e `frozen`; o canônico
 * em `canonical`). O Pensa não tem perfil da escola.
 */
export type PensaCreationStore =
  | { readonly kind: 'legacy'; readonly table: typeof creations }
  | { readonly kind: 'canonical'; readonly table: typeof learningCreations }

const LEGACY_STORE: PensaCreationStore = { kind: 'legacy', table: creations }
const CANONICAL_STORE: PensaCreationStore = { kind: 'canonical', table: learningCreations }

export function pensaCreationStore(mode: CreationSourceMode): PensaCreationStore {
  return mode === 'canonical' ? CANONICAL_STORE : LEGACY_STORE
}

/** O sujeito canônico de quem grava: o perfil (com a conta dele no Pensa) ou a conta adulta. */
export function pensaCreationIdentity(actor: {
  profileId: string
  accountId: string
  audience?: P.PensaActor['audience']
}): LearningStorageIdentity {
  return actor.audience === 'adult'
    ? { kind: 'adult_account', accountId: actor.accountId }
    : {
        kind: 'learner_profile',
        profileId: actor.profileId,
        creatorAccountSnapshotId: actor.accountId,
      }
}

/**
 * Os endereços do jogo (o arquivo principal e as partes) no armazenamento da fonte. No V1, com o
 * público (lote V6b, correção): antes, a cópia e a restauração do adulto montavam
 * `creations/<conta>/...` em vez de `creations/adult/<conta>/...`. No canônico, as funções fixas
 * do core.
 */
export function pensaGameObjectKeys(
  store: PensaCreationStore,
  actor: { profileId: string; accountId: string; audience?: P.PensaActor['audience'] },
  itemId: string,
) {
  const audience = actor.audience === 'adult' ? 'adult' : 'kids',
    identity = pensaCreationIdentity(actor)
  return {
    main: (revision: number) =>
      store.kind === 'canonical'
        ? canonicalPensaGameKey(identity, itemId, revision)
        : creationStorageKey(actor.profileId, 'studio', itemId, revision, audience),
    part: (hash: string, rev: number) =>
      store.kind === 'canonical'
        ? canonicalPensaPartKey(identity, itemId, { hash, rev })
        : creationPartStorageKey(actor.profileId, 'studio', itemId, hash, rev, audience),
  }
}

/**
 * Lote V6b: o que vai para a limpeza do Pensa (`pensa_deletion_jobs`). Um destino canônico nunca
 * vai: a reserva já o registrou para a retirada canônica, que confere as referências vivas antes de
 * apagar. O V1 e a pasta do Pensa seguem como antes.
 */
export function pensaDeletionPrefixes(destinations: readonly string[]): string[] {
  return destinations.filter((key) => !key.startsWith('subject-creations/'))
}

export interface PensaCreationOwner {
  userId: string
  audience: CourseAudience
  /** V1: `account_id`; canônico: `creator_account_snapshot_id` (no adulto, a própria conta). */
  accountId?: string
  /**
   * A conferência das artes da restauração nunca filtrou o público no V1. No canônico o tipo do
   * sujeito sempre filtra (a CHECK amarra o tipo ao público).
   */
  anyLegacyAudience?: true
}

/** Uma criação viva do dono, na mesma ordem das condições de antes no V1. */
export function pensaCreationWhere(
  store: PensaCreationStore,
  owner: PensaCreationOwner,
  item: { tool: CreationTool; itemId: string },
) {
  const table = store.table
  return and(
    store.kind === 'canonical'
      ? eq(
          store.table.subjectKind,
          owner.audience === 'adult' ? 'adult_account' : 'learner_profile',
        )
      : undefined,
    eq(table.userId, owner.userId),
    store.kind === 'legacy' && owner.anyLegacyAudience
      ? undefined
      : eq(table.audience, owner.audience),
    owner.accountId === undefined ? undefined : eq(table.accountId, owner.accountId),
    eq(table.tool, item.tool),
    eq(table.itemId, item.itemId),
    isNull(table.deletedAt),
  )
}

/** A linha inteira, com a conta da origem anulável (o canônico guarda o criador). */
export type PensaCreationRow = Omit<typeof creations.$inferSelect, 'accountId'> & {
  accountId: string | null
}

export async function selectPensaCreation(
  tx: Pick<Database, 'select'>,
  store: PensaCreationStore,
  owner: PensaCreationOwner,
  item: { tool: CreationTool; itemId: string },
  lock: 'update' | null,
): Promise<PensaCreationRow | undefined> {
  const query = tx
    .select()
    .from(store.table)
    .where(pensaCreationWhere(store, owner, item))
    .limit(1)
  const [row] = lock ? await query.for('update') : await query
  return row
}
