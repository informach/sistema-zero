'use client'

import { LockKeyhole, Mail } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  AuthAlert,
  CODE_ERROR,
  CodeInput,
  clockTime,
  describedBy,
  EMAIL_HINT_ERROR,
  errorCodeOf,
  Field,
  FormularioDeAcesso,
  inputClass,
  LiveMessage,
  looksLikeEmail,
  NETWORK_ERROR,
  PasswordField,
  postJson,
  SubmitButton,
  TextButton,
} from '@/components/community/auth/auth-fields'
import { cn } from '@/lib/cn'
import { afterLoginHref, safeLoginNext, signupHref } from '@/lib/login-next'
import { useInterativo } from '@/lib/use-interativo'

/** As recusas do servidor, ditas para quem está entrando (sem jargão, com o próximo passo). */
const SERVER_MESSAGES: Record<string, ReactNode> = {
  INVALID_CREDENTIALS: (
    <>
      <strong>E-mail ou senha incorretos.</strong> Confira as letras maiúsculas e tente de novo, ou
      use “Esqueci a senha”.
    </>
  ),
  INVALID_OTP: (
    <>
      <strong>Código errado ou vencido.</strong> Confira os 6 números ou toque em Reenviar código.
    </>
  ),
  INACTIVE: (
    <>
      <strong>Esta conta está inativa.</strong> Veja na ajuda para entrar como falar com a equipe.
    </>
  ),
  // Só a conta da EQUIPE ainda exige senha para receber o código; a de cliente entra sem ela.
  PASSWORD_NOT_SET: (
    <>
      <strong>Você ainda não criou a sua senha.</strong> Contas da equipe precisam de senha: use
      “Esqueci a senha” para criar a sua pelo código do e-mail.
    </>
  ),
  TOO_MANY_ATTEMPTS: 'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
  TOO_MANY_REQUESTS: 'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
  SERVICE_UNAVAILABLE: 'O acesso está fora do ar agora. Tente de novo em alguns instantes.',
}

type Mode = 'password' | 'otp'
type Errors = { email?: string; password?: string; code?: string }

/**
 * Entrar (direção de arte de 18/10/2026): por SENHA (padrão) ou por CÓDIGO no e-mail. Os erros
 * ficam escritos embaixo do campo e a recusa do servidor vira um aviso fixo acima do botão. Depois
 * de entrar, vai ao Início; com `next` aceito (a lista fechada de `login-next`, que inclui o bilhete
 * da escola da revisão do lote F, conferida de novo aqui por `safeLoginNext`), volta para ele
 * passando pelas boas-vindas.
 */
