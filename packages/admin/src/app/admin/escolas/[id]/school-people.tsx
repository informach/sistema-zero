'use client'

import {
  INSTITUTION_INVITATION_TTL_DAYS,
  INSTITUTION_STAFF_ROLE_LABELS,
  type InstitutionPersonView,
  normalizeInvitationEmail,
} from '@sistemazero/core/institutions'
import { SCHOOL_MAX_TEACHERS } from '@sistemazero/core/school-pricing'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { LoadError } from '@/components/admin/empty-state'
import { useConfirm } from '@/components/admin/use-confirm'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import {
  currentContract,
  openInvitationFor,
  PERSON_ACTION_LABELS,
  PERSON_STATUS_TONE,
  type PersonAction,
  personActions,
  personStateText,
  type SchoolTabProps,
  schoolErrorMessage,
} from '@/lib/schools'

/** O convite em aberto que bateu em `INVITATION_EXISTS` (com o botão de reenviar no recado). */
interface ExistingInvite {
  message: string
  person: InstitutionPersonView | null
}

/**
 * Aba Gestão (G1, "Feito por Equipe do Sistema Zero"): a equipe convida a gestão da escola por
 * e-mail, reenvia, cancela o convite e retira. A lista mostra todo mundo que a escola tem (a gestão,
 * a coordenação e os professores, que a gestão convida pelo app Escola), cada um com a situação em
 * texto: convite enviado, vencido, ativa (aceito), retirada ou convite cancelado.
 */
export function SchoolPeople({ schoolId, detail, canWrite, onChanged }: SchoolTabProps) {
  const name = detail.institution.name
  const maxTeachers = currentContract(detail.school.contracts)?.maxTeachers ?? SCHOOL_MAX_TEACHERS
  const [people, setPeople] = useState<InstitutionPersonView[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [inviteError, setInviteError] = useState<ExistingInvite | null>(null)
  const [inviting, setInviting] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const { confirm, confirmDialog } = useConfirm()
  const base = `/api/admin/schools/${schoolId}`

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
    if (!canWrite) return
    setInviteError(null)
    const target = normalizeInvitationEmail(email)
    if (!target) {
      setEmailError('Digite o e-mail completo, como nome@escola.edu.br.')
      return
    }
    setEmailError(null)
    setInviting(true)
    try {
      const body = await apiSend<{ person: InstitutionPersonView; emailSent: boolean }>(
        `${base}/invitations`,
        'POST',
        { email: target },
      )
      if (body.emailSent) toast.success(`Convite da gestão enviado para ${target}.`)
      else
        toast.warning(
          `Convite registrado, mas o e-mail para ${target} não saiu. Use Reenviar na lista.`,
        )
      setEmail('')
      void load()
      // O convite muda as contagens da página (os convites em aberto no topo e no Contrato).
      void onChanged()
    } catch (err) {
      const error = err as ApiError
      // Convite em aberto para o mesmo e-mail: a saída é reenviar aquele. A lista é lida de novo
      // antes de procurar (outra pessoa da equipe pode ter convidado depois que a página abriu).
      const fresh = error.code === 'INVITATION_EXISTS' ? await load() : null
      setInviteError({
        message: schoolErrorMessage(error, 'Não foi possível convidar.'),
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
      toast.error(schoolErrorMessage(error, 'Não foi possível reenviar o convite.'))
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
          ? `${person.name ?? person.email} saiu da escola.`
          : `Convite de ${person.email} cancelado.`,
      )
      void load()
      // Cancelar ou retirar muda os professores e os convites contados no topo e no Contrato.
      void onChanged()
    } catch (error) {
      toast.error(
        schoolErrorMessage(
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
      title: 'Retirar da escola?',
      message: `${person.name ?? person.email} deixa de fazer parte de ${name} e perde o acesso na hora. O histórico fica na lista.`,
      confirmText: 'Retirar',
      cancelText: 'Voltar',
      confirmVariant: 'destructive',
      onConfirm: () => revoke(person, true),
    })
  }

  return (
    <section aria-labelledby="escola-gestao" className="space-y-3">
      <div className="space-y-1">
        <h3 id="escola-gestao" className="font-semibold text-lg">
          Gestão da escola
        </h3>
        <p className="text-muted-foreground text-sm">
          A equipe do Sistema Zero convida a gestão. A gestão aceita com a conta que já tem, ou cria
          uma com este e-mail. Depois, ela convida a coordenação e os professores pelo app Escola
          (até {maxTeachers} no plano). O convite vale por {INSTITUTION_INVITATION_TTL_DAYS} dias.
        </p>
      </div>
      <Card>
        <CardContent className="space-y-4 p-4">
          {failed ? (
            <LoadError what="as pessoas da escola" onRetry={() => void load()} />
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
                      Pessoa
                    </th>
                    <th scope="col" className="pb-2 font-medium">
                      Função
                    </th>
                    <th scope="col" className="pb-2 font-medium">
                      Situação
                    </th>
                    <th scope="col" className="pb-2 font-medium">
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {people.map((person) => (
                    <tr key={person.invitationId} className="border-t align-top">
                      <td className="py-2 pr-3">
                        {person.name ? (
                          <span className="block font-medium">{person.name}</span>
                        ) : null}
                        <span className="break-all text-muted-foreground">{person.email}</span>
                      </td>
                      <td className="py-2 pr-3">{INSTITUTION_STAFF_ROLE_LABELS[person.role]}</td>
                      <td className="py-2 pr-3">
                        <Badge variant={PERSON_STATUS_TONE[person.status]}>
                          {personStateText(person)}
                        </Badge>
                      </td>
                      <td className="py-2">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {personActions(person.status).map((action) => (
                            <Button
                              key={action}
                              size="sm"
                              variant={action === 'resend' ? 'outline' : 'destructive'}
                              disabled={!canWrite || busy === person.invitationId}
                              aria-label={`${PERSON_ACTION_LABELS[action]}: ${person.email}`}
                              onClick={() => act(action, person)}
                            >
                              {PERSON_ACTION_LABELS[action]}
                            </Button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <form
            noValidate
            onSubmit={invite}
            aria-label="Convidar a gestão"
            className="border-t pt-4"
          >
            <fieldset disabled={!canWrite} className="min-w-0 space-y-3">
              <h4 className="font-medium text-sm">Convidar a gestão</h4>
              <div className="flex flex-wrap items-start gap-2">
                <Field
                  label="E-mail de quem cuida da escola"
                  htmlFor="escola-convite-email"
                  error={emailError ?? undefined}
                  className="min-w-[16rem] flex-1"
                >
                  <Input
                    id="escola-convite-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="direcao@escola.edu.br"
                    autoComplete="off"
                  />
                </Field>
                <Button
                  type="submit"
                  disabled={inviting || !canWrite}
                  aria-busy={inviting || undefined}
                  className="mt-5"
                >
                  {inviting ? <Spinner /> : null}
                  Enviar o convite
                </Button>
              </div>
              <p className="text-muted-foreground text-xs">
                Função: {INSTITUTION_STAFF_ROLE_LABELS.gestao}. O convite chega como "Feito por
                Equipe do Sistema Zero".
              </p>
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
            </fieldset>
          </form>
        </CardContent>
      </Card>
      {confirmDialog}
    </section>
  )
}
