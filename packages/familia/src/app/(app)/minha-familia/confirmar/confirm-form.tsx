'use client'

import {
  SessionStepUpCodeReceiptSchema,
  SessionStepUpReceiptSchema,
} from '@sistemazero/core/account-session'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { useEffect, useRef, useState } from 'react'
import {
  AuthAlert,
  CODE_ERROR,
  CodeInput,
  clockTime,
  describedBy,
  errorCodeOf,
  Field,
  LiveMessage,
  NETWORK_ERROR,
  PasswordField,
  postJson,
  SubmitButton,
  TextButton,
} from '@/components/community/auth/auth-fields'

type Mode = 'password' | 'code'

const ERRORS: Record<string, string> = {
  INVALID_CREDENTIALS: 'A senha não confere. Confira e tente de novo.',
  INVALID_OTP: 'O código não confere ou já venceu. Peça um novo.',
  PASSWORD_NOT_SET: 'Sua conta ainda não tem senha. Use o código por e-mail.',
  TOO_MANY_ATTEMPTS: 'Muitas tentativas seguidas. Espere um pouco e tente de novo.',
  RATE_LIMITED: 'Muitas tentativas seguidas. Espere um pouco e tente de novo.',
  UNAUTHENTICATED: 'Sua sessão terminou. Entre de novo na sua conta.',
  UNAUTHORIZED: 'Sua sessão terminou. Entre de novo na sua conta.',
  IMPERSONATION_FORBIDDEN: 'A confirmação é só da própria conta do responsável.',
  OWN_ACCOUNT_REQUIRED: 'A confirmação é só da própria conta do responsável.',
  STEP_UP_SESSION_REQUIRED: 'Entre de novo na sua conta para continuar.',
  SESSION_CHANGED: 'A conta mudou em outra aba. Reabra esta página para continuar.',
}

function messageFor(code: string): string {
  return ERRORS[code] ?? 'Não conseguimos confirmar agora. Tente de novo em instantes.'
}

/**
 * Senha ou código por e-mail. Confirmado, volta (navegação completa) para onde a pessoa estava. Lote F
 * (o bilhete da escola): com `onConfirmed`, fica na mesma página e avisa quem chamou, que refaz o
 * pedido sem perder o que a pessoa digitou.
 */