export function LoginForm({
  notice,
  curso = false,
  emailInicial = '',
  senha = false,
  pedido,
  codigo = false,
  next = null,
}: {
  curso?: boolean
  emailInicial?: string
  senha?: boolean
  pedido?: string
  codigo?: boolean
  notice?: ReactNode
  /** O retorno já conferido pela página (`safeLoginNext`): a entrada das portas do funil. */
  next?: string | null
}) {
  const pronto = useInterativo()
  // Enquanto o formulário prepara o acesso, a própria página já sabe trocar o modo.
  // O endereço só leva o destino validado e a referência do pedido.
  function caminho(modo: 'senha' | 'codigo') {
    const params = new URLSearchParams({ modo })
    if (next) params.set('next', next)
    if (pedido) params.set('pedido', pedido)
    return `/login?${params}`
  }
  const [mode, setMode] = useState<Mode>((curso && !senha) || codigo ? 'otp' : 'password')
  const [email, setEmail] = useState(emailInicial)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(Boolean(emailInicial))
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState<ReactNode>(null)
  const [loading, setLoading] = useState(false)
  const [resentAt, setResentAt] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  // "Primeiro acesso" e "Usar outro e-mail" saem da tela ao clicar. O foco vai para o campo
  // do e-mail. Depois do envio, vai para o código.
  const emailInput = useRef<HTMLInputElement>(null)
  const codeInput = useRef<HTMLDivElement>(null)
  const focusAfter = useRef<'email' | 'code' | null>(null)
  useEffect(() => {
    const target = focusAfter.current
    focusAfter.current = null
    if (target === 'email' && mode === 'otp' && !codeSent) emailInput.current?.focus()
    if (target === 'code' && codeSent) codeInput.current?.querySelector('input')?.focus()
  }, [codeSent, mode])

  function goHome() {
    // Navegação de DOCUMENTO de propósito: o login muda cookies HttpOnly e o par
    // `router.replace + router.refresh` corre um contra o outro (vercel/next.js#54766). O full
    // load garante que o servidor veja a sessão nova; `replace` tira o /login do histórico.
    // Revisão do lote F: o `next` é conferido de novo aqui (`safeLoginNext`) antes das boas-vindas.
    window.location.replace(afterLoginHref(safeLoginNext(next)))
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
    const code = await errorCodeOf(res)
    // O BFF recusa o e-mail com `INVALID_INPUT` (a régua daqui é a mesma, mas um e-mail colado
    // com espaço no meio ainda chega lá): o erro vai para o campo, onde a pessoa conserta.
    if (code === 'INVALID_INPUT') return setErrors({ email: EMAIL_HINT_ERROR })
    setServerError(SERVER_MESSAGES[code] ?? fallback)
  }

  async function submitPassword() {
    const next: Errors = {}
    if (!looksLikeEmail(email)) next.email = EMAIL_HINT_ERROR
    if (!password) next.password = 'Digite a sua senha.'
    setErrors(next)
    if (next.email || next.password) return
    await run(async () => {
      const res = await postJson('/api/auth/login', { email: email.trim(), password })
      if (res.ok) return goHome()
      await refuse(res, 'Não foi possível entrar. Tente de novo.')
    })
  }

  async function sendCode(resend = false) {
    if (!looksLikeEmail(email)) return setErrors({ email: EMAIL_HINT_ERROR })
    setErrors({})
    await run(async () => {
      // Anti-enumeração: com o Auth de pé a resposta é sempre 200. Limite (429) e indisponibilidade
      // (503) são reais e a pessoa precisa saber.
      const res = await postJson('/api/auth/otp/request', {
        email: email.trim(),
        purpose: 'sign_in',
      })
      if (!res.ok) return refuse(res, 'Não foi possível enviar o código. Tente de novo.')
      setCode('')
      if (resend) {
        const time = clockTime(new Date())
        setResentAt(time)
        setAnnouncement(`Código reenviado às ${time}. Confira o seu e-mail.`)
        return
      }
      setResentAt(null)
      setAnnouncement('Código enviado. Confira o seu e-mail e digite os 6 números.')
      focusAfter.current = 'code'
      setCodeSent(true)
    })
  }

  async function verifyCode() {
    if (code.length < 6) return setErrors({ code: CODE_ERROR })
    setErrors({})
    await run(async () => {
      const res = await postJson('/api/auth/otp/verify', { email: email.trim(), code })
      if (res.ok) return goHome()
      await refuse(res, 'Não foi possível entrar. Tente de novo.')
    })
  }

  function switchMode(next: Mode) {
    // Durante um envio a troca fica parada: a resposta do modo antigo apareceria no modo novo.
    if (next === mode || loading) return
    setMode(next)
    setErrors({})
    setServerError(null)
    setCode('')
    setCodeSent(false)
    setPassword('')
    setResentAt(null)
    setAnnouncement('')
  }

  function useAnotherEmail() {
    focusAfter.current = 'email'
    setCodeSent(false)
    setCode('')
    setErrors({})
    setServerError(null)
    setResentAt(null)
    setAnnouncement('')
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <div className="flex flex-col gap-1.5">
        <h1 className="sz-h1-sm text-[clamp(1.3rem,7vw,1.45rem)] sm:text-[1.7rem]">
          {codeSent
            ? 'Confira seu e-mail'
            : curso
              ? mode === 'otp'
                ? 'Entre com o e-mail da compra'
                : 'Entre com sua senha'
              : 'Bom ver você de novo'}
        </h1>
        {!codeSent ? (
          <p className="text-[0.95rem] text-muted-foreground">
            {curso
              ? mode === 'otp'
                ? 'Vamos enviar um código de 6 números para você entrar sem criar uma senha.'
                : 'Use a senha da sua conta do Família.'
              : 'Entre com o seu e-mail. Cada adulto tem a própria conta.'}
          </p>
        ) : null}
      </div>

      {notice}

      <div
        role="group"
        aria-label="Como você quer entrar"
        className="sz-flat grid grid-cols-[1fr_1.5fr] gap-1 p-1 min-[360px]:grid-cols-[1fr_1.3fr] sm:grid-cols-2"
      >
        <ModeButton
          href={caminho('senha')}
          pressed={mode === 'password'}
          disabled={loading}
          onClick={() => switchMode('password')}
        >
          <LockKeyhole aria-hidden="true" className="hidden size-4 shrink-0 sm:block" />
          {curso ? 'Já tenho senha' : 'Com senha'}
        </ModeButton>
        <ModeButton
          href={caminho('codigo')}
          pressed={mode === 'otp'}
          disabled={loading}
          onClick={() => switchMode('otp')}
        >
          <Mail aria-hidden="true" className="hidden size-4 shrink-0 sm:block" />
          {curso ? 'Usar um código' : 'Com código por e-mail'}
        </ModeButton>
      </div>

      {mode === 'password' ? (
        <FormularioDeAcesso
          noValidate
          onSubmit={async (e) => {
            e.preventDefault()
            await submitPassword()
          }}
          className="flex flex-col gap-4"
        >
          <Field id="email" label={curso ? 'E-mail da compra' : 'E-mail'} error={errors.email}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="nome@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(errors.email) || undefined}
              aria-describedby={describedBy('email', { error: Boolean(errors.email) })}
              className={inputClass(Boolean(errors.email))}
            />
          </Field>
          <Field
            id="password"
            label="Senha"
            error={errors.password}
            action={
              <Link
                href="/esqueci-senha"
                className="sz-link -my-3 inline-flex min-h-11 items-center text-xs"
              >
                Esqueci a senha
              </Link>
            }
          >
            <PasswordField
              id="password"
              value={password}
              onChange={setPassword}
              visible={showPassword}
              onToggle={() => setShowPassword((v) => !v)}
              autoComplete="current-password"
              invalid={Boolean(errors.password)}
              ariaDescribedBy={describedBy('password', { error: Boolean(errors.password) })}
            />
          </Field>
          {serverError ? <AuthAlert tone="error">{serverError}</AuthAlert> : null}
          <SubmitButton loading={loading}>Entrar</SubmitButton>
        </FormularioDeAcesso>
      ) : (
        <FormularioDeAcesso
          noValidate
          onSubmit={async (e) => {
            e.preventDefault()
            await (codeSent ? verifyCode() : sendCode())
          }}
          className="flex flex-col gap-4"
        >
          <Field id="email" label={curso ? 'E-mail da compra' : 'E-mail'} error={errors.email}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="nome@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              ref={emailInput}
              readOnly={codeSent}
              aria-invalid={Boolean(errors.email) || undefined}
              aria-describedby={describedBy('email', { error: Boolean(errors.email) })}
              className={inputClass(Boolean(errors.email))}
            />
          </Field>
          {codeSent ? (
            <>
              <AuthAlert tone="ok" live={false}>
                Se a conta existir, enviamos um código de 6 números. Confira também o spam.
                {resentAt ? (
                  <strong className="mt-1 block">Código reenviado às {resentAt}.</strong>
                ) : null}
              </AuthAlert>
              <div ref={codeInput}>
                <Field id="code" label="Código de acesso" error={errors.code}>
                  <CodeInput
                    id="code"
                    value={code}
                    onChange={setCode}
                    invalid={Boolean(errors.code)}
                    ariaDescribedBy={describedBy('code', { error: Boolean(errors.code) })}
                  />
                </Field>
              </div>
            </>
          ) : curso ? null : (
            <p className="text-muted-foreground text-xs">
              Vamos enviar um código de 6 números por e-mail. Se quiser, crie uma senha depois no
              seu perfil.
            </p>
          )}
          {serverError ? <AuthAlert tone="error">{serverError}</AuthAlert> : null}
          <SubmitButton loading={loading}>
            {codeSent ? (curso ? 'Entrar no Família' : 'Entrar') : 'Enviar código'}
          </SubmitButton>
          {codeSent ? (
            <div className="flex flex-wrap justify-between gap-x-2 gap-y-1 text-xs">
              <TextButton onClick={() => sendCode(true)} disabled={loading}>
                Reenviar código
              </TextButton>
              <TextButton onClick={useAnotherEmail} disabled={loading}>
                Usar outro e-mail
              </TextButton>
            </div>
          ) : null}
        </FormularioDeAcesso>
      )}

      {/* As três linhas de ajuda à vista (prancha `Login`), com alvos de 44 px. "Criar a conta"
          aparece sempre: o `/criar-conta` funciona sem `next` (lote 7). */}
      {curso ? (
        <details className="text-sm">
          <summary className="sz-link cursor-pointer">Não tenho acesso a esse e-mail</summary>
          <p className="mt-2">
            Escreva para{' '}
            <a className="sz-link" href="mailto:contato@sistemazero.com.br">
              contato@sistemazero.com.br
            </a>{' '}
            e informe a data e o número do pedido. Não faça outra compra. Nunca envie senha, código
            ou dados do cartão.
          </p>
        </details>
      ) : (
        <div className="flex flex-col border-border border-t pt-2 text-muted-foreground text-xs sm:text-[0.9rem]">
          {mode === 'password' ? (
            <p className="m-0 flex flex-wrap items-center gap-x-1.5">
              Comprou agora?
              {!pronto ? (
                <a
                  href={caminho('codigo')}
                  className="sz-link min-h-11"
                  aria-label="Primeiro acesso com código por e-mail"
                >
                  Primeiro acesso
                </a>
              ) : (
                <button
                  type="button"
                  disabled={loading}
                  aria-label="Primeiro acesso com código por e-mail"
                  className="sz-link min-h-11"
                  onClick={() => {
                    focusAfter.current = 'email'
                    switchMode('otp')
                  }}
                >
                  Primeiro acesso
                </button>
              )}
            </p>
          ) : null}
          <p className="m-0 flex flex-wrap items-center gap-x-1.5">
            Não consegue entrar?
            <Link href="/ajuda/entrar" className="sz-link inline-flex min-h-11 items-center">
              Veja a ajuda para entrar
            </Link>
          </p>
          <p className="m-0 flex flex-wrap items-center gap-x-1.5">
            Ainda não tem conta?
            <Link href={signupHref(next)} className="sz-link inline-flex min-h-11 items-center">
              Criar a conta
            </Link>
          </p>
        </div>
      )}
      <LiveMessage message={announcement} />
    </div>
  )
}

function ModeButton({
  href,
  pressed,
  disabled,
  onClick,
  children,
}: {
  href: string
  pressed: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  const pronto = useInterativo()
  const className = cn(
    'inline-flex min-h-10 items-center justify-center gap-2 rounded-[0.6rem] border-2 px-1 py-1.5 font-extrabold text-xs leading-tight focus-visible:outline-3 focus-visible:outline-ring focus-visible:outline-offset-2',
    pressed
      ? 'border-primary bg-card text-(--acao-texto) shadow-(--sombra-cartao)'
      : 'border-transparent text-muted-foreground hover:bg-white/60 hover:text-foreground',
  )
  if (!pronto && !pressed)
    return (
      <a href={href} className={className}>
        {children}
      </a>
    )
  return (
    <button
      type="button"
      className={className}
      aria-pressed={pressed}
      disabled={!pronto}
      aria-disabled={disabled || undefined}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
