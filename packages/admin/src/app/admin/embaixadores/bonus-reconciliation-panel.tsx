'use client'

import {
  type BonusReconciliationView,
  BonusReconciliationViewSchema,
} from '@sistemazero/core/referrals/bonus-reconciliation'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { useCallback, useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { formatCents, reaisToCents } from '@/lib/format'

const DetailSchema = z.object({
  reconciliation: BonusReconciliationViewSchema.nullable(),
  unresolvedRefundIds: z.array(z.uuid()),
  entries: z.array(
    z.object({
      sequence: z.string(),
      kind: z.string(),
      createdAt: z.string(),
      reference: z.string().optional(),
      actorId: z.string().optional(),
      refundId: z.string().optional(),
      hash: z.string().optional(),
      state: z.string().nullable().optional(),
    }),
  ),
})
type Detail = z.infer<typeof DetailSchema>
type Send = (
  path: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: unknown,
) => Promise<unknown>
export const bonusMoney = (value: number | null | undefined) =>
  value === null || value === undefined ? 'Em conferência' : formatCents(value)
export function canRecordBonusPayment(
  view: BonusReconciliationView | null | undefined,
  status: string,
) {
  return (
    status === 'eligible' &&
    view?.reviewState === 'ready' &&
    (view.effectiveBonusCents ?? 0) > 0 &&
    view.paidBonusCents === null
  )
}

export function BonusReconciliationPanel({
  id,
  status,
  onClose,
  onChanged,
  get,
  send,
}: {
  id: string
  status: string
  onClose(): void
  onChanged(): void
  get: (path: string) => Promise<unknown>
  send: Send
}) {
  const [detail, setDetail] = useState<Detail | null>(null)
  const [reference, setReference] = useState('')
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const pending = useRef<{ path: string; body: unknown } | null>(null)
  const active = useRef(true)
  const path = `/api/admin/referrals/conversions/${encodeURIComponent(id)}/reconciliation`
  const load = useCallback(async () => {
    const value = DetailSchema.parse(await get(path))
    if (active.current) setDetail(value)
  }, [get, path])
  useEffect(() => {
    active.current = true
    void load().catch(() => {
      if (active.current) setMessage('Não foi possível consultar a conciliação.')
    })
    return () => {
      active.current = false
    }
  }, [load])
  const view = detail?.reconciliation
  async function refresh() {
    setBusy(true)
    setMessage('')
    try {
      await send(`${path}/refresh`, 'POST', {})
      await load()
      onChanged()
    } catch {
      if (active.current)
        setMessage(
          'A fonte financeira não confirmou a atualização. Nenhum pagamento foi registrado.',
        )
    } finally {
      if (active.current) setBusy(false)
    }
  }
  async function submit(kind: 'payment' | 'settlement' | 'legacy_review') {
    if (!view || busy || reference.trim().length < (kind === 'legacy_review' ? 10 : 3)) return
    const cents = reaisToCents(amount)
    if (
      kind !== 'payment' &&
      (!Number.isSafeInteger(cents) || cents < 0 || (kind === 'settlement' && cents === 0))
    ) {
      setMessage('Informe um valor válido em reais.')
      return
    }
    const common = {
      operationId: crypto.randomUUID(),
      expectedLedgerVersion: view.ledgerVersion,
      reference: reference.trim(),
    }
    pending.current =
      kind === 'payment'
        ? {
            path: `/api/admin/referrals/conversions/${encodeURIComponent(id)}/mark-paid`,
            body: { ...common, expectedBonusCents: view.effectiveBonusCents },
          }
        : kind === 'settlement'
          ? { path: `${path}/settle`, body: { ...common, amountCents: cents } }
          : {
              path: `${path}/review`,
              body: {
                ...common,
                refundIds: detail.unresolvedRefundIds,
                agreedNetBonusCents: cents,
              },
            }
    await retry()
  }
  async function retry() {
    const command = pending.current
    if (!command || busy) return
    setBusy(true)
    setMessage('')
    try {
      await send(command.path, 'POST', command.body)
      pending.current = null
      await load()
      onChanged()
      if (active.current) {
        setReference('')
        setAmount('')
        setMessage('Ato registrado. Nenhuma transferência ou débito foi executado pelo sistema.')
      }
    } catch (error) {
      const response = z.object({ status: z.number() }).safeParse(error)
      if (response.success && response.data.status >= 400 && response.data.status < 500) {
        pending.current = null
        await load().catch(() => {})
      }
      if (active.current)
        setMessage(
          'A confirmação não foi recebida ou o bônus mudou. Consulte novamente; repetir envia o mesmo ato, sem criar outro pagamento.',
        )
    } finally {
      if (active.current) setBusy(false)
    }
  }
  return (
    <Dialog open onClose={onClose} title="Conciliação do bônus" className="max-w-2xl">
      <div className="space-y-4">
        <p className="text-sm">
          O bônus original permanece na trilha. Devoluções da base reduzem seu líquido; extras não o
          reduzem. Após pagamento, a diferença é contratual e exige um acordo explícito. Esta tela
          não envia Pix nem faz descontos automáticos.
        </p>
        {view ? (
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt>Original</dt>
            <dd>{bonusMoney(view.originalBonusCents)}</dd>
            <dt>Líquido após ajustes</dt>
            <dd>{bonusMoney(view.effectiveBonusCents)}</dd>
            <dt>Marcado como pago</dt>
            <dd>
              {view.paidBonusCents === null ? 'Sem marcação' : bonusMoney(view.paidBonusCents)}
              {view.paidAmountKind === 'legacy_marker'
                ? ' (marcação legada, sem novo comprovante)'
                : ''}
            </dd>
            <dt>Conciliado por acordo</dt>
            <dd>{bonusMoney(view.settledCents)}</dd>
            <dt>Diferença contratual restante</dt>
            <dd>{bonusMoney(view.contractualOutstandingCents)}</dd>
            <dt>Conferência</dt>
            <dd>
              {view.reviewState === 'ready'
                ? 'Fatos conferidos'
                : view.reviewState === 'pending'
                  ? 'Devolução ainda pendente'
                  : 'Revisão necessária'}
            </dd>
            <dt>Última observação</dt>
            <dd>
              {view.asOf ? new Date(view.asOf).toLocaleString('pt-BR') : 'Ainda não qualificada'}
            </dd>
          </dl>
        ) : (
          <p>Valores indisponíveis. Atualize a fonte antes de registrar um ato.</p>
        )}
        <Button disabled={busy} onClick={() => void refresh()}>
          Atualizar fatos financeiros
        </Button>
        <Field label="Referência privada do comprovante ou acordo (sem dados da família)">
          <Input
            value={reference}
            maxLength={300}
            onChange={(e) => setReference(e.target.value)}
            disabled={busy || Boolean(pending.current)}
          />
        </Field>
        <Field label="Valor em reais para conciliação ou acordo legado">
          <Input
            value={amount}
            inputMode="decimal"
            onChange={(e) => setAmount(e.target.value)}
            disabled={busy || Boolean(pending.current)}
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={
              busy ||
              Boolean(pending.current) ||
              !canRecordBonusPayment(view, status) ||
              reference.trim().length < 3
            }
            onClick={() => void submit('payment')}
          >
            Confirmar Pix manual já realizado: {bonusMoney(view?.effectiveBonusCents)}
          </Button>
          <Button
            disabled={
              busy ||
              Boolean(pending.current) ||
              view?.reviewState !== 'ready' ||
              !(view.contractualOutstandingCents ?? 0) ||
              reference.trim().length < 3
            }
            onClick={() => void submit('settlement')}
          >
            Registrar acerto contratual já concluído
          </Button>
          {Boolean(detail?.unresolvedRefundIds.length) && (
            <Button
              disabled={
                busy ||
                Boolean(pending.current) ||
                view?.reviewState !== 'needs_review' ||
                reference.trim().length < 10
              }
              onClick={() => void submit('legacy_review')}
            >
              Registrar valor líquido do acordo documentado
            </Button>
          )}
          {pending.current && (
            <Button disabled={busy} onClick={() => void retry()}>
              Consultar/repetir o mesmo ato pendente
            </Button>
          )}
        </div>
        {message && (
          <p role="status" className="text-sm">
            {message}
          </p>
        )}
        <h3 className="font-medium">Histórico preservado</h3>
        <ol className="space-y-1 text-sm">
          {detail?.entries.map((e) => (
            <li key={e.sequence}>
              {new Date(e.createdAt).toLocaleString('pt-BR')} ·{' '}
              {e.kind === 'source'
                ? `Conferência da fonte (${e.state ?? 'indisponível'})`
                : e.kind === 'refund'
                  ? 'Recibo de devolução'
                  : e.kind === 'payment'
                    ? 'Marcação de pagamento'
                    : e.kind === 'settlement'
                      ? 'Acerto contratual'
                      : 'Revisão documental'}
              {e.refundId && (
                <code className="block break-all">
                  {e.refundId} · SHA {e.hash}
                </code>
              )}
              {e.actorId ? ` · operador ${e.actorId}` : ''}
              {e.reference ? ` · ${e.reference}` : ''}
            </li>
          ))}
        </ol>
      </div>
    </Dialog>
  )
}
