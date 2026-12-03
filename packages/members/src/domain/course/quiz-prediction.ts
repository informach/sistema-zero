import { gradeLearningQuiz, type QuizAnswers } from '@sistemazero/core/learning'
import { QuizBlockNotFoundError } from './course.errors'
import type { QuizBlock } from './lesson-block'

/** A single prediction is observation only; it never completes a quiz or records an attempt. */
export function gradeQuizPrediction(
  definition: QuizBlock,
  answers: QuizAnswers,
  questionId: string,
) {
  const question = definition.questions.find((item) => item.id === questionId)
  if (
    !question ||
    !definition.questions.some((item) => item.predictionScene) ||
    Object.keys(answers).length !== 1 ||
    !answers[questionId]?.length ||
    !answers[questionId]?.every((id) => question.choices.some((choice) => choice.id === id))
  )
    throw new QuizBlockNotFoundError()
  return { ...gradeLearningQuiz({ ...definition, questions: [question] }, answers), passed: false }
}
