import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, eq, gte, isNull, lt, sql } from 'drizzle-orm'
import { creationPartStorageKey, creationStorageKey } from '../../../domain/creations/creation'
import { LearnerProfileRemovedError } from '../../../domain/creations/creation.errors'
import { CreationObjectNotPromotableError } from '../../../domain/creations/creation-object-state.errors'
import { LearnerProfileConflictError } from '../../../domain/learning/learner-profile.errors'
import { pensaError } from '../../../domain/pensa/project.errors'
import { isAdultNamespaceClosed } from './adult-namespace-lifecycle'
import { assertCanonicalCreationObjectsPromotable } from './canonical-creation-object-state'
import {
  retireCanonicalCreationReferences,
  trackCanonicalNumberedReservation,
} from './canonical-numbered-objects'
import { canonicalCreationSqlStore } from './creation-sql-store'
import { usageWith } from './creations.repository'
import type { Database } from './db'
import { assertCanonicalCreationProvenance } from './learning-creation-context'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { canonicalLearnerProfiles, learnerProfileErasureFences, learningCreations } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Part = { hash: string; bytes: number; rev: number }

/**
 * Virada, lote V6b: o gravador canônico do jogo do Pensa (a restauração de uma versão guardada).
 *
 * Roda DENTRO da transação do Pensa (`DrizzlePensaCheckpointsRepository.protect`), com as travas
 * dela, nesta ordem: `ai-usage` → o projeto → `creation-quota` → a fonte (compartilhada) → o item
 * (`lockCanonicalPensaGame`) → a linha `FOR UPDATE`. Não acrescenta `members-account` nem
 * `learner-profile`: a purga e a exclusão da criança tomam `members-account` antes de `ai-usage`.
 * As travas novas (a fonte e o item) vêm depois de `creation-quota`, como nos gravadores. O ciclo
 * antigo entre o projeto e `creation-quota` com a exclusão da criança não muda (ver o README).
 *
 * A autoridade é a mesma do V1: o `PensaActor` que o BFF assina (HMAC), mais os fatos do banco
 * conferidos sob `creation-quota` (`assertCanonicalPensaWriter`).
 *
 * Por que não o caminho do store (`CreationSqlStore`/NativeFree), e por isso as DUAS escritas à mão
 * em `learning_creations` abaixo (a reserva e a publicação):
 *  1. No canônico, o Estúdio não tem caminho de revisão sem selo: o commit exige objetos registrados
 *     (`assertCanonicalCreationObjectsPromotable`) e só o selado e o numerado registram. A cópia do
 *     Pensa é sem selo.
 *  2. O escopo do sujeito exige um `LearningCreationContext` do Auth (o ator da sessão, a janela de
 *     2 s e a licença para reservar), que o Pensa não recebe; a licença ainda mudaria o legado.
 *  3. O store abre a própria transação (`withLearningStorageWrite`, que toma `members-account`
 *     primeiro): partiria a restauração atômica (revisão, progresso e jogo) e inverteria as travas.
 * O resto é das funções do store: o registro dos objetos novos, a conferência de promoção, a cota
 * pela seleção canônica e a retirada dos objetos substituídos.
 */

/** O endereço canônico do arquivo principal do jogo numa revisão (as funções fixas do core). */
export function canonicalPensaGameKey(
  identity: LearningStorageIdentity,
  itemId: string,
  revision: number,
): string {
  const owner = learningSubjectCoordinates(identity)
  return canonicalCreationObjectKey(
    identity,
    creationStorageKey(owner.userId, 'studio', itemId, revision, learningAudience(identity.kind)),
  )
}

/** O endereço canônico de uma parte do jogo (o hash e a revisão da cópia dela). */
export function canonicalPensaPartKey(
  identity: LearningStorageIdentity,
  itemId: string,
  part: { hash: string; rev: number },
): string {
  const owner = learningSubjectCoordinates(identity)
  return canonicalCreationObjectKey(
    identity,
    creationPartStorageKey(
      owner.userId,
      'studio',
      itemId,
      part.hash,
      part.rev,
      learningAudience(identity.kind),
    ),
  )
}

/**
 * A revisão da restauração no canônico: acima da reservada, da viva e da pendente. A V4 copia os
 * contadores como estão, então `last_reserved_revision + 1` poderia ser a chave da revisão viva.
 */
