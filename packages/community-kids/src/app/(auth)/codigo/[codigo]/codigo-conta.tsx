'use client'

import {
  sessionFetch as fetch,
  notifySessionChange,
} from '@sistemazero/member-shell/lib/session-fetch'
import { Button, buttonVariants } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { PasswordInput } from '@sistemazero/ui/password-input'
import { Spinner } from '@sistemazero/ui/spinner'
import Link from 'next/link'
import { useState } from 'react'
import { codeEnrollmentHref, parentLoginForCode } from '@/lib/codigo-inscricao'

/** O mínimo do cadastro do convite (lote 11); a política de senha de verdade é do auth. */
const PASSWORD_MIN = 10

type Errors = { name?: string; email?: string; phone?: string; password?: string }

/** O nome completo em nome e sobrenome (o auth guarda os dois). */
export function splitFullName(raw: string): { firstName: string; lastName: string } | null {
  const words = raw.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean)
  if (words.length < 2) return null
  return { firstName: words[0] as string, lastName: words.slice(1).join(' ') }
}

const ERROR_MESSAGES: Record<string, string> = {
  EMAIL_ALREADY_IN_USE: 'Já existe uma conta com este e-mail. Entre com ela para continuar.',
  TOO_MANY_ATTEMPTS: 'Muitas tentativas. Aguarde um minuto e tente de novo.',
  INSTITUTION_CODE_NOT_FOUND:
    'Não encontramos este código. Confira o código com quem passou para você.',
  INVALID_INPUT: 'Confira os dados e tente de novo.',
}
const UNAVAILABLE = 'Não foi possível criar a conta agora. Tente de novo em instantes.'

/**
 * "2. Sua conta" da inscrição pelo código (seção 7.4): entrar com a conta que já existe (o login do
 * responsável volta à inscrição pelo `next`) ou criar uma. Criar já entra como responsável do Kids
 * (`POST /api/codigo/conta`) e abre a inscrição com navegação de documento (os cookies mudaram).
 */
export function CodigoConta({ code }: { code: string }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState<{ message: string; login: boolean } | null>(null)
  const [busy, setBusy] = useState(false)

  function goTo(next: string) {
    notifySessionChange()
    window.location.replace(next)
  }

  async function submit() {
    const issues: Errors = {}
    const fullName = splitFullName(name)
    if (!fullName) issues.name = 'Escreva o seu nome e o sobrenome.'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) issues.email = 'Confira o seu e-mail.'
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 10 || digits.length > 13) issues.phone = 'Confira o seu celular, com o DDD.'
    if (password.length < PASSWORD_MIN)
      issues.password = `A senha precisa de pelo menos ${PASSWORD_MIN} caracteres.`
    setErrors(issues)
    if (Object.keys(issues).length > 0 || !fullName) return
    setFailure(null)
    setBusy(true)
    try {
      const response = await fetch('/api/codigo/conta', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          code,
          ...fullName,
          email: email.trim(),
          phone: digits,
          password,
        }),
      })
      const body = (await response.json().catch(() => null)) as {
        next?: unknown
        error?: { code?: string; message?: string }
      } | null
      if (response.status === 201 && typeof body?.next === 'string') return goTo(body.next)
      const errorCode = body?.error?.code ?? ''
      if (errorCode === 'ALREADY_SIGNED_IN')
        return goTo(typeof body?.next === 'string' ? body.next : codeEnrollmentHref(code))
      const serverMessage = body?.error?.message
      setFailure({
        message:
          ERROR_MESSAGES[errorCode] ??
          ((errorCode === 'VALIDATION_ERROR' ||
            errorCode === 'INSTITUTION_CODE_UNAVAILABLE' ||
            errorCode === 'ACCOUNT_CREATED') &&
          serverMessage
            ? serverMessage
            : UNAVAILABLE),
        login: errorCode === 'EMAIL_ALREADY_IN_USE' || errorCode === 'ACCOUNT_CREATED',
      })
    } catch {
      setFailure({ message: UNAVAILABLE, login: false })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Link
        href={parentLoginForCode(code)}
        className={buttonVariants({ variant: 'outline', className: 'h-11' })}
      >
        Já tenho conta no Sistema Zero
      </Link>
      <form
        noValidate
        aria-labelledby="codigo-criar-conta"
        className="flex flex-col gap-4"
        onSubmit={async (event) => {
          event.preventDefault()
          await submit()
        }}
      >
        <h3 id="codigo-criar-conta" className="m-0 font-extrabold text-base">
          Criar minha conta
        </h3>
        <Field label="Seu nome completo" htmlFor="codigo-nome" error={errors.name}>
          <Input
            id="codigo-nome"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={Boolean(errors.name)}
          />
        </Field>
        <Field label="Seu e-mail" htmlFor="codigo-email" error={errors.email}>
          <Input
            id="codigo-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(errors.email)}
          />
        </Field>
        <Field label="Seu celular" htmlFor="codigo-celular" error={errors.phone}>
          <Input
            id="codigo-celular"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            aria-invalid={Boolean(errors.phone)}
          />
        </Field>
        <Field
          label="Crie uma senha"
          htmlFor="codigo-senha"
          hint={`Pelo menos ${PASSWORD_MIN} caracteres`}
          error={errors.password}
        >
          <PasswordInput
            id="codigo-senha"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(errors.password)}
          />
        </Field>
        {failure ? (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm"
          >
            <p className="m-0 text-destructive">{failure.message}</p>
            {failure.login ? (
              <Link href={parentLoginForCode(code)} className="font-bold underline">
                Entrar com a minha conta
              </Link>
            ) : null}
          </div>
        ) : null}
        <Button type="submit" disabled={busy} className="mt-1 h-11">
          {busy ? <Spinner /> : null}
          Criar minha conta e continuar
        </Button>
      </form>
    </div>
  )
}
