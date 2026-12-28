/**
 * O ensaio no navegador das telas do responsável (MP-47) e do Admin (MP-48), no padrão da sala
 * online (`online-stack.ts`):
 *
 * - serviço de salas de verdade (Postgres e Redis descartáveis, kernel certificado), com salas
 *   abertas e gente jogando por socket (o SDK de verdade, como nos testes da sala);
 * - borda de verdade (`api-gateway` em processo próprio, com o `gateway.config.ts` real): o
 *   responsável entra pela sessão regular (`sid` no token) e a equipe pelo papel do token;
 * - BFFs de verdade: o do Família (`member-shell/src/routes/multiplayer-guardian-rooms.ts`) e o do
 *   Admin (`admin/src/server/multiplayer-admin.ts`, com a lista cadastrada de operações);
 * - as telas de verdade (`SalasDeJogo` do Família e `MultiplayerClient` do Admin), empacotadas aqui
 *   e montadas numa página simples (sem o Next em volta).
 *
 * Só o que vem de fora fica de mentira: as sessões dos apps (o responsável e a equipe), o Members
 * (a guarda, o apelido público e o direito de abrir salas resolvido, MP-47/48 de 28/12), o Auth do
 * Admin (os nomes reais e a busca por nome) e o Hub da fila das publicações (o estado de revisão
 * de cada post e as ações aprovar e retirar; retirar avisa o serviço de salas pela rota real do
 * MP-25, como o Hub de verdade).
 *
 * Uso: `bun --no-env-file packages/multiplayer/tests/e2e/supervision-stack.ts`, com
 * `MP_SUPERVISION_STACK_PORT`. Sem `MP_TEST_DATABASE_URL`, sobe Postgres e Redis descartáveis
 * (Docker) e os apaga ao sair. `GET /ensaio/estado` diz o que o banco tem agora.
 */

import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import type { HostingRights } from '@sistemazero/core/multiplayer/hosting-rights'
import { sendPublicationWithdrawal } from '@sistemazero/core/multiplayer/publication-withdrawal'
import { createDisposableServices } from '../../../../scripts/multiplayer/disposable-services'
import type { CallOpts, GatewayResponse } from '../../../admin/src/server/gateway'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import type { MultiplayerActor } from '../../src/domain/actor'
import type { HostingRightsReader } from '../../src/domain/ports/hosting-rights.port'
import type { PlayPeople } from '../../src/domain/ports/play-people.port'
import { jwtFor, startGateway } from '../helpers/gateway-process'
import { key, publicationRequest, teamActor } from '../helpers/room-service'
import { manifestFor, Player, post, REVOCATION_TOKEN, startRooms } from '../helpers/rooms-app'

// As rotas dos BFFs são do servidor do Next (`server-only`); aqui o processo já é o servidor.
Bun.plugin({
  name: 'server-only',
  setup(build) {
    build.module('server-only', () => ({ exports: {}, loader: 'object' }))
  },
})
const { createMultiplayerGuardianRoomsRoutes } = await import(
  '../../../member-shell/src/routes/multiplayer-guardian-rooms'
)
const { createMultiplayerAdminHandler } = await import(
  '../../../admin/src/server/multiplayer-admin'
)

const port = Number(process.env.MP_SUPERVISION_STACK_PORT ?? 5420)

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

/** As pessoas do ensaio: a família Souza (o responsável, Ana e Leo), Tigre Azul 12 e a equipe. */
const guardian: MultiplayerActor = (() => {
  const id = randomUUID()
  return { subjectId: id, accountId: id, role: 'customer', delegatedSession: false }
})()
const guardianSession = randomUUID()
const ana = teamActor()
const leo = teamActor()
const tigre = teamActor()
/** MP-48 (28/12): Caio publica "Pulo do sapo"; a equipe retira a publicação pela fila. */
const caio = teamActor()
/** MP-48 (28/12): Duda abre "Labirinto" e encerra (a aba Encerradas começa com uma linha). */
const duda = teamActor()
const staff = teamActor('admin')

