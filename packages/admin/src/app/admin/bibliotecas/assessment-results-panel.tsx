'use client'

import {
  type ActivityAssessmentResults,
  type ActivityAssessmentResultsRevision,
  ActivityAssessmentResultsSchema,
} from '@sistemazero/core/activity-learning'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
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
import { useEffect, useId, useState } from 'react'
import { activityErrorMessage, activityRequest } from '@/lib/activity-library'

type Question = ActivityAssessmentResultsRevision['questions'][number]

const groupKey = (item: ActivityAssessmentResultsRevision) =>
  item.variantNumber ? `${item.revisionNumber}.${item.variantNumber}` : String(item.revisionNumber)
const groupName = (item: ActivityAssessmentResultsRevision) =>
  `Revisão ${item.revisionNumber}${item.variantNumber ? ` · Variante ${item.variantNumber}` : ''}`

const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/** "62%"; sem medição, "—". */
export function ratePercent(rate: number | null) {
  return rate === null ? '—' : `${Math.round(rate * 100)}%`
}

/** "8,4 de 15". */
export function averageCorrectLabel(average: number, total: number) {
  return `${decimal.format(Math.round(average * 10) / 10)} de ${total}`
}

/** Tempo médio de um trecho, arredondado: "cerca de 9 min"; sem medição, "sem medição". */
export function approximateMinutes(seconds: number | null) {
  if (seconds === null) return 'sem medição'
  const minutes = Math.round(seconds / 60)
  return minutes < 1 ? 'menos de 1 min' : `cerca de ${minutes} min`
}

/** Tempo médio de uma questão: "1 min 20 s", "45 s"; sem medição, "—". */
export function questionTime(seconds: number | null) {
  if (seconds === null) return '—'
  const total = Math.round(seconds)
  const minutes = Math.floor(total / 60),
    rest = total % 60
  if (minutes === 0) return `${rest} s`
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`
}

/**
 * "C · 34% · Somou 4 e 3" (o porquê só quando a questão tem); na questão de número, a resposta
 * errada mais repetida no lugar da letra ("89 · 34% · …"); sem erro marcado, "—".
 */
export function typicalErrorLabel(question: Pick<Question, 'typicalError'>) {
  const error = question.typicalError
  if (!error) return '—'
  return [error.letter ?? error.text, ratePercent(error.rate), error.hint]
    .filter(Boolean)
    .join(' · ')
}

/** "Soma · aula 03". */
export function themeLabel(question: Pick<Question, 'theme' | 'lesson'>) {
  return question.lesson === null
    ? question.theme
    : `${question.theme} · aula ${String(question.lesson).padStart(2, '0')}`
}

/**
 * Resultado agregado do simulado: por revisão, entregas, média de acertos, tempo por trecho e a
 * tabela por questão, para a equipe calibrar as questões. O Members soma as entregas encerradas e
 * não devolve perfil, tentativa ou resposta individual; a tela também não mostra nenhum.
 */
export function AssessmentResultsPanel({ activityId }: { activityId: string }) {
  const [results, setResults] = useState<ActivityAssessmentResults | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const selectId = useId()

  useEffect(() => {
    const controller = new AbortController()
    setResults(null)
    setFailure(null)
    setChosen(null)
    activityRequest<unknown>(
      `/activities/${activityId}/assessment-results`,
      'GET',
      undefined,
      controller.signal,
    )
      .then((body) => {
        if (controller.signal.aborted) return
        const parsed = ActivityAssessmentResultsSchema.safeParse(body)
        if (parsed.success) setResults(parsed.data)
        else setFailure('O resultado veio num formato que esta tela não conhece.')
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setFailure(activityErrorMessage(error))
      })
    return () => controller.abort()
  }, [activityId])

  const revisions = results?.revisions ?? []
  const revision = revisions.find((item) => groupKey(item) === chosen) ?? revisions[0] ?? null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resultado do simulado</CardTitle>
        <CardDescription>
          Até 2.000 entregas encerradas mais recentes por revisão, separadas por variante, sem
          identificar ninguém. O tempo vem do aparelho da criança.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {failure ? (
          <p role="alert" className="text-destructive">
            {failure}
          </p>
        ) : results === null ? (
          <p role="status" className="flex items-center gap-2 text-muted-foreground">
            <Spinner /> Carregando o resultado…
          </p>
        ) : revision === null ? (
          <p className="text-muted-foreground">Nenhuma entrega encerrada ainda.</p>
        ) : (
          <>
            {revisions.length > 1 ? (
              <Field label="Revisão" htmlFor={selectId} className="max-w-xs">
                <Select
                  id={selectId}
                  value={groupKey(revision)}
                  onChange={(event) => setChosen(event.target.value)}
                >
                  {revisions.map((item) => (
                    <option key={groupKey(item)} value={groupKey(item)}>
                      {`${groupName(item)}${item.revisionNumber === revisions[0]?.revisionNumber ? ' (mais nova)' : ''}`}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <p className="text-muted-foreground">{groupName(revision)}</p>
            )}
            <dl className="grid gap-3 sm:grid-cols-3">
              <div>
                <dt className="text-muted-foreground">Entregas</dt>
                <dd className="text-lg font-semibold">{revision.deliveries}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Média de acertos</dt>
                <dd className="text-lg font-semibold">
                  {averageCorrectLabel(revision.averageCorrect, revision.total)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Tempo médio por trecho</dt>
                <dd>
                  <ul>
                    {revision.sections.map((section) => (
                      <li key={section.number} title={`Questões ${section.from} a ${section.to}`}>
                        Trecho {section.number}: {approximateMinutes(section.averageActiveSeconds)}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            </dl>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nº</TableHead>
                  <TableHead>Tema</TableHead>
                  <TableHead>% acerto</TableHead>
                  <TableHead>% em branco</TableHead>
                  <TableHead>Erro típico</TableHead>
                  <TableHead>Tempo médio</TableHead>
                  <TableHead>Ouviu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {revision.questions.map((question) => (
                  <TableRow key={question.number}>
                    <TableCell>{question.number}</TableCell>
                    <TableCell>{themeLabel(question)}</TableCell>
                    <TableCell>{ratePercent(question.correctRate)}</TableCell>
                    <TableCell>{ratePercent(question.blankRate)}</TableCell>
                    <TableCell className="max-w-xs whitespace-normal">
                      {typicalErrorLabel(question)}
                    </TableCell>
                    <TableCell>{questionTime(question.averageActiveSeconds)}</TableCell>
                    <TableCell>{ratePercent(question.readRate)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </CardContent>
    </Card>
  )
}
