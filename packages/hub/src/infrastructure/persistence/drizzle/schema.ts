import { AGE_BANDS } from '@sistemazero/core/age-bands'
import type { ShowcasePublicationFact } from '@sistemazero/core/hub-showcase-delivery'
import type { InstitutionalLearningProvenance } from '@sistemazero/core/learning-identity'
import type { OrigemDoPost } from '@sistemazero/core/mural/origem'
import { communityAgreementReceipts } from './community-agreements.schema'

export { communityAgreementReceipts } from './community-agreements.schema'

import { schoolWallPosts } from './school-wall.schema'

export { schoolWallPosts } from './school-wall.schema'

import { profileMergeReceipts } from './profile-merge.schema'

export { profileMergeReceipts } from './profile-merge.schema'

import {
  attachmentObjectCleanups,
  learnerAttachmentCleanups,
  learnerRemovalPeerReceipts,
} from './learner-removal-peer.schema'

export {
  attachmentObjectCleanups,
  learnerAttachmentCleanups,
  learnerRemovalPeerReceipts,
} from './learner-removal-peer.schema'

import {
  generalContentSubjects,
  generalModerationDecisions,
  generalModerationOutbox,
  generalModerationSeen,
  generalSubjectColumns,
  generalSubjectConstraint,
} from './schema-general'

export {
  generalContentSubjects,
  generalModerationDecisions,
  generalModerationOutbox,
  generalModerationSeen,
} from './schema-general'

