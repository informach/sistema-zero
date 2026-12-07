'use client'
import { type LiveCohort, liveGroupRecoveryReasonIssue } from '@sistemazero/core/live'
import { liveRequest } from '@sistemazero/member-shell/lib/live/client'
import { Button } from '@sistemazero/ui/button'
import { useId, useState } from 'react'

/** Uma linha do lugar da turma exclusiva para a equipe. */
export interface GroupSlotRow {
  slotId: string
  label: string
  /** O lugar tem uma criança e pode ser trocado em exceção. */
  occupied: boolean
}

const when = (value: string, timeZone: string) =>
  new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone }).format(
    new Date(value),
  )

/**
 * Os lugares da turma exclusiva paga, como a equipe vê (sem o nome da criança: a vaga é da família
 * convidada). `null` = a turma não foi comprada inteira.
 */
export function groupSlotRows(
  cohort: Pick<LiveCohort, 'group' | 'timeZone'>,
  now: number,
): GroupSlotRow[] | null {
  const group = cohort.group
  if (group?.status !== 'confirmed') return null
  return group.slots.map((slot) => {
    const reopened =
      slot.reopenedUntil && Date.parse(slot.reopenedUntil) > now ? slot.reopenedUntil : null
    const invited = slot.invitation && Date.parse(slot.invitation.expiresAt) > now
    const label = slot.enrollmentId
      ? 'com uma criança'
      : reopened
        ? `liberado pela equipe; quem comprou convida até ${when(reopened, cohort.timeZone)}`
        : invited
          ? 'convite aberto'
          : 'vazio'
    return { slotId: slot.id, label, occupied: Boolean(slot.enrollmentId) }
  })
}

/**
 * A troca excepcional de um lugar da turma exclusiva depois do início (técnica 08, "com caso e
 * autoridade"; decisão da direção de 07/12/2026): só a administração, com o motivo, que fica
 * gravado na turma. A criança sai da turma e quem comprou pode convidar outra família até o
 * encontro seguinte. Antes do início, quem libera o lugar é o comprador.
 */
export function GroupSlotsPanel({
  cohort,
  disabled,
  onDone,
}: {
  cohort: LiveCohort
  disabled?: boolean
  onDone(message: string): void
}) {
  const rows = groupSlotRows(cohort, Date.now())
  const [open, setOpen] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const reasonId = useId()
  if (!rows) return null
  async function recover(slotId: string) {
    const issue = liveGroupRecoveryReasonIssue(reason)
    if (issue) {
      setError(issue)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await liveRequest(`/api/admin/live/cohorts/${cohort.id}/group/slots/${slotId}/recover`, {
        reason: reason.trim(),
      })
      setOpen(null)
      setReason('')
      onDone('Lugar liberado. Quem comprou pode convidar outra família até o encontro seguinte.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível liberar o lugar agora.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <fieldset className="space-y-2 rounded-lg border p-3 text-sm">
      <legend className="px-1 font-medium">Turma exclusiva</legend>
      <p className="text-xs text-muted-foreground">
        Depois que os encontros começam, a criança de cada lugar não muda. Em exceção, a
        administração libera o lugar, com o motivo registrado, e quem comprou convida outra família
        até o encontro seguinte.
      </p>
      <ol className="space-y-2">
        {rows.map((row, index) => (
          <li key={row.slotId} className="space-y-2" data-group-slot={row.slotId}>
            <div className="flex flex-wrap items-center gap-2">
              <span>
                Lugar {index + 1}: {row.label}
              </span>
              {row.occupied && open !== row.slotId ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled || busy}
                  onClick={() => {
                    setOpen(row.slotId)
                    setReason('')
                    setError(null)
                  }}
                >
                  Trocar a criança (exceção)
                </Button>
              ) : null}
            </div>
            {open === row.slotId ? (
              <div className="space-y-2">
                <label htmlFor={reasonId} className="block font-medium">
                  Motivo da troca (fica registrado)
                </label>
                <textarea
                  id={reasonId}
                  className="min-h-20 w-full rounded-lg border bg-background p-2"
                  value={reason}
                  maxLength={500}
                  disabled={busy}
                  onChange={(event) => setReason(event.target.value)}
                />
                {error ? (
                  <p role="alert" className="text-destructive">
                    {error}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button type="button" disabled={busy} onClick={() => void recover(row.slotId)}>
                    Confirmar: liberar o lugar
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setOpen(null)}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ol>
    </fieldset>
  )
}
