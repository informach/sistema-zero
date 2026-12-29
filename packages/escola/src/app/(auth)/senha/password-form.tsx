'use client'

import { useState } from 'react'

/** A régua da senha do Auth (a mesma do Família). */
const MIN_PASSWORD = 10

const SERVER_MESSAGES: Record<string, string> = {
  INVALID_OTP: 'Código errado ou vencido. Confira os 6 números ou peça outro código.',
  TOO_MANY_ATTEMPTS: 'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
  // O limite da borda chega cru no passo de salvar.
  TOO_MANY_REQUESTS: 'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
  SERVICE_UNAVAILABLE: 'O acesso está fora do ar agora. Tente de novo em alguns instantes.',
  VALIDATION_ERROR: `Escolha uma senha com pelo menos ${MIN_PASSWORD} caracteres.`,
}
const EMAIL_ERROR = 'Digite um e-mail como nome@escola.com.br.'
const NETWORK_ERROR =
  'Não foi possível falar com o Escola agora. Confira a internet e tente de novo.'

type Step = 'email' | 'nova' | 'feito'
type Errors = { email?: string; code?: string; password?: string; confirm?: string }

function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

async function postJson(path: string, body: unknown): Promise<Response> {
  return fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

async function errorCodeOf(res: Response): Promise<string> {
  const body = (await res.json().catch(() => null)) as { error?: { code?: unknown } } | null
  return typeof body?.error?.code === 'string' ? body.error.code : ''
}

/**
 * Dois passos, pelas rotas do member-shell: o código de `password_reset` no e-mail
 * (`/api/auth/otp/request`) e a senha nova com o código (`/api/auth/password/reset-otp`).
 * Anti-enumeração: pedir o código responde 200 com ou sem conta, e a tela segue para o passo 2.
 */
export function PasswordForm() {
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [resent, setResent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function run(fn: () => Promise<void>) {
    setLoading(true)
    setServerError(null)
    try {
      await fn()
    } catch {
      setServerError(NETWORK_ERROR)
    } finally {
      setLoading(false)
    }
  }

  async function sendCode(again = false) {
    if (!looksLikeEmail(email)) return setErrors({ email: EMAIL_ERROR })
    setErrors({})
    await run(async () => {
      const res = await postJson('/api/auth/otp/request', {
        email: email.trim(),
        purpose: 'password_reset',
      })
      if (!res.ok) {
        const errorCode = await errorCodeOf(res)
        if (errorCode === 'INVALID_INPUT') {
          setStep('email')
          return setErrors({ email: EMAIL_ERROR })
        }
        return setServerError(
          SERVER_MESSAGES[errorCode] ?? 'Não foi possível enviar o código. Tente de novo.',
        )
      }
      setCode('')
      setResent(again)
      setStep('nova')
    })
  }

  async function savePassword() {
    const next: Errors = {}
    if (!/^\d{6}$/.test(code)) next.code = 'Digite os 6 números do código.'
    if (password.length < MIN_PASSWORD)
      next.password = `A senha precisa de pelo menos ${MIN_PASSWORD} caracteres.`
    if (confirm !== password) next.confirm = 'As duas senhas estão diferentes.'
    setErrors(next)
    if (next.code || next.password || next.confirm) return
    await run(async () => {
      const res = await postJson('/api/auth/password/reset-otp', {
        email: email.trim(),
        code,
        newPassword: password,
      })
      if (res.ok) return setStep('feito')
      const errorCode = await errorCodeOf(res)
      setServerError(
        SERVER_MESSAGES[errorCode] ?? 'Não foi possível salvar a senha. Tente de novo.',
      )
    })
  }

  function startOver() {
    setStep('email')
    setCode('')
    setPassword('')
    setConfirm('')
    setResent(false)
    setErrors({})
    setServerError(null)
  }

  if (step === 'feito') {
    return (
      <div className="escola-form">
        <p role="status" className="escola-alert" data-tone="ok">
          Senha salva. Por segurança, saímos da sua conta nos outros aparelhos. Entre de novo com o
          e-mail e a senha nova.
        </p>
        <a href="/login" className="escola-btn">
          Ir para entrar
        </a>
      </div>
    )
  }

  return (
    <form
      noValidate
      className="escola-form"
      onSubmit={async (event) => {
        event.preventDefault()
        if (step === 'email') return sendCode()
        return savePassword()
      }}
    >
      <div className="escola-field">
        <label htmlFor="email">E-mail</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          className="escola-input"
          value={email}
          readOnly={step === 'nova'}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? 'email-erro' : undefined}
        />
        {errors.email ? (
          <p id="email-erro" className="escola-field-error">
            {errors.email}
          </p>
        ) : null}
      </div>

      {step === 'nova' ? (
        <>
          <p className="escola-alert" data-tone="ok">
            {resent ? 'Código enviado de novo. ' : ''}Se houver uma conta com este e-mail, enviamos
            um código de 6 números. Confira também a caixa de spam.
          </p>
          <FormField
            id="codigo"
            label="Código do e-mail"
            value={code}
            error={errors.code}
            inputMode="numeric"
            autoComplete="one-time-code"
            onChange={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
          />
          <FormField
            id="senha"
            label="Senha nova"
            type="password"
            hint={`Pelo menos ${MIN_PASSWORD} caracteres.`}
            value={password}
            error={errors.password}
            autoComplete="new-password"
            onChange={setPassword}
          />
          <FormField
            id="repetir"
            label="Repita a senha nova"
            type="password"
            value={confirm}
            error={errors.confirm}
            autoComplete="new-password"
            onChange={setConfirm}
          />
        </>
      ) : null}

      {serverError ? (
        <p role="alert" className="escola-alert" data-tone="error">
          {serverError}
        </p>
      ) : null}

      <button type="submit" className="escola-btn" disabled={loading}>
        {loading ? 'Aguarde...' : step === 'email' ? 'Enviar código' : 'Salvar a senha'}
      </button>

      {step === 'nova' ? (
        <>
          <button
            type="button"
            className="escola-link"
            disabled={loading}
            onClick={() => sendCode(true)}
          >
            Enviar outro código
          </button>
          <button type="button" className="escola-link" disabled={loading} onClick={startOver}>
            Usar outro e-mail
          </button>
        </>
      ) : null}

      <a href="/login" className="escola-link">
        Voltar para entrar
      </a>
    </form>
  )
}

function FormField({
  id,
  label,
  value,
  error,
  hint,
  type = 'text',
  inputMode,
  autoComplete,
  onChange,
}: {
  id: string
  label: string
  value: string
  error?: string
  hint?: string
  type?: 'text' | 'password'
  inputMode?: 'numeric'
  autoComplete: string
  onChange: (value: string) => void
}) {
  const described = [hint ? `${id}-dica` : null, error ? `${id}-erro` : null]
    .filter(Boolean)
    .join(' ')
  return (
    <div className="escola-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        maxLength={type === 'text' && inputMode === 'numeric' ? 6 : undefined}
        className="escola-input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={described || undefined}
      />
      {hint ? (
        <p id={`${id}-dica`} className="escola-sub">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-erro`} className="escola-field-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}
