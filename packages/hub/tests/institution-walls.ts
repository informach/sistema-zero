import { randomUUID } from 'node:crypto'
import {
  formatInstitutionLinksHeader,
  type InstitutionKind,
  type InstitutionLinkClaim,
  type InstitutionStatus,
  institutionWallSlug,
} from '@sistemazero/core/institutions'
import type { AccessConfig } from '../src/domain/access/access-config'
import {
  adminHeaders,
  type buildApp,
  jsonRequest,
  publishStudioRequest,
  studentHeaders,
  TEST_INTERNAL_API_TOKEN,
} from './helpers'

/**
 * Montagem comum dos testes do mural de cada instituição (Famílias e Escolas, lote 17): a
 * sincronização (como o `institutions` faz pela borda), os cabeçalhos com os vínculos (como a borda
 * escreve a partir do token) e a publicação do Estúdio livre num mural.
 */
export type Ctx = ReturnType<typeof buildApp>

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
  const space = await ctx.repo.createSpace({
    slug: 'mural-dos-criadores',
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
