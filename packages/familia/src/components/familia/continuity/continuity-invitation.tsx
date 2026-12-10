'use client'

import {
  type FamilyContinuityDirectoryPage,
  type FamilyContinuityInvitationView,
  FamilyContinuityInvitationViewSchema,
} from '@sistemazero/core/family-continuity'
import { useEffect, useId, useRef, useState } from 'react'
import {
  PRIMARY_ACTION,
  SECONDARY_ACTION,
} from '@/app/(app)/minha-familia/_components/parent-actions'
import { ConfirmIdentityForm } from '@/app/(app)/minha-familia/confirmar/confirm-form'
import {
  AuthAlert,
  Field,
  inputClass,
  LiveMessage,
  looksLikeEmail,
} from '@/components/community/auth/auth-fields'
import { apiSend } from '@/lib/api'
import { continuityFailure } from './continuity-errors'

type Item = FamilyContinuityDirectoryPage['items'][number]
const BASE = '/api/familia/continuidade'

/** Convite nominal com segredo só em memória; refazer um pedido perdido conserva seu id. */
export function ContinuityInvitation({ item, onChanged }: { item: Item; onChanged(): void }) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [acknowledged, setAcknowledged] = useState(false)
  const [created, setCreated] = useState<FamilyContinuityInvitationView | null>(null)
  const [link, setLink] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<ReturnType<typeof continuityFailure> | null>(null)
  const [copied, setCopied] = useState(false)
  const [closedId, setClosedId] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const operation = useRef<{ email: string; requestId: string } | null>(null)
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  const invitationId =
    created?.requestId ??
    (item.invitation?.requestId !== closedId ? item.invitation?.requestId : undefined)
  const canWithdraw = created !== null || item.invitation?.canWithdraw === true

  async function invite() {
    const recipientEmail = email.trim().toLowerCase()
    if (pending.current || busy || !acknowledged || !looksLikeEmail(recipientEmail)) return
    const request =
      operation.current?.email === recipientEmail
        ? operation.current
        : { email: recipientEmail, requestId: crypto.randomUUID() }
    operation.current = request
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setFailure(null)
    try {
      const result = FamilyContinuityInvitationViewSchema.parse(
        await apiSend<unknown>(
          `${BASE}/convites`,
          'POST',
          {
            requestId: request.requestId,
            profileId: item.profileId,
            recipientEmail,
          },
          undefined,
          { signal: controller.signal },
        ),
      )
      if (controller.signal.aborted) return
      if (result.state !== 'pending') {
        setClosedId(result.requestId)
        setConfirmed(result.state === 'completed')
        operation.current = null
        onChanged()
        return
      }
      setCreated(result)
      // O fragmento não é enviado ao servidor ou usado como parâmetro de login.
      setLink(
        result.token ? `${window.location.origin}/continuidade#convite=${result.token}` : null,
      )
    } catch (cause) {
      if (!controller.signal.aborted) setFailure(continuityFailure(cause))
    } finally {
      if (pending.current === controller) pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  async function withdraw() {
    if (!invitationId || !canWithdraw || pending.current || busy) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setFailure(null)
    try {
      const result = FamilyContinuityInvitationViewSchema.parse(
        await apiSend<unknown>(
          `${BASE}/convites/retirar`,
          'POST',
          {
            profileId: item.profileId,
            invitationId,
          },
          undefined,
          { signal: controller.signal },
        ),
      )
      if (controller.signal.aborted) return
      setCreated(null)
      setClosedId(invitationId)
      setConfirmed(result.state === 'completed')
      setLink(null)
      setCopied(false)
      operation.current = null
      onChanged()
    } catch (cause) {
      if (!controller.signal.aborted) setFailure(continuityFailure(cause))
    } finally {
      if (pending.current === controller) pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  return (
    <article
      className="space-y-4 rounded-xl border bg-card p-5"
      aria-labelledby={`${id}-title`}
      aria-busy={busy}
    >
      <h2 id={`${id}-title`} className="font-bold text-lg">
        {item.label}
      </h2>
      {confirmed ? (
        <p role="status">
          O titular já confirmou a continuidade. A confirmação do vínculo não retira o acesso
          próprio dele; o acompanhamento depende das permissões que ele escolher.
        </p>
      ) : null}
      {failure ? <AuthAlert>{failure.message}</AuthAlert> : null}
      {failure?.reauthenticate ? (
        <ConfirmIdentityForm
          next="/minha-familia/continuidade"
          onConfirmed={() => {
            setFailure(null)
            void (invitationId ? withdraw() : invite())
          }}
        />
      ) : null}
      {confirmed ? null : invitationId ? (
        <div className="space-y-3">
          <p>
            A confirmação do vínculo está pronta. O titular precisa continuar com sua própria conta
            e confirmar o próprio contato.
          </p>
          {link ? (
            <>
              <Field
                id={`${id}-link`}
                label="Link para o titular"
                hint="Compartilhe em particular com a pessoa deste perfil. O link vence em sete dias."
              >
                <input
                  id={`${id}-link`}
                  className={inputClass()}
                  value={link}
                  readOnly
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby={`${id}-link-dica`}
                  onFocus={(event) => event.currentTarget.select()}
                />
              </Field>
              <button
                type="button"
                className={SECONDARY_ACTION}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link)
                    setCopied(true)
                  } catch {
                    setFailure({
                      message: 'Selecione e copie o link no campo acima.',
                      reauthenticate: false,
                    })
                  }
                }}
              >
                Copiar link
              </button>
              <LiveMessage>{copied ? 'Link copiado.' : ''}</LiveMessage>
            </>
          ) : canWithdraw ? (
            <p className="text-muted-foreground text-sm">
              O link é mostrado uma vez. Se ele não foi guardado, retire esta confirmação e gere
              outro.
            </p>
          ) : (
            <p className="text-muted-foreground text-sm">
              Outro responsável iniciou esta confirmação. Peça a ele o link destinado ao titular.
            </p>
          )}
          {canWithdraw ? (
            <button
              type="button"
              className={SECONDARY_ACTION}
              disabled={busy}
              onClick={() => void withdraw()}
            >
              {busy ? 'Aguarde…' : 'Retirar confirmação e invalidar o link'}
            </button>
          ) : null}
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void invite()
          }}
        >
          <Field
            id={`${id}-email`}
            label="E-mail próprio do titular"
            hint="Use o contato que a pessoa controla e utiliza na própria conta."
          >
            <input
              id={`${id}-email`}
              type="email"
              className={inputClass()}
              required
              maxLength={254}
              value={email}
              disabled={busy}
              autoComplete="off"
              aria-describedby={`${id}-email-dica`}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-1 size-5 shrink-0"
              checked={acknowledged}
              disabled={busy}
              onChange={(event) => setAcknowledged(event.target.checked)}
            />
            <span>
              Confirmo que este perfil pertence ao meu familiar. O titular confirmará o próprio
              contato e escolherá as permissões de acompanhamento.
            </span>
          </label>
          <button
            type="submit"
            className={PRIMARY_ACTION}
            disabled={busy || !acknowledged || !looksLikeEmail(email)}
          >
            {busy ? 'Confirmando…' : 'Confirmar vínculo e gerar link'}
          </button>
        </form>
      )}
    </article>
  )
}
