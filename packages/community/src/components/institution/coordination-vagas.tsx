'use client'

import {
  AREA_TEXTS,
  areaKindNoun,
  COURTESY_COUNT_FOOTNOTE,
  COURTESY_PAYERS_PER_SLOT,
  childRowLabel,
  courtesyCountSentence,
  courtesyItemSentence,
  type InstitutionAreaKind,
  type InstitutionChildRowView,
  type InstitutionCourtesyItemView,
  type InstitutionCourtesyView,
  type InstitutionMuralView,
  MURAL_PENDING_SYNC_MESSAGE,
  muralAdminTexts,
} from '@sistemazero/core/institutions'
import { ConfirmDialog } from '@sistemazero/ui/confirm-dialog'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FormEvent, useId, useState } from 'react'
import { areaHref } from '@/lib/institution-area'
import { areaAction, areaApi } from './area-actions'
import { dayText, professionalCellText } from './area-format'
import { AreaNotice, AreaSection, AreaTable } from './area-ui'
import { useRemoveChild } from './coordination-children'

type Notice = { tone: 'ok' | 'error'; text: string } | null

/** As leituras da página: a vista, `'unavailable'` (falhou) ou `null` (não se aplica). */
export type VagasRead<T> = T | 'unavailable' | null

/**
 * Vagas e famílias (E6; lote 19, seção 3.4.4): quem entrou pelo código (as 3 mais recentes), o
 * plano de cortesia (API do lote 16) e o mural da clínica (API do lote 17). Na visita da equipe,
 * a frase que leva ao Admin no lugar da cortesia e do mural. No projeto, só a frase do mural.
 */
