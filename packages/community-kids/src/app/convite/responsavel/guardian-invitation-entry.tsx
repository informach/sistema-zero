'use client'

import { notifySessionChange } from '@sistemazero/member-shell/lib/session-fetch'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { PasswordInput } from '@sistemazero/ui/password-input'
import { ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useId, useState } from 'react'
import { z } from 'zod'
import { AUTH_CARD, AUTH_TITLE } from '@/components/kids/auth-card'
import { apiSend } from '@/lib/api'
import {
  captureGuardianInvitation,
  GUARDIAN_INVITATION_DESTINATION,
  GUARDIAN_INVITATION_LOGIN,
} from '@/lib/guardian-invitation-link'
import { PRIMARY_ACTION, SECONDARY_ACTION } from '../../pais/_components/parent-actions'
import { GuardianFeedback, guardianErrorCode } from '../../pais/responsaveis/guardian-ui'

export function GuardianInvitationEntry() {
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'storage-unavailable'>(
      'loading',
    ),
    [signup, setSignup] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<string | null>(null),
    [firstName, setFirstName] = useState(''),
    [lastName, setLastName] = useState(''),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [passwordMinimum, setPasswordMinimum] = useState(10),
    id = useId()
  useEffect(() => {
    const hash = window.location.hash
    // Remove the fragment even if storage is unavailable; never move it to a query string.
    window.history.replaceState(null, '', window.location.pathname)
    try {
      setState(captureGuardianInvitation(window.sessionStorage, hash) ? 'ready' : 'missing')
    } catch {
      setState('storage-unavailable')
    }
  }, [])
  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || state !== 'ready') return
    setBusy(true)
    setError(null)
    try {
      z.strictObject({ next: z.literal(GUARDIAN_INVITATION_DESTINATION) }).parse(
        await apiSend<unknown>('/api/auth/guardian-signup', 'POST', {
          firstName,
          lastName,
          email,
          password,
        }),
      )
      notifySessionChange()
      window.location.replace(GUARDIAN_INVITATION_DESTINATION)
    } catch (cause) {
      const code = guardianErrorCode(cause),
        policy = z.object({ message: z.string().max(200) }).safeParse(cause),
        match =
          code === 'VALIDATION_ERROR' && policy.success
            ? /^A senha deve ter ao menos ([1-9][0-9]{0,2}) caracteres$/.exec(policy.data.message)
            : null
      if (match && Number(match[1]) <= 200) setPasswordMinimum(Number(match[1]))
      setError(code)
      setBusy(false)
    }
  }
  return (
    <Card className={AUTH_CARD}>
      <CardHeader>
        <ShieldCheck className="mb-2 size-8 text-primary" aria-hidden="true" />
        <CardTitle className={AUTH_TITLE}>Convite para acompanhar</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {state === 'loading' ? (
          <p role="status">Preparando seu convite…</p>
        ) : state === 'missing' ? (
          <div className="space-y-3">
            <p>Não encontramos um convite válido nesta aba.</p>
            <p className="text-sm text-muted-foreground">
              Abra novamente o link enviado pelo responsável. Se o convite venceu ou foi retirado,
              peça um novo link.
            </p>
            <Link href="/login/responsavel" className={SECONDARY_ACTION}>
              Entrar na minha conta
            </Link>
          </div>
        ) : state === 'storage-unavailable' ? (
          <div role="alert" className="space-y-3">
            <p>Este navegador não conseguiu guardar o convite durante a entrada.</p>
            <p className="text-sm text-muted-foreground">
              Permita o armazenamento da sessão para este site e abra o link novamente. O convite
              não foi aceito.
            </p>
            <Link href={GUARDIAN_INVITATION_LOGIN} className={SECONDARY_ACTION}>
              Entrar como responsável
            </Link>
          </div>
        ) : (
          <>
            <p className="text-muted-foreground">
              Entre com o email que recebeu o convite. Depois você verá a criança e as permissões
              antes de aceitar.
            </p>
            <Link
              className={`${PRIMARY_ACTION} inline-flex w-full`}
              href={GUARDIAN_INVITATION_DESTINATION}
            >
              Continuar com minha conta
            </Link>
            <p className="text-sm text-muted-foreground">
              Ainda não tem conta? Você pode criar uma para acompanhar esta criança. Não é
              necessário comprar uma assinatura própria.
            </p>
            {!signup ? (
              <Button
                type="button"
                className={`${SECONDARY_ACTION} w-full`}
                onClick={() => setSignup(true)}
              >
                Criar minha conta
              </Button>
            ) : (
              <form onSubmit={(event) => void create(event)} className="space-y-4">
                <fieldset disabled={busy} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nome" htmlFor={`${id}-first`}>
                      <Input
                        id={`${id}-first`}
                        autoComplete="given-name"
                        required
                        maxLength={100}
                        value={firstName}
                        onChange={(event) => setFirstName(event.target.value)}
                      />
                    </Field>
                    <Field label="Sobrenome" htmlFor={`${id}-last`}>
                      <Input
                        id={`${id}-last`}
                        autoComplete="family-name"
                        required
                        maxLength={100}
                        value={lastName}
                        onChange={(event) => setLastName(event.target.value)}
                      />
                    </Field>
                  </div>
                  <Field
                    label="Email convidado"
                    htmlFor={`${id}-email`}
                    hint="Use o mesmo email informado pelo responsável."
                  >
                    <Input
                      id={`${id}-email`}
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={254}
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </Field>
                  <Field
                    label="Crie uma senha"
                    htmlFor={`${id}-password`}
                    hint={`Use uma senha com pelo menos ${passwordMinimum} caracteres.`}
                  >
                    <PasswordInput
                      id={`${id}-password`}
                      autoComplete="new-password"
                      required
                      minLength={passwordMinimum}
                      maxLength={200}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                  </Field>
                  <p className="text-xs text-muted-foreground">
                    Criar a conta não aceita o convite e não compra um plano. Você conferirá as
                    permissões no próximo passo.
                  </p>
                  <Button type="submit" className={`${PRIMARY_ACTION} w-full`}>
                    {busy ? 'Criando sua conta…' : 'Criar conta e continuar'}
                  </Button>
                </fieldset>
              </form>
            )}
            <GuardianFeedback code={error} loginHref={GUARDIAN_INVITATION_LOGIN} />
          </>
        )}
      </CardContent>
    </Card>
  )
}
