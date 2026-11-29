'use client'

import {
  INSTITUTION_INVITATION_TTL_DAYS,
  INSTITUTION_PERSON_STATUS_LABELS,
  INSTITUTION_STAFF_ROLE_LABELS,
  type InstitutionDetailView,
  type InstitutionPersonView,
  type InstitutionStaffRole,
  isInstitutionStaffRole,
  normalizeInvitationEmail,
  staffRolesFor,
} from '@sistemazero/core/institutions'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { LoadError } from '@/components/admin/empty-state'
import { useConfirm } from '@/components/admin/use-confirm'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import {
  institutionErrorMessage,
  openInvitationFor,
  PERSON_ACTION_LABELS,
  PERSON_STATUS_TONE,
  type PersonAction,
  personActions,
} from '@/lib/institutions'

const DAY = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })

function day(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? null : DAY.format(date)
}

/** A data que acompanha a situação: até quando o convite vale, desde quando a pessoa está. */
function statusDetail(person: InstitutionPersonView): string | null {
  const at = (iso: string | null, prefix: string) => {
    const d = day(iso)
    return d ? `${prefix} ${d}` : null
  }
  if (person.status === 'pending') return at(person.expiresAt, 'vence em')
  if (person.status === 'expired') return at(person.expiresAt, 'venceu em')
  if (person.status === 'active') return at(person.acceptedAt, 'desde')
  if (person.status === 'ended') return at(person.endedAt, 'em')
  return null
}

/** O convite pendente que bateu em `INVITATION_EXISTS` (com o botão de reenviar no recado). */
interface ExistingInvite {
  message: string
  person: InstitutionPersonView | null
}

/**
 * As pessoas que trabalham na instituição, vistas pela equipe (prancha A8, a parte das pessoas):
 * e-mail, nome (depois do aceite), papel e situação, com reenviar e cancelar para o convite
 * pendente ou vencido e retirar para quem está ativo. "Convidar" oferece só os papéis do tipo da
 * instituição (`staffRolesFor`).
 */
