'use client'

import {
  type GuardianInvitationPreview,
  GuardianInvitationPreviewSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import {
  forgetGuardianInvitation,
  readGuardianInvitation,
} from '@sistemazero/member-shell/lib/guardian-invitation-link'
import { Button } from '@sistemazero/ui/button'
import { Check, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { z } from 'zod'
import { apiSend } from '@/lib/api'
import { GUARDIAN_INVITATION_ACCEPT, loginHref } from '@/lib/login-next'
import { PRIMARY_ACTION, SECONDARY_ACTION } from '../../_components/parent-actions'
import { GuardianFeedback, guardianErrorCode, PermissionList } from '../guardian-ui'

const GUARDIAN_INVITATION_LOGIN = loginHref(GUARDIAN_INVITATION_ACCEPT)

/**
 * O aceite do convite de outro responsável (vindo do Kids, proposta Família #32): a prévia (quem
 * convidou, a criança, as permissões e o prazo), a confirmação explícita e o aceite pela conta
 * adulta própria. O convite fica só na aba e é esquecido no fim.
 */
export function GuardianInvitationAcceptCard() {
  const [token, setToken] = useState<string | null>(null),
    [preview, setPreview] = useState<GuardianInvitationPreview | null>(null),
    [loading, setLoading] = useState(true),
    [working, setWorking] = useState(false),
    [accepted, setAccepted] = useState<string | null>(null),
    [error, setError] = useState<string | null>(null),
    [acknowledged, setAcknowledged] = useState(false),
    [requestId] = useState(() => crypto.randomUUID()),
    clearStored = useCallback(() => {
      try {
        forgetGuardianInvitation(window.sessionStorage)
      } catch {
        setError('INVITATION_STORAGE_CLEAR')
      }
    }, []),
    finish = useCallback(
      (profileId: string) => {
        setAccepted(profileId)
        setToken(null)
        clearStored()
      },
      [clearStored],
    ),
    load = useCallback(
      async (secret: string, signal?: AbortSignal) => {
        setLoading(true)
        setError(null)
        setPreview(null)
        setAcknowledged(false)
        try {
          const view = GuardianInvitationPreviewSchema.parse(
            await apiSend<unknown>(
              '/api/familia/guardian-invitations/preview',
              'POST',
              { token: secret },
              undefined,
              { signal },
            ),
          )
          if (signal?.aborted) return
          setPreview(view)
          if (view.state === 'accepted') finish(view.profileId)
        } catch (cause) {
          if (!signal?.aborted) setError(guardianErrorCode(cause))
        } finally {
          if (!signal?.aborted) setLoading(false)
        }
      },
      [finish],
    )
  useEffect(() => {
    const controller = new AbortController()
    try {
      const secret = readGuardianInvitation(window.sessionStorage)
      setToken(secret)
      if (secret) void load(secret, controller.signal)
      else setLoading(false)
    } catch {
      setError('STORAGE_UNAVAILABLE')
      setLoading(false)
    }
    return () => controller.abort()
  }, [load])
  async function accept() {
    if (!token || !preview || !acknowledged || working) return
    setWorking(true)
    setError(null)
    try {
      const receipt = z
        .strictObject({
          profileId: IdentityUuidSchema,
          authorizationVersion: z.number().int().positive(),
        })
        .parse(
          await apiSend<unknown>('/api/familia/guardian-invitations/accept', 'POST', {
            token,
            requestId,
          }),
        )
      if (receipt.profileId !== preview.profileId) throw new Error('Unexpected invitation profile')
      finish(receipt.profileId)
    } catch (cause) {
      setError(guardianErrorCode(cause))
    } finally {
      setWorking(false)
    }
  }
  if (accepted)
    return (
      <div className="sz-card max-w-2xl space-y-5 p-6 sm:p-8">
        <Check className="size-9 text-primary" aria-hidden="true" />
        <h2 className="sz-h3">Seu vínculo está confirmado</h2>
        <p className="text-muted-foreground">
          Agora você pode acompanhar esta criança com as permissões do convite. A criança continua
          com o mesmo perfil e histórico.
        </p>
        <GuardianFeedback code={error} loginHref={GUARDIAN_INVITATION_LOGIN} />
        <Link
          className={`${PRIMARY_ACTION} inline-flex`}
          href={`/minha-familia/responsaveis?perfil=${encodeURIComponent(accepted)}`}
        >
          Ver meu acesso
        </Link>
      </div>
    )
  return (
    <div className="sz-card max-w-2xl space-y-5 p-6 sm:p-8" aria-busy={loading || working}>
      <ShieldCheck className="size-8 text-primary" aria-hidden="true" />
      <GuardianFeedback code={error} loginHref={GUARDIAN_INVITATION_LOGIN} />
      {loading ? (
        <p role="status">Conferindo convite e permissões…</p>
      ) : !token ? (
        <div className="space-y-3">
          <h2 className="sz-h3">Abra novamente o link do convite</h2>
          <p className="text-muted-foreground">
            Não encontramos um convite guardado nesta aba. Abra o link enviado pelo responsável para
            continuar.
          </p>
        </div>
      ) : !preview ? (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Não foi possível confirmar este convite. Confira o email usado para entrar. Um convite
            retirado ou expirado precisa ser substituído pelo responsável.
          </p>
          <Button type="button" className={SECONDARY_ACTION} onClick={() => void load(token)}>
            Conferir novamente
          </Button>
        </div>
      ) : (
        <>
          <div>
            <p className="text-sm text-muted-foreground">
              {preview.inviterLabel} convidou você para acompanhar
            </p>
            <h2 className="sz-h3 mt-2">{preview.profileLabel}</h2>
          </div>
          <div className="space-y-3">
            <h3 className="font-semibold">O que você poderá fazer</h3>
            <PermissionList permissions={preview.permissions} />
          </div>
          <p className="text-sm text-muted-foreground">
            Válido até{' '}
            {new Intl.DateTimeFormat('pt-BR', {
              dateStyle: 'medium',
              timeZone: 'America/Sao_Paulo',
            }).format(new Date(preview.expiresAt))}
            . Este vínculo não cria outra conta para a criança, não compra assinatura e não
            transfere a gestão financeira da família.
          </p>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border p-4 text-sm">
            <input
              className="mt-0.5 size-4 shrink-0 accent-primary"
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
              disabled={working}
            />
            Conferi a criança e as permissões e quero aceitar este vínculo de acompanhamento.
          </label>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              className={PRIMARY_ACTION}
              disabled={!acknowledged || working}
              onClick={() => void accept()}
            >
              {working ? 'Confirmando…' : 'Aceitar convite'}
            </Button>
            <Button
              type="button"
              className={SECONDARY_ACTION}
              disabled={working}
              onClick={() => void load(token)}
            >
              Atualizar estado
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={working}
              onClick={() => {
                setToken(null)
                setPreview(null)
                clearStored()
              }}
            >
              Sair deste convite
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
