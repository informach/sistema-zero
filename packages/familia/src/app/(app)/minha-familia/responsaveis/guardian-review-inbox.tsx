'use client'

import {
  GuardianReviewPageSchema,
  type GuardianReviewReceipt,
  GuardianReviewReceiptSchema,
  type OwnGuardianReviewView,
  OwnGuardianReviewViewSchema,
} from '@sistemazero/core/family-identity/guardian-review'
import { Button } from '@sistemazero/ui/button'
import { ConfirmDialog } from '@sistemazero/ui/confirm-dialog'
import { useCallback, useEffect, useRef, useState } from 'react'
import { apiGet, apiSend } from '@/lib/api'
import { ParentSection, SECONDARY_ACTION } from '../_components/parent-ui'
import {
  formatGuardianDate,
  GuardianFeedback,
  guardianErrorCode,
  PermissionList,
} from './guardian-ui'

type Confirmation =
  | { kind: 'accept'; receipt: GuardianReviewReceipt; requestId: string }
  | {
      kind: 'recover'
      receipt: GuardianReviewReceipt
      expectedGuardianVersion: number
      requestId: string
    }
const stateLabel = {
  pending_review: 'Em análise pela equipe',
  awaiting_acceptance: 'Aguardando aceite do destinatário',
  approved: 'Concluído',
  declined: 'Não aprovado',
  expired: 'Prazo encerrado',
}
const operationLabel = {
  end_guardianship: 'Revisão de vínculo',
  invalidate_authority: 'Conferência de identidade',
  recognize_guardianship: 'Reconhecimento de responsabilidade',
}