export function ConfirmIdentityForm({
  next,
  onConfirmed,
  cancelar,
}: {
  next: string
  onConfirmed?: () => void
  /**
   * "Agora não" logo abaixo de "Confirmar e continuar" (o diálogo e a página reserva do lote 7):
   * quem chama dá o botão ou o link. Sem ele, nada muda (o bilhete e a junção).
   */
  cancelar?: React.ReactNode
}) {
  const [mode, setMode] = useState<Mode>('password')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [code, setCode] = useState('')
  const [codeSentAt, setCodeSentAt] = useState<Date | null>(null)
  const [codeRequested, setCodeRequested] = useState(false)
  const [loading, setLoading] = useState(false)
  const [requesting, setRequesting] = useState(false)
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [live, setLive] = useState('')
  const pending = useRef<AbortController | null>(null)
  const ended = useRef(false)
  const capture = useLearningRequestInstance('account-step-up', () => {
    ended.current = true
    pending.current?.abort()
    setPassword('')
    setCode('')
    setCodeSentAt(null)
    setCodeRequested(false)
    setLoading(false)
    setRequesting(false)
    setError(messageFor('SESSION_CHANGED'))
    setFieldError('')
    setLive('')
  })
  useEffect(() => () => pending.current?.abort(), [])

  function switchMode(target: Mode) {
    if (pending.current || ended.current) return
    setMode(target)
    setError('')
    setFieldError('')
    setLive(target === 'password' ? 'Confirmar com a senha.' : 'Confirmar com um código.')
  }

  async function requestCode() {
    if (pending.current || ended.current) return
    const controller = new AbortController()
    pending.current = controller
    const current = capture()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)])
    setRequesting(true)
    setError('')
    try {
      const res = await postJson('/api/familia/confirmar/codigo', {}, { signal })
      signal.throwIfAborted()
      if (!current()) return
      if (!res.ok) {
        const code = await errorCodeOf(res)
        if (current()) setError(messageFor(code))
        return
      }
      const result = SessionStepUpCodeReceiptSchema.safeParse(await res.json().catch(() => null))
      if (!current()) return
      if (!result.success) {
        setError(NETWORK_ERROR)
        return
      }
      setCodeRequested(true)
      if (!result.data.sent) {
        setLive(
          'Nenhum novo código foi enviado agora. Se você já recebeu um código, pode usá-lo; caso contrário, aguarde e tente novamente.',
        )
        return
      }
      const now = new Date()
      setCodeSentAt(now)
      setLive(`Código enviado ao seu e-mail às ${clockTime(now)}.`)
    } catch {
      if (current()) setError(NETWORK_ERROR)
    } finally {
      if (pending.current === controller) pending.current = null
      if (current()) setRequesting(false)
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending.current || ended.current) return
    setError('')
    setFieldError('')
    if (mode === 'password' && !password) {
      setFieldError('Digite a sua senha.')
      return
    }
    if (mode === 'code' && code.length !== 6) {
      setFieldError(CODE_ERROR)
      return
    }
    const controller = new AbortController()
    pending.current = controller
    const current = capture()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)])
    setLoading(true)
    try {
      const res = await postJson(
        '/api/familia/confirmar',
        mode === 'password' ? { password } : { code },
        { signal },
      )
      signal.throwIfAborted()
      if (!current()) return
      if (!res.ok) {
        const errorCode = await errorCodeOf(res)
        if (!current()) return
        if (errorCode === 'UNAUTHENTICATED' || errorCode === 'UNAUTHORIZED') {
          window.location.replace('/login')
          return
        }
        setError(messageFor(errorCode))
        return
      }
      const receipt = SessionStepUpReceiptSchema.safeParse(await res.json().catch(() => null))
      if (!current()) return
      if (!receipt.success) {
        setError(NETWORK_ERROR)
        return
      }
      if (onConfirmed) {
        onConfirmed()
        return
      }
      // Navegação completa: a página de destino relê a sessão com o login recente.
      window.location.replace(next)
    } catch {
      if (current()) setError(NETWORK_ERROR)
    } finally {
      if (pending.current === controller) pending.current = null
      if (current()) setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <LiveMessage message={live} />
      {/* As duas maneiras lado a lado, como a prancha `Confirmar` (Mesa da família, lote 7). */}
      <fieldset className="sz-flat grid grid-cols-2 gap-1 p-1" disabled={loading || requesting}>
        <legend className="sr-only">Como você quer confirmar</legend>
        {(
          [
            ['password', 'Com a senha'],
            ['code', 'Com código por e-mail'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            onClick={() => switchMode(value)}
            className={
              mode === value
                ? 'min-h-11 rounded-[11px] bg-card px-2 font-extrabold text-[0.95rem] text-foreground leading-tight shadow-(--sombra-cartao)'
                : 'min-h-11 rounded-[11px] px-2 font-extrabold text-[0.95rem] text-muted-foreground leading-tight hover:text-foreground'
            }
          >
            {label}
          </button>
        ))}
      </fieldset>

      {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}

      {mode === 'password' ? (
        <Field id="confirmar-senha" label="Sua senha" error={fieldError || undefined}>
          <PasswordField
            id="confirmar-senha"
            value={password}
            onChange={setPassword}
            visible={visible}
            onToggle={() => setVisible((v) => !v)}
            autoComplete="current-password"
            invalid={Boolean(fieldError)}
            ariaDescribedBy={describedBy('confirmar-senha', { error: Boolean(fieldError) })}
          />
        </Field>
      ) : (
        <>
          {codeSentAt ? (
            <AuthAlert tone="ok">
              Enviamos um código para o e-mail da sua conta às {clockTime(codeSentAt)}.
            </AuthAlert>
          ) : (
            <AuthAlert tone="info" live={false}>
              O código vai para o e-mail da sua conta.
            </AuthAlert>
          )}
          {codeRequested ? (
            <Field
              id="confirmar-codigo"
              label="Código enviado ao seu e-mail"
              error={fieldError || undefined}
            >
              <CodeInput
                id="confirmar-codigo"
                value={code}
                onChange={setCode}
                invalid={Boolean(fieldError)}
                ariaDescribedBy={describedBy('confirmar-codigo', { error: Boolean(fieldError) })}
              />
            </Field>
          ) : null}
          <div>
            <TextButton onClick={requestCode} disabled={requesting}>
              {requesting ? 'Enviando…' : codeSentAt ? 'Enviar outro código' : 'Enviar o código'}
            </TextButton>
          </div>
        </>
      )}

      {mode === 'password' || codeRequested || cancelar ? (
        <div className="flex flex-col gap-2.5">
          {mode === 'password' || codeRequested ? (
            <SubmitButton loading={loading}>Confirmar e continuar</SubmitButton>
          ) : null}
          {cancelar}
        </div>
      ) : null}
    </form>
  )
}