export function canonicalPensaNextRevision(row: {
  lastReservedRevision: number
  revision: number
  pendingRevision: number | null
}): number {
  return Math.max(row.lastReservedRevision, row.revision, row.pendingRevision ?? 0) + 1
}

/** O mesmo idioma da reserva nativa: a trava por chave do item, depois da fonte. */
export async function lockCanonicalPensaGame(
  tx: Pick<Database, 'execute'>,
  identity: LearningStorageIdentity,
  itemId: string,
) {
  const owner = learningSubjectCoordinates(identity)
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`creation:${owner.userId}:studio:${itemId}`}, 0))`,
  )
}

/**
 * A autoridade do gravador, sob `creation-quota` (já tomada por quem chama; a cerca da conta
 * também): o adulto com o namespace aberto; a criança com o registro canônico vivo e do mesmo
 * criador, ou, sem registro, sem a cerca da exclusão; e a proveniência canônica do sujeito.
 * Leitura simples (sem trava de linha): a exclusão grava a cerca sob a mesma `creation-quota`.
 */
export async function assertCanonicalPensaWriter(tx: Tx, identity: LearningStorageIdentity) {
  if (identity.kind === 'adult_account') {
    if (await isAdultNamespaceClosed(tx, identity.accountId))
      pensaError('PROJECT_GONE', 'Esta conta não está disponível.')
  } else {
    const [profile] = await tx
      .select({
        deletedAt: canonicalLearnerProfiles.deletedAt,
        creatorAccountSnapshotId: canonicalLearnerProfiles.creatorAccountSnapshotId,
      })
      .from(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, identity.profileId))
      .limit(1)
    if (profile?.deletedAt) throw new LearnerProfileRemovedError()
    if (profile && profile.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId)
      throw new LearnerProfileConflictError()
    if (!profile) {
      const [fence] = await tx
        .select({ profileId: learnerProfileErasureFences.profileId })
        .from(learnerProfileErasureFences)
        .where(eq(learnerProfileErasureFences.profileId, identity.profileId))
        .limit(1)
      if (fence) throw new LearnerProfileRemovedError()
    }
  }
  await assertCanonicalCreationProvenance(tx, identity)
}

const ownRow = (identity: LearningStorageIdentity, creationId: string) => {
  const owner = learningSubjectCoordinates(identity)
  return and(
    eq(learningCreations.id, creationId),
    eq(learningCreations.subjectKind, identity.kind),
    eq(learningCreations.userId, owner.userId),
  )
}

/**
 * `restore_prepare`: registra os objetos da revisão nova antes da cópia (uma cópia que não termina
 * é retirada pelo trabalhador canônico) e guarda a revisão reservada, como o V1.
 */
export async function reserveCanonicalPensaRestore(
  tx: Tx,
  identity: LearningStorageIdentity,
  input: {
    creationId: string
    itemId: string
    revision: number
    parts: readonly Part[]
    at: Date
  },
) {
  await assertCanonicalPensaWriter(tx, identity)
  await trackCanonicalNumberedReservation(
    tx,
    identity,
    {
      tool: 'studio',
      itemId: input.itemId,
      revision: input.revision,
      missingParts: input.parts.map((part) => ({
        hash: part.hash,
        bytes: part.bytes,
        rev: input.revision,
      })),
      at: input.at,
    },
    async () => {},
  )
  // Escrita à mão 1 de 2 (sem função do store para isto; os três motivos estão no topo do
  // arquivo): só o contador monotônico da reserva, como a restauração do V1. Sem `pending_*`: a
  // cópia é do servidor, e o publicar confere os objetos registrados. A condição repete a régua da
  // revisão nova (acima da reservada e da viva).
  const reserved = await tx
    .update(learningCreations)
    .set({ lastReservedRevision: input.revision })
    .where(
      and(
        ownRow(identity, input.creationId),
        lt(learningCreations.lastReservedRevision, input.revision),
        lt(learningCreations.revision, input.revision),
      ),
    )
    .returning({ id: learningCreations.id })
  if (reserved.length !== 1)
    pensaError('REVISION_CONFLICT', 'O jogo mudou. Confira a versão atual.')
}

/**
 * `restore_commit`, antes de gravar: os destinos da operação são exatamente os endereços canônicos
 * da revisão reservada e ainda podem ser promovidos (registrados, sem reclamação de retirada).
 * `false` = a restauração falha como "o projeto mudou durante a cópia" (por exemplo, preparada
 * antes da ativação, com os destinos do V1).
 */
export async function canonicalPensaRestoreReady(
  tx: Tx,
  identity: LearningStorageIdentity,
  input: {
    itemId: string
    revision: number
    parts: readonly { hash: string }[]
    files: readonly { destination: string }[]
  },
): Promise<boolean> {
  const expected = [
    canonicalPensaGameKey(identity, input.itemId, input.revision),
    ...input.parts.map((part) =>
      canonicalPensaPartKey(identity, input.itemId, { hash: part.hash, rev: input.revision }),
    ),
  ]
  if (
    input.files.length !== expected.length ||
    input.files.some((file, index) => file.destination !== expected[index])
  )
    return false
  try {
    await assertCanonicalCreationObjectsPromotable(tx, {
      identity,
      tool: 'studio',
      objectKeys: expected,
      beforeSql: async () => {},
    })
  } catch (error) {
    // A recusa vem do JavaScript, depois de uma consulta que deu certo: a transação segue válida.
    if (error instanceof CreationObjectNotPromotableError) return false
    throw error
  }
  return true
}

/** A cota da restauração pela seleção canônica (a mesma régua do uso nativo). */
export async function canonicalPensaUsedBytes(tx: Tx, identity: LearningStorageIdentity) {
  const owner = learningSubjectCoordinates(identity)
  const usage = await usageWith(
    tx,
    owner.userId,
    learningAudience(identity.kind),
    canonicalCreationSqlStore(identity),
  )
  return usage.totalBytes
}

/**
 * `restore_commit`: publica a revisão restaurada com as mesmas colunas da restauração do V1 e
 * registra a retirada dos objetos da revisão substituída (o principal e as partes que a nova não
 * usa), como o commit nativo.
 */
export async function publishCanonicalPensaRestore(
  tx: Tx,
  identity: LearningStorageIdentity,
  input: {
    current: { id: string; storageRef: string | null; parts: readonly Part[] }
    itemId: string
    /** A revisão viva que a reserva viu (`baseSaveRevision`). */
    baseRevision: number
    revision: number
    storageRef: string
    creation: {
      name: string
      kind: string
      bytes: number
      formatVersion: number
      contentFingerprint: string | null
      parts: readonly Part[]
    }
    at: Date
  },
) {
  await assertCanonicalPensaWriter(tx, identity)
  const parts = input.creation.parts.map((part) => ({ ...part, rev: input.revision }))
  // Escrita à mão 2 de 2 (sem função do store para isto; os três motivos estão no topo do
  // arquivo): as colunas que a restauração do V1 grava, nada além. A condição é a defesa em
  // profundidade da troca: a reserva ainda vale, nada pendente e a revisão viva é a base.
  const published = await tx
    .update(learningCreations)
    .set({
      revision: input.revision,
      storageRef: input.storageRef,
      name: input.creation.name,
      kind: input.creation.kind,
      bytes: input.creation.bytes,
      formatVersion: input.creation.formatVersion,
      contentFingerprint: input.creation.contentFingerprint,
      parts,
      itemUpdatedAt: input.at,
      syncedAt: input.at,
    })
    .where(
      and(
        ownRow(identity, input.current.id),
        gte(learningCreations.lastReservedRevision, input.revision),
        isNull(learningCreations.pendingRevision),
        eq(learningCreations.revision, input.baseRevision),
      ),
    )
    .returning({ id: learningCreations.id })
  if (published.length !== 1)
    pensaError(
      'REVISION_CONFLICT',
      'O projeto mudou durante a cópia. O estado atual foi preservado.',
    )
  await retireCanonicalCreationReferences(
    tx,
    identity,
    {
      tool: 'studio',
      itemId: input.itemId,
      previousStorageRef: input.current.storageRef,
      previousParts: input.current.parts,
      retainedStorageRef: input.storageRef,
      retainedParts: parts,
      at: input.at,
    },
    async () => {},
  )
}
