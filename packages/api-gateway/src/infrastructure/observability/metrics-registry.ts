import { PLANNED_PAUSES } from '@sistemazero/core/http'

/**
 * Métricas em processo (por réplica): contagem de requisições por classe de
 * status e latência média. Exposto em GET /metrics (JSON e texto Prometheus).
 */
export class MetricsRegistry {
  private total = 0
  private readonly byStatusClass = new Map<string, number>()
  private latencySum = 0
  private rateLimitFailOpen = 0
  /** MP-54: recusas de propósito por marcador (lista fechada do core; outro valor não conta). */
  private readonly plannedPauses = new Map<string, number>()

  record(status: number, latencyMs: number): void {
    this.total++
    const cls = `${Math.floor(status / 100)}xx`
    this.byStatusClass.set(cls, (this.byStatusClass.get(cls) ?? 0) + 1)
    this.latencySum += latencyMs
  }

  /** Conta uma vez em que o rate limit caiu em fail-open (store indisponível). Alertável. */
  recordRateLimitFailOpen(): void {
    this.rateLimitFailOpen++
  }

  /** Uma pausa planejada (no Multiplayer, a sala nova recusada por capacidade). */
  recordPlannedPause(marker: string): void {
    if (!PLANNED_PAUSES.includes(marker)) return
    this.plannedPauses.set(marker, (this.plannedPauses.get(marker) ?? 0) + 1)
  }

  snapshot(): {
    total: number
    byStatusClass: Record<string, number>
    avgLatencyMs: number
    rateLimitFailOpen: number
    plannedPauses: Record<string, number>
  } {
    return {
      total: this.total,
      byStatusClass: Object.fromEntries(this.byStatusClass),
      avgLatencyMs: this.total > 0 ? Math.round((this.latencySum / this.total) * 100) / 100 : 0,
      rateLimitFailOpen: this.rateLimitFailOpen,
      plannedPauses: Object.fromEntries(this.plannedPauses),
    }
  }

  prometheus(): string {
    const lines = [
      '# HELP gateway_requests_total Total de requisições processadas',
      '# TYPE gateway_requests_total counter',
      `gateway_requests_total ${this.total}`,
    ]
    for (const [cls, count] of this.byStatusClass) {
      lines.push(`gateway_requests_by_status{class="${cls}"} ${count}`)
    }
    lines.push(`gateway_request_latency_ms_avg ${this.snapshot().avgLatencyMs}`)
    lines.push(
      '# HELP gateway_rate_limit_fail_open_total Rate limit liberado por store indisponível',
    )
    lines.push('# TYPE gateway_rate_limit_fail_open_total counter')
    lines.push(`gateway_rate_limit_fail_open_total ${this.rateLimitFailOpen}`)
    lines.push(
      '# HELP gateway_planned_pause_total Recusas de propósito dos upstreams, por marcador',
    )
    lines.push('# TYPE gateway_planned_pause_total counter')
    for (const [marker, count] of this.plannedPauses)
      lines.push(`gateway_planned_pause_total{marker="${marker}"} ${count}`)
    return `${lines.join('\n')}\n`
  }
}
