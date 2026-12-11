import { expect, test } from 'bun:test'
import {
  LessonInvestigationInputSchema,
  RecentLessonInvestigationsSchema,
} from '../src/learning/lesson-learner-investigations'
import {
  LESSON_LEARNER_NOTE_KINDS,
  LessonLearnerNoteInputSchema,
} from '../src/learning/lesson-learner-notes'

test('o "aprendi" do Inventor em três partes é da aula toda', () => {
  expect(LESSON_LEARNER_NOTE_KINDS).toContain('aprendi_suponho')
  expect(
    LessonLearnerNoteInputSchema.safeParse({ kind: 'aprendi_sei', text: 'Repetir com o laço' })
      .success,
  ).toBe(true)
  expect(
    LessonLearnerNoteInputSchema.safeParse({
      kind: 'aprendi_verificar',
      sectionId: '00000000-0000-4000-8000-000000000001',
      text: 'x',
    }).success,
  ).toBe(false)
})

test('o teste do diário exige a hipótese e só aceita os rótulos e estados do Inventor', () => {
  const base = {
    caso: 'Drone com velocidade 6',
    esperava: 'Parar na parede',
    hipotese: 'Com 6 ele pula a parede',
    rotulo: 'vou-verificar',
    mudanca: 'Conferi antes de andar',
    resultado: '',
    estado: 'aberta',
  }
  const ok = LessonInvestigationInputSchema.parse(base)
  expect(ok.sectionId).toBe(null)
  expect(ok.spoken).toBe(false)
  expect(LessonInvestigationInputSchema.safeParse({ ...base, hipotese: '  ' }).success).toBe(false)
  expect(LessonInvestigationInputSchema.safeParse({ ...base, rotulo: 'acho' }).success).toBe(false)
  expect(LessonInvestigationInputSchema.safeParse({ ...base, estado: 'feito' }).success).toBe(false)
  expect(LessonInvestigationInputSchema.safeParse({ ...base, caso: 'x'.repeat(281) }).success).toBe(
    false,
  )
  expect(
    RecentLessonInvestigationsSchema.safeParse({
      investigations: [],
      totals: { testes: 0, confirmadas: 0 },
    }).success,
  ).toBe(true)
})