/** O Members de mentira: a guarda do responsável sobre Ana e Leo e o apelido de Tigre. */
const people: PlayPeople = {
  async publicNicknames(ids) {
    return new Map(ids.map((id) => [id, id === tigre.subjectId ? 'Tigre Azul 12' : null]))
  },
  async isGuardian({ accountId, profileId }) {
    return (
      accountId === guardian.accountId &&
      (profileId === ana.subjectId || profileId === leo.subjectId)
    )
  },
}

/** O Auth de mentira do Admin: os nomes reais e a família de cada id. */
const directory = new Map<string, { name: string; first: string; last: string; account: string }>([
  [ana.subjectId, { name: 'Ana', first: 'Ana', last: '', account: guardian.accountId }],
  [leo.subjectId, { name: 'Leo', first: 'Leo', last: '', account: guardian.accountId }],
  [guardian.accountId, { name: '', first: 'Paula', last: 'Souza', account: guardian.accountId }],
  [tigre.subjectId, { name: '', first: 'Bia', last: 'Prado', account: tigre.accountId }],
  [caio.subjectId, { name: '', first: 'Caio', last: 'Lima', account: caio.accountId }],
  [duda.subjectId, { name: '', first: 'Duda', last: 'Reis', account: duda.accountId }],
])

/**
 * MP-47/48 (28/12): o direito de abrir salas como o Members resolve. Ana tem o plano da família
 * por mais 60 dias; o de Leo, pela escola, acabou há 5 dias (as carências de 30 e 90 dias contam
 * desse fim). As datas são relativas a agora: o ensaio vale em qualquer dia.
 */
const DAY = 86_400_000
const startedAt = Date.now()
const leoEnd = new Date(startedAt - 5 * DAY)
const rightsOf: Record<string, HostingRights> = {
  [ana.subjectId]: {
    state: 'covered',
    accessEnd: new Date(startedAt + 60 * DAY).toISOString(),
    sources: ['family-plan'],
  },
  [leo.subjectId]: {
    state: 'ended',
    endedAt: leoEnd.toISOString(),
    saveUntil: new Date(leoEnd.getTime() + 30 * DAY).toISOString(),
    openUntil: new Date(leoEnd.getTime() + 90 * DAY).toISOString(),
    sources: ['school'],
  },
}
const hostingRights: HostingRightsReader = {
  async rightsOf(subject) {
    return rightsOf[subject.profileId] ?? { state: 'none' }
  },
}

const harness = await startRooms({ people, hostingRights })
cleanups.push(() => harness.dispose())
const gateway = await startGateway(harness.endpoint)
cleanups.push(() => gateway.stop())

/** Abre a sala com o nome do jogo (a fonte de teste o confere) e põe quem abriu no lugar dela. */
/** O Hub de mentira da fila das publicações: o post de cada publicação e o estado de revisão. */
const posts = new Map<string, { playId: string; status: 'pending' | 'visible' | 'hidden' }>()
const hubDecisions: { action: string; threadId: string; reason: string | null }[] = []

async function openRoom(author: MultiplayerActor, accountId: string, title: string) {
  const manifest = manifestFor(race2d, harness.kernelHash)
  harness.artifacts.register(manifest.rulesHash, race2d)
  const binding = harness.publications.register(
    manifest,
    { profileId: author.subjectId, accountId },
    title,
  )
  posts.set(randomUUID(), { playId: binding.publicationId.toLowerCase(), status: 'visible' })
  const created = await post<{ room: { roomId: string; generation: number } }>(
    harness,
    '/v1/rooms',
    author,
    { origin: publicationRequest(binding) },
    { 'idempotency-key': key() },
  )
  if (created.status !== 201) throw new Error(`sala recusada: ${created.body.error?.code}`)
  const host = new Player(harness, author)
  await host.join(created.body.room.roomId, created.body.room.generation)
  cleanups.push(async () => {
    await host.room?.leave(true).catch(() => undefined)
  })
  return created.body.room
}

