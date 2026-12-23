/**
 * A sala online de verdade para o ensaio no navegador (`studio/e2e/multiplayer-editor-online`):
 * o editor real do Estúdio, em duas janelas, abre e joga a mesma sala pelo caminho de produção.
 *
 * - BFF de verdade (`member-shell/src/routes/multiplayer.ts`), servido aqui para as pessoas da equipe
 *   do ensaio (em cada navegador, uma abre a sala e a outra entra com o código);
 * - borda de verdade (`api-gateway` em processo próprio, com o `gateway.config.ts` real, o bilhete
 *   de upgrade e a origem do editor do ensaio);
 * - serviço de salas de verdade (Postgres e Redis descartáveis, kernel certificado e a compilação
 *   do projeto salvo no servidor).
 *
 * Só o que vem de fora fica de mentira: a sessão do app (a pessoa do ensaio), o Members (o bilhete da
 * cópia guardada) e o R2 (o armazenamento atrás dos endereços assinados). A cópia guardada na conta
 * de cada pessoa é o mesmo projeto que o editor importa (`labProject`), selada com o id que o
 * editor deu.
 *
 * Uso: `bun --no-env-file packages/multiplayer/tests/e2e/online-stack.ts`, com
 * `MP_ONLINE_STACK_PORT` (porta do BFF) e `MP_ONLINE_STACK_ORIGIN` (a origem do editor). Sem
 * `MP_TEST_DATABASE_URL`, sobe Postgres e Redis descartáveis (Docker) e os apaga ao sair.
 */

import { STUDIO_SEALED_STORAGE_READER } from '@sistemazero/core/creations/studio-sealed-storage'
import { createDisposableServices } from '../../../../scripts/multiplayer/disposable-services'
import type { CallOpts, GatewayResponse } from '../../../member-shell/src/server/gateway'
import { labProject } from '../../../studio/e2e/fixtures/multiplayer-editor-lab/labProject'
import type { MultiplayerActor } from '../../src/domain/actor'
import { jwtFor, memberShellProof, startGateway } from '../helpers/gateway-process'
import { teamActor } from '../helpers/room-service'
import { startRooms } from '../helpers/rooms-app'
import {
  type SealedProject,
  SIGNATURE,
  sealProject,
  startSealedStorage,
} from '../helpers/sealed-project'

// As rotas do BFF são do servidor do Next (`server-only`); aqui o processo já é o servidor.
Bun.plugin({
  name: 'server-only',
  setup(build) {
    build.module('server-only', () => ({ exports: {}, loader: 'object' }))
  },
})
const { createMultiplayerRoutes } = await import('../../../member-shell/src/routes/multiplayer')

const port = Number(process.env.MP_ONLINE_STACK_PORT ?? 5410)
const editorOrigin = process.env.MP_ONLINE_STACK_ORIGIN ?? 'http://127.0.0.1:5196'
const REVISION = 1

const cleanups: (() => Promise<void>)[] = []
async function shutdown(code: number): Promise<never> {
  for (const cleanup of cleanups.reverse()) await cleanup().catch(() => undefined)
  process.exit(code)
}
process.on('SIGTERM', () => void shutdown(0))
process.on('SIGINT', () => void shutdown(0))

if (!process.env.MP_TEST_DATABASE_URL) {
  const services = await createDisposableServices()
  cleanups.push(() => services.dispose())
  process.env.MP_TEST_DATABASE_URL = services.databaseUrl
  process.env.MP_TEST_REDIS_URL = services.redisUrl
  process.env.MP_TEST_NAMESPACE = services.namespace
}

/** O R2 de mentira: as cópias seladas entram aqui quando o editor pede a sala. */
const objects = new Map<string, Uint8Array>()
const storage = startSealedStorage(objects)
cleanups.push(() => storage.stop())
// O Python do analisador (MP-22), quando o ensaio é de um projeto Python.
const pythonExecutable = process.env.STUDIO_MULTIPLAYER_PYTHON || undefined
const rooms = await startRooms({ savedProjectStorageBaseUrl: storage.base, pythonExecutable })
cleanups.push(() => rooms.dispose())
let gateway = await startGateway(rooms.endpoint, { socketOrigins: [editorOrigin] })
cleanups.push(() => gateway.stop())
const gatewayPort = Number(new URL(gateway.url).port)

/**
 * A queda da borda no meio da partida: o processo da borda sai (os sockets caem como numa queda de
 * rede) e volta no MESMO endereço depois de `ms`. A sala guarda os lugares por 60 s.
 */
let outage: Promise<void> | null = null
function dropGateway(ms: number) {
  outage ??= (async () => {
    await gateway.stop()
    await Bun.sleep(ms)
    gateway = await startGateway(rooms.endpoint, {
      socketOrigins: [editorOrigin],
      port: gatewayPort,
    })
  })().finally(() => {
    outage = null
  })
}

