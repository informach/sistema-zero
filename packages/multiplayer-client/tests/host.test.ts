import { describe, expect, test } from 'bun:test'
import { encodeSnapshotDelta } from '@sistemazero/core/multiplayer/snapshot-delta'
import {
  browserPageLifecycle,
  createHostSession,
  HostAdmissionError,
  type HostPageEvent,
  type HostSessionConfig,
} from '../src/host'
import {
  ROOM_CLIENT_MESSAGES,
  ROOM_CLOSE_CODES,
  ROOM_PROTOCOL_VERSION,
  ROOM_SERVER_MESSAGES,
  type RoomInfoMessage,
} from '../src/room-protocol'
import { RoomJoinError } from '../src/transport'
import { admissionNumber, confirmedSnapshot, FakeRoomConnection } from './support/host-fixture'

const info: RoomInfoMessage = {
  version: 1,
  status: 'running',
  round: 1,
  minimumPlayers: 2,
  players: [1, 2],
  ready: [1, 2],
  hostSlot: 1,
  you: { slot: 1, seatEpoch: 1 },
}

/** O host com conexões de mentira, pedidos de admissão contados e espera controlada. */
function rig(
  overrides: Partial<HostSessionConfig> & { refuse?: (attempt: number) => Error | null } = {},
) {
  const connections: FakeRoomConnection[] = []
  const admissions: number[] = []
  const waits: number[] = []
  let attempt = 0
  const config: HostSessionConfig = {
    async admit() {
      attempt++
      admissions.push(attempt)
      const refusal = overrides.refuse?.(attempt)
      if (refusal) throw refusal
      return admissionNumber(attempt)
    },
    async join(admission) {
      const connection = new FakeRoomConnection()
      connection.emit('ignored', admission.upgradeTicket)
      connections.push(connection)
      return connection
    },
    reconnectDelaysMs: [10, 20, 40],
    sleep: async (ms) => {
      waits.push(ms)
    },
    ...overrides,
  }
  return { config, connections, admissions, waits }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('host do navegador (MP-21): a sala online pela borda', () => {
  test('sem estado confirmado não manda controle nem ação; com ele, a sequência e o tick vêm da sala', async () => {
    const r = rig()
    const session = await createHostSession(r.config)
    const room = r.connections[0]!
    expect(session.bridge.sendInput({ action: 'move', values: [1, 0] })).toBe(false)
    expect(await session.bridge.sendAction({ action: 'collect', values: [] })).toBe(false)
    expect(room.ofType(ROOM_CLIENT_MESSAGES.input)).toEqual([])
    room.emit(ROOM_SERVER_MESSAGES.snapshot, confirmedSnapshot({ tick: 42, revision: 9 }))
    expect(session.bridge.sendInput({ action: 'move', values: [1, 0] })).toBe(true)
    expect(session.bridge.sendInput({ action: 'move', values: [0, 1] })).toBe(true)
    expect(room.ofType(ROOM_CLIENT_MESSAGES.input)).toEqual([
      { seq: 1, tick: 42, action: 'move', values: [1, 0] },
      { seq: 2, tick: 42, action: 'move', values: [0, 1] },
    ])
    expect(await session.bridge.sendAction({ action: 'collect', values: [3] })).toBe(true)
    const [command] = room.ofType(ROOM_CLIENT_MESSAGES.command) as {
      operationId: string
      expectedRevision: number
      entityId: null
      values: number[]
      viewTick: number
      action: string
    }[]
    expect(command?.operationId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    )
    expect(command).toMatchObject({
      expectedRevision: 9,
      entityId: null,
      values: [3],
      viewTick: 42,
      action: 'collect',
    })
    await session.close()
  })

  test('MP-57: com a sala em silêncio (a rede parou), o controle igual não se repete; o que muda sai e a sala de volta libera', async () => {
    let clock = 0
    const r = rig({ now: () => clock })
    const session = await createHostSession(r.config)
    const room = r.connections[0]!
    const sent = () => room.ofType(ROOM_CLIENT_MESSAGES.input).length
    room.emit(ROOM_SERVER_MESSAGES.snapshot, confirmedSnapshot({ tick: 10, revision: 1 }))
    const right = { action: 'move', values: [1, 0] }
    // Um controle a cada 40 ms, sem estado novo da sala por 3,6 s: só o primeiro segundo sai.
    for (let n = 0; n < 90; n++) {
      expect(session.bridge.sendInput(right)).toBe(true)
      clock += 40
    }
    expect(sent()).toBe(25)
    // O controle que muda sai na hora, mesmo com a sala em silêncio; repetido, não.
    expect(session.bridge.sendInput({ action: 'move', values: [0, 0] })).toBe(true)
    expect(session.bridge.sendInput({ action: 'move', values: [0, 0] })).toBe(true)
    expect(sent()).toBe(26)
    // A sala responde de novo: o controle volta a sair a cada tick.
    room.emit(ROOM_SERVER_MESSAGES.snapshot, confirmedSnapshot({ tick: 120, revision: 1 }))
    session.bridge.sendInput({ action: 'move', values: [0, 0] })
    clock += 40
    session.bridge.sendInput({ action: 'move', values: [0, 0] })
    expect(sent()).toBe(28)
    expect(room.ofType(ROOM_CLIENT_MESSAGES.input).at(-1)).toEqual({
      seq: 28,
      tick: 120,
      action: 'move',
      values: [0, 0],
    })
    await session.close()
  })

  test('a queda pede admissão NOVA, conserva a sequência acima da confirmada e manda a última intenção na volta', async () => {
    const r = rig()
    const session = await createHostSession(r.config)
    r.connections[0]!.emit(
      ROOM_SERVER_MESSAGES.snapshot,
      confirmedSnapshot({ tick: 5, lastInputSeq: 30 }),
    )
    expect(session.bridge.sendInput({ action: 'move', values: [1, 0] })).toBe(true)
    r.connections[0]!.drop(1006)
    expect(session.status).toBe('reconnecting')
    expect(session.bridge.sendInput({ action: 'move', values: [1, 0] })).toBe(false)
    await settle()
    expect(r.admissions).toEqual([1, 2])
    expect(r.connections).toHaveLength(2)
    expect(session.status).toBe('connected')
    const second = r.connections[1]!
    second.emit(ROOM_SERVER_MESSAGES.snapshot, confirmedSnapshot({ tick: 9, lastInputSeq: 31 }))
    expect(session.bridge.sendInput({ action: 'move', values: [0, 1] })).toBe(true)
    // O kernel recusa sequência repetida: a volta continua acima da última confirmada. A
    // intenção pedida durante a volta não sai no meio; sai uma vez, com o primeiro estado novo.
    expect(second.ofType(ROOM_CLIENT_MESSAGES.input)).toEqual([
      { seq: 32, tick: 9, action: 'move', values: [1, 0] },
      { seq: 33, tick: 9, action: 'move', values: [0, 1] },
    ])
    await session.close()
  })

  test('a última intenção de cada movimento volta à sala depois da queda: a soltura perdida não deixa o personagem andando', async () => {
    const r = rig()
    const session = await createHostSession(r.config)
    const first = r.connections[0]!
    first.emit(ROOM_SERVER_MESSAGES.snapshot, confirmedSnapshot({ tick: 5, lastInputSeq: 30 }))
    // A criança segura a seta e solta logo antes de a borda cair: a soltura sai pelo socket que
    // já morreu (a sala nunca a recebe) e o host só descobre a queda depois.
    expect(session.bridge.sendInput({ action: 'move', values: [1, 0] })).toBe(true)
    expect(session.bridge.sendInput({ action: 'move', values: [0, 0] })).toBe(true)
    first.drop(1006)
    await settle()
    expect(session.status).toBe('connected')
    const second = r.connections[1]!
    // Antes do primeiro estado da volta, nada sai (a sequência vem dele).
    expect(second.ofType(ROOM_CLIENT_MESSAGES.input)).toEqual([])
    second.emit(ROOM_SERVER_MESSAGES.snapshot, confirmedSnapshot({ tick: 9, lastInputSeq: 31 }))
    // Na volta, a sala recebe de novo a última intenção de cada movimento: a seta solta.
    expect(second.ofType(ROOM_CLIENT_MESSAGES.input)).toEqual([
      { seq: 33, tick: 9, action: 'move', values: [0, 0] },
    ])
    // Só uma vez por volta: os estados seguintes não repetem a intenção.
    second.emit(ROOM_SERVER_MESSAGES.snapshot, confirmedSnapshot({ tick: 10, lastInputSeq: 32 }))
    expect(second.ofType(ROOM_CLIENT_MESSAGES.input)).toHaveLength(1)
    await session.close()
  })

  test('bilhete recusado ou borda fora pedem outra admissão; sem direito, a sessão acaba sem insistir', async () => {
    const r = rig({
      refuse: (attempt) =>
        attempt === 2
          ? new RoomJoinError('TICKET_INVALID')
          : attempt === 3
            ? new HostAdmissionError('SPACE_FORBIDDEN')
            : null,
    })
    const session = await createHostSession(r.config)
    r.connections[0]!.drop(4503)
    expect(await session.closed).toBe('access-ended')
    expect(r.admissions).toEqual([1, 2, 3])
    expect(session.status).toBe('closed')
    expect(session.bridge.sendInput({ action: 'move', values: [1, 0] })).toBe(false)
  })

  test('a recusa do adaptador do BFF (outra classe, o mesmo formato) também acaba o direito sem insistir', async () => {
    // O adaptador real (`MultiplayerOnlineError` do member-shell) não é `HostAdmissionError`: o host
    // lê o código pela forma (`Error` com `code`), não pela classe.
    class AdapterRefusal extends Error {
      constructor(readonly code: string) {
        super(code)
        this.name = 'AdapterRefusal'
      }
    }
    for (const code of [
      'SPACE_FORBIDDEN',
      'HOSTING_UNAVAILABLE',
      'ACCESS_ENDED',
      // O BFF responde 404 para quem saiu da equipe; a borda, 401/403 sem o código do contrato.
      'NOT_FOUND',
      'FORBIDDEN',
      'UNAUTHENTICATED',
      'HTTP_401',
      'HTTP_403',
      'HTTP_404',
    ]) {
      const r = rig({ refuse: (attempt) => (attempt > 1 ? new AdapterRefusal(code) : null) })
      const session = await createHostSession(r.config)
      r.connections[0]!.drop(1006)
      expect({ code, reason: await session.closed }).toEqual({ code, reason: 'access-ended' })
      expect({ code, admissions: r.admissions }).toEqual({ code, admissions: [1, 2] })
    }
  })

  test('falha passageira do adaptador (rede, 5xx, limite) tenta de novo; recusa desconhecida encerra sem insistir', async () => {
    class AdapterRefusal extends Error {
      constructor(readonly code: string) {
        super(code)
      }
    }
    for (const failure of [
      new TypeError('Failed to fetch'),
      new AdapterRefusal('SERVICE_UNAVAILABLE'),
      new AdapterRefusal('UPSTREAM_TIMEOUT'),
      new AdapterRefusal('HTTP_502'),
      new AdapterRefusal('HTTP_429'),
    ]) {
      const r = rig({ refuse: (attempt) => (attempt > 1 ? failure : null) })
      const session = await createHostSession(r.config)
      r.connections[0]!.drop(1006)
      expect({ failure: String(failure), reason: await session.closed }).toEqual({
        failure: String(failure),
        reason: 'transport',
      })
      expect(r.admissions).toEqual([1, 2, 3, 4])
    }
    const r = rig({
      refuse: (attempt) => (attempt > 1 ? new AdapterRefusal('UPSTREAM_INCOMPATIBLE') : null),
    })
    const session = await createHostSession(r.config)
    r.connections[0]!.drop(1006)
    expect(await session.closed).toBe('ended')
    expect(r.admissions).toEqual([1, 2])
  })

  test('tentativas esgotadas acabam como falha de transporte', async () => {
    const r = rig({
      refuse: (attempt) => (attempt > 1 ? new RoomJoinError('TICKET_INVALID') : null),
    })
    const session = await createHostSession(r.config)
    r.connections[0]!.drop(1006)
    expect(await session.closed).toBe('transport')
    expect(r.waits).toEqual([10, 20, 40])
  })

  test('sem lista própria, a volta tenta até o prazo de volta da sala (60 s), não só 8 s', async () => {
    const { reconnectDelaysMs: _lista, ...semLista } = rig().config
    const r = rig({
      refuse: (attempt) => (attempt > 1 ? new RoomJoinError('SERVICE_UNAVAILABLE') : null),
    })
    const session = await createHostSession({
      ...semLista,
      admit: r.config.admit,
      join: r.config.join,
      sleep: r.config.sleep,
    })
    r.connections[0]!.drop(1006)
    expect(await session.closed).toBe('transport')
    const total = r.waits.reduce((sum, ms) => sum + ms, 0)
    // A sala guarda o lugar por `reconnectMs` (60 s): o navegador tenta durante quase todo o prazo,
    // começando rápido (queda curta volta logo) e sem passar do prazo do servidor.
    expect(r.waits.slice(0, 3)).toEqual([250, 500, 1_000])
    expect(total).toBeGreaterThan(50_000)
    expect(total).toBeLessThan(60_000)
    expect(Math.max(...r.waits)).toBeLessThanOrEqual(5_000)
  })

  test('a sala que encerra, troca a conexão ou recusa o protocolo não volta sozinha', async () => {
    for (const [code, reason] of [
      [ROOM_CLOSE_CODES.ended, 'ended'],
      [ROOM_CLOSE_CODES.replaced, 'replaced'],
      [ROOM_CLOSE_CODES.protocol, 'protocol'],
      [ROOM_CLOSE_CODES.failed, 'failed'],
    ] as const) {
      const r = rig()
      const session = await createHostSession(r.config)
      r.connections[0]!.drop(code)
      expect(await session.closed).toBe(reason)
      expect(r.admissions).toEqual([1])
    }
  })

  test('fim do direito com a tela aberta: a recusa da sala antes do encerramento acaba como direito perdido', async () => {
    // A sala tira a pessoa (expulsão, direito vencido, responsável que desaprova) ou acaba por
    // direito do autor: recusa a vaga com o código do contrato e fecha a conexão como encerrada.
    for (const code of ['SPACE_FORBIDDEN', 'ACCESS_ENDED', 'HOSTING_UNAVAILABLE']) {
      const r = rig()
      const session = await createHostSession(r.config)
      r.connections[0]!.emit(ROOM_SERVER_MESSAGES.refused, { code, operationId: null })
      r.connections[0]!.drop(ROOM_CLOSE_CODES.ended)
      expect(await session.closed).toBe('access-ended')
      expect(r.admissions).toEqual([1])
    }
    // A recusa de um pedido (com operação) ou outro código não muda o encerramento da sala.
    for (const refusal of [
      { code: 'SPACE_FORBIDDEN', operationId: 'op-1' },
      { code: 'RATE_LIMITED', operationId: null },
      { code: 'PUBLICATION_HIDDEN', operationId: null },
    ]) {
      const r = rig()
      const session = await createHostSession(r.config)
      r.connections[0]!.emit(ROOM_SERVER_MESSAGES.refused, refusal)
      r.connections[0]!.drop(ROOM_CLOSE_CODES.ended)
      expect(await session.closed).toBe('ended')
    }
  })

  test('posse perdida (eleição, retomada ou drenagem, 6.6) volta com admissão nova: a sala segue em outro nó', async () => {
    const r = rig()
    const session = await createHostSession(r.config)
    r.connections[0]!.drop(ROOM_CLOSE_CODES.fenced)
    await settle()
    expect(r.admissions).toEqual([1, 2])
    expect(session.status).toBe('connected')
    await session.close()
  })

  test('sair é consentido, avisa a sala e não reconecta', async () => {
    const r = rig()
    const session = await createHostSession(r.config)
    await session.close()
    expect(r.connections[0]!.ofType(ROOM_CLIENT_MESSAGES.leave)).toEqual([{}])
    expect(r.connections[0]!.leftConsented).toBe(true)
    expect(await session.closed).toBe('left')
    expect(r.admissions).toEqual([1])
  })

  test('MP-45: o segundo pedido de saída espera a mesma saída consentida (a página só navega depois)', async () => {
    const slow = new FakeRoomConnection()
    let confirm: () => void = () => {}
    slow.leave = () =>
      new Promise<void>((resolve) => {
        confirm = () => {
          slow.leftConsented = true
          resolve()
        }
      })
    const controller = new AbortController()
    const r = rig({ join: async () => slow })
    const session = await createHostSession({ ...r.config, signal: controller.signal })
    // O sinal da página aborta (a primeira saída começa) e a tela também pede para fechar.
    controller.abort()
    let second = false
    const closing = session.close().then(() => {
      second = true
    })
    await settle()
    expect(slow.ofType(ROOM_CLIENT_MESSAGES.leave)).toEqual([{}])
    // A sala ainda não confirmou: quem pediu de novo continua esperando.
    expect(second).toBe(false)
    confirm()
    await closing
    expect(second).toBe(true)
    expect(slow.leftConsented).toBe(true)
    expect(slow.terminated).toBe(0)
    expect(await session.closed).toBe('left')
  })

  test('a saída que a sala não confirma no prazo encerra o socket e a sessão (falha fechada)', async () => {
    const stuck = new FakeRoomConnection()
    stuck.leave = () => new Promise<void>(() => {})
    const r = rig({ join: async () => stuck, leaveTimeoutMs: 5 })
    const session = await createHostSession(r.config)
    const outcome = await Promise.race([
      session.close().then(() => 'fechou'),
      new Promise((resolve) => setTimeout(() => resolve('pendurou'), 500)),
    ])
    expect(outcome).toBe('fechou')
    expect(stuck.ofType(ROOM_CLIENT_MESSAGES.leave)).toEqual([{}])
    expect(stuck.terminated).toBe(1)
    expect(await session.closed).toBe('left')
    expect(session.control('start')).toBe(false)
  })

  test('a saída que falha também encerra o socket', async () => {
    const broken = new FakeRoomConnection()
    broken.leave = async () => {
      throw new Error('socket já caiu')
    }
    const r = rig({ join: async () => broken })
    const session = await createHostSession(r.config)
    await session.close()
    expect(broken.terminated).toBe(1)
    expect(await session.closed).toBe('left')
  })

  test('o sinal de quem hospeda encerra a sessão como saída', async () => {
    const controller = new AbortController()
    const r = rig({ signal: controller.signal })
    const session = await createHostSession(r.config)
    controller.abort()
    expect(await session.closed).toBe('left')
    expect(r.connections[0]!.leftConsented).toBe(true)
  })

  test('a primeira admissão recusada falha a abertura, sem sessão pendurada', async () => {
    const r = rig({ refuse: () => new HostAdmissionError('HOSTING_UNAVAILABLE') })
    await expect(createHostSession(r.config)).rejects.toMatchObject({ code: 'HOSTING_UNAVAILABLE' })
    expect(r.connections).toHaveLength(0)
  })

  test('estado, sala e recusas chegam a quem assina; os controles da sala vão pelo protocolo', async () => {
    const r = rig()
    const session = await createHostSession(r.config)
    const room = r.connections[0]!
    const states: number[] = []
    const stop = session.bridge.subscribeState((snapshot) => states.push(snapshot.publicState.tick))
    let changes = 0
    session.subscribe(() => changes++)
    room.emit(ROOM_SERVER_MESSAGES.room, info)
    room.emit(ROOM_SERVER_MESSAGES.snapshot, confirmedSnapshot({ tick: 1 }))
    room.emit(ROOM_SERVER_MESSAGES.refused, { code: 'ADMISSION_PENDING', operationId: null })
    stop()
    room.emit(ROOM_SERVER_MESSAGES.snapshot, confirmedSnapshot({ tick: 2 }))
    expect(states).toEqual([1])
    expect(session.info).toEqual(info)
    expect(session.latest?.publicState.tick).toBe(2)
    expect(session.lastRefusal).toEqual({ code: 'ADMISSION_PENDING', operationId: null })
    expect(changes).toBeGreaterThanOrEqual(3)
    for (const type of ['ready', 'start', 'pause', 'resume', 'restart'] as const)
      expect(session.control(type)).toBe(true)
    expect(room.sent.slice(-5).map((message) => message.type)).toEqual([
      ROOM_CLIENT_MESSAGES.ready,
      ROOM_CLIENT_MESSAGES.start,
      ROOM_CLIENT_MESSAGES.pause,
      ROOM_CLIENT_MESSAGES.resume,
      ROOM_CLIENT_MESSAGES.restart,
    ])
    await session.close()
    expect(session.control('start')).toBe(false)
  })

  test('MP-45: a reação pronta sai pelo protocolo, e as dos outros chegam a quem assina', async () => {
    const r = rig()
    const session = await createHostSession(r.config)
    const room = r.connections[0]!
    const seen: unknown[] = []
    const stop = session.subscribeReactions((event) => seen.push(event))
    expect(session.react('boa')).toBe(true)
    expect(room.ofType(ROOM_CLIENT_MESSAGES.react)).toEqual([{ reaction: 'boa' }])
    // Fora da lista não sai (nada de texto livre).
    expect(session.react('oi' as never)).toBe(false)
    expect(room.ofType(ROOM_CLIENT_MESSAGES.react)).toHaveLength(1)
    room.emit(ROOM_SERVER_MESSAGES.reaction, { slot: 2, reaction: 'valeu' })
    // Formato errado não vira reação.
    room.emit(ROOM_SERVER_MESSAGES.reaction, { slot: 2, reaction: 'valeu', name: 'Ana' })
    room.emit(ROOM_SERVER_MESSAGES.reaction, { slot: 9, reaction: 'valeu' })
    stop()
    room.emit(ROOM_SERVER_MESSAGES.reaction, { slot: 3, reaction: 'uau' })
    expect(seen).toEqual([{ slot: 2, reaction: 'valeu' }])
    await session.close()
    expect(session.react('boa')).toBe(false)
  })

  test('mensagem fora do formato da sala é ignorada, sem virar estado', async () => {
    const r = rig()
    const session = await createHostSession(r.config)
    const room = r.connections[0]!
    room.emit(ROOM_SERVER_MESSAGES.snapshot, { version: 1, publicState: 'x' })
    room.emit(ROOM_SERVER_MESSAGES.room, { version: 2 })
    expect(session.latest).toBeNull()
    expect(session.info).toBeNull()
    await session.close()
  })
})

/** A página de mentira: o teste diz quando ela vai para o cache, congela ou volta. */
function page() {
  let listener: ((event: HostPageEvent) => void) | null = null
  let stopped = 0
  return {
    lifecycle: {
      subscribe(next: (event: HostPageEvent) => void) {
        listener = next
        return () => {
          listener = null
          stopped++
        }
      },
    },
    emit(event: HostPageEvent) {
      listener?.(event)
    },
    get listening() {
      return listener !== null
    },
    get stopped() {
      return stopped
    },
  }
}

describe('host do navegador (MP-21): suspensão e volta da aba', () => {
  test('página no cache ou congelada: o socket fecha já, sem saída consentida, e nenhuma volta sai até ela voltar', async () => {
    const p = page()
    const r = rig({ lifecycle: p.lifecycle })
    const session = await createHostSession(r.config)
    r.connections[0]!.emit(
      ROOM_SERVER_MESSAGES.snapshot,
      confirmedSnapshot({ tick: 5, lastInputSeq: 12 }),
    )
    p.emit('suspend')
    await settle()
    // Para a sala é uma queda: o lugar fica guardado; nada de "saí da sala".
    expect(r.connections[0]!.terminated).toBe(1)
    expect(r.connections[0]!.leftConsented).toBeNull()
    expect(session.status).toBe('reconnecting')
    expect(session.bridge.sendInput({ action: 'move', values: [1, 0] })).toBe(false)
    await settle()
    expect(r.admissions).toEqual([1])
    // De volta: admissão NOVA na hora, e a sequência continua acima da confirmada.
    p.emit('resume')
    await settle()
    await settle()
    expect(r.admissions).toEqual([1, 2])
    expect(session.status).toBe('connected')
    r.connections[1]!.emit(
      ROOM_SERVER_MESSAGES.snapshot,
      confirmedSnapshot({ tick: 9, lastInputSeq: 12 }),
    )
    expect(session.bridge.sendInput({ action: 'move', values: [0, 1] })).toBe(true)
    // A direção pedida enquanto a aba estava suspensa chega com o primeiro estado da volta.
    expect(r.connections[1]!.ofType(ROOM_CLIENT_MESSAGES.input)).toEqual([
      { seq: 13, tick: 9, action: 'move', values: [1, 0] },
      { seq: 14, tick: 9, action: 'move', values: [0, 1] },
    ])
    await session.close()
  })

  test('a aba de volta acorda a volta que esperava a próxima tentativa', async () => {
    const p = page()
    // A espera só acaba quando a sessão acaba: sem o acordar, a volta não sairia.
    const r = rig({
      lifecycle: p.lifecycle,
      sleep: (_ms, signal) =>
        new Promise<void>((resolve) => signal.addEventListener('abort', () => resolve())),
    })
    const session = await createHostSession(r.config)
    r.connections[0]!.drop(1006)
    await settle()
    expect(session.status).toBe('reconnecting')
    expect(r.admissions).toEqual([1])
    p.emit('resume')
    await settle()
    await settle()
    expect(r.admissions).toEqual([1, 2])
    expect(session.status).toBe('connected')
    await session.close()
  })

  test('MP-57: a rede de volta (o `online` da janela) acorda a volta que esperava a próxima tentativa', async () => {
    // A página de verdade (`browserPageLifecycle`) numa janela de mentira: o teste dispara o evento.
    const listeners = new Map<string, (event: { persisted?: boolean }) => void>()
    const target = (prefix: string) => ({
      addEventListener(type: string, listener: (event: { persisted?: boolean }) => void) {
        listeners.set(`${prefix}:${type}`, listener)
      },
      removeEventListener(type: string) {
        listeners.delete(`${prefix}:${type}`)
      },
    })
    // A espera só acaba quando a sessão acaba: sem o acordar, a volta não sairia.
    const r = rig({
      lifecycle: browserPageLifecycle({
        ...target('window'),
        document: { ...target('document'), visibilityState: 'visible' },
      }),
      sleep: (_ms, signal) =>
        new Promise<void>((resolve) => signal.addEventListener('abort', () => resolve())),
    })
    const session = await createHostSession(r.config)
    r.connections[0]!.drop(1006)
    await settle()
    expect(session.status).toBe('reconnecting')
    expect(r.admissions).toEqual([1])
    listeners.get('window:online')?.({})
    await settle()
    await settle()
    expect(r.admissions).toEqual([1, 2])
    expect(session.status).toBe('connected')
    await session.close()
  })

  test('MP-57: com a aba suspensa, a rede de volta não abre nada; a volta espera a aba voltar', async () => {
    const p = page()
    const r = rig({ lifecycle: p.lifecycle })
    const session = await createHostSession(r.config)
    p.emit('suspend')
    await settle()
    p.emit('online')
    await settle()
    await settle()
    expect(r.admissions).toEqual([1])
    expect(session.status).toBe('reconnecting')
    p.emit('resume')
    await settle()
    await settle()
    expect(r.admissions).toEqual([1, 2])
    expect(session.status).toBe('connected')
    await session.close()
  })

  test('MP-57: conectada, a rede de volta não abre outra conexão', async () => {
    const p = page()
    const r = rig({ lifecycle: p.lifecycle })
    const session = await createHostSession(r.config)
    p.emit('online')
    await settle()
    await settle()
    expect(r.admissions).toEqual([1])
    expect(r.connections).toHaveLength(1)
    expect(session.status).toBe('connected')
    await session.close()
  })

  test('suspensa durante a volta, nada sai; ao voltar, sai uma admissão só', async () => {
    const p = page()
    const r = rig({ lifecycle: p.lifecycle })
    const session = await createHostSession(r.config)
    p.emit('suspend')
    p.emit('suspend')
    await settle()
    await settle()
    expect(r.admissions).toEqual([1])
    p.emit('resume')
    p.emit('resume')
    await settle()
    await settle()
    expect(r.admissions).toEqual([1, 2])
    expect(r.connections).toHaveLength(2)
    await session.close()
  })

  test('a sessão que acaba desliga a escuta da página; evento depois disso não abre nada', async () => {
    const p = page()
    const r = rig({ lifecycle: p.lifecycle })
    const session = await createHostSession(r.config)
    expect(p.listening).toBe(true)
    await session.close()
    expect(p.listening).toBe(false)
    expect(p.stopped).toBe(1)
    p.emit('resume')
    await settle()
    expect(r.admissions).toEqual([1])
  })

  test('a página do navegador: cache e congelamento suspendem; cache, retomada e aba visível voltam; a rede de volta acorda', () => {
    const listeners = new Map<string, (event: { persisted?: boolean }) => void>()
    const target = (prefix: string) => ({
      addEventListener(type: string, listener: (event: { persisted?: boolean }) => void) {
        listeners.set(`${prefix}:${type}`, listener)
      },
      removeEventListener(type: string) {
        listeners.delete(`${prefix}:${type}`)
      },
    })
    const doc = { ...target('document'), visibilityState: 'hidden' }
    const win = { ...target('window'), document: doc }
    const events: HostPageEvent[] = []
    const stop = browserPageLifecycle(win).subscribe((event) => events.push(event))
    listeners.get('window:pagehide')?.({ persisted: false })
    listeners.get('window:pagehide')?.({ persisted: true })
    listeners.get('document:freeze')?.({})
    listeners.get('window:pageshow')?.({ persisted: false })
    listeners.get('window:pageshow')?.({ persisted: true })
    listeners.get('document:resume')?.({})
    listeners.get('document:visibilitychange')?.({})
    doc.visibilityState = 'visible'
    listeners.get('document:visibilitychange')?.({})
    listeners.get('window:online')?.({})
    expect(events).toEqual(['suspend', 'suspend', 'resume', 'resume', 'resume', 'online'])
    stop()
    expect(listeners.size).toBe(0)
    // Fora do navegador (sem `window`), nada a escutar.
    expect(() => browserPageLifecycle(null).subscribe(() => {})()).not.toThrow()
  })
})

describe('host do navegador (MP-58): o estado em deltas', () => {
  test('pede deltas só à sala que disse que sabe; a sala antiga segue com o retrato inteiro', async () => {
    const r = rig()
    const session = await createHostSession(r.config)
    const room = r.connections[0]!
    // A sala de antes da atualização não diz a versão: nada de pedir.
    room.emit(ROOM_SERVER_MESSAGES.room, info)
    expect(room.ofType(ROOM_CLIENT_MESSAGES.protocol)).toEqual([])
    room.emit(ROOM_SERVER_MESSAGES.snapshot, confirmedSnapshot({ tick: 10, revision: 1 }))
    expect(session.latest?.publicState.tick).toBe(10)
    // A sala nova diz a versão dela: o host pede uma vez por conexão.
    room.emit(ROOM_SERVER_MESSAGES.room, { ...info, protocol: ROOM_PROTOCOL_VERSION })
    room.emit(ROOM_SERVER_MESSAGES.room, { ...info, protocol: ROOM_PROTOCOL_VERSION })
    expect(room.ofType(ROOM_CLIENT_MESSAGES.protocol)).toEqual([{ version: 2 }])
    // Uma sala de uma versão futura recebe o pedido da versão deste host.
    const next = rig()
    await createHostSession(next.config)
    next.connections[0]!.emit(ROOM_SERVER_MESSAGES.room, { ...info, protocol: 9 })
    expect(next.connections[0]!.ofType(ROOM_CLIENT_MESSAGES.protocol)).toEqual([
      { version: ROOM_PROTOCOL_VERSION },
    ])
    await session.close()
  })

  test('o delta aplicado sobre o retrato vira o estado de todos os observadores; o de outra base é descartado', async () => {
    const r = rig()
    const session = await createHostSession(r.config)
    const room = r.connections[0]!
    const seen: number[] = []
    session.bridge.subscribeState((snapshot) => seen.push(snapshot.publicState.tick))
    const base = confirmedSnapshot({ tick: 10, revision: 1, lastInputSeq: 3 })
    const second = confirmedSnapshot({ tick: 12, revision: 2, lastInputSeq: 4 })
    const third = confirmedSnapshot({ tick: 14, revision: 2, lastInputSeq: 5 })
    // Delta antes de qualquer retrato (sem base): nada muda.
    room.emit(ROOM_SERVER_MESSAGES.delta, encodeSnapshotDelta(base, second))
    expect(session.latest).toBeNull()
    room.emit(ROOM_SERVER_MESSAGES.snapshot, base)
    room.emit(ROOM_SERVER_MESSAGES.delta, encodeSnapshotDelta(base, second))
    expect(JSON.stringify(session.latest)).toBe(JSON.stringify(second))
    // O delta de outra base (perdido no meio) não muda o estado; o próximo que casa, sim.
    room.emit(ROOM_SERVER_MESSAGES.delta, encodeSnapshotDelta(base, third))
    expect(session.latest?.publicState.tick).toBe(12)
    room.emit(ROOM_SERVER_MESSAGES.delta, encodeSnapshotDelta(second, third))
    expect(JSON.stringify(session.latest)).toBe(JSON.stringify(third))
    expect(seen).toEqual([10, 12, 14])
    // O controle sai com a sequência e o tick do estado montado pelo delta.
    session.bridge.sendInput({ action: 'move', values: [1, 0] })
    expect(room.ofType(ROOM_CLIENT_MESSAGES.input)).toEqual([
      { seq: 6, tick: 14, action: 'move', values: [1, 0] },
    ])
    await session.close()
  })

  test('a conexão nova não aplica delta sobre a base da conexão antiga', async () => {
    const r = rig()
    const session = await createHostSession(r.config)
    const first = r.connections[0]!
    const base = confirmedSnapshot({ tick: 10, revision: 1 })
    first.emit(ROOM_SERVER_MESSAGES.snapshot, base)
    first.drop(1006)
    await settle()
    await settle()
    expect(r.connections.length).toBe(2)
    const second = r.connections[1]!
    second.emit(
      ROOM_SERVER_MESSAGES.delta,
      encodeSnapshotDelta(base, confirmedSnapshot({ tick: 12 })),
    )
    expect(session.latest?.publicState.tick).toBe(10)
    second.emit(ROOM_SERVER_MESSAGES.snapshot, confirmedSnapshot({ tick: 20, revision: 4 }))
    expect(session.latest?.publicState.tick).toBe(20)
    await session.close()
  })
})
