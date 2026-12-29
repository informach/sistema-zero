'use client'
import {
  LIVE_HOME_COPY_TERMS_VERSION,
  type LiveCatalogView,
  type LiveCohort,
  type LiveEnrollment,
  type LiveHomeCandidate,
  type LiveHomeCopyProvenance,
} from '@sistemazero/core/live'
import { Button } from '@sistemazero/ui'
import { useState } from 'react'
import { liveDate, liveRequest } from '../../lib/live/client'
import { parentLiveEnrollmentPath } from '../../lib/live/parent-endpoints'

/** O texto que a família aceita (a versão vai junto no pedido: `LIVE_HOME_COPY_TERMS_VERSION`). */
export const LIVE_HOME_COPY_TEXT =
  'Ao confirmar, o Sistema Zero faz uma cópia deste projeto para a oficina. O projeto de casa não muda. Na oficina, a criança continua a partir da cópia, e quem conduz vê só que o projeto começou em casa, sem acesso aos outros projetos dela.'

interface HomeCopyState {
  termsVersion: string
  creations: LiveHomeCandidate[]
  current: LiveHomeCopyProvenance | null
  started: boolean
}

/** As vagas ativas da família em oficinas Kids, já com a criança escolhida. */
export function homeCopyItems(
  catalog: LiveCatalogView,
): { enrollment: LiveEnrollment; cohort: LiveCohort }[] {
  const items: { enrollment: LiveEnrollment; cohort: LiveCohort }[] = []
  for (const enrollment of catalog.enrollments) {
    if (enrollment.status !== 'active' || !enrollment.learnerId) continue
    const cohort = catalog.cohorts.find((item) => item.id === enrollment.cohortId)
    if (cohort?.course?.audience === 'kids') items.push({ enrollment, cohort })
  }
  return items
}

/**
 * Projeto de casa (proposta Família, item 10): a família escolhe um projeto do Estúdio da criança
 * para continuar na oficina e aceita. Quem lê, confere e copia é o Members; a tela só mostra a
 * lista da própria criança, o texto e manda a escolha.
 */
export function LiveHomeCopies({
  catalog,
  cardClassName = 'kids-carta',
}: {
  catalog: LiveCatalogView
  cardClassName?: string
}) {
  const items = homeCopyItems(catalog)
  if (!items.length) return null
  return (
    <section className={`${cardClassName} space-y-3 p-6`} data-live-home-copies>
      <h2 className="sz-display text-2xl">Projeto de casa</h2>
      <p className="text-sm">
        Se a criança já começou um projeto no Estúdio em casa, ela pode continuar com ele na
        oficina.
      </p>
      {items.map(({ enrollment, cohort }) => (
        <HomeCopyCard key={enrollment.id} enrollment={enrollment} cohort={cohort} />
      ))}
    </section>
  )
}

function HomeCopyCard({ enrollment, cohort }: { enrollment: LiveEnrollment; cohort: LiveCohort }) {
  const [state, setState] = useState<HomeCopyState | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const path = parentLiveEnrollmentPath(enrollment.id, 'home-copy')

  async function load() {
    setBusy(true)
    setError(null)
    try {
      setState(await liveRequest<HomeCopyState>(path))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível abrir os projetos agora.')
    } finally {
      setBusy(false)
    }
  }

  async function confirm() {
    if (!selected || !state) return
    setBusy(true)
    setError(null)
    try {
      const current = await liveRequest<LiveHomeCopyProvenance>(path, {
        itemId: selected,
        termsVersion: LIVE_HOME_COPY_TERMS_VERSION,
        accepted: true,
      })
      setState({ ...state, current })
      setSelected(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível trazer o projeto agora.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="space-y-2 rounded-xl border p-4" data-live-home-copy={enrollment.id}>
      <h3 className="font-bold">
        {cohort.title} · {enrollment.learnerName}
      </h3>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {state?.current ? (
        <p className="text-sm" role="status">
          Projeto de casa escolhido: <b>{state.current.name}</b>, em{' '}
          {liveDate(state.current.acceptedAt)}.
        </p>
      ) : null}
      {!state ? (
        <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => void load()}>
          {busy ? 'Abrindo…' : 'Trazer um projeto de casa'}
        </Button>
      ) : state.started ? (
        <p className="text-sm">
          A criança já começou o projeto na oficina. O trabalho dela fica como está.
        </p>
      ) : state.creations.length === 0 ? (
        <p className="text-sm">Ainda não há projeto do Estúdio guardado na conta desta criança.</p>
      ) : (
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Qual projeto ela vai continuar?</legend>
          {state.creations.map((creation) => (
            <label key={creation.itemId} className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="radio"
                name={`home-copy-${enrollment.id}`}
                value={creation.itemId}
                checked={selected === creation.itemId}
                onChange={() => setSelected(creation.itemId)}
              />
              <span>
                {creation.name}{' '}
                <span className="text-muted-foreground">
                  (salvo em {liveDate(creation.updatedAt)})
                </span>
              </span>
            </label>
          ))}
          <p className="text-sm">{LIVE_HOME_COPY_TEXT}</p>
          <Button className="min-h-11" disabled={busy || !selected} onClick={() => void confirm()}>
            {busy ? 'Copiando…' : 'Confirmar e levar para a oficina'}
          </Button>
        </fieldset>
      )}
    </article>
  )
}
