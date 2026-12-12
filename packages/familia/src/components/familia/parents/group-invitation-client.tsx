'use client'

import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { isLiveDeliveryMode, LIVE_DELIVERY_MODE_LABELS } from '@sistemazero/core/live'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { liveRequest } from '@sistemazero/member-shell/lib/live/client'
import {
  PARENT_LEARNERS_PATH,
  PARENT_LIVE_BASE,
  PARENT_NEW_CHILD_HREF,
} from '@sistemazero/member-shell/lib/live/parent-endpoints'
import {
  collectParentLearnerDirectory,
  ParentDirectoryReadError,
} from '@sistemazero/member-shell/lib/parent-learner-directory'
import { studyErrorMessage, studyRequest } from '@sistemazero/member-shell/lib/study-request'
import { Button } from '@sistemazero/ui/button'
import { useEffect, useId, useState } from 'react'
import { occurrenceText } from '@/components/familia/account/subscribe/workshop-purchase-client'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

type Preview = {
  cohortId: string
  title: string
  courseTitle: string | null
  audience: 'adult' | 'kids'
  timeZone: string
  deliveryMode: string
  occurrences: { startsAt: string; endsAt: string }[]
}
type State =
  | { kind: 'loading' }
  | { kind: 'invalid' }
  | { kind: 'ready'; token: string; preview: Preview }
  | { kind: 'accepted'; preview: Preview }

const INVALID =
  'Este convite não vale mais: ele já foi usado, venceu ou foi trocado. Peça um novo link a quem convidou.'

