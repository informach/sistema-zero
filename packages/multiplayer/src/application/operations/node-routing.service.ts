import type { MultiplayerErrorCode } from '@sistemazero/core/multiplayer'
import {
  type NodeRegistry,
  NodeRouteRefusal,
  type TrustedNodeRoute,
} from '../../infrastructure/presence/node-registry'
import type { RoomRuntimeStore } from '../rooms/room-runtime.store'

/** Este processo: o id do serviço (dono no banco) e o `nodeBinding` do Colyseus. */
export interface LocalNode {
  node: string
  binding: () => string
}

export type RouteRefusal = {
  readonly ok: false
  readonly status: number
  readonly code: MultiplayerErrorCode
  /** O motivo operacional (log e borda); nunca vai ao visitante. */
  readonly reason: string
}

/**
 * O socket vai ao nó conferido no registro (o IP privado do processo dono, também quando o dono é
 * este processo) ou, só sem registro (uma réplica), a este processo (`self`).
 */
export type SocketRouteDecision =
  | { readonly ok: true; readonly route: 'self' | TrustedNodeRoute }
  | RouteRefusal

/** A rota HTTP que só o dono atende fica aqui (`self`) ou segue para o nó dono. */
export type OwnerDecision =
  | { readonly ok: true; readonly owner: 'self' | TrustedNodeRoute }
  | RouteRefusal

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const refusal = (status: number, code: MultiplayerErrorCode, reason: string): RouteRefusal => ({
  ok: false,
  status,
  code,
  reason,
})

function fromRegistry(error: unknown): RouteRefusal {
  if (error instanceof NodeRouteRefusal)
    return error.reason === 'registry-unavailable'
      ? refusal(503, 'SERVICE_UNAVAILABLE', 'registry-unavailable')
      : refusal(503, 'SERVICE_UNAVAILABLE', error.reason)
  throw error
}

/**
 * Roteamento entre réplicas (6.6, MP-24). O banco diz quem é o dono da sala (processo e geração);
 * o registro diz onde esse processo está. Os dois precisam concordar: depois de uma eleição, o
 * `nodeBinding` velho não leva a lugar nenhum (nenhuma rota fantasma), e o cliente pede admissão
 * nova, que já sai com o nó e a geração novos. Sem registro (uma réplica só), só o próprio
 * processo é rota.
 */
export class NodeRoutingService {
  constructor(
    private readonly deps: {
      store: Pick<RoomRuntimeStore, 'ownership'>
      registry: NodeRegistry | null
      self: LocalNode
      clock: () => Date
    },
  ) {}

  /** O destino do socket de um bilhete já conferido pela borda. */
  async socketRoute(input: {
    binding: string
    roomId: string
    generation: number
  }): Promise<SocketRouteDecision> {
    if (!UUID.test(input.roomId)) return refusal(409, 'STALE_GENERATION', 'room-closed')
    const room = await this.deps.store.ownership(input.roomId)
    if (!room || room.status === 'closed' || room.status === 'draining')
      return refusal(409, 'STALE_GENERATION', 'room-closed')
    if (room.generation !== input.generation)
      return refusal(409, 'STALE_GENERATION', 'stale-generation')
    if (
      (room.status !== 'lobby' && room.status !== 'running') ||
      room.leaseUntil <= this.deps.clock()
    )
      return refusal(503, 'SERVICE_UNAVAILABLE', 'room-moving')
    const ownBinding = input.binding === this.deps.self.binding()
    if (ownBinding && room.processId !== this.deps.self.node)
      return refusal(409, 'STALE_GENERATION', 'room-moved')
    // Sem registro há uma réplica só: o upstream da borda é este processo.
    if (!this.deps.registry)
      return ownBinding
        ? { ok: true, route: 'self' }
        : refusal(503, 'SERVICE_UNAVAILABLE', 'node-unknown')
    // Com várias réplicas, `self` NÃO serve: a borda abriria o túnel pelo nome do serviço, que o
    // Railway espalha entre as réplicas, e o socket cairia em outra (4503 na abertura). Na staging
    // (25/12), depois do redeploy, nove sockets novos fecharam assim por até 41 s. O próprio dono
    // responde com o endereço que anunciou no registro, como qualquer outro nó.
    let route: TrustedNodeRoute
    try {
      route = await this.deps.registry.resolve(input.binding)
    } catch (error) {
      return fromRegistry(error)
    }
    if (route.node !== room.processId) return refusal(409, 'STALE_GENERATION', 'room-moved')
    return { ok: true, route }
  }

  /**
   * Quem atende a rota que só o dono da sala atende (a troca da reserva pelo bilhete, o jogo da
   * sala, o aviso de fim). Sala desconhecida ou já fechada fica aqui: a recusa é a de sempre.
   */
  async owner(roomId: string): Promise<OwnerDecision> {
    // Id malformado fica aqui: a validação de sempre recusa com o código do contrato.
    if (!UUID.test(roomId)) return { ok: true, owner: 'self' }
    const room = await this.deps.store.ownership(roomId)
    if (!room || room.status === 'closed' || room.processId === this.deps.self.node)
      return { ok: true, owner: 'self' }
    if (room.status === 'recovering' || room.leaseUntil <= this.deps.clock())
      return refusal(503, 'SERVICE_UNAVAILABLE', 'room-moving')
    if (!this.deps.registry) return refusal(503, 'SERVICE_UNAVAILABLE', 'node-unknown')
    try {
      return { ok: true, owner: await this.deps.registry.resolveNode(room.processId) }
    } catch (error) {
      return fromRegistry(error)
    }
  }
}
