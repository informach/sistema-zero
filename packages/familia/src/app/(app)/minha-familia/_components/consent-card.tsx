'use client'

import {
  CONSENT_PURPOSE_LABELS,
  type ConsentContext,
  type ConsentDecision,
  ConsentDecisionSchema,
  type ConsentPurpose,
  ConsentSelectionSchema,
  consentContextKey,
  type ParentConsentReview,
  ParentConsentReviewSchema,
  type RecordConsentCommand,
} from '@sistemazero/core/consents'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { AlertCircle, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import {
  ConfirmarLink,
  useConfirmarQueEVoce,
} from '@/components/familia/confirmar/confirmar-dialogo'
import { SalvoComDesfazer, useSalvoComDesfazer } from '@/components/familia/estados'
import { confirmarHref } from '@/lib/confirmar'
import { PRIMARY_ACTION, SECONDARY_ACTION, StatusChip } from './parent-ui'

export const PURPOSE_LABELS = CONSENT_PURPOSE_LABELS
const EFFECTIVE_LABELS: Record<ParentConsentReview['effective']['state'], string> = {
  allowed: 'Autorizado',
  denied: 'Não autorizado',
  pending: 'Aguardando sua decisão',
  temporarily_unavailable: 'Texto indisponível',
}
class ConsentRequestError extends Error {
  constructor(readonly code: string) {
    super(code)
  }
}
export async function readResponse(response: Response): Promise<unknown> {
  const body: unknown = await response.json().catch(() => null)
  if (response.ok) return body
  const code =
    body &&
    typeof body === 'object' &&
    'error' in body &&
    body.error &&
    typeof body.error === 'object' &&
    'code' in body.error &&
    typeof body.error.code === 'string'
      ? body.error.code
      : 'UNAVAILABLE'
  throw new ConsentRequestError(code)
}
export function errorMessage(cause: unknown) {
  if (cause instanceof ConsentRequestError)
    switch (cause.code) {
      case 'PARENT_REAUTH_REQUIRED':
        return 'Entre novamente na sua conta para confirmar a decisão.'
      case 'PARENT_SESSION_REQUIRED':
        return 'Use a própria sessão do responsável para ver e decidir as autorizações.'
      case 'PROFILE_NOT_FOUND':
      case 'FORBIDDEN':
        return 'Estas autorizações não estão disponíveis para sua conta agora.'
      case 'SESSION_CHANGED':
      case 'UNAUTHORIZED':
        return 'A sessão mudou ou terminou. Entre novamente para continuar.'
      case 'CONSENT_VERSION_CONFLICT':
        return 'Uma decisão mudou. Confira o estado atual antes de escolher novamente.'
      case 'CONSENT_POLICY_UNAVAILABLE':
        return 'O texto mudou ou foi retirado. Confira a versão disponível antes de escolher.'
      case 'CONSENT_WITHDRAW_REQUIRED':
        return 'Para aceitar, primeiro retire explicitamente sua negativa anterior.'
    }
  return 'Não conseguimos confirmar a operação. Você pode conferir o estado atual ou repetir o mesmo pedido.'
}
/** Confira a identidade, a versão e a sequência antes de mostrar sucesso ou fechar. */
export async function registrarPermissao(pending: RecordConsentCommand, signal?: AbortSignal) {
  const receipt = ConsentDecisionSchema.parse(
    await readResponse(
      await sessionFetch(`/api/familia/children/${pending.profileId}/consents`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(pending),
        signal,
      }),
    ),
  )
  signal?.throwIfAborted()
  if (
    receipt.profileId !== pending.profileId ||
    receipt.purpose !== pending.purpose ||
    consentContextKey(receipt.context) !== consentContextKey(pending.context) ||
    receipt.decision !== pending.decision ||
    receipt.policyId !== pending.policyId ||
    receipt.sequence !== pending.expectedSequence + 1 ||
    receipt.replacesDecisionId !== pending.replacesDecisionId
  )
    throw new Error('Recibo fora da decisão solicitada.')
  return receipt
}