/** O convite do link: o fragmento sem o `#`. */
export function invitationTokenOf(hash: string): string | null {
  let raw: string
  try {
    raw = decodeURIComponent(hash.replace(/^#/, '')).trim()
  } catch {
    return null
  }
  return raw.length >= 70 && raw.length <= 160 ? raw : null
}

/**
 * A família convidada para a turma exclusiva: vê a oficina e os encontros (sem quem comprou),
 * escolhe a PRÓPRIA criança e aceita. Sem pagamento e sem assinatura; quem convidou não vira
 * responsável nem vê a criança. Convite usado, vencido ou trocado mostra a frase e para.
 */
export function GroupInvitationClient({ viewerId }: { viewerId: string }) {
  const id = useId()
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [children, setChildren] = useState<{ id: string; name: string }[] | null>(null)
  const [childrenError, setChildrenError] = useState('')
  const [learnerId, setLearnerId] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const token = invitationTokenOf(window.location.hash)
    if (!token) {
      setState({ kind: 'invalid' })
      return
    }
    liveRequest<Preview>(`${PARENT_LIVE_BASE}/invitations/preview`, { token })
      .then((preview) => {
        // O convite sai da barra depois de conferido: quem olhar a tela não copia o link, e uma
        // falha passageira ainda deixa recarregar.
        window.history.replaceState(null, '', window.location.pathname)
        setState({ kind: 'ready', token, preview })
      })
      .catch(() => setState({ kind: 'invalid' }))
  }, [])

  const adult = state.kind === 'ready' && state.preview.audience === 'adult'
  useEffect(() => {
    if (state.kind !== 'ready' || adult || children) return
    const controller = new AbortController()
    collectParentLearnerDirectory(
      (page) => {
        const query = new URLSearchParams({ limit: String(page.limit) })
        if (page.after) query.set('after', page.after)
        return studyRequest(`${PARENT_LEARNERS_PATH}?${query}`, undefined, 'GET')
      },
      { signal: controller.signal },
    )
      .then((entries) =>
        setChildren(
          entries.map((entry) => ({
            id: parentDirectoryProfileId(entry),
            name: entry.kind === 'legacy_profile' ? entry.profile.name : entry.profile.label,
          })),
        ),
      )
      .catch((cause) => {
        if (!controller.signal.aborted)
          setChildrenError(
            cause instanceof ParentDirectoryReadError ? cause.message : studyErrorMessage(cause),
          )
      })
    return () => controller.abort()
  }, [state.kind, adult, children])

  async function accept(token: string, preview: Preview, chosen: string) {
    setBusy(true)
    setMessage('')
    try {
      await liveRequest(`${PARENT_LIVE_BASE}/invitations/accept`, { token, learnerId: chosen })
      setState({ kind: 'accepted', preview })
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Não foi possível aceitar agora.')
    } finally {
      setBusy(false)
    }
  }

  if (state.kind === 'loading') return <p aria-live="polite">Conferindo o convite…</p>
  if (state.kind === 'invalid')
    return (
      <section className="sz-card flex flex-col items-start gap-3 p-6">
        <p role="alert">{INVALID}</p>
        <Link className="sz-btn sz-btn-outline" href={FAMILIA_ROUTES.oficinasDaFamilia}>
          Ver as oficinas
        </Link>
      </section>
    )
  const { preview } = state
  const details = (
    <div className="flex flex-col gap-1">
      {preview.courseTitle ? (
        <span className="text-muted-foreground text-sm">{preview.courseTitle}</span>
      ) : null}
      <h2 className="sz-h3">{preview.title}</h2>
      {isLiveDeliveryMode(preview.deliveryMode) ? (
        <span className="text-sm">{LIVE_DELIVERY_MODE_LABELS[preview.deliveryMode]}</span>
      ) : null}
      <ul className="flex flex-col gap-1 text-sm">
        {preview.occurrences.map((occurrence) => (
          <li key={occurrence.startsAt}>
            {occurrenceText(occurrence.startsAt, occurrence.endsAt, preview.timeZone)}
          </li>
        ))}
      </ul>
    </div>
  )
  if (state.kind === 'accepted')
    return (
      <section className="sz-card flex flex-col items-start gap-3 p-6">
        {details}
        <p className="font-bold">Pronto, a vaga está confirmada.</p>
        <p className="text-muted-foreground">
          Os encontros aparecem em Minha família, na aba Oficinas. Lá você também decide sobre a
          gravação.
        </p>
        <Link className="sz-btn" href={FAMILIA_ROUTES.oficinasDaFamilia}>
          Ver as oficinas
        </Link>
      </section>
    )
  return (
    <section className="sz-card flex flex-col gap-4 p-6">
      {details}
      <p className="text-muted-foreground text-sm">
        Não há pagamento nem assinatura. Quem convidou não vê os dados da sua família.
      </p>
      {adult ? (
        <Button
          className="self-start"
          disabled={busy}
          onClick={() => void accept(state.token, preview, viewerId)}
        >
          {busy ? 'Aceitando…' : 'Aceitar o convite'}
        </Button>
      ) : childrenError ? (
        <p role="alert">{childrenError}</p>
      ) : !children ? (
        <p aria-live="polite">Buscando as crianças da família…</p>
      ) : children.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p>Cadastre a criança antes de aceitar o convite.</p>
          <Link className="sz-btn sz-btn-outline" href={PARENT_NEW_CHILD_HREF}>
            Cadastrar uma criança
          </Link>
        </div>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (learnerId) void accept(state.token, preview, learnerId)
          }}
        >
          <fieldset className="flex flex-col gap-2" disabled={busy}>
            <legend className="font-bold">Quem vai participar?</legend>
            {children.map((child) => (
              <label key={child.id} className="flex items-center gap-3">
                <input
                  type="radio"
                  name={`${id}-crianca`}
                  className="size-5"
                  checked={learnerId === child.id}
                  onChange={() => setLearnerId(child.id)}
                />
                <span className="font-bold">{child.name}</span>
              </label>
            ))}
          </fieldset>
          <Button type="submit" className="self-start" disabled={busy || !learnerId}>
            {busy ? 'Aceitando…' : 'Aceitar o convite'}
          </Button>
        </form>
      )}
      {message ? (
        <p role="alert" className="font-bold">
          {message}
        </p>
      ) : null}
    </section>
  )
}
