'use client'

import {
  CONSENT_CONTEXT_KINDS,
  CONSENT_PURPOSES,
  type ConsentPolicyDocument,
  ConsentPolicyDocumentSchema,
  type CreateConsentPolicyCommand,
  CreateConsentPolicyCommandSchema,
} from '@sistemazero/core/consents'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { useEffect, useId, useRef, useState } from 'react'
import { useCommunityRequests } from '@/components/admin/community-page'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import {
  CONSENT_CONTEXT_LABELS,
  CONSENT_PURPOSE_LABELS,
  consentPolicyError,
} from '@/lib/consent-policies'
import type { Platform } from '@/lib/platform'

export function PolicyEditorDialog({
  open,
  seed,
  audience,
  operatorId,
  onClose,
  onCreated,
  onInspect,
  onSavingChange,
}: {
  open: boolean
  seed: ConsentPolicyDocument | null
  audience: Platform
  operatorId: string
  onClose: () => void
  onCreated: (document: ConsentPolicyDocument) => void
  onInspect: (id: string) => void
  onSavingChange: (saving: boolean) => void
}) {
  const { send } = useCommunityRequests(audience),
    id = useId()
  const [purpose, setPurpose] = useState(''),
    [contextKind, setContextKind] = useState('')
  const [policyVersion, setPolicyVersion] = useState(''),
    [textVersion, setTextVersion] = useState(''),
    [textBody, setTextBody] = useState(''),
    [changeSummary, setChangeSummary] = useState('')
  const [saving, setSaving] = useState(false),
    [error, setError] = useState<string | null>(null)
  const [uncertainId, setUncertainId] = useState<string | null>(null)
  const operation = useRef<{ fingerprint: string; command: CreateConsentPolicyCommand } | null>(
    null,
  )
  const writing = useRef(false)
  useEffect(() => {
    setPurpose(seed?.policy.purpose ?? '')
    setContextKind(seed?.policy.contextKind ?? '')
    setTextBody(seed?.textBody ?? '')
    setChangeSummary('')
    setPolicyVersion('')
    setTextVersion('')
    setError(null)
    setUncertainId(null)
    operation.current = null
  }, [seed])
  async function save() {
    if (writing.current) return
    const candidate = CreateConsentPolicyCommandSchema.safeParse({
      requestId: operation.current?.command.requestId ?? crypto.randomUUID(),
      purpose,
      contextKind,
      policyVersion,
      textVersion,
      textBody,
      changeSummary,
    })
    if (!candidate.success) {
      setError(
        'Escolha a finalidade e a aplicação, identifique as versões e escreva o texto completo.',
      )
      return
    }
    const fingerprint = JSON.stringify({ ...candidate.data, requestId: null })
    if (operation.current?.fingerprint !== fingerprint)
      operation.current = {
        fingerprint,
        command: { ...candidate.data, requestId: crypto.randomUUID() },
      }
    const command = operation.current.command
    writing.current = true
    setSaving(true)
    onSavingChange(true)
    setError(null)
    try {
      const result = ConsentPolicyDocumentSchema.parse(
        await send<unknown>('/api/consent-policies', 'POST', command),
      )
      if (
        result.policy.id !== command.requestId ||
        result.createdBy !== operatorId ||
        result.policy.purpose !== command.purpose ||
        result.policy.contextKind !== command.contextKind ||
        result.policy.policyVersion !== command.policyVersion ||
        result.policy.textVersion !== command.textVersion ||
        result.textBody !== command.textBody
      )
        throw new Error('Resposta fora da versão solicitada.')
      operation.current = null
      setUncertainId(null)
      setPolicyVersion('')
      setTextVersion('')
      setTextBody('')
      setChangeSummary('')
      onCreated(result)
    } catch (cause) {
      if (!isCanceledCommunityRequest(cause)) {
        setError(consentPolicyError(cause))
        setUncertainId(command.requestId)
      }
    } finally {
      writing.current = false
      setSaving(false)
      onSavingChange(false)
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Criar nova versão"
      description="O texto salvo fica em rascunho até a revisão e a publicação."
      className="max-w-3xl"
      footer={
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          <Button type="submit" form={`${id}-form`} disabled={saving}>
            {saving ? <Spinner /> : null}Salvar rascunho
          </Button>
        </div>
      }
    >
      <form
        id={`${id}-form`}
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
        className="space-y-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 text-sm font-medium">
            <label htmlFor={`${id}-purpose`}>Finalidade</label>
            <Select
              id={`${id}-purpose`}
              required
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
              disabled={saving}
            >
              <option value="">Selecione uma finalidade</option>
              {CONSENT_PURPOSES.map((value) => (
                <option key={value} value={value}>
                  {CONSENT_PURPOSE_LABELS[value]}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2 text-sm font-medium">
            <label htmlFor={`${id}-context`}>Aplicação</label>
            <Select
              id={`${id}-context`}
              required
              value={contextKind}
              onChange={(event) => setContextKind(event.target.value)}
              disabled={saving}
            >
              <option value="">Selecione onde se aplica</option>
              {CONSENT_CONTEXT_KINDS.map((value) => (
                <option key={value} value={value}>
                  {CONSENT_CONTEXT_LABELS[value]}
                </option>
              ))}
            </Select>
          </div>
          <label htmlFor={`${id}-policy-version`} className="space-y-2 text-sm font-medium">
            Versão das regras
            <Input
              id={`${id}-policy-version`}
              required
              maxLength={100}
              placeholder="Ex.: 2026.12"
              value={policyVersion}
              onChange={(event) => setPolicyVersion(event.target.value)}
              disabled={saving}
            />
          </label>
          <label htmlFor={`${id}-text-version`} className="space-y-2 text-sm font-medium">
            Versão do texto
            <Input
              id={`${id}-text-version`}
              required
              maxLength={100}
              placeholder="Ex.: 1"
              value={textVersion}
              onChange={(event) => setTextVersion(event.target.value)}
              disabled={saving}
            />
          </label>
        </div>
        <label htmlFor={`${id}-text`} className="block space-y-2 text-sm font-medium">
          Texto apresentado à família
          <Textarea
            id={`${id}-text`}
            required
            maxLength={20_000}
            className="min-h-64 leading-relaxed"
            value={textBody}
            onChange={(event) => setTextBody(event.target.value)}
            disabled={saving}
          />
          <span className="block text-right font-normal text-muted-foreground">
            {textBody.length.toLocaleString('pt-BR')} / 20.000 caracteres
          </span>
        </label>
        <label htmlFor={`${id}-summary`} className="block space-y-2 text-sm font-medium">
          O que mudou nesta versão (opcional)
          <Textarea
            id={`${id}-summary`}
            maxLength={600}
            className="min-h-20 leading-relaxed"
            value={changeSummary}
            onChange={(event) => setChangeSummary(event.target.value)}
            disabled={saving}
          />
          <span className="block font-normal text-muted-foreground">
            Aparece para a família antes do texto completo, quando ela já tinha autorizado uma
            versão anterior. Resuma em poucas frases; o texto completo continua sendo o que vale.
          </span>
        </label>
        <p className="text-sm text-muted-foreground">
          Uma versão salva preserva o texto apresentado. Para fazer uma correção, crie outra versão.
        </p>
        {error ? (
          <div
            role="alert"
            className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm"
          >
            <p>{error}</p>
            {uncertainId ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onInspect(uncertainId)}
              >
                Verificar versão salva
              </Button>
            ) : null}
          </div>
        ) : null}
      </form>
    </Dialog>
  )
}
