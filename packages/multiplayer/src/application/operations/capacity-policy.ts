import {
  type CapacityLevel,
  type CapacityRefusalCause,
  capacityLevelOf,
} from '@sistemazero/core/multiplayer/admin-rooms'

/**
 * Admissão por capacidade global (MP-54). Decide só se uma sala NOVA cabe; nunca tira nem fecha
 * sala aberta (nem por alerta de capacidade, nem de orçamento). Quem pergunta é a criação
 * (`RoomService.create`), com a contagem feita no banco sob a trava `mp.capacity`: a decisão vale
 * para a contagem exata daquele instante, não para uma leitura antiga.
 *
 * A ordem das causas é a do que a operação precisa saber primeiro: o nó drenando não recebe sala
 * nenhuma; o teto global é o compromisso da plataforma; os lugares do nó e a memória do contêiner
 * protegem as salas que já estão nele.
 */

/** A capacidade ativa é no máximo 70% da maior carga sustentável certificada (MP-58). */
export const ACTIVE_SHARE_OF_CERTIFIED = 0.7
/**
 * Sem certificado de carga ainda: 21 salas no total, 70% das 30 salas simultâneas que a MP-58
 * precisa certificar antes da abertura. A variável `MP_MAX_ACTIVE_ROOMS` só pode baixar este teto.
 */
export const PROVISIONAL_ACTIVE_ROOMS = 21
/** Com 90% da memória do contêiner em uso, o nó não recebe sala nova (as abertas seguem). */
export const NODE_MEMORY_CEILING = 0.9

/**
 * O que a carga certificou (MP-60): o kernel, os limites do serviço e a infraestrutura do Railway.
 * O relatório da carga (`scripts/multiplayer/test-load.ts`) registra o SHA, o kernel e a topologia;
 * o certificado copia daqui o que precisa continuar igual para valer.
 */
export interface CapacityScope {
  /** O `wasmHash` do kernel versionado (`COMMITTED_KERNEL_HASH`). */
  kernelSha256: string
  /** Processos de kernel por nó (`KERNEL_PROCESSES_PER_NODE`). */
  kernelProcessesPerNode: number
  /** Réplicas declaradas em `.railway/staging-services/multiplayer.json`. */
  replicas: number
  /** O `limitOverride` do contêiner na mesma definição; `null` é o padrão do plano do Railway. */
  containerLimits: { cpu: number | null; memoryBytes: number | null }
}

/** O certificado de carga da MP-58: o maior número de salas sustentado, com a evidência. */
export interface CapacityCertificate {
  sustainableRooms: number
  certifiedOn: string
  evidence: string
  /** Para que kernel, limites e infraestrutura o número vale. */
  scope: CapacityScope
}

/** Os campos do escopo certificado que não batem com o de agora (vazio: o certificado vale). */
export function certificateScopeDrift(
  certified: CapacityScope,
  current: CapacityScope,
): (keyof CapacityScope)[] {
  const drift: (keyof CapacityScope)[] = []
  if (certified.kernelSha256 !== current.kernelSha256) drift.push('kernelSha256')
  if (certified.kernelProcessesPerNode !== current.kernelProcessesPerNode)
    drift.push('kernelProcessesPerNode')
  if (certified.replicas !== current.replicas) drift.push('replicas')
  if (
    certified.containerLimits.cpu !== current.containerLimits.cpu ||
    certified.containerLimits.memoryBytes !== current.containerLimits.memoryBytes
  )
    drift.push('containerLimits')
  return drift
}

/**
 * A carga certificada que vale nesta versão. `null` até a MP-58 certificar; mudar kernel, limites ou
 * infraestrutura invalida o certificado antigo (MP-60), então ele mora no código, revisado, e o
 * teste `capacity-certificate-scope.test.ts` reprova o CI quando o escopo dele deixa de ser o desta
 * revisão.
 */
export const CERTIFIED_CAPACITY: CapacityCertificate | null = null

export interface ActiveCapacity {
  activeRooms: number
  basis: 'certified' | 'provisional'
  certifiedRooms: number | null
}

/**
 * A capacidade ativa desta versão: o teto (70% do certificado, ou o provisório) ou o valor da
 * operação, se for menor. Acima do teto, o serviço não sobe (configuração não amplia capacidade
 * que ninguém certificou).
 */
export function resolveActiveCapacity(input: {
  configured: number | undefined
  certificate: CapacityCertificate | null
}): ActiveCapacity {
  const { certificate } = input
  if (
    certificate &&
    !(Number.isInteger(certificate.sustainableRooms) && certificate.sustainableRooms > 0)
  )
    throw new Error('Certificado de capacidade inválido.')
  const ceiling = certificate
    ? Math.max(1, Math.floor(certificate.sustainableRooms * ACTIVE_SHARE_OF_CERTIFIED))
    : PROVISIONAL_ACTIVE_ROOMS
  if (input.configured !== undefined && input.configured > ceiling)
    throw new Error(
      certificate
        ? `MP_MAX_ACTIVE_ROOMS (${input.configured}) passa de 70% da carga certificada (${ceiling}).`
        : `MP_MAX_ACTIVE_ROOMS (${input.configured}) passa do teto provisório (${ceiling}) sem certificado de carga.`,
    )
  return {
    activeRooms: input.configured ?? ceiling,
    basis: certificate ? 'certified' : 'provisional',
    certifiedRooms: certificate?.sustainableRooms ?? null,
  }
}

/** O nó que receberia a sala nova. */
export interface CapacityNode {
  state: 'ready' | 'draining'
  /** Quantas salas o pool de kernels deste nó comporta. */
  roomSlots: number
  /** A memória do contêiner; `null` quando o sistema não a expõe (fora de Linux, por exemplo). */
  memory: { usedBytes: number; limitBytes: number } | null
}

/** As salas que ocupam capacidade agora (contadas no banco, sob a trava da capacidade). */
export interface CapacityLoad {
  globalOpenRooms: number
  nodeOpenRooms: number
}

export type CapacityDecision =
  | { admitted: true; utilization: number; level: CapacityLevel }
  | {
      admitted: false
      code: 'CAPACITY_REACHED'
      cause: CapacityRefusalCause
      utilization: number
      level: CapacityLevel
    }

export class CapacityPolicy {
  constructor(readonly capacity: ActiveCapacity) {
    if (!(Number.isInteger(capacity.activeRooms) && capacity.activeRooms > 0))
      throw new Error('Capacidade ativa inválida.')
  }

  /** O consumo da capacidade global (salas abertas / capacidade ativa). */
  utilization(globalOpenRooms: number): number {
    return Math.max(0, globalOpenRooms) / this.capacity.activeRooms
  }

  admit(node: CapacityNode, load: CapacityLoad): CapacityDecision {
    const utilization = this.utilization(load.globalOpenRooms)
    const level = capacityLevelOf(utilization)
    const refuse = (cause: CapacityRefusalCause): CapacityDecision => ({
      admitted: false,
      code: 'CAPACITY_REACHED',
      cause,
      utilization,
      level,
    })
    if (node.state === 'draining') return refuse('node-draining')
    if (load.globalOpenRooms >= this.capacity.activeRooms) return refuse('global-rooms')
    if (load.nodeOpenRooms >= node.roomSlots) return refuse('node-rooms')
    const memory = node.memory
    if (
      memory &&
      memory.limitBytes > 0 &&
      memory.usedBytes / memory.limitBytes >= NODE_MEMORY_CEILING
    )
      return refuse('node-memory')
    return { admitted: true, utilization, level }
  }
}
