'use client'

import {
  type ProfileMergeChoice,
  type ProfileMergeConsentCommand,
  ProfileMergeConsentCommandSchema,
  type ProfileMergeView,
} from '@sistemazero/core/profile-merge/contracts'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { apiGet, apiSend } from '@sistemazero/member-shell/lib/api'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { Check, Circle, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ConfirmIdentityForm } from '@/app/(app)/minha-familia/confirmar/confirm-form'
import { AuthAlert, LiveMessage } from '@/components/community/auth/auth-fields'
import { firstName } from '@/lib/child-school'
import { cn } from '@/lib/cn'
import { loginHref, safeLoginNext } from '@/lib/login-next'
import {
  MERGE_ITEM_KIND_LABELS,
  MERGE_STEP_LABELS,
  mergeChoicesComplete,
  mergeDate,
  mergeIsPolled,
  mergeItems,
  mergeKeptLines,
  mergeMoveLines,
  mergeNextAction,
  mergeReasonText,
  mergeStepStateText,
} from '@/lib/profile-merge'
import { profileMergeFailure, readMergeReply } from '@/lib/profile-merge-response'

/** O tempo entre duas leituras do andamento. */
export const MERGE_POLL_MS = 2_000

/** A espera entre as leituras (estável: o efeito do andamento não recomeça a cada desenho). */
const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Por que a leitura do andamento parou (a sessão que acabou leva ao login). */
type PollStop = { text: string; login: boolean }

/**
 * A resposta da leitura que encerra o andamento: a sessão que acabou (401), a junção que não é
 * desta conta (404), a outra conta em outra aba (409) e as outras recusas. Os limites de pedidos
 * (429), a falha do servidor e a rede caída seguem tentando.
 */
function pollStopOf(status: number, body: { error?: { code?: string; message?: string } } | null) {
  if (body?.error?.code === 'INVALID_RESPONSE')
    return { text: body.error.message || 'A resposta da junção não confere.', login: false }
  if (status === 401)
    return { text: 'A sua sessão acabou. Entre de novo para ver o andamento.', login: true }
  if (status === 404)
    return {
      text: 'Não encontramos esta junção na sua conta. Abra a página de novo.',
      login: false,
    }
  if (body?.error?.code === 'SESSION_CHANGED')
    return {
      text: 'Você entrou com outra conta em outra aba. Abra esta página de novo.',
      login: false,
    }
  if (status >= 400 && status < 500 && status !== 429)
    return {
      text:
        body?.error?.message?.trim() ||
        'Não deu para acompanhar a junção agora. Abra esta página de novo.',
      login: false,
    }
  return null
}

/**
 * Lote M do Sistema Zero Escola: a tela da junção do perfil da escola no perfil da família. O
 * responsável vê o que vem do perfil da escola, o que fica nele, escolhe item por item o que colide,
 * confirma (com login recente; a confirmação de identidade abre aqui mesmo) e acompanha o andamento
 * até o fim. Serve às duas entradas: o bilhete e a página do filho. A prévia que ainda está sendo
 * preparada (`previewing`) e os passos que andam são lidos de tempos em tempos.
 */
export type ProfileMergeFlowProps = {
  initial: ProfileMergeView
  confirmNext: string
  onRestart?: () => void
  onUseSchoolProfile?: () => void
  pause?: (ms: number) => Promise<void>
}

export function ProfileMergeFlow(props: ProfileMergeFlowProps) {
  return <ScopedProfileMergeFlow key={props.initial.runId} {...props} />
}

