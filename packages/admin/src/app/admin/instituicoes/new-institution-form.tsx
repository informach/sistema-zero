'use client'

import {
  contractModesFor,
  INSTITUTION_CONTRACT_MODE_LABELS,
  INSTITUTION_KIND_LABELS,
  INSTITUTION_KINDS,
  INSTITUTION_STAFF_ROLE_LABELS,
  type InstitutionContractMode,
  type InstitutionKind,
  type InstitutionPersonView,
  type InstitutionView,
  isInstitutionKind,
  normalizeInstitutionName,
  normalizeInvitationEmail,
} from '@sistemazero/core/institutions'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { apiSend } from '@/lib/api'
import { institutionErrorMessage, stewardRoleFor } from '@/lib/institutions'

type Errors = Partial<Record<'name' | 'modes' | 'email', string>>

/** A instituição nasceu, mas o convite de quem cuida dela não saiu. */
interface PartialFailure {
  institution: InstitutionView
  message: string
}

/**
 * "Nova instituição" (prancha A1): cria o espaço (`POST /institutions/admin/institutions`) e, em
 * seguida, convida quem vai cuidar dele (a gestão na escola, a coordenação na clínica e no projeto
 * parceiro). O "Termo assinado" da prancha ainda não tem onde morar e fica para depois.
 *
 * Se a instituição nasce e o convite falha, o recado fica no lugar do formulário com o atalho para
 * a página da instituição, onde se convida de novo.
 */
