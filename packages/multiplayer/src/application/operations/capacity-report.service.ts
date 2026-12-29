import {
  type AdminCapacity,
  CAPACITY_REFUSAL_CAUSES,
  capacityLevelOf,
} from '@sistemazero/core/multiplayer/admin-rooms'
import { sql } from 'drizzle-orm'
import type { MultiplayerActor } from '../../domain/actor'
import { COST_TARIFFS, costOf, tariffSources } from '../../infrastructure/observability/cost'
import { rooms } from '../../infrastructure/persistence/drizzle/schema'
import type { MultiplayerDatabase } from '../../infrastructure/persistence/drizzle/transaction'
import { assertTeamActor, FUSO } from '../admin/admin-rooms.service'
import { capacityOpenRooms } from '../rooms/room.service'
import type { ActiveCapacity } from './capacity-policy'

/** Um nó como o painel mostra: o código curto (8 primeiros do id), nunca o endereço. */
export interface CapacityNodeView {
  node: string
  state: 'ready' | 'draining'
  rooms: number
  slots: number
}

const num = (value: unknown) => {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}
const round = (value: number, places: number) => Math.round(value * 10 ** places) / 10 ** places
const HOUR_MS = 60 * 60 * 1000

/**
 * O painel de capacidade e custo (MP-54) para o Admin: a capacidade ativa e as salas que a ocupam
 * (todas as contas: capacidade é física), os nós de pé, as recusas das últimas 24 horas e o custo
 * medido no mês (consumo por hora × tarifas conferidas), com o orçamento quando houver.
 */
