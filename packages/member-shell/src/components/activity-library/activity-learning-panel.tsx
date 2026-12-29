'use client'

import {
  ActivityGuardianLearningReportSchema,
  type ActivityGuardianLearningReport as ActivityLearningReport,
  ASSESSMENT_NOVELTY_TEXT,
} from '@sistemazero/core/activity-learning'
import { Button } from '@sistemazero/ui/button'
import { useEffect, useState } from 'react'
import { sessionFetch } from '../../lib/session-fetch'
import { EsqueletoDeLinhas } from '../estados/esqueletos-de-lista'
import { ActivityAssessmentReportView, withAssessmentGrade } from './activity-assessment-report'

/** Mount a new scope for each child/viewer. Old responses never populate the next child's view. */
export function ActivityLearningPanel(props: {
  endpoint: string
  subjectKey: string
  viewerId?: string
}) {
  return (
    <ScopedLearningPanel
      key={`${props.viewerId ?? 'learner'}:${props.subjectKey}:${props.endpoint}`}
      {...props}
    />
  )
}
function ScopedLearningPanel({ endpoint, viewerId }: { endpoint: string; viewerId?: string }) {
  const [report, setReport] = useState<ActivityLearningReport | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cursor, setCursor] = useState<ActivityLearningReport['assessments']['next']>(null)
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  // biome-ignore lint/correctness/useExhaustiveDependencies: revision is the explicit retry trigger after a failed read.
  useEffect(() => {
    const request = new AbortController()
    let current = true
    const cancel = () => {
      current = false
      request.abort()
      setReport(null)
      setError('A sessão mudou. Abra a página novamente.')
    }
    const storage = (event: StorageEvent) => {
      if (event.key === 'sz:kids:session-change') cancel()
    }
    window.addEventListener('sz:session-changed', cancel)
    window.addEventListener('storage', storage)
    setLoading(true)
    setError(null)
    const query = cursor ? `?${new URLSearchParams(cursor)}` : ''
    void sessionFetch(`${endpoint}${query}`, {
      cache: 'no-store',
      signal: request.signal,
      ...(viewerId ? { headers: { 'x-sz-viewer': viewerId } } : {}),
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error('Não deu para consultar o acompanhamento. Tente novamente.')
        // O contrato do responsável aceita o da criança; o relatório por questão só vem na guarda.
        return ActivityGuardianLearningReportSchema.parse(await response.json())
      })
      .then((value) => {
        if (current && !request.signal.aborted) setReport(value)
      })
      .catch(() => {
        if (current && !request.signal.aborted)
          setError('Não deu para consultar o acompanhamento. Tente novamente.')
      })
      .finally(() => {
        if (current && !request.signal.aborted) setLoading(false)
      })
    return () => {
      current = false
      request.abort()
      window.removeEventListener('sz:session-changed', cancel)
      window.removeEventListener('storage', storage)
    }
  }, [endpoint, viewerId, cursor, revision])
  return (
    <section
      aria-label="Acompanhamento das atividades"
      className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-4"
    >
      <h2 className="text-xl font-semibold">O que foi praticado</h2>
      {error ? (
        <p role="alert">
          {error}{' '}
          <Button variant="outline" onClick={() => setRevision((n) => n + 1)}>
            Tentar novamente
          </Button>
        </p>
      ) : null}
      {loading ? <EsqueletoDeLinhas frase="Buscando o acompanhamento" quantas={2} /> : null}
      {report ? (
        <>
          <p className="text-sm text-muted-foreground">{report.notice}</p>
          {report.skills.length ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {report.skills.map((skill) => (
                <li key={`${skill.sourceNamespace}:${skill.skillKey}`}>
                  <details className="rounded-xl border border-border p-3">
                    <summary className="cursor-pointer min-h-11 font-semibold">
                      {skill.label}
                    </summary>
                    <dl className="grid grid-cols-2 gap-2 text-sm mt-2">
                      <dt>Atividades iniciadas</dt>
                      <dd>{skill.startedAttempts}</dd>
                      <dt>Atividades concluídas</dt>
                      <dd>{skill.completedAttempts}</dd>
                      <dt>Itens respondidos</dt>
                      <dd>{skill.answeredItems}</dd>
                      <dt>Respostas com pista de solução</dt>
                      <dd>{skill.supportedResponses}</dd>
                      <dt>Respostas com apoio de acesso</dt>
                      <dd>{skill.accessSupportedResponses}</dd>
                      <dt>Pistas abertas</dt>
                      <dd>{skill.openedHints}</dd>
                      <dt>Justificativas registradas</dt>
                      <dd>{skill.recordedExplanations}</dd>
                      <dt>Primeiros acertos em prática independente, sem pista de solução</dt>
                      <dd>{skill.independentItems}</dd>
                      <dt>Famílias de problemas nessas respostas</dt>
                      <dd>{skill.independentFamilies}</dd>
                      <dt>Dias distintos nessas respostas</dt>
                      <dd>{skill.independentDays}</dd>
                    </dl>
                  </details>
                </li>
              ))}
            </ul>
          ) : (
            <p>Ainda não há registros de atividades com habilidades identificadas.</p>
          )}
          <h3 className="font-semibold">Diagnósticos e simulados</h3>
          <p className="text-sm">
            Os resultados aparecem depois de encerrar a atividade. Uma nova tentativa de problemas
            já vistos é identificada como prática.
          </p>
          {report.assessments.items.length ? (
            <ul className="flex flex-col gap-3">
              {report.assessments.items.map((item) => (
                <li key={item.attemptId} className="rounded-xl border border-border p-3">
                  <h4 className="font-semibold">{item.title}</h4>
                  <p className="text-sm text-muted-foreground">
                    Versão {item.revisionNumber} ·{' '}
                    {new Date(item.startedAt).toLocaleDateString('pt-BR', {
                      timeZone: 'America/Sao_Paulo',
                    })}
                  </p>
                  {item.report?.shareLevel === 'done' ? (
                    // Visionário, "só que fez a prova": nem o número de respostas nem os acertos.
                    <p className="text-sm">Prova entregue.</p>
                  ) : (
                    <p className="text-sm">
                      {item.submittedItems} de {item.items} respostas enviadas.{' '}
                      {item.correctItems === null
                        ? 'Resultado disponível ao encerrar.'
                        : `${item.correctItems} acertos; ${item.recordedExplanations ?? 0} justificativas registradas.`}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    {ASSESSMENT_NOVELTY_TEXT[item.novelty]}
                  </p>
                  {item.withSupport ? (
                    <p className="text-sm">Houve pista de solução registrada nesta tentativa.</p>
                  ) : null}
                  {item.withAccessSupport ? (
                    <p className="text-sm">
                      Houve apoio de acesso, como leitura ou uso dos controles.
                    </p>
                  ) : null}
                  {item.openedHints ? (
                    <p className="text-sm">{item.openedHints} pistas abertas.</p>
                  ) : null}
                  {item.report ? (
                    <details className="mt-2 rounded-xl border border-border p-3">
                      <summary className="cursor-pointer min-h-11 font-semibold">
                        Ver o relatório
                      </summary>
                      <ActivityAssessmentReportView
                        report={item.report}
                        grading={
                          viewerId
                            ? {
                                endpoint: `${endpoint}/${item.attemptId}`,
                                viewerId,
                                // A nota guardada entra no relatório na hora, sem reler a página.
                                onGraded: (stepId, points) =>
                                  setReport((current) =>
                                    current
                                      ? {
                                          ...current,
                                          assessments: {
                                            ...current.assessments,
                                            items: current.assessments.items.map((entry) =>
                                              entry.attemptId === item.attemptId && entry.report
                                                ? {
                                                    ...entry,
                                                    report: withAssessmentGrade(
                                                      entry.report,
                                                      stepId,
                                                      points,
                                                    ),
                                                  }
                                                : entry,
                                            ),
                                          },
                                        }
                                      : current,
                                  ),
                              }
                            : undefined
                        }
                      />
                    </details>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p>Nenhum diagnóstico ou simulado nesta página.</p>
          )}
          <div className="flex gap-2">
            {cursor ? (
              <Button variant="outline" disabled={loading} onClick={() => setCursor(null)}>
                Mais recentes
              </Button>
            ) : null}
            {report.assessments.next ? (
              <Button
                variant="outline"
                disabled={loading}
                onClick={() => setCursor(report.assessments.next)}
              >
                Ver anteriores
              </Button>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  )
}
