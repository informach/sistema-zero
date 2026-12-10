import { expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  formatInstitutionLinksHeader,
  type InstitutionGrade,
  type InstitutionKind,
  type InstitutionLinkClaim,
  type InstitutionStatus,
  institutionWallSlug,
} from '@sistemazero/core/institutions'
import type { AccessConfig } from '../src/domain/access/access-config'
import { HubSubjectSnapshotSchema } from '../src/domain/identity/hub-general-context'
import {
  adminHeaders,
  type buildApp,
  jsonRequest,
  publishApprovedStudioRequest,
  publishStudioRequest,
  studentHeaders,
  TEST_INTERNAL_API_TOKEN,
} from './helpers'

/**
 * Montagem comum dos testes do mural de cada instituição (Famílias e Escolas, lote 17): a
 * sincronização (como o `institutions` faz pela borda), os cabeçalhos com os vínculos (como a borda
 * escreve a partir do token) e a publicação do Estúdio livre num mural.
 *
 * ⚠️ O mural da instituição está CONTIDO (03/12/2026): a F1 não tem produtor atual de autoridade
 * institucional, então nenhum espaço de instituição é lido, publicado ou moderado. O código do
 * lote 17 segue no lugar, dormente. Estes testes provam a contenção caminho por caminho; o conteúdo
 * "que já estava no mural" entra pelas fixtures `seedWallGame`/`seedWallComment` (direto no
 * repositório, como as linhas antigas do banco), porque a API não publica mais lá.
 */
export type Ctx = ReturnType<typeof buildApp>

/** O erro documentado da contenção (`HubInstitutionAuthorityUnavailableError`, 503). */
export const INSTITUTION_AUTHORITY_UNAVAILABLE = {
  error: {
    code: 'HUB_INSTITUTION_AUTHORITY_UNAVAILABLE',
    message: 'Esta ação exige a autorização institucional atual, ainda indisponível neste fluxo.',
  },
}

/** A resposta é a recusa da contenção: 503 com o erro documentado e nada além dele no corpo. */
export async function expectAuthorityUnavailable(res: Response): Promise<void> {
  expect(res.status).toBe(503)
  expect(await res.json()).toEqual(INSTITUTION_AUTHORITY_UNAVAILABLE)
}

/** O servidor de instituição responde como inexistente (nem a existência se confirma). */
export async function expectSpaceNotFound(res: Response): Promise<void> {
  expect(res.status).toBe(404)
  expect(await res.json()).toEqual({
    error: { code: 'SPACE_NOT_FOUND', message: 'Servidor não encontrado' },
  })
}

type WallAuthor = { profileId: string; accountId: string }

/**
 * Um jogo que já estava no mural da instituição antes da contenção, gravado direto no repositório
 * (a publicação pela API é recusada). Devolve o registro guardado.
 */
export async function seedWallGame(
  ctx: Ctx,
  wallSlug: string,
  channelSlug: string,
  author: WallAuthor,
  over: { title?: string; body?: string; authorGrade?: InstitutionGrade | null } = {},
) {
  const channel = channelOf(ctx, wallSlug, channelSlug)
  const created = await ctx.threadRepo.createShowcaseThread({
    id: randomUUID(),
    channelId: channel.id,
    authorId: author.profileId,
    authorAccountId: author.accountId,
    authorDisplayName: 'Sofia',
    authorPublic: false,
    title: over.title ?? 'Jogo guardado no mural',
    slug: `jogo-${randomUUID().slice(0, 8)}`,
    body: over.body ?? 'Descrição guardada no mural',
    coverImageUrl: 'https://cdn.example.com/capa-do-mural.png',
    playId: randomUUID(),
    idempotencyKey: randomUUID(),
    authorGrade: over.authorGrade ?? null,
    now: new Date(),
  })
  const thread = ctx.threadRepo.threads.find((row) => row.id === created.thread.id)
  if (!thread?.playId) throw new Error('fixture: o jogo do mural não foi gravado')
  return { ...thread, playId: thread.playId }
}

