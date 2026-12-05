'use client'

import {
  INSTITUTION_STATUS_LABELS,
  SCHOOL_CONTRACT_STATUS_LABELS,
} from '@sistemazero/core/institutions'
import { formatSchoolCents } from '@sistemazero/core/school-pricing'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Pagination } from '@sistemazero/ui/pagination'
import { Spinner } from '@sistemazero/ui/spinner'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { apiGet } from '@/lib/api'
import { SCHOOL_STATUS_TONE, type SchoolListItem, type SchoolListPage } from '@/lib/schools'
import { canWriteRole } from '@/lib/types'
import { NewSchoolForm } from './new-school-form'

function seatsCell(item: SchoolListItem): string {
  if (!item.summary) return 'Não carregou'
  if (item.summary.seats === null) return 'Sem contrato em vigor'
  return `${item.summary.seatsUsed} de ${item.summary.seats}`
}

function chargesCell(item: SchoolListItem): string {
  const summary = item.summary
  if (!summary) return 'Não carregou'
  if (summary.openCharges === 0) return 'Nenhuma'
  const open = `${summary.openCharges} em aberto, ${formatSchoolCents(summary.openChargesCents)}`
  if (summary.overdueCharges === 0) return open
  return `${open} (${summary.overdueCharges} ${summary.overdueCharges === 1 ? 'vencida' : 'vencidas'})`
}

/**
 * Escolas (Sistema Zero Escola, lote G): a lista das escolas com a unidade, a situação, as vagas em
 * uso de cada contrato em vigor e as cobranças em aberto, e o formulário "Nova escola". É a parte da
 * equipe do Sistema Zero que aparece no G1, no G2 e no G5 do canvas.
 */
export function SchoolsClient({ currentRole }: { currentRole: string }) {
  const canWrite = canWriteRole(currentRole)
  const [page, setPage] = useState(1)
  const [data, setData] = useState<SchoolListPage | null>(null)
  const [failed, setFailed] = useState(false)
  const [creating, setCreating] = useState(false)
  // Só a resposta do pedido mais recente vale (trocar de página no meio de uma carga).
  const latest = useRef(0)

  const load = useCallback(async (wanted: number) => {
    const ticket = ++latest.current
    setFailed(false)
    setData(null)
    try {
      const body = await apiGet<SchoolListPage>(`/api/admin/schools?page=${wanted}`)
      if (ticket === latest.current) setData(body)
    } catch {
      if (ticket === latest.current) setFailed(true)
    }
  }, [])

  useEffect(() => {
    void load(page)
  }, [page, load])

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Escolas"
        description="As escolas do Sistema Zero Escola. A equipe cria a unidade e o contrato, prepara a implantação, registra as cobranças e convida a gestão."
        community={false}
        action={
          creating ? null : (
            <Button disabled={!canWrite} onClick={() => setCreating(true)}>
              <Plus aria-hidden />
              Nova escola
            </Button>
          )
        }
      />

      {canWrite ? null : <ReadOnlyNotice />}

      {creating ? <NewSchoolForm onCancel={() => setCreating(false)} /> : null}

      {failed ? (
        <LoadError what="as escolas" onRetry={() => void load(page)} />
      ) : data === null ? (
        <div className="flex justify-center p-6">
          <Spinner />
        </div>
      ) : data.items.length === 0 ? (
        <EmptyState
          zappy="happy"
          title="Nenhuma escola ainda"
          description="A escola nasce aqui, depois que o contrato é combinado com a direção."
        />
      ) : (
        <div className="space-y-3">
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th scope="col" className="p-3 font-medium">
                    Escola
                  </th>
                  <th scope="col" className="p-3 font-medium">
                    Situação
                  </th>
                  <th scope="col" className="p-3 font-medium">
                    Vagas em uso
                  </th>
                  <th scope="col" className="p-3 font-medium">
                    Cobranças em aberto
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.institution.id} className="border-t align-top">
                    <th scope="row" className="p-3 text-left font-semibold">
                      <Link
                        href={`/admin/escolas/${item.institution.id}`}
                        className="underline-offset-4 hover:underline"
                      >
                        {item.institution.name}
                      </Link>
                      <span className="mt-0.5 block font-normal text-muted-foreground">
                        {item.institution.unitName ?? 'Sem nome de unidade'}
                      </span>
                    </th>
                    <td className="p-3">
                      <Badge variant={SCHOOL_STATUS_TONE[item.institution.status]}>
                        {INSTITUTION_STATUS_LABELS[item.institution.status]}
                      </Badge>
                      <span className="mt-1 block text-muted-foreground text-xs">
                        {item.summary
                          ? item.summary.contractStatus
                            ? `Contrato: ${SCHOOL_CONTRACT_STATUS_LABELS[item.summary.contractStatus]}`
                            : 'Sem contrato'
                          : ''}
                      </span>
                    </td>
                    <td className="p-3">{seatsCell(item)}</td>
                    <td className="p-3">{chargesCell(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          {data.total > data.pageSize ? (
            <Pagination
              total={data.total}
              limit={data.pageSize}
              offset={(data.page - 1) * data.pageSize}
              onChange={(offset) => setPage(Math.floor(offset / data.pageSize) + 1)}
            />
          ) : null}
        </div>
      )}
    </div>
  )
}
