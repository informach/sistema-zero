import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import { errorLogFields } from '../../infrastructure/observability/error-fields'
import type { TrustedNodeRoute } from '../../infrastructure/presence/node-registry'

/** Uma sala aberta neste processo, como a drenagem precisa. */
export interface DrainingRoom {
  roomId: string
  generation: number
  kernelHash: string
}

/** O que a drenagem fez com cada sala (6.6, MP-24). Nenhuma sala some sem estar numa lista. */
export interface DrainReport {
  nodeId: string
  startedAt: string
  finishedAt: string
  /** Acabaram sozinhas durante a espera (só sem durabilidade). */
  finished: string[]
  /** Passaram a outro nó pelo diário e checkpoint, com geração nova lá. */
  transferred: { roomId: string; node: string; generation: number }[]
  /** Posse solta, sem nó compatível que a pegasse na hora: a varredura de outro nó a retoma. */
  released: string[]
  /** Fecharam com motivo (sem durabilidade, depois da espera). */
  closed: string[]
}

export class DrainRefusal extends Error {
  constructor(readonly reason: 'not-this-node') {
    super(`Drenagem recusada: ${reason}.`)
    this.name = 'DrainRefusal'
  }
}

/**
 * O par recusou a retomada pedida pela drenagem: o status HTTP e o código do contrato vão ao log
 * (`node.drain_handoff_failed`). Na staging (25/12) o log só dizia `Error`, e a causa (o par
 * achava a posse ainda viva) teve de ser deduzida.
 */
export class HandOffRefused extends Error {
  constructor(
    readonly status: number,
    readonly code: string | null,
  ) {
    super(`O nó não retomou a sala (${status}${code ? ` ${code}` : ''}).`)
    this.name = 'HandOffRefused'
  }
}

export interface DrainNodeDeps {
  nodeId: string
  /** Para de aceitar salas e admissões e anuncia `draining` (o registro tira o nó das escolhas). */
  stopAdmissions(): Promise<void>
  /** As salas abertas neste processo agora. */
  rooms(): Promise<DrainingRoom[]>
  /** Sem armazenamento privado e anel de chaves, nada é transferível. */
  durable: boolean
  /**
   * Fecha o diário e o checkpoint da sala, solta a posse e tira os jogadores com o código de
   * "volte" (posse perdida). `false`: a sala já não era deste processo ou acabou antes.
   */
  release(roomId: string): Promise<boolean>
  /** Os outros nós de pé (`ready`), do registro. */
  peers(): Promise<readonly TrustedNodeRoute[]>
  /** Pede ao nó que retome a sala (a eleição normal, com geração nova). */
  handOff(
    peer: TrustedNodeRoute,
    room: DrainingRoom,
  ): Promise<{ status: 'restored' | 'closed'; generation: number }>
  /** Encerra a sala neste processo (no banco também): slot e vaga voltam. */
  close(roomId: string, reason: RoomCloseReason): Promise<void>
  /** Versões do diário e do checkpoint deste processo: o par tem de ler as mesmas. */
  formats: { checkpoint: number; journal: number }
  /** Quanto as salas sem durabilidade podem seguir até acabar. */
  graceMs: number
  pollMs?: number
  sleep?: (ms: number) => Promise<void>
  now?: () => number
  log?: (event: string, details?: Record<string, unknown>) => void
}

/** O nó que pode receber a sala: de pé, mesmo kernel, mesmos formatos e com vaga. */
function compatiblePeers(
  peers: readonly TrustedNodeRoute[],
  room: DrainingRoom,
  self: string,
  formats: DrainNodeDeps['formats'],
): TrustedNodeRoute[] {
  return peers
    .filter(
      (peer) =>
        peer.node !== self &&
        peer.state === 'ready' &&
        peer.kernelHash === room.kernelHash &&
        peer.formats.checkpoint === formats.checkpoint &&
        peer.formats.journal === formats.journal &&
        peer.capacity > peer.rooms,
    )
    .sort((a, b) => b.capacity - b.rooms - (a.capacity - a.rooms))
}

/**
 * Drenagem de um nó (release ou desligamento). Primeiro o nó para de aceitar criações e
 * admissões; depois:
 * - com durabilidade, cada sala sai pelo diário e checkpoint (6.5) para um nó compatível, que a
 *   elege com geração nova; sem nó compatível na hora, a posse fica solta e a varredura de um nó
 *   compatível a retoma no prazo da retomada (ou ela fecha com `recovery-expired`). Sala de outro
 *   kernel nunca é convertida: só um nó do mesmo kernel a retoma;
 * - sem durabilidade, as salas seguem até acabar dentro de `graceMs`; as que sobram fecham com
 *   motivo (`node-drained`), devolvendo slot e vaga.
 */
export class NodeDrainService {
  constructor(private readonly deps: DrainNodeDeps) {}

  async drainNode(nodeId: string): Promise<DrainReport> {
    const now = this.deps.now ?? (() => Date.now())
    const sleep = this.deps.sleep ?? ((ms: number) => Bun.sleep(ms))
    const log = this.deps.log ?? (() => {})
    if (nodeId !== this.deps.nodeId) throw new DrainRefusal('not-this-node')
    const startedAt = new Date(now()).toISOString()
    const report: DrainReport = {
      nodeId,
      startedAt,
      finishedAt: startedAt,
      finished: [],
      transferred: [],
      released: [],
      closed: [],
    }
    await this.deps.stopAdmissions()
    const initial = await this.deps.rooms()
    if (!this.deps.durable) {
      const deadline = now() + this.deps.graceMs
      let open = initial
      while (open.length && now() < deadline) {
        await sleep(this.deps.pollMs ?? 500)
        open = await this.deps.rooms()
      }
      const remaining = new Set(open.map((room) => room.roomId))
      report.finished = initial.map((room) => room.roomId).filter((id) => !remaining.has(id))
      for (const room of open) {
        await this.deps.close(room.roomId, 'node-drained')
        report.closed.push(room.roomId)
      }
    } else {
      let peers: readonly TrustedNodeRoute[] = []
      try {
        peers = await this.deps.peers()
      } catch (error) {
        log('node.drain_peers_unavailable', {
          ...errorLogFields(error),
        })
      }
      for (const room of initial) {
        if (!(await this.deps.release(room.roomId))) {
          report.finished.push(room.roomId)
          continue
        }
        let moved = false
        for (const peer of compatiblePeers(peers, room, nodeId, this.deps.formats)) {
          try {
            const result = await this.deps.handOff(peer, room)
            if (result.status === 'restored') {
              report.transferred.push({
                roomId: room.roomId,
                node: peer.node,
                generation: result.generation,
              })
              moved = true
              break
            }
            // O par elegeu e a retomada fechou a sala com motivo (prazo, cópia ilegível).
            report.closed.push(room.roomId)
            moved = true
            break
          } catch (error) {
            log('node.drain_handoff_failed', {
              roomId: room.roomId,
              node: peer.node,
              ...errorLogFields(error),
              ...(error instanceof HandOffRefused
                ? { status: error.status, code: error.code }
                : {}),
            })
          }
        }
        if (!moved) report.released.push(room.roomId)
      }
    }
    report.finishedAt = new Date(now()).toISOString()
    log('node.drained', {
      nodeId,
      finished: report.finished.length,
      transferred: report.transferred.length,
      released: report.released.length,
      closed: report.closed.length,
    })
    return report
  }
}
