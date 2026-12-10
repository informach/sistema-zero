'use client'

import type { LearnerRemovalView } from '@sistemazero/core/account-removal/learner'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { DIALOG_ACTIONS } from './remove-profile'

/**
 * Exclusão definitiva do perfil da criança (proposta Família, 06/12/2026). Só o responsável
 * principal pede; o perfil é bloqueado na hora e os dados são apagados depois de 7 dias, quando a
 * família não desiste. Quem decide é o Auth: a tela só mostra o estado, o texto e manda o pedido.
 */

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'America/Sao_Paulo',
})
export function removalDate(iso: string) {
  return dateFormat.format(new Date(iso))
}

type Failure = { code: string | null; message: string }

async function call(path: string, body?: unknown): Promise<LearnerRemovalView | null> {
  let response: Response
  try {
    response = await sessionFetch(path, {
      method: body === undefined && !path.endsWith('/cancelar') ? 'GET' : 'POST',
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      headers: { 'content-type': 'application/json' },
    })
  } catch {
    throw { code: null, message: 'Sem conexão. Tente de novo em instantes.' } satisfies Failure
  }
  const data = (await response.json().catch(() => null)) as {
    removal?: LearnerRemovalView | null
    error?: { code?: string; message?: string }
  } | null
  if (!response.ok)
    throw {
      code: data?.error?.code ?? null,
      message: data?.error?.message ?? 'Não foi possível concluir agora. Tente de novo.',
    } satisfies Failure
  return data?.removal ?? null
}

function showFailure(failure: unknown) {
  const error = failure as Failure
  if (error?.code === 'PARENT_REAUTH_REQUIRED') {
    const next = encodeURIComponent(window.location.pathname)
    toast.error('Por segurança, entre de novo para confirmar.', {
      action: {
        label: 'Entrar de novo',
        onClick: () => window.location.assign(`/minha-familia/confirmar?next=${next}`),
      },
    })
    return
  }
  toast.error(error?.message ?? 'Não foi possível concluir agora. Tente de novo.')
}

/** O texto que a família lê antes de pedir. */
export function removalWarning(name: string) {
  return `Tudo de ${name} será apagado: progresso, projetos, desenhos, jogos publicados, conquistas e o que fez no Arquipélago. ${name} deixa de entrar na hora. Os dados só são apagados depois de 7 dias, e até lá você pode desistir. Depois disso não há volta.`
}