export function InstitutionPeople({
  institution,
  canWrite,
}: {
  institution: InstitutionDetailView
  canWrite: boolean
}) {
  const roles = staffRolesFor(institution.kind)
  const [people, setPeople] = useState<InstitutionPersonView[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [email, setEmail] = useState('')
  // O convite mais comum é o de quem dá aula ou atende: o último papel da lista do tipo.
  const [role, setRole] = useState<InstitutionStaffRole>(roles[roles.length - 1] ?? 'professor')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [inviteError, setInviteError] = useState<ExistingInvite | null>(null)
  const [inviting, setInviting] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const { confirm, confirmDialog } = useConfirm()
  const base = `/api/admin/institutions/${institution.id}`

  /** Lê a lista de pessoas; devolve a lista lida (ou `null` se não carregou). */
  const load = useCallback(async (): Promise<InstitutionPersonView[] | null> => {
    setFailed(false)
    try {
      const body = await apiGet<{ people: InstitutionPersonView[] }>(`${base}/people`)
      const list = body.people ?? []
      setPeople(list)
      return list
    } catch {
      setFailed(true)
      return null
    }
  }, [base])

  useEffect(() => {
    void load()
  }, [load])

  async function invite(event: React.FormEvent) {
    event.preventDefault()
    setInviteError(null)
    const target = normalizeInvitationEmail(email)
    if (!target) {
      setEmailError('Digite o e-mail completo, como nome@exemplo.com.br.')
      return
    }
    setEmailError(null)
    setInviting(true)
    try {
      const body = await apiSend<{ person: InstitutionPersonView; emailSent: boolean }>(
        `${base}/invitations`,
        'POST',
        { email: target, role },
      )
      if (body.emailSent) toast.success(`Convite enviado para ${target}.`)
      else
        toast.warning(
          `Convite registrado, mas o e-mail para ${target} não saiu. Use Reenviar na lista.`,
        )
      setEmail('')
      void load()
    } catch (err) {
      const error = err as ApiError
      // Convite pendente ou vencido para o mesmo e-mail: a saída é reenviar aquele. A lista é
      // lida de novo antes de procurar: outra pessoa da equipe (ou outra aba) pode ter convidado
      // depois que esta página abriu, e a lista em memória não teria o convite.
      const fresh = error.code === 'INVITATION_EXISTS' ? await load() : null
      setInviteError({
        message: institutionErrorMessage(error, 'Não foi possível convidar.'),
        person:
          error.code === 'INVITATION_EXISTS'
            ? openInvitationFor(fresh ?? people ?? [], target)
            : null,
      })
    } finally {
      setInviting(false)
    }
  }

  async function resend(person: InstitutionPersonView) {
    setBusy(person.invitationId)
    try {
      const body = await apiSend<{ person: InstitutionPersonView; emailSent: boolean }>(
        `${base}/invitations/${person.invitationId}/resend`,
        'POST',
      )
      if (body.emailSent) toast.success(`Convite reenviado para ${person.email}, com prazo novo.`)
      else
        toast.warning(
          `O convite de ${person.email} ganhou prazo novo, mas o e-mail não saiu. Tente de novo.`,
        )
      setInviteError(null)
      void load()
    } catch (error) {
      toast.error(institutionErrorMessage(error, 'Não foi possível reenviar o convite.'))
    } finally {
      setBusy(null)
    }
  }

  async function revoke(person: InstitutionPersonView, removing: boolean) {
    setBusy(person.invitationId)
    try {
      await apiSend(`${base}/invitations/${person.invitationId}/revoke`, 'POST')
      toast.success(
        removing
          ? `${person.name ?? person.email} foi retirado(a) da instituição.`
          : `Convite de ${person.email} cancelado.`,
      )
      void load()
    } catch (error) {
      toast.error(
        institutionErrorMessage(
          error,
          removing ? 'Não foi possível retirar a pessoa.' : 'Não foi possível cancelar o convite.',
        ),
      )
    } finally {
      setBusy(null)
    }
  }

  function act(action: PersonAction, person: InstitutionPersonView) {
    if (action === 'resend') return void resend(person)
    if (action === 'cancel')
      return confirm({
        title: 'Cancelar o convite?',
        message: `O link enviado para ${person.email} para de valer. Dá para convidar de novo depois.`,
        confirmText: 'Cancelar convite',
        cancelText: 'Voltar',
        confirmVariant: 'destructive',
        onConfirm: () => revoke(person, false),
      })
    return confirm({
      title: 'Retirar da instituição?',
      message: `${person.name ?? person.email} deixa de fazer parte de ${institution.name}. O histórico fica na lista.`,
      confirmText: 'Retirar',
      cancelText: 'Voltar',
      confirmVariant: 'destructive',
      onConfirm: () => revoke(person, true),
    })
  }

  return (
    <section aria-labelledby="inst-pessoas" className="space-y-3">
      <div className="space-y-1">
        <h2 id="inst-pessoas" className="font-semibold text-lg">
          Pessoas
        </h2>
        <p className="text-muted-foreground text-sm">
          Quem trabalha em {institution.name}. Quem já tem conta no Sistema Zero aceita o convite
          com a conta que tem; o convite vale por {INSTITUTION_INVITATION_TTL_DAYS} dias.
        </p>
      </div>
      <Card>
        <CardContent className="space-y-4 p-4">
          {failed ? (
            <LoadError what="as pessoas" onRetry={() => void load()} />
          ) : people === null ? (
            <div className="flex justify-center p-4">
              <Spinner />
            </div>
          ) : people.length === 0 ? (
            <p className="text-muted-foreground text-sm">Ninguém convidado ainda.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left">
                  <tr>
                    <th scope="col" className="pb-2 font-medium">
                      E-mail
                    </th>
                    <th scope="col" className="pb-2 font-medium">
                      Nome
                    </th>
                    <th scope="col" className="pb-2 font-medium">
                      Papel
                    </th>
                    <th scope="col" className="pb-2 font-medium">
                      Situação
                    </th>
                    {canWrite ? (
                      <th scope="col" className="pb-2 font-medium">
                        <span className="sr-only">Ações</span>
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {people.map((person) => {
                    const detail = statusDetail(person)
                    return (
                      <tr key={person.invitationId} className="border-t align-top">
                        <td className="py-2 pr-3 break-all">{person.email}</td>
                        <td className="py-2 pr-3">{person.name ?? '—'}</td>
                        <td className="py-2 pr-3">{INSTITUTION_STAFF_ROLE_LABELS[person.role]}</td>
                        <td className="py-2 pr-3">
                          <Badge variant={PERSON_STATUS_TONE[person.status]}>
                            {INSTITUTION_PERSON_STATUS_LABELS[person.status]}
                          </Badge>
                          {detail ? (
                            <span className="mt-1 block text-muted-foreground text-xs">
                              {detail}
                            </span>
                          ) : null}
                        </td>
                        {canWrite ? (
                          <td className="py-2">
                            <div className="flex flex-wrap justify-end gap-1.5">
                              {personActions(person.status).map((action) => (
                                <Button
                                  key={action}
                                  size="sm"
                                  variant={action === 'resend' ? 'outline' : 'destructive'}
                                  disabled={busy === person.invitationId}
                                  aria-label={`${PERSON_ACTION_LABELS[action]}: ${person.email}`}
                                  onClick={() => act(action, person)}
                                >
                                  {PERSON_ACTION_LABELS[action]}
                                </Button>
                              ))}
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {canWrite ? (
            <form
              noValidate
              onSubmit={invite}
              aria-label="Convidar"
              className="space-y-3 border-t pt-4"
            >
              <h3 className="font-medium text-sm">Convidar</h3>
              <div className="flex flex-wrap items-start gap-2">
                <Field
                  label="E-mail"
                  htmlFor="inst-convite-email"
                  error={emailError ?? undefined}
                  className="min-w-[16rem] flex-1"
                >
                  <Input
                    id="inst-convite-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nome@exemplo.com.br"
                    autoComplete="off"
                  />
                </Field>
                <Field label="Papel" htmlFor="inst-convite-papel" className="w-48">
                  <Select
                    id="inst-convite-papel"
                    value={role}
                    onChange={(e) => {
                      if (isInstitutionStaffRole(e.target.value)) setRole(e.target.value)
                    }}
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {INSTITUTION_STAFF_ROLE_LABELS[r]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Button
                  type="submit"
                  disabled={inviting}
                  aria-busy={inviting || undefined}
                  className="mt-5"
                >
                  {inviting ? <Spinner /> : null}
                  Convidar
                </Button>
              </div>
              {inviteError ? (
                <div
                  role="alert"
                  className="flex flex-wrap items-center gap-3 rounded-xl bg-destructive/10 px-4 py-3 text-destructive text-sm"
                >
                  <span>{inviteError.message}</span>
                  {inviteError.person ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy === inviteError.person.invitationId}
                      onClick={() => inviteError.person && void resend(inviteError.person)}
                    >
                      Reenviar o convite
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </form>
          ) : null}
        </CardContent>
      </Card>
      {confirmDialog}
    </section>
  )
}
