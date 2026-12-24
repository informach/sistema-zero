import {
  type AdminCapacity,
  type CapacityLevel,
  capacityLevelOf,
} from '@sistemazero/core/multiplayer/admin-rooms'

/**
 * A ação de quem opera em cada nível (MP-54). O alerta só avisa: nunca fecha sala nem recusa por
 * conta própria. Quem recusa sala nova é a admissão (no teto da capacidade ativa), e orçamento
 * nunca encerra sala.
 */
export const CAPACITY_ACTIONS: Readonly<Record<CapacityLevel, string>> = {
  normal: 'nenhuma',
  investigate: 'investigar o consumo (salas, nós, memória) no painel e nas métricas',
  limit: 'limitar novas salas: baixar MP_MAX_ACTIVE_ROOMS ou segurar a abertura de grupos',
  expand: 'ampliar a capacidade aprovada (réplica, recursos ou certificado novo da MP-58)',
}

export interface CapacityAlert {
  kind: 'capacity' | 'budget'
  level: CapacityLevel
  previous: CapacityLevel
  /** Fração consumida (salas / capacidade ativa, ou custo do mês / orçamento). */
  use: number
  action: string
}

/**
 * Acompanha o consumo e avisa nas MUDANÇAS de nível (subindo e descendo), uma vez por mudança, para
 * o alerta não repetir a cada volta. O destinatário é quem opera: o registro `capacity.alert` (nível
 * `warn` nos logs do provedor) e o painel do Admin, que mostra o mesmo nível e a ação.
 */
export class CapacityMonitor {
  #capacity: CapacityLevel = 'normal'
  #budget: CapacityLevel = 'normal'
  #openRooms: number | null = null

  constructor(
    private readonly deps: {
      activeRooms: number
      openRooms: () => Promise<number>
      status: () => Promise<Pick<AdminCapacity, 'cost'>>
      alert: (alert: CapacityAlert) => void
    },
  ) {}

  /** A última contagem global (para a métrica); `null` antes da primeira. */
  get openRooms(): number | null {
    return this.#openRooms
  }

  /** O consumo medido numa criação (a contagem exata sob a trava). */
  observe(utilization: number): void {
    this.#capacityLevel(utilization)
  }

  async checkCapacity(): Promise<CapacityLevel> {
    const open = await this.deps.openRooms()
    this.#openRooms = open
    return this.#capacityLevel(open / this.deps.activeRooms)
  }

  async checkBudget(): Promise<CapacityLevel | null> {
    const { cost } = await this.deps.status()
    if (cost.budgetUse === null) return null
    const level = capacityLevelOf(cost.budgetUse)
    if (level !== this.#budget) {
      this.deps.alert({
        kind: 'budget',
        level,
        previous: this.#budget,
        use: cost.budgetUse,
        action: CAPACITY_ACTIONS[level],
      })
      this.#budget = level
    }
    return level
  }

  #capacityLevel(use: number): CapacityLevel {
    const level = capacityLevelOf(use)
    if (level !== this.#capacity) {
      this.deps.alert({
        kind: 'capacity',
        level,
        previous: this.#capacity,
        use: Math.round(use * 10_000) / 10_000,
        action: CAPACITY_ACTIONS[level],
      })
      this.#capacity = level
    }
    return level
  }
}
