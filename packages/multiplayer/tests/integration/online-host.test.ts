import { afterAll, beforeAll, describe, expect, mock, test } from 'bun:test'
import {
  STUDIO_SEALED_STORAGE_READER,
  studioSealedBlobKey,
} from '@sistemazero/core/creations/studio-sealed-storage'
import { multiplayerActionChannel } from '@sistemazero/core/multiplayer'
import type { BridgeCloseReason, HostBridge } from '@sistemazero/multiplayer-client/bridge'
import {
  createHostSession,
  type HostAdmission,
  HostAdmissionError,
  hostConnectionOf,
} from '@sistemazero/multiplayer-client/host'
import { joinThroughGateway } from '@sistemazero/multiplayer-client/transport'
import { familyProject } from '../../../studio/tests/multiplayer/fixtures'
import type { MultiplayerActor } from '../../src/domain/actor'
import {
  GATEWAY_ORIGIN,
  type GatewayProcess,
  jwtFor,
  memberShellProof,
  startGateway,
} from '../helpers/gateway-process'
import { key, teamActor } from '../helpers/room-service'
import { type RoomsHarness, startRooms, until } from '../helpers/rooms-app'
import {
  type SealedProject,
  savedProjectRequest,
  sealProject,
  startSealedStorage,
  TINY_PNG,
} from '../helpers/sealed-project'

/**
 * Etapa 6.4 de ponta a ponta: a pessoa da equipe salva um projeto Jogo 2D (a cópia selada do
 * "Guardado na sua conta") e abre a sala online com quatro jogadores pela borda real.
 *
 * - BFF de verdade (`member-shell/src/routes/multiplayer.ts`), com o Members e o R2 no lugar
 *   (o bilhete da cópia própria e o armazenamento atrás dos endereços assinados);
 * - borda de verdade (processo próprio, `gateway.config.ts` real, prova HMAC do BFF);
 * - serviço de salas de verdade (Postgres, kernel e a compilação do servidor);
 * - host do navegador de verdade (`createHostSession`) e a execução online do Estúdio, a mesma
 *   interface da sala local que a prévia usa.
 */

mock.module('server-only', () => ({}))
const { createMultiplayerRoutes } = await import('../../../member-shell/src/routes/multiplayer')
const { createOnlineMultiplayerExecution } = await import(
  '../../../studio/src/official-extensions/multiplayer/bridge/onlineExecution'
)

const enabled = Boolean(process.env.MP_TEST_DATABASE_URL)
const PROJECT = '01JF8ZQ2V3X4Y5Z6A7B8C9D0EF'

function savedJogo2d() {
  return {
    ...familyProject('cooperative', 'game-2d'),
    id: PROJECT,
    assets: [{ id: 'heroi', name: 'heroi', kind: 'image', dataUrl: TINY_PNG, source: 'upload' }],
  }
}

/** O bilhete que o Members daria à dona da cópia (o `getCreationDownload` do BFF). */
function ticketOf(sealed: SealedProject, revision: number) {
  return {
    storageKey: sealed.manifestKey,
    revision,
    bytes: sealed.receipt.manifestBytes,
    summary: {
      tool: 'studio',
      itemId: PROJECT,
      name: 'Coleta da família',
      kind: null,
      revision,
      bytes: sealed.receipt.manifestBytes,
      formatVersion: sealed.receipt.requirements.projectFormat,
      updatedAt: new Date().toISOString(),
      syncedAt: new Date().toISOString(),
    },
    parts: sealed.parts.map((part) => ({ storageKey: part.storageKey, ...part.ref })),
    studioSealReceipt: sealed.receipt,
    // A baixa com o leitor selado diz a fonte sempre (Members, revisão da 6.4): sem ela, o BFF fecha.
    creationSource: 'legacy',
  }
}

function recordingHost() {
  let pushes = 0
  let resolveClosed: (reason: BridgeCloseReason) => void = () => {}
  const host: HostBridge & { pushes(): number } = {
    pushes: () => pushes,
    pushState() {
      pushes++
      return true
    },
    async close(reason = 'disposed') {
      resolveClosed(reason)
    },
    closed: new Promise<BridgeCloseReason>((resolve) => {
      resolveClosed = resolve
    }),
  }
  return host
}

