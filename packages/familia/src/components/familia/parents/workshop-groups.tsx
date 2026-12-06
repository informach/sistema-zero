'use client'

import type { LiveGroupHoldView, LiveGroupSlotState } from '@sistemazero/core/live'
import { liveRequest } from '@sistemazero/member-shell/lib/live/client'
import { PARENT_LIVE_BASE } from '@sistemazero/member-shell/lib/live/parent-endpoints'
import { Button } from '@sistemazero/ui/button'
import { useEffect, useState } from 'react'
import { occurrenceText } from '@/components/familia/account/subscribe/workshop-purchase-client'
import { conviteDeOficinaHref } from '@/lib/familia-routes'
import { momentText } from '@/lib/family-subscribe'

type Group = LiveGroupHoldView & { started: boolean; slots: LiveGroupSlotState[] }
type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; groups: Group[] }

const slotLabel = (slot: LiveGroupSlotState) =>
  slot.state === 'accepted'
    ? 'Criança confirmada'
    : slot.state === 'invited'
      ? `Convite enviado, vale até ${momentText(slot.expiresAt)}`
      : 'Lugar livre'

/**
 * As turmas exclusivas que esta conta comprou (proposta Família, Etapa 4, decisão preservada 9):
 * cada lugar com o estado mínimo (livre, convite enviado, criança confirmada), sem o nome nem o
 * perfil de quem aceitou. "Gerar convite" cria um link de uso único (o anterior deixa de valer),
 * mostrado UMA vez para copiar e mandar à família. Antes do primeiro encontro, "Liberar o lugar"
 * derruba o convite ou retira a criança confirmada, sem devolução.
 */
export function WorkshopGroups() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [reload, setReload] = useState(0)
  const [busy, setBusy] = useState<string | null>(null)
  const [links, setLinks] = useState<Record<string, string>>({})
  const [confirming, setConfirming] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  // biome-ignore lint/correctness/useExhaustiveDependencies: Cada ação relê os lugares.
  useEffect(() => {
    const controller = new AbortController()
    liveRequest<{ groups: Group[] }>(
      `${PARENT_LIVE_BASE}/groups`,
      undefined,
      'GET',
      controller.signal,
    )
      .then((view) => setState({ kind: 'ready', groups: view.groups }))
      .catch((cause) => {
        if (!controller.signal.aborted)
          setState({
            kind: 'error',
            message:
              cause instanceof Error ? cause.message : 'Não conseguimos buscar as suas turmas.',
          })
      })
    return () => controller.abort()
  }, [reload])

  async function act(group: Group, slotId: string, action: 'invite' | 'release') {
    setBusy(slotId)
    setMessage('')
    try {
      const path = `${PARENT_LIVE_BASE}/groups/${group.cohortId}/slots/${slotId}/${action}`
      if (action === 'invite') {
        const result = await liveRequest<{ token: string }>(path, {})
        setLinks((current) => ({
          ...current,
          [slotId]: `${window.location.origin}${conviteDeOficinaHref(result.token)}`,
        }))
      } else {
        await liveRequest(path, {})
        setLinks(({ [slotId]: _dropped, ...rest }) => rest)
        setConfirming(null)
      }
      setReload((value) => value + 1)
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Não foi possível agora. Tente de novo.')
    } finally {
      setBusy(null)
    }
  }

  if (state.kind === 'loading') return null
  if (state.kind === 'error')
    return (
      <section className="sz-card flex flex-col items-start gap-3 p-6">
        <p role="alert">{state.message}</p>
        <Button variant="outline" onClick={() => setReload((value) => value + 1)}>
          Tentar de novo
        </Button>
      </section>
    )
  if (!state.groups.length) return null
  return (
    <section aria-labelledby="turmas-do-grupo" className="flex flex-col gap-4">
      <h2 id="turmas-do-grupo" className="sz-h3">
        Turmas do seu grupo
      </h2>
      {message ? (
        <p role="alert" className="font-bold">
          {message}
        </p>
      ) : null}
      {state.groups.map((group) => (
        <article key={group.groupBookingId} className="sz-card flex flex-col gap-4 p-6">
          <div className="flex flex-col gap-1">
            <h3 className="font-bold text-lg">{group.title}</h3>
            <ul className="flex flex-col gap-1 text-sm">
              {group.occurrences.map((occurrence) => (
                <li key={occurrence.occurrenceId}>
                  {occurrenceText(occurrence.startsAt, occurrence.endsAt, group.timeZone)}
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground text-sm">
              {group.started
                ? 'Os encontros começaram: cada lugar fica com a criança que já está nele.'
                : 'Mande um link para cada família. Cada uma entra com a própria conta e escolhe a própria criança.'}
            </p>
          </div>
          <ol className="flex flex-col gap-3">
            {group.slots.map((slot, index) => (
              <li key={slot.slotId} className="flex flex-col gap-2 rounded-xl border p-3">
                <span className="font-bold">
                  Lugar {index + 1}: {slotLabel(slot)}
                </span>
                {links[slot.slotId] ? (
                  <label className="flex flex-col gap-1 text-sm">
                    Link do convite (copie e mande para a família; ele só aparece agora)
                    <input
                      readOnly
                      className="min-h-11 rounded-lg border bg-background p-2"
                      value={links[slot.slotId]}
                      onFocus={(event) => event.currentTarget.select()}
                    />
                  </label>
                ) : null}
                {group.started ? null : (
                  <div className="flex flex-wrap gap-2">
                    {slot.state === 'accepted' ? null : (
                      <Button
                        variant="outline"
                        disabled={busy !== null}
                        onClick={() => void act(group, slot.slotId, 'invite')}
                      >
                        {slot.state === 'invited' ? 'Gerar outro convite' : 'Gerar convite'}
                      </Button>
                    )}
                    {slot.state === 'empty' ? null : confirming === slot.slotId ? (
                      <>
                        <Button
                          disabled={busy !== null}
                          onClick={() => void act(group, slot.slotId, 'release')}
                        >
                          Confirmar: liberar o lugar
                        </Button>
                        <Button variant="outline" onClick={() => setConfirming(null)}>
                          Manter
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        disabled={busy !== null}
                        onClick={() => setConfirming(slot.slotId)}
                      >
                        Liberar o lugar
                      </Button>
                    )}
                  </div>
                )}
                {confirming === slot.slotId && slot.state === 'accepted' ? (
                  <p className="text-muted-foreground text-sm">
                    A criança sai da turma e o valor não é devolvido (a compra é da turma inteira).
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </article>
      ))}
    </section>
  )
}
