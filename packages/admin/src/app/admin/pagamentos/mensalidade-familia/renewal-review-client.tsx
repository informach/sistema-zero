'use client'

import {
  type FamilyRenewalInspection,
  FamilyRenewalInspectionSchema,
  FamilyRenewalRetryReceiptSchema,
  type FamilyRenewalReviewItem,
  FamilyRenewalReviewPageSchema,
  type InspectFamilyRenewalSchema,
  type RetryFamilyRenewalSchema,
} from '@sistemazero/core/commerce/family-renewal-review'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { z } from 'zod'
import { AdminStepUpPanel } from '@/components/admin/session-step-up-panel'
import { useAdminDocumentOperation } from '@/lib/use-admin-document-operation'

const BASE = '/api/payments/mensalidade-familia/renovacoes'
const ACTION_BUTTON_CLASS = 'h-auto min-h-11 max-w-full whitespace-normal py-2'
const date = (value: string) =>
  new Date(value).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
type Cursor = z.output<typeof FamilyRenewalReviewPageSchema>['nextCursor']
const issueLabels: Record<NonNullable<FamilyRenewalReviewItem['issue']>, string> = {
  contract_refused: 'O contrato precisa de conferência.',
  cancellation_pending: 'O cancelamento ainda aguarda confirmação.',
  cancellation_unavailable: 'A confirmação financeira não estava disponível.',
  contacts_unavailable: 'Não foi possível conferir os contatos para o aviso.',
  recipient_missing: 'Um destinatário do aviso precisa de regularização.',
  delivery_failed: 'Um aviso ainda não foi entregue.',
  unclassified: 'O processamento precisa de conferência.',
}