type Props = {
  profileId: string
  purpose: ConsentPurpose
  context: ConsentContext
  /** O nome da criança, para o "Você pediu" do "Confirme que é você" (Mesa da família, lote 7). */
  crianca?: string | null
  onSaved?: (receipt: ConsentDecision, retirandoAceite: boolean) => void
  onSaving?: (busy: boolean) => void
}

/** A changed child, purpose or context retires all drafts and pending responses. */
export function ParentConsentCard(props: Props) {
  return (
    <ConsentContextCard
      key={`${props.profileId}:${props.purpose}:${consentContextKey(props.context)}`}
      {...props}
    />
  )
}
function ConsentContextCard(props: Props) {
  const [context, setContext] = useState(props.context)
  return (
    <ConsentCard
      key={consentContextKey(context)}
      {...props}
      context={context}
      onGeneralReview={
        context.kind === 'platform' ? undefined : () => setContext({ kind: 'platform' })
      }
      onReturn={
        context.kind === 'platform' && props.context.kind !== 'platform'
          ? () => setContext(props.context)
          : undefined
      }
    />
  )
}
function ConsentCard({
  profileId,
  purpose,
  context,
  crianca = null,
  onSaved,
  onSaving,
  onGeneralReview,
  onReturn,
}: Props & { onGeneralReview?: () => void; onReturn?: () => void }) {
  const [selection] = useState(() => ConsentSelectionSchema.parse({ profileId, purpose, context }))
  const [review, setReview] = useState<ParentConsentReview | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [reviewed, setReviewed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [needsLogin, setNeedsLogin] = useState(false)
  const [sessionChanged, setSessionChanged] = useState(false)
  const id = useId(),
    lifetime = useRef<AbortController | null>(null),
    reading = useRef(0),
    writing = useRef(false)
  const operation = useRef<{ fingerprint: string; command: RecordConsentCommand } | null>(null)
  const confirmar = useConfirmarQueEVoce()
  // Mesa da família, lote 7: a decisão registrada aparece com o Desfazer de 8 s. Desfazer é
  // registrar outra decisão (o registro fica): o aceite se retira; a retirada de um aceite volta a
  // autorizar só o MESMO texto (`policyId` igual ao lido agora); a negativa não tem Desfazer.
  const salvo = useSalvoComDesfazer()
  const decideAgora = useRef<typeof decide>(async () => false)
  decideAgora.current = decide
  useLearningRequestInstance(
    `consent:${profileId}:${purpose}:${consentContextKey(context)}`,
    () => {
      reading.current++
      lifetime.current?.abort()
      operation.current = null
      writing.current = false
      setReview(null)
      setReviewed(false)
      setError(null)
      setNotice(null)
      setLoading(false)
      setSaving(false)
      onSaving?.(false)
      setSessionChanged(true)
    },
  )
  const path = `/api/familia/children/${selection.profileId}/consents`
  const load = useCallback(
    async (signal: AbortSignal) => {
      const version = ++reading.current
      setLoading(true)
      setReviewed(false)
      setReview(null)
      const query = new URLSearchParams({
        purpose: selection.purpose,
        contextKind: selection.context.kind,
      })
      if (selection.context.kind === 'workshop_session')
        query.set('contextId', selection.context.sessionId)
      if (selection.context.kind === 'institution')
        query.set('contextId', selection.context.institutionId)
      try {
        const result = ParentConsentReviewSchema.parse(
          await readResponse(await sessionFetch(`${path}?${query}`, { cache: 'no-store', signal })),
        )
        signal.throwIfAborted()
        if (
          result.selection.profileId !== selection.profileId ||
          result.selection.purpose !== selection.purpose ||
          consentContextKey(result.selection.context) !== consentContextKey(selection.context)
        )
          throw new Error('Autorização fora do contexto.')
        if (version === reading.current) {
          setReview(result)
          setNeedsLogin(result.reauthenticationRequired)
        }
      } catch (cause) {
        if (!signal.aborted && version === reading.current) {
          setError(errorMessage(cause))
          if (
            cause instanceof ConsentRequestError &&
            ['PARENT_REAUTH_REQUIRED', 'SESSION_CHANGED', 'UNAUTHORIZED'].includes(cause.code)
          )
            setNeedsLogin(true)
        }
      } finally {
        if (!signal.aborted && version === reading.current) setLoading(false)
      }
    },
    [path, selection],
  )
  useEffect(() => {
    const controller = new AbortController()
    lifetime.current = controller
    void load(controller.signal)
    return () => {
      controller.abort()
      lifetime.current = null
    }
  }, [load])

  async function decide(
    decision: RecordConsentCommand['decision'],
    desfazendo?: { policyId: string },
  ): Promise<boolean> {
    const signal = lifetime.current?.signal
    if (!review || !signal || signal.aborted || writing.current || loading || needsLogin)
      return false
    // Desfazer a retirada volta a autorizar o texto que a pessoa acabou de retirar, e só ele.
    const mesmoTexto = desfazendo !== undefined && review.policy?.id === desfazendo.policyId
    if (decision === 'allow' && ((!reviewed && !mesmoTexto) || !review.canAllow)) return false
    const policyId = decision === 'withdraw' ? review.ownDecision?.policyId : review.policy?.id
    if (
      !policyId ||
      (decision === 'withdraw' &&
        (!review.ownDecision || review.ownDecision.decision === 'withdraw'))
    )
      return false
    const retirandoAceite = decision === 'withdraw' && review.ownDecision?.decision === 'allow'
    const command = {
      ...selection,
      policyId,
      decision,
      expectedSequence: review.ownDecision?.sequence ?? 0,
      replacesDecisionId: review.ownDecision?.id ?? null,
    }
    const fingerprint = JSON.stringify(command)
    if (operation.current?.fingerprint !== fingerprint)
      operation.current = { fingerprint, command: { ...command, requestId: crypto.randomUUID() } }
    const pending = operation.current.command
    writing.current = true
    setSaving(true)
    onSaving?.(true)
    setError(null)
    setNotice(null)
    try {
      const receipt = await registrarPermissao(pending, signal)
      if (onSaved) {
        operation.current = null
        onSaved(receipt, retirandoAceite && review.policy?.id === receipt.policyId)
        return true
      }
      operation.current = null
      const rotulo = PURPOSE_LABELS[selection.purpose]
      if (desfazendo) setNotice(null)
      else if (decision === 'deny') setNotice(`Não autorizado: ${rotulo}.`)
      else
        salvo.mostrar({
          mensagem:
            decision === 'allow'
              ? `Autorizado: ${rotulo}.`
              : retirandoAceite
                ? `Aceite retirado: ${rotulo}.`
                : `Negativa retirada: ${rotulo}.`,
          desfazer:
            decision === 'allow'
              ? () => decideAgora.current('withdraw', { policyId })
              : retirandoAceite
                ? () => decideAgora.current('allow', { policyId })
                : undefined,
        })
      await load(signal)
      return true
    } catch (cause) {
      if (!signal.aborted) {
        if (
          cause instanceof ConsentRequestError &&
          [
            'CONSENT_VERSION_CONFLICT',
            'CONSENT_POLICY_UNAVAILABLE',
            'CONSENT_WITHDRAW_REQUIRED',
          ].includes(cause.code)
        )
          await load(signal)
        if (
          cause instanceof ConsentRequestError &&
          ['PARENT_REAUTH_REQUIRED', 'SESSION_CHANGED', 'UNAUTHORIZED'].includes(cause.code)
        )
          setNeedsLogin(true)
        setError(errorMessage(cause))
      }
      return false
    } finally {
      writing.current = false
      if (!signal.aborted) {
        setSaving(false)
        onSaving?.(false)
      }
    }
  }
  function reload() {
    const signal = lifetime.current?.signal
    if (signal && !saving) {
      setError(null)
      void load(signal)
    }
  }
  const query =
    typeof window === 'undefined'
      ? '/minha-familia'
      : `${window.location.pathname}${window.location.search}`
  // Mesa da família, lote 7: o login recente abre o "Confirme que é você" por cima da tela (o link
  // é a reserva sem JS); confirmado, relê a autorização e a pessoa decide de novo.
  const loginHref = confirmarHref(query, 'mudar-autorizacao')
  const pedirConfirmacao = () =>
    confirmar.pedir({ tipo: 'mudar-autorizacao', crianca }, () => {
      setNeedsLogin(false)
      reload()
    })
  const own = review?.ownDecision
  if (sessionChanged)
    return (
      <p role="alert">
        A sessão mudou. Reabra esta página na sua própria conta para conferir as autorizações.
      </p>
    )
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={onSaved ? 'flex flex-col gap-4' : 'sz-card flex flex-col gap-4 p-5 sm:p-6'}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3
            id={`${id}-title`}
            className={onSaved ? 'sr-only' : 'sz-display text-xl font-extrabold'}
          >
            {PURPOSE_LABELS[selection.purpose]}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {context.kind === 'platform'
              ? 'Para toda a plataforma'
              : context.kind === 'workshop_session'
                ? 'Somente esta sessão de oficina'
                : 'Só nesta escola'}
          </p>
        </div>
        {onSaved ? null : (
          <ShieldCheck className="size-6 shrink-0 text-primary" aria-hidden="true" />
        )}
      </div>
      {loading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Abrindo a autorização…
        </p>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="rounded-xl border-2 border-destructive/20 bg-destructive/5 p-4 text-sm"
        >
          <p>{error}</p>
          <button
            type="button"
            className={`${SECONDARY_ACTION} mt-3`}
            disabled={saving || loading}
            onClick={reload}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Conferir estado atual
          </button>
        </div>
      ) : null}
      <SalvoComDesfazer controle={salvo} />
      {notice ? (
        <p role="status" className="rounded-xl bg-(--sucesso-tint) p-4 text-sm">
          {notice}
        </p>
      ) : null}
      {saving ? (
        <p role="status" className="text-sm text-muted-foreground">
          Registrando sua decisão…
        </p>
      ) : null}
      {needsLogin && !review ? (
        <ConfirmarLink href={loginHref} onAbrir={pedirConfirmacao} className={PRIMARY_ACTION}>
          Confirmar que é você para decidir
        </ConfirmarLink>
      ) : null}
      {!loading && review ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <StatusChip
              tone={
                review.effective.state === 'allowed'
                  ? 'ok'
                  : review.effective.state === 'denied'
                    ? 'attention'
                    : 'neutral'
              }
              icon={review.effective.state === 'allowed' ? CheckCircle2 : AlertCircle}
            >
              {EFFECTIVE_LABELS[review.effective.state]}
            </StatusChip>
            <p className="text-sm text-muted-foreground">
              Sua decisão:{' '}
              {own?.decision === 'allow'
                ? 'autorizei'
                : own?.decision === 'deny'
                  ? 'não autorizei'
                  : own?.decision === 'withdraw'
                    ? 'retirada'
                    : 'ainda não registrada'}
              .
            </p>
          </div>
          {review.effective.state === 'denied' &&
          own?.decision !== 'deny' &&
          !review.blockedByGeneralDecision ? (
            <p className="rounded-xl bg-(--aviso-tint) p-4 text-sm">
              Há uma negativa vigente para este perfil. Registrar seu aceite não cancela a negativa
              de outro responsável.
            </p>
          ) : null}
          {review.blockedByGeneralDecision ? (
            <div className="space-y-3 rounded-xl bg-(--aviso-tint) p-4 text-sm">
              <p>
                Uma negativa geral está bloqueando esta opção. Alterar somente esta atividade não
                retira a negativa geral.
              </p>
              {onGeneralReview ? (
                <button
                  type="button"
                  className={SECONDARY_ACTION}
                  disabled={saving}
                  onClick={onGeneralReview}
                >
                  Revisar autorização geral
                </button>
              ) : null}
            </div>
          ) : null}
          {review.custody === 'recovery_pending' ? (
            <p className="rounded-xl bg-muted p-4 text-sm">
              A responsabilidade por este perfil está em revisão. Novos aceites ficam suspensos. Com
              sua guarda atual, você pode registrar uma negativa ou retirar sua própria decisão.
            </p>
          ) : null}
          {review.versionChange && review.policy ? (
            // Realizador (12/12/2026): o que mudou vem antes do texto completo.
            <div role="status" className="space-y-2 rounded-xl bg-(--aviso-tint) p-4 text-sm">
              <p className="font-bold">Esta autorização mudou. Leia a versão nova e decida.</p>
              {review.versionChange.changeSummary ? (
                <>
                  <p className="font-semibold">O que mudou nesta versão</p>
                  <p className="whitespace-pre-wrap">{review.versionChange.changeSummary}</p>
                </>
              ) : null}
              <p className="text-muted-foreground">
                Você tinha permitido na versão {review.versionChange.previousTextVersion}. Até você
                decidir de novo, esta autorização fica pendente.
              </p>
            </div>
          ) : null}
          {review.policy ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-muted-foreground">
                Regras {review.policy.policyVersion} · Texto {review.policy.textVersion}
              </p>
              <div className="whitespace-pre-wrap break-words rounded-[16px] bg-(--chao-2) p-4 leading-relaxed [overflow-wrap:anywhere]">
                {review.policy.textBody}
              </div>
            </div>
          ) : (
            <p className="rounded-xl bg-muted p-4 text-sm">
              Não há um texto publicado para novas decisões desta finalidade agora. Suas decisões
              anteriores continuam no histórico.
            </p>
          )}
          {own && review.policy && own.policyId !== review.policy.id && !review.versionChange ? (
            <p className="text-sm text-muted-foreground">
              Sua decisão anterior se refere ao texto {own.textVersion}, regras {own.policyVersion}.
              Um novo aceite exige a leitura do texto atual.
            </p>
          ) : null}
          {review.policy && review.canAllow && !needsLogin ? (
            <label
              htmlFor={`${id}-review`}
              className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm"
            >
              <input
                id={`${id}-review`}
                type="checkbox"
                className="mt-1 size-5 shrink-0 accent-primary"
                checked={reviewed}
                disabled={saving}
                onChange={(event) => setReviewed(event.target.checked)}
              />
              <span>Li as informações e concordo com esta permissão.</span>
            </label>
          ) : null}
          {own?.decision === 'deny' ? (
            <p className="text-sm text-muted-foreground">
              Para aceitar, primeiro retire explicitamente sua negativa anterior. Essa retirada não
              restaura um aceite antigo.
            </p>
          ) : null}
          {needsLogin ? (
            <ConfirmarLink href={loginHref} onAbrir={pedirConfirmacao} className={PRIMARY_ACTION}>
              Confirmar que é você para decidir
            </ConfirmarLink>
          ) : (
            <div className="flex flex-wrap gap-3">
              {review.policy && review.canAllow ? (
                <button
                  type="button"
                  className={`${PRIMARY_ACTION} disabled:cursor-not-allowed disabled:opacity-50`}
                  disabled={saving || !reviewed}
                  onClick={() => void decide('allow')}
                >
                  {onSaved ? 'Autorizar' : 'Autorizar esta versão'}
                </button>
              ) : null}
              {review.policy ? (
                <button
                  type="button"
                  className={SECONDARY_ACTION}
                  disabled={saving}
                  onClick={() => void decide('deny')}
                >
                  Não autorizar
                </button>
              ) : null}
              {own && own.decision !== 'withdraw' ? (
                <button
                  type="button"
                  className={SECONDARY_ACTION}
                  disabled={saving}
                  onClick={() => void decide('withdraw')}
                >
                  {own.decision === 'deny' ? 'Retirar minha negativa' : 'Retirar meu aceite'}
                </button>
              ) : null}
            </div>
          )}
          {own && own.decision !== 'withdraw' ? (
            <p className="text-xs text-muted-foreground">
              Retirar muda somente sua decisão. Outras decisões válidas podem continuar valendo. Uma
              negativa de outro responsável não é retirada por você.
            </p>
          ) : null}
          {purpose.startsWith('live_') ? (
            <p className="text-sm text-muted-foreground">
              Câmera, microfone, transmissão e gravação têm permissões separadas.
            </p>
          ) : null}
        </>
      ) : null}
      {onReturn ? (
        <button type="button" className={SECONDARY_ACTION} disabled={saving} onClick={onReturn}>
          Voltar à autorização da atividade
        </button>
      ) : null}
      {confirmar.dialogo}
    </section>
  )
}
