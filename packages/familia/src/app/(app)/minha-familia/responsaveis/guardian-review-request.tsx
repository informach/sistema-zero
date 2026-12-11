'use client'

import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import type { GuardianManagementView } from '@sistemazero/core/family-identity/guardian-management'
import {
  type GuardianReviewReceipt,
  GuardianReviewReceiptSchema,
  type OpenGuardianDispute,
} from '@sistemazero/core/family-identity/guardian-review'
import { Button } from '@sistemazero/ui/button'
import { ConfirmDialog } from '@sistemazero/ui/confirm-dialog'
import { useEffect, useId, useRef, useState } from 'react'
import { apiSend } from '@/lib/api'
import { ParentSection } from '../_components/parent-ui'
import { GuardianFeedback, guardianErrorCode } from './guardian-ui'

type Guardian = GuardianManagementView['guardians'][number]
type Operation = OpenGuardianDispute['operation']
type Confirmation = { target: Guardian; operation: Operation; requestId: string }
const SELECT_CLASS =
  'min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50'

export function GuardianReviewRequest({
  profile,
  userId,
  guardians,
  onCreated,
}: {
  profile: GuardedProfileSummary
  userId: string
  guardians: GuardianManagementView['guardians']
  onCreated?: (receipt: GuardianReviewReceipt) => void
}) {
  const [operation, setOperation] = useState<Operation>('end_guardianship'),
    [selected, setSelected] = useState(''),
    [working, setWorking] = useState(false),
    [error, setError] = useState<string | null>(null),
    [notice, setNotice] = useState<string | null>(null),
    [confirmation, setConfirmation] = useState<Confirmation | null>(null),
    mounted = useRef(true),
    id = useId()
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const targets = guardians.filter(
    (guardian) =>
      guardian.userId !== userId && (operation === 'invalidate_authority' || guardian.current),
  )
  const target = targets.find((guardian) => guardian.userId === selected)
  const loginHref = `/minha-familia/confirmar?next=${encodeURIComponent(`/minha-familia/responsaveis?perfil=${profile.profileId}`)}`
  async function confirm() {
    if (!confirmation || working) return
    const command = confirmation
    setWorking(true)
    setError(null)
    setNotice(null)
    try {
      const receipt = GuardianReviewReceiptSchema.parse(
        await apiSend<unknown>(
          `/api/familia/children/${profile.profileId}/guardian-disputes`,
          'POST',
          {
            targetUserId: command.target.userId,
            operation: command.operation,
            expectedGuardianVersion: command.target.authorizationVersion,
            requestId: command.requestId,
          },
        ),
      )
      if (
        receipt.caseId !== command.requestId ||
        receipt.profileId !== profile.profileId ||
        receipt.targetUserId !== command.target.userId ||
        receipt.operation !== command.operation
      )
        throw new Error('Recibo incompatível.')
      if (!mounted.current) return
      setConfirmation(null)
      setNotice(
        'Solicitação enviada para análise. Os responsáveis continuam com seus vínculos atuais.',
      )
      onCreated?.(receipt)
    } catch (cause) {
      if (mounted.current) setError(guardianErrorCode(cause))
    } finally {
      if (mounted.current) setWorking(false)
    }
  }
  return (
    <ParentSection title="Análise pela equipe">
      <div className="sz-card space-y-4 p-5 md:p-6" aria-busy={working}>
        <p className="text-sm text-muted-foreground">
          Quando houver disputa ou suspeita de identidade incorreta, peça uma análise. A equipe
          poderá pedir informações pelo atendimento. Este pedido não retira ninguém da gestão.
        </p>
        <GuardianFeedback code={error} loginHref={loginHref} />
        {notice ? (
          <p role="status" className="text-sm">
            {notice}
          </p>
        ) : null}
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (target && !working) {
              setError(null)
              setConfirmation({ target, operation, requestId: crypto.randomUUID() })
            }
          }}
        >
          <div className="space-y-2">
            <label htmlFor={`${id}-operation`} className="block text-sm font-medium">
              O que precisa ser conferido?
            </label>
            <select
              id={`${id}-operation`}
              className={SELECT_CLASS}
              disabled={working}
              value={operation}
              onChange={(event) => {
                const value = event.target.value
                if (value === 'end_guardianship' || value === 'invalidate_authority') {
                  setOperation(value)
                  setSelected('')
                }
              }}
            >
              <option value="end_guardianship">Disputa sobre o vínculo de responsável</option>
              <option value="invalidate_authority">
                Suspeita sobre a identidade usada na gestão
              </option>
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor={`${id}-target`} className="block text-sm font-medium">
              Responsável a conferir
            </label>
            <select
              id={`${id}-target`}
              className={SELECT_CLASS}
              disabled={working || targets.length === 0}
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
            >
              <option value="">Selecione uma pessoa</option>
              {targets.map((guardian) => (
                <option key={guardian.userId} value={guardian.userId}>
                  {guardian.label}
                  {guardian.current ? '' : ' — vínculo encerrado ou indisponível'}
                </option>
              ))}
            </select>
          </div>
          {targets.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Não há outro vínculo disponível nesta lista. Carregue os demais responsáveis ou
              procure o atendimento para recuperação.
            </p>
          ) : null}
          <Button type="submit" disabled={working || !target}>
            Pedir análise da equipe
          </Button>
        </form>
      </div>
      <ConfirmDialog
        open={confirmation !== null}
        onClose={() => {
          if (!working) setConfirmation(null)
        }}
        title="Pedir análise de responsabilidade?"
        message={`A equipe vai conferir o vínculo de ${confirmation?.target.label ?? 'esta pessoa'} com ${profile.label}. O envio não altera as permissões nem encerra a gestão.`}
        confirmText="Enviar para análise"
        onConfirm={confirm}
      >
        <GuardianFeedback code={error} loginHref={loginHref} />
      </ConfirmDialog>
    </ParentSection>
  )
}