export function FamilyRenewalReviewClient({
  documentSessionId,
  canRetry,
}: {
  documentSessionId: string
  canRetry: boolean
}) {
  const [closed, setClosed] = useState(false),
    [loading, setLoading] = useState(true),
    [page, setPage] = useState<z.output<typeof FamilyRenewalReviewPageSchema> | null>(null),
    [message, setMessage] = useState(''),
    [selected, setSelected] = useState<FamilyRenewalReviewItem | null>(null),
    [cursor, setCursor] = useState<Cursor>(null),
    [previous, setPrevious] = useState<Cursor[]>([])
  const close = useCallback(() => setClosed(true), [])
  const run = useAdminDocumentOperation(documentSessionId, close)
  const load = useCallback(() => {
    if (closed) return
    setLoading(true)
    setMessage('')
    setPage(null)
    setSelected(null)
    void run(BASE, { cursor, limit: 25 }, FamilyRenewalReviewPageSchema).then((result) => {
      if (!result) return
      if (result.state === 'ready') setPage(result.data)
      else setMessage(result.message)
      setLoading(false)
    })
  }, [run, cursor, closed])
  useEffect(() => load(), [load])
  if (closed)
    return (
      <Card className="p-5">
        <p role="alert">A sessão mudou. Reabra esta página para continuar a conferência.</p>
      </Card>
    )
  return (
    <Card className="space-y-4 p-5 md:p-6" aria-busy={loading}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold">Pedidos de encerramento da renovação</h2>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Pedidos que precisam de conferência ou aguardam processamento há pelo menos 30 minutos.
            A retomada preserva a escolha original do cliente e o período já pago.
          </p>
        </div>
        <Button className={ACTION_BUTTON_CLASS} variant="outline" disabled={loading} onClick={load}>
          Atualizar pedidos
        </Button>
      </div>
      {loading && <p role="status">Carregando pedidos…</p>}
      {message && <p role="alert">{message}</p>}
      {page?.items.length === 0 && <p>Nenhum pedido precisa de conferência.</p>}
      {page && page.items.length > 0 && (
        <ul className="space-y-3">
          {page.items.map((item) => (
            <li key={item.operationId} className="space-y-2 rounded-xl border p-4">
              <p className="font-medium">Solicitado em {date(item.requestedAt)}</p>
              <p className="text-sm">
                {item.issue ? issueLabels[item.issue] : 'Aguardando processamento.'}
              </p>
              <a
                className="inline-block text-sm underline"
                href={`/admin/familias/${item.familyId}`}
              >
                Abrir família
              </a>
              <div>
                <Button
                  className={ACTION_BUTTON_CLASS}
                  variant="outline"
                  aria-label={`Conferir pedido de ${date(item.requestedAt)}`}
                  onClick={() => setSelected(item)}
                >
                  Conferir pedido
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        {previous.length > 0 && (
          <Button
            className={ACTION_BUTTON_CLASS}
            variant="outline"
            disabled={loading}
            onClick={() => {
              setCursor(previous.at(-1) ?? null)
              setPrevious((values) => values.slice(0, -1))
            }}
          >
            Pedidos anteriores
          </Button>
        )}
        {page?.nextCursor && (
          <Button
            className={ACTION_BUTTON_CLASS}
            variant="outline"
            disabled={loading}
            onClick={() => {
              setPrevious((values) => [...values, cursor])
              setCursor(page.nextCursor)
            }}
          >
            Próximos pedidos
          </Button>
        )}
      </div>
      {selected && (
        <RenewalInspection
          key={`${documentSessionId}:${selected.operationId}`}
          item={selected}
          documentSessionId={documentSessionId}
          canRetry={canRetry}
          onSessionChange={close}
        />
      )}
    </Card>
  )
}

function RenewalInspection({
  item,
  documentSessionId,
  canRetry,
  onSessionChange,
}: {
  item: FamilyRenewalReviewItem
  documentSessionId: string
  canRetry: boolean
  onSessionChange: () => void
}) {
  const [inspection, setInspection] = useState<FamilyRenewalInspection | null>(null),
    [busy, setBusy] = useState(false),
    [confirmed, setConfirmed] = useState(false),
    [message, setMessage] = useState(''),
    [stepUp, setStepUp] = useState(false),
    [accepted, setAccepted] = useState(false),
    [expired, setExpired] = useState(false)
  const inspectAttempt = useRef<z.output<typeof InspectFamilyRenewalSchema> | null>(null),
    retryAttempt = useRef<z.output<typeof RetryFamilyRenewalSchema> | null>(null),
    inFlight = useRef(false),
    id = useId()
  const run = useAdminDocumentOperation(documentSessionId, onSessionChange)
  useEffect(() => {
    if (!inspection) return
    const remaining = Date.parse(inspection.expiresAt) - Date.now()
    setExpired(remaining <= 0)
    const timer = setTimeout(() => setExpired(true), Math.max(0, remaining))
    return () => clearTimeout(timer)
  }, [inspection])
  async function act(kind: 'inspect' | 'retry') {
    if (inFlight.current || accepted) return
    if (
      kind === 'retry' &&
      (!inspection || !canRetry || !confirmed || !inspection.canRetry || expired)
    )
      return
    inFlight.current = true
    setBusy(true)
    setMessage('')
    let result: Awaited<ReturnType<typeof run>> = null
    if (kind === 'inspect') {
      inspectAttempt.current ??= { operationId: item.operationId, requestId: crypto.randomUUID() }
      setInspection(null)
      setExpired(false)
      setConfirmed(false)
      retryAttempt.current = null
      const response = await run(
        `${BASE}/conferir`,
        inspectAttempt.current,
        FamilyRenewalInspectionSchema,
      )
      if (response?.state === 'ready') {
        if (
          response.data.inspectionId !== inspectAttempt.current.requestId ||
          response.data.snapshot.operationId !== item.operationId
        ) {
          setMessage('A conferência não corresponde ao pedido. Confira novamente.')
        } else {
          setInspection(response.data)
          inspectAttempt.current = null
        }
      }
      result = response
    } else if (inspection) {
      retryAttempt.current ??= {
        operationId: item.operationId,
        inspectionId: inspection.inspectionId,
        inspectionHash: inspection.inspectionHash,
        requestId: crypto.randomUUID(),
        confirmed: true,
      }
      const response = await run(
        `${BASE}/retomar`,
        retryAttempt.current,
        FamilyRenewalRetryReceiptSchema,
      )
      if (response?.state === 'ready') {
        if (
          response.data.operationId !== item.operationId ||
          response.data.inspectionId !== inspection.inspectionId ||
          response.data.requestId !== retryAttempt.current.requestId
        )
          setMessage('O recibo não corresponde à retomada. Repita a mesma confirmação.')
        else {
          setAccepted(true)
          setConfirmed(false)
          setMessage(
            'Retomada registrada. Atualize a lista para acompanhar o processamento e os avisos.',
          )
        }
      }
      result = response
    }
    if (result?.state === 'error') {
      setMessage(result.message)
      if (result.code === 'PARENT_REAUTH_REQUIRED') {
        setStepUp(true)
        setConfirmed(false)
      }
      if (result.code === 'FAMILY_ORDER_CONFLICT') {
        setInspection(null)
        setConfirmed(false)
        inspectAttempt.current = null
        retryAttempt.current = null
      }
    }
    inFlight.current = false
    if (result) setBusy(false)
  }
  return (
    <section className="space-y-3 rounded-xl border p-4" aria-label="Conferência do pedido">
      <h3 className="font-semibold">
        Conferência do pedido solicitado em {date(item.requestedAt)}
      </h3>
      <Button
        className={ACTION_BUTTON_CLASS}
        variant="outline"
        disabled={busy || accepted}
        onClick={() => void act('inspect')}
      >
        {inspection ? 'Conferir novamente' : 'Ler conferência atual'}
      </Button>
      {inspection && (
        <div className="space-y-2 text-sm">
          <p>
            Conferido em {date(inspection.checkedAt)}. Válido até {date(inspection.expiresAt)}.
          </p>
          <p>
            {inspection.contract === 'matched'
              ? 'O contrato corresponde ao pedido original.'
              : 'O contrato mudou e precisa de regularização antes da retomada.'}
          </p>
          {inspection.snapshot.workerActive && (
            <p>Um processamento está em andamento. Aguarde e confira novamente.</p>
          )}
          {expired && !accepted && <p role="status">A conferência venceu. Confira novamente.</p>}
          {canRetry && inspection.canRetry && !accepted && (
            <>
              <label className="flex items-start gap-3" htmlFor={id}>
                <input
                  id={id}
                  type="checkbox"
                  className="mt-1 size-5 shrink-0"
                  checked={confirmed}
                  disabled={busy || expired}
                  onChange={(event) => setConfirmed(event.target.checked)}
                />
                <span>
                  Conferi este pedido e confirmo a retomada da intenção original, sem alterar
                  contrato, autoria ou período pago.
                </span>
              </label>
              <Button
                className={ACTION_BUTTON_CLASS}
                disabled={busy || !confirmed || expired}
                onClick={() => void act('retry')}
              >
                Confirmar retomada do pedido original
              </Button>
            </>
          )}
          {!canRetry && <p>A administração pode retomar o processamento após a conferência.</p>}
        </div>
      )}
      {message && <p role="status">{message}</p>}
      {stepUp && (
        <AdminStepUpPanel
          documentSessionId={documentSessionId}
          onDone={() => setStepUp(false)}
          onConfirmed={() => {
            setStepUp(false)
            setConfirmed(false)
            setMessage('Identidade confirmada. Confira o pedido e tente a ação novamente.')
          }}
        />
      )}
    </section>
  )
}
