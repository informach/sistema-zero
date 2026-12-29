'use client'

import { AGE_BAND_DEFINITIONS, AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { CREATOR_CAPABILITY_LABELS, type CreatorCapability } from '@sistemazero/core/creator-tools'
import { Select } from '@sistemazero/ui/select'
import { useState } from 'react'
import { Loading, useRead } from '@/app/admin/faixas/faixas-shared'
import { LoadError } from './empty-state'

export function ToolPolicyHistory() {
  const [band, setBand] = useState<AgeBand>('faisca')
  const { load, reload } = useRead<
    readonly { capabilities: readonly CreatorCapability[]; actorId: string; revision: string }[]
  >(`/api/members/faixas/${band}/ferramentas/historico`)
  return (
    <section className="space-y-3" aria-labelledby="policy-history-title">
      <h2 className="font-display text-lg font-bold" id="policy-history-title">
        Histórico das políticas de recursos
      </h2>
      <label className="grid max-w-xs gap-1 text-sm font-semibold">
        Faixa do histórico
        <Select value={band} onChange={(event) => setBand(event.target.value as AgeBand)}>
          {AGE_BANDS.map((value) => (
            <option key={value} value={value}>
              {AGE_BAND_DEFINITIONS[value].defaultName}
            </option>
          ))}
        </Select>
      </label>
      <p className="text-sm text-muted-foreground">
        Até 20 alterações mais recentes. O registro começa nesta versão da gestão de recursos;
        alterações antigas não são reconstruídas.
      </p>
      {load.state === 'loading' ? (
        <Loading what="o histórico" />
      ) : load.state === 'error' ? (
        <LoadError what="o histórico" onRetry={reload} />
      ) : load.data.length ? (
        <ol className="space-y-3 text-sm">
          {load.data.map((entry) => (
            <li key={entry.revision} className="rounded-xl border border-border p-3">
              <p className="font-semibold">
                {new Date(entry.revision).toLocaleString('pt-BR', {
                  timeZone: 'America/Sao_Paulo',
                })}
              </p>
              <p>
                {entry.capabilities
                  .map((capability) => CREATOR_CAPABILITY_LABELS[capability])
                  .join(', ') || 'Sem recursos liberados pela faixa.'}
              </p>
              <p className="text-muted-foreground">Conta da equipe: {entry.actorId}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">Nenhuma alteração registrada nesta faixa.</p>
      )}
    </section>
  )
}