describe.skipIf(!enabled)('Etapa 6.4: a sala online do projeto salvo, pela borda real', () => {
  let harness: RoomsHarness
  let gateway: GatewayProcess
  let storage: ReturnType<typeof startSealedStorage>
  let sealed: SealedProject
  const author = teamActor()
  const revision = 7

  beforeAll(async () => {
    sealed = sealProject(savedJogo2d(), {
      userId: author.subjectId,
      audience: 'kids',
      itemId: PROJECT,
    })
    storage = startSealedStorage(sealed.objects)
    harness = await startRooms({ savedProjectStorageBaseUrl: storage.base })
    gateway = await startGateway(harness.endpoint)
  }, 120_000)

  afterAll(async () => {
    await gateway?.stop()
    await harness?.dispose()
    await storage?.stop()
  }, 60_000)

  /** Os endereços que o BFF assinaria para a cópia da autora (o R2 de mentira só serve estes). */
  function signedUrls(): Map<string, string> {
    const plan = savedProjectRequest(storage.base, sealed, {
      projectId: PROJECT,
      revision,
      audience: 'kids',
    })
    return new Map([
      [plan.source.storageKey, plan.source.url],
      ...plan.parts.map((part) => [part.storageKey, part.url] as const),
    ])
  }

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
        }),
      },
      gateway: {
        gatewayFetch: (path, opts) => call(path, opts, false),
        gatewayFetchDual: (path, opts) => call(path, opts, true),
      },
      // O Members só dá o bilhete da cópia a quem a guardou.
      members: {
        getCreationDownload: async (_tool, itemId, reader) =>
          actor === author && itemId === PROJECT && reader === STUDIO_SEALED_STORAGE_READER
            ? { status: 200, body: ticketOf(sealed, revision) }
            : { status: 404, body: { error: { code: 'NOT_FOUND' } } },
      },
      presignGet: async (storageKey) => signedUrls().get(storageKey) ?? `${storage.base}ausente`,
      socketUrl: () => gateway.url,
    })
  }

  const request = (body: unknown, headers: Record<string, string> = {}) =>
    new Request('https://kids.staging.sistemazero.test/api/multiplayer', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
  const params = (roomId: string) => ({ params: Promise.resolve({ roomId }) })

  /** Uma participação: o host do navegador pedindo admissão ao BFF e entrando pela borda. */
  async function participate(actor: MultiplayerActor, roomId: string, generation: number) {
    const routes = bff(actor)
    const sdkRooms: Awaited<ReturnType<typeof joinThroughGateway>>[] = []
    const session = await createHostSession({
      async admit() {
        const response = await routes.admission.POST(request({ generation }), params(roomId))
        const body: HostAdmission & { error?: { code: string } } = await response.json()
        if (response.status !== 201)
          throw new HostAdmissionError(body.error?.code ?? 'SERVICE_UNAVAILABLE')
        return body
      },
      async join(admission) {
        const sdk = await joinThroughGateway(admission.socketUrl ?? '', admission, {
          headers: { origin: GATEWAY_ORIGIN },
        })
        sdkRooms.push(sdk)
        return hostConnectionOf(sdk)
      },
      reconnectDelaysMs: [100, 200, 400, 800],
    })
    return { actor, routes, session, sdkRooms }
  }

  test('quatro pessoas da equipe jogam a sala aberta do Jogo 2D salvo, com volta e saída reais', async () => {
    const routes = bff(author)
    const created = await routes.rooms.POST(
      request(
        { origin: { kind: 'saved-project', projectId: PROJECT } },
        { 'idempotency-key': key() },
      ),
    )
    const createdBody: { room: { roomId: string; generation: number } } = await created.json()
    expect(created.status).toBe(201)
    const { roomId, generation } = createdBody.room
    // A origem gravada é o projeto salvo, nunca uma publicação.
    const [row] = await harness.rig.db.sql<
      { origin_kind: string; project_id: string; publication_id: string | null; revision: string }[]
    >`select origin_kind, project_id, publication_id, revision from multiplayer.rooms where id=${roomId}`
    expect(row).toEqual({
      origin_kind: 'saved-project',
      project_id: PROJECT,
      publication_id: null,
      revision: String(revision),
    })

    const players = [
      await participate(author, roomId, generation),
      await participate(teamActor(), roomId, generation),
      await participate(teamActor(), roomId, generation),
      await participate(teamActor(), roomId, generation),
    ]
    await until(
      () => players.every((p) => (p.session.info?.players.length ?? 0) === 4),
      'as quatro pessoas na sala',
      15_000,
    )
    for (const p of players) expect(p.session.control('ready')).toBe(true)
    await until(() => (players[0]!.session.info?.ready.length ?? 0) === 4, 'todas prontas', 15_000)
    expect(players[0]!.session.control('start')).toBe(true)
    await until(() => players.every((p) => p.session.latest !== null), 'o primeiro estado', 15_000)

    // O jogo da sala: o projeto conferido e as regras do servidor, para quem tem lugar.
    const artifacts = await Promise.all(
      players.map(async (p) => {
        const response = await p.routes.artifact.GET(
          new Request('https://kids.test/x'),
          params(roomId),
        )
        expect(response.status).toBe(200)
        const artifact: { project: { id: string }; rules: unknown; declarationRules: unknown } =
          await response.json()
        return artifact
      }),
    )
    for (const artifact of artifacts) {
      expect(artifact.project.id).toBe(PROJECT)
      expect(artifact.declarationRules).toBeTruthy()
    }

    // A mesma interface da sala local: contexto, estado na ponte, controle pelo codec.
    const executions = await Promise.all(
      players.map((p, index) =>
        createOnlineMultiplayerExecution({
          session: p.session,
          rules: artifacts[index]!.rules,
          signal: new AbortController().signal,
        }),
      ),
    )
    const hosts = executions.map((execution) => {
      const host = recordingHost()
      execution.attach(host)
      return host
    })
    expect(executions.map((e) => e.context.playerSlot).sort()).toEqual([1, 2, 3, 4])
    expect(new Set(executions.map((e) => e.context.rulesHash)).size).toBe(1)
    await until(
      () => hosts.every((host) => host.pushes() > 2),
      'estados confirmados nas pontes',
      15_000,
    )

    // O controle do jogador 2 chega ao kernel pela borda (o servidor confirma a sequência).
    const second = executions[1]!
    const move = second.rules.actions.find(
      (action) => multiplayerActionChannel(action) === 'movement',
    )
    if (!move) throw new Error('as regras do Jogo 2D salvo não têm ação de movimento')
    const values = move.arguments.map(() => 0)
    for (let n = 0; n < 10; n++) {
      second.sink.sendInput({ action: move.id, values }, new AbortController().signal)
      await Bun.sleep(40)
    }
    await until(
      () => (players[1]!.session.latest?.privateState.lastInputSeq ?? 0) > 0,
      'o controle confirmado pelo servidor',
      15_000,
    )

    // A volta: o socket do jogador 3 cai; o host pede admissão nova e volta ao mesmo lugar e época.
    const third = players[2]!
    const before = executions[2]!.context
    let thirdClosed = false
    void executions[2]!.closed.then(() => {
      thirdClosed = true
    })
    await third.sdkRooms[0]!.leave(false)
    await until(
      () => third.session.status === 'reconnecting' || third.sdkRooms.length > 1,
      'a queda',
      10_000,
    )
    await until(
      () => third.sdkRooms.length === 2 && third.session.status === 'connected',
      'a volta',
      20_000,
    )
    const pushesAtReturn = hosts[2]!.pushes()
    await until(() => hosts[2]!.pushes() > pushesAtReturn + 2, 'estados depois da volta', 15_000)
    expect(thirdClosed).toBe(false)
    expect(third.session.latest?.privateState).toMatchObject({
      playerSlot: before.playerSlot,
      seatEpoch: before.seatEpoch,
    })

    // A saída: a sessão fecha, a execução é revogada e o lugar fica livre no banco.
    const fourth = players[3]!
    await fourth.session.close()
    expect(await executions[3]!.closed).toBe('left')
    await until(
      () => (players[0]!.session.info?.players.length ?? 0) === 3,
      'a sala sem o jogador 4',
      15_000,
    )

    // Fim: quem hospeda encerra; as sessões acabam e as execuções são revogadas.
    const closed = await routes.close.POST(request({ generation }), params(roomId))
    expect(closed.status).toBe(200)
    for (const p of players.slice(0, 3)) expect(await p.session.closed).toBe('ended')
    expect(await executions[0]!.closed).toBe('disposed')
  }, 120_000)

  test('outra pessoa da equipe não abre a sala do projeto alheio, nem levando a cópia assinada', async () => {
    const other = teamActor()
    // Pelo BFF: o Members não dá o bilhete da cópia de outra pessoa.
    const viaBff = await bff(other).rooms.POST(
      request(
        { origin: { kind: 'saved-project', projectId: PROJECT } },
        { 'idempotency-key': key() },
      ),
    )
    expect(viaBff.status).toBe(404)
    // Direto na borda, com a prova do BFF e os endereços assinados da cópia da autora.
    const body = {
      origin: savedProjectRequest(storage.base, sealed, {
        projectId: PROJECT,
        revision,
        audience: 'kids',
      }),
    }
    const idempotencyKey = key()
    const response = await fetch(`${gateway.url}/multiplayer/v1/rooms`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${jwtFor(other)}`,
        'content-type': 'application/json',
        'idempotency-key': idempotencyKey,
        ...memberShellProof({
          method: 'POST',
          path: '/multiplayer/v1/rooms',
          body: JSON.stringify(body),
          idempotencyKey,
        }),
      },
      body: JSON.stringify(body),
    })
    expect(response.status).toBe(503)
    expect((await response.json()).error.code).toBe('OWNERSHIP_UNRESOLVED')
    // Sem a prova do BFF, a criação nem chega ao serviço.
    const withoutProof = await fetch(`${gateway.url}/multiplayer/v1/rooms`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${jwtFor(author)}`,
        'content-type': 'application/json',
        'idempotency-key': key(),
      },
      body: JSON.stringify(body),
    })
    expect(withoutProof.status).toBe(401)
  }, 60_000)

  test('o jogo da sala é só de quem tem lugar, e só da equipe', async () => {
    const created = await bff(author).rooms.POST(
      request(
        { origin: { kind: 'saved-project', projectId: PROJECT } },
        { 'idempotency-key': key() },
      ),
    )
    const createdBody: { room: { roomId: string; generation: number } } = await created.json()
    const { roomId, generation } = createdBody.room
    // Da equipe, mas sem lugar nesta sala.
    const stranger = await bff(teamActor()).artifact.GET(
      new Request('https://kids.test/x'),
      params(roomId),
    )
    expect(stranger.status).toBe(403)
    // Quem não é da equipe nem chega ao serviço (a borda recusa).
    const customer = teamActor('customer')
    const direct = await fetch(`${gateway.url}/multiplayer/v1/rooms/${roomId}/artifact`, {
      headers: { authorization: `Bearer ${jwtFor(customer)}` },
    })
    expect(direct.status).toBe(403)
    await bff(author).close.POST(request({ generation }), params(roomId))
  }, 60_000)

  test('a sala do projeto salvo não abre se a cópia mudou no armazenamento', async () => {
    const actor = teamActor()
    const copy = sealProject(savedJogo2d(), {
      userId: actor.subjectId,
      audience: 'kids',
      itemId: PROJECT,
    })
    const key0 = studioSealedBlobKey(
      { userId: actor.subjectId, audience: 'kids', itemId: PROJECT },
      copy.receipt.nonce,
      'sealed',
    )
    // O armazenamento devolve outros bytes no endereço do manifesto.
    sealed.objects.set(
      key0,
      Uint8Array.from([31, 139, 8, 0, 0, 0, 0, 0, 0, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    )
    for (const part of copy.parts)
      sealed.objects.set(part.storageKey, copy.objects.get(part.storageKey)!)
    const body = {
      origin: savedProjectRequest(storage.base, copy, {
        projectId: PROJECT,
        revision: 1,
        audience: 'kids',
      }),
    }
    const idempotencyKey = key()
    const response = await fetch(`${gateway.url}/multiplayer/v1/rooms`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${jwtFor(actor)}`,
        'content-type': 'application/json',
        'idempotency-key': idempotencyKey,
        ...memberShellProof({
          method: 'POST',
          path: '/multiplayer/v1/rooms',
          body: JSON.stringify(body),
          idempotencyKey,
        }),
      },
      body: JSON.stringify(body),
    })
    expect(response.status).toBe(503)
    const [count] = await harness.rig.db.sql<{ n: number }[]>`
      select count(*)::int as n from multiplayer.rooms where author_profile_id=${actor.subjectId}`
    expect(count?.n).toBe(0)
  }, 60_000)
})
