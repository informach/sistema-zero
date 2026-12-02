'use client'

import { useEffect, useState } from 'react'
import { apiGet } from '@/lib/api'

type Bucket = { count: number; oldestAt: string | null }
type Summary = { pending: Bucket; delivering: Bucket; awaitingTeam: Bucket; generatedAt: string }

function age(oldestAt: string | null, now: string) {
  if (!oldestAt) return null
  const hours = Math.max(0, Math.floor((Date.parse(now) - Date.parse(oldestAt)) / 3_600_000))
  return hours < 24
    ? `Mais antigo há ${hours} h`
    : `Mais antigo há ${Math.floor(hours / 24)} dia(s)`
}

/**
 * P1-14: a fila da ajuda em números. "Guardados com a família" não mostra conteúdo: a equipe não
 * lê pedidos sem destino. "Entregando" parado indica falha na entrega (o ciclo tenta de novo).
 */
export function HelpQueueSummary() {
  const [summary, setSummary] = useState<Summary | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    apiGet<Summary>('/api/members/help-routing/summary')
      .then(setSummary)
      .catch(() => setFailed(true))
  }, [])
  if (failed)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        O resumo da fila da ajuda está indisponível agora.
      </p>
    )
  if (!summary) return null
  const items = [
    { label: 'Ajuda aguardando a equipe', bucket: summary.awaitingTeam },
    { label: 'Guardados com a família', bucket: summary.pending },
    { label: 'Entregando', bucket: summary.delivering },
  ]
  return (
    <section aria-label="Fila da ajuda" className="grid gap-3 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">{item.label}</p>
          <p className="text-2xl font-bold tabular-nums">{item.bucket.count}</p>
          <p className="text-xs text-muted-foreground">
            {age(item.bucket.oldestAt, summary.generatedAt) ?? 'Nenhum agora'}
          </p>
        </div>
      ))}
    </section>
  )
}
