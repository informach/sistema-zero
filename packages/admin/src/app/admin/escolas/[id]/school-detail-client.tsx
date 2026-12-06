'use client'

import {
  INSTITUTION_STATUS_LABELS,
  type InstitutionView,
  normalizeInstitutionName,
  normalizeSchoolUnitName,
} from '@sistemazero/core/institutions'
import { formatSchoolCents } from '@sistemazero/core/school-pricing'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import { Tabs } from '@sistemazero/ui/tabs'
import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import {
  contractInForce,
  isSchoolTab,
  openChargesOf,
  SCHOOL_STATUS_TONE,
  SCHOOL_TABS,
  type SchoolDetail,
  type SchoolTab,
  schoolErrorMessage,
} from '@/lib/schools'
import { canWriteRole } from '@/lib/types'
import { SchoolCharges } from './school-charges'
import { SchoolClosing } from './school-closing'
import { SchoolContract } from './school-contract'
import { SchoolImplantation } from './school-implantation'
import { SchoolLibraries } from './school-libraries'
import { SchoolWorkshops } from './school-workshops'
import { SchoolPeople } from './school-people'

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Card>
      <CardContent className="space-y-1 p-4">
        <p className="text-muted-foreground text-sm">{label}</p>
        <p className="font-display font-bold text-2xl">{value}</p>
        {note ? <p className="text-muted-foreground text-xs">{note}</p> : null}
      </CardContent>
    </Card>
  )
}

