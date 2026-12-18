import {
  type ActivityAssessmentQuestion,
  type ActivityAssessmentReport,
  ASSESSMENT_TIMING_NOTE,
  CANGURU_SCORING,
  EXPLORADOR_SIMULADO_REPORT_NOTE,
} from '@sistemazero/core/activity-learning'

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
  if (question.outcome === 'recorded') return <span>registrada</span>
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
 * O relatório do simulado para o adulto (só na área do responsável): os números, o tempo por
 * trecho e as leituras pedidas (quando o aparelho mediu), a tabela por questão, o que fazer agora
 * (os jogos das aulas das erradas e das em branco, com a ideia para casa) e a nota da prova. O
 * servidor só manda isto para a avaliação encerrada.
 */
export function ActivityAssessmentReportView({ report }: { report: ActivityAssessmentReport }) {
  const simulado = report.format === 'explorador_simulado'
  // Prova feita antes da medição: sem o quadro do tempo nem as colunas (seriam só traços).
  const measured =
    report.readQuestions !== null ||
    report.questions.some((question) => question.activeSeconds !== null)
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
              Começa com {CANGURU_SCORING.base} pontos. A questão certa soma os pontos dela (3, 4 ou
              5), cada erro tira um quarto desses pontos e a questão em branco não soma nem tira.
            </dd>
          </div>
        ) : null}
      </dl>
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
              </span>
            ))}
          </p>
          {report.readQuestions !== null ? (
            <p className="text-sm">
              Pediu a leitura em {report.readQuestions} das {report.total}.
            </p>
          ) : null}
          {report.markedQuestions !== null ? (
            <p className="text-sm">
              {report.markedQuestions === 0
                ? 'Não deixou nenhuma questão marcada para revisar.'
                : report.markedQuestions === 1
                  ? 'Deixou 1 questão marcada para revisar.'
                  : `Deixou ${report.markedQuestions} questões marcadas para revisar.`}
            </p>
          ) : null}
          <p className="text-sm text-muted-foreground">{ASSESSMENT_TIMING_NOTE}</p>
        </section>
      ) : null}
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
              {measured ? (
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
                  {question.flagged ? (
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
                <td className="p-2 text-muted-foreground">{question.errorHint ?? ''}</td>
                {measured ? (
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
                  <li key={item.lesson} className="text-sm">
                    <strong>
                      Jogo {two(item.lesson)} · {item.title}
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
