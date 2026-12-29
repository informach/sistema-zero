import { describe, expect, test } from 'bun:test'
import type { ConfirmedSnapshot } from '@sistemazero/core/multiplayer'
import type { BridgeCloseReason } from '@sistemazero/multiplayer-client/bridge'
import type {
  HostCloseReason,
  HostSession,
  HostSessionBridge,
} from '@sistemazero/multiplayer-client/host'
import type { RoomInfoMessage } from '@sistemazero/multiplayer-client/room-protocol'
import { confirmedSnapshot } from '../../../../../multiplayer-client/tests/support/host-fixture'
import { simulatorCopy } from '../simulator/panelCopy'
import {
  createOnlineLabSession,
  type OnlineLabDeps,
  type OnlineLabState,
  OnlineRoomRefusal,
  roomCode,
} from './labOnline'

const ROOM = 'a0000000-0000-4000-8000-0000000000aa'
const PROJECT = '01JF8ZQ2V3X4Y5Z6A7B8C9D0EF'

function fakeSession() {
  let latest: ConfirmedSnapshot | null = null
  let info: RoomInfoMessage | null = null
  const listeners = new Set<() => void>()
  let resolveClosed: (reason: HostCloseReason) => void = () => {}
  const closed = new Promise<HostCloseReason>((resolve) => {
    resolveClosed = resolve
  })
  const controls: string[] = []
  const reacted: string[] = []
  const reactionListeners = new Set<(event: { slot: 1 | 2 | 3 | 4; reaction: string }) => void>()
  let closes = 0
  const bridge: HostSessionBridge = {
    sendInput: () => true,
    sendAction: async () => true,
    subscribeState: () => () => {},
    async leave() {
      closes++
      resolveClosed('left')
    },
  }
  const session: HostSession = {
    bridge,
    get info() {
      return info
    },
    get latest() {
      return latest
    },
    get status() {
      return 'connected' as const
    },
    get lastRefusal() {
      return null
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    control(type) {
      controls.push(type)
      return true
    },
    react(reaction) {
      reacted.push(reaction)
      return true
    },
    subscribeReactions(listener) {
      reactionListeners.add(listener as never)
      return () => reactionListeners.delete(listener as never)
    },
    closed,
    async close() {
      closes++
      resolveClosed('left')
    },
  }
  const notify = () => {
    for (const listener of [...listeners]) listener()
  }
  return {
    session,
    controls,
    get closes() {
      return closes
    },
    reacted,
    reactionListenerCount: () => reactionListeners.size,
    reactionFrom(slot: 1 | 2 | 3 | 4, reaction: string) {
      for (const listener of [...reactionListeners]) listener({ slot, reaction })
    },
    room(next: Partial<RoomInfoMessage>) {
      info = {
        version: 1,
        status: 'lobby',
        round: 1,
        minimumPlayers: 2,
        players: [1],
        ready: [],
        hostSlot: 1,
        you: { slot: 1, seatEpoch: 1 },
        ...next,
      }
      notify()
    },
    state(snapshot: ConfirmedSnapshot) {
      latest = snapshot
      notify()
    },
    end(reason: HostCloseReason) {
      resolveClosed(reason)
    },
  }
}

function rig(overrides: Partial<OnlineLabDeps> = {}) {
  const sessions: ReturnType<typeof fakeSession>[] = []
  const created: unknown[] = []
  const mounted: string[] = []
  const unmounted: number[] = []
  const states: OnlineLabState[] = []
  let project: { id: string; key?: string } | null = { id: PROJECT }
  const projectListeners = new Set<() => void>()
  const executions: { closed: string | null; end(reason: BridgeCloseReason): void }[] = []
  const deps: OnlineLabDeps = {
    online: {
      async createRoom(input) {
        created.push(input)
        return { roomId: ROOM, generation: 1 }
      },
      async admit() {
        return { seat: { name: 'x', sessionId: 's', roomId: ROOM }, upgradeTicket: 't' }
      },
      async artifact() {
        return { project: { id: PROJECT }, rules: { r: 1 }, declarationRules: { d: 1 } }
      },
      async close() {},
      async issueInvitation() {
        return { code: 'c'.repeat(43), expiresAt: '2026-12-23T14:10:00.000Z' }
      },
      async pendingRequests() {
        return [{ id: 'p1', label: 'Tigre Azul 12', createdAt: '2026-12-22T14:00:00.000Z' }]
      },
      async decideRequest() {},
      async participants() {
        return [
          { slot: 1, profileId: 'h', label: null, host: true, you: true },
          { slot: 2, profileId: 'k', label: 'Coruja Verde 7', host: false, you: false },
        ]
      },
      async removeParticipant() {},
    },
    async openSession() {
      const fake = fakeSession()
      sessions.push(fake)
      return fake.session
    },
    currentProject: () => project,
    subscribeProject: (listener) => {
      projectListeners.add(listener)
      return () => projectListeners.delete(listener)
    },
    projectKey: (value) => ('key' in value && typeof value.key === 'string' ? value.key : 'k1'),
    async present(input) {
      let end: (reason: BridgeCloseReason) => void = () => {}
      const closed = new Promise<BridgeCloseReason>((resolve) => {
        end = resolve
      })
      const record = { closed: null as string | null, end }
      executions.push(record)
      mounted.push(`${input.roomId}:${input.artifact.project && 'p'}`)
      return {
        async close(reason) {
          record.closed = reason
          end(reason)
        },
        closed,
      }
    },
    unmount: () => unmounted.push(1),
    onChange: (state) => states.push(state),
    ...overrides,
  }
  return {
    deps,
    sessions,
    created,
    mounted,
    unmounted,
    states,
    executions,
    setProject(next: { id: string; key?: string } | null) {
      project = next
      for (const listener of [...projectListeners]) listener()
    },
  }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('MP-45: as reações prontas pela sessão da sala', () => {
  test('a reação sai pela sessão da sala atual, e as dos outros chegam a quem assina', async () => {
    const r = rig()
    const session = createOnlineLabSession(r.deps)
    const seen: unknown[] = []
    const stop = session.subscribeReactions((event) => seen.push(event))
    // Fora da sala não há para onde mandar.
    expect(session.react('boa')).toBe(false)
    await session.join(roomCode.format({ roomId: ROOM, generation: 1 }))
    const fake = r.sessions[0]!
    expect(session.react('valeu')).toBe(true)
    expect(fake.reacted).toEqual(['valeu'])
    fake.reactionFrom(2, 'uau')
    stop()
    fake.reactionFrom(3, 'haha')
    expect(seen).toEqual([{ slot: 2, reaction: 'uau' }])
    // Sair solta a escuta da sessão que acabou.
    await session.leave()
    expect(fake.reactionListenerCount()).toBe(0)
    expect(session.react('boa')).toBe(false)
  })
})

describe('laboratório online no editor (só a equipe): abrir, entrar, jogar e revogar', () => {
  test('o código da sala leva a sala e a geração, e só esse formato entra', () => {
    expect(roomCode.format({ roomId: ROOM, generation: 1 })).toBe(`${ROOM}.1`)
    expect(roomCode.parse(` ${ROOM}.1 `)).toEqual({ roomId: ROOM, generation: 1 })
    for (const code of ['', ROOM, `${ROOM}.0`, `${ROOM}.x`, 'outra.1', `${ROOM}.1.2`])
      expect(roomCode.parse(code)).toBeNull()
  })

  test('abrir cria a sala do projeto salvo aberto e entra nela como anfitriã', async () => {
    const r = rig()
    const session = createOnlineLabSession(r.deps)
    await session.open()
    expect(r.created).toEqual([
      {
        projectId: PROJECT,
        idempotencyKey: expect.stringMatching(/^sala-[0-9a-f-]{36}$/),
        signal: expect.any(AbortSignal),
      },
    ])
    expect(r.sessions).toHaveLength(1)
    expect(session.state).toMatchObject({ phase: 'lobby', room: { roomId: ROOM, generation: 1 } })
    await session.leave()
  })

  test('a recusa do servidor vira o problema com o código, sem sessão aberta', async () => {
    const r = rig({
      online: {
        ...rig().deps.online,
        createRoom: async () => {
          throw new OnlineRoomRefusal('OWNERSHIP_UNRESOLVED')
        },
      },
    })
    const session = createOnlineLabSession(r.deps)
    await session.open()
    expect(session.state).toMatchObject({
      phase: 'failed',
      problem: { code: 'OWNERSHIP_UNRESOLVED' },
    })
    expect(r.sessions).toHaveLength(0)
  })

  test('com a rodada começada, o jogo da sala é montado com a execução online', async () => {
    const r = rig()
    const session = createOnlineLabSession(r.deps)
    await session.join(`${ROOM}.1`)
    const fake = r.sessions[0]!
    fake.room({ status: 'running', players: [1, 2], ready: [1, 2] })
    fake.state(confirmedSnapshot())
    await settle()
    await settle()
    expect(r.mounted).toEqual([`${ROOM}:p`])
    expect(session.state.phase).toBe('playing')
    // Outra rodada (recomeço): a apresentação antiga sai e a nova monta.
    fake.state(confirmedSnapshot({ simulationId: 'a0000000-0000-4000-8000-000000000099' }))
    await settle()
    await settle()
    expect(r.executions[0]!.closed).toBe('replaced')
    expect(r.mounted).toHaveLength(2)
    await session.leave()
  })

  test('Recomeçar volta ao lobby: a tela da rodada que acabou é revogada e a próxima monta ao começar', async () => {
    const r = rig()
    const session = createOnlineLabSession(r.deps)
    await session.join(`${ROOM}.1`)
    const fake = r.sessions[0]!
    fake.room({ status: 'running', players: [1, 2], ready: [1, 2] })
    fake.state(confirmedSnapshot())
    await settle()
    await settle()
    expect(session.state.phase).toBe('playing')
    // O servidor recomeça: a sala volta ao lobby e o último estado guardado ainda é o da rodada
    // que acabou. A tela antiga sai já (sem sair da sala), e "Estou pronto" volta a valer.
    fake.room({ status: 'lobby', players: [1, 2], ready: [] })
    await settle()
    await settle()
    expect(r.executions[0]!.closed).toBe('replaced')
    expect(r.unmounted).toEqual([1])
    expect(session.state).toMatchObject({ phase: 'lobby', problem: null })
    expect(fake.closes).toBe(0)
    // O retrato da rodada nova que chega antes do aviso de que ela começou não monta nada. A rodada
    // nova tem o MESMO simulationId da anterior (o servidor usa o id da sala em todas as rodadas).
    fake.state(confirmedSnapshot({ tick: 1 }))
    await settle()
    await settle()
    expect(r.mounted).toHaveLength(1)
    // Com a rodada começada, a tela nova é montada com a execução nova.
    fake.room({ status: 'running', players: [1, 2], ready: [1, 2] })
    await settle()
    await settle()
    expect(r.mounted).toHaveLength(2)
    expect(session.state.phase).toBe('playing')
    expect(r.executions[1]!.closed).toBeNull()
    await session.leave()
    expect(r.executions[1]!.closed).toBe('replaced')
  })

  test('a sala que volta ao lobby enquanto a tela monta não deixa a tela revogada à vista', async () => {
    let release: () => void = () => {}
    const holding = new Promise<void>((resolve) => {
      release = resolve
    })
    const r = rig()
    const present = r.deps.present
    r.deps = {
      ...r.deps,
      async present(input) {
        const made = await present(input)
        await holding
        return made
      },
    }
    const session = createOnlineLabSession(r.deps)
    await session.join(`${ROOM}.1`)
    const fake = r.sessions[0]!
    fake.room({ status: 'running', players: [1, 2], ready: [1, 2] })
    fake.state(confirmedSnapshot())
    await settle()
    expect(r.mounted).toHaveLength(1)
    fake.room({ status: 'lobby', players: [1, 2], ready: [] })
    release()
    await settle()
    await settle()
    expect(r.executions[0]!.closed).toBe('replaced')
    expect(r.unmounted).toEqual([1])
    expect(session.state.phase).toBe('lobby')
    await session.leave()
  })

  test('a tela que sai da partida sozinha não fica parada: a sala sai com o motivo', async () => {
    const r = rig()
    const session = createOnlineLabSession(r.deps)
    await session.join(`${ROOM}.1`)
    const fake = r.sessions[0]!
    fake.room({ status: 'running', players: [1, 2], ready: [1, 2] })
    fake.state(confirmedSnapshot())
    await settle()
    await settle()
    expect(session.state.phase).toBe('playing')
    // A ponte com a tela parou de responder: a execução da tela acaba sem ninguém pedir.
    r.executions[0]!.end('transport')
    await settle()
    await settle()
    expect(session.state).toMatchObject({
      phase: 'failed',
      room: null,
      problem: { code: 'screen-closed', detail: 'transport' },
    })
    expect(r.unmounted).toEqual([1])
  })

  test('o fim pedido por aqui (outra rodada, sair) não vira problema da tela', async () => {
    const r = rig()
    const session = createOnlineLabSession(r.deps)
    await session.join(`${ROOM}.1`)
    const fake = r.sessions[0]!
    fake.room({ status: 'running', players: [1, 2], ready: [1, 2] })
    fake.state(confirmedSnapshot())
    await settle()
    await settle()
    fake.state(confirmedSnapshot({ simulationId: 'a0000000-0000-4000-8000-000000000099' }))
    await settle()
    await settle()
    expect(r.executions[0]!.closed).toBe('replaced')
    expect(session.state.phase).toBe('playing')
    await session.leave()
    expect(session.state).toMatchObject({ phase: 'closed', problem: null })
  })

  test('pronto e começar vão pela sessão; começar só para quem hospeda', async () => {
    const r = rig()
    const session = createOnlineLabSession(r.deps)
    await session.join(`${ROOM}.1`)
    const fake = r.sessions[0]!
    fake.room({ hostSlot: 2, you: { slot: 1, seatEpoch: 1 } })
    session.ready()
    session.start()
    expect(fake.controls).toEqual(['ready'])
    fake.room({ hostSlot: 1, you: { slot: 1, seatEpoch: 1 } })
    session.start()
    expect(fake.controls).toEqual(['ready', 'start'])
    await session.leave()
  })

  test('encerrar: só quem hospeda encerra a sala no servidor e sai dela', async () => {
    const ends: unknown[] = []
    const r = rig({
      online: {
        ...rig().deps.online,
        async close(input) {
          ends.push({ roomId: input.roomId, generation: input.generation })
        },
      },
    })
    const session = createOnlineLabSession(r.deps)
    await session.open()
    const fake = r.sessions[0]!
    // Quem só joga não encerra: nada vai ao servidor e a pessoa continua na sala.
    fake.room({ hostSlot: 2, you: { slot: 1, seatEpoch: 1 } })
    await session.end()
    expect(ends).toEqual([])
    expect(session.state.phase).toBe('lobby')
    // Quem hospeda encerra: o fim da sala vai ao servidor e a tela sai, sem virar falha.
    fake.room({ hostSlot: 1, you: { slot: 1, seatEpoch: 1 } })
    await session.end()
    expect(ends).toEqual([{ roomId: ROOM, generation: 1 }])
    expect(fake.closes).toBe(1)
    expect(session.state).toMatchObject({
      phase: 'closed',
      room: null,
      problem: { code: 'ended-by-you' },
    })
    // O servidor fecha a sessão com "encerrada" depois: quem encerrou não vê isso como falha.
    fake.end('ended')
    await settle()
    expect(session.state).toMatchObject({ phase: 'closed', problem: { code: 'ended-by-you' } })
  })

  test('MP-24: depois da retomada a volta segue na geração nova; encerrar e o código usam a nova', async () => {
    // A sala caiu e voltou noutro processo com a geração 2. A volta pede com a geração que a pessoa
    // tinha (quem tem lugar ainda passa); a resposta traz a nova, e a velha nunca mais é usada: com
    // ela, encerrar receberia 409 STALE_GENERATION e a anfitriã ficaria presa na sala.
    const asked: number[] = []
    const ends: unknown[] = []
    let roomGeneration: number | undefined = 1
    const admitOnce: { current: ((signal: AbortSignal) => Promise<unknown>) | null } = {
      current: null,
    }
    const r = rig({
      online: {
        ...rig().deps.online,
        async admit(input) {
          asked.push(input.generation)
          return {
            seat: { name: 'x', sessionId: 's', roomId: ROOM },
            upgradeTicket: 't',
            socketUrl: 'wss://salas.example/ws',
            ...(roomGeneration === undefined ? {} : { generation: roomGeneration }),
          }
        },
        async close(input) {
          ends.push({ roomId: input.roomId, generation: input.generation })
        },
      },
      async openSession(input) {
        admitOnce.current = input.admit
        await input.admit(input.signal)
        const fake = fakeSession()
        r.sessions.push(fake)
        return fake.session
      },
    })
    const session = createOnlineLabSession(r.deps)
    await session.open()
    const fake = r.sessions[0]!
    fake.room({ hostSlot: 1, you: { slot: 1, seatEpoch: 1 } })
    expect(session.state.room).toEqual({ roomId: ROOM, generation: 1, code: `${ROOM}.1` })
    // A retomada: a sessão volta sozinha com uma admissão nova.
    roomGeneration = 2
    await admitOnce.current!(new AbortController().signal)
    expect(session.state.room).toEqual({ roomId: ROOM, generation: 2, code: `${ROOM}.2` })
    // A volta seguinte já pede com a nova (uma resposta sem geração não a desfaz).
    roomGeneration = undefined
    await admitOnce.current!(new AbortController().signal)
    expect(session.state.room?.generation).toBe(2)
    expect(asked).toEqual([1, 1, 2])
    await session.end()
    expect(ends).toEqual([{ roomId: ROOM, generation: 2 }])
    expect(session.state).toMatchObject({ phase: 'closed', problem: { code: 'ended-by-you' } })
  })

  test('dois cliques fazem um pedido e a resposta perdida não revive a sala já encerrada', async () => {
    let requests = 0
    let rejectClose: () => void = () => {}
    const r = rig({
      online: {
        ...rig().deps.online,
        async close() {
          requests++
          await new Promise<void>((_, reject) => {
            rejectClose = () => reject(new OnlineRoomRefusal('SERVICE_UNAVAILABLE'))
          })
        },
      },
    })
    const session = createOnlineLabSession(r.deps)
    await session.open()
    const fake = r.sessions[0]!
    fake.room({})
    const first = session.end()
    const second = session.end()
    expect(requests).toBe(1)
    fake.end('ended')
    await settle()
    rejectClose()
    await Promise.all([first, second])
    expect(session.state).toMatchObject({ phase: 'failed', room: null, problem: { code: 'ended' } })
    expect(fake.closes).toBe(1)
  })

  test('revogação durante o pedido de encerramento desmonta a sala e preserva o aviso', async () => {
    const r = rig({
      online: {
        ...rig().deps.online,
        async close() {
          await settle()
        },
      },
    })
    const session = createOnlineLabSession(r.deps)
    await session.open()
    const fake = r.sessions[0]!
    fake.room({})
    const request = session.end()
    fake.end('access-ended')
    await request
    await settle()
    expect(session.state).toMatchObject({
      phase: 'failed',
      room: null,
      problem: { code: 'access-ended' },
    })
    expect(fake.closes).toBe(1)
  })

  test('encerrar recusado pelo servidor mantém a pessoa na sala com o motivo', async () => {
    const r = rig({
      online: {
        ...rig().deps.online,
        async close() {
          throw new OnlineRoomRefusal('SERVICE_UNAVAILABLE')
        },
      },
    })
    const session = createOnlineLabSession(r.deps)
    await session.open()
    const fake = r.sessions[0]!
    fake.room({ hostSlot: 1, you: { slot: 1, seatEpoch: 1 } })
    await session.end()
    expect(fake.closes).toBe(0)
    expect(session.state).toMatchObject({
      phase: 'lobby',
      problem: { code: 'SERVICE_UNAVAILABLE' },
    })
    // A sessão continua viva: o fim que o servidor mandar depois vale como antes.
    fake.end('ended')
    await settle()
    expect(session.state).toMatchObject({ phase: 'failed', problem: { code: 'ended' } })
  })

  test('convite e pedidos: só quem hospeda gera, lê e decide; sair limpa os dois', async () => {
    const decisions: unknown[] = []
    const invites: string[] = []
    const r = rig({
      online: {
        ...rig().deps.online,
        async issueInvitation(input) {
          invites.push(input.roomId)
          return { code: 'c'.repeat(43), expiresAt: '2026-12-23T14:10:00.000Z' }
        },
        async decideRequest(input) {
          decisions.push({ requestId: input.requestId, approve: input.approve })
        },
      },
    })
    const session = createOnlineLabSession(r.deps)
    await session.open()
    const fake = r.sessions[0]!
    // Quem só joga não gera convite nem lê pedidos.
    fake.room({ hostSlot: 2, you: { slot: 1, seatEpoch: 1 } })
    await session.invite()
    await session.refreshRequests()
    expect(invites).toEqual([])
    expect(session.state).toMatchObject({ invitation: null, requests: [] })
    fake.room({ hostSlot: 1, you: { slot: 1, seatEpoch: 1 } })
    await session.invite()
    expect(invites).toEqual([ROOM])
    expect(session.state.invitation).toEqual({
      code: 'c'.repeat(43),
      expiresAt: '2026-12-23T14:10:00.000Z',
    })
    await session.refreshRequests()
    expect(session.state.requests.map((request) => request.label)).toEqual(['Tigre Azul 12'])
    expect(session.state.participants.map((item) => item.label)).toEqual([null, 'Coruja Verde 7'])
    await session.decide('p1', true)
    expect(decisions).toEqual([{ requestId: 'p1', approve: true }])
    await session.leave()
    expect(session.state).toMatchObject({ invitation: null, requests: [] })
  })

  test('tirar da sala: só quem hospeda, pelo perfil da pessoa', async () => {
    const removed: string[] = []
    const r = rig({
      online: {
        ...rig().deps.online,
        async removeParticipant(input) {
          removed.push(input.profileId)
        },
      },
    })
    const session = createOnlineLabSession(r.deps)
    await session.open()
    const fake = r.sessions[0]!
    fake.room({ hostSlot: 2, you: { slot: 1, seatEpoch: 1 } })
    await session.remove('k')
    expect(removed).toEqual([])
    fake.room({ hostSlot: 1, you: { slot: 1, seatEpoch: 1 } })
    await session.remove('k')
    expect(removed).toEqual(['k'])
    await session.leave()
    expect(session.state.participants).toEqual([])
  })

  test('convite recusado pelo servidor fica como problema, sem tirar ninguém da sala', async () => {
    const r = rig({
      online: {
        ...rig().deps.online,
        async issueInvitation() {
          throw new OnlineRoomRefusal('SPACE_FORBIDDEN')
        },
      },
    })
    const session = createOnlineLabSession(r.deps)
    await session.open()
    r.sessions[0]!.room({ hostSlot: 1, you: { slot: 1, seatEpoch: 1 } })
    await session.invite()
    expect(session.state).toMatchObject({
      phase: 'lobby',
      invitation: null,
      problem: { code: 'SPACE_FORBIDDEN' },
    })
    await session.leave()
  })

  test('trocar de projeto ou de fontes revoga: sai da sala e tira a tela', async () => {
    for (const next of [{ id: 'outro' }, { id: PROJECT, key: 'k2' }, null]) {
      const r = rig()
      const session = createOnlineLabSession(r.deps)
      await session.join(`${ROOM}.1`)
      r.setProject(next)
      await settle()
      expect(r.sessions[0]!.closes).toBe(1)
      expect(session.state).toMatchObject({ phase: 'failed', problem: { code: 'changed' } })
      expect(r.unmounted.length).toBeGreaterThan(0)
    }
  })

  test('entrar noutra sala fecha a anterior antes', async () => {
    const r = rig()
    const session = createOnlineLabSession(r.deps)
    await session.join(`${ROOM}.1`)
    await session.join(`${ROOM}.1`)
    expect(r.sessions[0]!.closes).toBe(1)
    expect(r.sessions).toHaveLength(2)
    await session.leave()
  })

  test('o fim da sessão pelo servidor encerra com o motivo; sair é consentido', async () => {
    const r = rig()
    const session = createOnlineLabSession(r.deps)
    await session.join(`${ROOM}.1`)
    r.sessions[0]!.end('access-ended')
    await settle()
    expect(session.state).toMatchObject({ phase: 'failed', problem: { code: 'access-ended' } })
    const again = createOnlineLabSession(r.deps)
    await again.join(`${ROOM}.1`)
    await again.leave()
    expect(again.state.phase).toBe('closed')
    expect(r.sessions[1]!.closes).toBe(1)
  })

  test('duas entradas ao mesmo tempo: a abertura pendente é abortada e só uma sessão fica', async () => {
    const pending: { signal: AbortSignal; resolve: () => void }[] = []
    const r = rig()
    r.deps = {
      ...r.deps,
      openSession: ({ signal }) =>
        new Promise((resolve) => {
          const fake = fakeSession()
          r.sessions.push(fake)
          pending.push({ signal, resolve: () => resolve(fake.session) })
        }),
    }
    const session = createOnlineLabSession(r.deps)
    const first = session.join(`${ROOM}.1`)
    const second = session.join(`${ROOM}.1`)
    await settle()
    expect(pending).toHaveLength(2)
    expect(pending[0]!.signal.aborted).toBe(true)
    expect(pending[1]!.signal.aborted).toBe(false)
    pending[0]!.resolve()
    pending[1]!.resolve()
    await Promise.all([first, second])
    // A sessão que chegou depois de abortada fecha; a da segunda entrada é a que vale.
    expect(r.sessions[0]!.closes).toBe(1)
    expect(r.sessions[1]!.closes).toBe(0)
    expect(session.state.phase).toBe('lobby')
    await session.leave()
    expect(r.sessions[1]!.closes).toBe(1)
  })

  test('a criação que falhou repete com a MESMA chave; sala recebida ou outro projeto, chave nova', async () => {
    const keys: string[] = []
    let failures = 2
    const r = rig()
    r.deps = {
      ...r.deps,
      online: {
        ...r.deps.online,
        async createRoom(input) {
          keys.push(input.idempotencyKey)
          if (failures-- > 0) throw new OnlineRoomRefusal('HTTP_504')
          return { roomId: ROOM, generation: 1 }
        },
      },
    }
    const session = createOnlineLabSession(r.deps)
    await session.open()
    await session.open()
    await session.open()
    expect(session.state.phase).toBe('lobby')
    expect(keys).toHaveLength(3)
    expect(new Set(keys).size).toBe(1)
    expect(keys[0]).toMatch(/^sala-[0-9a-f-]{36}$/)
    await session.leave()
    // Depois de uma sala recebida, abrir de novo é outro pedido.
    await session.open()
    expect(keys[3]).not.toBe(keys[0])
    await session.leave()
    // Outro projeto também.
    failures = 1
    await session.open()
    r.setProject({ id: 'outro' })
    await session.open()
    expect(keys[5]).not.toBe(keys[4])
    await session.leave()
  })

  test('Mundo 3D: enquanto o servidor prepara o mapa do mundo, a MESMA criação é repetida no prazo pedido', async () => {
    const keys: string[] = []
    let preparing = 2
    const r = rig()
    r.deps = {
      ...r.deps,
      online: {
        ...r.deps.online,
        async createRoom(input) {
          keys.push(input.idempotencyKey)
          if (preparing-- > 0)
            throw Object.assign(new OnlineRoomRefusal('preparing'), { retryAfterMs: 5 })
          return { roomId: ROOM, generation: 1 }
        },
      },
    }
    const session = createOnlineLabSession(r.deps)
    await session.open()
    expect(keys).toHaveLength(3)
    expect(new Set(keys).size).toBe(1)
    expect(r.states.some((state) => state.phase === 'opening' && state.preparing)).toBe(true)
    expect(session.state).toMatchObject({ phase: 'lobby', preparing: false })
    await session.leave()
  })

  test('Mundo 3D: a espera do mapa tem fim; sair no meio para de repetir; o mundo recusado diz o motivo', async () => {
    const longWait = rig({
      online: {
        ...rig().deps.online,
        createRoom: async () => {
          throw Object.assign(new OnlineRoomRefusal('preparing'), {
            retryAfterMs: 10 * 60_000,
          })
        },
      },
    })
    const first = createOnlineLabSession(longWait.deps)
    await first.open()
    expect(first.state).toMatchObject({
      phase: 'failed',
      preparing: false,
      problem: { code: 'preparing' },
    })

    let calls = 0
    const leaving = rig({
      online: {
        ...rig().deps.online,
        createRoom: async () => {
          calls++
          throw Object.assign(new OnlineRoomRefusal('preparing'), { retryAfterMs: 20 })
        },
      },
    })
    const second = createOnlineLabSession(leaving.deps)
    const opening = second.open()
    await settle()
    await second.leave()
    await opening
    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(calls).toBe(1)

    const refused = rig({
      online: {
        ...rig().deps.online,
        createRoom: async () => {
          throw Object.assign(new OnlineRoomRefusal('RULES_INVALID'), { hint: 'world-pending' })
        },
      },
    })
    const third = createOnlineLabSession(refused.deps)
    await third.open()
    expect(third.state).toMatchObject({ phase: 'failed', problem: { code: 'world-pending' } })

    // MP-38: o mundo grande demais chega com a frase de simplificar, não a dos blocos de regra.
    const budget = rig({
      online: {
        ...rig().deps.online,
        createRoom: async () => {
          throw Object.assign(new OnlineRoomRefusal('RULES_INVALID'), { hint: 'world-budget' })
        },
      },
    })
    const fourth = createOnlineLabSession(budget.deps)
    await fourth.open()
    expect(fourth.state).toMatchObject({ phase: 'failed', problem: { code: 'world-budget' } })
    expect(simulatorCopy()('online.problem.world-budget')).toContain('Tire algumas árvores')
  })

  test('o jogo da sala leva os dados do motor (o mapa publicado do Mundo 3D) à tela', async () => {
    const seen: unknown[] = []
    const r = rig({
      online: {
        ...rig().deps.online,
        async artifact() {
          return {
            project: { id: PROJECT },
            rules: { r: 1 },
            declarationRules: { d: 1 },
            engineData: { version: 1, engineId: 'world-3d' },
          }
        },
      },
      async present(input) {
        seen.push(input.artifact.engineData)
        return { async close() {}, closed: new Promise<BridgeCloseReason>(() => {}) }
      },
    })
    const session = createOnlineLabSession(r.deps)
    await session.join(`${ROOM}.1`)
    const fake = r.sessions[0]!
    fake.room({ status: 'running', players: [1, 2], ready: [1, 2] })
    fake.state(confirmedSnapshot())
    await settle()
    await settle()
    expect(seen).toEqual([{ version: 1, engineId: 'world-3d' }])
    await session.leave()
  })

  test('código inválido não abre nada', async () => {
    const r = rig()
    const session = createOnlineLabSession(r.deps)
    await session.join('qualquer')
    expect(session.state).toMatchObject({ phase: 'failed', problem: { code: 'code' } })
    expect(r.sessions).toHaveLength(0)
  })
})