export function CoordinationVagas({
  institution,
  code,
  visit,
  joined,
  joinedTotal,
  courtesy,
  mural,
}: {
  institution: { id: string; name: string; kind: InstitutionAreaKind }
  code: string | null
  visit: boolean
  joined: readonly InstitutionChildRowView[]
  joinedTotal: number
  courtesy: VagasRead<InstitutionCourtesyView>
  mural: VagasRead<InstitutionMuralView>
}) {
  const [notice, setNotice] = useState<Notice>(null)
  const remove = useRemoveChild(institution, setNotice)

  return (
    <div className="flex flex-col gap-8">
      {notice ? <AreaNotice tone={notice.tone}>{notice.text}</AreaNotice> : null}
      <AreaSection
        title={AREA_TEXTS.joinedByCode}
        id="entraram"
        action={
          joinedTotal > 0 ? (
            <Link href={areaHref(institution.id, '/criancas')} prefetch={false} className="sz-link">
              {`Ver as ${joinedTotal}`}
            </Link>
          ) : undefined
        }
      >
        {joined.length === 0 ? (
          <p className="m-0 text-muted-foreground">{AREA_TEXTS.childrenEmpty}</p>
        ) : (
          <AreaTable
            head={[
              AREA_TEXTS.columnChild,
              AREA_TEXTS.columnProfessional,
              AREA_TEXTS.columnJoinedAt,
              ...(visit ? [] : ['Ações']),
            ]}
          >
            {joined.map((row) => (
              <tr key={row.enrollmentId} className="border-(--border) border-b last:border-0">
                <td className="px-2 py-3 font-bold">{childRowLabel(row)}</td>
                <td className="px-2 py-3">{professionalCellText(row.professional)}</td>
                <td className="px-2 py-3">{dayText(row.confirmedAt)}</td>
                {visit ? null : (
                  <td className="px-2 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setNotice(null)
                        remove.open(row)
                      }}
                      className="sz-btn-quiet sz-btn-sm"
                    >
                      {AREA_TEXTS.removeChild}
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </AreaTable>
        )}
        <p className="m-0 text-muted-foreground">{AREA_TEXTS.joinedNote}</p>
      </AreaSection>

      {visit ? (
        <AreaNotice tone="info">{AREA_TEXTS.visitVagas}</AreaNotice>
      ) : (
        <>
          <CourtesySection institution={institution} code={code} courtesy={courtesy} />
          <MuralSection institution={institution} mural={mural} />
        </>
      )}
      {remove.dialog}
    </div>
  )
}

function CourtesySection({
  institution,
  code,
  courtesy,
}: {
  institution: { id: string; name: string; kind: InstitutionAreaKind }
  code: string | null
  courtesy: VagasRead<InstitutionCourtesyView>
}) {
  const router = useRouter()
  const [notice, setNotice] = useState<Notice>(null)
  const [stopping, setStopping] = useState<InstitutionCourtesyItemView | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  async function act(item: InstitutionCourtesyItemView, action: 'cancelar' | 'parar') {
    setNotice(null)
    setBusy(item.id)
    const result = await areaAction(areaApi(institution.id, 'cortesias', item.id, action), 'POST')
    setBusy(null)
    setStopping(null)
    if (!result.ok) return setNotice({ tone: 'error', text: result.message })
    router.refresh()
  }

  return (
    <AreaSection title={AREA_TEXTS.courtesyTitle} id="cortesia">
      {notice ? <AreaNotice tone={notice.tone}>{notice.text}</AreaNotice> : null}
      {courtesy === null || courtesy === 'unavailable' ? (
        <p className="m-0">{AREA_TEXTS.readFailed}</p>
      ) : (
        <>
          <p className="m-0">
            {courtesyCountSentence({
              payingFamilies: courtesy.payingFamilies,
              countedOn: courtesy.countedOn,
              institutionName: institution.name,
            })}
            {courtesy.slots === 0 ? ` ${AREA_TEXTS.courtesyContinuation}` : null}
          </p>
          <p className="m-0 text-muted-foreground">{COURTESY_COUNT_FOOTNOTE}</p>
          {courtesy.courtesies.length > 0 ? (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {courtesy.courtesies.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[0.8rem] bg-muted px-4 py-3"
                >
                  <span className="min-w-0 break-words">
                    {courtesyItemSentence(item, COURTESY_PAYERS_PER_SLOT)}
                  </span>
                  {item.status === 'indicada' ? (
                    <button
                      type="button"
                      onClick={() => void act(item, 'cancelar')}
                      disabled={busy === item.id}
                      className="sz-btn-quiet sz-btn-sm"
                    >
                      Cancelar a indicação
                    </button>
                  ) : item.status === 'ativa' && item.renews && !item.renewalStopped ? (
                    <button
                      type="button"
                      onClick={() => setStopping(item)}
                      disabled={busy === item.id}
                      className="sz-btn-quiet sz-btn-sm"
                    >
                      Parar a renovação
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
          {courtesy.canIndicate ? (
            <IndicateForm
              institution={institution}
              code={code}
              onDone={(next) => {
                setNotice(next)
                if (next?.tone === 'ok') router.refresh()
              }}
            />
          ) : courtesy.indicateBlocked === 'instituicao-indisponivel' ? (
            <p className="m-0 text-muted-foreground">{AREA_TEXTS.notReceivingPeople}</p>
          ) : courtesy.indicateBlocked === 'sem-codigo' ? (
            <p className="m-0 text-muted-foreground">{AREA_TEXTS.noCode}</p>
          ) : null}
        </>
      )}
      {stopping ? (
        <ConfirmDialog
          open
          onClose={() => setStopping(null)}
          title={`Parar a renovação do plano de cortesia de ${stopping.childName}?`}
          message={`O plano vale até ${dayText(stopping.lastDay)} e não é renovado. Depois disso, a vaga volta e dá para indicar outra família.`}
          confirmText="Parar a renovação"
          cancelText={AREA_TEXTS.back}
          onConfirm={() => act(stopping, 'parar')}
        />
      ) : null}
    </AreaSection>
  )
}

function IndicateForm({
  institution,
  code,
  onDone,
}: {
  institution: { id: string; kind: InstitutionAreaKind }
  code: string | null
  onDone: (notice: Notice) => void
}) {
  const emailId = useId()
  const nameId = useId()
  const [email, setEmail] = useState('')
  const [childName, setChildName] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    const typed = email.trim()
    const result = await areaAction<{ emailSent?: boolean }>(
      areaApi(institution.id, 'cortesias'),
      'POST',
      { email: typed, childName },
    )
    setBusy(false)
    if (!result.ok) return onDone({ tone: 'error', text: result.message })
    setEmail('')
    setChildName('')
    onDone(
      result.data.emailSent === false
        ? {
            tone: 'error',
            text: `Indicação feita, mas o e-mail não saiu. Avise a família para entrar pelo código${code ? ` ${code}` : ''} com o e-mail ${typed}.`,
          }
        : { tone: 'ok', text: `Indicação feita. Mandamos o e-mail para ${typed}.` },
    )
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="flex flex-col gap-3 rounded-[0.8rem] bg-muted p-4"
    >
      <div className="grid gap-3 md:grid-cols-2">
        <label htmlFor={emailId} className="flex flex-col gap-1">
          <span className="sz-label">{AREA_TEXTS.courtesyEmailLabel}</span>
          <input
            id={emailId}
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="min-h-[2.8rem] rounded-[0.6rem] border-2 border-(--input) bg-card px-3"
          />
        </label>
        <label htmlFor={nameId} className="flex flex-col gap-1">
          <span className="sz-label">{AREA_TEXTS.courtesyChildLabel}</span>
          <input
            id={nameId}
            required
            maxLength={60}
            value={childName}
            onChange={(event) => setChildName(event.target.value)}
            className="min-h-[2.8rem] rounded-[0.6rem] border-2 border-(--input) bg-card px-3"
          />
        </label>
      </div>
      <button
        type="submit"
        disabled={busy}
        aria-busy={busy || undefined}
        className="sz-btn self-start"
      >
        {AREA_TEXTS.courtesySubmit}
      </button>
      <p className="m-0 text-muted-foreground">
        {`A família recebe um e-mail com o link do código ${areaKindNoun(institution.kind, 'da')}. Ela entra com este e-mail e faz a inscrição sem pagar. A indicação vale por 30 dias.`}
      </p>
    </form>
  )
}

function MuralSection({
  institution,
  mural,
}: {
  institution: { id: string; name: string; kind: InstitutionAreaKind }
  mural: VagasRead<InstitutionMuralView>
}) {
  const router = useRouter()
  const [notice, setNotice] = useState<Notice>(null)
  const [busy, setBusy] = useState(false)
  const title = `Mural ${areaKindNoun(institution.kind, 'da')}`

  if (institution.kind !== 'clinica')
    return (
      <AreaSection title={title} id="mural">
        <p className="m-0">{AREA_TEXTS.muralProject}</p>
      </AreaSection>
    )

  async function toggle(on: boolean) {
    setNotice(null)
    setBusy(true)
    const result = await areaAction(areaApi(institution.id, 'mural'), 'POST', { on })
    setBusy(false)
    if (!result.ok) return setNotice({ tone: 'error', text: result.message })
    router.refresh()
  }

  if (mural === null || mural === 'unavailable')
    return (
      <AreaSection title={title} id="mural">
        <p className="m-0">{AREA_TEXTS.readFailed}</p>
      </AreaSection>
    )
  const texts = muralAdminTexts({
    kind: mural.kind,
    name: institution.name,
    on: mural.on,
    consents: mural.consents,
  })
  return (
    <AreaSection title={title} id="mural">
      {notice ? <AreaNotice tone={notice.tone}>{notice.text}</AreaNotice> : null}
      <p className="m-0">{texts.status}</p>
      {mural.pendingSync ? (
        <p className="m-0 text-muted-foreground">{MURAL_PENDING_SYNC_MESSAGE}</p>
      ) : null}
      {texts.action && mural.toggleable ? (
        <button
          type="button"
          onClick={() => void toggle(!mural.on)}
          disabled={busy}
          aria-busy={busy || undefined}
          className={mural.on ? 'sz-btn-outline self-start' : 'sz-btn self-start'}
        >
          {texts.action}
        </button>
      ) : null}
    </AreaSection>
  )
}