/** Um comentário (visível ou ainda pendente, com anexo opcional) que já estava no mural. */
export async function seedWallComment(
  ctx: Ctx,
  thread: { id: string; channelId: string },
  author: WallAuthor,
  over: { body?: string; withAttachment?: boolean; status?: 'visible' | 'pending' } = {},
) {
  const now = new Date()
  const attachment = over.withAttachment
    ? await ctx.attachmentRepo.create({
        id: randomUUID(),
        ownerId: author.profileId,
        kind: 'image',
        storageRef: `r2ugc:kids/${randomUUID()}.png`,
        mime: 'image/png',
        sizeBytes: 1024,
        originalName: 'fase-do-mural.png',
        now,
      })
    : null
  const comment = await ctx.threadRepo.createComment({
    id: randomUUID(),
    threadId: thread.id,
    expectedChannelId: thread.channelId,
    allowLocked: false,
    authorId: author.profileId,
    authorAccountId: author.accountId,
    authorDisplayName: 'Sofia',
    authorPublic: false,
    body: over.body ?? 'Comentário guardado no mural',
    status: over.status ?? 'visible',
    replyToId: null,
    attachmentIds: attachment ? [attachment.id] : [],
    now,
  })
  return { comment, attachmentId: attachment?.id ?? null }
}

/**
 * Vínculo de sujeito sintético (perfil infantil) num registro guardado, como o que a publicação
 * qualificada grava. O conteúdo antigo dos murais não tem vínculo; com ele, a recusa observada é
 * a da fronteira institucional e não a da classificação pendente do legado.
 */
export function bindLearnerSubject(
  ctx: Ctx,
  kind: 'thread' | 'comment',
  id: string,
  author: WallAuthor,
): void {
  const row =
    kind === 'thread'
      ? ctx.threadRepo.threads.find((t) => t.id === id)
      : ctx.threadRepo.comments.find((c) => c.id === id)
  if (!row) throw new Error('fixture: registro do mural ausente')
  const creator =
    ctx.members.learnerCreatorsByProfile.get(author.profileId) ??
    ctx.members.fixtureCreatorAccountId
  row.authorAccountId = creator
  row.authorSubject = HubSubjectSnapshotSchema.parse({
    subjectKind: 'learner_profile',
    subjectId: author.profileId,
    creatorAccountSnapshotId: creator,
    subjectCreatedAt: '2020-01-01T00:00:00.123456Z',
  })
}

/**
 * Fotografia do que a contenção não pode mexer: o conteúdo dos murais (estado, canal, contagem),
 * as reações, as marcas e as ações de moderação, as leituras marcadas e as reservas de publicação.
 */
export function wallSnapshot(ctx: Ctx) {
  return JSON.stringify({
    threads: ctx.threadRepo.threads.map((t) => [t.id, t.channelId, t.status, t.commentCount]),
    comments: ctx.threadRepo.comments.map((c) => [c.id, c.threadId, c.status, c.hiddenByMove]),
    reactions: ctx.reactionRepo.rows.length,
    reports: ctx.moderationRepo.reports.map((r) => [r.id, r.status]),
    marks: [...ctx.moderationRepo.marks.keys()],
    actions: ctx.moderationRepo.actions.length,
    mutesBans: ctx.moderationRepo.mutesBans.length,
    seen: ctx.readStateRepo.rows.size,
    reservations: ctx.threadRepo.studioReservations.size,
  })
}

let lastVersion = Date.now()
/** A versão só sobe (ms do pedido no `institutions`). */
export function nextVersion(): number {
  lastVersion += 1
  return lastVersion
}

export async function syncWall(
  ctx: Ctx,
  institutionId: string,
  body: {
    kind: InstitutionKind
    name?: string
    status?: InstitutionStatus
    muralOn?: boolean
    participants?: string[]
    version?: number
  },
  headers: Record<string, string> = {},
) {
  return ctx.app.handle(
    new Request(`http://local/hub/internal/institution-walls/${institutionId}`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': TEST_INTERNAL_API_TOKEN,
        'x-consumer-id': 'institutions',
        ...headers,
      },
      body: JSON.stringify({
        name: body.name ?? 'Colégio Araucária',
        status: body.status ?? 'em_uso',
        muralOn: body.muralOn ?? true,
        participants: body.participants ?? [],
        version: body.version ?? nextVersion(),
        kind: body.kind,
      }),
    }),
  )
}

/** Sincroniza e devolve o slug do mural criado. */
export async function createWall(
  ctx: Ctx,
  body: Parameters<typeof syncWall>[2],
  institutionId: string = randomUUID(),
) {
  const res = await syncWall(ctx, institutionId, body)
  if (res.status !== 200) throw new Error(`sync ${res.status}: ${await res.text()}`)
  return { institutionId, slug: institutionWallSlug(institutionId) }
}

