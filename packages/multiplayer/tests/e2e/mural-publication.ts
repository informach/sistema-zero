/**
 * MP-45 (ensaio do Mural, `online-stack.ts` com `MP_ONLINE_STACK_MURAL=1`): o jogo de uma criança
 * publicado no Mural dos Criadores, com as peças que a publicação tem em produção, para a sala do
 * jogo de OUTRO autor abrir a partir dele no navegador.
 *
 * - O serviço de versões do studio-runtime: as funções do Worker (`publicationCommand`,
 *   `currentPublishedPublication`, `pinRoomRevision`, `serveRoomSource`, `serveRoomLease`) sobre o
 *   balde em memória dos testes do runtime, com a mesma régua de rotas e de token do Worker
 *   (`runtimeFetch`). Ele mora no MESMO endereço do studio-runtime do ensaio (o da foto do Mundo
 *   3D): o serviço de salas só lê a fonte e o lease na origem exata do runtime do ambiente.
 * - O bucket PRIVADO do R2 do app (`privateObjects`): o recibo de propriedade
 *   (`studio/publication-owners/kids/<id>.json`, o que o BFF grava antes de publicar) e o retrato
 *   jogável (`studio/play/<id>.json`), que o `/jogar/<id>` lê.
 * - O Hub de mentira (`startMuralHub`): o servidor `mural-dos-criadores`, o canal `parede` e o post
 *   da vitrine (as leituras que o Mural do app Kids faz pela borda, com o token interno que a borda
 *   injeta), a visibilidade do link público (`/hub/internal/studio-play/<id>`) e a pergunta do
 *   Members sobre o autor (`checkPlay`, a porta do `HostedPlayService`).
 * - Tirar do Mural (`withdraw`): o post fica escondido e o aviso vai às salas pela rota real da
 *   MP-25 (`sendPublicationWithdrawal`, como o Hub faz na moderação).
 *
 * A extensão Multiplayer ainda está na lista das que não saíram (`STUDIO_UNRELEASED_EXTENSION_IDS`):
 * no produto de hoje ninguém publica um jogo com ela. O ensaio grava a publicação direto nas peças
 * (como o BFF gravaria depois do lançamento) para a sala ser provada pela tela; o `/jogar/<id>`
 * continua recusando o jogo, e o ensaio mostra essa trava.
 */

import { createHash, randomUUID } from 'node:crypto'
import { sendPublicationWithdrawal } from '@sistemazero/core/multiplayer/publication-withdrawal'
import {
  STUDIO_ROOM_LEASE_PATH,
  STUDIO_ROOM_SOURCE_PATH,
} from '@sistemazero/core/studio/artifact-authorization'
import type {
  HubChannelView,
  HubPage,
  HubSpaceView,
  HubThreadView,
} from '../../../member-shell/src/lib/types'
import type { HostedPlayAuthorLookup } from '../../../members/src/application/studio/hosted-play.service'
import {
  currentPublishedPublication,
  currentPublishedSource,
  PublicationError,
  publicationCommand,
  publishedStatus,
} from '../../../studio-runtime/src/publications'
import {
  pinRoomRevision,
  serveRoomLease,
  serveRoomSource,
} from '../../../studio-runtime/src/room-pins'
import { isRuntimeAuthorized } from '../../../studio-runtime/src/runtime-auth'
import { memoryArtifactBucket } from '../../../studio-runtime/tests/artifact-bucket'

const encoder = new TextEncoder()
const sha256 = (text: string) => createHash('sha256').update(text).digest('hex')

/** O servidor do Mural dos Criadores e o canal da parede (os nomes que o app Kids procura). */
const MURAL_SLUG = 'mural-dos-criadores'
const WALL_SLUG = 'parede'
/** A faixa das crianças do ensaio (a do `platform-context` do Members de mentira). */
const BAND = 'inventor' as const

export interface MuralAuthor {
  /** O perfil da criança autora (o `authorId` do post). */
  readonly profileId: string
  /** A conta da família dela (o `authorAccountId` do post). */
  readonly accountId: string
  /** O apelido público (o nome que o Mural mostra). */
  readonly nickname: string
}

interface Post {
  readonly id: string
  readonly playId: string
  readonly title: string
  readonly author: MuralAuthor
  readonly createdAt: string
  visible: boolean
}