/**
 * As pessoas da equipe do ensaio. Cada navegador usa a sua dupla (Chromium `a`/`b`, Firefox
 * `c`/`d`): uma pessoa só hospeda uma sala por vez, e a sala de um navegador não pode barrar o
 * outro.
 */
const people = new Map<string, MultiplayerActor>()
/** A pessoa do ensaio pelo nome (uma letra), criada na primeira vez: cada caso usa a sua dupla. */
function personNamed(name: string): MultiplayerActor | null {
  if (!/^[a-z]$/.test(name)) return null
  let actor = people.get(name)
  if (!actor) {
    actor = teamActor()
    people.set(name, actor)
  }
  return actor
}

/**
 * A cópia guardada na conta de cada pessoa, uma por projeto do editor dela (o id é o que o editor
 * deu): a nuvem guarda o projeto aberto na conta de quem o abriu.
 */
const saved = new Map<string, SealedProject>()
/**
 * O que o editor guardou na nuvem (`/ensaio/guardar`): a bancada do Turtle manda o projeto aberto,
 * como o salvamento do editor. Sem isso, a cópia é o projeto Jogo 2D do laboratório.
 */
const uploaded = new Map<
  string,
  { formatVersion: number; assets?: unknown[] } & Record<string, unknown>
>()
function savedCopy(actor: MultiplayerActor, itemId: string): SealedProject {
  const known = saved.get(`${actor.subjectId}:${itemId}`)
  if (known) return known
  const sealed = sealProject(
    uploaded.get(`${actor.subjectId}:${itemId}`) ?? { ...labProject(), id: itemId },
    { userId: actor.subjectId, audience: 'kids', itemId },
  )
  for (const [key, bytes] of sealed.objects) objects.set(key, bytes)
  saved.set(`${actor.subjectId}:${itemId}`, sealed)
  return sealed
}

/** O bilhete que o Members dá à dona da cópia (a baixa com o leitor selado, fonte `legacy`). */
function ticketOf(itemId: string, sealed: SealedProject) {
  const at = new Date().toISOString()
  return {
    storageKey: sealed.manifestKey,
    revision: REVISION,
    bytes: sealed.receipt.manifestBytes,
    summary: {
      tool: 'studio',
      itemId,
      name: 'Coleta da família',
      kind: null,
      revision: REVISION,
      bytes: sealed.receipt.manifestBytes,
      formatVersion: sealed.receipt.requirements.projectFormat,
      updatedAt: at,
      syncedAt: at,
    },
    parts: sealed.parts.map((part) => ({ storageKey: part.storageKey, ...part.ref })),
    studioSealReceipt: sealed.receipt,
    creationSource: 'legacy',
  }
}

const signed = (key: string) =>
  `${storage.base}${key.split('/').map(encodeURIComponent).join('/')}?${SIGNATURE}`

/** O BFF de uma pessoa da equipe, falando com a borda real. */
function bff(actor: MultiplayerActor) {
  const call = async (
    path: string,
    opts: { method?: string; body?: unknown; headers?: Record<string, string> },
    dual: boolean,
  ) => {
    const body = opts.body === undefined ? undefined : JSON.stringify(opts.body)
    const method = opts.method ?? 'GET'
    const response = await fetch(`${gateway.url}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${jwtFor(actor)}`,
        'content-type': 'application/json',
        ...opts.headers,
        ...(dual
          ? memberShellProof({
              method,
              path,
              body: body ?? '',
              idempotencyKey: opts.headers?.['idempotency-key'],
            })
          : {}),
      },
      body,
    })
    return { status: response.status, body: await response.json().catch(() => null) }
  }
  const regularSessionId = crypto.randomUUID()
  return createMultiplayerRoutes({
    session: {
      audience: 'kids',
      getSession: async () => ({
        id: actor.subjectId,
        email: '',
        firstName: 'Equipe',
        lastName: '',
        role: actor.role,
        status: 'active',
        sessionExpiresAt: new Date(Date.now() + 600_000).toISOString(),
        regularSessionId,
      }),
    },
    gateway: {
      gatewayFetch: (path, opts) => call(path, opts, false),
      gatewayFetchDual: (path, opts) => call(path, opts, true),
      // Só a cópia V1 existe no ensaio: o transporte canônico manda reabrir pelo V1.
      gatewayFetchHmac: async <T = unknown>(_path: string, _opts: CallOpts = {}) =>
        ({
          status: 409,
          body: {
            error: { code: 'CREATION_REOPEN_REQUIRED' },
            details: { creationSource: 'legacy' },
          },
        }) as GatewayResponse<T>,
    },
    // O Members dá a cada pessoa o bilhete da cópia guardada NA CONTA DELA.
    members: {
      getCreationDownload: async (tool, itemId, reader) =>
        tool === 'studio' && reader === STUDIO_SEALED_STORAGE_READER
          ? { status: 200, body: ticketOf(itemId, savedCopy(actor, itemId)) }
          : { status: 404, body: { error: { code: 'NOT_FOUND' } } },
    },
    presignGet: async (storageKey) => signed(storageKey),
    socketUrl: () => gateway.url,
  })
}
const routes = new Map<string, ReturnType<typeof bff>>()
function routesOf(name: string) {
  const actor = personNamed(name)
  if (!actor) return null
  let person = routes.get(name)
  if (!person) {
    person = bff(actor)
    routes.set(name, person)
  }
  return person
}