export class CapacityReportService {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      clock: () => Date
      capacity: ActiveCapacity
      /** Este nó (o que o painel marca como "este"). */
      self: () => Promise<CapacityNodeView>
      /** Os nós do registro; `null` sem registro (réplica única); lança se o registro não responde. */
      peers: (() => Promise<CapacityNodeView[]>) | null
      budgetBrl: number | null
    },
  ) {}

  async report(actor: MultiplayerActor): Promise<AdminCapacity> {
    assertTeamActor(actor, 'read')
    return this.status()
  }

  /** As salas que ocupam capacidade agora (o monitor dos alertas lê a cada volta). */
  async openRooms(): Promise<number> {
    const [open] = await this.deps.db
      .select({ count: sql<number>`count(*)::int` })
      .from(rooms)
      .where(capacityOpenRooms(this.deps.clock()))
    return open?.count ?? 0
  }

  /** O mesmo painel, para o próprio serviço (os alertas de orçamento), sem pessoa. */
  async status(): Promise<AdminCapacity> {
    const now = this.deps.clock()
    const at = now.toISOString()
    const monthStart = sql`(date_trunc('month', ${at}::timestamptz at time zone ${FUSO}) at time zone ${FUSO})`
    const [[open], refusalRows, [measured], [hours], [month]] = await Promise.all([
      this.deps.db
        .select({ count: sql<number>`count(*)::int` })
        .from(rooms)
        .where(capacityOpenRooms(now)),
      this.deps.db.execute<Record<string, number | string>>(sql`
        select coalesce(sum(refused_global_rooms), 0) as "global-rooms",
               coalesce(sum(refused_node_rooms), 0) as "node-rooms",
               coalesce(sum(refused_node_memory), 0) as "node-memory",
               coalesce(sum(refused_node_draining), 0) as "node-draining"
        from multiplayer.capacity_usage_hourly
        where hour >= date_trunc('hour', ${at}::timestamptz) - interval '23 hours'`),
      this.deps.db.execute<Record<string, number | string | Date | null>>(sql`
        select coalesce(sum(cpu_seconds), 0) as cpu,
               coalesce(sum(memory_gb_seconds), 0) as memory,
               coalesce(sum(egress_snapshot_bytes + egress_artifact_bytes), 0) as egress,
               coalesce(sum(journal_bytes), 0) as journal_bytes,
               coalesce(sum(journal_writes), 0) as journal_writes,
               coalesce(sum(log_bytes), 0) as logs,
               min(hour) as since
        from multiplayer.capacity_usage_hourly
        where hour >= ${monthStart}`),
      this.deps.db.execute<{ hours: number | string | null }>(sql`
        select coalesce(sum(extract(epoch from (least(coalesce(closed_at, ${at}::timestamptz), ${at}::timestamptz) - greatest(created_at, ${monthStart})))), 0) / 3600.0 as hours
        from multiplayer.rooms
        where created_at < ${at}::timestamptz
          and coalesce(closed_at, ${at}::timestamptz) > ${monthStart}`),
      this.deps.db.execute<{ start: Date | string; next: Date | string; label: string }>(sql`
        select ${monthStart} as start,
               (date_trunc('month', ${at}::timestamptz at time zone ${FUSO}) + interval '1 month') at time zone ${FUSO} as next,
               to_char(${at}::timestamptz at time zone ${FUSO}, 'YYYY-MM') as label`),
    ])
    const nodes = await this.nodes()
    const openRooms = open?.count ?? 0
    const utilization = openRooms / this.deps.capacity.activeRooms
    const usage = {
      cpuSeconds: num(measured?.cpu),
      memoryGbSeconds: num(measured?.memory),
      egressBytes: num(measured?.egress),
      journalBytes: num(measured?.journal_bytes),
      journalWrites: num(measured?.journal_writes),
      logBytes: num(measured?.logs),
    }
    const cost = costOf(usage)
    const since = measured?.since ? new Date(measured.since as Date | string) : null
    const monthStartAt = new Date(month?.start ?? now)
    const monthEnd = new Date(month?.next ?? now)
    // O ritmo medido desde a primeira hora medida do mês (o serviço pode ter começado a medir no meio).
    const measuredFrom = since && since > monthStartAt ? since : monthStartAt
    const elapsed = now.getTime() - measuredFrom.getTime()
    const projected =
      since && elapsed >= HOUR_MS
        ? round(cost.totalBrl * ((monthEnd.getTime() - measuredFrom.getTime()) / elapsed), 2)
        : null
    const budget = this.deps.budgetBrl
    const budgetUse = budget ? cost.totalBrl / budget : null
    return {
      activeRooms: this.deps.capacity.activeRooms,
      basis: this.deps.capacity.basis,
      certifiedRooms: this.deps.capacity.certifiedRooms,
      openRooms,
      utilization: round(utilization, 4),
      level: capacityLevelOf(utilization),
      nodes: nodes.views,
      nodesKnown: nodes.known,
      refusalsLast24h: CAPACITY_REFUSAL_CAUSES.flatMap((cause) => {
        const count = num(refusalRows[0]?.[cause])
        return count > 0 ? [{ cause, count }] : []
      }),
      cost: {
        month: month?.label ?? at.slice(0, 7),
        since: since ? since.toISOString() : null,
        measured: usage,
        roomHours: round(num(hours?.hours), 2),
        components: cost.components,
        totalBrl: round(cost.totalBrl, 2),
        projectedMonthBrl: projected,
        budgetBrl: budget,
        budgetUse: budgetUse === null ? null : round(budgetUse, 4),
        budgetLevel: budgetUse === null ? null : capacityLevelOf(budgetUse),
        tariffs: {
          checkedOn: COST_TARIFFS.checkedOn,
          usdBrl: COST_TARIFFS.usdBrl.value,
          sources: tariffSources(),
        },
      },
      generatedAt: at,
    }
  }

  private async nodes(): Promise<{ views: AdminCapacity['nodes']; known: boolean }> {
    const self = await this.deps.self()
    const view = (node: CapacityNodeView, isSelf: boolean) => ({
      code: node.node.replaceAll('-', '').slice(0, 8).toLowerCase(),
      state: node.state,
      rooms: node.rooms,
      slots: node.slots,
      self: isSelf,
    })
    if (!this.deps.peers) return { views: [view(self, true)], known: true }
    try {
      const peers = await this.deps.peers()
      const others = peers.filter((peer) => peer.node !== self.node)
      return {
        views: [view(self, true), ...others.slice(0, 63).map((peer) => view(peer, false))],
        known: true,
      }
    } catch {
      // O registro não respondeu: mostra só este nó e diz que a lista está incompleta.
      return { views: [view(self, true)], known: false }
    }
  }
}
