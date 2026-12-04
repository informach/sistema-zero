'use client'

import type {
  ActivityMaterialAudience,
  ActivityMaterialRecord,
} from '@sistemazero/core/activity-library'
import { ActivityMaterialRecordSchema } from '@sistemazero/core/activity-library'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { Textarea } from '@sistemazero/ui/textarea'
import { useRef, useState } from 'react'
import { EmptyState } from '@/components/admin/empty-state'
import {
  AUDIENCE_LABELS,
  activityErrorMessage,
  activityRequest,
  formatBytes,
  formatDateTime,
  pendingRequestIds,
  sha256HexOfFile,
} from '@/lib/activity-library'
import { ErrorNote } from './activity-fields'

export const MATERIAL_MAX_BYTES = 50 * 1024 * 1024
const MIME = /^[a-z]+\/[a-z0-9][a-z0-9.+-]*$/

type Reserved = {
  material: ActivityMaterialRecord
  upload: { url: string; method: 'PUT'; headers: Record<string, string> } | null
}

type Step = 'hash' | 'reserve' | 'upload' | 'confirm'
const STEP_LABELS: Record<Step, string> = {
  hash: 'Conferindo o arquivo…',
  reserve: 'Reservando…',
  upload: 'Enviando…',
  confirm: 'Confirmando…',
}

/**
 * Materiais das atividades: o arquivo vai direto ao armazenamento privado, endereçado pelo
 * SHA-256 calculado aqui; o servidor relê o objeto e só então confirma. A licença é obrigatória.
 */
