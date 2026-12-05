'use client'

import type {
  FamilyRiderReviewItem,
  FamilyRiderReviewList,
  FamilyRiderReviewOutcome,
  RecurringAmountReviewDetail,
  RecurringAmountReviewItem,
  RecurringAmountReviewList,
} from '@sistemazero/core/commerce/family-order'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Textarea } from '@sistemazero/ui/textarea'
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState } from '@/components/admin/empty-state'
import { PaymentsTabs } from '@/components/admin/payments-tabs'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { formatCents } from '@/lib/format'

const BASE = '/api/payments/mensalidade-familia'
const NOTE_MIN = 10
const date = (value: string | null) =>
  value ? new Date(value).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—'
const message = (error: unknown, fallback: string) =>
  (error as Partial<ApiError> | null)?.message || fallback
const riderStates: Record<FamilyRiderReviewOutcome['state'], string> = {
  joining: 'vai entrar na mensalidade (o funil segue pedindo)',
  active: 'está na mensalidade',
  leaving: 'vai sair da mensalidade (o funil segue pedindo)',
  ended: 'não renova mais (o período pago continua)',
  review: 'voltou para a conferência',
}

type Load<T> = { data: T | null; error: string; loading: boolean }

function useQueue<T>(path: string) {
  const [state, setState] = useState<Load<T>>({ data: null, error: '', loading: true })
  const ref = useRef<AbortController | null>(null)
  const load = useCallback(() => {
    ref.current?.abort()
    const controller = new AbortController()
    ref.current = controller
    setState({ data: null, error: '', loading: true })
    void apiGet<T>(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ data, error: '', loading: false })
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setState({
            data: null,
            error: message(error, 'A lista não carregou. Tente de novo.'),
            loading: false,
          })
      })
  }, [path])
  useEffect(() => {
    load()
    return () => ref.current?.abort()
  }, [load])
  return { ...state, load }
}

/**
 * A mensalidade da família em conferência (proposta Família). Duas filas: o valor que a Efí não
 * confirmou sozinha (Payments) e a criança extra que ficou em conferência (funil). Fechar no
 * Payments primeiro: a extra conferida de novo lê o desfecho pela mesma chave.
 */
export function MonthlyReviewClient({ canWrite }: { canWrite: boolean }) {
  const amounts = useQueue<RecurringAmountReviewList>(`${BASE}/payments`)
  const riders = useQueue<FamilyRiderReviewList>(`${BASE}/extras`)
  const openKeys = new Set((amounts.data?.items ?? []).map((item) => item.key))
  const reloadAll = () => {
    amounts.load()
    riders.load()
  }
  return (
    <div className="space-y-6">
      <AdminHeader
        title="Mensalidade da família"
        description="Mudanças de valor da assinatura da família e crianças extras que a equipe precisa conferir."
      />
      <PaymentsTabs />
      {!canWrite && <ReadOnlyNotice />}
      <Card className="space-y-5 p-5 md:p-6" aria-busy={amounts.loading}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold">Valor da mensalidade na Efí</h2>
            <p className="max-w-3xl text-sm text-muted-foreground">
              A mudança de valor não se confirmou sozinha (cobrança no meio ou valor desconhecido).
              Leia a Efí agora e feche com o valor que ela cobra. Fechar só registra: nada é cobrado
              nem alterado na Efí.
            </p>
          </div>
          <Button variant="outline" disabled={amounts.loading} onClick={amounts.load}>
            Atualizar
          </Button>
        </div>
        <QueueBody
          state={amounts}
          empty="Nenhuma mensalidade em revisão."
          render={(items: RecurringAmountReviewList) =>
            items.items.map((item) => (
              <AmountItem
                key={`${item.subscriptionId}:${item.key}`}
                item={item}
                canWrite={canWrite}
                onDone={reloadAll}
              />
            ))
          }
        />
      </Card>
      <Card className="space-y-5 p-5 md:p-6" aria-busy={riders.loading}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold">Crianças extras em conferência</h2>
            <p className="max-w-3xl text-sm text-muted-foreground">
              Enquanto uma extra está aqui, nenhuma outra extra da mesma assinatura muda o valor e a
              família não consegue retirá-la. Conferir de novo pede ao Payments a mesma mudança,
              pela mesma chave.
            </p>
          </div>
          <Button variant="outline" disabled={riders.loading} onClick={riders.load}>
            Atualizar
          </Button>
        </div>
        <QueueBody
          state={riders}
          empty="Nenhuma criança extra em conferência."
          render={(items: FamilyRiderReviewList) =>
            items.items.map((item) => (
              <RiderItem
                key={`${item.orderId}:${item.componentId}`}
                item={item}
                canWrite={canWrite}
                inPayments={openKeys.has(item.key)}
                onDone={reloadAll}
              />
            ))
          }
        />
      </Card>
    </div>
  )
}

