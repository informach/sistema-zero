'use client'

import {
  INSTITUTION_CONTRACT_MODE_LABELS,
  INSTITUTION_KIND_LABELS,
  INSTITUTION_STATUS_LABELS,
  INSTITUTION_STATUSES,
  type InstitutionDetailView,
  type InstitutionView,
  isInstitutionStatus,
} from '@sistemazero/core/institutions'
import { Badge } from '@sistemazero/ui/badge'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { formatCnpj, INSTITUTION_STATUS_TONE, institutionErrorMessage } from '@/lib/institutions'
import { canWriteRole } from '@/lib/types'
import { InstitutionAssignments } from './institution-assignments'
import { InstitutionCodes } from './institution-codes'
import { InstitutionCourtesy } from './institution-courtesy'
import { InstitutionEntries } from './institution-entries'
import { InstitutionMural } from './institution-mural'
import { InstitutionPeople } from './institution-people'

/**
 * A página de uma instituição (Famílias e Escolas, lote 11): o cabeçalho com o tipo e a situação,
 * os modos de contratação, os códigos, o plano de cortesia (lote 16, só com o modo `codigo`), o
 * mural (lote 17: o interruptor da clínica e o estado do mural da escola e do projeto), as
 * tarefas e os planos combinados (lote 18: só a lista, sem nomes nem fatos), as pessoas que
 * trabalham nela (prancha A8, a parte da equipe) e as entradas da equipe do Sistema Zero no
 * espaço, sempre com o motivo.
 */
export function InstitutionDetailClient({
  institutionId,
  currentRole,
  communityUrl = null,
}: {
  institutionId: string
  currentRole: string
  /** Lote 19: a base da comunidade adulta (o espaço que a entrada da equipe abre). */
  communityUrl?: string | null
}) {
  const canWrite = canWriteRole(currentRole)
  const [detail, setDetail] = useState<InstitutionDetailView | null>(null)
  const [loadError, setLoadError] = useState<ApiError | null>(null)
  const [savingStatus, setSavingStatus] = useState(false)

  const load = useCallback(async () => {
    setLoadError(null)
    try {
      const body = await apiGet<{ institution: InstitutionDetailView }>(
        `/api/admin/institutions/${institutionId}`,
      )
      setDetail(body.institution)
    } catch (error) {
      setLoadError(error as ApiError)
    }
  }, [institutionId])

  useEffect(() => {
    void load()
  }, [load])

  async function changeStatus(value: string) {
    if (!detail || !isInstitutionStatus(value) || value === detail.status) return
    setSavingStatus(true)
    try {
      const body = await apiSend<{ institution: InstitutionView }>(
        `/api/admin/institutions/${institutionId}`,
        'PATCH',
        { status: value },
      )
      setDetail((current) => (current ? { ...current, ...body.institution } : current))
      toast.success(`Situação: ${INSTITUTION_STATUS_LABELS[body.institution.status]}.`)
    } catch (error) {
      toast.error(institutionErrorMessage(error, 'Não foi possível trocar a situação.'))
    } finally {
      setSavingStatus(false)
    }
  }

  const back = (
    <Link
      href="/admin/instituicoes"
      className="inline-flex items-center gap-1 text-muted-foreground text-sm hover:text-foreground"
    >
      <ChevronLeft className="size-4" aria-hidden />
      Escolas e parceiras
    </Link>
  )

  if (loadError && !detail) {
    return (
      <div className="space-y-6">
        {back}
        {loadError.code === 'INSTITUTION_NOT_FOUND' ? (
          <EmptyState
            zappy="thinking"
            title="Esta instituição não existe"
            description="Volte para a lista de escolas e parceiras."
          />
        ) : (
          <LoadError what="a instituição" onRetry={() => void load()} />
        )}
      </div>
    )
  }

  if (!detail) {
    return (
      <div className="flex justify-center p-10">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        {back}
        <AdminHeader
          title={detail.name}
          description={INSTITUTION_KIND_LABELS[detail.kind]}
          community={false}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={INSTITUTION_STATUS_TONE[detail.status]}>
                {INSTITUTION_STATUS_LABELS[detail.status]}
              </Badge>
              {canWrite ? (
                <div className="flex items-center gap-2 text-sm">
                  <label htmlFor="inst-situacao" className="text-muted-foreground">
                    Trocar a situação
                  </label>
                  <Select
                    id="inst-situacao"
                    value={detail.status}
                    disabled={savingStatus}
                    onChange={(e) => void changeStatus(e.target.value)}
                    className="w-40"
                  >
                    {INSTITUTION_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {INSTITUTION_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </Select>
                </div>
              ) : null}
            </div>
          }
        />
      </div>

      {canWrite ? null : (
        <ReadOnlyNotice>Registrar a entrada no espaço é da equipe inteira.</ReadOnlyNotice>
      )}

      <section aria-labelledby="inst-contrato" className="space-y-3">
        <h2 id="inst-contrato" className="font-semibold text-lg">
          Como contrata
        </h2>
        <Card>
          <CardContent className="space-y-2 p-4 text-sm">
            <ul className="list-disc space-y-1 pl-5">
              {detail.contractModes.map((mode) => (
                <li key={mode}>{INSTITUTION_CONTRACT_MODE_LABELS[mode]}</li>
              ))}
            </ul>
            <p className="text-muted-foreground">
              {detail.document ? `CNPJ ${formatCnpj(detail.document)}` : 'Sem CNPJ cadastrado.'}
            </p>
          </CardContent>
        </Card>
      </section>

      <InstitutionCodes
        institutionId={detail.id}
        codes={detail.codes}
        canWrite={canWrite}
        onChanged={() => void load()}
      />

      {/* Lote 16: a cortesia só existe para quem vende o plano pelo código. */}
      {detail.contractModes.includes('codigo') ? (
        <InstitutionCourtesy
          institution={detail}
          canWrite={canWrite}
          onChanged={() => void load()}
        />
      ) : null}

      <InstitutionMural institution={detail} canWrite={canWrite} onChanged={() => void load()} />

      {/* Lote 18: só a lista, sem nomes de crianças, sem objetivo e sem fatos (regra adotada 86). */}
      <InstitutionAssignments institutionId={detail.id} />

      <InstitutionPeople institution={detail} canWrite={canWrite} />

      <InstitutionEntries
        institutionId={detail.id}
        kind={detail.kind}
        communityUrl={communityUrl}
        entries={detail.staffEntries}
        onChanged={() => void load()}
      />
    </div>
  )
}
