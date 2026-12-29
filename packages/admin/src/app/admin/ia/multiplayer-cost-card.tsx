'use client'

import type { AdminCapacity } from '@sistemazero/core/multiplayer/admin-rooms'
import { Card, CardContent, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { useEffect, useState } from 'react'
import { type ApiError, apiGet } from '@/lib/api'
import {
  BUDGET_LEVEL_TEXT,
  COST_COMPONENT_LABELS,
  horas,
  porcento,
  reais,
} from '@/lib/multiplayer-admin'

type Leitura =
  | { state: 'lendo' }
  | { state: 'ok'; value: AdminCapacity }
  | { state: 'desligado' }
  | { state: 'falhou' }

/**
 * MP-54: o custo medido do Multiplayer no mês (Negócio › Custos de uso). É o consumo do próprio
 * serviço de salas vezes as tarifas conferidas na data mostrada; o Redis e o Postgres aparecem no
 * painel do provedor. O orçamento só avisa: nada fecha sala.
 */
export function MultiplayerCostCard() {
  const [leitura, setLeitura] = useState<Leitura>({ state: 'lendo' })
  useEffect(() => {
    const controller = new AbortController()
    apiGet<AdminCapacity>('/api/admin/multiplayer/capacity', { signal: controller.signal })
      .then((value) => setLeitura({ state: 'ok', value }))
      .catch((error) => {
        if (controller.signal.aborted) return
        setLeitura(
          (error as ApiError | null)?.status === 404 ? { state: 'desligado' } : { state: 'falhou' },
        )
      })
    return () => controller.abort()
  }, [])
  // Sem o Multiplayer no ambiente, não há custo a mostrar.
  if (leitura.state === 'desligado') return null
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quanto custou o Multiplayer</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {leitura.state === 'lendo' ? (
          <p className="text-muted-foreground">Abrindo o custo das salas…</p>
        ) : leitura.state === 'falhou' ? (
          <p className="text-destructive">O custo das salas não carregou. Atualize a página.</p>
        ) : (
          <Custo capacidade={leitura.value} />
        )}
      </CardContent>
    </Card>
  )
}

function Custo({ capacidade }: { capacidade: AdminCapacity }) {
  const { cost } = capacidade
  const [ano, mes] = cost.month.split('-')
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <p className="text-muted-foreground">Medido em {`${mes}/${ano}`}</p>
          <p className="text-[24px] font-bold tabular-nums">{reais(cost.totalBrl)}</p>
        </div>
        <div>
          <p className="text-muted-foreground">No ritmo de agora, o mês fecha em</p>
          <p className="text-[24px] font-bold tabular-nums">
            {cost.projectedMonthBrl === null ? 'Ainda sem medição' : reais(cost.projectedMonthBrl)}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">Orçamento do mês</p>
          <p className="text-[24px] font-bold tabular-nums">
            {cost.budgetBrl === null ? 'Sem orçamento' : reais(cost.budgetBrl)}
          </p>
          {cost.budgetUse === null ? null : (
            <p className="text-muted-foreground">{porcento(cost.budgetUse)} usado</p>
          )}
        </div>
      </div>
      {cost.budgetLevel && cost.budgetLevel !== 'normal' ? (
        <div role="status" className="rounded-lg border border-destructive/40 p-3">
          <p className="font-semibold">{BUDGET_LEVEL_TEXT[cost.budgetLevel]}</p>
          <p className="text-muted-foreground">Nenhuma sala aberta é encerrada pelo orçamento.</p>
        </div>
      ) : null}
      <ul className="flex list-none flex-col gap-1.5 p-0">
        {cost.components.map((row) => (
          <li key={row.component} className="flex justify-between gap-3">
            <span>{COST_COMPONENT_LABELS[row.component]}</span>
            <span className="tabular-nums">{reais(row.brl)}</span>
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-muted-foreground">
        {horas(cost.roomHours)} de sala no mês. Medição do próprio serviço de salas
        {cost.since ? ` desde ${new Date(cost.since).toLocaleDateString('pt-BR')}` : ''}, com as
        tarifas de {new Date(`${cost.tariffs.checkedOn}T12:00:00Z`).toLocaleDateString('pt-BR')} e o
        dólar a {reais(cost.tariffs.usdBrl)}. O Redis e o banco ficam no painel do provedor.
      </p>
    </>
  )
}
