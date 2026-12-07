'use client'

import {
  type FamilyEarlyExitCandidate,
  type FamilyEarlyExitOverview,
  FamilyEarlyExitOverviewSchema,
  type FamilyEarlyExitView,
  type FamilyWorkshopRefundView,
} from '@sistemazero/core/commerce/family-order'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Dialog } from '@sistemazero/ui/dialog'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { LoadError } from '@/components/admin/empty-state'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { formatCents, formatDate } from '@/lib/format'

const ROLE_LABELS = { base: 'Plano de 12 meses', extra: 'Criança extra' } as const

const EXIT_STATE: Record<
  FamilyEarlyExitView['state'],
  { label: string; variant: 'success' | 'muted' | 'warning' }
> = {
  requested: { label: 'Pedido registrado · aguardando confirmação', variant: 'warning' },
  refunding: { label: 'Devolução em andamento', variant: 'warning' },
  completed: { label: 'Encerrada e devolvida', variant: 'success' },
  not_active: { label: 'Nada vigente para encerrar', variant: 'muted' },
  needs_review: { label: 'Precisa da equipe financeira', variant: 'warning' },
}

const REFUND_STATE: Record<FamilyEarlyExitView['lines'][number]['refundState'], string> = {
  nothing_to_refund: 'Nada a devolver',
  pending: 'Devolução sem liquidação confirmada',
  succeeded: 'Devolvido',
  rejected: 'Não realizada pelo provedor',
  needs_review: 'Para a equipe financeira',
}

const WORKSHOP_REFUND_STATE: Record<
  FamilyWorkshopRefundView['state'],
  { label: string; variant: 'success' | 'muted' | 'warning' }
> = {
  requested: { label: 'Pedido registrado', variant: 'warning' },
  refunding: { label: 'Devolução em andamento', variant: 'warning' },
  refunded: { label: 'Devolvido', variant: 'success' },
  review: { label: 'Precisa da equipe financeira: estorne em Pagamentos', variant: 'warning' },
}

/**
 * As devoluções de oficina da família: a turma cancelada por não formar e a desistência da turma
 * exclusiva. O cartão não tem devolução parcial automática no Payments: essas ficam em revisão e a
 * equipe financeira faz o estorno do pagamento pelo Admin.
 */
