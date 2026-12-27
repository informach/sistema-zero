import { createHmac, timingSafeEqual } from 'node:crypto'
import { isIP } from 'node:net'
import { networkInterfaces } from 'node:os'
import {
  KEY_RING_ID,
  type KeyRing,
  parseKeyRing,
  type RingKey,
  ringPurposeKey,
} from '@sistemazero/core/multiplayer/key-ring'
import { z } from 'zod'
import { type PresenceStore, PresenceUnavailable } from '../../domain/ports/presence-store.port'

/**
 * Registro dos nós do serviço de salas (6.6, MP-24). Cada processo anuncia, com prazo curto e
 * assinado, o endereço INTERNO onde a borda alcança o Colyseus dele, a versão que roda e se ainda
 * aceita salas. A borda só conhece o `nodeBinding` opaco (o `processId` do Colyseus, que vai no
 * bilhete); o endereço (`TrustedNodeRoute`) só circula dentro da rede privada, nunca na resposta
 * ao visitante.
 *
 * O registro é auxiliar: quem é dono de uma sala é o Postgres. O roteamento confere os dois (ver
 * `application/operations/node-routing.service.ts`).
 */

/** Prazo de cada anúncio. O processo renova a cada terço disso. */
export const NODE_PRESENCE_TTL_MS = 15_000
export const NODE_HEARTBEAT_MS = 5_000

export type NodeState = 'ready' | 'draining'

export interface NodeAnnouncement {
  /** O `processId` do serviço (o `process_id` das salas no banco). */
  node: string
  /** O `processId` do Colyseus: o `nodeBinding` opaco do caminho do socket e do bilhete. */
  binding: string
  /** `http://<ip privado>:<porta>`; só IP literal (sem DNS no caminho do socket). */
  address: string
  /** A release (deploy) que este processo roda. */
  release: string
  /** O kernel qualificado deste processo: só sala do mesmo kernel volta aqui. */
  kernelHash: string
  /** Versões do contêiner do checkpoint e do lote do diário que este processo lê. */
  formats: { checkpoint: number; journal: number }
  state: NodeState
  /** Salas abertas neste processo e o teto (capacidade livre = capacity - rooms). */
  rooms: number
  capacity: number
}

/** O destino conferido de um nó. Só existe dentro da infraestrutura. */
export type TrustedNodeRoute = Readonly<NodeAnnouncement & { expiresAt: number }>

export type NodeRouteRefusalReason =
  | 'registry-unavailable'
  | 'node-unknown'
  | 'node-invalid'
  | 'node-expired'
  | 'node-not-allowed'

export class NodeRouteRefusal extends Error {
  constructor(readonly reason: NodeRouteRefusalReason) {
    super(`Rota de nó recusada: ${reason}.`)
    this.name = 'NodeRouteRefusal'
  }
}

const OPAQUE_ID = /^[A-Za-z0-9_-]{1,64}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const HEX64 = /^[0-9a-f]{64}$/

const RecordFields = {
  node: z.string().regex(UUID),
  binding: z.string().regex(OPAQUE_ID),
  address: z.string().max(128),
  release: z.string().min(1).max(128),
  kernelHash: z.string().regex(HEX64),
  formats: z.strictObject({
    checkpoint: z.number().int().min(1).max(1_000),
    journal: z.number().int().min(1).max(1_000),
  }),
  state: z.enum(['ready', 'draining']),
  rooms: z.number().int().min(0).max(100_000),
  capacity: z.number().int().min(0).max(100_000),
  expiresAt: z.number().int().positive(),
  sig: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
}
/**
 * `v: 1` é o anúncio assinado pela chave de antes do anel (sem `kid`, os bytes de sempre); `v: 2`
 * leva o `kid` da chave do anel `MP_NODE_REGISTRY_KEYS` que assinou (MP-59).
 */
const SignedRecordSchema = z.discriminatedUnion('v', [
  z.strictObject({ v: z.literal(1), ...RecordFields }),
  z.strictObject({ v: z.literal(2), kid: z.string().regex(KEY_RING_ID), ...RecordFields }),
])
type SignedRecord = z.infer<typeof SignedRecordSchema>
/** O anúncio sem a assinatura, nos dois formatos. */
type WithoutSig<T> = T extends unknown ? Omit<T, 'sig'> : never
type UnsignedRecord = WithoutSig<SignedRecord>

/** Ordem fixa dos campos assinados (o JSON do Redis não precisa manter a ordem). */
function canonical(record: UnsignedRecord): string {
  return JSON.stringify([
    record.v,
    ...(record.v === 2 ? [record.kid] : []),
    record.node,
    record.binding,
    record.address,
    record.release,
    record.kernelHash,
    record.formats.checkpoint,
    record.formats.journal,
    record.state,
    record.rooms,
    record.capacity,
    record.expiresAt,
  ])
}

