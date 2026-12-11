'use client'

import {
  type DecideGuardianReview,
  GuardianReviewInspectionSchema,
  GuardianReviewPageSchema,
  GuardianReviewReceiptSchema,
} from '@sistemazero/core/family-identity/guardian-review'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { AdminStepUpPanel } from '@/components/admin/session-step-up-panel'
import { apiSend } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { GUARDIAN_PERMISSION_LABELS } from '@/lib/guardianship-policies'
import { GuardianReviewPreparation } from './guardian-review-preparation'
import { guardianReviewFailure, useGuardianReviewRead } from './use-guardian-review-read'

type Decision = Omit<DecideGuardianReview, 'caseId'>
const operationLabels = {
  end_guardianship: 'Encerrar vínculo de responsável',
  invalidate_authority: 'Invalidar prova de identidade e vínculos derivados',
  recognize_guardianship: 'Reconhecer responsabilidade com aceite do destinatário',
}
/** A fila só reúne casos; cada decisão usa a inspeção atual e o mesmo nonce ao repetir uma falha. */
export function GuardianReviewClient({
  documentSessionId,
  initialCaseId = null,
}: {
  documentSessionId: string
  initialCaseId?: string | null
}) {
  const [selected, setSelected] = useState(initialCaseId),
    [after, setAfter] = useState<string | null>(null),
    [previous, setPrevious] = useState<(string | null)[]>([]),
    [decision, setDecision] = useState<'approve' | 'decline' | ''>(''),
    [confirmed, setConfirmed] = useState(false),
    [pending, setPending] = useState<Decision | null>(null),
    [working, setWorking] = useState(false),
    [message, setMessage] = useState<string | null>(null),
    [stepUp, setStepUp] = useState<{ afterConfirmation?: () => void } | null>(null),
    mounted = useRef(true),
    inFlight = useRef(false)
  const requestStepUp = useCallback((afterConfirmation?: () => void) => {
    setStepUp({ afterConfirmation })
  }, [])
  const { load: queue, reload: reloadQueue } = useGuardianReviewRead(
    `/api/guardian-review-cases${after ? `?after=${encodeURIComponent(after)}` : ''}`,
    GuardianReviewPageSchema,
    documentSessionId,
  )
  const {
    load: inspection,
    reload: reloadInspection,
    setLoad: setInspection,
  } = useGuardianReviewRead(
    selected ? `/api/guardian-review-cases/${selected}` : null,
    GuardianReviewInspectionSchema,
    documentSessionId,
  )
  function resetAnalysis() {
    setPending(null)
    setDecision('')
    setConfirmed(false)
    setMessage(null)
    setStepUp(null)
  }
  function refreshInspection() {
    resetAnalysis()
    void reloadInspection()
  }
  function selectCase(caseId: string) {
    resetAnalysis()
    if (caseId === selected) void reloadInspection()
    else setSelected(caseId)
  }
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  useEffect(() => {
    if (inspection.state === 'error' && inspection.code === 'PARENT_REAUTH_REQUIRED')
      requestStepUp(() => void reloadInspection())
  }, [inspection, requestStepUp, reloadInspection])

  async function decide() {
    if (
      inFlight.current ||
      inspection.state !== 'ready' ||
      !inspection.data.canDecide ||
      inspection.data.receipt.caseId !== selected ||
      !selected ||
      !decision ||
      !confirmed
    )
      return
    const current = inspection.data,
      command: Decision = pending ?? {
        expectedVersion: current.receipt.version,
        inspectionHash: current.inspectionHash,
        decision,
        reviewConfirmed: true,
        requestId: crypto.randomUUID(),
      }
    inFlight.current = true
    setWorking(true)
    setMessage(null)
    setPending(command)
    try {
      const receipt = GuardianReviewReceiptSchema.parse(
        await apiSend<unknown>(`/api/guardian-review-cases/${selected}/decision`, 'POST', command, {
          documentSessionId,
        }),
      )
      if (receipt.caseId !== selected) throw new Error('Recibo incompatível.')
      if (!mounted.current) return
      setInspection({ state: 'ready', data: { ...current, receipt, canDecide: false } })
      setPending(null)
      setConfirmed(false)
      setMessage(
        receipt.state === 'awaiting_acceptance'
          ? 'Revisão registrada. O destinatário precisa aceitar pela própria conta antes de receber acesso.'
          : receipt.state === 'declined'
            ? 'Análise concluída sem aprovar a alteração.'
            : 'Decisão registrada. Confira o resultado abaixo.',
      )
      void reloadQueue()
    } catch (cause) {
      if (!mounted.current) return
      const error = guardianReviewFailure(cause)
      setMessage(error.message)
      if (error.code === 'PARENT_REAUTH_REQUIRED') requestStepUp()
      if (error.code === 'GUARDIAN_VERSION_CONFLICT') {
        setPending(null)
        setConfirmed(false)
        setInspection({ state: 'error', code: error.code, message: error.message })
      }
    } finally {
      inFlight.current = false
      if (mounted.current) setWorking(false)
    }
  }

  const current =
    inspection.state === 'ready' && inspection.data.receipt.caseId === selected
      ? inspection.data
      : null
  return (
    <div className="space-y-6">
      <AdminHeader
        title="Revisão de responsáveis"
        description="Disputas, recuperação e suspeitas de identidade. Confira os fatos antes de decidir; pagamento e licenças são independentes."
        community={false}
      />
      {stepUp ? (
        <AdminStepUpPanel
          documentSessionId={documentSessionId}
          onConfirmed={() => {
            setStepUp(null)
            stepUp.afterConfirmation?.()
          }}
          onDone={() => {
            setStepUp(null)
          }}
        />
      ) : null}
      <GuardianReviewPreparation
        documentSessionId={documentSessionId}
        onRequestStepUp={requestStepUp}
        disabled={working}
        onCreated={(receipt) => {
          selectCase(receipt.caseId)
          void reloadQueue()
        }}
      />
      <Card className="space-y-4 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Aguardando análise</h2>
          <Button
            variant="outline"
            disabled={working || queue.state === 'loading' || queue.state === 'idle'}
            onClick={() => void reloadQueue()}
          >
            Atualizar fila
          </Button>
        </div>
        {queue.state === 'loading' || queue.state === 'idle' ? (
          <p role="status">Carregando casos…</p>
        ) : queue.state === 'error' ? (
          <p role="alert">{queue.message}</p>
        ) : (
          <>
            {queue.data.cases.length === 0 ? (
              <p>Não há casos nesta página.</p>
            ) : (
              <ul className="space-y-3">
                {queue.data.cases.map(({ receipt }) => (
                  <li
                    key={receipt.caseId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4"
                  >
                    <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                      <p className="font-semibold">{receipt.profileLabel}</p>
                      <p className="text-sm">{operationLabels[receipt.operation]}</p>
                      <p className="text-sm text-muted-foreground">
                        Aberto em {formatDate(receipt.createdAt)} · Prazo:{' '}
                        {formatDate(receipt.expiresAt)}
                      </p>
                    </div>
                    <Button
                      disabled={working}
                      variant="outline"
                      onClick={() => selectCase(receipt.caseId)}
                    >
                      Conferir caso
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={working || previous.length === 0}
                onClick={() => {
                  setAfter(previous.at(-1) ?? null)
                  setPrevious((values) => values.slice(0, -1))
                }}
              >
                Anteriores
              </Button>
              <Button
                variant="outline"
                disabled={working || queue.data.nextCursor === null}
                onClick={() => {
                  setPrevious((values) => [...values, after])
                  setAfter(queue.data.nextCursor)
                }}
              >
                Próximos
              </Button>
            </div>
          </>
        )}
      </Card>
      {selected ? (
        <Card
          className="space-y-4 p-5 md:p-6"
          aria-busy={working || inspection.state === 'loading'}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Conferência do caso</h2>
            <Button
              variant="outline"
              disabled={working || inspection.state === 'loading'}
              onClick={refreshInspection}
            >
              Rever fatos atuais
            </Button>
          </div>
          {inspection.state === 'loading' ? <p role="status">Conferindo fatos…</p> : null}
          {inspection.state === 'error' ? <p role="alert">{inspection.message}</p> : null}
          {message ? <p role="status">{message}</p> : null}
          {current ? (
            <div className="space-y-4 [overflow-wrap:anywhere]">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-sm text-muted-foreground">Perfil</dt>
                  <dd className="font-semibold">{current.profile.name}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">
                    Pessoa cujo vínculo será analisado
                  </dt>
                  <dd className="font-semibold">
                    {current.target.name}
                    {current.target.active ? '' : ' · conta indisponível'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Nascimento conferido</dt>
                  <dd>
                    {current.profile.birthDate?.split('-').reverse().join('/') ??
                      'Ainda não informado'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Motivo</dt>
                  <dd>
                    {current.receipt.reason === 'dispute'
                      ? 'Disputa ou suspeita de identidade'
                      : 'Recuperação de responsabilidade'}
                  </dd>
                </div>
              </dl>
              <p className="font-semibold">{operationLabels[current.receipt.operation]}</p>
              {current.receipt.operation === 'recognize_guardianship' ? (
                <>
                  <p>
                    A aprovação prepara um reconhecimento. O acesso só começa após o aceite do
                    destinatário em sua própria conta.
                  </p>
                  <ul className="list-disc pl-5">
                    {current.receipt.permissions.map((permission) => (
                      <li key={permission}>{GUARDIAN_PERMISSION_LABELS[permission]}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <p>
                  {current.receipt.operation === 'invalidate_authority'
                    ? 'A invalidação encerra também os vínculos que dependem desta prova e revoga suas liberações de estudo.'
                    : 'O encerramento precisa preservar outro responsável válido e revoga as liberações de estudo da pessoa retirada.'}
                </p>
              )}
              {current.canDecide ? (
                <form
                  className="space-y-4"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void decide()
                  }}
                >
                  {!current.profile.birthDate ? (
                    <p role="alert">
                      Regularize a data de nascimento antes de aprovar. Esta operação só atende
                      menores de 18 anos.
                    </p>
                  ) : null}
                  <fieldset disabled={working || pending !== null} className="space-y-2">
                    <legend className="mb-2 font-semibold">Resultado da análise</legend>
                    <label className="flex min-h-11 items-center gap-2">
                      <input
                        type="radio"
                        name="guardian-decision"
                        checked={decision === 'approve'}
                        disabled={!current.profile.birthDate}
                        onChange={() => setDecision('approve')}
                      />
                      Aprovar a alteração
                    </label>
                    <label className="flex min-h-11 items-center gap-2">
                      <input
                        type="radio"
                        name="guardian-decision"
                        checked={decision === 'decline'}
                        onChange={() => setDecision('decline')}
                      />
                      Não aprovar a alteração
                    </label>
                    <label className="flex min-h-11 items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={confirmed}
                        onChange={(event) => setConfirmed(event.target.checked)}
                      />
                      <span>
                        Conferi a identidade, os documentos e a responsabilidade desta pessoa por
                        este perfil.
                      </span>
                    </label>
                  </fieldset>
                  {pending ? (
                    <p className="text-sm">
                      A resposta da tentativa anterior não confirmou a conclusão. Repetir envia a
                      mesma decisão; rever os fatos permite conferir o estado atual.
                    </p>
                  ) : null}
                  <Button type="submit" disabled={working || !decision || !confirmed}>
                    {working
                      ? 'Registrando…'
                      : pending
                        ? 'Repetir a mesma decisão'
                        : 'Registrar decisão'}
                  </Button>
                </form>
              ) : (
                <p>
                  Este caso não aceita novas decisões.{' '}
                  {current.receipt.state === 'awaiting_acceptance'
                    ? 'Aguardando o aceite do destinatário.'
                    : 'Consulte o resultado registrado.'}
                </p>
              )}
            </div>
          ) : null}
        </Card>
      ) : null}
    </div>
  )
}
