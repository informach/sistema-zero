'use client'

import {
  AREA_TEXTS,
  childRowLabel,
  childSituationText,
  type InstitutionChildRowView,
  type InstitutionProfessionalOption,
  institutionPhrase,
} from '@sistemazero/core/institutions'
import { ConfirmDialog } from '@sistemazero/ui/confirm-dialog'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import { areaAction, areaApi } from './area-actions'
import { planCellText, professionalCellText, shortName } from './area-format'
import { AreaNotice, AreaTable } from './area-ui'

type Notice = { tone: 'ok' | 'error'; text: string } | null

/** A janela "Tirar do espaço" (12.2): a mesma na lista e em Vagas e famílias. */
export function useRemoveChild(
  institution: { id: string; name: string },
  onDone: (n: Notice) => void,
) {
  const router = useRouter()
  const [target, setTarget] = useState<InstitutionChildRowView | null>(null)

  async function confirm() {
    if (!target) return
    const child = shortName(target.name)
    const result = await areaAction(
      areaApi(institution.id, 'inscricoes', target.enrollmentId, 'encerrar'),
      'POST',
    )
    setTarget(null)
    onDone(
      result.ok
        ? { tone: 'ok', text: `${child} saiu do espaço.` }
        : { tone: 'error', text: result.message },
    )
    if (result.ok) router.refresh()
  }

  const dialog = target ? (
    <ConfirmDialog
      open
      onClose={() => setTarget(null)}
      title={`Tirar ${shortName(target.name)} do espaço ${institutionPhrase(institution.name, 'de')}?`}
      message={`O acompanhamento termina em até 15 minutos, e quem atende deixa de ver ${shortName(target.name)}. O plano combinado sai da área. O plano da família não muda: quem decide sobre ele é a família.`}
      confirmText={AREA_TEXTS.removeChild}
      cancelText={AREA_TEXTS.back}
      confirmVariant="destructive"
      onConfirm={confirm}
    />
  ) : null

  return { open: setTarget, dialog }
}

/** "Escolher quem atende": a escolha com os profissionais ativos e "Ainda não sei". */
function ChooseProfessional({
  institutionId,
  row,
  professionals,
  onDone,
}: {
  institutionId: string
  row: InstitutionChildRowView
  professionals: readonly InstitutionProfessionalOption[]
  onDone: (notice: Notice) => void
}) {
  const router = useRouter()
  const selectId = useId()
  const [value, setValue] = useState(row.professional?.active ? (row.professional.ref ?? '') : '')
  const [busy, setBusy] = useState(false)
  const child = shortName(row.name)

  async function save() {
    setBusy(true)
    const ref = value === '' ? null : value
    const result = await areaAction(
      areaApi(institutionId, 'inscricoes', row.enrollmentId, 'profissional'),
      'POST',
      { professionalRef: ref },
    )
    setBusy(false)
    if (!result.ok) {
      onDone({ tone: 'error', text: result.message })
      return
    }
    const chosen = professionals.find((p) => p.ref === ref)
    onDone({
      tone: 'ok',
      text: chosen
        ? `Pronto. ${shortName(chosen.shortName)} passa a atender ${child}.`
        : `${child} fica sem profissional por enquanto.`,
    })
    router.refresh()
  }

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-[0.8rem] bg-muted p-4">
      <label htmlFor={selectId} className="flex min-w-[14rem] flex-1 flex-col gap-1">
        <span className="sz-label">{`Quem atende ${child}`}</span>
        <select
          id={selectId}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="min-h-[2.8rem] rounded-[0.6rem] border-2 border-(--input) bg-card px-3"
        >
          {professionals.map((p) => (
            <option key={p.ref} value={p.ref}>
              {shortName(p.shortName)}
            </option>
          ))}
          <option value="">{AREA_TEXTS.dontKnowYet}</option>
        </select>
      </label>
      <button
        type="button"
        onClick={() => void save()}
        disabled={busy}
        aria-busy={busy || undefined}
        className="sz-btn"
      >
        {AREA_TEXTS.save}
      </button>
    </div>
  )
}

