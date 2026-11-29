'use client'

import {
  INSTITUTION_CONTRACT_MODE_LABELS,
  INSTITUTION_KIND_LABELS,
  INSTITUTION_STATUS_LABELS,
  type InstitutionKind,
  type InstitutionView,
} from '@sistemazero/core/institutions'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { apiGet } from '@/lib/api'
import { cn } from '@/lib/cn'
import { INSTITUTION_STATUS_TONE, KIND_FILTERS } from '@/lib/institutions'
import { canWriteRole } from '@/lib/types'
import { NewInstitutionForm } from './new-institution-form'

/**
 * Escolas e parceiras (prancha A1; Famílias e Escolas, lote 11): a lista das instituições com o
 * filtro por tipo e o formulário "Nova instituição", que cria o espaço e já convida quem vai
 * cuidar dele. A coluna "Crianças" da prancha entra quando o serviço contar as crianças.
 */
export function InstitutionsClient({ currentRole }: { currentRole: string }) {
  const canWrite = canWriteRole(currentRole)
  const [kind, setKind] = useState<InstitutionKind | null>(null)
  const [items, setItems] = useState<InstitutionView[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [creating, setCreating] = useState(false)
  // Só a resposta do pedido mais recente vale (trocar o filtro no meio de uma carga).
  const latest = useRef(0)

  const load = useCallback(async (filter: InstitutionKind | null) => {
    const ticket = ++latest.current
    setFailed(false)
    setItems(null)
    try {
      const body = await apiGet<{ items: InstitutionView[] }>(
        `/api/admin/institutions${filter ? `?kind=${filter}` : ''}`,
      )
      if (ticket === latest.current) setItems(body.items ?? [])
    } catch {
      if (ticket === latest.current) setFailed(true)
    }
  }, [])

  useEffect(() => {
    void load(kind)
  }, [kind, load])

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Escolas e parceiras"
        description="Cada instituição tem um espaço próprio, que as outras não enxergam."
        community={false}
        action={
          canWrite && !creating ? (
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden />
              Nova instituição
            </Button>
          ) : null
        }
      />

      {canWrite ? null : <ReadOnlyNotice />}

      {creating ? (
        <NewInstitutionForm onCancel={() => setCreating(false)} onCreated={() => void load(kind)} />
      ) : null}

      <fieldset className="flex flex-wrap items-center gap-1 border-b border-border">
        <legend className="sr-only">Mostrar</legend>
        {KIND_FILTERS.map((filter) => (
          <button
            key={filter.label}
            type="button"
            aria-pressed={kind === filter.kind}
            onClick={() => setKind(filter.kind)}
            className={cn(
              '-mb-px border-b-[3px] px-3.5 py-2.5 text-[15px] font-bold transition-colors',
              kind === filter.kind
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {filter.label}
          </button>
        ))}
      </fieldset>

      {failed ? (
        <LoadError what="as instituições" onRetry={() => void load(kind)} />
      ) : items === null ? (
        <div className="flex justify-center p-6">
          <Spinner />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          zappy="happy"
          title={kind ? 'Nenhuma instituição deste tipo' : 'Nenhuma instituição ainda'}
          description={
            kind
              ? 'Troque o filtro para ver as outras.'
              : 'O espaço nasce aqui, depois que o contrato ou o termo é assinado.'
          }
        />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th scope="col" className="p-3 font-medium">
                  Instituição
                </th>
                <th scope="col" className="p-3 font-medium">
                  Tipo
                </th>
                <th scope="col" className="p-3 font-medium">
                  Como contrata
                </th>
                <th scope="col" className="p-3 font-medium">
                  Situação
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((institution) => (
                <tr key={institution.id} className="border-t align-top">
                  <th scope="row" className="p-3 text-left font-semibold">
                    <Link
                      href={`/admin/instituicoes/${institution.id}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {institution.name}
                    </Link>
                  </th>
                  <td className="p-3">{INSTITUTION_KIND_LABELS[institution.kind]}</td>
                  <td className="p-3">
                    <ul className="space-y-0.5">
                      {institution.contractModes.map((mode) => (
                        <li key={mode}>{INSTITUTION_CONTRACT_MODE_LABELS[mode]}</li>
                      ))}
                    </ul>
                  </td>
                  <td className="p-3">
                    <Badge variant={INSTITUTION_STATUS_TONE[institution.status]}>
                      {INSTITUTION_STATUS_LABELS[institution.status]}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}
