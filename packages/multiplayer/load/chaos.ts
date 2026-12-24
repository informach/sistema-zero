/**
 * MP-58: as falhas injetadas com as salas jogando. Cada caso devolve o plano (quando a falha
 * começou e acabou, que salas ela atinge e a conferência própria); a etapa (`stage.ts`) cruza o
 * plano com o que cada jogador viu (quedas e voltas) e com o banco (ações com ACK no diário, motivo
 * de quem fechou). O orçamento: volta ≤ 60 s ou encerramento claro, zero ação confirmada perdida,
 * nenhuma sala em dois nós e, para quem a falha não atingiu, nenhum buraco > 5 s.
 */
import { randomUUID } from 'node:crypto'
import { jtiHash } from '../src/infrastructure/socket/socket-admission'
import { qualificationDocker as docker } from '../src/qualification/docker'
import { GATEWAY_ORIGIN } from '../tests/helpers/gateway-process'
import { rawHandshake } from '../tests/helpers/raw-handshake'
import { LoadPlayer } from './clients'
import type { ChaosContext, ChaosPlan } from './stage'

/** O nó com mais salas agora (a falha atinge o que mais importa). */
async function busiest(context: ChaosContext): Promise<{ name: string; rooms: string[] }> {
  const byNode = await context.roomsByNode()
  const [name, rooms] = [...byNode].sort((a, b) => b[1].length - a[1].length)[0] ?? ['', []]
  if (!name) throw new Error('nenhum nó com salas')
  return { name, rooms }
}

/** Espera o ensaio assentar antes da falha (as salas já mediram um pouco sem ela). */
const settle = (context: ChaosContext) => context.sleep(15_000)

async function restartSamePort(context: ChaosContext, name: string, port: number, extra = {}) {
  await context.stack.startNode(name, { port, ...extra })
}

