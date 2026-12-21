'use client'

import {
  type DeclareExistingProfileAgeCommand,
  ParentAgeDeclarationReceiptSchema,
  type ParentAgeRegularizationView,
  ParentAgeRegularizationViewSchema,
} from '@sistemazero/core/assurance/parent-age-declaration'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { StudyRequestError } from '@sistemazero/member-shell/lib/study-request'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import {
  ConfirmarLink,
  useConfirmarQueEVoce,
} from '@/components/familia/confirmar/confirmar-dialogo'
import { confirmarHref } from '@/lib/confirmar'
import { childHref } from '../parent-routes'

const unavailable = 'Não conseguimos conferir a declaração agora. Tente novamente.'
async function responseError(response: Response) {
  const data: unknown = await response.json().catch(() => null)
  const detail = data && typeof data === 'object' && 'error' in data ? data.error : null
  const code =
    detail && typeof detail === 'object' && 'code' in detail && typeof detail.code === 'string'
      ? detail.code
      : 'SERVICE_UNAVAILABLE'
  const message =
    response.status < 500 &&
    detail &&
    typeof detail === 'object' &&
    'message' in detail &&
    typeof detail.message === 'string'
      ? detail.message
      : unavailable
  return new StudyRequestError(code, message)
}

/** The declaration is independent from saving the registry and from any admission or license. */
export function ParentAgeRegularization({ profileId }: { profileId: string }) {
  return <ForProfile key={profileId} profileId={profileId} />
}
function ForProfile({ profileId }: { profileId: string }) {
  const [view, setView] = useState<ParentAgeRegularizationView | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [recorded, setRecorded] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [reading, setReading] = useState(0)
  const [reauth, setReauth] = useState(false)
  const confirmar = useConfirmarQueEVoce()
  const current = useRef(false),
    pending = useRef<{ key: string; command: DeclareExistingProfileAgeCommand } | null>(null)
  const checkboxId = useId(),
    headingId = useId()
  const path = `/api/familia/children/${profileId}/declaracao-etaria`
  useLayoutEffect(() => {
    current.current = true
    const invalidate = () => {
      current.current = false
      setView(null)
      setRecorded(false)
      setMessage('A sessão mudou. Abra esta página novamente.')
    }
    const storage = (event: StorageEvent) => {
      if (event.key === 'sz:kids:session-change') invalidate()
    }
    window.addEventListener('sz:session-changed', invalidate)
    window.addEventListener('storage', storage)
    return () => {
      current.current = false
      window.removeEventListener('sz:session-changed', invalidate)
      window.removeEventListener('storage', storage)
    }
  }, [])
  useEffect(() => {
    if (!current.current || reading < 0) return
    const controller = new AbortController()
    setView(null)
    setConfirmed(false)
    setMessage(null)
    async function read() {
      try {
        const response = await sessionFetch(path, {
          cache: 'no-store',
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]),
        })
        if (!response.ok) throw await responseError(response)
        const parsed = ParentAgeRegularizationViewSchema.safeParse(await response.json())
        if (!parsed.success || parsed.data.profileId !== profileId) throw new Error(unavailable)
        if (current.current && !controller.signal.aborted) setView(parsed.data)
      } catch (error) {
        if (current.current && !controller.signal.aborted)
          setMessage(error instanceof StudyRequestError ? error.message : unavailable)
      }
    }
    void read()
    return () => controller.abort()
  }, [path, profileId, reading])

  async function declare() {
    if (
      !current.current ||
      busy ||
      !confirmed ||
      !view ||
      view.status.state !== 'declaration_available'
    )
      return
    const terms = view.status.terms
    const base = {
      expectedProfileAgeVersion: view.profileAgeVersion,
      expectedGuardianVersion: view.guardianAuthorizationVersion,
      declaration: {
        policyId: terms.policyId,
        policyVersion: terms.policyVersion,
        methodRef: terms.methodRef,
        reviewedBodySha256: terms.bodySha256,
        confirmation: 'i_declare_birth_date_for_this_child' as const,
      },
    }
    const key = JSON.stringify([profileId, base])
    if (pending.current?.key !== key)
      pending.current = { key, command: { requestId: crypto.randomUUID(), ...base } }
    const command = pending.current.command
    setBusy(true)
    setMessage(null)
    setReauth(false)
    try {
      const response = await sessionFetch(path, {
        method: 'POST',
        cache: 'no-store',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(command),
        signal: AbortSignal.timeout(20_000),
      })
      if (!response.ok) throw await responseError(response)
      const parsed = ParentAgeDeclarationReceiptSchema.safeParse(await response.json())
      if (
        !parsed.success ||
        parsed.data.profileId !== profileId ||
        parsed.data.requestId !== command.requestId ||
        parsed.data.profileAgeVersion !== command.expectedProfileAgeVersion
      )
        throw new Error(unavailable)
      if (!current.current) return
      setRecorded(true)
      setReading((value) => value + 1)
    } catch (error) {
      if (!current.current) return
      setMessage(error instanceof StudyRequestError ? error.message : unavailable)
      if (error instanceof StudyRequestError) {
        setReauth(error.code === 'PARENT_REAUTH_REQUIRED')
        if (['AGE_ASSESSMENT_CONFLICT', 'GUARDIAN_VERSION_CONFLICT'].includes(error.code))
          setView(null)
      }
    } finally {
      if (current.current) setBusy(false)
    }
  }

  const status = view?.status
  return (
    <section
      aria-labelledby={headingId}
      className="sz-card mx-auto mb-6 flex w-full max-w-xl flex-col gap-4 p-6"
    >
      <h2 id={headingId} className="sz-display font-extrabold text-lg">
        Nascimento e declaração do responsável
      </h2>
      <p className="text-muted-foreground text-sm">
        Esta declaração registra o nascimento informado. Ela não é uma verificação de idade e não
        libera plano, ferramentas ou recursos sociais.
      </p>
      {recorded && (
        <p role="status" className="text-sm">
          Declaração registrada. A situação atual é conferida separadamente abaixo.
        </p>
      )}
      {message && (
        <p role="alert" className="text-sm">
          {message}
        </p>
      )}
      {!status && !message && (
        <p role="status" className="text-sm">
          Conferindo o cadastro…
        </p>
      )}
      {status?.state === 'birth_date_required' && (
        <p className="text-sm">
          Informe e salve a data de nascimento no cadastro abaixo. Depois, volte aqui para conferir
          a declaração.
        </p>
      )}
      {status?.state === 'not_required' && (
        <p className="text-sm">
          {status.basis === 'human_verification'
            ? 'Há uma avaliação humana vigente. Não é necessário enviar uma declaração agora.'
            : 'Há uma declaração vigente para o uso educativo previsto nas regras atuais. A idade permanece sem verificação suficiente.'}
        </p>
      )}
      {status?.state === 'manual_review_required' && (
        <p className="text-sm">
          Este cadastro precisa de análise da equipe. Uma nova declaração não substitui a avaliação
          existente. Entre pelo canal de atendimento disponível à sua família.
        </p>
      )}
      {status?.state === 'temporarily_unavailable' && (
        <p role="status" className="text-sm">
          As regras ou a avaliação não puderam ser confirmadas. Tente novamente em instantes.
        </p>
      )}
      {status?.state === 'declaration_available' && view && (
        <>
          <p className="break-words text-sm">
            Confira a data de nascimento de <strong>{view.label}</strong>:{' '}
            <strong>
              {view.birthDate
                ? new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(
                    new Date(`${view.birthDate}T00:00:00Z`),
                  )
                : ''}
            </strong>
            . Se estiver incorreta, ajuste o cadastro antes de declarar.
          </p>
          <details className="text-sm">
            <summary className="min-h-11 cursor-pointer font-bold">Regras desta declaração</summary>
            <p className="mt-2 whitespace-pre-wrap break-words">{status.terms.rationale}</p>
            <p className="mt-2 break-words text-muted-foreground">
              Versão: {status.terms.policyVersion}
            </p>
          </details>
          <label htmlFor={checkboxId} className="flex min-h-11 items-start gap-3 text-sm">
            <input
              id={checkboxId}
              type="checkbox"
              checked={confirmed}
              disabled={busy}
              onChange={(event) => setConfirmed(event.target.checked)}
              className="mt-1 size-5 shrink-0"
            />
            Confirmo que a data de nascimento exibida pertence a esta criança e declaro essa
            informação como responsável.
          </label>
          <button
            type="button"
            className="sz-btn-gradient min-h-11 self-start rounded-full px-5 disabled:opacity-50"
            disabled={busy || !confirmed}
            onClick={() => void declare()}
          >
            {busy ? 'Registrando…' : 'Registrar declaração'}
          </button>
        </>
      )}
      {reauth && (
        // Mesa da família, lote 7: o diálogo abre no lugar (o link é a reserva sem JS). Confirmado,
        // a declaração segue com o MESMO pedido (`requestId` guardado), sem duplicar.
        <ConfirmarLink
          className="min-h-11 self-start font-bold underline"
          href={confirmarHref(childHref(profileId, 'perfil'), 'declarar-idade')}
          onAbrir={() => confirmar.pedir({ tipo: 'declarar-idade' }, () => void declare())}
        />
      )}
      {(!status || status.state === 'temporarily_unavailable') &&
        message !== 'A sessão mudou. Abra esta página novamente.' && (
          <button
            type="button"
            disabled={busy}
            className="min-h-11 self-start font-bold underline"
            onClick={() => setReading((value) => value + 1)}
          >
            Conferir novamente
          </button>
        )}
      {confirmar.dialogo}
    </section>
  )
}
