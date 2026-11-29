'use client'

import type { InstitutionCodeView } from '@sistemazero/core/institutions'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import { useState } from 'react'
import { toast } from 'sonner'
import { apiSend } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { CODE_STATUS_LABELS, institutionErrorMessage } from '@/lib/institutions'

/**
 * Os códigos da instituição (o que a família digita, ex.: `GIRASSOL-CRIAR`). Criar sem escrever
 * nada pede ao servidor um código proposto a partir do nome.
 */
export function InstitutionCodes({
  institutionId,
  codes,
  canWrite,
  onChanged,
}: {
  institutionId: string
  codes: InstitutionCodeView[]
  canWrite: boolean
  onChanged: () => void
}) {
  const [code, setCode] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function create(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const body = await apiSend<{ code: InstitutionCodeView }>(
        `/api/admin/institutions/${institutionId}/codes`,
        'POST',
        { code: code.trim() || null },
      )
      toast.success(`Código ${body.code.code} criado.`)
      setCode('')
      onChanged()
    } catch (err) {
      setError(institutionErrorMessage(err, 'Não foi possível criar o código.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby="inst-codigos" className="space-y-3">
      <div className="space-y-1">
        <h2 id="inst-codigos" className="font-semibold text-lg">
          Códigos
        </h2>
        <p className="text-muted-foreground text-sm">
          O código é o que a família digita para entrar pela instituição.
        </p>
      </div>
      <Card>
        <CardContent className="space-y-4 p-4">
          {codes.length === 0 ? (
            <p className="text-muted-foreground text-sm">Nenhum código ainda.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left">
                <tr>
                  <th scope="col" className="pb-2 font-medium">
                    Código
                  </th>
                  <th scope="col" className="pb-2 font-medium">
                    Situação
                  </th>
                  <th scope="col" className="pb-2 font-medium">
                    Criado em
                  </th>
                </tr>
              </thead>
              <tbody>
                {codes.map((c) => (
                  <tr key={c.id} className="border-t">
                    <td className="py-2 font-mono">{c.code}</td>
                    <td className="py-2">
                      <Badge variant={c.status === 'active' ? 'success' : 'muted'}>
                        {CODE_STATUS_LABELS[c.status]}
                      </Badge>
                    </td>
                    <td className="py-2 text-muted-foreground">{formatDate(c.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {canWrite ? (
            <form
              noValidate
              onSubmit={create}
              aria-label="Criar código"
              className="flex flex-wrap items-start gap-2 border-t pt-4"
            >
              <Field
                label="Código (opcional)"
                htmlFor="inst-codigo"
                hint="Deixe vazio para o sistema propor um a partir do nome."
                error={error ?? undefined}
                className="min-w-[16rem] flex-1"
              >
                <Input
                  id="inst-codigo"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="GIRASSOL-CRIAR"
                  maxLength={64}
                  autoComplete="off"
                />
              </Field>
              <Button
                type="submit"
                disabled={saving}
                aria-busy={saving || undefined}
                className="mt-5"
              >
                {saving ? <Spinner /> : null}
                Criar código
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>
    </section>
  )
}
