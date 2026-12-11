'use client'

import { learnerRemovalCancelable } from '@sistemazero/core/account-removal/learner-view'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { useId, useState } from 'react'
import { AuthAlert, LiveMessage } from '@/components/community/auth/auth-fields'
import type { LearnerRemovalClient } from './removal-client'
import { useLearnerRemoval } from './use-learner-removal'

export function LearnerRemovalPanel({
  scope,
  client,
  title,
  description,
  warning,
  canRequest = true,
}: {
  scope: string
  client: LearnerRemovalClient
  title: string
  description: string
  warning: string
  canRequest?: boolean
}) {
  const flow = useLearnerRemoval(scope, client)
  const [open, setOpen] = useState(false),
    [understood, setUnderstood] = useState(false)
  const id = useId()
  const removal = flow.view.phase === 'ready' ? flow.view.removal : null
  const live =
    removal && ['awaiting_consents', 'scheduled', 'erasing', 'review'].includes(removal.state)
  const confirmationHref = `/minha-familia/confirmar?next=${encodeURIComponent(typeof window === 'undefined' ? '/minha-familia' : `${window.location.pathname}${window.location.search}`)}`
  const error = flow.error ? (
    <AuthAlert tone="error">
      {flow.error.message}
      {flow.error.reauthenticate ? (
        <a className="underline" href={confirmationHref}>
          {' '}
          Confirmar meu acesso
        </a>
      ) : null}
    </AuthAlert>
  ) : null
  if (flow.changed)
    return (
      <p role="alert">
        A sessão mudou. Reabra esta página na sua própria conta para conferir a exclusão.
      </p>
    )
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-3 rounded-2xl border p-5"
      aria-busy={flow.busy}
    >
      <h2 id={id} className="sz-display font-extrabold text-lg">
        Excluir o perfil definitivamente
      </h2>
      <LiveMessage message={flow.notice} />
      {!open ? error : null}
      {flow.view.phase === 'loading' ? <p role="status">Conferindo a exclusão…</p> : null}
      {removal?.state === 'awaiting_consents' ? (
        <>
          <p role="status">
            Aguardando a confirmação dos responsáveis afetados: {removal.consent.confirmed} de{' '}
            {removal.consent.required}. O perfil e o histórico continuam disponíveis. Os sete dias
            começam após a última confirmação.
          </p>
          {removal.consent.canConfirm ? (
            <Button
              variant="destructive"
              className="min-h-11 rounded-full px-4"
              disabled={flow.busy}
              onClick={() => {
                setUnderstood(false)
                setOpen(true)
              }}
            >
              Conferir e confirmar a exclusão
            </Button>
          ) : (
            <p>Você já confirmou este pedido.</p>
          )}
        </>
      ) : null}
      {removal?.state === 'scheduled' ? (
        <p role="status">
          Exclusão marcada para{' '}
          {new Intl.DateTimeFormat('pt-BR', {
            timeZone: 'America/Sao_Paulo',
            dateStyle: 'long',
          }).format(new Date(removal.eraseAfter))}
          . Até o prazo, você pode desistir.
        </p>
      ) : null}
      {removal?.state === 'review' ? (
        <p role="status">A exclusão precisa de conferência da equipe antes de continuar.</p>
      ) : removal?.state === 'erasing' ? (
        <p role="status">O apagamento está em andamento e não pode ser desfeito.</p>
      ) : removal?.state === 'finalized' ? (
        <p role="status">O apagamento foi concluído. Este é o recibo da exclusão.</p>
      ) : null}
      {removal && learnerRemovalCancelable(removal, new Date()) ? (
        <Button
          className="min-h-11 rounded-full px-4"
          variant="secondary"
          disabled={flow.busy}
          onClick={() => void flow.write('cancel', removal.operationId)}
        >
          Desistir da exclusão
        </Button>
      ) : null}
      {!live && removal?.state !== 'finalized' && canRequest ? (
        <>
          <p className="text-muted-foreground text-sm">{description}</p>
          <Button
            className="min-h-11 rounded-full px-4"
            variant="destructive"
            disabled={flow.busy || flow.view.phase !== 'ready'}
            onClick={() => {
              setUnderstood(false)
              setOpen(true)
            }}
          >
            Excluir o perfil
          </Button>
        </>
      ) : null}
      <Button
        className="min-h-11 rounded-full px-4"
        variant="secondary"
        disabled={flow.busy}
        onClick={() => {
          setOpen(false)
          setUnderstood(false)
          void flow.load()
        }}
      >
        Conferir estado da exclusão
      </Button>
      <Dialog
        open={open}
        onClose={() => {
          if (!flow.busy) setOpen(false)
        }}
        title={title}
        footer={
          <div className="flex flex-wrap justify-end gap-2 [&_button]:min-h-11 [&_button]:rounded-full [&_button]:px-4">
            <Button variant="secondary" disabled={flow.busy} onClick={() => setOpen(false)}>
              Voltar
            </Button>
            <Button
              variant="destructive"
              disabled={flow.busy || !understood}
              onClick={async () => {
                if (await flow.write('request')) {
                  setOpen(false)
                  setUnderstood(false)
                }
              }}
            >
              {flow.busy
                ? 'Confirmando…'
                : removal?.state === 'awaiting_consents'
                  ? 'Confirmar minha concordância'
                  : 'Pedir a exclusão'}
            </Button>
          </div>
        }
      >
        <p>{warning}</p>
        {error}
        <label className="mt-3 flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            checked={understood}
            disabled={flow.busy}
            onChange={(event) => setUnderstood(event.target.checked)}
          />
          <span>Entendi o prazo de 7 dias e que não há volta após o início do apagamento.</span>
        </label>
      </Dialog>
    </section>
  )
}
