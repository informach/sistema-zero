'use client'

import {
  type InstitutionView,
  normalizeInstitutionName,
  normalizeSchoolUnitName,
} from '@sistemazero/core/institutions'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { apiSend } from '@/lib/api'
import { schoolErrorMessage } from '@/lib/schools'

type Errors = Partial<Record<'name' | 'unitName', string>>

interface Created {
  institution: InstitutionView
  unitNameError?: { code: string; message: string }
}

/**
 * "Nova escola": cria a escola (só escola, contratando pela grade) com o nome da unidade, e abre a
 * página dela, onde a equipe faz o contrato e convida a gestão (G1: "Feito por Equipe do Sistema
 * Zero"). Se a escola nasce e o nome da unidade não entra, a página abre com o aviso.
 */
export function NewSchoolForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [unitName, setUnitName] = useState('')
  const [cnpj, setCnpj] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const nameInput = useRef<HTMLInputElement>(null)

  useEffect(() => nameInput.current?.focus(), [])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const next: Errors = {}
    const normalized = normalizeInstitutionName(name)
    const unit = unitName.trim() ? normalizeSchoolUnitName(unitName) : null
    if (!normalized) next.name = 'Escreva o nome da escola, com 2 a 160 caracteres.'
    if (unitName.trim() && !unit) next.unitName = 'O nome da unidade tem de 2 a 120 caracteres.'
    setErrors(next)
    setServerError(null)
    if (Object.keys(next).length > 0 || !normalized) return
    setSaving(true)
    try {
      const created = await apiSend<Created>('/api/admin/schools', 'POST', {
        name: normalized,
        ...(unit ? { unitName: unit } : {}),
        document: cnpj.trim() || null,
      })
      if (created.unitNameError)
        toast.warning(
          `A escola foi criada, mas o nome da unidade não entrou: ${created.unitNameError.message} Escreva de novo na página da escola.`,
        )
      else toast.success(`${created.institution.name} foi criada. Agora faça o contrato.`)
      router.push(`/admin/escolas/${created.institution.id}`)
    } catch (error) {
      setServerError(schoolErrorMessage(error, 'Não foi possível criar a escola.'))
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardContent className="p-5">
        <form noValidate onSubmit={submit} aria-labelledby="nova-escola" className="space-y-5">
          <h2 id="nova-escola" className="font-semibold text-lg">
            Nova escola
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Nome da escola" htmlFor="escola-nome" error={errors.name}>
              <Input
                id="escola-nome"
                ref={nameInput}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Escola Ipê Amarelo"
                maxLength={160}
              />
            </Field>
            <Field
              label="Nome da unidade"
              htmlFor="escola-unidade"
              error={errors.unitName}
              hint="Aparece para a gestão, no convite e no app Escola."
            >
              <Input
                id="escola-unidade"
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                placeholder="Unidade Centro"
                maxLength={120}
              />
            </Field>
            <Field
              label="CNPJ"
              htmlFor="escola-cnpj"
              hint="Opcional. Vai na nota fiscal. Aceita o CNPJ com letras."
            >
              <Input
                id="escola-cnpj"
                value={cnpj}
                onChange={(e) => setCnpj(e.target.value)}
                placeholder="00.000.000/0001-00"
                maxLength={32}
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

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving} aria-busy={saving || undefined}>
              {saving ? <Spinner /> : null}
              Criar a escola
            </Button>
            <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
              Cancelar
            </Button>
          </div>
          <p className="text-muted-foreground text-sm">
            A escola contrata pelo plano por vagas. Depois de criar, faça o contrato e convide a
            gestão na página da escola.
          </p>
        </form>
      </CardContent>
    </Card>
  )
}
