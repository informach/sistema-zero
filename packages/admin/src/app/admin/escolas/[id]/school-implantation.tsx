'use client'

import {
  isSchoolImplantationStepKind,
  normalizeSchoolStepTitle,
  SCHOOL_IMPLANTATION_STEP_KIND_LABELS,
  SCHOOL_IMPLANTATION_STEP_KINDS,
  SCHOOL_STEP_DETAIL_MAX,
  type SchoolImplantationStepKind,
  type SchoolImplantationStepView,
} from '@sistemazero/core/institutions'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { useState } from 'react'
import { toast } from 'sonner'
import { useConfirm } from '@/components/admin/use-confirm'
import { apiSend } from '@/lib/api'
import {
  currentContract,
  formatInstant,
  formatInstantDay,
  localDateTimeToSaoPaulo,
  type SchoolTabProps,
  schoolErrorMessage,
} from '@/lib/schools'

/** A situação do passo sempre com texto (G2: "Feito", "Marcada", a data). */
function stepStateText(step: SchoolImplantationStepView): string {
  if (step.doneAt) return `Feito em ${formatInstantDay(step.doneAt)}`
  if (step.scheduledAt) return `Marcado para ${formatInstant(step.scheduledAt)}`
  return 'A fazer'
}

function NewStepForm({
  schoolId,
  contractId,
  readOnly,
  onSaved,
}: {
  schoolId: string
  contractId: string
  /** Só leitura: o formulário aparece apagado (quem cria passos é Admin). */
  readOnly: boolean
  onSaved: () => void | Promise<void>
}) {
  const [kind, setKind] = useState<SchoolImplantationStepKind>('passo')
  const [title, setTitle] = useState('')
  const [detail, setDetail] = useState('')
  const [when, setWhen] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (readOnly) return
    const normalized = normalizeSchoolStepTitle(title)
    if (!normalized) return setError('O título do passo precisa ter de 2 a 120 caracteres.')
    const scheduledAt = when ? localDateTimeToSaoPaulo(when) : null
    if (when && !scheduledAt) return setError('Escolha o dia e a hora do encontro.')
    setError(null)
    setSaving(true)
    try {
      await apiSend(`/api/admin/schools/${schoolId}/contracts/${contractId}/steps`, 'POST', {
        kind,
        title: normalized,
        detail: detail.trim() || null,
        scheduledAt,
      })
      toast.success(kind === 'encontro' ? 'Encontro marcado.' : 'Passo criado.')
      setTitle('')
      setDetail('')
      setWhen('')
      await onSaved()
    } catch (err) {
      setError(schoolErrorMessage(err, 'Não foi possível criar o passo.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardContent className="p-5">
        <form noValidate onSubmit={submit} aria-label="Novo passo">
          <fieldset disabled={readOnly} className="min-w-0 space-y-4">
            <h3 className="font-semibold text-lg">Novo passo ou encontro</h3>
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Tipo" htmlFor="passo-tipo">
                <Select
                  id="passo-tipo"
                  value={kind}
                  onChange={(e) => {
                    if (isSchoolImplantationStepKind(e.target.value)) setKind(e.target.value)
                  }}
                >
                  {SCHOOL_IMPLANTATION_STEP_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {SCHOOL_IMPLANTATION_STEP_KIND_LABELS[k]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Título" htmlFor="passo-titulo" className="md:col-span-2">
                <Input
                  id="passo-titulo"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Formação da equipe"
                  maxLength={120}
                />
              </Field>
              <Field
                label="Explicação"
                htmlFor="passo-detalhe"
                hint="Opcional. A linha que a gestão lê embaixo do título."
                className="md:col-span-2"
              >
                <Input
                  id="passo-detalhe"
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  placeholder="Online, com os professores e a gestão."
                  maxLength={SCHOOL_STEP_DETAIL_MAX}
                />
              </Field>
              <Field label="Dia e hora" htmlFor="passo-quando" hint="Opcional. Hora de Brasília.">
                <Input
                  id="passo-quando"
                  type="datetime-local"
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                />
              </Field>
            </div>
            {error ? (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            ) : null}
            <Button type="submit" disabled={saving || readOnly} aria-busy={saving || undefined}>
              {saving ? <Spinner /> : null}
              {kind === 'encontro' ? 'Marcar o encontro' : 'Criar o passo'}
            </Button>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  )
}

/**
 * Aba Implantação (G2, a parte da equipe): os passos e os encontros que a gestão vê em "Primeiros
 * passos da unidade", com a explicação, a data marcada e o feito; criar, marcar feito, desmarcar e
 * apagar.
 */
export function SchoolImplantation({ schoolId, detail, canWrite, onChanged }: SchoolTabProps) {
  const { school } = detail
  const contract = currentContract(school.contracts)
  const [busy, setBusy] = useState<string | null>(null)
  const { confirm, confirmDialog } = useConfirm()
  const done = school.steps.filter((step) => step.doneAt !== null).length

  async function change(
    step: SchoolImplantationStepView,
    method: 'PATCH' | 'DELETE',
    body: unknown,
    success: string,
  ) {
    setBusy(step.id)
    try {
      await apiSend(`/api/admin/schools/${schoolId}/steps/${step.id}`, method, body)
      toast.success(success)
      await onChanged()
    } catch (error) {
      toast.error(schoolErrorMessage(error, 'Não foi possível mudar o passo.'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-6">
      <section aria-labelledby="implantacao-passos" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 id="implantacao-passos" className="font-semibold text-lg">
            Passos e encontros
          </h3>
          <p className="text-muted-foreground text-sm">
            {school.steps.length === 0
              ? 'Nenhum passo ainda'
              : `${done} de ${school.steps.length} feitos`}
          </p>
        </div>
        {school.steps.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            A gestão vê estes passos em "Primeiros passos da unidade". Comece pelo contrato aceito,
            a equipe, as turmas, a planilha, os tablets, a formação, os bilhetes, a primeira aula e
            as duas revisões do primeiro mês.
          </p>
        ) : (
          <ol className="space-y-2">
            {school.steps.map((step, index) => (
              <li key={step.id}>
                <Card>
                  <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                    <div className="min-w-0 space-y-1">
                      <p className="font-semibold">
                        {index + 1}. {step.title}{' '}
                        <span className="font-normal text-muted-foreground text-sm">
                          ({SCHOOL_IMPLANTATION_STEP_KIND_LABELS[step.kind]})
                        </span>
                      </p>
                      {step.detail ? <p className="text-sm">{step.detail}</p> : null}
                      <Badge
                        variant={step.doneAt ? 'success' : step.scheduledAt ? 'default' : 'muted'}
                      >
                        {stepStateText(step)}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!canWrite || busy === step.id}
                        aria-label={`${step.doneAt ? 'Desmarcar' : 'Marcar como feito'}: ${step.title}`}
                        onClick={() =>
                          void change(
                            step,
                            'PATCH',
                            { done: !step.doneAt },
                            step.doneAt ? 'Passo desmarcado.' : 'Passo feito.',
                          )
                        }
                      >
                        {step.doneAt ? 'Desmarcar' : 'Marcar como feito'}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={!canWrite || busy === step.id}
                        aria-label={`Apagar: ${step.title}`}
                        onClick={() =>
                          confirm({
                            title: 'Apagar o passo?',
                            message: `"${step.title}" sai da lista da gestão.`,
                            confirmText: 'Apagar',
                            cancelText: 'Voltar',
                            confirmVariant: 'destructive',
                            onConfirm: () => change(step, 'DELETE', undefined, 'Passo apagado.'),
                          })
                        }
                      >
                        Apagar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ol>
        )}
      </section>

      {contract ? (
        <NewStepForm
          schoolId={schoolId}
          contractId={contract.id}
          readOnly={!canWrite}
          onSaved={onChanged}
        />
      ) : null}
      {!contract ? (
        <p className="text-muted-foreground text-sm">
          Os passos ficam no contrato da escola. Crie o contrato antes.
        </p>
      ) : null}
      {confirmDialog}
    </div>
  )
}
