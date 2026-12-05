'use client'

import {
  type ActivityMeasurementReport,
  ActivityMeasurementReportSchema,
  type ActivityMeasurementRow,
} from '@sistemazero/core/activity-attempts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { useEffect, useState } from 'react'
import { activityErrorMessage, activityRequest } from '@/lib/activity-library'

export type MeasurementLabels = Readonly<{
  variants: Readonly<Record<string, string>>
  steps: Readonly<Record<string, string>>
}>

/** Nomes de variante e etapa do rascunho (o que mudou de id numa revisão antiga fica sem nome). */
export function measurementLabels(
  variants: readonly Readonly<{
    id: string
    title: string
    steps: readonly Readonly<{ id: string; title: string }>[]
  }>[],
): MeasurementLabels {
  return {
    variants: Object.fromEntries(variants.map((variant) => [variant.id, variant.title])),
    steps: Object.fromEntries(
      variants.flatMap((variant) => variant.steps.map((step) => [step.id, step.title] as const)),
    ),
  }
}

const percent = (part: number, whole: number) =>
  whole === 0 ? '—' : `${Math.round((part / whole) * 100)}%`

/** Total visible slices, not visits or time per child. */
export function recordedVisibleTime(row: Pick<ActivityMeasurementRow, 'seconds' | 'timeReports'>) {
  if (row.timeReports === 0) return '—'
  const minutes = Math.floor(row.seconds / 60)
  const seconds = row.seconds % 60
  return minutes === 0 ? `${seconds} s` : `${minutes} min ${seconds} s`
}

/**
 * Medição agregada do Jogo de Treino: rodadas, acertos e tempo por etapa, somados de todas as
 * crianças nos últimos 90 dias. O Members não guarda o perfil; a tela também não mostra nenhum.
 */
export function MeasurementsPanel({
  activityId,
  labels,
}: {
  activityId: string
  labels: MeasurementLabels
}) {
  const [report, setReport] = useState<ActivityMeasurementReport | null>(null)
  const [failure, setFailure] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setReport(null)
    setFailure(null)
    activityRequest<unknown>(
      `/activities/${activityId}/measurements`,
      'GET',
      undefined,
      controller.signal,
    )
      .then((body) => {
        if (controller.signal.aborted) return
        const parsed = ActivityMeasurementReportSchema.safeParse(body)
        if (parsed.success) setReport(parsed.data)
        else setFailure('A medição veio num formato que esta tela não conhece.')
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setFailure(activityErrorMessage(error))
      })
    return () => controller.abort()
  }, [activityId])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Medição do Jogo de Treino</CardTitle>
        <CardDescription>
          Contadores dos últimos 90 dias por etapa, sem nomes ou perfis neste relatório. O tempo
          soma períodos visíveis; não representa tempo por criança. Serve para ajustar a atividade,
          nunca para dar nota.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {failure ? (
          <p role="alert" className="text-destructive">
            {failure}
          </p>
        ) : report === null ? (
          <p role="status" className="flex items-center gap-2 text-muted-foreground">
            <Spinner /> Carregando a medição…
          </p>
        ) : report.rows.length === 0 ? (
          <p className="text-muted-foreground">Ainda não há medição desta atividade.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Revisão</TableHead>
                <TableHead>Variante</TableHead>
                <TableHead>Etapa</TableHead>
                <TableHead>Quando</TableHead>
                <TableHead>Rodadas</TableHead>
                <TableHead>Acertos</TableHead>
                <TableHead>De primeira</TableHead>
                <TableHead>Tempo visível registrado</TableHead>
                <TableHead>Dias com registro</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.rows.map((row) => (
                <TableRow
                  key={`${row.revisionId}:${row.variantId}:${row.stepId}:${row.afterCompletion}`}
                >
                  <TableCell>{row.revisionNumber}</TableCell>
                  <TableCell>{labels.variants[row.variantId] ?? 'Variante sem nome'}</TableCell>
                  <TableCell>{labels.steps[row.stepId] ?? 'Etapa de outra versão'}</TableCell>
                  <TableCell>{row.afterCompletion ? 'Depois de concluir' : 'Fazendo'}</TableCell>
                  <TableCell>{row.rounds}</TableCell>
                  <TableCell>{percent(row.correctRounds, row.rounds)}</TableCell>
                  <TableCell>{percent(row.firstTryRounds, row.rounds)}</TableCell>
                  <TableCell>{recordedVisibleTime(row)}</TableCell>
                  <TableCell>{row.days}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
