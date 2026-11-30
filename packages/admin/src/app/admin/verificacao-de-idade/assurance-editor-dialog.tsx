'use client'

import {
  ASSURANCE_METHODS,
  ASSURANCE_PURPOSES,
  AssuranceAgeBandSchema,
  type AssurancePolicyDocument,
  AssurancePolicyDocumentSchema,
  type CreateAssurancePolicyCommand,
  CreateAssurancePolicyCommandSchema,
} from '@sistemazero/core/assurance'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { useId, useRef, useState } from 'react'
import { useCommunityRequests } from '@/components/admin/community-page'
import {
  ASSURANCE_BAND_LABELS,
  ASSURANCE_METHOD_LABELS,
  ASSURANCE_PURPOSE_LABELS,
  ASSURANCE_SUBJECT_LABELS,
  assuranceError,
  assuranceTerminalError,
  sameAssuranceRules,
} from '@/lib/assurance-policies'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import type { Platform } from '@/lib/platform'

const multipliers: Record<string, number> = { seconds: 1, minutes: 60, hours: 3600, days: 86400 }
function initialValidity(seed: AssurancePolicyDocument | null) {
  const value = seed?.rules.maxValiditySeconds
  if (!value) return { amount: '', unit: 'days' }
  const unit =
    value % 86400 === 0
      ? 'days'
      : value % 3600 === 0
        ? 'hours'
        : value % 60 === 0
          ? 'minutes'
          : 'seconds'
  return { amount: String(value / multipliers[unit]!), unit }
}

