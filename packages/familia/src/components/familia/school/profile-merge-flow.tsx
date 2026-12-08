'use client'

import type { ProfileMergeChoice, ProfileMergeView } from '@sistemazero/core/profile-merge'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Check, Circle } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ConfirmIdentityForm } from '@/app/(app)/minha-familia/confirmar/confirm-form'
import { AuthAlert, LiveMessage } from '@/components/community/auth/auth-fields'
import { firstName } from '@/lib/child-school'
import { cn } from '@/lib/cn'
import {
  MERGE_ITEM_KIND_LABELS,
  MERGE_STEP_LABELS,
  mergeChoicesComplete,
  mergeDate,
  mergeIsMoving,
  mergeItems,
  mergeKeptLines,
  mergeMoveLines,
  mergeNextAction,
  mergeReasonText,
} from '@/lib/profile-merge'

/** O tempo entre duas leituras do andamento. */
export const MERGE_POLL_MS = 2_000

/** A espera entre as leituras (estável: o efeito do andamento não recomeça a cada desenho). */
const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Lote M do Sistema Zero Escola: a tela da junção do perfil da escola no perfil da família. O
 * responsável vê o que vem do perfil da escola, o que fica nele, escolhe item por item o que colide,
 * confirma (com login recente; a confirmação de identidade abre aqui mesmo) e acompanha o andamento
 * até o fim. Serve às duas entradas: o bilhete e a página do filho.
 */
