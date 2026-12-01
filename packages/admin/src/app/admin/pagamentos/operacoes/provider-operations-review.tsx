'use client'

import {
  type NotificationReason,
  type ProviderNotificationReviewItem,
  type ProviderOperationsItem,
  type ProviderOperationsPage,
  ProviderOperationsPageSchema,
  type ProviderOperationsQuery,
} from '@sistemazero/core/billing'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { type ApiError, apiGet, apiSend } from '@/lib/api'

const reasons: Record<NotificationReason, string> = {
  SOURCE_MISSING: 'A compra deste aviso ainda não foi localizada.',
  CREATION_NOT_STARTED: 'O envio da cobrança ainda não foi confirmado.',
  SOURCE_CHANGED: 'A compra mudou durante a consulta.',
  PROVIDER_MISMATCH: 'Os dados do banco não correspondem à compra.',
  SOURCE_READ_EXPIRED: 'A consulta ultrapassou o prazo e precisa ser refeita.',
  PROVIDER_EVIDENCE_INVALID: 'O banco ainda não informou todos os dados necessários.',
  REFERENCE_CONFLICT: 'As referências deste aviso precisam ser conferidas.',
  SOURCE_NOT_READY: 'A confirmação ainda não está disponível.',
  EVENT_BUSY: 'Outra conferência da mesma cobrança estava em andamento.',
  LOCAL_FAILURE: 'A última conferência não terminou.',
  PROVIDER_UNAVAILABLE: 'O banco não respondeu à última consulta.',
  SUBSCRIPTION_HANDLER_UNAVAILABLE: 'A conferência desta assinatura precisa da equipe técnica.',
  AMOUNT_MISMATCH: 'O valor informado pelo banco é diferente do valor da compra.',
  REFUND_REQUIRES_REVIEW: 'O banco informou um estorno que ainda precisa ser conferido.',
  TOO_MANY_ENTRIES: 'Este aviso precisa de uma conferência da equipe técnica.',
}
const states: Record<ProviderOperationsItem['state'], string> = {
  EXECUTING: 'Envio iniciado',
  UNKNOWN: 'Resultado não confirmado',
  PENDING: 'Aguardando consulta',
  PROCESSING: 'Consulta em andamento',
  REVIEW: 'Conferência da equipe',
}
const date = (value: string | null) =>
  value
    ? new Date(value).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
    : 'Sem tentativa registrada'
const endpoint = '/api/payments/creation-review'
const pageSize = 20

/** Same operational vocabulary and surfaces as Vendas. Each section keeps independent errors/pagination. */
export function ProviderOperationsReview({ canWrite }: { canWrite: boolean }) {
  return (
    <section className="space-y-4" aria-label="Confirmações do banco">
      <div className="space-y-1">
        <h2 className="font-display text-lg font-semibold tracking-tight">Confirmações do banco</h2>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Acompanhe as respostas das cobranças e os avisos recebidos. Pedir uma nova conferência
          consulta a mesma compra.
        </p>
      </div>
      {!canWrite ? <ReadOnlyNotice /> : null}
      <ReviewSection kind="CREATION" canWrite={canWrite} />
      <ReviewSection kind="NOTIFICATION" canWrite={canWrite} />
    </section>
  )
}