export function AssuranceEditorDialog({
  open,
  seed,
  audience,
  operatorId,
  onClose,
  onCreated,
  onPendingChange,
}: {
  open: boolean
  seed: AssurancePolicyDocument | null
  audience: Platform
  operatorId: string
  onClose: () => void
  onCreated: (document: AssurancePolicyDocument) => void
  onPendingChange: (pending: boolean) => void
}) {
  const { send } = useCommunityRequests(audience),
    id = useId(),
    validity = initialValidity(seed)
  const [purpose, setPurpose] = useState<string>(seed?.purpose ?? ''),
    [subject, setSubject] = useState<string>(seed?.subjectKind ?? '')
  const [version, setVersion] = useState(''),
    [rationale, setRationale] = useState(seed?.rules.rationale ?? '')
  const [methods, setMethods] = useState([...(seed?.rules.methods ?? [])])
  const [bands, setBands] = useState([...(seed?.rules.allowedAgeBands ?? [])])
  const [amount, setAmount] = useState(validity.amount),
    [unit, setUnit] = useState(validity.unit)
  const [inconclusive, setInconclusive] = useState<string>(seed?.rules.onInconclusive ?? '')
  const [saving, setSaving] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState<string | null>(null)
  const operation = useRef<CreateAssurancePolicyCommand | null>(null),
    writing = useRef(false)

  async function save() {
    if (writing.current) return
    const parsed = operation.current
      ? { success: true as const, data: operation.current }
      : CreateAssurancePolicyCommandSchema.safeParse({
          requestId: crypto.randomUUID(),
          purpose,
          subjectKind: subject,
          policyVersion: version,
          rules: {
            methods,
            allowedAgeBands: bands,
            maxValiditySeconds: Number(amount) * (multipliers[unit] ?? NaN),
            onInconclusive: inconclusive,
            rationale,
          },
        })
    if (!parsed.success) {
      setError(
        'Escolha a finalidade, a pessoa avaliada, os métodos e as faixas. Informe a versão, um prazo de 1 minuto a 365 dias e a justificativa. Estudo restrito só vale para aprendizagem do perfil da criança.',
      )
      return
    }
    const command = parsed.data
    operation.current = command
    writing.current = true
    setSaving(true)
    setPending(true)
    onPendingChange(true)
    setError(null)
    try {
      const document = AssurancePolicyDocumentSchema.parse(
        await send<unknown>('/api/assurance-policies', 'POST', command),
      )
      if (
        document.id !== command.requestId ||
        document.createdBy !== operatorId ||
        document.purpose !== command.purpose ||
        document.subjectKind !== command.subjectKind ||
        document.policyVersion !== command.policyVersion ||
        !sameAssuranceRules(document.rules, command.rules)
      )
        throw new Error('Versão diferente da solicitada.')
      operation.current = null
      setPending(false)
      onPendingChange(false)
      onCreated(document)
    } catch (cause) {
      if (!isCanceledCommunityRequest(cause)) {
        setError(assuranceError(cause))
        if (assuranceTerminalError(cause)) {
          operation.current = null
          setPending(false)
          onPendingChange(false)
        }
      }
    } finally {
      writing.current = false
      setSaving(false)
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Criar regra de verificação"
      description="Salve um rascunho. A publicação acontece depois da revisão completa."
      className="max-w-3xl"
      footer={
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          <Button type="submit" form={`${id}-form`} disabled={saving}>
            {saving ? <Spinner /> : null}
            {pending ? 'Conferir gravação' : 'Salvar rascunho'}
          </Button>
        </div>
      }
    >
      <form
        id={`${id}-form`}
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
          >
            {error}
          </p>
        ) : null}
        {pending && !saving ? (
          <p role="status" className="text-sm text-muted-foreground">
            Os campos foram preservados. Confira a gravação antes de preparar outra versão.
          </p>
        ) : null}
        <fieldset disabled={pending || saving} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 text-sm font-medium">
              <label className="block" htmlFor={`${id}-purpose`}>
                Finalidade
              </label>
              <Select
                id={`${id}-purpose`}
                value={purpose}
                onChange={(event) => setPurpose(event.target.value)}
                required
              >
                <option value="">Selecione a finalidade</option>
                {ASSURANCE_PURPOSES.map((value) => (
                  <option key={value} value={value}>
                    {ASSURANCE_PURPOSE_LABELS[value]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2 text-sm font-medium">
              <label className="block" htmlFor={`${id}-subject`}>
                Quem será avaliado
              </label>
              <Select
                id={`${id}-subject`}
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                required
              >
                <option value="">Selecione quem será avaliado</option>
                {(['profile', 'account'] as const).map((value) => (
                  <option key={value} value={value}>
                    {ASSURANCE_SUBJECT_LABELS[value]}
                  </option>
                ))}
              </Select>
            </div>
            <label className="space-y-2 text-sm font-medium" htmlFor={`${id}-version`}>
              Identificação da versão
              <Input
                id={`${id}-version`}
                value={version}
                onChange={(event) => setVersion(event.target.value)}
                maxLength={100}
                placeholder="Ex.: 2026.12"
                required
              />
            </label>
            <div className="space-y-2 text-sm font-medium">
              <label htmlFor={`${id}-amount`}>Prazo máximo da avaliação</label>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  id={`${id}-amount`}
                  type="number"
                  min={1}
                  step={1}
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  required
                />
                <Select
                  aria-label="Unidade do prazo"
                  value={unit}
                  onChange={(event) => setUnit(event.target.value)}
                >
                  <option value="minutes">Minutos</option>
                  <option value="hours">Horas</option>
                  <option value="days">Dias</option>
                  <option value="seconds">Segundos</option>
                </Select>
              </div>
            </div>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Métodos aceitos</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {ASSURANCE_METHODS.map((method) => (
                <label
                  key={method}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={methods.includes(method)}
                    onChange={(event) =>
                      setMethods((old) =>
                        event.target.checked
                          ? [...old, method]
                          : old.filter((value) => value !== method),
                      )
                    }
                  />
                  {ASSURANCE_METHOD_LABELS[method]}
                </label>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              A declaração informa uma idade; ela não se transforma em verificação confirmada.
            </p>
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Faixas admitidas nesta finalidade</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {AssuranceAgeBandSchema.options.map((band) => (
                <label
                  key={band}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={bands.includes(band)}
                    onChange={(event) =>
                      setBands((old) =>
                        event.target.checked
                          ? [...old, band]
                          : old.filter((value) => value !== band),
                      )
                    }
                  />
                  {ASSURANCE_BAND_LABELS[band]}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="block space-y-2 text-sm font-medium">
            <label className="block" htmlFor={`${id}-inconclusive`}>
              Quando a avaliação for inconclusiva
            </label>
            <Select
              id={`${id}-inconclusive`}
              value={inconclusive}
              onChange={(event) => setInconclusive(event.target.value)}
              required
            >
              <option value="">Selecione o tratamento</option>
              <option value="deny">Solicitar regularização</option>
              <option
                value="restricted_education"
                disabled={purpose !== 'educational_access' || subject !== 'profile'}
              >
                Permitir apenas aprendizagem restrita
              </option>
            </Select>
          </div>
          <label className="block space-y-2 text-sm font-medium" htmlFor={`${id}-rationale`}>
            Justificativa e orientação de aplicação
            <Textarea
              id={`${id}-rationale`}
              value={rationale}
              onChange={(event) => setRationale(event.target.value)}
              minLength={20}
              maxLength={8000}
              rows={5}
              required
              placeholder="Descreva por que estes métodos, faixas e prazos são adequados à finalidade, conforme a política aprovada pelo Sistema Zero."
            />
          </label>
        </fieldset>
      </form>
    </Dialog>
  )
}
