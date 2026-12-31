'use client'

import {
  ACTIVITY_CHECK_METHOD_LABELS,
  ACTIVITY_CHECK_METHOD_LABELS_COMPUTACAO,
  ACTIVITY_ERROR_KIND_LABELS,
  type ActivityAssessmentExplained,
  ActivityAssessmentGradeSchema,
  type ActivityAssessmentQuestion,
  type ActivityAssessmentReport,
  ASSESSMENT_TIMING_NOTE,
  EXPLORADOR_SIMULADO_REPORT_NOTE,
  OBMEP_ITEM_GRADES,
} from '@sistemazero/core/activity-learning'
import { Button } from '@sistemazero/ui/button'
import { useState } from 'react'
import { sessionFetch } from '../../lib/session-fetch'

const two = (value: number) => String(value).padStart(2, '0')
const lowerFirst = (value: string) => value.charAt(0).toLowerCase() + value.slice(1)
const decimal = (value: number) =>
  value.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

function duration(seconds: number) {
  const minutes = Math.round(seconds / 60)
  if (minutes < 1) return 'menos de 1 min'
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${two(minutes % 60)} min`
}

/** O tempo de um trecho: "cerca de 11 min", "menos de 1 min". */
function aboutDuration(seconds: number) {
  const text = duration(seconds)
  return seconds < 60 ? text : `cerca de ${text}`
}

/** O tempo de uma questão: "40 s" abaixo de um minuto, senão "cerca de 2 min". */
function questionTime(seconds: number) {
  return seconds < 60 ? `${seconds} s` : `cerca de ${duration(seconds)}`
}

/** Por que pulou (Visionário), na 3ª pessoa. */
const MOTIVO_DE_PULAR: Readonly<Record<string, string>> = {
  start: 'não sabia por onde começar',
  long: 'a conta era longa',
  think: 'quis pensar mais',
  none: 'só pulou',
}

/** O nível do jogo que treina a questão, quando não é o Básico. */
const NIVEL_DO_JOGO = { intermediario: 'Intermediário', avancado: 'Avançado' } as const

/** Como a pessoa fez a questão (Visionário, nível "também o processo"): uma linha curta. */
function comoFez(
  question: ActivityAssessmentQuestion,
  metodos: typeof ACTIVITY_CHECK_METHOD_LABELS,
) {
  return [
    question.checkMethod
      ? metodos[question.checkMethod].toLowerCase()
      : question.flagged
        ? 'ficou de verificar'
        : '',
    typeof question.estimateInBand === 'boolean'
      ? question.estimateInBand
        ? 'estimou na faixa'
        : 'estimou fora da faixa'
      : '',
    question.consulted ? 'abriu a consulta' : '',
    question.skipReason ? `pulou (${MOTIVO_DE_PULAR[question.skipReason]}) e voltou` : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

/** O "sem medição" das respostas de antes do relógio (o traço é só visual). */
function NotMeasured() {
  return (
    <>
      <span aria-hidden="true">–</span>
      <span className="sr-only">sem medição</span>
    </>
  )
}

function ReadAloud({ times }: { times: number | null }) {
  if (times === null) return <NotMeasured />
  if (times === 0)
    return (
      <>
        <span aria-hidden="true">0</span>
        <span className="sr-only">não pediu a leitura</span>
      </>
    )
  return (
    <>
      <span aria-hidden="true">🔊 {times}</span>
      <span className="sr-only">pediu a leitura {times === 1 ? '1 vez' : `${times} vezes`}</span>
    </>
  )
}

function Mark({ question }: { question: ActivityAssessmentQuestion }) {
  if (question.outcome === 'correct')
    return (
      <span className="font-bold text-emerald-700 dark:text-emerald-400">
        <span aria-hidden="true">✓</span>
        <span className="sr-only">certa</span>
      </span>
    )
  if (question.outcome === 'recorded')
    return (
      <span>
        registrada
        {question.grade !== null ? (
          <span className="block text-xs text-muted-foreground">nota {question.grade}</span>
        ) : null}
      </span>
    )
  return (
    <span className="font-bold text-red-700 dark:text-red-400">
      <span aria-hidden="true">{question.outcome === 'blank' ? '–' : '✗'}</span>
      <span className="sr-only">{question.outcome === 'blank' ? 'em branco' : 'errou'}</span>
      {question.correctLetter ? (
        <span className="block text-xs font-normal text-muted-foreground">
          certa: {question.correctLetter}
        </span>
      ) : null}
    </span>
  )
}

/**
 * O relatório depois da nota do item c: a questão ganha a nota e os pontos da 2ª fase são refeitos
 * (o item c só soma a nota; trocar tira a anterior). O servidor confere tudo; isto só evita reler.
 */
export function withAssessmentGrade(
  report: ActivityAssessmentReport,
  stepId: string,
  points: number,
): ActivityAssessmentReport {
  const index = report.questions.findIndex((question) => question.explained?.stepId === stepId)
  const question = report.questions[index]
  if (!question) return report
  const before = question.grade
  return {
    ...report,
    questions: report.questions.map((item, at) =>
      at === index ? { ...item, grade: points } : item,
    ),
    obmep: report.obmep
      ? {
          ...report.obmep,
          points: report.obmep.points - (before ?? 0) + points,
          pendingItems: Math.max(0, report.obmep.pendingItems - (before === null ? 1 : 0)),
        }
      : null,
  }
}

/** Onde e como o responsável marca a nota do item c (só na área do responsável). */
export type AssessmentGrading = {
  /** `…/acompanhamento/<tentativa>`: a nota vai para `<endpoint>/notas/<passo>`. */
  endpoint: string
  viewerId: string
  onGraded: (stepId: string, points: number) => void
}

function GradeButtons({
  explained,
  grade,
  grading,
}: {
  explained: ActivityAssessmentExplained
  grade: number | null
  grading: AssessmentGrading
}) {
  const [saving, setSaving] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  async function mark(points: number) {
    setSaving(points)
    setError(null)
    try {
      const response = await sessionFetch(`${grading.endpoint}/notas/${explained.stepId}`, {
        method: 'PUT',
        cache: 'no-store',
        headers: { 'content-type': 'application/json', 'x-sz-viewer': grading.viewerId },
        body: JSON.stringify({ points }),
      })
      if (!response.ok) throw new Error('nota recusada')
      const saved = ActivityAssessmentGradeSchema.parse(await response.json())
      grading.onGraded(saved.stepId, saved.points)
    } catch {
      setError('Não deu para guardar a nota. Tente de novo.')
    } finally {
      setSaving(null)
    }
  }
  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm font-semibold">
        {grade === null ? 'Sua nota (até 10 pontos)' : `Sua nota: ${grade}`}
      </p>
      <div role="group" aria-label="Nota do item" className="flex flex-wrap gap-2">
        {OBMEP_ITEM_GRADES.map((points) => (
          <Button
            key={points}
            type="button"
            variant={grade === points ? 'default' : 'outline'}
            aria-pressed={grade === points}
            disabled={saving !== null}
            onClick={() => void mark(points)}
          >
            {points}
          </Button>
        ))}
      </div>
      {saving !== null ? (
        <p role="status" className="text-sm text-muted-foreground">
          Guardando a nota...
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** O item explicado: o que a criança escreveu, desenhou e falou, um jeito de resolver e a nota. */
function ExplainedAnswer({
  question,
  explained,
  grading,
}: {
  question: ActivityAssessmentQuestion
  explained: ActivityAssessmentExplained
  grading: AssessmentGrading | undefined
}) {
  const answered = question.outcome !== 'blank'
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-border p-3">
      <h6 className="font-semibold">
        Questão {question.number} · {question.theme}
      </h6>
      {!answered ? (
        <p className="text-sm">Ficou em branco.</p>
      ) : (
        <>
          {explained.text ? (
            <div className="text-sm">
              <p className="text-muted-foreground">O que escreveu</p>
              <p className="whitespace-pre-wrap">{explained.text}</p>
            </div>
          ) : null}
          {explained.drawing ? (
            <figure className="flex flex-col gap-1">
              <img
                src={explained.drawing.url}
                width={explained.drawing.width}
                height={explained.drawing.height}
                alt={`O desenho da resposta da questão ${question.number}`}
                className="h-auto max-w-full rounded-lg border border-border bg-white"
              />
            </figure>
          ) : null}
          {explained.voice ? (
            <div className="flex flex-col gap-1 text-sm">
              <p className="text-muted-foreground">
                O que falou ({Math.round(explained.voice.seconds)} s)
              </p>
              {/* biome-ignore lint/a11y/useMediaCaption: a fala da própria criança, sem legenda gravada; o texto e o desenho ficam ao lado. */}
              <audio controls preload="none" src={explained.voice.url} className="w-full" />
            </div>
          ) : null}
        </>
      )}
      {explained.sampleResponse ? (
        <div className="text-sm">
          <p className="text-muted-foreground">Um jeito de resolver</p>
          <p className="whitespace-pre-wrap">{explained.sampleResponse}</p>
        </div>
      ) : null}
      {explained.rubric.length ? (
        <div className="text-sm">
          <p className="text-muted-foreground">O que olhar na resposta</p>
          <ul className="list-disc pl-5">
            {explained.rubric.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {typeof explained.selfGrade === 'number' ? (
        <p className="text-sm">
          A nota que se deu, depois de revisar com os critérios:{' '}
          <strong>{explained.selfGrade}</strong>. Onde vocês discordarem, vale conversar.
        </p>
      ) : null}
      {explained.gradable && grading ? (
        <GradeButtons explained={explained} grade={question.grade} grading={grading} />
      ) : question.grade !== null ? (
        <p className="text-sm font-semibold">Nota: {question.grade}</p>
      ) : null}
    </li>
  )
}

/**
 * O relatório do simulado para o adulto (só na área do responsável): os números, o tempo por
 * trecho e as leituras pedidas (quando o aparelho mediu), a tabela por questão, o que fazer agora
 * (os jogos das aulas das erradas e das em branco, com a ideia para casa) e a nota da prova. O
 * servidor só manda isto para a avaliação encerrada.
 */
export function ActivityAssessmentReportView({
  report,
  grading,
  questionCards = false,
}: {
  questionCards?: boolean
  report: ActivityAssessmentReport
  /** Só na área do responsável: marcar a nota do item c. */
  grading?: AssessmentGrading
}) {
  // Visionário, "só que fez a prova": o adulto vê a entrega e nada mais.
  if (report.shareLevel === 'done')
    return (
      <div className="flex flex-col gap-2 pt-3">
        <p className="text-sm font-semibold">Prova entregue.</p>
        <p className="text-sm">
          A pessoa escolheu mostrar só que fez a prova: os acertos, os enganos e como ela fez ficam
          com ela. Ela pode mudar essa escolha quando quiser.
        </p>
        <p className="text-sm text-muted-foreground">
          O que ajuda: perguntar como foi e o que achou difícil, se ela quiser contar, e combinar o
          tempo e o lugar da próxima prova.
        </p>
      </div>
    )
  const simulado = report.format === 'explorador_simulado'
  // A prova de Computação não oferece a meta de tempo nem a conta de volta.
  const semMeta = report.subject === 'computacao'
  const metodos = semMeta ? ACTIVITY_CHECK_METHOD_LABELS_COMPUTACAO : ACTIVITY_CHECK_METHOD_LABELS
  const visionario = report.shareLevel === 'scores' || report.shareLevel === 'process'
  const explained = report.questions.flatMap((question) =>
    question.explained ? [{ question, explained: question.explained }] : [],
  )
  const arquiteto = report.processShared !== undefined && report.processShared !== null
  const processo = arquiteto && report.processShared === true
  const inventor =
    !arquiteto && (report.checkedQuestions !== null || report.clockShownQuestions !== null)
  // Prova feita antes da medição: sem o quadro do tempo nem as colunas (seriam só traços). No
  // Visionário o tempo é só por trecho: o de cada questão e o Ouvir nunca chegam ao adulto.
  const measured =
    report.readQuestions !== null ||
    report.questions.some((question) => question.activeSeconds !== null) ||
    (visionario && report.sections.some((section) => section.activeSeconds !== null))
  const colunasDeTempo = measured && !visionario
  return (
    <div className="flex flex-col gap-4 pt-3">
      <dl className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border p-3">
          <dt className="text-sm text-muted-foreground">Acertos</dt>
          <dd className="text-2xl font-bold">
            {report.correct} de {report.total}
          </dd>
        </div>
        <div className="rounded-xl border border-border p-3">
          <dt className="text-sm text-muted-foreground">Em branco</dt>
          <dd className="text-2xl font-bold">{report.blank}</dd>
        </div>
        <div className="rounded-xl border border-border p-3">
          <dt className="text-sm text-muted-foreground">Tempo total</dt>
          <dd className="text-2xl font-bold">{duration(report.durationSeconds)}</dd>
        </div>
        {report.canguru ? (
          <div className="rounded-xl border border-border p-3 sm:col-span-3">
            <dt className="text-sm text-muted-foreground">Pontos pela regra do Canguru</dt>
            <dd className="text-2xl font-bold">
              {decimal(report.canguru.points)} de {decimal(report.canguru.maximum)}
            </dd>
            <dd className="text-sm text-muted-foreground">
              Começa com {report.canguru.base} pontos. A questão certa soma os pontos dela (3, 4 ou
              5), cada erro tira um quarto desses pontos e a questão em branco não soma nem tira.
            </dd>
          </div>
        ) : null}
        {report.obmep ? (
          <div className="rounded-xl border border-border p-3 sm:col-span-3">
            <dt className="text-sm text-muted-foreground">Pontos da 2ª fase</dt>
            <dd className="text-2xl font-bold">
              {report.obmep.points} de {report.obmep.maximum} pontos
            </dd>
            <dd className="text-sm text-muted-foreground">
              Os itens a e b se corrigem na hora; o item c vale a sua nota.
              {report.obmep.pendingItems === 1
                ? ' 1 item c esperando a sua nota.'
                : report.obmep.pendingItems > 1
                  ? ` ${report.obmep.pendingItems} itens c esperando a sua nota.`
                  : ''}
            </dd>
          </div>
        ) : null}
      </dl>
      {inventor ? (
        <section aria-label="Como investigou" className="flex flex-col gap-1">
          <h5 className="font-semibold">Como investigou</h5>
          {report.checkedQuestions !== null ? (
            <p className="text-sm">
              Disse que conferiu em {report.checkedQuestions}: acertou {report.checkedCorrect ?? 0}{' '}
              delas.
            </p>
          ) : null}
          {report.markedQuestions !== null ? (
            <p className="text-sm">
              Ficou de verificar {report.markedQuestions}: acertou {report.markedCorrect ?? 0}{' '}
              delas.
            </p>
          ) : null}
          {report.clockShownQuestions !== null ? (
            <p className="text-sm">
              {report.clockShownQuestions === 0
                ? 'Não olhou o relógio.'
                : `Deixou o relógio à vista em ${report.clockShownQuestions} das ${report.total}.`}
            </p>
          ) : null}
        </section>
      ) : null}
      {arquiteto ? (
        <section aria-label="O plano e a prova" className="flex flex-col gap-1">
          <h5 className="font-semibold">O plano e a prova</h5>
          {report.plan ? (
            <p className="text-sm">
              {report.plan.strategy === 'two_passes'
                ? 'Fez em duas voltas: primeiro as que sabia, depois as que ficaram'
                : 'Fez na ordem, uma de cada vez'}
              {semMeta ? '.' : `, com a meta de ${report.plan.goalMinutes} min por trecho.`}
              {report.plan.todaySections
                ? ` Planejou ${report.plan.todaySections === 1 ? '1 trecho' : '2 trechos'} por dia.`
                : ''}
            </p>
          ) : null}
          {report.errorKinds?.length ? (
            <>
              <p className="text-sm">O que os enganos indicam:</p>
              <ul className="list-disc pl-5 text-sm">
                {report.errorKinds.map((entry) => (
                  <li key={entry.kind}>
                    {ACTIVITY_ERROR_KIND_LABELS[entry.kind]}: {entry.questions}
                  </li>
                ))}
              </ul>
            </>
          ) : report.errorKinds ? (
            <p className="text-sm">Nenhum engano nas questões respondidas.</p>
          ) : null}
          {processo ? (
            <>
              {report.checkMethods?.map((entry) => (
                <p key={entry.method} className="text-sm">
                  {metodos[entry.method]} em {entry.questions}: acertou {entry.correct}.
                </p>
              ))}
              {report.markedQuestions !== null ? (
                <p className="text-sm">
                  Ficou de verificar {report.markedQuestions}: acertou {report.markedCorrect ?? 0}{' '}
                  delas.
                </p>
              ) : null}
              {typeof report.struckCorrectQuestions === 'number' ? (
                <p className="text-sm">
                  {report.struckCorrectQuestions === 0
                    ? 'Não riscou a alternativa certa em nenhuma questão.'
                    : `Riscou a alternativa certa em ${report.struckCorrectQuestions}: vale rever o critério que usou para descartar.`}
                </p>
              ) : null}
              {report.estimates ? (
                <p className="text-sm">
                  Estimou antes da conta em {report.estimates.questions}: acertou a faixa em{' '}
                  {report.estimates.inBand}.
                </p>
              ) : null}
              {typeof report.consultedQuestions === 'number' ? (
                <p className="text-sm">
                  {report.consultedQuestions === 0
                    ? 'Não abriu a folha de consulta.'
                    : `Abriu a folha de consulta em ${report.consultedQuestions}. Consultar não tira ponto.`}
                </p>
              ) : null}
              {report.skipReasons?.map((entry) => (
                <p key={entry.reason} className="text-sm">
                  Pulou {entry.questions} porque {MOTIVO_DE_PULAR[entry.reason]}: acertou{' '}
                  {entry.correct} depois.
                </p>
              ))}
            </>
          ) : visionario ? (
            <p className="text-sm text-muted-foreground">
              A pessoa escolheu mostrar os acertos e o tempo. Como conferiu, as estimativas, a
              consulta e os motivos de pular ficam com ela; ela pode mudar a escolha quando quiser.
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Como conferiu cada resposta e o que riscou ficam com a pessoa, até ela escolher
              mostrar.
            </p>
          )}
        </section>
      ) : null}
      {measured ? (
        <section aria-label="Tempo por trecho" className="flex flex-col gap-1">
          <h5 className="font-semibold">Tempo por trecho</h5>
          <p className="text-sm">
            {report.sections.map((section, index) => (
              <span key={section.number}>
                {index > 0 ? ' · ' : ''}
                Trecho {section.number}:{' '}
                {section.activeSeconds === null ? (
                  <NotMeasured />
                ) : (
                  aboutDuration(section.activeSeconds)
                )}
                {report.plan && !semMeta ? ` (meta ${report.plan.goalMinutes} min)` : ''}
              </span>
            ))}
          </p>
          {report.readQuestions !== null ? (
            <p className="text-sm">
              {questionCards
                ? report.readQuestions === 0
                  ? 'Fez a prova sem pedir a leitura em voz alta.'
                  : `Pediu a leitura em voz alta em ${report.readQuestions} de ${report.total} ${report.total === 1 ? 'questão' : 'questões'}.`
                : `Pediu a leitura em ${report.readQuestions} das ${report.total}.`}
            </p>
          ) : null}
          {visionario ? (
            <p className="text-sm text-muted-foreground">
              O tempo de cada questão não aparece: rapidez não é domínio.
            </p>
          ) : null}
          {report.markedQuestions !== null && !inventor ? (
            <p className="text-sm">
              {report.markedQuestions === 0
                ? 'Não deixou nenhuma questão marcada para revisar.'
                : report.markedQuestions === 1
                  ? 'Deixou 1 questão marcada para revisar.'
                  : `Deixou ${report.markedQuestions} questões marcadas para revisar.`}
            </p>
          ) : null}
          <p className="text-sm text-muted-foreground">
            {questionCards
              ? 'O tempo é contado enquanto a questão aparece na tela. Ouvir a leitura ajuda a acompanhar o enunciado e não conta como pista de solução.'
              : ASSESSMENT_TIMING_NOTE}
          </p>
        </section>
      ) : null}
      {questionCards ? (
        <section aria-label="Questão por questão">
          <h4 className="mb-2 font-extrabold">Questão por questão</h4>
          {report.questions.map((q) => (
            <details key={q.number} className="border-border border-t py-1">
              <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold">
                {!q.theme.trim() || /^questão\s+\d+$/i.test(q.theme.trim())
                  ? `Questão ${q.number}`
                  : `${q.number}. ${q.theme}`}
                <span className="ml-2 inline-block text-xs text-muted-foreground">
                  {q.outcome === 'correct'
                    ? 'Acertou'
                    : q.outcome === 'blank'
                      ? 'Em branco'
                      : q.outcome === 'recorded'
                        ? 'Registrada'
                        : 'Para rever'}
                </span>
              </summary>
              <div className="space-y-2 pb-3 text-sm">
                {q.lesson !== null ? <p>Aula {two(q.lesson)}</p> : null}
                <p className="rounded-xl bg-muted p-3">
                  <strong className="block">Resposta</strong>
                  {q.answer
                    ? [q.answer.letter, q.answer.text].filter(Boolean).join(' · ')
                    : 'Ficou em branco.'}
                </p>
                {q.correctLetter ? (
                  <p>
                    <strong>Alternativa correta</strong> · {q.correctLetter}
                  </p>
                ) : null}
                {q.grade !== null ? <p>Nota · {q.grade}</p> : null}
                {q.errorKind ? <p>{ACTIVITY_ERROR_KIND_LABELS[q.errorKind]}</p> : null}
                {q.errorHint ? <p>{q.errorHint}</p> : null}
                {q.flagged && !arquiteto ? <p>Marcada para revisar.</p> : null}
                {processo ? (
                  <p>
                    {visionario
                      ? comoFez(q, metodos)
                      : q.checkMethod
                        ? metodos[q.checkMethod]
                        : q.flagged
                          ? 'Ficou de verificar.'
                          : null}
                    {!visionario && q.struckCorrect ? ' Riscou a alternativa correta.' : null}
                  </p>
                ) : null}
                {colunasDeTempo && q.activeSeconds !== null ? (
                  <p>Tempo na questão · {questionTime(q.activeSeconds)}</p>
                ) : null}
                {colunasDeTempo && q.readAloud !== null ? (
                  <p>Leituras em voz alta · {q.readAloud}</p>
                ) : null}
              </div>
            </details>
          ))}
        </section>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">Questão por questão</caption>
            <thead>
              <tr className="text-left text-muted-foreground">
                <th scope="col" className="p-2">
                  Nº
                </th>
                <th scope="col" className="p-2">
                  Tema
                </th>
                <th scope="col" className="p-2">
                  Resposta
                </th>
                <th scope="col" className="p-2">
                  <span aria-hidden="true">✓/✗</span>
                  <span className="sr-only">Resultado</span>
                </th>
                <th scope="col" className="p-2">
                  O erro indica
                </th>
                {processo ? (
                  <th scope="col" className="p-2">
                    {visionario ? 'Como fez' : 'Conferiu por'}
                  </th>
                ) : null}
                {colunasDeTempo ? (
                  <>
                    <th scope="col" className="p-2">
                      Tempo
                    </th>
                    <th scope="col" className="p-2">
                      Ouviu
                    </th>
                  </>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {report.questions.map((question) => (
                <tr key={question.number} className="border-t border-border align-top">
                  <th scope="row" className="p-2 text-left font-bold">
                    {question.number}
                  </th>
                  <td className="p-2">
                    {question.theme}
                    {question.lesson !== null ? (
                      <span className="text-xs text-muted-foreground">
                        {' '}
                        · aula {two(question.lesson)}
                      </span>
                    ) : null}
                    {question.flagged && !arquiteto ? (
                      <span className="text-muted-foreground"> · marcada para revisar</span>
                    ) : null}
                  </td>
                  <td className="p-2">
                    {question.answer
                      ? question.answer.letter
                        ? `${question.answer.letter} · ${question.answer.text}`
                        : question.answer.text
                      : 'em branco'}
                  </td>
                  <td className="p-2">
                    <Mark question={question} />
                  </td>
                  <td className="p-2 text-muted-foreground">
                    {question.errorKind ? (
                      <strong className="text-foreground">
                        {ACTIVITY_ERROR_KIND_LABELS[question.errorKind]}.{' '}
                      </strong>
                    ) : null}
                    {question.errorHint ?? ''}
                  </td>
                  {processo && visionario ? (
                    <td className="p-2 text-muted-foreground">{comoFez(question, metodos)}</td>
                  ) : processo ? (
                    <td className="p-2">
                      {question.checkMethod
                        ? metodos[question.checkMethod]
                        : question.flagged
                          ? 'ficou de verificar'
                          : ''}
                      {question.struckCorrect ? (
                        <span className="block text-xs text-muted-foreground">riscou a certa</span>
                      ) : null}
                    </td>
                  ) : null}
                  {colunasDeTempo ? (
                    <>
                      <td className="whitespace-nowrap p-2">
                        {question.activeSeconds === null ? (
                          <NotMeasured />
                        ) : (
                          questionTime(question.activeSeconds)
                        )}
                      </td>
                      <td className="whitespace-nowrap p-2">
                        <ReadAloud times={question.readAloud} />
                      </td>
                    </>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {explained.length ? (
        <section aria-label="Itens explicados" className="flex flex-col gap-2">
          <h5 className="font-semibold">Itens explicados</h5>
          {explained.some((entry) => entry.explained.gradable) && grading ? (
            <p className="text-sm">
              Leia a resposta, compare com um jeito de resolver e dê a nota: 10, 6, 2 ou 0. Dá para
              trocar depois.
            </p>
          ) : null}
          <ul className="flex flex-col gap-3">
            {explained.map((entry) => (
              <ExplainedAnswer
                key={entry.question.number}
                question={entry.question}
                explained={entry.explained}
                grading={grading}
              />
            ))}
          </ul>
        </section>
      ) : null}
      {report.practice.length || simulado ? (
        <section aria-label="O que fazer agora" className="flex flex-col gap-2">
          <h5 className="font-semibold">O que fazer agora</h5>
          {report.practice.length ? (
            <>
              <p className="text-sm">
                Os jogos das aulas das questões que ficaram erradas ou em branco, com uma ideia para
                fazer em casa.
                {simulado ? ' Depois de treinar esses jogos, vale fazer a outra prova.' : ''}
              </p>
              <ul className="flex flex-col gap-2">
                {report.practice.map((item) => (
                  <li
                    key={`${item.level ?? 'basico'}-${item.game ?? item.lesson}`}
                    className="text-sm"
                  >
                    <strong>
                      Jogo {two(item.game ?? item.lesson)}
                      {item.level ? ` do ${NIVEL_DO_JOGO[item.level]}` : ''} · {item.title}
                      {item.skill ? ` (${lowerFirst(item.skill)})` : ''}:
                    </strong>{' '}
                    {item.home}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm">
              {report.wrong + report.blank === 0
                ? `Nenhuma questão errada ou em branco.${simulado ? ' Para variar, vale fazer a outra prova.' : ''}`
                : 'As questões erradas ou em branco não estão ligadas a um jogo do curso.'}
            </p>
          )}
        </section>
      ) : null}
      {simulado ? (
        <p className="text-sm text-muted-foreground">{EXPLORADOR_SIMULADO_REPORT_NOTE}</p>
      ) : null}
    </div>
  )
}
