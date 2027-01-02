'use client'

import { learnerRemovalCancelable } from '@sistemazero/core/account-removal/learner-view'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { useId, useState } from 'react'
import { AuthAlert, LiveMessage } from '@/components/community/auth/auth-fields'
import {
  ConfirmarLink,
  useConfirmarQueEVoce,
} from '@/components/familia/confirmar/confirmar-dialogo'
import { aquiAgora, confirmarHref } from '@/lib/confirmar'
import { useInterativo } from '@/lib/use-interativo'
import type { LearnerRemovalClient } from './removal-client'
import { useLearnerRemoval } from './use-learner-removal'

export function LearnerRemovalPanel({
  scope,
  client,
  title,
  description,
  warning,
  name = null,
}: {
  scope: string
  client: LearnerRemovalClient
  title: string
  description: string
  warning: string
  /** O nome da criança, para o "Você pediu" do "Confirme que é você". */
  name?: string | null
}) {
  const pronto = useInterativo()
  const flow = useLearnerRemoval(scope, client)
  const [open, setOpen] = useState(false),
    [understood, setUnderstood] = useState(false)
  const id = useId()
  const removal = flow.view.phase === 'ready' ? flow.view.removal : null
  const live = removal && ['scheduled', 'erasing', 'review'].includes(removal.state)
  // Mesa da família, lote 7: o login recente abre o "Confirme que é você" por cima da tela; o link
  // para a página fica como reserva sem JS. Confirmado, o MESMO pedido segue (a exclusão repete a
  // mesma `operationId`, e desistir é pela operação aberta); sem o pedido à vista, só relê o estado.
  const confirmar = useConfirmarQueEVoce()
  const [ultimo, setUltimo] = useState<'request' | 'cancel'>('request')
  const acao = ultimo === 'cancel' ? 'desistir-exclusao' : 'excluir-perfil'
  async function continuar() {
    if (ultimo === 'cancel' && removal) {
      await flow.write('cancel', removal.operationId)
      return
    }
    if (ultimo === 'request' && open && understood) {
      if (await flow.write('request')) {
        setOpen(false)
        setUnderstood(false)
      }
      return
    }
    await flow.load()
  }
  if (flow.error?.disabled && !open && !removal) return null
  const error = flow.error ? (
    <AuthAlert tone="error">
      {flow.error.message}
      {flow.error.reauthenticate ? (
        <>
          {' '}
          <ConfirmarLink
            className="underline"
            href={confirmarHref(aquiAgora(), acao)}
            onAbrir={() => confirmar.pedir({ tipo: acao, crianca: name }, () => void continuar())}
          />
        </>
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
          disabled={!pronto || flow.busy}
          onClick={() => {
            setUltimo('cancel')
            void flow.write('cancel', removal.operationId)
          }}
        >
          Desistir da exclusão
        </Button>
      ) : null}
      {!live && removal?.state !== 'finalized' ? (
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
        disabled={!pronto || flow.busy}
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
            <Button
              variant="secondary"
              disabled={!pronto || flow.busy}
              onClick={() => setOpen(false)}
            >
              Voltar
            </Button>
            <Button
              variant="destructive"
              disabled={flow.busy || !understood}
              onClick={async () => {
                setUltimo('request')
                if (await flow.write('request')) {
                  setOpen(false)
                  setUnderstood(false)
                }
              }}
            >
              {flow.busy ? 'Pedindo…' : 'Pedir a exclusão'}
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
            disabled={!pronto || flow.busy}
            onChange={(event) => setUnderstood(event.target.checked)}
          />
          <span>Entendi o prazo de 7 dias e que não há volta após o início do apagamento.</span>
        </label>
      </Dialog>
      {confirmar.dialogo}
    </section>
  )
}
