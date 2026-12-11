'use client'

import {
  PROFILE_GUARDIAN_PERMISSIONS,
  type ProfileGuardianPermission,
} from '@sistemazero/core/family-identity'
import {
  type GuardianReviewOperation,
  GuardianReviewOperationSchema,
  GuardianReviewPreviewSchema,
  type GuardianReviewReceipt,
  GuardianReviewReceiptSchema,
  type PrepareGuardianReview,
  PrepareGuardianReviewSchema,
} from '@sistemazero/core/family-identity/guardian-review'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { useEffect, useId, useRef, useState } from 'react'
import { apiSend } from '@/lib/api'
import { GUARDIAN_PERMISSION_LABELS } from '@/lib/guardianship-policies'
import { type GuardianReviewChoice, GuardianReviewLookup } from './guardian-review-lookup'
import { guardianReviewFailure, useGuardianReviewRead } from './use-guardian-review-read'

/** Selecionar e preparar abre um caso pendente. A decisão e o aceite continuam separados. */
export function GuardianReviewPreparation({
  documentSessionId,
  onCreated,
  disabled,
  onRequestStepUp,
}: {
  documentSessionId: string
  onCreated: (receipt: GuardianReviewReceipt) => void
  disabled: boolean
  onRequestStepUp: (afterConfirmation?: () => void) => void
}) {
  const [profile, setProfile] = useState<GuardianReviewChoice | null>(null),
    [person, setPerson] = useState<GuardianReviewChoice | null>(null),
    [operation, setOperation] = useState<GuardianReviewOperation | ''>(''),
    [reason, setReason] = useState<'recovery' | 'dispute'>('recovery'),
    [permissions, setPermissions] = useState<ProfileGuardianPermission[]>([]),
    [confirmed, setConfirmed] = useState(false),
    [pending, setPending] = useState<PrepareGuardianReview | null>(null),
    [working, setWorking] = useState(false),
    [completed, setCompleted] = useState(false),
    [message, setMessage] = useState<string | null>(null),
    id = useId(),
    mounted = useRef(true),
    inFlight = useRef(false),
    { load, reload, setLoad } = useGuardianReviewRead(
      profile && person
        ? `/api/guardian-review-cases/preview?${new URLSearchParams({ profileId: profile.id, targetUserId: person.id })}`
        : null,
      GuardianReviewPreviewSchema,
      documentSessionId,
    ),
    preview =
      load.state === 'ready' &&
      load.data.profileId === profile?.id &&
      load.data.targetUserId === person?.id
        ? load.data
        : null,
    locked = disabled || working || pending !== null || completed
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  useEffect(() => {
    if (load.state === 'error' && load.code === 'PARENT_REAUTH_REQUIRED')
      onRequestStepUp(() => void reload())
  }, [load, onRequestStepUp, reload])

  function resetProposal() {
    setOperation('')
    setPermissions([])
    setConfirmed(false)
    setPending(null)
    setMessage(null)
    setCompleted(false)
  }
  async function prepare() {
    if (
      inFlight.current ||
      disabled ||
      !preview ||
      preview.parentalStage === 'adult' ||
      !operation ||
      !confirmed
    )
      return
    const parsed = PrepareGuardianReviewSchema.safeParse(
      pending ?? {
        profileId: preview.profileId,
        targetUserId: preview.targetUserId,
        expectedGuardianVersion: preview.expectedGuardianVersion,
        reason,
        operation,
        permissions: operation === 'recognize_guardianship' ? permissions : [],
        requestId: crypto.randomUUID(),
      },
    )
    if (!parsed.success) {
      setMessage('Confira a alteração, a pessoa, o perfil e as permissões selecionados.')
      return
    }
    const command = parsed.data
    inFlight.current = true
    setWorking(true)
    setPending(command)
    setMessage(null)
    try {
      const receipt = GuardianReviewReceiptSchema.parse(
        await apiSend<unknown>('/api/guardian-review-cases', 'POST', command, {
          documentSessionId,
        }),
      )
      if (
        receipt.caseId !== command.requestId ||
        receipt.profileId !== command.profileId ||
        receipt.targetUserId !== command.targetUserId
      )
        throw new Error('Recibo incompatível.')
      if (!mounted.current) return
      setPending(null)
      setCompleted(true)
      setMessage('Caso preparado para análise. Nenhum vínculo ou acesso foi alterado.')
      onCreated(receipt)
    } catch (cause) {
      if (!mounted.current) return
      const error = guardianReviewFailure(cause)
      setMessage(error.message)
      if (error.code === 'PARENT_REAUTH_REQUIRED') onRequestStepUp()
      if (error.code === 'GUARDIAN_VERSION_CONFLICT') {
        setPending(null)
        setConfirmed(false)
        setLoad({ state: 'error', code: error.code, message: error.message })
      }
    } finally {
      inFlight.current = false
      if (mounted.current) setWorking(false)
    }
  }
  return (
    <Card className="space-y-5 p-5 md:p-6" aria-busy={working}>
      <h2 className="text-lg font-semibold">Preparar análise excepcional</h2>
      <p className="text-sm">
        Use em disputa, recuperação ou suspeita de identidade. A retirada comum de um responsável
        segue a concordância dos dois na Família. Preparar um caso não é aprovar a alteração.
      </p>
      <div className="grid gap-5 md:grid-cols-2">
        <GuardianReviewLookup
          kind="profile"
          documentSessionId={documentSessionId}
          selected={profile}
          disabled={locked}
          onSelect={(choice) => {
            resetProposal()
            setProfile(choice)
          }}
        />
        <GuardianReviewLookup
          kind="person"
          documentSessionId={documentSessionId}
          selected={person}
          disabled={locked}
          onSelect={(choice) => {
            resetProposal()
            setPerson(choice)
          }}
        />
      </div>
      {load.state === 'loading' ? <p role="status">Conferindo a seleção…</p> : null}
      {load.state === 'error' ? (
        <div className="space-y-2">
          <p role="alert">{load.message}</p>
          <Button
            variant="outline"
            disabled={disabled || working}
            onClick={() => {
              resetProposal()
              void reload()
            }}
          >
            Conferir seleção novamente
          </Button>
        </div>
      ) : null}
      {message ? <p role="status">{message}</p> : null}
      {preview && !completed ? (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void prepare()
          }}
        >
          <p className="[overflow-wrap:anywhere]">
            Perfil: <strong>{preview.profileLabel}</strong> · Pessoa:{' '}
            <strong>{preview.targetLabel}</strong>
          </p>
          {preview.parentalStage === 'adult' ? (
            <p role="alert">
              Este perfil já tem autonomia adulta. Esta análise não concede gestão parental de
              maiores de 18 anos.
            </p>
          ) : null}
          {preview.parentalStage === 'unknown' ? (
            <p>O nascimento precisa ser regularizado antes de qualquer aprovação.</p>
          ) : null}
          <fieldset disabled={locked || preview.parentalStage === 'adult'} className="space-y-4">
            <div className="space-y-1">
              <label className="block text-sm font-semibold" htmlFor={`${id}-operation`}>
                Alteração a analisar
              </label>
              <select
                className="min-h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm"
                id={`${id}-operation`}
                value={operation}
                onChange={(event) => {
                  const parsed = GuardianReviewOperationSchema.safeParse(event.target.value)
                  setOperation(parsed.success ? parsed.data : '')
                  setPermissions([])
                  setConfirmed(false)
                }}
              >
                <option value="">Selecione a alteração</option>
                <option value="recognize_guardianship" disabled={!preview.targetActive}>
                  Reconhecer responsabilidade
                </option>
                <option
                  value="end_guardianship"
                  disabled={!preview.currentGuardian || preview.expectedGuardianVersion === null}
                >
                  Encerrar vínculo
                </option>
                <option
                  value="invalidate_authority"
                  disabled={
                    !preview.hasConfirmedAuthority || preview.expectedGuardianVersion === null
                  }
                >
                  Invalidar prova e vínculos derivados
                </option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-sm font-semibold" htmlFor={`${id}-reason`}>
                Motivo da análise
              </label>
              <select
                className="min-h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm"
                id={`${id}-reason`}
                value={reason}
                onChange={(event) => {
                  const value = event.target.value
                  if (value === 'dispute' || value === 'recovery') setReason(value)
                }}
              >
                <option value="recovery">Recuperação de responsabilidade</option>
                <option value="dispute">Disputa ou suspeita de identidade</option>
              </select>
            </div>
            {operation === 'recognize_guardianship' ? (
              <fieldset className="space-y-2">
                <legend className="mb-2 font-semibold">Permissões a conferir</legend>
                {PROFILE_GUARDIAN_PERMISSIONS.map((permission) => (
                  <label key={permission} className="flex min-h-11 items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={permissions.includes(permission)}
                      onChange={(event) =>
                        setPermissions((values) =>
                          event.target.checked
                            ? [...values, permission]
                            : values.filter((value) => value !== permission),
                        )
                      }
                    />
                    <span>{GUARDIAN_PERMISSION_LABELS[permission]}</span>
                  </label>
                ))}
                <p className="text-sm">
                  A equipe ainda precisa revisar; depois a pessoa precisa aceitar pela própria
                  conta.
                </p>
              </fieldset>
            ) : null}
            <label className="flex min-h-11 items-start gap-2">
              <input
                type="checkbox"
                className="mt-1"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
              />
              <span>Conferi que selecionei a pessoa e o perfil corretos.</span>
            </label>
          </fieldset>
          {pending ? (
            <p className="text-sm">
              A resposta anterior não confirmou a conclusão. Repetir conserva a seleção e o mesmo
              pedido.
            </p>
          ) : null}
          <Button
            type="submit"
            className="h-auto min-h-11 max-w-full whitespace-normal py-2"
            disabled={
              disabled ||
              working ||
              preview.parentalStage === 'adult' ||
              !confirmed ||
              !operation ||
              (operation === 'recognize_guardianship' && permissions.length === 0)
            }
          >
            {working
              ? 'Preparando…'
              : pending
                ? 'Repetir o mesmo pedido'
                : 'Preparar caso para análise'}
          </Button>
        </form>
      ) : null}
      {completed ? (
        <Button
          variant="outline"
          onClick={() => {
            resetProposal()
            setProfile(null)
            setPerson(null)
          }}
        >
          Preparar outra análise
        </Button>
      ) : null}
    </Card>
  )
}