function QueueBody<T extends { items: readonly unknown[] }>({
  state,
  empty,
  render,
}: {
  state: Load<T>
  empty: string
  render: (data: T) => ReactNode
}) {
  if (state.loading)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Carregando…
      </p>
    )
  if (state.error)
    return <EmptyState title="A lista não carregou" description={state.error} zappy="thinking" />
  if (!state.data?.items.length) return <EmptyState title={empty} zappy="celebrating" />
  return <ul className="space-y-4">{render(state.data)}</ul>
}

function useAction() {
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  const ref = useRef<AbortController | null>(null)
  useEffect(() => () => ref.current?.abort(), [])
  async function run<T>(work: (signal: AbortSignal) => Promise<T>, fallback: string) {
    if (ref.current) return null
    const controller = new AbortController()
    ref.current = controller
    setPending(true)
    setNotice('')
    try {
      return await work(controller.signal)
    } catch (error) {
      if (!controller.signal.aborted) setNotice(message(error, fallback))
      return null
    } finally {
      if (ref.current === controller) ref.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }
  return { pending, notice, setNotice, run }
}

function NoteField({
  id,
  value,
  onChange,
  disabled,
  label,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  disabled: boolean
  label: string
}) {
  return (
    <label className="grid gap-1 text-sm" htmlFor={id}>
      {label}
      <Textarea
        id={id}
        value={value}
        maxLength={500}
        rows={2}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
      <span className="text-xs text-muted-foreground">
        De {NOTE_MIN} a 500 caracteres. Fica registrada com a sua conta.
      </span>
    </label>
  )
}

function AmountItem({
  item,
  canWrite,
  onDone,
}: {
  item: RecurringAmountReviewItem
  canWrite: boolean
  onDone: () => void
}) {
  const noteId = useId()
  const [detail, setDetail] = useState<RecurringAmountReviewDetail | null>(null)
  const [note, setNote] = useState('')
  const action = useAction()
  const noteReady = note.trim().length >= NOTE_MIN
  async function read() {
    const next = await action.run(
      (signal) =>
        apiGet<RecurringAmountReviewDetail>(
          `${BASE}/payments/${encodeURIComponent(item.subscriptionId)}`,
          { signal },
        ),
      'Não foi possível ler a Efí agora. Tente de novo.',
    )
    if (next) setDetail(next)
  }
  async function resolve(resolution: 'new_amount' | 'previous_amount') {
    if (!canWrite || !noteReady) return
    const done = await action.run(
      (signal) =>
        apiSend<RecurringAmountReviewDetail>(
          `${BASE}/payments/${encodeURIComponent(item.subscriptionId)}/resolve`,
          'POST',
          { consumerId: item.consumerId, key: item.key, resolution, note: note.trim() },
          { signal },
        ),
      'A revisão não foi fechada. Leia a Efí de novo antes de tentar.',
    )
    if (done) onDone()
  }
  const provider = detail?.provider
  return (
    <li className="space-y-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-medium">
          {formatCents(item.fromCents)} → {formatCents(item.toCents)}
          <span className="ml-2 text-sm text-muted-foreground">
            hoje registrado: {formatCents(item.currentCents)}
          </span>
        </p>
        <p className="text-sm text-muted-foreground">
          {item.customerEmail ?? 'sem e-mail'} · assinatura {item.subscriptionStatus}
        </p>
      </div>
      <dl className="grid gap-1 text-sm sm:grid-cols-2">
        <div>
          <dt className="inline text-muted-foreground">Item na fatura: </dt>
          <dd className="inline">{item.itemName}</dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">Em revisão desde: </dt>
          <dd className="inline">{date(item.reviewedAt ?? item.requestedAt)}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="inline text-muted-foreground">Motivo: </dt>
          <dd className="inline">{item.note ?? '—'}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="inline text-muted-foreground">Chave: </dt>
          <dd className="inline break-all font-mono text-xs">{item.key}</dd>
        </div>
      </dl>
      <Button variant="outline" size="sm" disabled={action.pending} onClick={() => void read()}>
        Ler a Efí agora
      </Button>
      {detail && (
        <div className="space-y-3 rounded-lg bg-muted/40 p-3 text-sm">
          {provider ? (
            <>
              <p>
                A Efí cobra{' '}
                <strong>
                  {provider.amountCents === null
                    ? 'valor desconhecido'
                    : formatCents(provider.amountCents)}
                </strong>{' '}
                · próxima cobrança {provider.nextExecution ?? '—'} · situação {provider.status}
              </p>
              {provider.newCharges.length > 0 && (
                <p>
                  Cobranças novas desde o pedido:{' '}
                  {provider.newCharges
                    .map(
                      (charge) =>
                        `${charge.chargeId} (${charge.status}, ${date(charge.createdAt)})`,
                    )
                    .join('; ')}
                  . Confira com qual valor cada uma saiu.
                </p>
              )}
            </>
          ) : (
            <p role="alert">A Efí não respondeu. Nenhuma resolução pode ser fechada agora.</p>
          )}
          {canWrite && (detail.canConfirm || detail.canRestore) && (
            <>
              <NoteField
                id={noteId}
                value={note}
                onChange={setNote}
                disabled={action.pending}
                label="O que você conferiu"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={action.pending || !noteReady || !detail.canConfirm}
                  onClick={() => void resolve('new_amount')}
                >
                  Fica o valor novo ({formatCents(item.toCents)})
                </Button>
                <Button
                  variant="outline"
                  disabled={action.pending || !noteReady || !detail.canRestore}
                  onClick={() => void resolve('previous_amount')}
                >
                  Fica o valor anterior ({formatCents(item.fromCents)})
                </Button>
              </div>
            </>
          )}
          {provider && !detail.canConfirm && !detail.canRestore && (
            <p>
              A Efí não cobra nem o valor novo nem o anterior. Acerte o valor na Efí e leia de novo.
            </p>
          )}
        </div>
      )}
      {action.notice && (
        <p role="alert" className="text-sm text-destructive">
          {action.notice}
        </p>
      )}
    </li>
  )
}

function RiderItem({
  item,
  canWrite,
  inPayments,
  onDone,
}: {
  item: FamilyRiderReviewItem
  canWrite: boolean
  inPayments: boolean
  onDone: () => void
}) {
  const noteId = useId()
  const [note, setNote] = useState('')
  const [ending, setEnding] = useState(false)
  const action = useAction()
  const ref = { orderId: item.orderId, componentId: item.componentId, key: item.key }
  async function act(path: 'retry' | 'end', body: Record<string, string>) {
    const outcome = await action.run(
      (signal) =>
        apiSend<FamilyRiderReviewOutcome>(`${BASE}/extras/${path}`, 'POST', body, { signal }),
      'A ação não foi confirmada. A lista será atualizada.',
    )
    if (outcome) {
      action.setNotice(`A criança extra ${riderStates[outcome.state]}.`)
      onDone()
    }
  }
  const join = item.direction === 'join'
  return (
    <li className="space-y-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-medium">
          {join ? 'Entrando na mensalidade' : 'Saindo da mensalidade'} ·{' '}
          {formatCents(item.monthlyCents)} por mês
        </p>
        <p className="text-sm text-muted-foreground">Desde {date(item.updatedAt)}</p>
      </div>
      <dl className="grid gap-1 text-sm">
        <div>
          <dt className="inline text-muted-foreground">Motivo: </dt>
          <dd className="inline">{item.note ?? '—'}</dd>
        </div>
        {item.leaveRequestedAt && (
          <div>
            <dt className="inline text-muted-foreground">A família pediu a retirada em: </dt>
            <dd className="inline">{date(item.leaveRequestedAt)}</dd>
          </div>
        )}
        <div>
          <dt className="inline text-muted-foreground">Família · pedido: </dt>
          <dd className="inline break-all font-mono text-xs">
            {item.familyId} · {item.orderId}
          </dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">Chave: </dt>
          <dd className="inline break-all font-mono text-xs">{item.key}</dd>
        </div>
      </dl>
      {inPayments && (
        <p className="rounded-lg bg-warning-tint px-3 py-2 text-sm text-warning">
          Esta mudança também está na revisão da Efí acima. Feche lá primeiro; depois confira de
          novo aqui.
        </p>
      )}
      {canWrite && (
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={action.pending || inPayments || !item.subscriptionId}
            onClick={() => void act('retry', ref)}
          >
            Conferir de novo
          </Button>
          {join && !ending && (
            <Button variant="outline" disabled={action.pending} onClick={() => setEnding(true)}>
              Encerrar a extra
            </Button>
          )}
        </div>
      )}
      {canWrite && join && ending && (
        <div className="space-y-2 rounded-lg bg-muted/40 p-3">
          <p className="text-sm">
            A extra não entra na mensalidade e não renova; o período pago continua. Use só quando a
            Efí não cobra a extra.
          </p>
          <NoteField
            id={noteId}
            value={note}
            onChange={setNote}
            disabled={action.pending}
            label="O que você conferiu"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="destructive"
              disabled={action.pending || note.trim().length < NOTE_MIN}
              onClick={() => void act('end', { ...ref, note: note.trim() })}
            >
              Confirmar o encerramento
            </Button>
            <Button variant="ghost" disabled={action.pending} onClick={() => setEnding(false)}>
              Voltar
            </Button>
          </div>
        </div>
      )}
      {action.notice && (
        <p role="status" className="text-sm">
          {action.notice}
        </p>
      )}
    </li>
  )
}