import {
  INSTITUTION_GRADES,
  INSTITUTION_KINDS,
  INSTITUTION_WALL_STATUSES,
  type InstitutionGrade,
  type InstitutionKind,
  type InstitutionWallStatus,
  WALL_KINDS,
  WALL_MODERATION_SOURCES,
  WALL_SEGMENTS,
  type WallKind,
  type WallModerationSource,
  type WallSegment,
} from '@sistemazero/core/institutions'
import type { StudioReservationContext } from '@sistemazero/core/studio/publication-reservation'
import { type SQL, sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import type { AccessConfig } from '../../../domain/access/access-config'
import type { StudioPublicationEvent } from '../../../domain/ports/studio-event-repository.port'
import {
  COMMENT_MODERATION_SOURCES,
  type CommentModerationSource,
  type ThreadStudioMeta,
} from '../../../domain/thread/thread'

/**
 * A lista de um vocabulário do core como literais SQL (`'a', 'b'`), para os CHECKs do texto com
 * vocabulário (Famílias e Escolas: nada de `ALTER TYPE`). Os valores vêm de constantes do core
 * (só letras, dígitos e hífen), então não há o que escapar; o teste do core trava as listas.
 */
function sqlLiterals(values: readonly string[]): SQL {
  return sql.raw(values.map((value) => `'${value}'`).join(', '))
}

// Compartilha o MESMO Postgres do payments/auth/catalog/members/funnel, mas é dono
// do schema `hub` (isolamento por `pgSchema`). Todo o DDL gerado fica em `hub.*`.
// Sem FK cross-schema: `author_id`/`user_id`/`course_ref` são snapshots do auth/members.
export const hub = pgSchema('hub')

// ── Enums ────────────────────────────────────────────────────────────────────
export const audienceEnum = hub.enum('audience', ['adult', 'kids'])
// Coluna nova e nullable: o enum restringe valores sem CHECK que varra tópicos históricos.
export const kidsPublicationBandEnum = hub.enum('kids_publication_band', AGE_BANDS)
export const spaceStatusEnum = hub.enum('space_status', ['active', 'archived'])
export const visibilityEnum = hub.enum('visibility', [
  'public',
  'course_gated',
  'community_gated',
  'role_gated',
])
export const postingPolicyEnum = hub.enum('posting_policy', ['members', 'staff_only'])
// Conteúdo (tópico/comentário): `pending` = criado por não-staff em recurso que
// exige aprovação (some p/ os colegas até um staff aprovar); `rejected` = recusado.
export const contentStatusEnum = hub.enum('content_status', [
  'pending',
  'visible',
  'hidden',
  'deleted',
  'rejected',
])
export const reactionTargetEnum = hub.enum('reaction_target', ['thread', 'comment'])
export const reportTargetEnum = hub.enum('report_target', ['thread', 'comment'])
export const reportStatusEnum = hub.enum('report_status', ['open', 'resolved', 'dismissed'])
export const moderationKindEnum = hub.enum('moderation_kind', [
  'approve',
  'reject',
  'hide',
  'delete',
  'pin',
  'unpin',
  'lock',
  'unlock',
  'mute',
  'ban',
  'unmute',
  'unban',
])
export const muteBanKindEnum = hub.enum('mute_ban_kind', ['mute', 'ban'])
export const attachmentKindEnum = hub.enum('attachment_kind', [
  'image',
  'pdf',
  'document',
  'audio',
  'video',
])
export const attachmentStatusEnum = hub.enum('attachment_status', ['pending_upload', 'ready'])

// ── Servidores (spaces) ──────────────────────────────────────────────────────
export const spaces = hub.table(
  'spaces',
  {
    id: uuid('id').primaryKey(),
    version: integer('version').notNull().default(0),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    iconUrl: text('icon_url'),
    audience: audienceEnum('audience').notNull().default('adult'),
    accessConfig: jsonb('access_config').$type<AccessConfig>().notNull(),
    // Pré-moderação: conteúdo de não-staff nasce `pending`. Default true p/ kids
    // (a rota seta na criação do space conforme a audiência).
    requiresApproval: boolean('requires_approval').notNull().default(false),
    // Aparece BLOQUEADO no menu sem acesso (vitrine), em vez de sumir. O conteúdo
    // segue gated — isto só afeta a LISTAGEM/detalhe-teaser. Default false.
    teaserWhenLocked: boolean('teaser_when_locked').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    status: spaceStatusEnum('status').notNull().default('active'),
    // ── O mural (Famílias e Escolas, lote 17) ──
    // A marca: o espaço É um mural (o Mural dos Criadores ou o de uma instituição). O destino da
    // vitrine Kids exige a marca (era a lista `SHOWCASE_WALL_SLUGS`).
    wallKind: text('wall_kind').$type<WallKind>(),
    // A projeção da instituição (o `institutions` é a fonte da verdade e empurra o estado pela
    // sincronização). Com `institution_id`, o acesso é a regra do vínculo, não o `accessConfig`.
    institutionId: uuid('institution_id'),
    institutionKind: text('institution_kind').$type<InstitutionKind>(),
    institutionName: varchar('institution_name', { length: 160 }),
    institutionStatus: text('institution_status').$type<InstitutionWallStatus>(),
    // A clínica desligada fecha para os alunos; escola e parceira ficam sempre ligadas.
    wallOpen: boolean('wall_open').notNull().default(true),
    // A última sincronização aplicada (ms do pedido no `institutions`); versão menor é ignorada.
    institutionSyncVersion: bigint('institution_sync_version', { mode: 'number' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('spaces_slug_uq').on(t.slug),
    index('spaces_audience_sort_idx').on(t.audience, t.sortOrder),
    // Um servidor por instituição.
    uniqueIndex('spaces_institution_uq')
      .on(t.institutionId)
      .where(sql`${t.institutionId} is not null`),
    check(
      'spaces_wall_kind_check',
      sql`${t.wallKind} is null or ${t.wallKind} in (${sqlLiterals(WALL_KINDS)})`,
    ),
    check(
      'spaces_institution_kind_check',
      sql`${t.institutionKind} is null or ${t.institutionKind} in (${sqlLiterals(INSTITUTION_KINDS)})`,
    ),
    check(
      'spaces_institution_status_check',
      sql`${t.institutionStatus} is null or ${t.institutionStatus} in (${sqlLiterals(INSTITUTION_WALL_STATUSES)})`,
    ),
    // O mural de instituição tem a instituição inteira; nenhum outro espaço tem instituição.
    check(
      'spaces_institution_wall_check',
      sql`(coalesce(${t.wallKind}, '') = 'instituicao') = (${t.institutionId} is not null) and (${t.institutionId} is null or (${t.institutionKind} is not null and ${t.institutionName} is not null and ${t.institutionStatus} is not null and ${t.institutionSyncVersion} is not null))`,
    ),
  ],
)

// ── Canais (fóruns dentro do servidor) ───────────────────────────────────────
export const channels = hub.table(
  'channels',
  {
    id: uuid('id').primaryKey(),
    version: integer('version').notNull().default(0),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => spaces.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    topic: text('topic'),
    // null = HERDA o accessConfig do space. Quando definido, faz AND com o space.
    accessConfig: jsonb('access_config').$type<AccessConfig>(),
    postingPolicy: postingPolicyEnum('posting_policy').notNull().default('members'),
    // null = HERDA o requiresApproval do space.
    requiresApproval: boolean('requires_approval'),
    sortOrder: integer('sort_order').notNull().default(0),
    status: spaceStatusEnum('status').notNull().default('active'),
    // O segmento do canal no mural da escola (lote 17); nulo nos demais canais.
    segment: text('segment').$type<WallSegment>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('channels_space_slug_uq').on(t.spaceId, t.slug),
    index('channels_space_sort_idx').on(t.spaceId, t.sortOrder),
    check(
      'channels_segment_check',
      sql`${t.segment} is null or ${t.segment} in (${sqlLiterals(WALL_SEGMENTS)})`,
    ),
  ],
)

// ── Tópicos (postagens) ──────────────────────────────────────────────────────
export const threads = hub.table(
  'threads',
  {
    id: uuid('id').primaryKey(),
    version: integer('version').notNull().default(0),
    channelId: uuid('channel_id')
      .notNull()
      .references(() => channels.id, { onDelete: 'cascade' }),
    authorId: uuid('author_id').notNull(),
    // Conta do RESPONSÁVEL (snapshot no create, como `author_id`/`author_display_name`)
    // — a chave de coorte da gamificação. Usada quando a recompensa do Clube é dada na
    // APROVAÇÃO (o moderador é o ator ali, não a criança). Nullable: posts legados/vitrine.
    authorAccountId: text('author_account_id'),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    // Corpo em MARKDOWN (renderizado sanitizado no front). Sem HTML cru.
    body: text('body').notNull(),
    isPinned: boolean('is_pinned').notNull().default(false),
    isLocked: boolean('is_locked').notNull().default(false),
    status: contentStatusEnum('status').notNull().default('visible'),
    commentCount: integer('comment_count').notNull().default(0),
    // ── Vitrine (Mural dos Criadores) ──
    // Post de PROJETO auto-publicado pela criança. O fórum redige o `authorId` de
    // terceiros (privacidade); a vitrine mostra o PRIMEIRO NOME via este snapshot.
    publishedKidsBand: kidsPublicationBandEnum('published_kids_band'),
    isShowcase: boolean('is_showcase').notNull().default(false),
    authorDisplayName: text('author_display_name'),
    // Perfil do autor é PÚBLICO (opt-in dos pais, snapshot no create) — o BFF expõe o
    // link do nome p/ o perfil público só quando true. Default false (segurança infantil).
    authorPublic: boolean('author_public').notNull().default(false),
    // Capa do projeto (URL pública http(s)) — print do jogo ou capa padrão do admin.
    coverImageUrl: text('cover_image_url'),
    // Idempotência da auto-publicação: hash(perfil:curso:cadeia). UNIQUE (NULLs são
    // distintos no Postgres → posts normais não colidem). Re-publicar = devolve o existente.
    showcaseIdempotencyKey: text('showcase_idempotency_key'),
    // Id PÚBLICO do artefato jogável (UUID). Quando presente, o card do Mural ganha
    // "Acessar" → página pública /jogar/<play_id> (sem login). Só na vitrine do Estúdio.
    playId: text('play_id'),
    // Contador de jogadas do link público (vaidade, best-effort — incrementado no
    // resolve do /jogar; SEM bump de `version`, jogar não é edição).
    playsCount: integer('plays_count').notNull().default(0),
    // Desafio mensal (game jam): `m:YYYY-MM` (SP) validado pelo hub no publish
    // standalone — só entra com a posse Clube+Estúdio e o mês corrente.
    challengeKey: text('challenge_key'),
    // Metadado do projeto (vitrine do Estúdio): {pro, extensions[]} — snapshot no
    // publish, COSMÉTICO (selo "remix a partir do nível X" no card). O gate real do
    // remix é do cliente (snapshot jogável) + do próprio Estúdio na abertura.
    studioMeta: jsonb('studio_meta').$type<ThreadStudioMeta>(),
    // A autoria do projeto (Arquiteto, 11/12/2026): decisão, próximo teste, créditos e a ajuda do
    // Zappy, escritos pela criança na publicação. Nulo = post sem o quadro.
    authorship:
      jsonb('authorship').$type<import('../../../domain/thread/thread').ThreadAuthorship>(),
    // "De onde veio" dos recursos do projeto (Construtor, 11/12/2026): [{tipo, quantidade}] das
    // chaves `share.origin.*`, já normalizado pelo service. `[]` = tudo feito no Estúdio; nulo =
    // post antigo ou de outra faixa (o antigo tem a frase dentro do `body`). Cai com o post.
    origem: jsonb('origem').$type<OrigemDoPost>(),
    // Identidade do PROJETO (hash autor+aula/oficina/projeto): republicar o mesmo
    // projeto ATUALIZA este post. Zerada quando o post é apagado/recusado.
    showcaseSourceKey: text('showcase_source_key'),
    // Última atualização do jogo pela criança (selo "Atualizado"); não mexe na ordem.
    gameUpdatedAt: timestamp('game_updated_at', { withTimezone: true }),
    // Moderação (Famílias e Escolas, lote 7): quando a equipe tirou do ar e o motivo que o autor lê.
    moderatedAt: timestamp('moderated_at', { withTimezone: true }),
    moderationReason: text('moderation_reason'),
    // Quem tirou do ar (lote 17): `equipe` ou `instituicao`; nulo = equipe (linhas antigas).
    moderationSource: text('moderation_source').$type<WallModerationSource>(),
    // O ano do vínculo do autor, gravado só no mural da escola (lote 17: filtro e "de Sofia · 6º ano").
    authorGrade: text('author_grade').$type<InstitutionGrade>(),
    lastActivityAt: timestamp('last_activity_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    editedAt: timestamp('edited_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('threads_channel_slug_uq').on(t.channelId, t.slug),
    // Listagem: por canal+status, mais recentes primeiro (cursor por last_activity_at,id).
    index('threads_channel_status_activity_idx').on(t.channelId, t.status, t.lastActivityAt),
    // Fila de aprovação por autor (ver os próprios pendentes).
    index('threads_author_status_idx').on(t.authorId, t.status),
    index('threads_mural_band_page_idx').on(
      t.channelId,
      t.publishedKidsBand,
      t.status,
      t.lastActivityAt,
      t.id,
    ),
    index('threads_public_portfolio_idx')
      .on(t.authorId, t.createdAt, t.id)
      .where(sql`${t.isShowcase} = true and ${t.status} = 'visible'`),
    // "Suas publicações tiradas do ar" (lote 7): só o que a equipe moderou.
    index('threads_author_moderated_idx')
      .on(t.authorId, t.moderatedAt)
      .where(sql`${t.moderatedAt} is not null`),
    // Dedupe da auto-publicação da vitrine (NULL = posts normais, distintos).
    uniqueIndex('threads_showcase_key_uq').on(t.showcaseIdempotencyKey),
    uniqueIndex('threads_showcase_source_uq')
      .on(t.showcaseSourceKey)
      .where(sql`${t.showcaseSourceKey} is not null`),
    // Resolve do /jogar por playId (parcial: só vitrines com link têm a chave).
    index('threads_play_id_idx').on(t.playId).where(sql`${t.playId} is not null`),
    // Prateleira do desafio do mês por canal (parcial: só quem entrou no desafio).
    index('threads_channel_challenge_idx')
      .on(t.channelId, t.challengeKey)
      .where(sql`${t.challengeKey} is not null`),
    // Filtros do Mural (09/2026): "Novidades" e "Mais jogados", na mesma chave total do
    // cursor. Parciais: só vitrine usa essas ordens (o fórum lista pela atividade).
    // `nullsFirst` é o padrão do DESC no Postgres e casa com o `desc()` das consultas;
    // o `.desc()` sozinho do drizzle emite NULLS LAST, e aí o índice não serve a ordem.
    index('threads_showcase_recent_idx')
      .on(t.channelId, t.createdAt.desc().nullsFirst(), t.id.desc().nullsFirst())
      .where(sql`${t.isShowcase} = true`),
    index('threads_showcase_plays_idx')
      .on(
        t.channelId,
        t.playsCount.desc().nullsFirst(),
        t.createdAt.desc().nullsFirst(),
        t.id.desc().nullsFirst(),
      )
      .where(sql`${t.isShowcase} = true`),
    check(
      'threads_author_grade_check',
      sql`${t.authorGrade} is null or ${t.authorGrade} in (${sqlLiterals(INSTITUTION_GRADES)})`,
    ),
    check(
      'threads_moderation_source_check',
      sql`${t.moderationSource} is null or ${t.moderationSource} in (${sqlLiterals(WALL_MODERATION_SOURCES)})`,
    ),
  ],
)

// ── Comentários ──────────────────────────────────────────────────────────────
export const comments = hub.table(
  'comments',
  {
    id: uuid('id').primaryKey(),
    version: integer('version').notNull().default(0),
    threadId: uuid('thread_id')
      .notNull()
      .references(() => threads.id, { onDelete: 'cascade' }),
    // Legado sem prova mantém NULL; nunca deduzir a origem histórica pelo canal atual do post.
    originChannelId: uuid('origin_channel_id').references(() => channels.id, {
      onDelete: 'set null',
    }),
    // Independente da moderação; SET NULL da origem nunca apaga esta cerca de deslocamento.
    movedAt: timestamp('moved_at', { withTimezone: true }),
    authorId: uuid('author_id').notNull(),
    // Conta do responsável (snapshot no create) — chave de coorte p/ a recompensa do
    // Clube dada na APROVAÇÃO (ver `threads.author_account_id`). Nullable: legado.
    authorAccountId: text('author_account_id'),
    // Snapshot do primeiro nome + flag pública do autor (exibido/clicável no fórum).
    authorDisplayName: text('author_display_name'),
    authorPublic: boolean('author_public').notNull().default(false),
    body: text('body').notNull(),
    status: contentStatusEnum('status').notNull().default('visible'),
    replyToId: uuid('reply_to_id'),
    // "Mostrar um jogo" na resposta do Clube (24/12/2026): o jogo do Mural citado, validado no
    // create como em `threads.play_id`. Sem FK: o jogo pode sair do ar, e aí a miniatura some.
    playId: uuid('play_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    editedAt: timestamp('edited_at', { withTimezone: true }),
    // Moderação (Famílias e Escolas, lote 7): quando a equipe tirou do ar e o motivo que o autor lê.
    moderatedAt: timestamp('moderated_at', { withTimezone: true }),
    moderationReason: text('moderation_reason'),
    // Quem tirou do ar (lote 17): `equipe`, `instituicao` ou `troca` (a troca de mural do post,
    // que não é moderação); nulo = equipe (linhas antigas).
    moderationSource: text('moderation_source').$type<CommentModerationSource>(),
    // Mesa da família, lote 5 (16/12/2026): o AUTOR apagou a própria resposta. A linha fica
    // (`status = 'deleted'`, o texto preservado para denúncias e moderação); a leitura mostra só
    // "Resposta apagada". Nulo = não foi o autor (a moderação apaga sem esta marca).
    authorDeletedAt: timestamp('author_deleted_at', { withTimezone: true }),
  },
  (t) => [
    // Listagem cronológica por thread (cursor por created_at,id).
    index('comments_thread_status_created_idx').on(t.threadId, t.status, t.createdAt, t.id),
    index('comments_author_moderated_idx')
      .on(t.authorId, t.moderatedAt)
      .where(sql`${t.moderatedAt} is not null`),
    check(
      'comments_moderation_source_check',
      sql`${t.moderationSource} is null or ${t.moderationSource} in (${sqlLiterals(COMMENT_MODERATION_SOURCES)})`,
    ),
  ],
)

// ── Participantes do mural da clínica (lote 17) ──────────────────────────────
// Projeção das autorizações das famílias (o `institutions` manda a lista inteira em cada
// sincronização). Só a clínica tem linhas: na escola e na parceira o vínculo basta.
export const wallParticipants = hub.table(
  'wall_participants',
  {
    spaceId: uuid('space_id')
      .notNull()
      .references(() => spaces.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.profileId] })],
)

// ── Anexos (UGC) ─────────────────────────────────────────────────────────────
// O storage real vive no R2 (BFF/member-shell); aqui guardamos só o metadado +
// `storage_ref` (`r2ugc:<key>`, nunca exposto ao browser). `pending_upload` →
// `ready` após o HEAD confirmar o upload direto. thread_id/comment_id nulos até o
// conteúdo ser submetido (presign acontece antes).
export const attachments = hub.table(
  'attachments',
  {
    id: uuid('id').primaryKey(),
    ownerId: uuid('owner_id').notNull(),
    threadId: uuid('thread_id').references(() => threads.id, { onDelete: 'cascade' }),
    commentId: uuid('comment_id').references(() => comments.id, { onDelete: 'cascade' }),
    kind: attachmentKindEnum('kind').notNull(),
    storageRef: text('storage_ref').notNull(),
    mime: text('mime').notNull(),
    sizeBytes: bigint('size_bytes', { mode: 'number' }).notNull(),
    width: integer('width'),
    height: integer('height'),
    durationSeconds: integer('duration_seconds'),
    originalName: text('original_name').notNull(),
    status: attachmentStatusEnum('status').notNull().default('pending_upload'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('attachments_thread_idx').on(t.threadId),
    index('attachments_comment_idx').on(t.commentId),
    index('attachments_owner_status_idx').on(t.ownerId, t.status),
  ],
)

// ── Reações (toggle por emoji por usuário) ───────────────────────────────────
export const reactions = hub.table(
  'reactions',
  {
    id: uuid('id').primaryKey(),
    targetType: reactionTargetEnum('target_type').notNull(),
    targetId: uuid('target_id').notNull(),
    userId: uuid('user_id').notNull(),
    ...generalSubjectColumns(),
    emoji: text('emoji').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('reactions_target_user_emoji_uq')
      .on(t.targetType, t.targetId, t.userId, t.emoji)
      .where(sql`${t.subjectKind} is null`),
    uniqueIndex('reactions_subject_target_emoji_uq')
      .on(t.targetType, t.targetId, t.subjectKind, t.userId, t.emoji)
      .where(sql`${t.subjectKind} is not null`),
    generalSubjectConstraint('reactions_subject_ck', t, t.userId),
    index('reactions_target_idx').on(t.targetType, t.targetId),
  ],
)

// ── Estado de leitura (badge "novidades" — calculado na carga, NÃO ao vivo) ──
export const readState = hub.table(
  'read_state',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    ...generalSubjectColumns(),
    channelId: uuid('channel_id')
      .notNull()
      .references(() => channels.id, { onDelete: 'cascade' }),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('read_state_user_channel_uq')
      .on(t.userId, t.channelId)
      .where(sql`${t.subjectKind} is null`),
    uniqueIndex('read_state_subject_channel_uq')
      .on(t.subjectKind, t.userId, t.channelId)
      .where(sql`${t.subjectKind} is not null`),
    generalSubjectConstraint('read_state_subject_ck', t, t.userId),
  ],
)

// ── Moderação: denúncias ─────────────────────────────────────────────────────
export const reports = hub.table(
  'reports',
  {
    id: uuid('id').primaryKey(),
    targetType: reportTargetEnum('target_type').notNull(),
    targetId: uuid('target_id').notNull(),
    spaceId: uuid('space_id').notNull(),
    // Snapshot deliberadamente sem FK: a denúncia sobrevive à exclusão do servidor.
    // Nullable apenas para rollout/backfill e órfãos históricos irrecuperáveis.
    spaceAudience: audienceEnum('space_audience'),
    reporterId: uuid('reporter_id').notNull(),
    // Snapshots do denunciante: preservam o contexto mesmo se o perfil mudar/sumir.
    reporterAccountId: text('reporter_account_id'),
    reporterDisplayName: text('reporter_display_name'),
    reason: text('reason').notNull(),
    status: reportStatusEnum('status').notNull().default('open'),
    resolvedBy: uuid('resolved_by'),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    // O que a equipe decidiu (lote 7): `removed` (tirou do ar), `handled` (cuidou sem tirar) ou
    // `kept` (não vai contra as regras). Quem denunciou lê isto; null = denúncia antiga ou aberta.
    outcome: text('outcome').$type<'removed' | 'handled' | 'kept'>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('reports_space_status_created_idx').on(t.spaceId, t.status, t.createdAt),
    check(
      'reports_outcome_check',
      sql`${t.outcome} is null or ${t.outcome} in ('removed', 'handled', 'kept')`,
    ),
    // "Suas denúncias" (lote 7): quem denunciou vê o desfecho.
    index('reports_reporter_created_idx').on(t.reporterId, t.createdAt),
  ],
)

// ── Moderação: recursos de quem teve a publicação tirada do ar (lote 7) ───────
// Um recurso por publicação (aceito volta ao ar; negado é final). Texto com CHECK, sem enum novo.
export const appeals = hub.table(
  'appeals',
  {
    id: uuid('id').primaryKey(),
    targetType: reportTargetEnum('target_type').notNull(),
    targetId: uuid('target_id').notNull(),
    spaceId: uuid('space_id').notNull(),
    spaceAudience: audienceEnum('space_audience').notNull(),
    authorId: uuid('author_id').notNull(),
    authorAccountId: text('author_account_id'),
    authorDisplayName: text('author_display_name'),
    message: text('message').notNull(),
    status: text('status').$type<'open' | 'accepted' | 'denied'>().notNull().default('open'),
    resolvedBy: uuid('resolved_by'),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    resolutionNote: text('resolution_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('appeals_target_uq').on(t.targetType, t.targetId),
    index('appeals_status_created_idx').on(t.status, t.createdAt),
    index('appeals_author_created_idx').on(t.authorId, t.createdAt),
    check('appeals_status_check', sql`${t.status} in ('open', 'accepted', 'denied')`),
  ],
)

// ── Moderação: a última vez que a pessoa viu os avisos da equipe (lote 7) ─────
export const moderationSeen = hub.table('moderation_seen', {
  userId: uuid('user_id').primaryKey(),
  seenAt: timestamp('seen_at', { withTimezone: true }).notNull(),
})

// ── Moderação: auditoria de ações ────────────────────────────────────────────
export const moderationActions = hub.table(
  'moderation_actions',
  {
    id: uuid('id').primaryKey(),
    kind: moderationKindEnum('kind').notNull(),
    spaceId: uuid('space_id'),
    channelId: uuid('channel_id'),
    targetUserId: uuid('target_user_id'),
    targetId: uuid('target_id'),
    moderatorId: uuid('moderator_id').notNull(),
    reason: text('reason'),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('moderation_actions_space_created_idx').on(t.spaceId, t.createdAt)],
)

// ── Moderação: silenciamentos/banimentos ativos ──────────────────────────────
export const mutesBans = hub.table(
  'mutes_bans',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    ...generalSubjectColumns(),
    spaceId: uuid('space_id').notNull(),
    // null = vale no servidor inteiro; preenchido = só no canal.
    channelId: uuid('channel_id'),
    kind: muteBanKindEnum('kind').notNull(),
    // null = permanente.
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    reason: text('reason'),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('mutes_bans_user_space_idx').on(t.userId, t.spaceId),
    index('mutes_bans_subject_space_idx').on(t.subjectKind, t.userId, t.spaceId),
    generalSubjectConstraint('mutes_bans_subject_ck', t, t.userId),
  ],
)

// ── Deduplicação de webhooks de entrada ──────────────────────────────────────
export const processedWebhooks = hub.table(
  'processed_webhooks',
  {
    deliveryId: text('delivery_id').primaryKey(),
    eventName: text('event_name').notNull(),
    processedAt: timestamp('processed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('processed_webhooks_processed_at_idx').on(t.processedAt)],
)

/** Cerca durável: JWTs emitidos antes da exclusão não voltam a gravar no Hub. */
export const accountDeletionFences = hub.table('account_deletion_fences', {
  accountId: uuid('account_id').primaryKey(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

/** Recibo da remoção adulta V2 no Hub (P1-02), gravado na transação que apaga o namespace adulto. */
export const adultRemovalPeerReceipts = hub.table('adult_removal_peer_receipts', {
  operationId: uuid('operation_id').primaryKey(),
  targetAccountId: uuid('target_account_id').notNull(),
  purposeHash: text('purpose_hash').notNull(),
  requestHash: text('request_hash').notNull(),
  record: jsonb('record')
    .$type<import('@sistemazero/core/account-removal/peer').AdultRemovalPeerRecord>()
    .notNull(),
  receiptHash: text('receipt_hash').notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true, precision: 6 }).notNull(),
})

/** At-least-once delivery; successful notifications remain as dedupe records. */
export const showcaseDeliveries = hub.table(
  'showcase_deliveries',
  {
    threadId: uuid('thread_id')
      .primaryKey()
      .references(() => threads.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id'),
    publication: jsonb('publication').$type<ShowcasePublicationFact>(),
    courseId: uuid('course_id').notNull(),
    audience: audienceEnum('audience').notNull(),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull().defaultNow(),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  },
  (t) => [
    check(
      'showcase_deliveries_origin_ck',
      sql`(${t.accountId} is not null or (${t.publication} is not null and ${t.audience}='kids' and ${t.publication}->>'protocol'='hub-showcase-publication-v1' and ${t.publication}->>'threadId'=${t.threadId}::text and ${t.publication}->'subject'->>'subjectId'=${t.userId}::text and ${t.publication}->'subject'->'creatorAccountSnapshotId'='null'::jsonb and ${t.publication}->>'courseId'=${t.courseId}::text)) is true`,
    ),
    index('showcase_deliveries_pending_idx')
      .on(t.nextAttemptAt)
      .where(sql`${t.deliveredAt} is null`),
    index('showcase_deliveries_owner_course_idx').on(t.userId, t.accountId, t.courseId),
  ],
)

/** No thread FK: terminal work must survive a physical purge of its originating thread. */
export const studioArtifactCleanups = hub.table(
  'studio_artifact_cleanups',
  {
    threadId: uuid('thread_id').primaryKey(),
    // Legacy jobs without a surviving authoritative thread remain quarantined.
    authorId: uuid('author_id'),
    playId: text('play_id').notNull(),
    coverUrl: text('cover_url'),
    audience: audienceEnum('audience').notNull(),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull().defaultNow(),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  },
  (t) => [
    index('studio_artifact_cleanups_pending_idx')
      .on(t.audience, t.nextAttemptAt)
      .where(sql`${t.deliveredAt} is null`),
  ],
)

/** Private publication intent. Never a thread, never eligible for moderation approval/feed/XP. */
export const studioPublicationReservations = hub.table(
  'studio_publication_reservations',
  {
    id: uuid('id').primaryKey(),
    scopeKey: text('scope_key'),
    idempotencyKey: text('idempotency_key').notNull(),
    playId: text('play_id').notNull(),
    authorId: uuid('author_id').notNull(),
    accountId: uuid('account_id'),
    audience: audienceEnum('audience').notNull(),
    context: text('context'),
    semanticHash: text('semantic_hash'),
    snapshotHash: text('snapshot_hash'),
    phase: text('phase').$type<'reserved' | 'finalized' | 'retired'>().notNull(),
    // No FK: deleting a thread must not erase its idempotency/tombstone.
    threadId: uuid('thread_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('studio_reservations_scope_uq').on(t.scopeKey),
    uniqueIndex('studio_reservations_idempotency_uq').on(t.idempotencyKey),
    // Legacy threads may share IDs and do not attest artifact ownership.
    uniqueIndex('studio_reservations_new_play_uq')
      .on(t.playId)
      .where(sql`${t.snapshotHash} is not null`),
    index('studio_reservations_thread_idx').on(t.threadId),
    index('studio_reservations_account_idx').on(t.accountId),
  ],
)

/** Notifications committed with visible finalization. Stable IDs survive delivery retries. */
export const studioPublicationEvents = hub.table(
  'studio_publication_events',
  {
    eventId: text('event_id').primaryKey(),
    threadId: uuid('thread_id').notNull(),
    event: jsonb('event').$type<StudioPublicationEvent>().notNull(),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull().defaultNow(),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  },
  (t) => [
    index('studio_events_pending_idx').on(t.nextAttemptAt).where(sql`${t.deliveredAt} is null`),
  ],
)

/** A new-reservation retirement attestation, distinct from legacy thread cleanup. No FK: survives purge. */
export const studioReservationCleanups = hub.table(
  'studio_reservation_cleanups',
  {
    reservationId: uuid('reservation_id').primaryKey(),
    playId: text('play_id').notNull(),
    authorId: uuid('author_id').notNull(),
    accountId: uuid('account_id').notNull(),
    audience: audienceEnum('audience').notNull(),
    snapshotHash: text('snapshot_hash').notNull(),
    context: jsonb('context').$type<StudioReservationContext>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull().defaultNow(),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  },
  (t) => [
    index('studio_reservation_cleanups_pending_idx')
      .on(t.audience, t.nextAttemptAt)
      .where(sql`${t.deliveredAt} is null`),
  ],
)

/** Proveniência aceita na mesma TX da publicação; não guarda sessão nem concede acesso. */
export const learningPublicationSubjects = hub.table(
  'learning_publication_subjects',
  {
    targetKind: text('target_kind').$type<'thread' | 'reservation'>().notNull(),
    targetId: uuid('target_id').notNull(),
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    subjectProvenance: jsonb('subject_provenance').$type<InstitutionalLearningProvenance>(),
    learnerProfileCreatedAt: text('learner_profile_created_at'),
    courseId: uuid('course_id').notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.targetKind, t.targetId] }),
    index('learning_publication_subjects_owner_idx').on(t.subjectKind, t.subjectId),
    check(
      'learning_publication_subjects_target_ck',
      sql`${t.targetKind} in ('thread','reservation')`,
    ),
    generalSubjectConstraint(
      'learning_publication_subjects_owner_ck',
      {
        ...t,
        subjectCreatedAt: t.learnerProfileCreatedAt,
      },
      t.subjectId,
    ),
  ],
)

export const schema = {
  attachmentObjectCleanups,
  learnerAttachmentCleanups,
  learnerRemovalPeerReceipts,
  communityAgreementReceipts,
  generalContentSubjects,
  generalModerationSeen,
  generalModerationDecisions,
  generalModerationOutbox,
  learningPublicationSubjects,
  spaces,
  channels,
  threads,
  comments,
  attachments,
  reactions,
  readState,
  reports,
  moderationActions,
  mutesBans,
  processedWebhooks,
  accountDeletionFences,
  showcaseDeliveries,
  studioArtifactCleanups,
  studioPublicationReservations,
  studioPublicationEvents,
  studioReservationCleanups,
  wallParticipants,
  schoolWallPosts,
  profileMergeReceipts,
}

export type SpaceRow = typeof spaces.$inferSelect
export type ChannelRow = typeof channels.$inferSelect
export type ThreadRow = typeof threads.$inferSelect
export type CommentRow = typeof comments.$inferSelect
export type AttachmentRow = typeof attachments.$inferSelect
export type ReactionRow = typeof reactions.$inferSelect
export type ReportRow = typeof reports.$inferSelect
export type MuteBanRow = typeof mutesBans.$inferSelect