// Ana abre "Coleta na floresta"; Tigre Azul 12 abre "Corrida no espaço" e Leo joga nela.
const anaRoom = await openRoom(ana, guardian.accountId, 'Coleta na floresta')
const tigreRoom = await openRoom(tigre, tigre.accountId, 'Corrida no espaço')
const caioRoom = await openRoom(caio, caio.accountId, 'Pulo do sapo')
const dudaRoom = await openRoom(duda, duda.accountId, 'Labirinto')
const dudaClosed = await post(harness, `/v1/rooms/${dudaRoom.roomId}/close`, duda, {
  generation: dudaRoom.generation,
})
if (dudaClosed.status !== 200) throw new Error(`a sala de Duda não fechou: ${dudaClosed.status}`)
const leoPlayer = new Player(harness, leo)
await leoPlayer.join(tigreRoom.roomId, tigreRoom.generation)
cleanups.push(async () => {
  await leoPlayer.room?.leave(true).catch(() => undefined)
})
// Leo denuncia a sala de Tigre (o motivo pronto da criança).
const reported = await post(harness, `/v1/rooms/${tigreRoom.roomId}/reports`, leo, {
  reason: 'unexpected-player',
})
if (reported.status !== 201) throw new Error(`denúncia recusada: ${reported.body.error?.code}`)

/** O cliente da borda de um app: o token da pessoa, como o `gatewayFetch` dos BFFs. */
function edgeOf(token: string) {
  return async (path: string, opts: CallOpts = {}): Promise<GatewayResponse<unknown>> => {
    const url = new URL(`${gateway.url}${path}`)
    for (const [name, value] of Object.entries(opts.query ?? {}))
      if (value !== undefined && value !== null) url.searchParams.set(name, String(value))
    const response = await fetch(url, {
      method: opts.method ?? 'GET',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      ...(opts.body === undefined ? {} : { body: JSON.stringify(opts.body) }),
    })
    return { status: response.status, body: await response.json().catch(() => null) }
  }
}

const familia = createMultiplayerGuardianRoomsRoutes({
  session: {
    getSession: async () => ({
      id: guardian.subjectId,
      email: '',
      firstName: 'Paula',
      lastName: 'Souza',
      role: 'customer',
      status: 'active',
      sessionExpiresAt: new Date(Date.now() + 600_000).toISOString(),
      regularSessionId: guardianSession,
    }),
  },
  gateway: { gatewayFetch: edgeOf(jwtFor(guardian, { sid: guardianSession })) },
})

/**
 * O Hub de mentira (MP-48, 28/12): o estado das publicações pelo `playId` e as duas ações. Retirar
 * marca a publicação como saída do Mural e avisa o serviço de salas pela rota privada real do
 * MP-25, como o Hub de verdade faz depois de gravar a decisão.
 */
async function hub(path: string, opts: CallOpts): Promise<GatewayResponse<unknown> | null> {
  if (path === '/hub/admin/showcase-plays') {
    const wanted = new Set(String(opts.query?.playIds ?? '').split(','))
    return {
      status: 200,
      body: {
        plays: [...posts.entries()]
          .filter(([, post]) => wanted.has(post.playId))
          .map(([threadId, post]) => ({
            playId: post.playId,
            threadId,
            status: post.status,
            audience: 'kids',
            createdAt: new Date(startedAt).toISOString(),
          })),
      },
    }
  }
  const action = /^\/hub\/admin\/threads\/([^/]+)\/(approve|hide)$/.exec(path)
  if (!action) return null
  const threadId = action[1] as string
  const post = posts.get(threadId)
  if (!post || opts.method !== 'POST')
    return { status: 404, body: { error: { code: 'NOT_FOUND' } } }
  const body = (opts.body ?? {}) as { reason?: string }
  hubDecisions.push({ action: action[2] as string, threadId, reason: body.reason ?? null })
  if (action[2] === 'approve') post.status = 'visible'
  else {
    post.status = 'hidden'
    harness.publications.withdraw(post.playId)
    await sendPublicationWithdrawal(
      { url: harness.endpoint, token: REVOCATION_TOKEN },
      { publicationId: post.playId, reason: 'hidden' },
    )
  }
  return { status: 200, body: { ok: true } }
}