function ipv4Octets(host: string): number[] | null {
  if (isIP(host) !== 4) return null
  return host.split('.').map(Number)
}

/** IP privado (RFC 1918, CGNAT, IPv6 ULA) ou, fora da produção, loopback. */
function privateAddress(host: string, allowLoopback: boolean): boolean {
  const v4 = ipv4Octets(host)
  if (v4) {
    const [a = -1, b = -1] = v4
    if (a === 127) return allowLoopback
    return (
      a === 10 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    )
  }
  if (isIP(host) !== 6) return false
  const lower = host.toLowerCase()
  if (lower === '::1') return allowLoopback
  return /^f[cd][0-9a-f]{0,2}:/.test(lower)
}

/**
 * O endereço de um nó só vale como `http://<IP privado>:<porta>`, sem caminho, credencial ou
 * consulta. Nome de host não vale (resolver DNS no caminho do socket abre espaço para rebinding).
 * `null` quando não vale.
 */
export function trustedNodeAddress(raw: string, allowLoopback: boolean): string | null {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (
    url.protocol !== 'http:' ||
    !url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/' ||
    !privateAddress(host, allowLoopback)
  )
    return null
  return url.origin
}

/**
 * O endereço que este processo anuncia. `auto`: o IP privado das interfaces do contêiner (a rede
 * privada do Railway dá um por réplica). Vale o único IPv6 de rede privada (ULA, `fd…`); sem ele,
 * o único IPv4 privado. Mais de um da mesma família, ou nenhum, recusa (configure o endereço
 * explícito). Outro valor: o próprio endereço, conferido.
 */
export function advertisedNodeAddress(
  setting: string,
  port: number,
  allowLoopback: boolean,
  interfaces: ReturnType<typeof networkInterfaces> = networkInterfaces(),
): string {
  if (setting !== 'auto') {
    const address = trustedNodeAddress(setting, allowLoopback)
    if (!address) throw new Error('MP_NODE_ADDRESS precisa ser http://<IP privado>:<porta>.')
    return address
  }
  const candidates = [
    ...new Set(
      Object.values(interfaces)
        .flatMap((list) => list ?? [])
        .filter((item) => !item.internal && privateAddress(item.address, false))
        .map((item) => item.address),
    ),
  ]
  const v6 = candidates.filter((ip) => isIP(ip) === 6)
  const v4 = candidates.filter((ip) => isIP(ip) === 4)
  const chosen = v6.length ? v6 : v4
  if (chosen.length !== 1)
    throw new Error(
      `MP_NODE_ADDRESS=auto achou ${chosen.length} IPs privados da mesma família; configure o endereço explícito.`,
    )
  const [ip] = chosen as [string]
  return `http://${isIP(ip) === 6 ? `[${ip}]` : ip}:${port}`
}

export interface NodeRegistryOptions {
  store: PresenceStore
  /**
   * O anel da assinatura dos anúncios (MP-59, `MP_NODE_REGISTRY_KEYS`: a primeira assina, todas
   * conferem) ou, em texto, só o segredo de antes (`MP_NODE_REGISTRY_KEY`).
   */
  keys: KeyRing | string
  /** Fora da produção, loopback vale (os testes rodam os nós na mesma máquina). */
  allowLoopback: boolean
  ttlMs?: number
  /** Relógio de parede em ms (o prazo do anúncio é conferido pelo leitor também). */
  now?: () => number
}

const NODES_INDEX = 'nodes'
const nodeKey = (node: string) => `node:${node}`
const bindingKey = (binding: string) => `binding:${binding}`

export class NodeRegistry {
  readonly #store: PresenceStore
  readonly #ring: KeyRing
  /** A chave de assinatura de cada `kid` do anel (`null`: a de antes do anel). */
  readonly #keys: Map<string | null, Buffer>
  readonly #allowLoopback: boolean
  readonly #ttlMs: number
  readonly #now: () => number