/**
 * Crianças, a lista da coordenação (lote 19, seção 3.4.2): a criança, quem atende, a situação e se
 * há plano em andamento (nunca o objetivo nem o conjunto). "Escolher quem atende" e "Tirar do
 * espaço" ficam fora da visita da equipe. Depois de cada ação, a lista é lida de novo.
 */
export function CoordinationChildren({
  institution,
  rows,
  professionals,
  canEdit,
  nowIso,
}: {
  institution: { id: string; name: string }
  rows: readonly InstitutionChildRowView[]
  professionals: readonly InstitutionProfessionalOption[]
  canEdit: boolean
  nowIso: string
}) {
  const now = new Date(nowIso)
  const [notice, setNotice] = useState<Notice>(null)
  const [choosing, setChoosing] = useState<string | null>(null)
  const remove = useRemoveChild(institution, setNotice)
  const head = [
    AREA_TEXTS.columnChild,
    AREA_TEXTS.columnProfessional,
    AREA_TEXTS.columnSituation,
    AREA_TEXTS.columnPlan,
    ...(canEdit ? ['Ações'] : []),
  ]

  return (
    <div className="flex flex-col gap-4">
      {notice ? <AreaNotice tone={notice.tone}>{notice.text}</AreaNotice> : null}
      {rows.length === 0 ? (
        <p className="m-0 text-muted-foreground">{AREA_TEXTS.childrenEmpty}</p>
      ) : (
        <AreaTable head={head}>
          {rows.map((row) => (
            <ChildRow
              key={row.enrollmentId}
              row={row}
              now={now}
              canEdit={canEdit}
              choosing={choosing === row.enrollmentId}
              onChoose={() => {
                setNotice(null)
                setChoosing(choosing === row.enrollmentId ? null : row.enrollmentId)
              }}
              onRemove={() => {
                setNotice(null)
                remove.open(row)
              }}
              chooser={
                <ChooseProfessional
                  institutionId={institution.id}
                  row={row}
                  professionals={professionals}
                  onDone={(next) => {
                    setNotice(next)
                    if (next?.tone === 'ok') setChoosing(null)
                  }}
                />
              }
              columns={head.length}
            />
          ))}
        </AreaTable>
      )}
      {remove.dialog}
    </div>
  )
}

function ChildRow({
  row,
  now,
  canEdit,
  choosing,
  onChoose,
  onRemove,
  chooser,
  columns,
}: {
  row: InstitutionChildRowView
  now: Date
  canEdit: boolean
  choosing: boolean
  onChoose: () => void
  onRemove: () => void
  chooser: React.ReactNode
  columns: number
}) {
  return (
    <>
      <tr className="border-(--border) border-b last:border-0">
        <td className="px-2 py-3 font-bold">{childRowLabel(row)}</td>
        <td className="px-2 py-3">{professionalCellText(row.professional)}</td>
        <td className="px-2 py-3">{childSituationText(row.confirmedAt, now)}</td>
        <td className="px-2 py-3">{planCellText(row.planPhase)}</td>
        {canEdit ? (
          <td className="px-2 py-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-expanded={choosing}
                onClick={onChoose}
                className="sz-btn-outline sz-btn-sm"
              >
                {AREA_TEXTS.chooseProfessional}
              </button>
              <button type="button" onClick={onRemove} className="sz-btn-quiet sz-btn-sm">
                {AREA_TEXTS.removeChild}
              </button>
            </div>
          </td>
        ) : null}
      </tr>
      {canEdit && choosing ? (
        <tr>
          <td colSpan={columns} className="px-2 pb-4">
            {chooser}
          </td>
        </tr>
      ) : null}
    </>
  )
}
