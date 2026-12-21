import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'

export function ComputingAssessmentReview({ view }: { view: ActivityPlayerView }) {
  if (view.attempt.state !== 'completed' || view.content.assessmentSubject !== 'computacao')
    return null
  const review = view.assessmentReview
  if (!review?.length) return null

  const answers = new Map(view.interactions?.map(({ stepId, state }) => [stepId, state]))
  const steps = new Map(view.content.steps.map((step) => [step.id, step]))
  const questions = review.flatMap((item) => {
    const step = steps.get(item.stepId)
    const interaction = step?.workspace.kind === 'interactive' ? step.workspace.interaction : null
    if (!step || interaction?.kind !== 'choice' || !item.answerId) return []
    const correct = interaction.config.choices.find(({ id }) => id === item.answerId)
    if (!correct) return []
    const state = answers.get(item.stepId)
    const choiceId = state?.kind === 'choice' ? state.choiceId : null
    const answer = interaction.config.choices.find(({ id }) => id === choiceId)
    return [
      {
        id: step.id,
        title: step.title,
        prompt: interaction.prompt,
        correct: correct.label,
        explanation: item.explanation,
        answer: answer && choiceId !== 'blank' ? answer.label : null,
        passed: choiceId === item.answerId,
      },
    ]
  })
  if (questions.length !== view.content.steps.length) return null

  return (
    <section
      aria-labelledby="resultado-computacao"
      className="space-y-3 rounded-3xl border border-border p-4"
    >
      <h2 id="resultado-computacao" className="text-lg font-semibold">
        Resultado do simulado
      </h2>
      <p>
        Acertou {questions.filter(({ passed }) => passed).length} de {questions.length} questões.
      </p>
      {questions.map((question) => (
        <details key={question.id} className="rounded-xl border border-border p-3">
          <summary className="cursor-pointer">
            {question.title} ·{' '}
            {question.passed ? 'Acertou' : question.answer ? 'Para rever' : 'Em branco'}
          </summary>
          <div className="mt-2 space-y-1">
            <p>{question.prompt}</p>
            {question.answer ? <p>Sua resposta: {question.answer}</p> : null}
            <p>Resposta certa: {question.correct}</p>
            <p>{question.explanation}</p>
          </div>
        </details>
      ))}
    </section>
  )
}