export interface MuralPublications {
  /** O bucket privado do R2 do app (as chaves que o member-shell lê). */
  readonly privateObjects: Map<string, Uint8Array>
  /** A pergunta do Members ao Hub: o post visível e o autor (a porta do `HostedPlayService`). */
  readonly authorLookup: HostedPlayAuthorLookup
  /**
   * Publica o projeto da criança no Mural, como o BFF faz depois de o Hub aceitar: a revisão no
   * serviço de versões, o retrato jogável, o recibo de propriedade e o post visível.
   */
  publish(input: {
    readonly author: MuralAuthor
    readonly project: { readonly id: string; readonly name: string } & Record<string, unknown>
    /** A origem do app que publica (a `parentOrigin` da revisão). */
    readonly appOrigin: string
  }): Promise<{ readonly playId: string; readonly title: string }>
  /** Tira o post do Mural e avisa as salas abertas com ele (o Hub, na moderação). */
  withdraw(playId: string, rooms: { url: string; token: string }): Promise<boolean>
  /**
   * As rotas do studio-runtime do ensaio que são da publicação (`null`: a rota não é daqui). A
   * mesma régua do Worker: `/v1/publications` com o token do runtime; as capacidades da sala sem
   * token (são assinadas por ele).
   */
  runtimeFetch(request: Request, runtimeToken: string): Promise<Response | null>
  /**
   * O Hub de mentira atrás da borda (`HUB_URL`): as leituras do Mural que o app Kids faz e a
   * visibilidade do link público, com o token interno que a borda injeta (`HUB_INTERNAL_TOKEN`).
   */
  startHub(internalToken: string): { readonly url: string; stop(): Promise<void> }
}

