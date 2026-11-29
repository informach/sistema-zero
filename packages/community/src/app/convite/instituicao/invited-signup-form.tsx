'use client'

import Link from 'next/link'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  AuthAlert,
  describedBy,
  EMAIL_HINT_ERROR,
  Field,
  inputClass,
  looksLikeEmail,
  MIN_PASSWORD,
  NETWORK_ERROR,
  PasswordField,
  PasswordRule,
  postJson,
  SubmitButton,
} from '@/components/community/auth/auth-fields'
import { emailMatchesHint, loginForInvitation } from '@/lib/institution-invitation'

type Errors = Partial<Record<'firstName' | 'lastName' | 'email' | 'password', string>>

/**
 * Criar a conta de quem foi convidado e ainda não tem uma no Sistema Zero (a comunidade adulta
 * não tinha cadastro aberto: este é o único, e só abre com um convite válido). Nome, sobrenome, o
 * e-mail do convite e a senha; a conta nasce com a sessão aberta e o convite é aceito em seguida.
 */
export function InvitedSignupForm({
  token,
  emailHint,
  onCreated,
  onInvitationGone,
}: {
  token: string
  emailHint: string
  onCreated: (email: string) => void
  /**
   * O convite venceu, foi usado, sumiu ou a instituição parou de receber pessoas no meio: a página
   * troca de tela (devolve se tratou). `message` é a frase do servidor.
   */
  onInvitationGone: (code: string, message?: string) => boolean
}) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState<ReactNode>(null)
  const [loading, setLoading] = useState(false)
  const first = useRef<HTMLInputElement>(null)
  useEffect(() => first.current?.focus(), [])

  const wrongEmail = `Este convite foi enviado para ${emailHint}. Use esse e-mail.`

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setAttempted(true)
    const next: Errors = {}
    if (!firstName.trim()) next.firstName = 'Digite o seu nome.'
    if (!lastName.trim()) next.lastName = 'Digite o seu sobrenome.'
    if (!looksLikeEmail(email)) next.email = EMAIL_HINT_ERROR
    else if (!emailMatchesHint(email, emailHint)) next.email = wrongEmail
    if (password.length < MIN_PASSWORD)
      next.password = 'A senha precisa de pelo menos 10 caracteres.'
    setErrors(next)
    setServerError(null)
    if (Object.keys(next).length > 0) return
    setLoading(true)
    try {
      const res = await postJson('/api/convite/instituicao/conta', {
        token,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
      })
      if (res.ok) {
        onCreated(email.trim().toLowerCase())
        return
      }
      const data = (await res.json().catch(() => null)) as {
        error?: { code?: string; message?: string }
      } | null
      const code = data?.error?.code ?? ''
      if (onInvitationGone(code, data?.error?.message)) return
      if (code === 'INVITATION_EMAIL_MISMATCH') {
        setErrors({ email: data?.error?.message ?? wrongEmail })
        return
      }
      if (code === 'EMAIL_ALREADY_IN_USE') {
        setServerError(
          <>
            <strong>Este e-mail já tem conta no Sistema Zero.</strong>{' '}
            <Link href={loginForInvitation(token)} className="sz-link">
              Entre com ela
            </Link>{' '}
            para aceitar o convite. Se não lembra a senha, dá para entrar com o código no e-mail.
          </>,
        )
        return
      }
      setServerError(SIGNUP_MESSAGES[code] ?? data?.error?.message ?? SIGNUP_MESSAGES.DEFAULT)
    } catch {
      setServerError(NETWORK_ERROR)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-labelledby="criar-conta"
      className="flex flex-col gap-5 border-t pt-5"
    >
      <h2 id="criar-conta" className="sz-h3 m-0">
        Criar minha conta
      </h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="nome" label="Nome" error={errors.firstName}>
          <input
            id="nome"
            ref={first}
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            maxLength={100}
            aria-invalid={Boolean(errors.firstName) || undefined}
            aria-describedby={describedBy('nome', { error: Boolean(errors.firstName) })}
            className={inputClass(Boolean(errors.firstName))}
          />
        </Field>
        <Field id="sobrenome" label="Sobrenome" error={errors.lastName}>
          <input
            id="sobrenome"
            autoComplete="family-name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            maxLength={100}
            aria-invalid={Boolean(errors.lastName) || undefined}
            aria-describedby={describedBy('sobrenome', { error: Boolean(errors.lastName) })}
            className={inputClass(Boolean(errors.lastName))}
          />
        </Field>
      </div>
      <Field
        id="convite-email"
        label="E-mail"
        hint={`O e-mail que recebeu o convite (${emailHint}).`}
        error={errors.email}
      >
        <input
          id="convite-email"
          type="email"
          autoComplete="email"
          placeholder="nome@exemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(errors.email) || undefined}
          aria-describedby={describedBy('convite-email', {
            hint: true,
            error: Boolean(errors.email),
          })}
          className={inputClass(Boolean(errors.email))}
        />
      </Field>
      <Field id="convite-senha" label="Senha">
        <PasswordField
          id="convite-senha"
          value={password}
          onChange={setPassword}
          visible={visible}
          onToggle={() => setVisible((v) => !v)}
          autoComplete="new-password"
          invalid={attempted && password.length < MIN_PASSWORD}
          ariaDescribedBy="convite-senha-regra"
        />
        <PasswordRule id="convite-senha-regra" length={password.length} attempted={attempted} />
      </Field>
      {serverError ? <AuthAlert tone="error">{serverError}</AuthAlert> : null}
      <SubmitButton loading={loading}>Criar a conta e aceitar o convite</SubmitButton>
    </form>
  )
}

const SIGNUP_MESSAGES: Record<string, string> = {
  INVALID_INPUT: 'Confira os campos e tente de novo.',
  ALREADY_SIGNED_IN: 'Você já entrou neste navegador. Recarregue a página para aceitar o convite.',
  TOO_MANY_ATTEMPTS: 'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
  SERVICE_UNAVAILABLE: 'O cadastro está fora do ar agora. Tente de novo em alguns instantes.',
  DEFAULT: 'Não foi possível criar a conta. Tente de novo.',
}