function ReviewSection({
  kind,
  canWrite,
}: {
  kind: ProviderOperationsQuery['kind']
  canWrite: boolean
}) {
  const headingId = useId()
  const [offset, setOffset] = useState(0)
  const [page, setPage] = useState<ProviderOperationsPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const reading = useRef<AbortController | null>(null)
  const action = useRef<AbortController | null>(null)
  const submitting = useRef(false)
  const load = useCallback(() => {
    reading.current?.abort()
    const controller = new AbortController()
    reading.current = controller
    setLoading(true)
    setError('')
    setPage(null)
    const query = new URLSearchParams({ kind, limit: String(pageSize), offset: String(offset) })
    void apiGet<unknown>(`${endpoint}?${query}`, { signal: controller.signal })
      .then((value) => {
        const next = ProviderOperationsPageSchema.parse(value)
        if (
          next.items.some((item) =>
            kind === 'CREATION' ? item.kind === 'NOTIFICATION' : item.kind !== 'NOTIFICATION',
          )
        )
          throw new Error('Invalid review kind')
        if (controller.signal.aborted) return
        if (!next.items.length && offset > 0) {
          const last = Math.min(
            100_000,
            Math.max(0, Math.floor((next.total - 1) / pageSize) * pageSize),
          )
          if (last !== offset) {
            setOffset(last)
            return
          }
        }
        setPage(next)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('As conferências não carregaram. Tente atualizar.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
  }, [kind, offset])
  useEffect(() => {
    load()
    return () => reading.current?.abort()
  }, [load])
  useEffect(() => () => action.current?.abort(), [])

  async function recheck(item: ProviderNotificationReviewItem) {
    if (!canWrite || submitting.current || loading || item.state === 'PROCESSING') return
    submitting.current = true
    const controller = new AbortController()
    action.current = controller
    setPending(item.id)
    setNotice('')
    try {
      await apiSend(
        `${endpoint}/notifications/${item.id}/recheck`,
        'POST',
        {
          expectedVersion: item.requestedVersion,
          requestId: crypto.randomUUID(),
        },
        { signal: controller.signal },
      )
      if (!controller.signal.aborted)
        setNotice('Nova conferência solicitada. O resultado aparece depois da consulta ao banco.')
    } catch (failure) {
      if (!controller.signal.aborted)
        setNotice(
          (failure as ApiError).status === 409
            ? 'Este aviso mudou. A lista foi atualizada para você conferir a situação atual.'
            : 'Não foi possível confirmar o pedido. Confira a lista atualizada antes de tentar novamente.',
        )
    } finally {
      submitting.current = false
      if (!controller.signal.aborted) {
        setPending(null)
        load()
      }
    }
  }

  const notifications = kind === 'NOTIFICATION'
  return (
    <Card role="region" aria-labelledby={headingId} aria-busy={loading} className="overflow-hidden">
      <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <h3 id={headingId} className="font-display font-semibold">
            {notifications
              ? 'Avisos recebidos do banco'
              : 'Compras aguardando confirmação do envio'}
          </h3>
          <p className="max-w-3xl text-sm text-muted-foreground">
            {notifications
              ? 'Avisos guardados que ainda precisam terminar de ser conferidos.'
              : 'O envio foi iniciado, mas a resposta ainda não confirmou o resultado. A execução original fica preservada.'}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={load}
          disabled={loading || pending !== null}
          aria-label={
            notifications
              ? 'Atualizar avisos recebidos'
              : 'Atualizar compras aguardando confirmação'
          }
        >
          {loading ? <Spinner /> : null} Atualizar
        </Button>
      </CardHeader>
      <CardContent>
        {notice ? (
          <p role="status" className="mb-4 rounded-lg bg-muted p-3 text-sm">
            {notice}
          </p>
        ) : null}
        {loading ? (
          <p role="status" className="py-5 text-sm text-muted-foreground">
            Carregando conferências...
          </p>
        ) : error ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive"
          >
            {error}
          </p>
        ) : page?.items.length === 0 ? (
          <p className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
            {notifications
              ? 'Nenhum aviso pendente de conferência.'
              : 'Nenhuma compra com resposta de envio pendente.'}
          </p>
        ) : page ? (
          <Table className="block md:table" role="table">
            <caption className="sr-only">
              {notifications
                ? 'Avisos pendentes recebidos do banco'
                : 'Execuções de compra com resultado ainda não confirmado'}
            </caption>
            <TableHeader className="hidden md:table-header-group" role="rowgroup">
              <TableRow role="row">
                <TableHead scope="col">{notifications ? 'Aviso' : 'Compra'}</TableHead>
                <TableHead scope="col">Situação</TableHead>
                <TableHead scope="col">
                  {notifications ? 'Última consulta' : 'Execução e consultas'}
                </TableHead>
                {notifications ? (
                  <TableHead scope="col" className="text-right">
                    Conferência
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody className="block md:table-row-group" role="rowgroup">
              {page.items.map((item) => (
                <TableRow
                  key={`${item.kind}:${item.id}`}
                  className="block space-y-4 py-4 md:table-row md:space-y-0 md:py-0"
                  role="row"
                >
                  <TableCell
                    className="block px-0 py-0 align-top md:table-cell md:min-w-48 md:px-3 md:py-3"
                    role="cell"
                  >
                    <span className="block text-sm font-medium">
                      {item.kind === 'NOTIFICATION'
                        ? 'Aviso recebido'
                        : item.kind === 'SUBSCRIPTION'
                          ? 'Assinatura'
                          : 'Compra avulsa'}
                    </span>
                    <code className="mt-1 block max-w-64 break-all text-xs text-muted-foreground">
                      {item.id}
                    </code>
                    <span className="mt-2 block text-xs text-muted-foreground">
                      {item.provider}
                      {item.kind !== 'NOTIFICATION' ? ` · ${item.consumerId}` : ''}
                    </span>
                  </TableCell>
                  <TableCell
                    className="block px-0 py-0 align-top md:table-cell md:min-w-56 md:px-3 md:py-3"
                    role="cell"
                  >
                    <Badge variant={item.state === 'REVIEW' ? 'warning' : 'muted'}>
                      {states[item.state]}
                    </Badge>
                    {item.kind === 'NOTIFICATION' && item.lastReason ? (
                      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                        {reasons[item.lastReason]}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell
                    className="block px-0 py-0 align-top text-xs text-muted-foreground md:table-cell md:min-w-60 md:px-3 md:py-3"
                    role="cell"
                  >
                    {item.kind === 'NOTIFICATION' ? (
                      <div className="space-y-2">
                        <p>
                          Última tentativa:{' '}
                          <span className="text-foreground">{date(item.lastAttemptAt)}</span>
                        </p>
                        <p>Último aviso do banco: {date(item.lastReceivedAt)}</p>
                        {item.state === 'PENDING' && item.nextAttemptAt ? (
                          <p>Próxima tentativa: {date(item.nextAttemptAt)}</p>
                        ) : null}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p>
                          Iniciada em{' '}
                          <span className="text-foreground">{date(item.startedAt)}</span>
                        </p>
                        <p>Última tentativa: {date(item.lastReadAttemptAt)}</p>
                        <details>
                          <summary className="cursor-pointer rounded-sm focus-visible:outline-2">
                            Referência da execução
                          </summary>
                          <code className="mt-2 block max-w-64 break-all">{item.executionId}</code>
                          {item.externalId ? (
                            <p className="mt-2">
                              Referência no banco:{' '}
                              <code className="break-all">{item.externalId}</code>
                            </p>
                          ) : null}
                        </details>
                      </div>
                    )}
                  </TableCell>
                  {item.kind === 'NOTIFICATION' ? (
                    <TableCell
                      className="block px-0 py-0 align-top md:table-cell md:px-3 md:py-3 md:text-right"
                      role="cell"
                    >
                      <Button
                        size="sm"
                        className="w-full md:w-auto"
                        variant="outline"
                        onClick={() => recheck(item)}
                        disabled={!canWrite || pending !== null || item.state === 'PROCESSING'}
                        aria-label={`Pedir nova conferência do aviso ${item.id}`}
                      >
                        {pending === item.id ? <Spinner /> : null}
                        {pending === item.id ? 'Solicitando...' : 'Conferir novamente'}
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
      </CardContent>
      {page ? (
        <CardFooter className="flex-col items-start justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>
            {page.total === 0
              ? 'Nenhum registro pendente.'
              : `${page.offset + 1} a ${page.offset + page.items.length} de ${page.total} registros`}
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={loading || pending !== null || offset === 0}
              onClick={() => {
                if (!submitting.current) setOffset(Math.max(0, offset - pageSize))
              }}
              aria-label={`Página anterior de ${notifications ? 'avisos' : 'compras'}`}
            >
              Anterior
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={
                loading ||
                pending !== null ||
                offset + pageSize >= page.total ||
                offset + pageSize > 100_000
              }
              onClick={() => {
                if (!submitting.current) setOffset(offset + pageSize)
              }}
              aria-label={`Próxima página de ${notifications ? 'avisos' : 'compras'}`}
            >
              Próxima
            </Button>
          </div>
        </CardFooter>
      ) : null}
    </Card>
  )
}