export function MaterialsPanel({
  materials,
  hasMore,
  canWrite,
  onChanged,
}: {
  materials: readonly ActivityMaterialRecord[]
  hasMore: boolean
  canWrite: boolean
  onChanged: (material: ActivityMaterialRecord) => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [audience, setAudience] = useState<ActivityMaterialAudience>('learner')
  const [licenseRef, setLicenseRef] = useState('')
  const [licenseNote, setLicenseNote] = useState('')
  const [step, setStep] = useState<Step | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [inputKey, setInputKey] = useState(0)
  const ids = useRef(pendingRequestIds())

  const mime = file?.type.toLowerCase() ?? ''
  const fileProblem = !file
    ? null
    : file.size === 0
      ? 'O arquivo está vazio.'
      : file.size > MATERIAL_MAX_BYTES
        ? 'O arquivo passa de 50 MB.'
        : !MIME.test(mime)
          ? 'Não foi possível reconhecer o tipo do arquivo.'
          : null
  const licenseRefProblem = /\s/.test(licenseRef.trim())
    ? 'Sem espaços no código da licença.'
    : undefined
  const licensed =
    licenseRef.trim().length > 0 && licenseNote.trim().length > 0 && licenseRefProblem === undefined
  const ready = file !== null && fileProblem === null && title.trim().length > 0 && licensed

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!file || !ready) return
    setFailure(null)
    setNotice(null)
    try {
      setStep('hash')
      const sha256 = await sha256HexOfFile(file)
      const body = {
        sha256,
        mime,
        bytes: file.size,
        audience,
        title: title.trim(),
        licenseRef: licenseRef.trim(),
        licenseNote: licenseNote.trim(),
      }
      setStep('reserve')
      const reserved = await activityRequest<Reserved>('/materials/reserve', 'POST', {
        requestId: ids.current.idFor(JSON.stringify(body)),
        ...body,
      })
      // A reserva respondeu: a próxima tentativa pede outra (o replay devolveria esta, com o
      // prazo dela, e uma reserva vencida nunca mais confirmaria).
      ids.current.settle()
      let changed = ActivityMaterialRecordSchema.parse(reserved.material)
      if (reserved.upload) {
        setStep('upload')
        const put = await fetch(reserved.upload.url, {
          method: reserved.upload.method,
          headers: reserved.upload.headers,
          body: file,
        })
        if (!put.ok) throw new Error('upload')
        setStep('confirm')
        changed = ActivityMaterialRecordSchema.parse(
          await activityRequest('/materials/confirm', 'POST', {
            materialId: reserved.material.id,
            sha256: reserved.material.sha256,
          }),
        )
      }
      setNotice(
        reserved.upload ? 'Material enviado e confirmado.' : 'Este arquivo já estava confirmado.',
      )
      setFile(null)
      setTitle('')
      setLicenseRef('')
      setLicenseNote('')
      setInputKey((key) => key + 1)
      onChanged(changed)
    } catch (error) {
      setFailure(
        error instanceof Error && error.message === 'upload'
          ? 'O envio do arquivo falhou. Tente de novo.'
          : activityErrorMessage(error),
      )
    } finally {
      setStep(null)
    }
  }

  return (
    <div className="space-y-6">
      {canWrite ? (
        <Card>
          <CardHeader>
            <CardTitle>Enviar material</CardTitle>
            <CardDescription>
              Documentos, projetos, guias e ilustrações das atividades, até 50 MB. Diga para quem é
              o material: a solução só a revisão vê, e o guia profissional nunca chega à criança.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0" onSubmit={submit}>
              <Field
                label="Arquivo"
                htmlFor="material-file"
                error={fileProblem ?? undefined}
                className="sm:col-span-2"
              >
                <input
                  key={inputKey}
                  id="material-file"
                  type="file"
                  className="w-full min-w-0 max-w-full text-sm"
                  disabled={step !== null}
                  onChange={(event) => {
                    const chosen = event.target.files?.[0] ?? null
                    setFile(chosen)
                    if (chosen && !title) setTitle(chosen.name.slice(0, 160))
                  }}
                />
              </Field>
              <Field label="Título" htmlFor="material-title">
                <Input
                  id="material-title"
                  value={title}
                  maxLength={160}
                  disabled={step !== null}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </Field>
              <Field label="Para quem" htmlFor="material-audience">
                <Select
                  id="material-audience"
                  value={audience}
                  disabled={step !== null}
                  onChange={(event) => setAudience(event.target.value as ActivityMaterialAudience)}
                >
                  {Object.entries(AUDIENCE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Licença"
                htmlFor="material-license"
                hint="O código da licença, sem espaços (por exemplo, CC-BY-4.0 ou proprio)."
                error={licenseRefProblem}
              >
                <Input
                  id="material-license"
                  value={licenseRef}
                  maxLength={200}
                  disabled={step !== null}
                  onChange={(event) => setLicenseRef(event.target.value)}
                />
              </Field>
              <Field
                label="Nota da licença"
                htmlFor="material-license-note"
                hint="Autoria, origem ou autorização."
              >
                <Textarea
                  id="material-license-note"
                  rows={2}
                  maxLength={2000}
                  value={licenseNote}
                  disabled={step !== null}
                  onChange={(event) => setLicenseNote(event.target.value)}
                />
              </Field>
              {!licensed && file ? (
                <p className="text-sm text-muted-foreground sm:col-span-2">
                  Preencha a licença e a nota da licença: sem as duas o material não entra.
                </p>
              ) : null}
              <div className="space-y-3 sm:col-span-2">
                <ErrorNote message={failure} />
                {notice ? (
                  <p role="status" className="rounded-xl bg-success/15 px-4 py-3 text-sm">
                    {notice}
                  </p>
                ) : null}
                <Button type="submit" disabled={!ready || step !== null}>
                  {step ? (
                    <>
                      <Spinner /> {STEP_LABELS[step]}
                    </>
                  ) : (
                    'Enviar material'
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {materials.length === 0 && hasMore ? (
        <p role="status" className="text-sm text-muted-foreground">
          Ainda há materiais para consultar.
        </p>
      ) : materials.length === 0 ? (
        <EmptyState
          title="Nenhum material ainda"
          description="Os materiais enviados aparecem aqui."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Material</TableHead>
              <TableHead>Para quem</TableHead>
              <TableHead>Tamanho</TableHead>
              <TableHead>Licença</TableHead>
              <TableHead>Situação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {materials.map((material) => (
              <TableRow key={material.id}>
                <TableCell>
                  <span className="font-medium">{material.title}</span>
                  <span className="block text-xs text-muted-foreground">{material.mime}</span>
                </TableCell>
                <TableCell>{AUDIENCE_LABELS[material.audience]}</TableCell>
                <TableCell>{formatBytes(material.bytes)}</TableCell>
                <TableCell className="max-w-64 truncate">
                  <span className="font-medium">{material.licenseRef}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {material.licenseNote}
                  </span>
                </TableCell>
                <TableCell>
                  {material.state === 'confirmed' ? (
                    <Badge variant="success">
                      Confirmado
                      {material.confirmedAt ? ` em ${formatDateTime(material.confirmedAt)}` : ''}
                    </Badge>
                  ) : (
                    <Badge variant="warning">Reservado, falta enviar</Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