/** A caixa também abre para quem ainda não tem guarda; só o destinatário confirma seu aceite. */
export function GuardianReviewInbox({
  userId,
  initialCaseId = null,
  onAccepted,
}: {
  userId: string
  initialCaseId?: string | null
  onAccepted?: () => void
}) {
  const [cases, setCases] = useState<OwnGuardianReviewView[]>([]),
    [cursor, setCursor] = useState<string | null>(null),
    [focused, setFocused] = useState(initialCaseId),
    [loading, setLoading] = useState(true),
    [working, setWorking] = useState(false),
    [error, setError] = useState<string | null>(null),
    [notice, setNotice] = useState<string | null>(null),
    [confirmation, setConfirmation] = useState<Confirmation | null>(null),
    mounted = useRef(true)
  const loginHref = `/minha-familia/confirmar?next=${encodeURIComponent('/minha-familia/responsaveis')}`
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const read = useCallback(
    async (signal?: AbortSignal, after?: string) => {
      setLoading(true)
      setError(null)
      if (!after) {
        setCases([])
        setCursor(null)
      }
      try {
        const page = focused
          ? {
              cases: [
                OwnGuardianReviewViewSchema.parse(
                  await apiGet<unknown>(
                    `/api/familia/guardian-review-cases/${focused}`,
                    undefined,
                    { signal },
                  ),
                ),
              ],
              nextCursor: null,
            }
          : GuardianReviewPageSchema.parse(
              await apiGet<unknown>(
                `/api/familia/guardian-review-cases${after ? `?after=${encodeURIComponent(after)}` : ''}`,
                undefined,
                { signal },
              ),
            )
        if (!mounted.current || signal?.aborted) return
        if (page.cases.some((view) => view.canAccept && view.receipt.targetUserId !== userId))
          throw new Error('Destinatário incompatível.')
        setCases((previous) =>
          after
            ? [
                ...new Map(
                  [...previous, ...page.cases].map((view) => [view.receipt.caseId, view]),
                ).values(),
              ]
            : page.cases,
        )
        setCursor(page.nextCursor)
      } catch (cause) {
        if (mounted.current && !signal?.aborted) setError(guardianErrorCode(cause))
      } finally {
        if (mounted.current && !signal?.aborted) setLoading(false)
      }
    },
    [focused, userId],
  )
  useEffect(() => {
    const controller = new AbortController()
    void read(controller.signal)
    return () => controller.abort()
  }, [read])

  function recover(receipt: GuardianReviewReceipt) {
    if (receipt.resultGuardianVersion === null || receipt.targetUserId !== userId) return
    setError(null)
    setConfirmation({
      kind: 'recover',
      receipt,
      expectedGuardianVersion: receipt.resultGuardianVersion,
      requestId: crypto.randomUUID(),
    })
  }
  async function confirm() {
    if (!confirmation || working) return
    const command = confirmation
    setWorking(true)
    setError(null)
    setNotice(null)
    try {
      const receipt = GuardianReviewReceiptSchema.parse(
        await apiSend<unknown>(
          command.kind === 'accept'
            ? `/api/familia/guardian-review-cases/${command.receipt.caseId}/accept`
            : `/api/familia/children/${command.receipt.profileId}/guardian-recoveries`,
          'POST',
          command.kind === 'accept'
            ? { expectedVersion: command.receipt.version, requestId: command.requestId }
            : {
                expectedGuardianVersion: command.expectedGuardianVersion,
                requestId: command.requestId,
              },
        ),
      )
      if (
        receipt.profileId !== command.receipt.profileId ||
        receipt.targetUserId !== userId ||
        receipt.caseId !== (command.kind === 'accept' ? command.receipt.caseId : command.requestId)
      )
        throw new Error('Recibo incompatível.')
      if (!mounted.current) return
      setConfirmation(null)
      if (command.kind === 'accept') {
        setNotice(
          `Responsabilidade confirmada para ${receipt.profileLabel}. Confira suas permissões na lista de crianças.`,
        )
        onAccepted?.()
        await read()
      } else {
        setNotice(
          'Pedido de recuperação enviado. A equipe precisa conferir antes de você aceitar um novo acesso.',
        )
        setFocused(receipt.caseId)
      }
    } catch (cause) {
      if (mounted.current) setError(guardianErrorCode(cause))
    } finally {
      if (mounted.current) setWorking(false)
    }
  }

  return (
    <ParentSection
      title="Solicitações de responsabilidade"
      action={
        <Button
          type="button"
          className={SECONDARY_ACTION}
          disabled={loading || working}
          onClick={() => void read()}
        >
          Atualizar solicitações
        </Button>
      }
    >
      <div className="sz-card space-y-4 p-5 md:p-6" aria-busy={loading || working}>
        <p className="text-sm text-muted-foreground">
          Confira análises da equipe e confirmações destinadas à sua conta. Abrir uma análise não
          altera os responsáveis.
        </p>
        <GuardianFeedback code={error} loginHref={loginHref} />
        {notice ? (
          <p role="status" className="text-sm text-foreground">
            {notice}
          </p>
        ) : null}
        {loading ? (
          <p role="status" className="text-sm text-muted-foreground">
            Carregando solicitações…
          </p>
        ) : null}
        {!loading && !error && cases.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Você ainda não tem solicitações de análise.
          </p>
        ) : null}
        <ul className="space-y-4">
          {cases.map(({ receipt, canAccept }) => (
            <li key={receipt.caseId} className="rounded-2xl border border-border p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{receipt.profileLabel}</p>
                  <p className="text-sm text-muted-foreground">
                    {operationLabel[receipt.operation]}
                  </p>
                </div>
                <span className="text-sm text-muted-foreground">
                  {receipt.state === 'awaiting_acceptance' && canAccept
                    ? 'Aguardando seu aceite'
                    : stateLabel[receipt.state]}
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Aberto em {formatGuardianDate(receipt.createdAt)}.
              </p>
              {canAccept ? (
                <div className="mt-4 space-y-3">
                  <p className="text-sm">
                    A equipe conferiu este reconhecimento. Você decide se aceita as permissões
                    abaixo para este perfil.
                  </p>
                  <PermissionList permissions={receipt.permissions} />
                  <p className="text-xs text-muted-foreground">
                    Prazo para aceitar: {formatGuardianDate(receipt.expiresAt)}.
                  </p>
                  <Button
                    type="button"
                    className="h-auto min-h-11 max-w-full whitespace-normal py-2"
                    disabled={working || loading}
                    onClick={() => {
                      setError(null)
                      setConfirmation({ kind: 'accept', receipt, requestId: crypto.randomUUID() })
                    }}
                  >
                    Conferir e aceitar responsabilidade
                  </Button>
                </div>
              ) : null}
              {receipt.state === 'approved' &&
              receipt.operation === 'end_guardianship' &&
              receipt.targetUserId === userId &&
              receipt.resultGuardianVersion !== null ? (
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4 h-auto min-h-11 max-w-full whitespace-normal py-2"
                  disabled={working || loading}
                  onClick={() => recover(receipt)}
                >
                  Pedir análise para recuperar gestão
                </Button>
              ) : null}
              {receipt.state === 'expired' ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  Este pedido venceu. Procure o atendimento se ainda precisar de análise.
                </p>
              ) : null}
            </li>
          ))}
        </ul>
        {cursor ? (
          <Button
            type="button"
            className={SECONDARY_ACTION}
            disabled={loading || working}
            onClick={() => void read(undefined, cursor)}
          >
            Ver mais solicitações
          </Button>
        ) : null}
        {focused ? (
          <Button
            type="button"
            variant="outline"
            disabled={loading || working}
            onClick={() => setFocused(null)}
          >
            Ver todas as solicitações
          </Button>
        ) : null}
      </div>
      <ConfirmDialog
        open={confirmation !== null}
        onClose={() => {
          if (!working) setConfirmation(null)
        }}
        title={
          confirmation?.kind === 'recover'
            ? 'Pedir recuperação de gestão?'
            : 'Aceitar responsabilidade?'
        }
        message={
          confirmation?.kind === 'recover'
            ? 'A equipe vai conferir sua responsabilidade. Enviar o pedido não devolve o acesso ao perfil.'
            : `Você confirma assumir as permissões apresentadas para ${confirmation?.receipt.profileLabel ?? 'este perfil'}? O pagamento da família continua independente deste vínculo.`
        }
        confirmText={
          confirmation?.kind === 'recover' ? 'Enviar para análise' : 'Aceitar responsabilidade'
        }
        onConfirm={confirm}
      >
        {confirmation?.kind === 'accept' ? (
          <PermissionList permissions={confirmation.receipt.permissions} />
        ) : null}
        <GuardianFeedback code={error} loginHref={loginHref} />
      </ConfirmDialog>
    </ParentSection>
  )
}
