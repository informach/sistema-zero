import {
  type LearnerRemovalPeerReceipt,
  type LearnerRemovalPeerRequest,
  LearnerRemovalPeerRequestSchema,
  learnerRemovalPeerReceiptHash,
} from '@sistemazero/core/account-removal/learner'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, type SQL, sql } from 'drizzle-orm'
import {
  LearnerRemovalPeerConflictError,
  LearnerRemovalPurposeUnavailableError,
} from '../../../domain/account-removal/learner-removal'
import type { Database } from './db'
import {
  attachmentObjectCleanups,
  learnerAttachmentCleanups,
  learnerRemovalPeerReceipts,
} from './learner-removal-peer.schema'
import { retirePendingStudioReservations } from './retire-studio-reservations'
import {
  appeals,
  attachments,
  comments,
  generalContentSubjects,
  generalModerationDecisions,
  generalModerationSeen,
  learningPublicationSubjects,
  moderationActions,
  moderationSeen,
  mutesBans,
  profileMergeReceipts,
  reactions,
  readState,
  reports,
  schoolWallPosts,
  studioArtifactCleanups,
  studioPublicationEvents,
  studioPublicationReservations,
  studioReservationCleanups,
  threads,
  wallParticipants,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/**
 * A versão da regra do que este par apaga. Mudou a lista, muda a versão (v2: o livro da junção do
 * perfil da escola, lote M).
 */
export const HUB_LEARNER_POLICY = 'hub-learner-v2'

const ids = (column: SQL | object, values: readonly string[]) =>
  values.length
    ? sql`${column} in (${sql.join(
        values.map((value) => sql`${value}::uuid`),
        sql`, `,
      )})`
    : sql`false`

async function count(tx: Tx, query: SQL) {
  const [row] = await tx.execute<{ count: number }>(
    sql`with changed as(${query}) select count(*)::int as count from changed`,
  )
  return row?.count ?? 0
}
async function scalar(tx: Tx, query: SQL) {
  const [row] = await tx.execute<{ count: number }>(query)
  return Number(row?.count ?? 0)
}

/**
 * Par Hub da exclusão definitiva do perfil da criança (lote 6). Some tudo o que a criança
 * produziu: jogos publicados (com os comentários de quem comentou neles), comentários, reações,
 * leituras, silenciamentos, recursos, envios ao mural da escola e anexos (o prefixo do R2 vai para
 * a fila). Guardado por obrigação, sem o conteúdo (decisão de 06/12/2026): denúncias e decisões de
 * moderação (evidência, P1-14), contadas em `held`.
 *
 * Perfil-padrão legado de UUID igual ao da conta: o conteúdo SEM vínculo pode ser do adulto; nesse
 * caso só sai o que tem vínculo da criança, e o resto vai para `retained` (revisão da equipe).
 */
export class DrizzleLearnerRemovalPeerRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async purge(
    input: LearnerRemovalPeerRequest,
    window: { validUntil: number; assertCurrent: () => number; requestedBy: string },
  ): Promise<LearnerRemovalPeerReceipt> {
    const command = LearnerRemovalPeerRequestSchema.parse(input)
    if (command.namespace !== 'hub') throw new LearnerRemovalPeerConflictError()
    const P = command.target.profileId,
      requestHash = sha256Hex(
        JSON.stringify({ purpose: 'learner_removal_peer_request_v1', command }),
      )
    return this.db.transaction(async (tx) => {
      const budget = async () => {
        const remaining = window.validUntil - window.assertCurrent()
        if (remaining <= 0) throw new LearnerRemovalPurposeUnavailableError()
        await tx.execute(
          sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
        )
      }
      await budget()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`learner-removal-peer:${command.operationId}`},0))`,
      )
      await budget()
      const [replay] = await tx
        .select()
        .from(learnerRemovalPeerReceipts)
        .where(eq(learnerRemovalPeerReceipts.operationId, command.operationId))
      if (replay) {
        if (replay.requestHash !== requestHash || replay.profileId !== P)
          throw new LearnerRemovalPeerConflictError()
        return replay.receipt
      }
      // O mesmo protocolo dos escritores: o sujeito antes do conteúdo.
      await budget()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`hub-learning-subject:learner_profile:${P}`},0))`,
      )
      await budget()
      const collision =
        P === window.requestedBy ||
        (await scalar(
          tx,
          sql`select (select count(*) from ${generalContentSubjects} where subject_kind='adult_account' and subject_id=${P}::uuid) + (select count(*) from ${learningPublicationSubjects} where subject_kind='adult_account' and subject_id=${P}::uuid) as count`,
        )) > 0
      const bound = (kind: string) =>
        sql`(id in (select target_id from ${generalContentSubjects} where target_kind=${kind} and subject_kind='learner_profile' and subject_id=${P}::uuid) or id in (select target_id from ${learningPublicationSubjects} where target_kind=${kind} and subject_kind='learner_profile' and subject_id=${P}::uuid))`
      const foreign = (kind: string) =>
        sql`(exists (select 1 from ${generalContentSubjects} g where g.target_kind=${kind} and g.target_id=id and not (g.subject_kind='learner_profile' and g.subject_id=${P}::uuid)) or exists (select 1 from ${learningPublicationSubjects} l where l.target_kind=${kind} and l.target_id=id and not (l.subject_kind='learner_profile' and l.subject_id=${P}::uuid)))`
      const mine = (kind: string) =>
        collision
          ? bound(kind)
          : sql`(${bound(kind)} or (author_id=${P}::uuid and not ${foreign(kind)}))`

      await budget()
      const T = (
        await tx.execute<{ id: string }>(
          sql`select id from ${threads} where ${mine('thread')} order by id for update`,
        )
      ).map((row) => row.id)
      await budget()
      const C = (
        await tx.execute<{ id: string }>(
          sql`select id from ${comments} where ${mine('comment')} order by id for update`,
        )
      ).map((row) => row.id)
      await budget()
      const onMine = (
        await tx.execute<{ id: string }>(
          sql`select id from ${comments} where ${ids(sql`thread_id`, T)}`,
        )
      ).map((row) => row.id)
      const Call = [...new Set([...C, ...onMine])]

      const deleted: Record<string, number> = {},
        queued: Record<string, number> = {},
        retained: Record<string, number> = {},
        held: Record<string, number> = {}
      const now = this.clock()

      // Os arquivos dos jogos publicados (snapshot jogável e capa) vão para a fila de sempre.
      await budget()
      queued.studio_artifacts = await count(
        tx,
        sql`insert into ${studioArtifactCleanups} (thread_id, author_id, play_id, cover_url, audience, next_attempt_at)
          select t.id, t.author_id, t.play_id, t.cover_image_url, s.audience, ${now.toISOString()}::timestamptz
          from hub.threads t join hub.channels c on c.id=t.channel_id join hub.spaces s on s.id=c.space_id
          where ${ids(sql`t.id`, T)} and t.is_showcase and t.play_id is not null
          on conflict (thread_id) do nothing returning 1`,
      )
      if (!collision) {
        await budget()
        await tx.execute(
          sql`update ${studioPublicationReservations} set phase='retired', updated_at=${now.toISOString()}::timestamptz where author_id=${P}::uuid and phase='finalized'`,
        )
        await budget()
        const before = await scalar(
          tx,
          sql`select count(*) as count from ${studioReservationCleanups} where author_id=${P}::uuid`,
        )
        await retirePendingStudioReservations(tx, P, [P], now)
        queued.studio_reservations =
          (await scalar(
            tx,
            sql`select count(*) as count from ${studioReservationCleanups} where author_id=${P}::uuid`,
          )) - before
      }

      // Evidência guardada, sem o conteúdo.
      await budget()
      held.reports = await scalar(
        tx,
        sql`select count(*) as count from ${reports} where reporter_id=${P}::uuid or ${ids(sql`target_id`, [...T, ...Call])}`,
      )
      held.moderation_decisions = await scalar(
        tx,
        sql`select count(*) as count from ${generalModerationDecisions} where (subject->>'subjectKind'='learner_profile' and subject->>'subjectId'=${P}) or ${ids(sql`target_id`, [...T, ...Call])}`,
      )
      held.moderation_actions = await scalar(
        tx,
        sql`select count(*) as count from ${moderationActions} where target_user_id=${P}::uuid or ${ids(sql`target_id`, [...T, ...Call])}`,
      )

      const ownInteraction = collision
        ? sql`(user_id=${P}::uuid and subject_kind='learner_profile')`
        : sql`(user_id=${P}::uuid and (subject_kind='learner_profile' or subject_kind is null))`
      await budget()
      deleted.reactions = await count(
        tx,
        sql`delete from ${reactions} where ${ownInteraction} or (target_type='thread' and ${ids(sql`target_id`, T)}) or (target_type='comment' and ${ids(sql`target_id`, Call)}) returning 1`,
      )
      await budget()
      deleted.read_state = await count(
        tx,
        sql`delete from ${readState} where ${ownInteraction} returning 1`,
      )
      await budget()
      deleted.mutes_bans = await count(
        tx,
        sql`delete from ${mutesBans} where ${ownInteraction} returning 1`,
      )
      await budget()
      deleted.general_moderation_seen = await count(
        tx,
        sql`delete from ${generalModerationSeen} where subject_kind='learner_profile' and subject_id=${P}::uuid returning 1`,
      )
      if (!collision) {
        await budget()
        deleted.moderation_seen = await count(
          tx,
          sql`delete from ${moderationSeen} where user_id=${P}::uuid returning 1`,
        )
      }
      await budget()
      deleted.appeals = await count(
        tx,
        sql`delete from ${appeals} where ${collision ? bound('appeal') : sql`author_id=${P}::uuid`} or (target_type='thread' and ${ids(sql`target_id`, T)}) or (target_type='comment' and ${ids(sql`target_id`, Call)}) returning 1`,
      )
      await budget()
      deleted.studio_publication_events = await count(
        tx,
        sql`delete from ${studioPublicationEvents} where ${ids(sql`thread_id`, T)} returning 1`,
      )
      // Os comentários da criança em jogos de outros: o contador do jogo acompanha.
      const elsewhere = C.filter((id) => !onMine.includes(id))
      await budget()
      await tx.execute(
        sql`update hub.threads t set comment_count = greatest(t.comment_count - x.n, 0) from (select thread_id, count(*)::int n from ${comments} where ${ids(sql`id`, elsewhere)} and status='visible' group by 1) x where t.id = x.thread_id`,
      )
      await budget()
      deleted.comments = await count(
        tx,
        sql`delete from ${comments} where ${ids(sql`id`, elsewhere)} returning 1`,
      )
      // Os anexos de OUTRAS pessoas nos jogos e comentários dela caem em cascata no banco; o arquivo
      // no R2 vai para a fila pela chave exata (o da criança sai pelo prefixo dela).
      await budget()
      queued.other_attachments = await count(
        tx,
        sql`insert into ${attachmentObjectCleanups} (storage_key, created_at, next_attempt_at)
          select substring(storage_ref from 7), ${now.toISOString()}::timestamptz, ${now.toISOString()}::timestamptz
          from ${attachments}
          where (${ids(sql`thread_id`, T)} or ${ids(sql`comment_id`, Call)}) and owner_id <> ${P}::uuid
            and substring(storage_ref from 7) ~ '^hub/[0-9a-f-]{36}/[0-9a-f-]{36}[.][a-z0-9]{1,8}$'
          on conflict (storage_key) do nothing returning 1`,
      )
      // Os jogos e posts da criança: comentários, anexos e entregas caem em cascata.
      await budget()
      deleted.cascaded_comments = await count(
        tx,
        sql`select 1 from ${comments} where ${ids(sql`thread_id`, T)}`,
      )
      await budget()
      deleted.threads = await count(
        tx,
        sql`delete from ${threads} where ${ids(sql`id`, T)} returning 1`,
      )
      if (!collision) {
        await budget()
        deleted.attachments = await count(
          tx,
          sql`delete from ${attachments} where owner_id=${P}::uuid returning 1`,
        )
      }
      // Os vínculos: some tudo, menos o da denúncia guardada.
      await budget()
      deleted.general_content_subjects = await count(
        tx,
        sql`delete from ${generalContentSubjects} where target_kind <> 'report' and ((subject_kind='learner_profile' and subject_id=${P}::uuid) or (target_kind='thread' and ${ids(sql`target_id`, T)}) or (target_kind='comment' and ${ids(sql`target_id`, Call)})) returning 1`,
      )
      await budget()
      deleted.learning_publication_subjects = await count(
        tx,
        sql`delete from ${learningPublicationSubjects} where subject_kind='learner_profile' and subject_id=${P}::uuid returning 1`,
      )
      await budget()
      deleted.wall_participants = await count(
        tx,
        sql`delete from ${wallParticipants} where profile_id=${P}::uuid returning 1`,
      )
      await budget()
      deleted.school_wall_posts = await count(
        tx,
        sql`delete from ${schoolWallPosts} where profile_id=${P}::uuid returning 1`,
      )
      // Lote M: o livro da junção do perfil da escola guarda cópias das linhas (S ou F).
      await budget()
      deleted.profile_merge_receipts = await count(
        tx,
        sql`delete from ${profileMergeReceipts} where source_profile_id=${P}::uuid or target_profile_id=${P}::uuid returning 1`,
      )
      if (!collision) {
        await budget()
        queued.attachment_prefix = await count(
          tx,
          sql`insert into ${learnerAttachmentCleanups} (profile_id, prefix, created_at, next_attempt_at) values (${P}::uuid, ${`hub/${P}/`}, ${now.toISOString()}::timestamptz, ${now.toISOString()}::timestamptz) on conflict (profile_id) do nothing returning 1`,
        )
      } else {
        // O que ficou sem vínculo pode ser do adulto de mesmo UUID: a equipe confere.
        await budget()
        retained.ambiguous_threads = await scalar(
          tx,
          sql`select count(*) as count from ${threads} where author_id=${P}::uuid`,
        )
        retained.ambiguous_comments = await scalar(
          tx,
          sql`select count(*) as count from ${comments} where author_id=${P}::uuid`,
        )
        retained.ambiguous_reservations = await scalar(
          tx,
          sql`select count(*) as count from ${studioPublicationReservations} where author_id=${P}::uuid and phase='reserved'`,
        )
      }
      const positive = (counts: Record<string, number>) =>
        Object.fromEntries(Object.entries(counts).filter(([, value]) => value > 0))
      const base = {
        namespace: 'hub' as const,
        operationId: command.operationId,
        target: command.target,
        state: 'peer_purged' as const,
        purposeHash: command.expectedPurposeHash,
        policy: HUB_LEARNER_POLICY,
        completedAt: now.toISOString(),
        deleted: positive(deleted),
        queued: positive(queued),
        retained: positive(retained),
        held: positive(held),
      }
      const receipt: LearnerRemovalPeerReceipt = {
        ...base,
        receiptHash: learnerRemovalPeerReceiptHash(base),
      }
      await budget()
      await tx.insert(learnerRemovalPeerReceipts).values({
        operationId: command.operationId,
        profileId: P,
        requestHash,
        receipt,
        completedAt: now,
      })
      window.assertCurrent()
      return receipt
    })
  }
}
