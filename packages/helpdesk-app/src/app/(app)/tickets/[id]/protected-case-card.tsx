'use client'

import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { useState } from 'react'
import { toast } from 'sonner'
import { type ApiError, apiSend } from '@/lib/api'
import type { TicketView } from '@/lib/types'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * P1-14: caso protegido (privacidade ou denúncia). Só admin e superadmin chegam aqui; a IA não lê
 * o caso e o aviso por e-mail não leva o assunto. Quem for citado no relato, ou tiver conflito de
 * interesse, é afastado e deixa de ver o caso inteiro.
 */
export function ProtectedCaseCard({ ticket }: { ticket: TicketView }) {
  const [accountId, setAccountId] = useState('')
  const [reason, setReason] = useState<'accused' | 'conflict'>('accused')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const learnerReport = ticket.requesterKind === 'learner_profile'

  async function exclude() {
    const id = accountId.trim()
    if (!UUID.test(id)) {
      setError('Informe o identificador da conta da pessoa (UUID).')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await apiSend(`/api/helpdesk/tickets/${ticket.id}/exclusions`, 'POST', {
        accountId: id,
        reason,
      })
      setAccountId('')
      toast.success('Pessoa afastada do caso.')
    } catch (failure) {
      setError((failure as ApiError).message || 'Não foi possível afastar agora. Tente de novo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Caso protegido</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p className="text-muted-foreground">
          {learnerReport
            ? 'Relato feito pela criança. Não há canal de resposta: registre a triagem em notas internas e siga o procedimento do caso protegido.'
            : 'Visível só para admin e superadmin. Sem IA e sem o assunto no aviso por e-mail.'}
        </p>
        <Field label="Afastar pessoa do caso" htmlFor="exclusion-account">
          <Input
            id="exclusion-account"
            name="exclusion-account"
            autoComplete="off"
            spellCheck={false}
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
            placeholder="Identificador da conta"
          />
        </Field>
        <Field label="Motivo" htmlFor="exclusion-reason">
          <Select
            id="exclusion-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value as 'accused' | 'conflict')}
          >
            <option value="accused">Citada no relato</option>
            <option value="conflict">Conflito de interesse</option>
          </Select>
        </Field>
        {error ? (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        ) : null}
        <Button
          className="w-full"
          variant="outline"
          disabled={saving}
          onClick={() => void exclude()}
        >
          Afastar do caso
        </Button>
      </CardContent>
    </Card>
  )
}
