'use client'

import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FormEvent, useId, useState } from 'react'
import { type ApiError, apiSend } from '@/lib/api'
import { SECONDARY_ACTION } from '../../_components/parent-actions'
import { PARENT_SUPPORT_HREF } from '../../parent-routes'

/** Os dados da conta como o `/auth/me` devolve (só o que a tela mostra). */
export interface AccountDataView {
  firstName: string
  lastName: string
  email: string
  phone: string | null
}

/** "(11) 98888-7777" (ou o número como veio, fora do formato). */
function phoneText(phone: string | null): string {
  const digits = (phone ?? '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
  if (digits.length === 11)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
  if (digits.length === 10)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  return phone ?? ''
}

const ERROR_TEXT = 'Não foi possível salvar agora. Confira os campos e tente de novo.'

/**
 * "Seus dados" (B8, texto 9.1): nome, e-mail e celular, com "Alterar" (nome, sobrenome e celular,
 * pelo `PATCH /api/auth/me` de sempre; o e-mail troca pelo Atendimento). Sem a leitura do
 * `/auth/me`, o cartão não aparece.
 */
export function AccountData({ me }: { me: AccountDataView | null }) {
  const [editing, setEditing] = useState(false)
  const [shown, setShown] = useState(me)
  if (!shown) return null
  return (
    <section aria-labelledby="conta-seus-dados" className="kids-carta flex flex-col gap-3 p-6">
      <h2 id="conta-seus-dados" className="font-extrabold">
        Seus dados
      </h2>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Nome</dt>
        <dd className="m-0 break-words">{`${shown.firstName} ${shown.lastName}`.trim()}</dd>
        <dt className="text-muted-foreground">E-mail</dt>
        <dd className="m-0 break-all">{shown.email}</dd>
        <dt className="text-muted-foreground">Celular</dt>
        <dd className="m-0">{phoneText(shown.phone) || 'Não informado'}</dd>
      </dl>
      <button
        type="button"
        className={`${SECONDARY_ACTION} self-start`}
        onClick={() => setEditing(true)}
      >
        Alterar
      </button>
      {editing ? (
        <EditDialog
          me={shown}
          onClose={() => setEditing(false)}
          onSaved={(next) => {
            setShown(next)
            setEditing(false)
          }}
        />
      ) : null}
    </section>
  )
}

function EditDialog({
  me,
  onClose,
  onSaved,
}: {
  me: AccountDataView
  onClose: () => void
  onSaved: (next: AccountDataView) => void
}) {
  const router = useRouter()
  const id = useId()
  const [firstName, setFirstName] = useState(me.firstName)
  const [lastName, setLastName] = useState(me.lastName)
  const [phone, setPhone] = useState(phoneText(me.phone))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const digits = phone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
    if (!firstName.trim() || !lastName.trim()) return setError('Preencha o nome e o sobrenome.')
    if (digits && (digits.length < 10 || digits.length > 11))
      return setError('Confira o seu celular, com o DDD.')
    setBusy(true)
    setError('')
    try {
      await apiSend('/api/auth/me', 'PATCH', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        ...(digits ? { phone: digits } : {}),
      })
      onSaved({
        ...me,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: digits || me.phone,
      })
      router.refresh()
    } catch (failure) {
      const known = failure as Partial<ApiError>
      setError(known.code === 'INVALID_INPUT' || !known.message ? ERROR_TEXT : known.message)
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={busy ? () => {} : onClose} title="Alterar seus dados">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field label="Nome" htmlFor={`${id}-nome`}>
          <Input
            id={`${id}-nome`}
            value={firstName}
            autoComplete="given-name"
            maxLength={100}
            onChange={(event) => setFirstName(event.target.value)}
          />
        </Field>
        <Field label="Sobrenome" htmlFor={`${id}-sobrenome`}>
          <Input
            id={`${id}-sobrenome`}
            value={lastName}
            autoComplete="family-name"
            maxLength={100}
            onChange={(event) => setLastName(event.target.value)}
          />
        </Field>
        <Field label="Celular" htmlFor={`${id}-celular`}>
          <Input
            id={`${id}-celular`}
            value={phone}
            inputMode="tel"
            autoComplete="tel"
            maxLength={20}
            onChange={(event) => setPhone(event.target.value)}
          />
        </Field>
        <p className="m-0 text-muted-foreground text-sm">
          Para trocar o e-mail,{' '}
          <Link href={PARENT_SUPPORT_HREF} className="font-bold underline">
            fale com o Atendimento
          </Link>
          .
        </p>
        {error ? (
          <p role="alert" className="m-0 text-destructive text-sm">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={busy}
            className="h-11 rounded-full"
          >
            Voltar
          </Button>
          <Button type="submit" disabled={busy} className="h-11 rounded-full">
            {busy ? 'Salvando…' : 'Salvar'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
