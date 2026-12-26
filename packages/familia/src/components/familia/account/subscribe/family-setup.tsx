'use client'

import { Button } from '@sistemazero/ui/button'
import Link from 'next/link'
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { apiGet, apiSend } from '@/lib/api'
import {
  FamilySubscribeSetupReceiptSchema,
  type FamilySubscribeSetupView,
  FamilySubscribeSetupViewSchema,
} from '@/lib/family-subscribe-setup'

const PATH = '/api/familia/conta/assinatura/familia'
type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; view: FamilySubscribeSetupView }
const message = (error: unknown) =>
  error && typeof error === 'object' && 'code' in error && error.code === 'SESSION_CHANGED'
    ? 'Você trocou de conta. Recarregue a página para continuar.'
    : 'Não conseguimos confirmar a preparação. Confira de novo; a tentativa continua sendo a mesma.'

/**
 * Só organiza um vínculo explícito. Não concede assinatura; a loja requalifica os direitos. Vale
 * para a assinatura do pacote.
 */
export function FamilySubscribeSetup({
  viewerId,
  trial = false,
  children,
}: {
  viewerId: string
  trial?: boolean
  children: ReactNode
}) {
  const epoch = useRef({ viewerId })
  if (epoch.current.viewerId !== viewerId) epoch.current = { viewerId }
  const captured = epoch.current
  const isViewerCurrent = useCallback(() => epoch.current === captured, [captured])
  return (
    <SetupSession
      trial={trial}
      key={viewerId}
      viewerId={viewerId}
      isViewerCurrent={isViewerCurrent}
    >
      {children}
    </SetupSession>
  )
}

function SetupSession({
  viewerId,
  trial = false,
  isViewerCurrent,
  children,
}: {
  viewerId: string
  trial?: boolean
  isViewerCurrent(): boolean
  children: ReactNode
}) {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [busy, setBusy] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const requestId = useRef<string | null>(null),
    pending = useRef(false),
    active = useRef(true),
    sequence = useRef(0)
  const current = useCallback(() => active.current && isViewerCurrent(), [isViewerCurrent])
  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController(),
      seq = ++sequence.current
    void apiGet<unknown>(PATH, { 'x-sz-viewer': viewerId }, { signal: controller.signal })
      .then((body) => {
        const view = FamilySubscribeSetupViewSchema.parse(body)
        if (current() && !controller.signal.aborted && seq === sequence.current)
          setState({ kind: 'ready', view })
      })
      .catch((error) => {
        if (current() && !controller.signal.aborted && seq === sequence.current)
          setState({ kind: 'error', message: message(error) })
      })
    return () => controller.abort()
  }, [viewerId, current])
  async function prepare() {
    if (pending.current || !current()) return
    pending.current = true
    setBusy(true)
    setAttempted(true)
    sequence.current++
    const id = requestId.current ?? crypto.randomUUID()
    requestId.current = id
    try {
      const body = await apiSend<unknown>(
        PATH,
        'POST',
        { requestId: id },
        { 'x-sz-viewer': viewerId },
      )
      const receipt = FamilySubscribeSetupReceiptSchema.parse(body)
      if (receipt.requestId !== id) throw new Error('Recibo de outra tentativa.')
      if (current()) setState({ kind: 'ready', view: { state: 'present' } })
    } catch (error) {
      if (current()) {
        if (
          error &&
          typeof error === 'object' &&
          'code' in error &&
          error.code === 'FAMILY_SETUP_CONFLICT'
        )
          setState({ kind: 'ready', view: { state: 'attention' } })
        else setState({ kind: 'error', message: message(error) })
      }
    } finally {
      if (current()) {
        pending.current = false
        setBusy(false)
      }
    }
  }
  async function check() {
    if (pending.current || !current()) return
    pending.current = true
    setBusy(true)
    const seq = ++sequence.current
    try {
      const body = await apiGet<unknown>(PATH, { 'x-sz-viewer': viewerId })
      const view = FamilySubscribeSetupViewSchema.parse(body)
      if (current() && seq === sequence.current) setState({ kind: 'ready', view })
    } catch (error) {
      if (current()) setState({ kind: 'error', message: message(error) })
    } finally {
      if (current()) {
        pending.current = false
        setBusy(false)
      }
    }
  }
  if (state.kind === 'ready' && state.view.state === 'present') return children
  if (trial && state.kind === 'loading') return null
  return (
    <section className="sz-card flex flex-col gap-4 p-6" aria-live="polite">
      <h2 className="sz-h3">Preparar sua família</h2>
      {state.kind === 'loading' ? (
        <p>Conferindo o vínculo da sua conta…</p>
      ) : state.kind === 'ready' && state.view.state === 'attention' ? (
        <>
          <p>
            Seu vínculo familiar precisa ser conferido antes de continuar. Veja as informações em
            Minha família.
          </p>
          <Link className="sz-btn sz-btn-outline" href="/minha-familia">
            Ver Minha família
          </Link>
        </>
      ) : (
        <>
          {state.kind === 'error' ? (
            <p role="alert">{state.message}</p>
          ) : (
            <p>
              {trial
                ? 'Confirme o vínculo da sua família para consultar as vagas disponíveis no Kids. Essa etapa não cadastra crianças, não inicia um período de teste e não gera cobrança.'
                : 'Antes de comprar, prepare o vínculo da sua família. Isso não assina nem cobra nada, e não cadastra crianças.'}
            </p>
          )}
          {(state.kind === 'ready' && state.view.state === 'absent') || attempted ? (
            <Button
              className="sz-btn self-start max-sm:w-full"
              disabled={busy}
              onClick={() => void prepare()}
            >
              {busy ? 'Conferindo…' : attempted ? 'Conferir preparação' : 'Preparar minha família'}
            </Button>
          ) : null}
          {state.kind === 'error' ? (
            <Button variant="outline" disabled={busy} onClick={() => void check()}>
              Conferir de novo
            </Button>
          ) : null}
        </>
      )}
    </section>
  )
}