export function NewInstitutionForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void
  /** A lista recarrega (a instituição existe, com ou sem convite). */
  onCreated: (institution: InstitutionView) => void
}) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<InstitutionKind>('escola')
  const [modes, setModes] = useState<InstitutionContractMode[]>([])
  const [cnpj, setCnpj] = useState('')
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [partial, setPartial] = useState<PartialFailure | null>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const alertRef = useRef<HTMLDivElement>(null)

  useEffect(() => nameInput.current?.focus(), [])
  useEffect(() => {
    if (partial) alertRef.current?.focus()
  }, [partial])

  const allowedModes = contractModesFor(kind)
  const stewardRole = INSTITUTION_STAFF_ROLE_LABELS[stewardRoleFor(kind)]

  function changeKind(next: InstitutionKind) {
    setKind(next)
    // A grade só existe na escola: o modo que não vale para o tipo novo sai da marcação.
    const allowed = contractModesFor(next)
    setModes((current) => current.filter((mode) => allowed.includes(mode)))
  }

  function toggleMode(mode: InstitutionContractMode, on: boolean) {
    setModes((current) => {
      const next = on ? [...current, mode] : current.filter((m) => m !== mode)
      // A ordem é a do vocabulário, não a dos cliques.
      return contractModesFor(kind).filter((m) => next.includes(m))
    })
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const next: Errors = {}
    const normalized = normalizeInstitutionName(name)
    const target = normalizeInvitationEmail(email)
    if (!normalized) next.name = 'Escreva o nome, com 2 a 160 caracteres.'
    if (modes.length === 0) next.modes = 'Marque como a instituição contrata.'
    if (!target) next.email = 'Digite o e-mail completo, como nome@exemplo.com.br.'
    setErrors(next)
    setServerError(null)
    if (Object.keys(next).length > 0 || !normalized || !target) return

    setSaving(true)
    let institution: InstitutionView
    try {
      const created = await apiSend<{ institution: InstitutionView }>(
        '/api/admin/institutions',
        'POST',
        { kind, name: normalized, contractModes: modes, document: cnpj.trim() || null },
      )
      institution = created.institution
    } catch (error) {
      setServerError(institutionErrorMessage(error, 'Não foi possível criar a instituição.'))
      setSaving(false)
      return
    }
    onCreated(institution)

    try {
      const invited = await apiSend<{ person: InstitutionPersonView; emailSent: boolean }>(
        `/api/admin/institutions/${institution.id}/invitations`,
        'POST',
        { email: target, role: stewardRoleFor(institution.kind) },
      )
      if (invited.emailSent) {
        toast.success(`Espaço criado. O convite foi enviado para ${target}.`)
      } else {
        toast.warning(
          `Espaço criado e convite registrado, mas o e-mail para ${target} não saiu. Use Reenviar na lista de pessoas.`,
        )
      }
      router.push(`/admin/instituicoes/${institution.id}`)
    } catch (error) {
      setPartial({
        institution,
        message: institutionErrorMessage(error, 'O convite não foi registrado.'),
      })
      setSaving(false)
    }
  }

  if (partial) {
    return (
      <Card>
        <CardContent className="space-y-3 p-5">
          <div
            ref={alertRef}
            tabIndex={-1}
            role="alert"
            className="space-y-2 rounded-xl bg-warning-tint px-4 py-3 text-[15px] text-warning outline-none"
          >
            <p>
              <b>O espaço de {partial.institution.name} foi criado, mas o convite não saiu.</b>{' '}
              {partial.message}
            </p>
            <p>Abra a página da instituição para convidar de novo.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/admin/instituicoes/${partial.institution.id}`}
              className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground"
            >
              Abrir a página de {partial.institution.name}
            </Link>
            <Button variant="outline" onClick={onCancel}>
              Fechar
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="p-5">
        <form noValidate onSubmit={submit} aria-labelledby="nova-instituicao" className="space-y-5">
          <h2 id="nova-instituicao" className="font-semibold text-lg">
            Nova instituição
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Nome" htmlFor="inst-nome" error={errors.name}>
              <Input
                id="inst-nome"
                ref={nameInput}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Escola Jatobá"
                maxLength={160}
              />
            </Field>
            <Field label="Tipo" htmlFor="inst-tipo">
              <Select
                id="inst-tipo"
                value={kind}
                onChange={(e) => {
                  if (isInstitutionKind(e.target.value)) changeKind(e.target.value)
                }}
              >
                {INSTITUTION_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {INSTITUTION_KIND_LABELS[k]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <fieldset
            className="space-y-2"
            aria-describedby={errors.modes ? 'inst-modos-erro' : 'inst-modos-dica'}
          >
            <legend className="font-medium text-sm">Como contrata</legend>
            <p id="inst-modos-dica" className="text-muted-foreground text-xs">
              Marque todos os que valem para esta instituição.
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {allowedModes.map((mode) => (
                <label key={mode} className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={modes.includes(mode)}
                    onChange={(e) => toggleMode(mode, e.target.checked)}
                    className="size-4"
                  />
                  {INSTITUTION_CONTRACT_MODE_LABELS[mode]}
                </label>
              ))}
            </div>
            {errors.modes ? (
              <p id="inst-modos-erro" role="alert" className="text-destructive text-xs">
                {errors.modes}
              </p>
            ) : null}
          </fieldset>

          <div className="grid gap-4 md:grid-cols-2">
            <Field
              label="CNPJ"
              htmlFor="inst-cnpj"
              hint="Opcional. Aceita o CNPJ com letras, emitido desde julho de 2026."
            >
              <Input
                id="inst-cnpj"
                value={cnpj}
                onChange={(e) => setCnpj(e.target.value)}
                placeholder="00.000.000/0001-00"
                maxLength={32}
                autoComplete="off"
              />
            </Field>
            <Field
              label="E-mail de quem vai cuidar do espaço"
              htmlFor="inst-email"
              error={errors.email}
              hint={`Recebe o convite com o papel ${stewardRole}.`}
            >
              <Input
                id="inst-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="direcao@exemplo.com.br"
                autoComplete="off"
              />
            </Field>
          </div>

          {serverError ? (
            <p
              role="alert"
              className="rounded-xl bg-destructive/10 px-4 py-3 text-destructive text-sm"
            >
              {serverError}
            </p>
          ) : null}

          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saving} aria-busy={saving || undefined}>
                {saving ? <Spinner /> : null}
                Criar o espaço e convidar
              </Button>
              <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
                Cancelar
              </Button>
            </div>
            <p className="text-muted-foreground text-sm">
              A pessoa recebe um e-mail. Se já tem conta no Sistema Zero, entra com ela; se não tem,
              cria a senha.
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