/** Sessão de perfil Kids (aluno) com os vínculos do token. */
export function kidHeaders(
  ctx: Ctx,
  profileId: string,
  accountId: string,
  links: InstitutionLinkClaim[],
  extra: Record<string, string> = {},
): Record<string, string> {
  ctx.members.publicIdentities.set(profileId, {
    publicNickname: 'Sofia',
    publicProfileEnabled: false,
  })
  const header = formatInstitutionLinksHeader(links)
  return studentHeaders(profileId, {
    'x-auth-account-id': accountId,
    'x-auth-kids-context': 'student',
    'x-auth-profile-name': 'Sofia',
    ...(header ? { 'x-auth-institutions': header } : {}),
    ...extra,
  })
}

/** Uma criança com o vínculo de aluno e o Estúdio Completo (para publicar no Estúdio livre). */
export function kid(ctx: Ctx, links: (profileId: string) => InstitutionLinkClaim[]) {
  const profileId = randomUUID()
  const accountId = randomUUID()
  ctx.members.communitiesByUser.set(accountId, new Set(['estudio-completo']))
  return {
    profileId,
    accountId,
    headers: kidHeaders(ctx, profileId, accountId, links(profileId)),
  }
}

/** O Mural dos Criadores Kids (marcado `criadores`, como depois da migration `0027`). */
export async function seedCreatorsMural(ctx: Ctx, accessConfig?: AccessConfig) {
  ctx.members.fixturePersonalBand = 'construtor'
  const space = await ctx.repo.createSpace({
    slug: 'mural-dos-criadores',
    wallKind: 'criadores',
    name: 'Mural dos Criadores',
    description: null,
    iconUrl: null,
    audience: 'kids',
    accessConfig: accessConfig ?? {
      visibility: 'community_gated',
      courses: [],
      communities: ['mural-dos-criadores'],
      roles: [],
    },
    requiresApproval: true,
    teaserWhenLocked: true,
    status: 'active',
  })
  const channel = await ctx.repo.createChannel(space.id, {
    slug: 'parede',
    name: 'Parede',
    topic: null,
    accessConfig: null,
    postingPolicy: 'staff_only',
    requiresApproval: null,
    status: 'active',
  })
  return { space, channel }
}

/** Publica um jogo do Estúdio livre num mural (prepare + finalização, como o BFF). */
export function publishFree(
  ctx: Ctx,
  headers: Record<string, string>,
  spaceSlug: string,
  extra: Record<string, unknown> = {},
) {
  return publishStudioRequest(
    ctx.app,
    jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
      headers,
      body: {
        spaceSlug,
        title: 'Meu jogo livre',
        description: 'Fiz no Estúdio Completo!',
        coverImageUrl: 'https://cdn.example.com/capa.png',
        playId: randomUUID(),
        clientIdempotencyKey: randomUUID(),
        ...extra,
      },
    }),
  )
}

export function publishApprovedFree(
  ctx: Ctx,
  headers: Record<string, string>,
  spaceSlug: string,
  extra: Record<string, unknown> = {},
) {
  return publishApprovedStudioRequest(
    ctx.app,
    jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
      headers,
      body: {
        spaceSlug,
        title: 'Meu jogo livre',
        description: 'Fiz no Estúdio Completo!',
        coverImageUrl: 'https://cdn.example.com/capa.png',
        playId: randomUUID(),
        clientIdempotencyKey: randomUUID(),
        ...extra,
      },
    }),
  )
}

export async function json<T>(res: Response): Promise<T> {
  return (await res.json()) as T
}

/** O canal do servidor pelo slug (o fake da estrutura). */
export function channelOf(ctx: Ctx, spaceSlug: string, channelSlug: string) {
  const space = ctx.repo.spaces.find((s) => s.slug === spaceSlug)
  const channel = ctx.repo.channels.find((c) => c.spaceId === space?.id && c.slug === channelSlug)
  if (!channel) throw new Error(`canal ${spaceSlug}/${channelSlug} não existe`)
  return channel
}

/** Comenta e aprova (a pré-moderação Kids), devolvendo o id do comentário visível. */
export async function approvedComment(
  ctx: Ctx,
  headers: Record<string, string>,
  threadId: string,
  body = 'Que jogo legal!',
  attachmentIds: string[] = [],
) {
  const res = await ctx.app.handle(
    jsonRequest('POST', `/hub/threads/${threadId}/comments`, {
      headers,
      body: { body, ...(attachmentIds.length ? { attachmentIds } : {}) },
    }),
  )
  if (res.status !== 201) throw new Error(`comentário ${res.status}: ${await res.text()}`)
  const { id } = await json<{ id: string }>(res)
  const approved = await ctx.app.handle(
    jsonRequest('POST', `/hub/admin/comments/${id}/approve`, { headers: adminHeaders() }),
  )
  if (approved.status !== 200) throw new Error(`aprovar ${approved.status}`)
  return id
}
