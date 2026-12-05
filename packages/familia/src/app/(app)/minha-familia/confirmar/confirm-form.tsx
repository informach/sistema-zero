'use client'

import { useState } from 'react'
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
}: {
  next: string
  onConfirmed?: () => void
}) {
  const [mode, setMode] = useState<Mode>('password')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [code, setCode] = useState('')
  const [codeSentAt, setCodeSentAt] = useState<Date | null>(null)
  const [loading, setLoading] = useState(false)
  const [requesting, setRequesting] = useState(false)
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [live, setLive] = useState('')

  function switchMode(target: Mode) {
    setMode(target)
    setError('')
    setFieldError('')
    setLive(target === 'password' ? 'Confirmar com a senha.' : 'Confirmar com um código.')
  }

  async function requestCode() {
    setRequesting(true)
    setError('')
    try {
      const res = await postJson('/api/familia/confirmar/codigo', {})
      if (!res.ok) {
        setError(messageFor(await errorCodeOf(res)))
        return
      }
      const now = new Date()
      setCodeSentAt(now)
      setLive(`Código enviado ao seu e-mail às ${clockTime(now)}.`)
    } catch {
      setError(NETWORK_ERROR)
    } finally {
      setRequesting(false)
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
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
    setLoading(true)
    try {
      const res = await postJson(
        '/api/familia/confirmar',
        mode === 'password' ? { password } : { code },
      )
      if (!res.ok) {
        const errorCode = await errorCodeOf(res)
        if (errorCode === 'UNAUTHENTICATED' || errorCode === 'UNAUTHORIZED') {
          window.location.replace('/login')
          return
        }
        setError(messageFor(errorCode))
        setLoading(false)
        return
      }
      if (onConfirmed) {
        setLoading(false)
        onConfirmed()
        return
      }
      // Navegação completa: a página de destino relê a sessão com o login recente.
      window.location.replace(next)
    } catch {
      setError(NETWORK_ERROR)
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <LiveMessage message={live} />
      <fieldset className="flex flex-wrap gap-2">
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
                ? 'sz-chip sz-chip-acao min-h-11 px-4'
                : 'sz-chip min-h-11 px-4 hover:bg-(--acao-tint)'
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
          {codeSentAt ? (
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

      {mode === 'password' || codeSentAt ? (
        <SubmitButton loading={loading}>Confirmar e continuar</SubmitButton>
      ) : null}
    </form>
  )
}