/** O nome e o nome da unidade, mudados pelo Admin (o convite e o app Escola mostram os dois). */
function IdentityForm({
  detail,
  schoolId,
  onDone,
}: {
  detail: SchoolDetail
  schoolId: string
  onDone: (changed: boolean) => void
}) {
  const [name, setName] = useState(detail.institution.name)
  const [unitName, setUnitName] = useState(detail.institution.unitName ?? '')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    const normalized = normalizeInstitutionName(name)
    const unit = unitName.trim() ? normalizeSchoolUnitName(unitName) : ''
    if (!normalized) return setError('Escreva o nome da escola, com 2 a 160 caracteres.')
    if (unit === null) return setError('O nome da unidade tem de 2 a 120 caracteres.')
    setError(null)
    setSaving(true)
    try {
      await apiSend<{ institution: InstitutionView }>(`/api/admin/schools/${schoolId}`, 'PATCH', {
        name: normalized,
        unitName: unit,
      })
      toast.success('Nome e unidade salvos.')
      onDone(true)
    } catch (err) {
      setError(schoolErrorMessage(err, 'Não foi possível salvar o nome.'))
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardContent className="p-4">
        <form noValidate onSubmit={save} aria-label="Nome e unidade" className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Nome da escola" htmlFor="escola-detalhe-nome">
              <Input
                id="escola-detalhe-nome"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={160}
              />
            </Field>
            <Field
              label="Nome da unidade"
              htmlFor="escola-detalhe-unidade"
              hint="Vazio apaga o nome da unidade."
            >
              <Input
                id="escola-detalhe-unidade"
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                maxLength={120}
              />
            </Field>
          </div>
          {error ? (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving} aria-busy={saving || undefined}>
              {saving ? <Spinner /> : null}
              Salvar nome e unidade
            </Button>
            <Button type="button" variant="outline" disabled={saving} onClick={() => onDone(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

/**
 * A página de uma escola (Sistema Zero Escola, lote G): o cabeçalho com a unidade e a situação, os
 * números que a gestão vê no G3 e no G5 (vagas em uso, preço do mês, cobranças em aberto,
 * implantação) e as abas da equipe: Contrato, Bibliotecas, Cobranças, Implantação, Gestão e
 * Encerramento. O cadastro e o bloco da escola chegam juntos (`GET /api/admin/schools/:id`).
 */
export function SchoolDetailClient({
  schoolId,
  currentRole,
  initialTab = 'contrato',
}: {
  schoolId: string
  currentRole: string
  initialTab?: SchoolTab
}) {
  const canWrite = canWriteRole(currentRole)
  const router = useRouter()
  const [detail, setDetail] = useState<SchoolDetail | null>(null)
  const [loadError, setLoadError] = useState<ApiError | null>(null)
  const [tab, setTab] = useState<SchoolTab>(initialTab)
  const [editingName, setEditingName] = useState(false)

  const load = useCallback(async () => {
    setLoadError(null)
    try {
      setDetail(await apiGet<SchoolDetail>(`/api/admin/schools/${schoolId}`))
    } catch (error) {
      setLoadError(error as ApiError)
    }
  }, [schoolId])

  useEffect(() => {
    void load()
  }, [load])

  /** Troca a aba e escreve `?aba=` no endereço (os outros parâmetros ficam), para voltar nela. */
  function chooseTab(next: SchoolTab) {
    setTab(next)
    const params = new URLSearchParams(window.location.search)
    params.set('aba', next)
    router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false })
  }

  const back = (
    <Link
      href="/admin/escolas"
      className="inline-flex items-center gap-1 text-muted-foreground text-sm hover:text-foreground"
    >
      <ChevronLeft className="size-4" aria-hidden />
      Escolas
    </Link>
  )

  if (loadError && !detail) {
    return (
      <div className="space-y-6">
        {back}
        {loadError.code === 'INSTITUTION_NOT_FOUND' ? (
          <EmptyState
            zappy="thinking"
            title="Esta escola não existe"
            description="Volte para a lista de escolas."
          />
        ) : (
          <LoadError what="a escola" onRetry={() => void load()} />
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

  const { institution, school } = detail
  const today = saoPauloDayKey()
  const inForce = contractInForce(school.contracts)
  const open = openChargesOf(school.charges, today)
  const done = school.steps.filter((step) => step.doneAt !== null).length
  const tabProps = { schoolId, detail, canWrite, onChanged: load }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        {back}
        <AdminHeader
          title={institution.name}
          description={institution.unitName ?? 'Sem nome de unidade'}
          community={false}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={SCHOOL_STATUS_TONE[institution.status]}>
                {INSTITUTION_STATUS_LABELS[institution.status]}
              </Badge>
              {!editingName ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!canWrite}
                  onClick={() => setEditingName(true)}
                >
                  Mudar nome e unidade
                </Button>
              ) : null}
            </div>
          }
        />
      </div>

      {canWrite ? null : <ReadOnlyNotice />}

      {loadError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-xl bg-destructive/10 px-4 py-3 text-destructive text-sm"
        >
          <span>
            A escola não carregou de novo depois da mudança, e o que aparece aqui pode estar
            desatualizado. {schoolErrorMessage(loadError)}
          </span>
          <Button size="sm" variant="outline" onClick={() => void load()}>
            Carregar de novo
          </Button>
        </div>
      ) : null}

      {editingName ? (
        <IdentityForm
          detail={detail}
          schoolId={schoolId}
          onDone={(changed) => {
            setEditingName(false)
            if (changed) void load()
          }}
        />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Vagas em uso"
          value={inForce ? `${school.seatsUsed} de ${inForce.seats}` : 'Sem contrato em vigor'}
          note="Alunos com matrícula ativa numa turma."
        />
        <Stat
          label="Por mês"
          value={inForce ? formatSchoolCents(inForce.monthly.totalCents) : 'Sem contrato em vigor'}
          note="No Pix, com nota fiscal."
        />
        <Stat
          label="Cobranças em aberto"
          value={open.count === 0 ? 'Nenhuma' : String(open.count)}
          note={
            open.count === 0
              ? undefined
              : `${formatSchoolCents(open.cents)}${open.overdue > 0 ? `, ${open.overdue} vencida${open.overdue === 1 ? '' : 's'}` : ''}`
          }
        />
        <Stat
          label="Implantação"
          value={school.steps.length === 0 ? 'Sem passos' : `${done} de ${school.steps.length}`}
          note={school.steps.length === 0 ? undefined : 'passos e encontros feitos'}
        />
      </div>

      <Tabs
        value={tab}
        onChange={(value) => {
          if (isSchoolTab(value)) chooseTab(value)
        }}
        items={SCHOOL_TABS.map((item) => ({ value: item.value, label: item.label }))}
      />

      <div role="tabpanel" aria-label={SCHOOL_TABS.find((item) => item.value === tab)?.label}>
        {tab === 'contrato' ? <SchoolContract {...tabProps} /> : null}
        {tab === 'bibliotecas' ? <SchoolLibraries {...tabProps} /> : null}
        {tab === 'oficinas' ? <SchoolWorkshops {...tabProps} /> : null}
        {tab === 'cobrancas' ? <SchoolCharges {...tabProps} /> : null}
        {tab === 'implantacao' ? <SchoolImplantation {...tabProps} /> : null}
        {tab === 'gestao' ? <SchoolPeople {...tabProps} /> : null}
        {tab === 'encerramento' ? <SchoolClosing {...tabProps} /> : null}
      </div>
    </div>
  )
}