export function createMuralPublications(): MuralPublications {
  const storage = memoryArtifactBucket()
  const privateObjects = new Map<string, Uint8Array>()
  const posts = new Map<string, Post>()

  const authorLookup: HostedPlayAuthorLookup = {
    async checkPlay(playId, audience) {
      const post = posts.get(playId.toLowerCase())
      if (!post || audience !== 'kids') return { visible: false, authorId: null }
      return post.visible
        ? {
            visible: true,
            authorId: post.author.profileId,
            authorAccountId: post.author.accountId,
          }
        : { visible: false, authorId: null }
    },
  }

  /** O post como o Hub o mostra na parede (a view do aluno; o BFF redige o autor depois). */
  function threadOf(
    post: Post,
    channelId: string,
  ): HubThreadView & { authorKind: 'learner_profile' } {
    return {
      id: post.id,
      version: 1,
      channelId,
      authorId: post.author.profileId,
      authorKind: 'learner_profile',
      authorPublic: false,
      title: post.title,
      slug: post.playId,
      body: '',
      isPinned: false,
      isLocked: false,
      status: 'visible',
      pending: false,
      commentCount: 0,
      isShowcase: true,
      authorDisplayName: post.author.nickname,
      coverImageUrl: null,
      playId: post.playId,
      playsCount: 0,
      reactions: [],
      attachments: [],
      lastActivityAt: post.createdAt,
      createdAt: post.createdAt,
      editedAt: null,
    }
  }

  const spaceId = randomUUID()
  const channelId = randomUUID()
  const space: HubSpaceView = {
    audienceBand: BAND,
    id: spaceId,
    slug: MURAL_SLUG,
    name: 'Mural dos Criadores',
    description: null,
    iconUrl: null,
    audience: 'kids',
    locked: false,
    canInteract: true,
  }
  const channel: HubChannelView = {
    id: channelId,
    spaceId,
    slug: WALL_SLUG,
    name: 'Mural dos Criadores',
    topic: null,
    postingPolicy: 'members',
    requiresApproval: true,
    hasUnread: false,
    unreadCount: 0,
  }
  const notFound = () => Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })

  /** Uma leitura do Hub (o caminho como a borda repassa, intacto). */
  function hubRoute(request: Request): Response {
    const url = new URL(request.url)
    const path = url.pathname
    const visible = [...posts.values()].filter((post) => post.visible).reverse()
    if (request.method === 'GET' && path === '/hub/spaces') return Response.json({ items: [space] })
    if (request.method === 'GET' && path === `/hub/spaces/${MURAL_SLUG}`)
      return Response.json(space)
    if (request.method === 'GET' && path === `/hub/spaces/${MURAL_SLUG}/channels`)
      return Response.json({ items: [channel] })
    if (request.method === 'GET' && path === `/hub/channels/${channelId}/threads`) {
      // A prateleira do tema do mês não tem jogo no ensaio.
      const items = url.searchParams.has('challenge')
        ? []
        : visible.map((post) => threadOf(post, channelId))
      const page: HubPage<HubThreadView> = {
        audienceBand: BAND,
        items,
        nextCursor: null,
        hasMore: false,
      }
      return Response.json(page)
    }
    if (request.method === 'POST' && path === `/hub/channels/${channelId}/seen`)
      return Response.json({ ok: true })
    if (request.method === 'GET' && path === '/hub/my-threads') return Response.json({ items: [] })
    const play = /^\/hub\/internal\/studio-play\/([0-9a-f-]{36})$/i.exec(path)
    if (request.method === 'GET' && play) {
      const post = posts.get((play[1] ?? '').toLowerCase())
      // O link público de um post do Kids (sem `audience=adult`): visível, com o apelido do autor.
      if (!post?.visible || url.searchParams.get('audience') === 'adult')
        return Response.json({ visible: false })
      return Response.json({ visible: true, authorDisplayName: post.author.nickname })
    }
    return notFound()
  }

  return {
    privateObjects,
    authorLookup,
    startHub(internalToken) {
      const server = Bun.serve({
        port: 0,
        hostname: '127.0.0.1',
        async fetch(request) {
          if (new URL(request.url).pathname === '/health') return new Response('ok')
          // A borda injeta o token interno do Hub em toda rota `/hub/*` (a defesa em profundidade).
          if (request.headers.get('x-internal-token') !== internalToken)
            return Response.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
          if (request.method !== 'GET') await request.arrayBuffer().catch(() => undefined)
          return hubRoute(request)
        },
      })
      return {
        url: server.url.origin,
        async stop() {
          server.stop(true)
        },
      }
    },
    async publish({ author, project, appOrigin }) {
      const playId = randomUUID()
      const source = JSON.stringify(project)
      await publicationCommand(storage.bucket, {
        operation: 'promote-classic',
        playId,
        owner: sha256(`autor:${author.profileId}`),
        projectId: project.id,
        parentOrigin: appOrigin,
        source,
        expectedVersion: 0,
        requestId: randomUUID(),
      })
      privateObjects.set(`studio/play/${playId}.json`, encoder.encode(source))
      privateObjects.set(
        `studio/publication-owners/kids/${playId}.json`,
        encoder.encode(
          JSON.stringify({
            playId,
            authorId: author.profileId,
            audience: 'kids',
            createdAt: Date.now(),
          }),
        ),
      )
      posts.set(playId, {
        id: randomUUID(),
        playId,
        title: project.name,
        author,
        createdAt: new Date().toISOString(),
        visible: true,
      })
      return { playId, title: project.name }
    },
    async withdraw(playId, rooms) {
      const post = posts.get(playId.toLowerCase())
      if (!post) return false
      post.visible = false
      return sendPublicationWithdrawal(rooms, { publicationId: post.playId, reason: 'hidden' })
    },
    async runtimeFetch(request, runtimeToken) {
      const url = new URL(request.url)
      if (url.pathname.startsWith(STUDIO_ROOM_SOURCE_PATH))
        return serveRoomSource(request, storage.bucket, {
          secrets: [runtimeToken],
          now: Date.now(),
        })
      if (url.pathname.startsWith(STUDIO_ROOM_LEASE_PATH))
        return serveRoomLease(request, storage.bucket, { secrets: [runtimeToken], now: Date.now() })
      if (url.pathname !== '/v1/publications') return null
      if (request.method !== 'POST')
        return Response.json({ ok: false, code: 'INVALID_REQUEST' }, { status: 404 })
      if (!isRuntimeAuthorized(request, runtimeToken))
        return Response.json({ ok: false, code: 'INVALID_REQUEST' }, { status: 401 })
      const noStore = { headers: { 'Cache-Control': 'no-store' } }
      try {
        const body = (await request.json()) as { operation?: unknown; playId?: unknown }
        if (body.operation === 'room-pin')
          return Response.json(
            await pinRoomRevision(storage.bucket, body, {
              secret: runtimeToken,
              origin: url.origin,
              now: Date.now(),
            }),
            noStore,
          )
        if (body.operation === 'resolve-status' && typeof body.playId === 'string')
          return Response.json(await publishedStatus(storage.bucket, body.playId), noStore)
        if (body.operation === 'resolve' && typeof body.playId === 'string')
          return Response.json(await currentPublishedSource(storage.bucket, body.playId), noStore)
        if (body.operation === 'resolve-metadata' && typeof body.playId === 'string')
          return Response.json(
            await currentPublishedPublication(storage.bucket, body.playId),
            noStore,
          )
        return Response.json(await publicationCommand(storage.bucket, body), noStore)
      } catch (error) {
        if (error instanceof PublicationError)
          return Response.json(
            { error: { message: error.message } },
            { status: error.status, ...noStore },
          )
        console.error('[ensaio online] o serviço de versões do ensaio falhou', error)
        return Response.json({ ok: false, code: 'INVALID_REQUEST' }, { status: 500 })
      }
    },
  }
}
