import type { ActivityAssessmentReport } from '@sistemazero/core/activity-learning'

const JOGOS = [49, 41, 37, 45, 50, 38, 42, 46]
const pergunta = (n: number): ActivityAssessmentReport['questions'][number] => {
  const outcome = n % 4 === 0 ? 'wrong' : n % 7 === 0 ? 'blank' : 'correct'
  return {
    number: n,
    theme: `Tema ${n}`,
    lesson: JOGOS[n % JOGOS.length] ?? 41,
    outcome,
    answer: outcome === 'blank' ? null : { letter: 'A', text: 'R$ 20,00' },
    correctLetter: 'C',
    errorHint: outcome === 'wrong' ? 'Dividiu onde era para multiplicar.' : null,
    points: null,
    activeSeconds: null,
    readAloud: null,
    flagged: false,
    checked: null,
    clockShown: null,
    grade: null,
    checkMethod: n % 3 === 0 ? 'back' : null,
    errorKind: outcome === 'wrong' ? 'relation' : null,
    estimateInBand: n % 2 ? true : null,
    consulted: n === 1 ? true : null,
    calculator: n % 3 === 1 ? true : null,
    skipReason: null,
    explained: null,
  }
}
const questions = Array.from({ length: 15 }, (_, i) => pergunta(i + 1))
const quantas = (outcome: string) => questions.filter((q) => q.outcome === outcome).length

/** O resultado de uma prova do Realizador, para ver a página do resumo na prévia. */
export const RESUMO_DE_EXEMPLO: ActivityAssessmentReport = {
  format: 'assessment',
  total: questions.length,
  correct: quantas('correct'),
  wrong: quantas('wrong'),
  blank: quantas('blank'),
  recorded: 0,
  durationSeconds: 2700,
  canguru: null,
  questions,
  practice: [],
  sections: [1, 2, 3].map((number) => ({
    number,
    from: number * 5 - 4,
    to: number * 5,
    activeSeconds: 600 + number * 60,
  })),
  readQuestions: null,
  readAloudTotal: null,
  markedQuestions: null,
  markedCorrect: null,
  checkedQuestions: null,
  checkedCorrect: null,
  clockShownQuestions: null,
  errorKinds: [{ kind: 'relation', questions: quantas('wrong') }],
  plan: { strategy: 'two_passes', goalMinutes: 0, calculator: null },
  checkMethods: [{ method: 'back', questions: 5, correct: 4 }],
  estimates: { questions: 8, inBand: 8 },
  consultedQuestions: 1,
  calculatorQuestions: 5,
  skipReasons: null,
  obmep: null,
}