export function ProfileMergeFlow({
  initial,
  confirmNext,
  onRestart,
  pause = delay,
}: {
  initial: ProfileMergeView
  /** Para onde a confirmação de identidade volta sem `onConfirmed` (não usado aqui, só por segurança). */
  confirmNext: string
  /** Pedir a prévia de novo (a junção que mudou ou venceu). */
  onRestart?: () => void
  pause?: (ms: number) => Promise<void>
}) {
  const [view, setView] = useState(initial)
  const [choices, setChoices] = useState<Record<string, ProfileMergeChoice>>({})
  const [understood, setUnderstood] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reauth, setReauth] = useState(false)
  const [live, setLive] = useState('')
  const child = firstName(view.target.name)
  const items = mergeItems(view)
  const moving = mergeIsMoving(view)

  // O andamento: lê a junção de tempos em tempos enquanto ela anda.
  useEffect(() => {
    if (!moving) return
    let stopped = false
    void (async () => {
      while (!stopped) {
        await pause(MERGE_POLL_MS)
        if (stopped) return
        try {
          const res = await fetch(`/api/familia/juncoes/${encodeURIComponent(view.runId)}`)
          const body = (await res.json().catch(() => null)) as { merge?: ProfileMergeView } | null
          if (res.ok && body?.merge) {
            setView(body.merge)
            if (!mergeIsMoving(body.merge)) {
              setLive(
                body.merge.state === 'done'
                  ? 'Pronto: os dois perfis viraram um só.'
                  : 'A junção parou.',
              )
              return
            }
          }
        } catch {
          // A próxima volta tenta de novo.
        }
      }
    })()
    return () => {
      stopped = true
    }
  }, [moving, view.runId, pause])

  async function confirm() {
    if (!view.preview || !understood || !mergeChoicesComplete(items, choices)) return
    setError('')
    setBusy(true)
    try {
      const res = await fetch(`/api/familia/juncoes/${encodeURIComponent(view.runId)}/confirmar`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          previewHash: view.preview.previewHash,
          choices: Object.fromEntries(items.map((item) => [item.key, choices[item.key]])),
          acknowledged: true,
        }),
      })
      const body = (await res.json().catch(() => null)) as {
        merge?: ProfileMergeView
        error?: { code?: string; message?: string }
      } | null
      if (!res.ok) {
        const code = body?.error?.code ?? ''
        if (code === 'PARENT_REAUTH_REQUIRED') {
          setReauth(true)
          setLive('Para juntar os perfis, confirme que é você.')
          return
        }
        setReauth(false)
        setError(
          code === 'PROFILE_MERGE_CONSENT_MISMATCH'
            ? 'A prévia mudou ou venceu. Veja de novo antes de confirmar.'
            : (body?.error?.message ?? 'Não deu para confirmar agora. Tente de novo.'),
        )
        return
      }
      setReauth(false)
      if (body?.merge) setView(body.merge)
      setLive('Juntando os perfis.')
    } catch {
      setError('Não foi possível conectar. Confira a internet e tente de novo.')
    } finally {
      setBusy(false)
    }
  }

  const action = mergeNextAction(view)
  const peers = view.preview?.peers ?? []
  const moves = mergeMoveLines(peers)
  const kept = mergeKeptLines(peers)
  const ready = understood && mergeChoicesComplete(items, choices)

  return (
    <section className="sz-card flex flex-col gap-5 p-5 sm:p-6" aria-labelledby="juncao-titulo">
      <LiveMessage message={live} />
      <div className="flex flex-col gap-1">
        <h2 id="juncao-titulo" className="sz-h3">
          Juntar os perfis de {child}
        </h2>
        <p className="text-muted-foreground text-sm">
          {view.institutionName
            ? `O perfil que a ${view.institutionName} criou`
            : 'O perfil da escola'}{' '}
          passa para o perfil {view.target.name}. Depois, {child} continua tudo num perfil só.
        </p>
      </div>

      {view.state === 'unavailable' || view.state === 'failed' ? (
        <AuthAlert tone="info">
          {view.state === 'failed'
            ? 'Não deu para terminar, e a nossa equipe já está conferindo. Nada se perde.'
            : mergeReasonText(view.reason, view)}
        </AuthAlert>
      ) : null}

      {action === 'choose' ? (
        reauth ? (
          <div className="flex flex-col gap-3">
            <h3 className="font-semibold">Confirme que é você</h3>
            <p className="text-muted-foreground text-sm">
              Juntar os perfis mexe no perfil de uma criança. Por isso pedimos a sua senha ou um
              código no seu e-mail. O que você escolheu continua aqui.
            </p>
            <ConfirmIdentityForm next={confirmNext} onConfirmed={() => void confirm()} />
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
            <div className="flex flex-col gap-2">
              <h3 className="font-semibold">O que vem do perfil da escola</h3>
              {moves.length ? (
                <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
                  {moves.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground text-sm">
                  Nada novo para trazer: o perfil {view.target.name} já tem tudo.
                </p>
              )}
            </div>
            {kept.length ? (
              <div className="flex flex-col gap-2">
                <h3 className="font-semibold">O que fica guardado no perfil da escola</h3>
                <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
                  {kept.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {items.length ? (
              <fieldset className="m-0 flex flex-col gap-4 border-0 p-0">
                <legend className="mb-1 font-semibold">
                  Feito nos dois perfis: escolha o que fica com {child}
                </legend>
                <p className="text-muted-foreground text-sm">
                  A versão que não ficar continua guardada no perfil da escola.
                </p>
                {items.map((item) => (
                  <div key={item.key} className="flex flex-col gap-2 rounded-lg border p-3">
                    <p className="text-sm">
                      <span className="text-muted-foreground">
                        {MERGE_ITEM_KIND_LABELS[item.kind]}:
                      </span>{' '}
                      <span className="font-semibold">{item.label}</span>
                    </p>
                    {(['school', 'family'] as const).map((side) => {
                      const version = side === 'school' ? item.school : item.family
                      const id = `${item.key}-${side}`
                      return (
                        <label
                          key={side}
                          htmlFor={id}
                          className="flex min-h-11 items-center gap-3 text-sm"
                        >
                          <input
                            id={id}
                            type="radio"
                            name={item.key}
                            checked={choices[item.key] === side}
                            onChange={() =>
                              setChoices((current) => ({ ...current, [item.key]: side }))
                            }
                          />
                          <span>
                            {side === 'school' ? 'A da escola' : 'A de casa'}
                            {version.summary ? `, ${version.summary.toLowerCase()}` : ''}
                            {version.at ? `, em ${mergeDate(version.at)}` : ''}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                ))}
              </fieldset>
            ) : null}
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={understood}
                onChange={(event) => setUnderstood(event.target.checked)}
              />
              <span>
                Entendi: os dois perfis viram um só. O perfil da escola fica guardado, sem uso, e a
                escola passa a ver o perfil {view.target.name}.
              </span>
            </label>
            <div>
              <button
                type="button"
                className="sz-btn min-h-12 px-6"
                disabled={!ready || busy}
                aria-busy={busy || undefined}
                onClick={() => void confirm()}
              >
                Juntar os perfis
              </button>
            </div>
          </div>
        )
      ) : null}

      {action === 'wait' || view.state === 'done' ? (
        <div className="flex flex-col gap-3">
          {view.state === 'reverting' ? (
            <AuthAlert tone="info">
              Algo não deu certo e estamos desfazendo. Nada se perde.
            </AuthAlert>
          ) : view.state === 'done' ? (
            <AuthAlert tone="ok">
              Pronto. {child} continua tudo no perfil {view.target.name}.
            </AuthAlert>
          ) : (
            <p className="text-sm">Juntando os perfis. Pode fechar esta tela: continua sozinho.</p>
          )}
          <ol className="flex flex-col gap-2 text-sm">
            {view.steps.map((step) => (
              <li key={step.step} className="flex items-center gap-2">
                {step.state === 'done' ? (
                  <Check aria-hidden className="size-4" />
                ) : (
                  <Circle aria-hidden className="size-4" />
                )}
                <span className={cn(step.state === 'done' ? '' : 'text-muted-foreground')}>
                  {MERGE_STEP_LABELS[step.step]}
                  {step.state === 'done'
                    ? ' (feito)'
                    : step.state === 'reverted'
                      ? ' (desfeito)'
                      : ''}
                </span>
              </li>
            ))}
          </ol>
          {view.state === 'done' ? (
            <Link href="/minha-familia" className="sz-btn-outline min-h-11 self-start px-5">
              Ir para Minha família
            </Link>
          ) : null}
        </div>
      ) : null}

      {view.state === 'reverted' || view.state === 'expired' ? (
        <div className="flex flex-col items-start gap-3">
          <AuthAlert tone="info">{mergeReasonText(view.reason, view)}</AuthAlert>
          {action === 'retry' && onRestart ? (
            <button type="button" className="sz-btn min-h-12 px-6" onClick={onRestart}>
              Ver de novo
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