export const CHAOS_CASES: Record<string, (context: ChaosContext) => Promise<ChaosPlan[]>> = {
  /** kill -9 do nó com mais salas: o outro elege, restaura e repete o diário (cauda no banco). */
  async 'kill-9'(context) {
    await settle(context)
    const target = await busiest(context)
    const port = context.stack.nodes.get(target.name)!.port
    const faultAt = Date.now()
    await context.stack.stopNode(target.name, 'SIGKILL')
    await context.sleep(45_000)
    await restartSamePort(context, target.name, port)
    return [{ kind: 'kill-9', faultAt, endAt: Date.now(), affected: target.rooms }]
  },

  /** Redis pausado (perdido) por 20 s e depois esvaziado (recriado): salas abertas seguem. */
  async 'redis-perdido'(context) {
    await settle(context)
    const id = await context.stack.redisContainer()
    const gateway = [...context.stack.gateways.values()][0]!.url
    const faultAt = Date.now()
    await docker(['pause', id])
    // Sala nova durante a falha: recusada (o nó sem registro não fica pronto nem abre sala).
    await context.sleep(16_000)
    const during = await tryCreate(gateway, context.stack.publicationIds['coop-2d'])
    await context.sleep(4_000)
    await docker(['unpause', id])
    await docker(['exec', id, 'redis-cli', 'FLUSHALL'])
    const restoredAt = Date.now()
    let createdAfter: number | null = null
    while (Date.now() - restoredAt < 60_000) {
      if ((await tryCreate(gateway, context.stack.publicationIds['coop-2d'])) === 201) {
        createdAfter = Date.now() - restoredAt
        break
      }
      await context.sleep(1_000)
    }
    return [
      {
        kind: 'redis-perdido-e-recriado',
        faultAt,
        endAt: restoredAt,
        affected: [],
        check: async () => ({
          ok: during !== 201 && createdAfter !== null,
          recoveryMs: createdAfter,
          notes: `criação durante a falha: ${during}; sala nova ${createdAfter === null ? 'não voltou' : `voltou em ${createdAfter} ms`} depois do Redis recriado`,
        }),
      },
    ]
  },

  /** R2 lento (3 s por operação) e depois fora (40 s): a cauda no banco segura as ações. */
  async 'r2-lento-e-fora'(context) {
    await settle(context)
    const names = [...context.stack.nodes.keys()]
    const affected = [...(await context.roomsByNode()).values()].flat()
    const slowAt = Date.now()
    for (const name of names) await context.stack.faults(name, { r2DelayMs: 3_000 })
    await context.sleep(25_000)
    for (const name of names) await context.stack.faults(name, { r2DelayMs: 0, r2Down: true })
    const downAt = Date.now()
    await context.sleep(45_000)
    for (const name of names) await context.stack.faults(name, { r2Down: false })
    return [
      {
        kind: 'r2-lento',
        faultAt: slowAt,
        endAt: downAt,
        affected: [],
        notes: 'R2 com 3 s por operação: só o checkpoint espera; o ACK vem do banco',
      },
      {
        kind: 'r2-fora-45s',
        faultAt: downAt,
        endAt: Date.now(),
        affected,
        notes: 'sem checkpoint por mais de 30 s, a sala para de avançar e volta quando o R2 volta',
      },
    ]
  },

  /** Upload incompleto (o objeto chega cortado) e kill -9: volta pelo último checkpoint bom. */
  async 'r2-incompleto'(context) {
    await settle(context)
    const target = await busiest(context)
    const port = context.stack.nodes.get(target.name)!.port
    await context.stack.faults(target.name, { r2Truncate: true })
    await context.sleep(12_000)
    const faultAt = Date.now()
    await context.stack.stopNode(target.name, 'SIGKILL')
    await context.sleep(45_000)
    await restartSamePort(context, target.name, port)
    return [
      {
        kind: 'r2-incompleto-e-kill-9',
        faultAt,
        endAt: Date.now(),
        affected: target.rooms,
        notes: '12 s de checkpoints cortados (recusados na releitura) antes da queda',
      },
    ]
  },

  /** Banco lento (250 ms por gravação da sala) por 30 s: o ACK atrasa, nada se perde. */
  async 'banco-lento'(context) {
    await settle(context)
    const names = [...context.stack.nodes.keys()]
    const faultAt = Date.now()
    for (const name of names) await context.stack.faults(name, { dbDelayMs: 250 })
    await context.sleep(30_000)
    for (const name of names) await context.stack.faults(name, { dbDelayMs: 0 })
    return [{ kind: 'banco-lento', faultAt, endAt: Date.now(), affected: [] }]
  },

  /** Rede dividida: o nó perde o banco por 30 s (a posse vence) e o outro retoma as salas. */
  async 'rede-dividida'(context) {
    await settle(context)
    const target = await busiest(context)
    const faultAt = Date.now()
    await context.stack.faults(target.name, { dbHang: true })
    await context.sleep(30_000)
    await context.stack.faults(target.name, { dbHang: false })
    await context.sleep(20_000)
    return [{ kind: 'rede-dividida', faultAt, endAt: Date.now(), affected: target.rooms }]
  },

  /** Processo zumbi: o nó congela (SIGSTOP) 30 s, o outro retoma; ao voltar, ele não confirma nada. */
  async zumbi(context) {
    await settle(context)
    const target = await busiest(context)
    const faultAt = Date.now()
    await context.stack.signal(target.name, 'SIGSTOP')
    await context.sleep(30_000)
    await context.stack.signal(target.name, 'SIGCONT')
    await context.sleep(20_000)
    // Acordado, o zumbi não pode confirmar nada (a posse dele venceu). Se ele morrer ao acordar, o
    // nó volta (como o Railway reinicia a réplica) e o fato vai nas notas.
    const exitCode = context.stack.nodes.get(target.name)?.child.exitCode ?? null
    const restarted = await context.stack.ensureAlive(target.name)
    return [
      {
        kind: 'processo-zumbi',
        faultAt,
        endAt: Date.now(),
        affected: target.rooms,
        notes: restarted
          ? `o nó zumbi saiu ao acordar (código ${exitCode}) e voltou na mesma porta`
          : 'o nó zumbi acordou e seguiu de pé sem confirmar nada',
      },
    ]
  },

  /** Kernel travado: um processo do kernel congela; o prazo o mata e as salas dele fecham com motivo. */
  async 'kernel-travado'(context) {
    await settle(context)
    const target = await busiest(context)
    // O processo do kernel que TEM sala (o pool diz quantas salas cada processo atende).
    const pool = (await context.stack.counters(target.name))?.pool
    const index = pool?.roomsPerProcess.findIndex((rooms) => rooms > 0) ?? -1
    const kernel = index >= 0 ? pool?.pids[index] : undefined
    if (!kernel) throw new Error('o nó não tem processo do kernel com sala')
    const faultAt = Date.now()
    process.kill(kernel, 'SIGSTOP')
    await context.sleep(20_000)
    try {
      process.kill(kernel, 'SIGCONT')
    } catch {
      /* o pool já matou o processo travado */
    }
    return [
      {
        kind: 'kernel-travado',
        faultAt,
        endAt: Date.now(),
        affected: target.rooms,
        notes: 'as salas do processo travado acabam com motivo; as dos outros processos seguem',
      },
    ]
  },

  /** O mesmo bilhete de upgrade usado duas vezes: o segundo nunca abre socket. */
  async 'bilhete-repetido'(context) {
    await settle(context)
    const gateway = [...context.stack.gateways.values()][0]!.url
    const host = new LoadPlayer(
      gateway,
      9_000_000,
      () => {},
      () => {},
      () => {},
    )
    const room = await host.create(context.stack.publicationIds['coop-2d'])
    await host.join(room.roomId, room.generation)
    const ticket = host.lastAdmission!.upgradeTicket
    const claims = JSON.parse(
      Buffer.from(ticket.split('.')[0] ?? '', 'base64url').toString('utf8'),
    ) as {
      node: string
      room: string
    }
    const faultAt = Date.now()
    const { jti } = JSON.parse(
      Buffer.from(ticket.split('.')[0] ?? '', 'base64url').toString('utf8'),
    ) as { jti: string }
    const replay = await rawHandshake(
      Number(new URL(gateway).port),
      `/multiplayer/v1/socket/${claims.node}/${claims.room}?ticket=${encodeURIComponent(ticket)}`,
      [
        'connection: Upgrade',
        'upgrade: websocket',
        `origin: ${GATEWAY_ORIGIN}`,
        'x-forwarded-for: 10.250.0.1',
      ],
    )
    // O transporte pode até aceitar o WebSocket (101): o que não pode é a reserva ser usada de
    // novo. O banco conta um uso do bilhete e um só lugar conectado.
    await context.sleep(3_000)
    const [uses] = await context.stack.rig.db.sql<{ n: number }[]>`
      select count(*)::int as n from multiplayer.upgrade_ticket_uses where jti_hash = ${jtiHash(jti)}`
    const [seats] = await context.stack.rig.db.sql<{ n: number }[]>`
      select count(*)::int as n from multiplayer.room_participants
      where room_id = ${room.roomId} and status = 'connected'`
    await host.room?.leave(true).catch(() => undefined)
    await host.post(`/multiplayer/v1/rooms/${room.roomId}/close`, { generation: room.generation })
    return [
      {
        kind: 'bilhete-repetido',
        faultAt,
        endAt: Date.now(),
        affected: [],
        check: async () => ({
          ok: (uses?.n ?? 0) === 1 && (seats?.n ?? 0) === 1,
          recoveryMs: 0,
          notes: `bilhete repetido: transporte ${replay.status}${replay.closeCode ? ` fechado com ${replay.closeCode}` : ''}, ${uses?.n ?? 0} uso do bilhete no banco, ${seats?.n ?? 0} lugar conectado`,
        }),
      },
    ]
  },

  /** Relógio desalinhado: um nó adiantado 4 s cai e o outro retoma no prazo. */
  async 'relogio-desalinhado'(context) {
    // O nó B já sobe adiantado (o orquestrador o reinicia com o desvio antes da etapa).
    await settle(context)
    const skewed = [...context.stack.nodes.keys()].find((name) => name.endsWith('-adiantado'))
    if (!skewed) throw new Error('sem nó adiantado')
    const rooms = (await context.roomsByNode()).get(skewed) ?? []
    const faultAt = Date.now()
    await context.stack.stopNode(skewed, 'SIGKILL')
    await context.sleep(45_000)
    return [
      {
        kind: 'relogio-desalinhado',
        faultAt,
        endAt: Date.now(),
        affected: rooms,
        notes: 'nó com o relógio 4 s adiantado cai; o outro elege e retoma',
      },
    ]
  },
}

async function tryCreate(gateway: string, publicationId: string): Promise<number> {
  const player = new LoadPlayer(
    gateway,
    9_100_000 + Math.floor(Math.random() * 1000),
    () => {},
    () => {},
    () => {},
  )
  try {
    const room = await player.create(publicationId)
    await player.post(`/multiplayer/v1/rooms/${room.roomId}/close`, { generation: room.generation })
    return 201
  } catch (error) {
    const status = /\((\d{3})\)/.exec(String(error))?.[1]
    return status ? Number(status) : 0
  }
}

export { randomUUID }
