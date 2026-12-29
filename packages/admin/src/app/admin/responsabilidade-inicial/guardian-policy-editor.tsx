'use client'

import { PROFILE_GUARDIAN_PERMISSIONS } from '@sistemazero/core/family-identity'
import {
  type CreateGuardianshipPolicyCommand,
  CreateGuardianshipPolicyCommandSchema,
  canonicalGuardianshipPolicy,
  type GuardianshipPolicyDocument,
  GuardianshipPolicyDocumentSchema,
} from '@sistemazero/core/guardianship'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { useId, useRef, useState } from 'react'
import { useCommunityRequests } from '@/components/admin/community-page'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import {
  GUARDIAN_PERMISSION_LABELS,
  guardianPolicyError,
  guardianPolicyKnownRejection,
} from '@/lib/guardianship-policies'
import type { Platform } from '@/lib/platform'

const scales: Record<string, number> = { seconds: 1, minutes: 60, hours: 3600, days: 86400 }
function initialValidity(seconds: number | null | undefined) {
  if (!seconds) return { amount: '', unit: 'minutes' }
  for (const [unit, factor] of [
    ['days', 86400],
    ['hours', 3600],
    ['minutes', 60],
  ] as const)
    if (seconds % factor === 0) return { amount: String(seconds / factor), unit }
  return { amount: String(seconds), unit: 'seconds' }
}