function ScopedProfileMergeFlow({
  initial,
  confirmNext,
  onRestart,
  onUseSchoolProfile,
  pause = delay,
}: ProfileMergeFlowProps) {
  const [view, setView] = useState(initial)
  const [choices, setChoices] = useState<Record<string, ProfileMergeChoice>>(
    () => initial.consent?.choices ?? {},
  )
  const [understood, setUnderstood] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [stale, setStale] = useState(false)
  const [reauth, setReauth] = useState(false)
  const [stopped, setStopped] = useState<PollStop | null>(null)
  const [live, setLive] = useState('')
  const ended = useRef(false),
    pending = useRef<AbortController | null>(null),
    polling = useRef<AbortController | null>(null),
    attempt = useRef<ProfileMergeConsentCommand | null>(null)
  const endScope = useCallback((stop: PollStop) => {
    ended.current = true
    pending.current?.abort()
    polling.current?.abort()
    attempt.current = null
    setBusy(false)
    setStopped(stop)
  }, [])
  const capture = useLearningRequestInstance(`profile-merge:${initial.runId}`, () =>
    endScope({
      text: 'A sessão mudou. Reabra esta página na sua própria conta para continuar.',
      login: false,
    }),
  )
  const child = firstName(view.target.name),
    items = mergeItems(view)
  const selectedChoices = view.consent?.choices ?? choices
  const polled = mergeIsPolled(view) && !stopped
  useEffect(
    () => () => {
      pending.current?.abort()
    },
    [],
  )

  const install = useCallback((next: ProfileMergeView) => {
    attempt.current = null
    setUnderstood(false)
    setReauth(false)
    setView(next)
    setChoices(next.consent?.choices ?? {})
    setLive(
      next.state === 'done'
        ? 'Pronto: os dois perfis viraram um só.'
        : next.state === 'preview' && next.consent
          ? 'Concordância registrada. Aguardando os demais responsáveis.'
          : next.state === 'preview'
            ? 'A prévia está pronta. Veja o que vem do perfil da escola.'
            : next.state === 'consented' || next.state === 'running'
              ? 'Juntando os perfis.'
              : 'O estado da junção foi conferido.',
    )
  }, [])

  // Só o preparo e a execução têm acompanhamento automático; aceites pendentes usam consulta explícita.
  useEffect(() => {
    if (!polled) return
    let cancelled = false,
      controller: AbortController | null = null
    const current = capture()
    void (async () => {
      while (!cancelled && current() && !ended.current) {
        await pause(MERGE_POLL_MS)
        if (cancelled || !current() || ended.current) return
        controller = new AbortController()
        polling.current = controller
        try {
          const raw = await apiGet<unknown>(
            `/api/familia/juncoes/${encodeURIComponent(view.runId)}`,
            undefined,
            { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) },
          )
          if (cancelled || !current() || ended.current) return
          const next = readMergeReply(raw, initial)
          install(next)
          if (!mergeIsPolled(next)) return
        } catch (cause) {
          if (cancelled || !current() || ended.current) return
          const failure = profileMergeFailure(cause),
            stop = pollStopOf(failure.status, { error: failure })
          if (stop) {
            endScope(stop)
            return
          }
          setLive('A conferência não respondeu. Tentaremos novamente.')
        }
      }
    })()
    return () => {
      cancelled = true
      controller?.abort()
      if (polling.current === controller) polling.current = null
    }
  }, [polled, view.runId, pause, capture, initial, endScope, install])

  async function loadCurrent() {
    if (ended.current || pending.current) return
    const controller = new AbortController(),
      current = capture()
    pending.current = controller
    setBusy(true)
    setError('')
    try {
      const raw = await apiGet<unknown>(
        `/api/familia/juncoes/${encodeURIComponent(view.runId)}`,
        undefined,
        { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) },
      )
      if (current() && !ended.current) install(readMergeReply(raw, initial))
    } catch (cause) {
      if (current() && !ended.current && !controller.signal.aborted) {
        const failure = profileMergeFailure(cause),
          stop = pollStopOf(failure.status, { error: failure })
        if (stop) endScope(stop)
        else setError(failure.message)
      }
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !ended.current) setBusy(false)
    }
  }

  async function confirm() {
    if (
      ended.current ||
      pending.current ||
      !view.preview ||
      !understood ||
      !mergeChoicesComplete(items, selectedChoices) ||
      (view.consent && !view.consent.canConfirm)
    )
      return
    const command = ProfileMergeConsentCommandSchema.safeParse({
      previewHash: view.preview.previewHash,
      choices: Object.fromEntries(items.map((item) => [item.key, selectedChoices[item.key]])),
      acknowledged: true,
    })
    if (!command.success) {
      setError('Confira todas as escolhas antes de confirmar.')
      return
    }
    attempt.current ??= command.data
    const controller = new AbortController(),
      current = capture()
    pending.current = controller
    setError('')
    setStale(false)
    setBusy(true)
    try {
      const raw = await apiSend<unknown>(
        `/api/familia/juncoes/${encodeURIComponent(view.runId)}/confirmar`,
        'POST',
        attempt.current,
        undefined,
        { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]) },
      )
      if (current() && !ended.current) install(readMergeReply(raw, initial))
    } catch (cause) {
      if (!current() || ended.current || controller.signal.aborted) return
      const failure = profileMergeFailure(cause)
      if (failure.code === 'PARENT_REAUTH_REQUIRED') {
        setReauth(true)
        setLive('Confirme seu acesso antes de confirmar a concordância.')
        return
      }
      if (failure.status === 401 || failure.code === 'SESSION_CHANGED') {
        endScope(
          pollStopOf(failure.status, { error: failure }) ?? { text: failure.message, login: false },
        )
        return
      }
      setReauth(false)
      setStale(
        failure.code === 'PROFILE_MERGE_CONSENT_MISMATCH' || failure.code === 'INVALID_RESPONSE',
      )
      setError(failure.message)
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !ended.current) setBusy(false)
    }
  }

  const action = mergeNextAction(view)
  const peers = view.preview?.peers ?? []
  const moves = mergeMoveLines(peers)
  const kept = mergeKeptLines(peers)
  const ready =
    understood &&
    mergeChoicesComplete(items, selectedChoices) &&
    (!view.consent || view.consent.canConfirm)
  const hasDrafts = items.some((item) => item.kind === 'creation')
  const hasOthers = items.some((item) => item.kind !== 'creation')
  const terminal =
    view.state === 'unavailable' || view.state === 'reverted' || view.state === 'expired'
  const offerSchoolProfile =
    Boolean(onUseSchoolProfile) && terminal && (view.state === 'unavailable' || action !== 'retry')

  if (stopped)
    return (
      <section className="flex flex-col items-start gap-3">
        <AuthAlert tone="error">{stopped.text}</AuthAlert>
        {stopped.login ? (
          <Link
            href={loginHref(safeLoginNext(confirmNext))}
            className="sz-btn-outline min-h-11 px-5"
          >
            Entrar de novo
          </Link>
        ) : null}
      </section>
    )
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

      {view.state === 'failed' ? (
        <AuthAlert tone="info">
          A junção precisa de recuperação antes de continuar. Peça ajuda à equipe.
        </AuthAlert>
      ) : null}

      {action === 'prepare' && !stopped ? (
        <p className="text-sm" role="status">
          Preparando a prévia: estamos vendo o que vem do perfil da escola. Leva alguns segundos.
        </p>
      ) : null}

      {view.state === 'preview' && view.consent ? (
        <div className="flex flex-col gap-3">
          <p role="status">
            Aguardando a confirmação dos responsáveis afetados: {view.consent.confirmed} de{' '}
            {view.consent.required}. A junção só começa após todas as confirmações.
          </p>
          {!view.consent.canConfirm ? <p>Você já confirmou esta junção.</p> : null}
          <button
            type="button"
            className="sz-btn-outline min-h-11 px-5"
            disabled={busy}
            onClick={() => void loadCurrent()}
          >
            Conferir confirmações
          </button>
        </div>
      ) : null}
      {action === 'choose' && !view.consent ? (
        <p className="text-sm">
          Todos os responsáveis afetados precisam confirmar na própria conta antes de juntar os
          perfis.
        </p>
      ) : null}
      {action === 'choose' ? (
        reauth ? (
          <div className="flex flex-col gap-3">
            <h3 className="font-semibold">Confirme que é você</h3>
            <p className="text-muted-foreground text-sm">
              Juntar os perfis mexe no perfil de uma criança. Por isso pedimos a sua senha ou um
              código no seu e-mail. O que você escolheu continua aqui.
            </p>
            <ConfirmIdentityForm
              next={confirmNext}
              onConfirmed={() => {
                setReauth(false)
                setUnderstood(false)
                setLive('Acesso confirmado. Confira as escolhas e confirme sua concordância.')
              }}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {error ? (
              <div className="flex flex-col items-start gap-3">
                <AuthAlert tone="error">{error}</AuthAlert>
                {stale && onRestart ? (
                  <button type="button" className="sz-btn min-h-12 px-6" onClick={onRestart}>
                    Ver de novo
                  </button>
                ) : null}
              </div>
            ) : null}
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
                  {view.consent ? (
                    'Escolhas conferidas para esta junção'
                  ) : (
                    <>Feito nos dois perfis: escolha o que fica com {child}</>
                  )}
                </legend>
                {hasOthers ? (
                  <p className="text-muted-foreground text-sm">
                    {hasDrafts ? 'Nas aulas, nos jogos e nas atividades, a' : 'A'} versão que não
                    ficar continua guardada no perfil da escola.
                  </p>
                ) : null}
                {hasDrafts ? (
                  <p className="text-muted-foreground text-sm">
                    No rascunho da aula, se ficar o de casa, o da escola continua guardado no perfil
                    da escola. Se ficar o da escola, o de casa fica guardado no histórico do perfil{' '}
                    {view.target.name} e volta se a junção for desfeita.
                  </p>
                ) : null}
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
                            disabled={busy || Boolean(view.consent) || attempt.current !== null}
                            checked={selectedChoices[item.key] === side}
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
            {!view.consent || view.consent.canConfirm ? (
              <>
                <label className="flex items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={understood}
                    onChange={(event) => setUnderstood(event.target.checked)}
                  />
                  <span>
                    Entendi: os dois perfis viram um só. O perfil da escola fica guardado, sem uso,
                    e a escola passa a ver o perfil {view.target.name}.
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
                    {view.consent ? 'Confirmar minha concordância' : 'Juntar os perfis'}
                  </button>
                </div>
              </>
            ) : null}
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
                ) : step.state === 'failed' ? (
                  <X aria-hidden className="size-4" />
                ) : (
                  <Circle aria-hidden className="size-4" />
                )}
                <span className={cn(step.state === 'done' ? '' : 'text-muted-foreground')}>
                  {MERGE_STEP_LABELS[step.step]} ({mergeStepStateText(step.state, view)})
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

      {terminal ? (
        <div className="flex flex-col items-start gap-3">
          <AuthAlert tone="info">{mergeReasonText(view.reason, view)}</AuthAlert>
          {view.origin === 'school_ticket' && !onRestart ? (
            <p className="text-sm">Para pedir uma nova junção, reabra o bilhete da escola.</p>
          ) : null}
          {offerSchoolProfile ? (
            <p className="text-muted-foreground text-sm">
              Se preferir, use o perfil que a escola criou: ele passa a fazer parte da sua família,
              como mais um filho, com o que {child} já fez na escola.
            </p>
          ) : null}
          {(action === 'retry' && onRestart) || offerSchoolProfile ? (
            <div className="flex flex-wrap items-center gap-3">
              {action === 'retry' && onRestart ? (
                <button type="button" className="sz-btn min-h-12 px-6" onClick={onRestart}>
                  {view.state === 'unavailable' ? 'Tentar de novo' : 'Ver de novo'}
                </button>
              ) : null}
              {offerSchoolProfile ? (
                <button
                  type="button"
                  className="sz-btn-outline min-h-12 px-6"
                  onClick={onUseSchoolProfile}
                >
                  Usar o perfil da escola
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
