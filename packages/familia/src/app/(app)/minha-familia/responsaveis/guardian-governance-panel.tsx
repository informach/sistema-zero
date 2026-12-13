'use client'

import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import {
  type GuardianGovernanceReceipt,
  GuardianGovernanceReceiptSchema,
  type GuardianGovernanceView,
  GuardianGovernanceViewSchema,
} from '@sistemazero/core/family-identity/guardian-governance'
import type { GuardianManagementView } from '@sistemazero/core/family-identity/guardian-management'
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
  | { kind: 'leave'; requestId: string }
  | {
      kind: 'approve' | 'decline' | 'withdraw'
      receipt: GuardianGovernanceReceipt
      requestId: string
    }
const actionText = {
  approve: 'Confirmar minha retirada',
  decline: 'Recusar retirada',
  withdraw: 'Retirar pedido',
  leave: 'Sair da gestão',
}
function actionLabel(kind: Confirmation['kind'], receipt?: GuardianGovernanceReceipt) {
  if (receipt?.kind === 'permissions') {
    if (kind === 'approve') return 'Concordar com a mudança'
    if (kind === 'decline') return 'Recusar mudança'
  }
  return actionText[kind]
}

/** Cada pessoa responde na própria sessão. Permissão para convidar não é exigida para decidir sua saída. */
export function GuardianGovernancePanel({
  profile,
  userId,
  guardians,
  onDeparted,
}: {
  profile: GuardedProfileSummary
  userId: string
  guardians: GuardianManagementView['guardians']
  onDeparted?: () => void
}) {
  const [view, setView] = useState<GuardianGovernanceView | null>(null),
    [loading, setLoading] = useState(true),
    [working, setWorking] = useState(false),
    [error, setError] = useState<string | null>(null),
    [notice, setNotice] = useState<string | null>(null),
    [left, setLeft] = useState(false),
    [confirmation, setConfirmation] = useState<Confirmation | null>(null),
    mounted = useRef(true)
  const loginHref = `/minha-familia/confirmar?next=${encodeURIComponent(`/minha-familia/responsaveis?perfil=${profile.profileId}`)}`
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
      try {
        const query = after ? `?after=${encodeURIComponent(after)}` : ''
        const value = GuardianGovernanceViewSchema.parse(
          await apiGet<unknown>(
            `/api/familia/children/${profile.profileId}/guardian-governance${query}`,
            undefined,
            { signal },
          ),
        )
        if (value.profileId !== profile.profileId) throw new Error('Perfil incompatível.')
        if (!mounted.current || signal?.aborted) return
        setView((previous) =>
          after && previous
            ? {
                ...value,
                changes: [
                  ...new Map(
                    [...previous.changes, ...value.changes].map((item) => [
                      item.receipt.changeId,
                      item,
                    ]),
                  ).values(),
                ],
              }
            : value,
        )
      } catch (cause) {
        if (mounted.current && !signal?.aborted) {
          setView(null)
          setError(guardianErrorCode(cause))
        }
      } finally {
        if (mounted.current && !signal?.aborted) setLoading(false)
      }
    },
    [profile.profileId],
  )
  useEffect(() => {
    const controller = new AbortController()
    void read(controller.signal)
    return () => controller.abort()
  }, [read])
  const label = (id: string) =>
    id === userId ? 'você' : (guardians.find((g) => g.userId === id)?.label ?? 'outro responsável')
  async function confirm() {
    if (!confirmation || working) return
    const command = confirmation
    setWorking(true)
    setError(null)
    setNotice(null)
    try {
      const receipt = GuardianGovernanceReceiptSchema.parse(
        await (command.kind === 'leave'
          ? apiSend<unknown>(
              `/api/familia/children/${profile.profileId}/guardianship/leave`,
              'POST',
              {
                expectedGuardianVersion: profile.guardian.authorizationVersion,
                requestId: command.requestId,
              },
            )
          : apiSend<unknown>(
              `/api/familia/guardian-removals/${command.receipt.changeId}/${command.kind === 'withdraw' ? 'withdraw' : 'respond'}`,
              'POST',
              {
                expectedVersion: command.receipt.version,
                requestId: command.requestId,
                ...(command.kind === 'withdraw' ? {} : { decision: command.kind }),
              },
            )),
      )
      if (receipt.profileId !== profile.profileId) throw new Error('Perfil incompatível.')
      if (!mounted.current) return
      setConfirmation(null)
      if (receipt.state === 'approved' && receipt.kind === 'permissions') {
        setNotice('As permissões foram atualizadas com sua concordância. O vínculo continua ativo.')
        // Re-read the server document and its actual guardian permissions.
        window.location.reload()
      } else if (receipt.state === 'approved') {
        setLeft(true)
        setNotice('Seu acompanhamento foi encerrado. O perfil e o histórico continuam preservados.')
        onDeparted?.()
      } else {
        setNotice(
          receipt.state === 'declined'
            ? receipt.kind === 'permissions'
              ? 'Você recusou a mudança. Suas permissões continuam iguais.'
              : 'Você recusou a retirada. Seu acompanhamento continua ativo.'
            : 'O pedido foi retirado. Os vínculos continuam ativos.',
        )
        await read()
      }
    } catch (cause) {
      if (!mounted.current) return
      const code = guardianErrorCode(cause)
      setError(code)
      if (code === 'GUARDIAN_VERSION_CONFLICT') {
        setConfirmation(null)
        await read()
        setError(code)
      }
    } finally {
      if (mounted.current) setWorking(false)
    }
  }
  if (error === 'PROFILE_NOT_FOUND') return null
  return (
    <ParentSection
      title="Alterações dos responsáveis"
      action={
        !left ? (
          <Button
            type="button"
            className={SECONDARY_ACTION}
            disabled={loading || working}
            onClick={() => void read()}
          >
            Atualizar pedidos
          </Button>
        ) : undefined
      }
    >
      <div className="sz-card space-y-4 p-5 sm:p-6" aria-busy={loading || working}>
        <p className="text-sm text-muted-foreground">
          A retirada e a mudança de permissões precisam da concordância das duas pessoas. Pedir não
          altera o acompanhamento.
        </p>
        <GuardianFeedback code={error} loginHref={loginHref} />
        {notice ? (
          <p role="status" className="rounded-xl bg-muted p-3 text-sm">
            {notice}
          </p>
        ) : null}
        {loading ? <p role="status">Conferindo os pedidos…</p> : null}
        {!left && view ? (
          <>
            {view.changes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum pedido pendente.</p>
            ) : (
              <ul className="space-y-3">
                {view.changes.map(({ receipt, actions }) => (
                  <li
                    key={receipt.changeId}
                    className="space-y-3 rounded-xl border border-border p-4"
                  >
                    <p className="text-sm">
                      {receipt.kind === 'permissions'
                        ? `Pedido de ${label(receipt.requestedByUserId)} para mudar as permissões de ${label(receipt.targetUserId)}.`
                        : receipt.targetUserId === userId
                          ? `${label(receipt.requestedByUserId)} pediu o encerramento do seu acompanhamento.`
                          : `Pedido para encerrar o acompanhamento de ${label(receipt.targetUserId)}.`}
                    </p>
                    {receipt.kind === 'permissions' && receipt.permissions ? (
                      <PermissionList permissions={receipt.permissions} />
                    ) : null}
                    {receipt.expiresAt ? (
                      <p className="text-sm text-muted-foreground">
                        Prazo para responder: {formatGuardianDate(receipt.expiresAt)}.
                      </p>
                    ) : null}
                    {actions.length ? (
                      <div className="flex flex-wrap gap-3">
                        {actions.map((kind) => (
                          <Button
                            key={kind}
                            type="button"
                            variant="outline"
                            disabled={working}
                            onClick={() => {
                              setError(null)
                              setConfirmation({ kind, receipt, requestId: crypto.randomUUID() })
                            }}
                          >
                            {actionLabel(kind, receipt)}
                          </Button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Este pedido precisa ser conferido novamente antes de uma decisão.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {view.page.nextCursor ? (
              <Button
                type="button"
                className={SECONDARY_ACTION}
                disabled={loading || working}
                onClick={() => void read(undefined, view.page.nextCursor ?? undefined)}
              >
                Ver mais pedidos
              </Button>
            ) : null}
            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-sm text-muted-foreground">
                Você pode sair da gestão quando outro responsável com acesso válido permanecer. A
                saída não muda quem paga pela família.
              </p>
              <Button
                type="button"
                variant="outline"
                disabled={loading || working || !view.canLeave}
                onClick={() => {
                  setError(null)
                  setConfirmation({ kind: 'leave', requestId: crypto.randomUUID() })
                }}
              >
                Sair da gestão
              </Button>
              {!view.canLeave ? (
                <p className="text-sm text-muted-foreground">
                  É necessário outro responsável com acesso válido para você sair.
                </p>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
      <ConfirmDialog
        open={confirmation !== null}
        onClose={() => {
          if (!working) setConfirmation(null)
        }}
        title={
          confirmation
            ? actionLabel(
                confirmation.kind,
                'receipt' in confirmation ? confirmation.receipt : undefined,
              )
            : ''
        }
        message={
          confirmation?.kind === 'approve' && confirmation.receipt.kind === 'permissions'
            ? 'Somente as permissões apresentadas no pedido ficarão ativas. Seu vínculo de responsabilidade continua preservado.'
            : confirmation?.kind === 'approve' || confirmation?.kind === 'leave'
              ? `Você deixará de acompanhar ${profile.label} por este vínculo. O outro responsável permanece, e o perfil e o histórico continuam preservados.`
              : confirmation?.kind === 'decline'
                ? 'Seu acompanhamento continuará ativo. A outra pessoa não pode concluir este pedido por você.'
                : 'O pedido será encerrado sem alterar os responsáveis atuais.'
        }
        confirmText={
          confirmation
            ? actionLabel(
                confirmation.kind,
                'receipt' in confirmation ? confirmation.receipt : undefined,
              )
            : 'Confirmar'
        }
        confirmVariant={
          (confirmation?.kind === 'approve' && confirmation.receipt.kind !== 'permissions') ||
          confirmation?.kind === 'leave'
            ? 'destructive'
            : 'default'
        }
        onConfirm={confirm}
      >
        <GuardianFeedback code={error} loginHref={loginHref} />
      </ConfirmDialog>
    </ParentSection>
  )
}
