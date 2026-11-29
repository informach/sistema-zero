'use client'

import {
  AREA_TEXTS,
  type InstitutionProfessionalRowView,
  institutionPhrase,
  professionalRowStatusText,
} from '@sistemazero/core/institutions'
import { ConfirmDialog } from '@sistemazero/ui/confirm-dialog'
import { useRouter } from 'next/navigation'
import { type FormEvent, useId, useState } from 'react'
import { areaAction, areaApi } from './area-actions'
import { countLabel, shortName } from './area-format'
import { AreaNotice } from './area-ui'

type Notice = { tone: 'ok' | 'error'; text: string } | null

/** O que o convite pelo espaço devolve (só o que a tela lê). */
type InviteReply = { person?: { email?: string }; emailSent?: boolean }

function inviteSentText(email: string, emailSent: boolean | undefined): Notice {
  return emailSent === false
    ? { tone: 'error', text: AREA_TEXTS.inviteEmailFailed }
    : { tone: 'ok', text: `Convite enviado para ${email}.` }
}

/** O formulário "Convidar profissional" (`#convidar`): só o e-mail; o papel é sempre profissional. */
function InviteForm({
  institutionId,
  onDone,
}: {
  institutionId: string
  onDone: (n: Notice) => void
}) {
  const router = useRouter()
  const inputId = useId()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const typed = email.trim()
    if (!typed) return
    setBusy(true)
    const result = await areaAction<InviteReply>(areaApi(institutionId, 'convites'), 'POST', {
      email: typed,
    })
    setBusy(false)
    if (!result.ok) {
      onDone({ tone: 'error', text: result.message })
      return
    }
    onDone(inviteSentText(result.data.person?.email ?? typed, result.data.emailSent))
    setEmail('')
    router.refresh()
  }

  return (
    <form
      id="convidar"
      onSubmit={(event) => void submit(event)}
      aria-labelledby="convidar-titulo"
      className="sz-card flex scroll-mt-6 flex-col gap-4 p-6"
    >
      <h2 id="convidar-titulo" className="sz-h3">
        {AREA_TEXTS.invite}
      </h2>
      <div className="flex flex-wrap items-end gap-3">
        <label htmlFor={inputId} className="flex min-w-[16rem] flex-1 flex-col gap-1">
          <span className="sz-label">{AREA_TEXTS.inviteEmailLabel}</span>
          <input
            id={inputId}
            type="email"
            required
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="min-h-[2.8rem] rounded-[0.6rem] border-2 border-(--input) bg-card px-3"
          />
        </label>
        <button type="submit" disabled={busy} aria-busy={busy || undefined} className="sz-btn">
          {AREA_TEXTS.inviteSend}
        </button>
      </div>
      <p className="m-0 text-muted-foreground">{AREA_TEXTS.inviteNote}</p>
    </form>
  )
}

/**
 * Profissionais da coordenação (lote 19, seção 3.4.3): o convite (só com `canInvite`), os ativos e
 * os convites pendentes ou vencidos. Reenviar, cancelar e tirar da equipe ficam fora da visita.
 * "Tirar da equipe" é o mesmo `revoke` do convite aceito (o serviço encerra o vínculo).
 */
export function CoordinationProfessionals({
  institution,
  rows,
  canInvite,
  visit,
  nowIso,
}: {
  institution: { id: string; name: string }
  rows: readonly InstitutionProfessionalRowView[]
  canInvite: boolean
  visit: boolean
  nowIso: string
}) {
  const router = useRouter()
  const now = new Date(nowIso)
  const [notice, setNotice] = useState<Notice>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [removing, setRemoving] = useState<InstitutionProfessionalRowView | null>(null)
  const active = rows.filter((row) => row.status === 'active')
  const invites = rows.filter((row) => row.status !== 'active')

  async function resend(row: InstitutionProfessionalRowView) {
    setNotice(null)
    setBusy(row.invitationId)
    const result = await areaAction<InviteReply>(
      areaApi(institution.id, 'convites', row.invitationId, 'reenviar'),
      'POST',
    )
    setBusy(null)
    if (!result.ok) return setNotice({ tone: 'error', text: result.message })
    setNotice(inviteSentText(result.data.person?.email ?? row.email ?? '', result.data.emailSent))
    router.refresh()
  }

  async function revoke(row: InstitutionProfessionalRowView, text: string) {
    setNotice(null)
    setBusy(row.invitationId)
    const result = await areaAction(
      areaApi(institution.id, 'convites', row.invitationId, 'cancelar'),
      'POST',
    )
    setBusy(null)
    setRemoving(null)
    if (!result.ok) return setNotice({ tone: 'error', text: result.message })
    setNotice({ tone: 'ok', text })
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-6">
      {notice ? <AreaNotice tone={notice.tone}>{notice.text}</AreaNotice> : null}
      {canInvite ? <InviteForm institutionId={institution.id} onDone={setNotice} /> : null}
      {!canInvite && !visit ? (
        <AreaNotice tone="info">{AREA_TEXTS.notReceivingPeople}</AreaNotice>
      ) : null}

      {rows.length === 0 ? (
        <p className="m-0 text-muted-foreground">{AREA_TEXTS.professionalsEmpty}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {active.map((row) => {
            const name = shortName(row.name ?? '')
            return (
              <li
                key={row.invitationId}
                className="sz-card-sm flex flex-wrap items-center justify-between gap-3 p-5"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="sz-h4">{name}</span>
                  <span className="text-muted-foreground">
                    {professionalRowStatusText(row, now)}
                  </span>
                  <span>
                    {`${countLabel(row.children, 'criança', 'crianças')} · ${countLabel(row.plansActive, 'plano em andamento', 'planos em andamento')}`}
                  </span>
                </div>
                {visit ? null : (
                  <button
                    type="button"
                    onClick={() => setRemoving(row)}
                    disabled={busy === row.invitationId}
                    className="sz-btn-quiet sz-btn-sm"
                  >
                    {AREA_TEXTS.removeProfessional}
                  </button>
                )}
              </li>
            )
          })}
          {invites.map((row) => (
            <li
              key={row.invitationId}
              className="sz-card-sm flex flex-wrap items-center justify-between gap-3 p-5"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <span className="sz-h4 break-all">{row.email ?? ''}</span>
                <span className="text-muted-foreground">{professionalRowStatusText(row, now)}</span>
              </div>
              {visit ? null : (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void resend(row)}
                    disabled={busy === row.invitationId}
                    className="sz-btn-outline sz-btn-sm"
                  >
                    {AREA_TEXTS.resendInvite}
                  </button>
                  <button
                    type="button"
                    onClick={() => void revoke(row, 'Convite cancelado.')}
                    disabled={busy === row.invitationId}
                    className="sz-btn-quiet sz-btn-sm"
                  >
                    {AREA_TEXTS.revokeInvite}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {removing ? (
        <ConfirmDialog
          open
          onClose={() => setRemoving(null)}
          title={`Tirar ${shortName(removing.name ?? '')} da equipe ${institutionPhrase(institution.name, 'de')}?`}
          message={`${shortName(removing.name ?? '')} deixa de ver as crianças na hora. As crianças que ${shortName(removing.name ?? '')} atende ficam sem profissional até você escolher outra pessoa.`}
          confirmText={AREA_TEXTS.removeProfessional}
          cancelText={AREA_TEXTS.back}
          confirmVariant="destructive"
          onConfirm={() => revoke(removing, `${shortName(removing.name ?? '')} saiu da equipe.`)}
        />
      ) : null}
    </div>
  )
}
