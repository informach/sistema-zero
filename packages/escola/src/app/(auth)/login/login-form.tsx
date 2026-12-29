'use client'

import { type ReactNode, useState } from 'react'
import { safeEscolaNext } from '@/lib/escola-next'

/** Criar a primeira senha ou trocar a esquecida, pelo código no e-mail (`/senha`). */
const PASSWORD_HELP_HREF = '/senha'

/** As recusas do servidor, ditas para quem está entrando, com o próximo passo. */
const SERVER_MESSAGES: Record<string, ReactNode> = {
  INVALID_CREDENTIALS:
    'E-mail ou senha incorretos. Confira e tente de novo, ou entre com o código no e-mail.',
  INVALID_OTP: 'Código errado ou vencido. Confira os 6 números ou peça outro código.',
  // O Auth só abre a sessão do Escola para quem tem vínculo de equipe ativo com uma escola (J4b).
  SCHOOL_STAFF_REQUIRED:
    'Esta conta não faz parte da equipe de uma escola. Peça o convite para a gestão da sua escola.',
  INACTIVE: 'Esta conta está inativa. Fale com a equipe do Sistema Zero.',
  // O Auth exige senha de algumas contas para mandar o código de entrar.
  PASSWORD_NOT_SET: (
    <>
      Esta conta precisa de uma senha para receber o código, e ela ainda não foi criada.{' '}
      <a href={PASSWORD_HELP_HREF} className="escola-link">
        Criar ou recuperar senha
      </a>
    </>
  ),
  TOO_MANY_ATTEMPTS: 'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
  SERVICE_UNAVAILABLE: 'O acesso está fora do ar agora. Tente de novo em alguns instantes.',
}
const EMAIL_INPUT_ERROR = 'Confira o e-mail digitado.'
const NETWORK_ERROR =
  'Não foi possível falar com o Escola agora. Confira a internet e tente de novo.'

type Mode = 'otp' | 'password'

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
 * Entrar no Escola: pelo código no e-mail (padrão: a senha é opcional) ou pela senha. O BFF pede ao
 * Auth uma sessão do Escola (`app: 'escola'`); a recusa vira um aviso escrito acima do botão.
 * Depois de entrar, vai para `next` (a página pedida antes do login), conferido de novo aqui.
 */
export function LoginForm({ next }: { next?: string | null }) {
  const [mode, setMode] = useState<Mode>('otp')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<ReactNode>(null)
  const [loading, setLoading] = useState(false)

  function goHome() {
    // Navegação de DOCUMENTO: o login muda cookies HttpOnly e o full load garante que o servidor
    // veja a sessão nova; `replace` tira o /login do histórico.
    window.location.replace(safeEscolaNext(next) ?? '/')
  }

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

  async function refuse(res: Response, fallback: string) {
    const errorCode = await errorCodeOf(res)
    if (errorCode === 'INVALID_INPUT') return setEmailError(EMAIL_INPUT_ERROR)
    setServerError(SERVER_MESSAGES[errorCode] ?? fallback)
  }

  function checkEmail(): boolean {
    const ok = looksLikeEmail(email)
    setEmailError(ok ? null : 'Digite um e-mail como nome@escola.com.br.')
    return ok
  }

  async function submitPassword() {
    const okEmail = checkEmail()
    setFieldError(password ? null : 'Digite a sua senha.')
    if (!okEmail || !password) return
    await run(async () => {
      const res = await postJson('/api/auth/login', { email: email.trim(), password })
      if (res.ok) return goHome()
      await refuse(res, 'Não foi possível entrar. Tente de novo.')
    })
  }

  async function sendCode() {
    if (!checkEmail()) return
    await run(async () => {
      // Anti-enumeração: com o Auth de pé a resposta é sempre 200. Limite e indisponibilidade são
      // reais e a pessoa precisa saber.
      const res = await postJson('/api/auth/otp/request', {
        email: email.trim(),
        purpose: 'sign_in',
      })
      if (!res.ok) return refuse(res, 'Não foi possível enviar o código. Tente de novo.')
      setCode('')
      setCodeSent(true)
    })
  }

  async function verifyCode() {
    const ok = /^\d{6}$/.test(code)
    setFieldError(ok ? null : 'Digite os 6 números do código.')
    if (!ok) return
    await run(async () => {
      const res = await postJson('/api/auth/otp/verify', { email: email.trim(), code })
      if (res.ok) return goHome()
      await refuse(res, 'Não foi possível entrar. Tente de novo.')
    })
  }

  function switchMode(next: Mode) {
    if (next === mode || loading) return
    setMode(next)
    setPassword('')
    setCode('')
    setCodeSent(false)
    setEmailError(null)
    setFieldError(null)
    setServerError(null)
  }

  return (
    <div className="escola-form">
      <fieldset className="escola-modes">
        <legend className="sr-only">Como você quer entrar</legend>
        <button
          type="button"
          className="escola-mode"
          aria-pressed={mode === 'otp'}
          onClick={() => switchMode('otp')}
        >
          Com código no e-mail
        </button>
        <button
          type="button"
          className="escola-mode"
          aria-pressed={mode === 'password'}
          onClick={() => switchMode('password')}
        >
          Com senha
        </button>
      </fieldset>

      <form
        noValidate
        className="escola-form"
        onSubmit={async (event) => {
          event.preventDefault()
          if (mode === 'password') return submitPassword()
          return codeSent ? verifyCode() : sendCode()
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
            readOnly={mode === 'otp' && codeSent}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? 'email-erro' : undefined}
          />
          {emailError ? (
            <p id="email-erro" className="escola-field-error">
              {emailError}
            </p>
          ) : null}
        </div>

        {mode === 'password' ? (
          <div className="escola-field">
            <label htmlFor="senha">Senha</label>
            <input
              id="senha"
              type="password"
              autoComplete="current-password"
              className="escola-input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? 'senha-erro' : undefined}
            />
            {fieldError ? (
              <p id="senha-erro" className="escola-field-error">
                {fieldError}
              </p>
            ) : null}
            <a href={PASSWORD_HELP_HREF} className="escola-link">
              Criar ou recuperar senha
            </a>
          </div>
        ) : null}

        {mode === 'otp' && codeSent ? (
          <>
            <p className="escola-alert" data-tone="ok">
              Se houver uma conta com este e-mail, enviamos um código de 6 números. Confira também a
              caixa de spam.
            </p>
            <div className="escola-field">
              <label htmlFor="codigo">Código de acesso</label>
              <input
                id="codigo"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className="escola-input"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                aria-invalid={fieldError ? true : undefined}
                aria-describedby={fieldError ? 'codigo-erro' : undefined}
              />
              {fieldError ? (
                <p id="codigo-erro" className="escola-field-error">
                  {fieldError}
                </p>
              ) : null}
            </div>
          </>
        ) : null}

        {serverError ? (
          <p role="alert" className="escola-alert" data-tone="error">
            {serverError}
          </p>
        ) : null}

        <button type="submit" className="escola-btn" disabled={loading}>
          {loading ? 'Aguarde...' : mode === 'otp' && !codeSent ? 'Enviar código' : 'Entrar'}
        </button>

        {mode === 'otp' && codeSent ? (
          <button
            type="button"
            className="escola-link"
            disabled={loading}
            onClick={() => {
              setCodeSent(false)
              setCode('')
              setFieldError(null)
              setServerError(null)
            }}
          >
            Usar outro e-mail
          </button>
        ) : null}
      </form>
    </div>
  )
}
