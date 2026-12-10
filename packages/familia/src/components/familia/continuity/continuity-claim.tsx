'use client'

import { FAMILY_CONTINUITY_ACKNOWLEDGEMENT } from '@sistemazero/core/family-continuity'
import { useId } from 'react'
import { AuthAlert, CodeInput, Field, LiveMessage } from '@/components/community/auth/auth-fields'
import { useContinuityClaim } from './use-continuity-claim'

/** Componente preparado para a página protegida, com a identidade da sessão própria do servidor. */
export function ContinuityClaim({ userId }: { userId: string }) {
  return <ContinuityClaimForUser key={userId} userId={userId} />
}

function ContinuityClaimForUser({ userId }: { userId: string }) {
  const flow = useContinuityClaim(userId)
  const id = useId()
  return (
    <section className="flex flex-col gap-5" aria-busy={flow.busy}>
      <h1 className="sz-h2">Seu perfil, com seu acesso</h1>
      <LiveMessage message={flow.notice} />
      {flow.error ? <AuthAlert tone="error">{flow.error}</AuthAlert> : null}
      {flow.view.kind === 'loading' ? (
        <p role="status">Conferindo o convite…</p>
      ) : flow.view.kind === 'missing' ? (
        <p role="status">Abra novamente o link enviado pelo responsável nesta aba.</p>
      ) : flow.view.kind === 'session_changed' ? (
        <p role="alert">A conta mudou em outra aba. Reabra esta página na sua própria conta.</p>
      ) : flow.view.kind === 'unavailable' ? (
        <button
          type="button"
          className="sz-btn-outline self-start"
          onClick={() => void flow.preview()}
          disabled={flow.busy}
        >
          Conferir de novo
        </button>
      ) : flow.view.kind === 'completed' ? (
        <div role="status">
          <h2 className="font-bold text-xl">Seu acesso próprio está confirmado</h2>
          <p>
            O perfil e o histórico continuam com você. O acompanhamento dos responsáveis depende das
            permissões que você escolher.
          </p>
        </div>
      ) : (
        <form
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault()
            void flow.claim()
          }}
        >
          <div>
            <h2 className="font-bold text-xl">{flow.view.profile.label}</h2>
            <p>Vínculo confirmado por {flow.view.profile.confirmedBy}.</p>
          </div>
          <p>
            Confira se este é o seu perfil. A confirmação preserva seu histórico e não contrata um
            plano. A permanência no plano familiar pode continuar até os 24 anos completos.
          </p>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={flow.acknowledged}
              disabled={flow.busy}
              onChange={(event) => flow.setAcknowledged(event.target.checked)}
              className="mt-1 size-5"
            />
            <span>{FAMILY_CONTINUITY_ACKNOWLEDGEMENT}</span>
          </label>
          <button
            type="button"
            className="sz-btn-outline self-start"
            onClick={() => void flow.requestCode()}
            disabled={flow.busy}
          >
            Enviar código para meu e-mail
          </button>
          <Field id={`${id}-code`} label="Código recebido no seu e-mail">
            <CodeInput id={`${id}-code`} value={flow.code} onChange={flow.setCode} />
          </Field>
          <button
            type="submit"
            className="sz-btn self-start"
            disabled={flow.busy || !flow.acknowledged || !/^\d{6}$/.test(flow.code)}
          >
            Confirmar meu acesso próprio
          </button>
        </form>
      )}
    </section>
  )
}
