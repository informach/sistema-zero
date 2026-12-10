'use client'

import type { FamilyContinuityDirectoryPage } from '@sistemazero/core/family-continuity'
import { useId } from 'react'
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
import { useContinuityInvitation } from './use-continuity-invitation'

type Item = FamilyContinuityDirectoryPage['items'][number]

/** A confirmação nominal e o link destinado ao titular, sem controle da vida adulta. */
export function ContinuityInvitation({ item, onChanged }: { item: Item; onChanged(): void }) {
  const id = useId()
  const {
    email,
    setEmail,
    acknowledged,
    setAcknowledged,
    link,
    busy,
    failure,
    copied,
    confirmed,
    invitationId,
    canWithdraw,
    invite,
    withdraw,
    copy,
    reauthenticate,
  } = useContinuityInvitation(item, onChanged)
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
      {failure ? <AuthAlert tone="error">{failure.message}</AuthAlert> : null}
      {failure?.reauthenticate ? (
        <ConfirmIdentityForm next="/minha-familia/continuidade" onConfirmed={reauthenticate} />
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
              <button type="button" className={SECONDARY_ACTION} onClick={() => void copy()}>
                Copiar link
              </button>
              <LiveMessage message={copied ? 'Link copiado.' : ''} />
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