const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const admin = createMultiplayerAdminHandler({
  gatewayFetch: async (path, opts) =>
    (await hub(path, opts)) ?? (await edgeOf(jwtFor(staff))(path, opts)),
  session: async () => ({ status: 'active', role: 'admin' }),
  profiles: async (ids) => ({
    status: 200,
    body: {
      profiles: ids.flatMap((id) => {
        const person = directory.get(id)
        return person?.name
          ? [{ id, accountUserId: person.account, name: person.name, publicProfileEnabled: false }]
          : []
      }),
    },
  }),
  users: async (ids) => ({
    status: 200,
    body: {
      users: ids.flatMap((id) => {
        const person = directory.get(id)
        return person && !person.name
          ? [
              {
                id,
                email: '',
                firstName: person.first,
                lastName: person.last,
                role: 'customer',
                status: 'active',
                phone: null,
                signupSource: null,
                passwordSet: true,
                version: 1,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
            ]
          : []
      }),
    },
  }),
  findPeople: async (q) => {
    const wanted = normalize(q)
    const ids = [...directory.entries()]
      .filter(([, person]) =>
        normalize(`${person.name} ${person.first} ${person.last}`).includes(wanted),
      )
      .map(([id]) => id)
    return { ids, truncated: false }
  },
  testAccounts: async () => ({ ids: [] }),
})

/** As telas de verdade, empacotadas para o navegador (sem o Next em volta). */
async function bundle(entry: string): Promise<string> {
  const built = await Bun.build({
    entrypoints: [fileURLToPath(new URL(entry, import.meta.url))],
    target: 'browser',
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  const output = built.outputs[0]
  if (!built.success || !output) throw new Error(`a tela não empacotou: ${built.logs.join('\n')}`)
  return output.text()
}
const scripts = {
  familia: await bundle('../../../familia/e2e-multiplayer/entrada.tsx'),
  admin: await bundle('../../../admin/e2e-multiplayer/entrada.tsx'),
}

/**
 * MP-48 (28/12): a folha de estilos de verdade do Admin (`admin/src/app/globals.css`, pelo mesmo
 * Tailwind do app), para o Axe medir o contraste e o foco das telas como a equipe as vê. O
 * Tailwind vem das dependências do Admin. Falhou: o ensaio não sobe.
 */
async function adminCss(): Promise<string> {
  const from = fileURLToPath(new URL('../../../admin/src/app/globals.css', import.meta.url))
  const adminRequire = createRequire(new URL('../../../admin/package.json', import.meta.url))
  const pluginPath = adminRequire.resolve('@tailwindcss/postcss')
  // O PostCSS é o que o plugin do Admin usa (dependência dele, não do Admin).
  const postcssPath = createRequire(pluginPath).resolve('postcss')
  const load = async (path: string) => (await import(pathToFileURL(path).href)).default
  const [postcss, tailwind] = await Promise.all([load(postcssPath), load(pluginPath)])
  const result = await postcss([tailwind({ base: dirname(dirname(dirname(from))) })]).process(
    await Bun.file(from).text(),
    { from },
  )
  return String(result.css)
}
const styles = { admin: await adminCss() }

const page = (script: 'familia' | 'admin', config: unknown) =>
  new Response(
    `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Ensaio</title>
<meta name="sz-session" content="${guardianSession}">
${script === 'admin' ? '<link rel="stylesheet" href="/ui/admin.css">' : ''}
<script>window.process = { env: { NODE_ENV: 'production' } }</script></head>
<body><main><div id="raiz"></div></main>
<script type="application/json" id="ensaio">${JSON.stringify(config)}</script>
<script type="module" src="/ui/${script}.js"></script></body></html>`,
    { headers: { 'content-type': 'text/html; charset=utf-8' } },
  )

const CHILDREN: Record<string, { profileId: string; name: string; irmaos: unknown[] }> = {
  ana: {
    profileId: ana.subjectId,
    name: 'Ana',
    irmaos: [{ id: leo.subjectId, name: 'Leo' }],
  },
  leo: {
    profileId: leo.subjectId,
    name: 'Leo',
    irmaos: [{ id: ana.subjectId, name: 'Ana' }],
  },
}
const GUARDIAN_ROOMS = /^\/api\/multiplayer\/responsavel\/criancas\/([^/]+)\/salas$/
const GUARDIAN_ACTION =
  /^\/api\/multiplayer\/responsavel\/criancas\/([^/]+)\/salas\/([^/]+)\/(encerrar|tirar)$/

/** O pedido como chega ao BFF do app: o mesmo corpo e os cabeçalhos que ele lê. */
async function forwarded(request: Request, url: URL) {
  return new Request(`https://app.ensaio.test${url.pathname}${url.search}`, {
    method: request.method,
    headers: Object.fromEntries(
      ['content-type', 'x-sz-session']
        .map((name) => [name, request.headers.get(name)] as const)
        .filter((entry): entry is readonly [string, string] => entry[1] !== null),
    ),
    body: request.method === 'GET' ? undefined : await request.arrayBuffer(),
  })
}

const server = Bun.serve({
  port,
  hostname: '127.0.0.1',
  async fetch(request) {
    const url = new URL(request.url)
    if (url.pathname === '/healthz') return new Response('ok')
    if (url.pathname === '/ensaio/estado') {
      const rooms = await harness.rig.db.sql<
        { id: string; title: string | null; status: string; reason: string | null }[]
      >`select id::text, title, status, close_reason as reason from multiplayer.rooms`
      const seats = await harness.rig.db.sql<
        { room: string; profile: string; status: string }[]
      >`select room_id::text as room, profile_id::text as profile, status
        from multiplayer.room_participants`
      const reports = await harness.rig.db.sql<{ id: string; status: string }[]>`
        select id::text, status from multiplayer.reports`
      return Response.json({
        ids: {
          ana: ana.subjectId,
          leo: leo.subjectId,
          anaRoom: anaRoom.roomId,
          tigreRoom: tigreRoom.roomId,
          caioRoom: caioRoom.roomId,
        },
        rooms,
        seats,
        reports,
        rights: rightsOf,
        hub: { posts: Object.fromEntries(posts), decisions: hubDecisions },
      })
    }
    if (url.pathname === '/ui/admin.css')
      return new Response(styles.admin, { headers: { 'content-type': 'text/css; charset=utf-8' } })
    if (url.pathname === '/ui/familia.js' || url.pathname === '/ui/admin.js')
      return new Response(url.pathname === '/ui/familia.js' ? scripts.familia : scripts.admin, {
        headers: { 'content-type': 'text/javascript; charset=utf-8' },
      })
    const child = /^\/familia\/(ana|leo)$/.exec(url.pathname)
    if (child) return page('familia', CHILDREN[child[1] as string])
    const tab = /^\/admin\/(salas|encerradas|publicacoes|denuncias|uso)$/.exec(url.pathname)
    if (tab) return page('admin', { tab: tab[1], role: 'admin' })
    // Os jogos do Estúdio da criança não existem no ensaio: o nome vem da sala.
    if (/^\/api\/familia\/children\/[^/]+\/studio-games$/.test(url.pathname))
      return Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
    const list = GUARDIAN_ROOMS.exec(url.pathname)
    if (list && request.method === 'GET')
      return familia.rooms.GET(await forwarded(request, url), {
        params: Promise.resolve({ id: decodeURIComponent(list[1] as string) }),
      })
    const action = GUARDIAN_ACTION.exec(url.pathname)
    if (action && request.method === 'POST') {
      const context = {
        params: Promise.resolve({
          id: decodeURIComponent(action[1] as string),
          roomId: decodeURIComponent(action[2] as string),
        }),
      }
      return action[3] === 'encerrar'
        ? familia.close.POST(await forwarded(request, url), context)
        : familia.remove.POST(await forwarded(request, url), context)
    }
    if (url.pathname.startsWith('/api/admin/multiplayer/'))
      return admin(await forwarded(request, url), {
        params: Promise.resolve({
          path: url.pathname.slice('/api/admin/multiplayer/'.length).split('/'),
        }),
      })
    return new Response('rota', { status: 404 })
  },
})
cleanups.push(async () => {
  server.stop(true)
})
console.log(`[ensaio da supervisão] telas em http://127.0.0.1:${port}, borda em ${gateway.url}`)