const cors = {
  'access-control-allow-origin': editorOrigin,
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type, idempotency-key, x-pessoa-do-ensaio',
  'access-control-max-age': '600',
  vary: 'origin',
}
const ROOM = /^\/api\/multiplayer\/salas\/([^/]+)\/(entrada|jogo|fim)$/

const server = Bun.serve({
  port,
  hostname: '127.0.0.1',
  async fetch(request) {
    const url = new URL(request.url)
    if (url.pathname === '/healthz') return new Response('ok')
    if (url.pathname === '/ensaio/borda/cair' && request.method === 'POST') {
      const ms = Number(url.searchParams.get('ms') ?? '0')
      if (!Number.isInteger(ms) || ms < 0 || ms > 55_000) return new Response('ms', { status: 400 })
      dropGateway(ms)
      return new Response('caiu')
    }
    if (url.pathname === '/ensaio/guardar' && request.method === 'POST') {
      const body = (await request.json().catch(() => null)) as {
        pessoa?: string
        project?: { id?: unknown; formatVersion?: unknown } & Record<string, unknown>
      } | null
      const actor = personNamed(body?.pessoa ?? '')
      const project = body?.project
      if (
        !actor ||
        !project ||
        typeof project.id !== 'string' ||
        typeof project.formatVersion !== 'number'
      )
        return new Response('projeto', { status: 400 })
      const key = `${actor.subjectId}:${project.id}`
      uploaded.set(key, project as { formatVersion: number } & Record<string, unknown>)
      saved.delete(key)
      return new Response('guardado')
    }
    if (url.pathname === '/ensaio/borda' && request.method === 'GET')
      return new Response(outage ? 'fora' : 'no-ar')
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (request.headers.get('origin') !== editorOrigin)
      return new Response('origem', { status: 403 })
    const person = routesOf(request.headers.get('x-pessoa-do-ensaio') ?? '')
    if (!person) return new Response('pessoa', { status: 401, headers: cors })
    // O pedido como chega ao BFF do app: o mesmo corpo e os cabeçalhos que ele lê.
    const forwarded = new Request(`https://kids.staging.sistemazero.test${url.pathname}`, {
      method: request.method,
      headers: Object.fromEntries(
        ['content-type', 'idempotency-key']
          .map((name) => [name, request.headers.get(name)] as const)
          .filter((entry): entry is readonly [string, string] => entry[1] !== null),
      ),
      body: request.method === 'GET' ? undefined : await request.arrayBuffer(),
    })
    const match = ROOM.exec(url.pathname)
    const context = { params: Promise.resolve({ roomId: decodeURIComponent(match?.[1] ?? '') }) }
    let response: Response
    try {
      if (url.pathname === '/api/multiplayer/salas' && request.method === 'POST')
        response = await person.rooms.POST(forwarded)
      else if (match?.[2] === 'entrada' && request.method === 'POST')
        response = await person.admission.POST(forwarded, context)
      else if (match?.[2] === 'jogo' && request.method === 'GET')
        response = await person.artifact.GET(forwarded, context)
      else if (match?.[2] === 'fim' && request.method === 'POST')
        response = await person.close.POST(forwarded, context)
      else return new Response('rota', { status: 404, headers: cors })
    } catch (error) {
      // A borda fora do ar (a queda do ensaio): o BFF do app responde 503, e o navegador tenta de novo.
      console.error('[ensaio online] o BFF falhou', error)
      return Response.json(
        { error: { code: 'SERVICE_UNAVAILABLE' } },
        { status: 503, headers: cors },
      )
    }
    const headers = new Headers(response.headers)
    for (const [name, value] of Object.entries(cors)) headers.set(name, value)
    return new Response(response.body, { status: response.status, headers })
  },
})
cleanups.push(async () => {
  server.stop(true)
})
console.log(`[ensaio online] BFF em http://127.0.0.1:${port}, borda em ${gateway.url}`)
