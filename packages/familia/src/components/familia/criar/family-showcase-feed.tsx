'use client'

import {
  type FamilyShowcaseCursor,
  FamilyShowcaseViewSchema,
} from '@sistemazero/core/family-membership'
import { DocumentSessionBoundary } from '@sistemazero/member-shell/components/document-session-boundary'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Button } from '@sistemazero/ui/button'
import { type ReactNode, useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { RemixDaFamilia } from '@/components/familia/community/mural-familia'
import { type FamilyShowcaseState, readFamilyShowcase } from '@/lib/family-showcase'
import type { FrameChild } from '@/lib/frame-child'
import { FamilyShowcase } from './family-showcase'

const HREF = '/comunidade/mural?aba=familia'
export function FamilyMuralSessionBoundary() {
  return (
    <DocumentSessionBoundary
      checkUrl="/api/familia/sessao"
      storageKey="sz:familia:session-change"
      copy={{
        title: 'A sua sessão mudou em outra aba',
        text: 'Abra o Mural de novo para conferir os jogos da família na sessão atual.',
        action: 'Abrir o Mural de novo',
        href: HREF,
      }}
    />
  )
}

type Props = {
  initialState: FamilyShowcaseState
  viewerId: string
  sessionId: string
  kidsBase: string | null
  /** Mesa da família, lote 5: as crianças da moldura (a cor da faixa), `?pessoa=`, o remix e o aviso. */
  criancas?: readonly FrameChild[]
  pessoa?: string | null
  remix?: RemixDaFamilia | null
  rodape?: ReactNode
}
export function FamilyShowcaseFeed(props: Props) {
  // A fresh SSR response starts a new lifetime even when its serialized data is unchanged.
  const current = useRef({
    viewerId: props.viewerId,
    sessionId: props.sessionId,
    seed: props.initialState,
    generation: 0,
  })
  if (
    current.current.viewerId !== props.viewerId ||
    current.current.sessionId !== props.sessionId ||
    current.current.seed !== props.initialState
  )
    current.current = {
      viewerId: props.viewerId,
      sessionId: props.sessionId,
      seed: props.initialState,
      generation: current.current.generation + 1,
    }
  const lifetime = current.current
  const isCurrent = useCallback(() => current.current === lifetime, [lifetime])
  return <CurrentFeed key={lifetime.generation} {...props} isCurrent={isCurrent} />
}

function CurrentFeed({
  initialState,
  viewerId,
  sessionId,
  kidsBase,
  criancas,
  pessoa,
  remix,
  rodape,
  isCurrent,
}: Props & { isCurrent(): boolean }) {
  const [state, setState] = useState(initialState)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [closed, setClosed] = useState(false)
  const mounted = useRef(true),
    active = useRef<AbortController | null>(null)
  useLayoutEffect(() => {
    mounted.current = true
    const close = () => {
      active.current?.abort()
      active.current = null
      setClosed(true)
      setState({ kind: 'unavailable' })
      setError(null)
      setLoading(false)
    }
    const storage = (event: StorageEvent) => {
      if (event.key === 'sz:familia:session-change') close()
    }
    window.addEventListener('sz:session-changed', close)
    window.addEventListener('storage', storage)
    return () => {
      mounted.current = false
      active.current?.abort()
      window.removeEventListener('sz:session-changed', close)
      window.removeEventListener('storage', storage)
    }
  }, [])

  async function load(cursor: FamilyShowcaseCursor | null) {
    if (closed || active.current || !mounted.current || !isCurrent()) return
    const controller = new AbortController()
    active.current = controller
    const current = () =>
      mounted.current && isCurrent() && !controller.signal.aborted && active.current === controller
    setLoading(true)
    setError(null)
    try {
      const query = new URLSearchParams({ limit: '48' })
      if (cursor) query.set('after', JSON.stringify(cursor))
      const response = await sessionFetch(`/api/hub/showcase/family?${query}`, {
        cache: 'no-store',
        signal: controller.signal,
        headers: { 'x-sz-viewer': viewerId, 'x-sz-session': sessionId },
      })
      const body: unknown = await response.json()
      if (!current()) return
      if (response.status === 409) {
        const conflict = readFamilyShowcase({ status: response.status, body })
        setState(conflict)
        if (conflict.kind === 'classification') return
        const changed =
          typeof body === 'object' &&
          body !== null &&
          'error' in body &&
          typeof body.error === 'object' &&
          body.error !== null &&
          'code' in body.error &&
          body.error.code === 'FAMILY_SHOWCASE_CHANGED'
        if (changed) setError('A família mudou. Recarregue o Mural para conferir os jogos atuais.')
        else setClosed(true)
        return
      }
      if (response.status === 401 || response.status === 403) {
        setState({ kind: 'unavailable' })
        setClosed(true)
        return
      }
      if (!response.ok) throw new Error('Não consegui carregar agora. Tente de novo.')
      const page = FamilyShowcaseViewSchema.parse(body)
      if (page.nextCursor && page.nextCursor.viewerId !== viewerId)
        throw new Error('Página inválida.')
      if (!current()) return
      setState((previous) => {
        const old = cursor && previous.kind === 'ready' ? previous.view.items : []
        const items = [
          ...new Map([...old, ...page.items].map((item) => [item.playId, item])).values(),
        ]
        return { kind: 'ready', view: { ...page, items } }
      })
    } catch {
      if (current()) setError('Não consegui carregar agora. Tente de novo.')
    } finally {
      if (current()) {
        active.current = null
        setLoading(false)
      }
    }
  }

  if (closed)
    return (
      <p role="status">
        A sua sessão mudou. <a href={HREF}>Abra o Mural de novo.</a>
      </p>
    )
  const cursor = state.kind === 'ready' ? state.view.nextCursor : null
  return (
    <div className="flex flex-col gap-5">
      {state.kind === 'ready' || !error ? (
        <FamilyShowcase
          state={state}
          kidsBase={kidsBase}
          criancas={criancas}
          pessoa={pessoa}
          remix={remix}
          rodape={rodape}
          tentar={false}
        />
      ) : null}
      {error ? (
        <div role="alert">
          <p>{error}</p>
          <Button disabled={loading} onClick={() => void load(cursor)}>
            Tentar novamente
          </Button>
        </div>
      ) : null}
      {state.kind === 'ready' && state.view.hasMore && !error ? (
        <Button
          variant="outline"
          className="min-h-11 self-center"
          disabled={loading}
          onClick={() => void load(cursor)}
        >
          {loading ? 'Carregando...' : 'Carregar mais jogos'}
        </Button>
      ) : null}
      {state.kind === 'unavailable' && !error ? (
        <Button disabled={loading} onClick={() => void load(null)}>
          Tentar novamente
        </Button>
      ) : null}
    </div>
  )
}