/** Na página da criança: pedir a exclusão ou ver o estado dela. */
export function LearnerRemovalCard({ profileId, name }: { profileId: string; name: string }) {
  const [removal, setRemoval] = useState<LearnerRemovalView | null | undefined>(undefined)
  const [open, setOpen] = useState(false)
  const [understood, setUnderstood] = useState(false)
  const [busy, setBusy] = useState(false)
  const path = `/api/familia/children/${profileId}/exclusao`

  useEffect(() => {
    let alive = true
    call(path)
      .then((value) => {
        if (alive) setRemoval(value)
      })
      .catch(() => {
        if (alive) setRemoval(null)
      })
    return () => {
      alive = false
    }
  }, [path])

  async function request() {
    setBusy(true)
    try {
      setRemoval(await call(path, { operationId: crypto.randomUUID(), acknowledged: true }))
      setOpen(false)
      toast.success(`A exclusão de ${name} foi marcada.`)
    } catch (failure) {
      showFailure(failure)
    } finally {
      setBusy(false)
    }
  }

  async function cancel(operationId: string) {
    setBusy(true)
    try {
      setRemoval(await call(`${path}/${operationId}/cancelar`))
      toast.success(`${name} volta a entrar. Autorize de novo o aparelho.`)
    } catch (failure) {
      showFailure(failure)
    } finally {
      setBusy(false)
    }
  }

  const live = removal && ['scheduled', 'erasing', 'review'].includes(removal.state)
  return (
    <section
      aria-labelledby="exclusao-perfil"
      className="flex flex-col gap-3 rounded-2xl border p-5"
    >
      <h2 id="exclusao-perfil" className="sz-display font-extrabold text-lg">
        Excluir o perfil definitivamente
      </h2>
      {live && removal?.state === 'scheduled' ? (
        <>
          <p role="status">
            {`A exclusão de ${name} está marcada para ${removalDate(removal.eraseAfter)}. Até lá, você pode desistir.`}
          </p>
          <div>
            <Button
              variant="secondary"
              className="min-h-11 rounded-full px-4"
              disabled={busy}
              onClick={() => void cancel(removal.operationId)}
            >
              Desistir da exclusão
            </Button>
          </div>
        </>
      ) : live ? (
        <p role="status">{`A exclusão de ${name} está em andamento.`}</p>
      ) : (
        <>
          <p className="text-muted-foreground text-sm">
            Apaga tudo de {name} na plataforma. Só o responsável principal pode pedir.
          </p>
          <div>
            <Button
              variant="destructive"
              className="min-h-11 rounded-full px-4"
              disabled={removal === undefined}
              onClick={() => {
                setUnderstood(false)
                setOpen(true)
              }}
            >
              Excluir o perfil
            </Button>
          </div>
        </>
      )}
      <Dialog
        open={open}
        onClose={() => {
          if (!busy) setOpen(false)
        }}
        title={`Excluir o perfil de ${name}`}
        footer={
          <div className={DIALOG_ACTIONS}>
            <Button variant="secondary" disabled={busy} onClick={() => setOpen(false)}>
              Voltar
            </Button>
            <Button
              variant="destructive"
              disabled={busy || !understood}
              onClick={() => void request()}
            >
              {busy ? 'Pedindo…' : 'Pedir a exclusão'}
            </Button>
          </div>
        }
      >
        <p>{removalWarning(name)}</p>
        <label className="mt-3 flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            checked={understood}
            onChange={(event) => setUnderstood(event.target.checked)}
          />
          <span>Entendi que, depois de 7 dias, tudo de {name} é apagado sem volta.</span>
        </label>
      </Dialog>
    </section>
  )
}

/** Na página da família: as exclusões marcadas (o perfil some da lista de filhos). */
export function PendingRemovals() {
  const [items, setItems] = useState<{ removal: LearnerRemovalView; name: string }[]>([])
  const [busy, setBusy] = useState<string | null>(null)

  const [version, setVersion] = useState(0)

  // biome-ignore lint/correctness/useExhaustiveDependencies: desistir de uma exclusão relê a lista.
  useEffect(() => {
    let alive = true
    sessionFetch('/api/familia/exclusoes')
      .then(async (response) => {
        if (!response.ok) return
        const data = (await response.json()) as {
          removals?: { removal: LearnerRemovalView; name: string }[]
        }
        if (alive) setItems(data.removals ?? [])
      })
      .catch(() => {
        // A lista é um aviso: falhar não esconde o resto da página.
      })
    return () => {
      alive = false
    }
  }, [version])

  if (!items.length) return null
  return (
    <section
      aria-labelledby="exclusoes-marcadas"
      className="flex flex-col gap-3 rounded-2xl border p-5"
    >
      <h2 id="exclusoes-marcadas" className="sz-display font-extrabold text-lg">
        Exclusões marcadas
      </h2>
      <ul className="flex flex-col gap-3">
        {items.map(({ removal, name }) => (
          <li
            key={removal.operationId}
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <span>
              {removal.state === 'scheduled'
                ? `${name}: será apagado em ${removalDate(removal.eraseAfter)}.`
                : `${name}: exclusão em andamento.`}
            </span>
            {removal.state === 'scheduled' ? (
              <Button
                variant="secondary"
                className="min-h-11 rounded-full px-4"
                disabled={busy !== null}
                onClick={async () => {
                  setBusy(removal.operationId)
                  try {
                    await call(
                      `/api/familia/children/${removal.target.profileId}/exclusao/${removal.operationId}/cancelar`,
                    )
                    toast.success(`${name} volta a entrar. Autorize de novo o aparelho.`)
                    setVersion((value) => value + 1)
                  } catch (failure) {
                    showFailure(failure)
                  } finally {
                    setBusy(null)
                  }
                }}
              >
                Desistir
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
