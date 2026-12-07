import { type SQL, sql } from 'drizzle-orm'
import type { Database } from './db'
import { retirePendingStudioReservations } from './retire-studio-reservations'
import {
  attachmentObjectCleanups,
  attachments,
  comments,
  generalContentSubjects,
  learningPublicationSubjects,
  reactions,
  studioArtifactCleanups,
  studioPublicationEvents,
  studioPublicationReservations,
  threads,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** O autor removido de um tópico ou comentário que ficou no lugar (decisão de 07/12/2026). */
export const REMOVED_AUTHOR_ID = '00000000-0000-0000-0000-000000000000'
export const REMOVED_CONTENT_TITLE = 'Conteúdo removido'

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

/**
 * O conteúdo do adulto na comunidade (política hub v4, decisão da direção de 07/12/2026). Só o que
 * tem o vínculo persistido do sujeito adulto (a audiência atual e o UUID não classificam):
 * - jogos publicados (vitrine): saem inteiros, com os arquivos na fila de sempre;
 * - tópicos com resposta de outra pessoa: ficam no lugar como "Conteúdo removido", sem texto, sem
 *   capa e sem autor; sem resposta de outros, saem inteiros;
 * - comentários com resposta de outra pessoa: ficam no lugar sem texto e sem autor; os outros saem;
 * - anexos do adulto: saem, e o arquivo no R2 vai para a fila pela chave exata (também os anexos de
 *   outras pessoas que caem em cascata com um tópico apagado);
 * - reservas de publicação: aposentadas, com a limpeza do envio pendente.
 * Os vínculos do que ficou no lugar saem; os do que foi apagado ficam como lápide do namespace.
 */
export async function eraseAdultHubNativeContent(
  tx: Tx,
  accountId: string,
  now: Date,
  assertCurrent: () => void,
) {
  const A = accountId,
    at = now.toISOString()
  const bound = (kind: string) =>
    sql`id in (select target_id from ${generalContentSubjects} where target_kind=${kind} and subject_kind='adult_account' and subject_id=${A}::uuid union select target_id from ${learningPublicationSubjects} where target_kind=${kind} and subject_kind='adult_account' and subject_id=${A}::uuid)`
  const deleted: Record<string, number> = {},
    queued: Record<string, number> = {}

  assertCurrent()
  const owned = await tx.execute<{ id: string; showcase: boolean; replied: boolean }>(
    sql`select t.id, t.is_showcase as showcase, exists(select 1 from ${comments} c where c.thread_id=t.id and c.author_id <> ${A}::uuid) as replied
      from ${threads} t where ${bound('thread')} order by t.id for update`,
  )
  const games = owned.filter((t) => t.showcase).map((t) => t.id)
  const kept = owned.filter((t) => !t.showcase && t.replied).map((t) => t.id)
  const gone = owned.filter((t) => t.showcase || !t.replied).map((t) => t.id)
  assertCurrent()
  const mine = await tx.execute<{ id: string; replied: boolean; thread_id: string }>(
    sql`select c.id, c.thread_id, exists(select 1 from ${comments} r where r.reply_to_id=c.id and r.author_id <> ${A}::uuid) as replied
      from ${comments} c where ${bound('comment')} order by c.id for update`,
  )
  const keptComments = mine.filter((c) => c.replied && !gone.includes(c.thread_id)).map((c) => c.id)
  const goneComments = mine
    .filter((c) => !c.replied && !gone.includes(c.thread_id))
    .map((c) => c.id)

  // Os arquivos dos jogos publicados (snapshot jogável e capa).
  assertCurrent()
  queued.studio_artifacts = await count(
    tx,
    sql`insert into ${studioArtifactCleanups} (thread_id, author_id, play_id, cover_url, audience, next_attempt_at)
      select t.id, t.author_id, t.play_id, t.cover_image_url, s.audience, ${at}::timestamptz
      from hub.threads t join hub.channels c on c.id=t.channel_id join hub.spaces s on s.id=c.space_id
      where ${ids(sql`t.id`, games)} and t.play_id is not null
      on conflict (thread_id) do nothing returning 1`,
  )
  // Os arquivos no R2 pela chave exata: os anexos do adulto e os que caem com um tópico apagado.
  assertCurrent()
  queued.attachments = await count(
    tx,
    sql`insert into ${attachmentObjectCleanups} (storage_key, created_at, next_attempt_at)
      select substring(storage_ref from 7), ${at}::timestamptz, ${at}::timestamptz
      from ${attachments}
      where (${bound('attachment')} or ${ids(sql`thread_id`, gone)} or ${ids(sql`comment_id`, goneComments)}
        or ((${ids(sql`thread_id`, kept)} or ${ids(sql`comment_id`, keptComments)}) and owner_id=${A}::uuid))
        and substring(storage_ref from 7) ~ '^hub/[0-9a-f-]{36}/[0-9a-f-]{36}[.][a-z0-9]{1,8}$'
      on conflict (storage_key) do nothing returning 1`,
  )
  assertCurrent()
  deleted.native_attachments = await count(
    tx,
    sql`delete from ${attachments} where ${bound('attachment')}
      or ((${ids(sql`thread_id`, kept)} or ${ids(sql`comment_id`, keptComments)}) and owner_id=${A}::uuid) returning 1`,
  )
  // Comentários do adulto sem resposta de outros: saem, e o contador do tópico acompanha.
  assertCurrent()
  await tx.execute(
    sql`update hub.threads t set comment_count = greatest(t.comment_count - x.n, 0) from (select thread_id, count(*)::int n from ${comments} where ${ids(sql`id`, goneComments)} and status='visible' group by 1) x where t.id = x.thread_id`,
  )
  assertCurrent()
  deleted.native_comments = await count(
    tx,
    sql`delete from ${comments} where ${ids(sql`id`, goneComments)} returning 1`,
  )
  assertCurrent()
  deleted.native_comments_redacted = await count(
    tx,
    sql`update ${comments} set body='', author_id=${REMOVED_AUTHOR_ID}::uuid, author_account_id=null, author_display_name=null, author_public=false
      where ${ids(sql`id`, keptComments)} returning 1`,
  )
  // As reações de quem reagiu ao que sai (a reação do próprio adulto sai pelo par).
  assertCurrent()
  deleted.reactions_on_removed = await count(
    tx,
    sql`delete from ${reactions} where (target_type='thread' and ${ids(sql`target_id`, gone)}) or (target_type='comment' and (${ids(sql`target_id`, goneComments)} or target_id in (select id from ${comments} where ${ids(sql`thread_id`, gone)}))) returning 1`,
  )
  // Tópicos: os jogos e os sem resposta de outros saem (comentários e anexos em cascata).
  assertCurrent()
  deleted.studio_publication_events = await count(
    tx,
    sql`delete from ${studioPublicationEvents} where ${ids(sql`thread_id`, gone)} returning 1`,
  )
  assertCurrent()
  deleted.native_threads = await count(
    tx,
    sql`delete from ${threads} where ${ids(sql`id`, gone)} returning 1`,
  )
  assertCurrent()
  deleted.native_threads_redacted = await count(
    tx,
    sql`update ${threads} set title=${REMOVED_CONTENT_TITLE}, body='', cover_image_url=null, author_id=${REMOVED_AUTHOR_ID}::uuid, author_account_id=null, author_display_name=null, author_public=false
      where ${ids(sql`id`, kept)} returning 1`,
  )
  // Reservas de publicação: a pendente é aposentada com a limpeza do envio; a finalizada, também.
  assertCurrent()
  const reservationIds = (
    await tx.execute<{ id: string }>(
      sql`select id from ${studioPublicationReservations} where ${bound('reservation')} order by id for update`,
    )
  ).map((row) => row.id)
  assertCurrent()
  // Só as do autor adulto: pela conta, a regra pegaria a publicação em andamento de uma criança da
  // família (o UUID nulo não casa com nenhuma conta).
  await retirePendingStudioReservations(tx, REMOVED_AUTHOR_ID, [A], now)
  assertCurrent()
  await tx.execute(
    sql`update ${studioPublicationReservations} set phase='retired', updated_at=${at}::timestamptz where ${ids(sql`id`, reservationIds)} and phase <> 'retired'`,
  )
  // O que ficou no lugar perde o vínculo com o adulto; reservas aposentadas também.
  const unbind = [...kept, ...keptComments, ...reservationIds]
  assertCurrent()
  deleted.native_bindings_released = await count(
    tx,
    sql`delete from ${generalContentSubjects} where subject_kind='adult_account' and subject_id=${A}::uuid and ${ids(sql`target_id`, unbind)} returning 1`,
  )
  assertCurrent()
  deleted.native_bindings_released += await count(
    tx,
    sql`delete from ${learningPublicationSubjects} where subject_kind='adult_account' and subject_id=${A}::uuid and ${ids(sql`target_id`, unbind)} returning 1`,
  )
  deleted.native_publication_reservations = reservationIds.length
  return { deleted, queued }
}
