'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  AuthAlert,
  describedBy,
  EMAIL_HINT_ERROR,
  Field,
  FormularioDeAcesso,
  inputClass,
  looksLikeEmail,
  MIN_PASSWORD,
  NETWORK_ERROR,
  PasswordField,
  PasswordRule,
  postJson,
  SubmitButton,
} from '@/components/community/auth/auth-fields'
import { AuthHeading, AuthHelpLink } from '@/components/community/auth-split-shell'
import { afterLoginHref, loginHref } from '@/lib/login-next'

type Errors = { firstName?: string; lastName?: string; email?: string }

/**
 * O formulário de criar a conta: nome, sobrenome, e-mail e senha. Criada, a pessoa já entra e a
 * navegação é de DOCUMENTO (os cookies HttpOnly mudaram), pelas boas-vindas até o retorno.
 */
export function SignupForm({ next }: { next: string | null }) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [created, setCreated] = useState(false)
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (loading) return
    setAttempted(true)
    const found: Errors = {}
    if (!firstName.trim()) found.firstName = 'Escreva o seu nome.'
    if (!lastName.trim()) found.lastName = 'Escreva o seu sobrenome.'
    if (!looksLikeEmail(email)) found.email = EMAIL_HINT_ERROR
    setErrors(found)
    if (found.firstName || found.lastName || found.email || password.length < MIN_PASSWORD) return
    setLoading(true)
    setServerError(null)
    try {
      const res = await postJson('/api/auth/criar-conta', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
      })
      if (res.ok) {
        window.location.replace(afterLoginHref(next))
        return
      }
      const body = (await res.json().catch(() => null)) as {
        error?: { code?: string; message?: string }
      } | null
      if (body?.error?.code === 'ACCOUNT_CREATED') setCreated(true)
      setServerError(body?.error?.message ?? 'Não foi possível criar a conta. Tente de novo.')
    } catch {
      setServerError(NETWORK_ERROR)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading
        kicker="Conta nova"
        title="Criar a sua conta"
        lead="Use um e-mail seu: é por ele que você entra e recebe os recados da compra."
      />
      <FormularioDeAcesso noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field id="firstName" label="Nome" error={errors.firstName}>
          <input
            id="firstName"
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            aria-invalid={Boolean(errors.firstName) || undefined}
            aria-describedby={describedBy('firstName', { error: Boolean(errors.firstName) })}
            className={inputClass(Boolean(errors.firstName))}
          />
        </Field>
        <Field id="lastName" label="Sobrenome" error={errors.lastName}>
          <input
            id="lastName"
            autoComplete="family-name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            aria-invalid={Boolean(errors.lastName) || undefined}
            aria-describedby={describedBy('lastName', { error: Boolean(errors.lastName) })}
            className={inputClass(Boolean(errors.lastName))}
          />
        </Field>
        <Field id="email" label="E-mail" error={errors.email}>
          <input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby={describedBy('email', { error: Boolean(errors.email) })}
            className={inputClass(Boolean(errors.email))}
          />
        </Field>
        <Field id="password" label="Senha">
          <PasswordField
            id="password"
            value={password}
            onChange={setPassword}
            visible={visible}
            onToggle={() => setVisible((v) => !v)}
            autoComplete="new-password"
            invalid={attempted && password.length < MIN_PASSWORD}
            ariaDescribedBy="password-regra"
          />
          <PasswordRule id="password-regra" length={password.length} attempted={attempted} />
        </Field>
        {serverError ? <AuthAlert tone="error">{serverError}</AuthAlert> : null}
        {created ? (
          <Link href={loginHref(next)} className="sz-btn self-start">
            Entrar
          </Link>
        ) : (
          <SubmitButton loading={loading}>Criar a conta</SubmitButton>
        )}
      </FormularioDeAcesso>
      <p className="text-center">
        Já tem conta?{' '}
        <Link href={loginHref(next)} className="sz-link font-bold">
          Entrar
        </Link>
      </p>
      <AuthHelpLink>Precisa de ajuda? Veja a ajuda para entrar</AuthHelpLink>
    </div>
  )
}