  constructor(options: NodeRegistryOptions) {
    if (typeof options.keys === 'string' && options.keys.length < 32)
      throw new Error('MP_NODE_REGISTRY_KEY precisa de 32+ caracteres.')
    const ring =
      typeof options.keys === 'string' ? parseKeyRing(undefined, options.keys) : options.keys
    if (!ring) throw new Error('O registro dos nós precisa de uma chave.')
    this.#store = options.store
    this.#ring = ring
    this.#keys = new Map(
      ring.keys.map((key: RingKey) => [key.id, ringPurposeKey(key, 'node-registry')] as const),
    )
    this.#allowLoopback = options.allowLoopback
    this.#ttlMs = options.ttlMs ?? NODE_PRESENCE_TTL_MS
    this.#now = options.now ?? (() => Date.now())
  }

  get ttlMs(): number {
    return this.#ttlMs
  }

  /** A assinatura com a chave do `kid` do anúncio; `null` quando o anel não tem essa chave. */
  #sign(record: UnsignedRecord): string | null {
    const key = this.#keys.get(record.v === 2 ? record.kid : null)
    return key ? createHmac('sha256', key).update(canonical(record)).digest('base64url') : null
  }

  /** Anuncia (ou renova) este nó. Falha do Redis sobe como `PresenceUnavailable`. */
  async announce(announcement: NodeAnnouncement): Promise<void> {
    const address = trustedNodeAddress(announcement.address, this.#allowLoopback)
    if (!address || !UUID.test(announcement.node) || !OPAQUE_ID.test(announcement.binding))
      throw new NodeRouteRefusal('node-not-allowed')
    const expiresAt = this.#now() + this.#ttlMs
    const signer = this.#ring.signer
    const unsigned: UnsignedRecord =
      signer.id === null
        ? { v: 1, ...announcement, address, expiresAt }
        : { v: 2, kid: signer.id, ...announcement, address, expiresAt }
    const value = JSON.stringify({ ...unsigned, sig: this.#sign(unsigned) })
    await this.#store.put(nodeKey(announcement.node), value, this.#ttlMs)
    await this.#store.put(bindingKey(announcement.binding), value, this.#ttlMs)
    await this.#store.index(NODES_INDEX, announcement.node, expiresAt)
  }

  /** Tira o nó do registro na hora (desligamento): nenhuma rota nova chega a ele. */
  async withdraw(input: { node: string; binding: string }): Promise<void> {
    await this.#store.remove(bindingKey(input.binding))
    await this.#store.remove(nodeKey(input.node))
    await this.#store.unindex(NODES_INDEX, input.node)
  }

  #verify(raw: string | null): TrustedNodeRoute {
    if (raw === null) throw new NodeRouteRefusal('node-unknown')
    let decoded: unknown
    try {
      decoded = JSON.parse(raw)
    } catch {
      throw new NodeRouteRefusal('node-invalid')
    }
    const parsed = SignedRecordSchema.safeParse(decoded)
    if (!parsed.success) throw new NodeRouteRefusal('node-invalid')
    const { sig, ...record } = parsed.data
    const signed = this.#sign(record)
    const expected = Buffer.from(signed ?? '')
    const given = Buffer.from(sig)
    // Chave fora do anel (`kid` desconhecido, ou o formato de antes sem `legado`) não confere.
    if (signed === null || expected.length !== given.length || !timingSafeEqual(expected, given))
      throw new NodeRouteRefusal('node-invalid')
    if (record.expiresAt <= this.#now()) throw new NodeRouteRefusal('node-expired')
    if (trustedNodeAddress(record.address, this.#allowLoopback) !== record.address)
      throw new NodeRouteRefusal('node-not-allowed')
    const route: NodeAnnouncement & { expiresAt: number } = {
      node: record.node,
      binding: record.binding,
      address: record.address,
      release: record.release,
      kernelHash: record.kernelHash,
      formats: record.formats,
      state: record.state,
      rooms: record.rooms,
      capacity: record.capacity,
      expiresAt: record.expiresAt,
    }
    return Object.freeze({ ...route, formats: Object.freeze({ ...route.formats }) })
  }

  async #read(key: string): Promise<string | null> {
    try {
      return await this.#store.get(key)
    } catch (error) {
      if (error instanceof PresenceUnavailable) throw new NodeRouteRefusal('registry-unavailable')
      throw error
    }
  }

  /** O nó dono do `nodeBinding` (o `processId` do Colyseus no caminho do socket). */
  async resolve(binding: string): Promise<TrustedNodeRoute> {
    if (!OPAQUE_ID.test(binding)) throw new NodeRouteRefusal('node-unknown')
    const route = this.#verify(await this.#read(bindingKey(binding)))
    if (route.binding !== binding) throw new NodeRouteRefusal('node-invalid')
    return route
  }

  /** O nó pelo `processId` do serviço (o dono da sala no banco). */
  async resolveNode(node: string): Promise<TrustedNodeRoute> {
    if (!UUID.test(node)) throw new NodeRouteRefusal('node-unknown')
    const route = this.#verify(await this.#read(nodeKey(node)))
    if (route.node !== node) throw new NodeRouteRefusal('node-invalid')
    return route
  }

  /** Os nós de pé e conferidos; anúncio inválido ou vencido fica de fora. */
  async live(): Promise<TrustedNodeRoute[]> {
    let nodes: string[]
    try {
      nodes = await this.#store.members(NODES_INDEX, this.#now())
    } catch (error) {
      if (error instanceof PresenceUnavailable) throw new NodeRouteRefusal('registry-unavailable')
      throw error
    }
    const routes: TrustedNodeRoute[] = []
    for (const node of nodes) {
      try {
        routes.push(await this.resolveNode(node))
      } catch (error) {
        if (error instanceof NodeRouteRefusal && error.reason === 'registry-unavailable')
          throw error
      }
    }
    return routes
  }
}