export function GuardianPolicyEditor({
  open,
  audience,
  operatorId,
  seed,
  onClose,
  onCreated,
  onPendingChange,
}: {
  open: boolean
  audience: Platform
  operatorId: string
  seed: GuardianshipPolicyDocument | null
  onClose: () => void
  onCreated: (value: GuardianshipPolicyDocument) => void
  onPendingChange: (value: boolean) => void
}) {
  const { send } = useCommunityRequests(audience),
    id = useId()
  const [policyVersion, setPolicyVersion] = useState(''),
    [textVersion, setTextVersion] = useState(''),
    [text, setText] = useState(seed?.textBody ?? ''),
    [result, setResult] = useState<string>(seed?.rules.declarationResult ?? ''),
    [permissions, setPermissions] = useState([...(seed?.rules.permissions ?? [])])
  const seconds = seed?.rules.validitySeconds,
    initial = initialValidity(seconds)
  const [validity, setValidity] = useState(
      seconds === null ? 'until_withdrawn' : seconds ? 'limited' : '',
    ),
    [amount, setAmount] = useState(initial.amount),
    [unit, setUnit] = useState<string>(initial.unit)
  const [saving, setSaving] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState<string | null>(null)
  const operation = useRef<CreateGuardianshipPolicyCommand | null>(null),
    writing = useRef(false)
  async function save() {
    if (writing.current) return
    const parsed = operation.current
      ? { success: true as const, data: operation.current }
      : CreateGuardianshipPolicyCommandSchema.safeParse({
          requestId: crypto.randomUUID(),
          policyVersion,
          textVersion,
          textBody: text,
          rules: {
            declarationResult: result,
            permissions,
            validitySeconds:
              validity === 'until_withdrawn'
                ? null
                : validity === 'limited'
                  ? Number(amount) * (scales[unit] ?? NaN)
                  : NaN,
          },
        })
    if (!parsed.success) {
      setError(
        'Informe as versões, o texto completo, o tratamento e a validade. Aceite por declaração exige permissões; regularização não pode concedê-las.',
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
      const document = GuardianshipPolicyDocumentSchema.parse(
        await send<unknown>('/api/guardianship-policies', 'POST', command),
      )
      if (
        document.id !== command.requestId ||
        document.createdBy !== operatorId ||
        canonicalGuardianshipPolicy(document) !== canonicalGuardianshipPolicy(command)
      )
        throw new Error('Documento diferente do solicitado.')
      operation.current = null
      setPending(false)
      onPendingChange(false)
      onCreated(document)
    } catch (cause) {
      if (!isCanceledCommunityRequest(cause)) {
        setError(guardianPolicyError(cause))
        if (guardianPolicyKnownRejection(cause)) {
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
      title="Preparar política de responsabilidade"
      description="A família verá o texto completo. O rascunho só entra em uso depois de uma revisão explícita."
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
        {pending ? (
          <p role="status" className="text-sm text-muted-foreground">
            O pedido e os campos foram preservados. Confira a gravação antes de preparar outra
            versão.
          </p>
        ) : null}
        <fieldset disabled={pending || saving} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 text-sm font-medium">
              <label className="block" htmlFor={`${id}-policy-version`}>
                Versão da política
              </label>
              <Input
                id={`${id}-policy-version`}
                value={policyVersion}
                onChange={(event) => setPolicyVersion(event.target.value)}
                maxLength={100}
                required
              />
            </div>
            <div className="space-y-2 text-sm font-medium">
              <label className="block" htmlFor={`${id}-text-version`}>
                Versão do texto
              </label>
              <Input
                id={`${id}-text-version`}
                value={textVersion}
                onChange={(event) => setTextVersion(event.target.value)}
                maxLength={100}
                required
              />
            </div>
          </div>
          <div className="space-y-2 text-sm font-medium">
            <label className="block" htmlFor={`${id}-text`}>
              Texto completo apresentado à família
            </label>
            <Textarea
              id={`${id}-text`}
              rows={8}
              value={text}
              onChange={(event) => setText(event.target.value)}
              minLength={40}
              maxLength={16000}
              required
              placeholder="Escreva a declaração que a pessoa responsável deverá ler e aceitar, conforme o procedimento aprovado pelo Sistema Zero."
            />
            <p className="text-sm font-normal text-muted-foreground">
              O texto é literal. Esta tela não aprova um procedimento por preencher os campos.
            </p>
          </div>
          <div className="space-y-2 text-sm font-medium">
            <label className="block" htmlFor={`${id}-result`}>
              Tratamento da declaração
            </label>
            <Select
              id={`${id}-result`}
              value={result}
              required
              onChange={(event) => {
                setResult(event.target.value)
                if (event.target.value === 'regularization_required') setPermissions([])
              }}
            >
              <option value="">Selecione o tratamento</option>
              <option value="accept_scoped_declaration">
                Aceitar para as permissões escolhidas
              </option>
              <option value="regularization_required">
                Solicitar regularização antes de conceder permissões
              </option>
            </Select>
          </div>
          <fieldset className="space-y-2" disabled={result !== 'accept_scoped_declaration'}>
            <legend className="text-sm font-semibold">Permissões previstas pela política</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {PROFILE_GUARDIAN_PERMISSIONS.map((value) => (
                <label
                  key={value}
                  className="flex min-h-11 items-start gap-3 rounded-lg border border-border p-3 text-sm"
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                    checked={permissions.includes(value)}
                    onChange={(event) =>
                      setPermissions((old) =>
                        event.target.checked
                          ? [...old, value]
                          : old.filter((item) => item !== value),
                      )
                    }
                  />
                  {GUARDIAN_PERMISSION_LABELS[value]}
                </label>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              Idade, consentimentos opcionais e direitos de produto continuam sendo conferidos
              separadamente em cada ação.
            </p>
          </fieldset>
          <div className="space-y-2 text-sm font-medium">
            <label className="block" htmlFor={`${id}-validity`}>
              Validade da responsabilidade aceita
            </label>
            <Select
              id={`${id}-validity`}
              value={validity}
              required
              onChange={(event) => setValidity(event.target.value)}
            >
              <option value="">Selecione a validade</option>
              <option value="limited">Prazo definido pela política</option>
              <option value="until_withdrawn">Até retirada ou mudança de responsabilidade</option>
            </Select>
          </div>
          {validity === 'limited' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 text-sm font-medium">
                <label className="block" htmlFor={`${id}-amount`}>
                  Prazo
                </label>
                <Input
                  id={`${id}-amount`}
                  type="number"
                  min={1}
                  step={1}
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2 text-sm font-medium">
                <label className="block" htmlFor={`${id}-unit`}>
                  Unidade do prazo
                </label>
                <Select
                  id={`${id}-unit`}
                  value={unit}
                  onChange={(event) => setUnit(event.target.value)}
                >
                  <option value="minutes">Minutos</option>
                  <option value="seconds">Segundos</option>
                  <option value="hours">Horas</option>
                  <option value="days">Dias</option>
                </Select>
              </div>
            </div>
          ) : null}
        </fieldset>
      </form>
    </Dialog>
  )
}