function WorkshopRefunds({ refunds }: { refunds: readonly FamilyWorkshopRefundView[] }) {
  if (!refunds.length) return null
  return (
    <div className="space-y-2 border-t border-border pt-4">
      <h3 className="font-semibold">Devoluções de oficina</h3>
      <ul className="space-y-2">
        {refunds.map((refund) => {
          const state = WORKSHOP_REFUND_STATE[refund.state]
          return (
            <li
              key={`${refund.kind}:${refund.orderId}:${refund.componentId}`}
              className="space-y-1 rounded-lg border border-border p-3 text-sm"
            >
              <p className="font-semibold">
                {refund.kind === 'cancellation'
                  ? 'Turma cancelada por não juntar o mínimo'
                  : 'Desistência da turma exclusiva'}{' '}
                · {formatCents(refund.totalCents)}
              </p>
              <Badge variant={state.variant}>{state.label}</Badge>
              <p className="text-muted-foreground">
                Devolvido {formatCents(refund.refundedCents)} · atualizado em{' '}
                {formatDate(refund.updatedAt)}
                {refund.paymentIds.length ? ` · pagamento ${refund.paymentIds.join(', ')}` : ''}
              </p>
              {refund.note ? <p>{refund.note}</p> : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function daysText(memory: { unusedDays: number; purchasedDays: number }) {
  return `${memory.unusedDays} de ${memory.purchasedDays} dias não usados`
}

/**
 * Saída antecipada do plano de 12 meses e das crianças extras dele (proposta Família, "Perfis
 * extras e devolução por componente"). A equipe vê o que pode encerrar e quanto volta se a saída
 * for agora; só a administração confirma. Cada componente devolve a sua parte, com a memória de
 * cálculo gravada, e a devolução só aparece como feita depois da confirmação do provedor.
 */
export function EarlyExitPanel({ familyId, canWrite }: { familyId: string; canWrite: boolean }) {
  const [state, setState] = useState<
    { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; data: FamilyEarlyExitOverview }
  >({ kind: 'loading' })
  const [tick, setTick] = useState(0)
  const [target, setTarget] = useState<FamilyEarlyExitCandidate | null>(null)
  const [resuming, setResuming] = useState<string | null>(null)

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setState({ kind: 'loading' })
    apiGet<unknown>(`/api/familias/${familyId}/saidas`, { signal: controller.signal })
      // Valores e estados de devolução: resposta fora do contrato vira erro, nunca tela inventada.
      .then((body) => {
        const data = FamilyEarlyExitOverviewSchema.parse(body)
        if (!controller.signal.aborted) setState({ kind: 'ready', data })
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ kind: 'error' })
      })
    return () => controller.abort()
  }, [familyId, tick])
  const pending =
    state.kind === 'ready' &&
    state.data.exits.some((exit) => exit.state === 'requested' || exit.state === 'refunding')
  useEffect(() => {
    if (!pending) return
    const timer = setTimeout(() => setTick((value) => value + 1), 15000)
    return () => clearTimeout(timer)
  }, [pending])
  const reload = () => setTick((value) => value + 1)

  async function resume(operationId: string) {
    setResuming(operationId)
    try {
      await apiSend('/api/familias/saidas/retomar', 'POST', { operationId })
      toast.message('Retomada registrada. A confirmação será atualizada nesta página.')
      reload()
    } catch (error) {
      toast.error((error as ApiError).message ?? 'A saída não foi retomada. Tente de novo.')
    } finally {
      setResuming(null)
    }
  }

  return (
    <Card className="space-y-4 p-5 md:p-6">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-bold">Saída antecipada do plano de 12 meses</h2>
        <p className="text-[15px] text-muted-foreground">
          Registra a data da saída e acompanha a confirmação do encerramento e da devolução da parte
          não usada de cada componente, pelo valor pago em dinheiro. Encerrar o plano encerra também
          as crianças extras ligadas a ele; encerrar uma criança extra não mexe no plano.
        </p>
      </div>
      {state.kind === 'loading' ? (
        <Spinner />
      ) : state.kind === 'error' ? (
        <LoadError what="a saída antecipada" onRetry={reload} />
      ) : (
        <>
          {state.data.candidates.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">
              Nenhum plano de 12 meses ou criança extra anual em vigor para encerrar.
            </p>
          ) : (
            <ul className="space-y-3">
              {state.data.candidates.map((candidate) => (
                <li
                  key={`${candidate.orderId}:${candidate.componentId}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold">
                      {ROLE_LABELS[candidate.role]} · {candidate.title}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      De {formatDate(candidate.periodStartsAt)} a{' '}
                      {formatDate(candidate.periodEndsAt)} · pago {formatCents(candidate.paidCents)}
                    </p>
                    <p className="text-sm">
                      {candidate.preview
                        ? `Se sair agora: ${formatCents(candidate.preview.refundCents)} (${daysText(candidate.preview)})`
                        : 'Sem pagamento conferível: a equipe financeira confere a devolução.'}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => setTarget(candidate)}
                    disabled={!canWrite}
                    title={canWrite ? undefined : 'Só a administração encerra e devolve.'}
                  >
                    Encerrar com devolução
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {state.data.exits.length > 0 ? (
            <div className="space-y-3">
              <h3 className="font-semibold">Saídas pedidas</h3>
              <p className="text-sm text-muted-foreground">Até 200 pedidos mais recentes.</p>
              <ul className="space-y-3">
                {state.data.exits.map((exit) => (
                  <li
                    key={exit.operationId}
                    className="space-y-1 rounded-lg border border-border p-3"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{formatDate(exit.endsAt)}</span>
                      <Badge variant={EXIT_STATE[exit.state].variant}>
                        {EXIT_STATE[exit.state].label}
                      </Badge>
                      {canWrite && (exit.state === 'requested' || exit.state === 'refunding') ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => resume(exit.operationId)}
                          disabled={resuming === exit.operationId}
                        >
                          {resuming === exit.operationId ? <Spinner /> : null}
                          Conferir de novo
                        </Button>
                      ) : null}
                    </div>
                    <p className="text-sm text-muted-foreground">Motivo: {exit.reason}</p>
                    {exit.note ? <p className="text-sm">{exit.note}</p> : null}
                    {exit.lines.length > 0 ? (
                      <ul className="space-y-0.5 text-sm">
                        {exit.lines.map((line) => (
                          <li key={line.sourceId}>
                            {ROLE_LABELS[line.role]}: {formatCents(line.refundCents)}
                            {line.memory
                              ? ` (${daysText(line.memory)} sobre ${formatCents(line.memory.paidCents)} pagos)`
                              : ''}{' '}
                            — {REFUND_STATE[line.refundState]}
                            {line.note ? `. ${line.note}` : ''}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <WorkshopRefunds refunds={state.data.workshopRefunds ?? []} />
        </>
      )}
      {target ? (
        <ConfirmExit
          candidate={target}
          onClose={() => setTarget(null)}
          onDone={() => {
            setTarget(null)
            reload()
          }}
        />
      ) : null}
    </Card>
  )
}

function ConfirmExit({
  candidate,
  onClose,
  onDone,
}: {
  candidate: FamilyEarlyExitCandidate
  onClose: () => void
  onDone: () => void
}) {
  // Uma operação por confirmação: repetir o clique retoma a mesma saída, nunca outra.
  const [operationId] = useState(() => crypto.randomUUID())
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    if (reason.trim().length < 3) {
      setError('Escreva o motivo da saída.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const exit = await apiSend<FamilyEarlyExitView>('/api/familias/saidas', 'POST', {
        operationId,
        orderId: candidate.orderId,
        componentId: candidate.componentId,
        reason: reason.trim(),
      })
      if (exit.state === 'completed') toast.success('Saída feita e devolução confirmada.')
      else toast.message(EXIT_STATE[exit.state].label)
      onDone()
    } catch (err) {
      setError((err as ApiError).message ?? 'A saída não foi feita. Tente de novo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open
      onClose={saving ? () => {} : onClose}
      title={`Encerrar ${ROLE_LABELS[candidate.role].toLowerCase()} agora`}
      description={
        candidate.role === 'base'
          ? 'A data da saída será registrada agora para o plano e as crianças extras ligadas a ele. A confirmação do encerramento e das devoluções será acompanhada nesta página.'
          : 'A saída desta criança extra será registrada agora. O plano continua. Aguarde a confirmação nesta página.'
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={confirm} disabled={saving}>
            {saving ? <Spinner /> : null}
            Encerrar e devolver
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-[15px]">
          {candidate.preview
            ? `Devolução prevista deste componente: ${formatCents(candidate.preview.refundCents)} (${daysText(candidate.preview)}). O valor final é calculado na hora da saída.`
            : 'Sem pagamento conferível: a devolução fica para a equipe financeira.'}
        </p>
        <Field label="Motivo" htmlFor="early-exit-reason">
          <textarea
            id="early-exit-reason"
            className="min-h-24 w-full rounded-md border border-border bg-background p-2 text-[15px]"
            maxLength={300}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </Field>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  )
}
