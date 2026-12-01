import { expect, test } from 'bun:test'
import { type LessonRequirement, lessonCompletionRequirements } from '@sistemazero/core/learning'
import { kidsLessonCompletionMessage } from '../src/lib/lesson-completion-message'

type Bloco = { id: string; kind: string; content: Record<string, unknown> } & Record<
  string,
  unknown
>

const block = (kind: string, extra: Record<string, unknown> = {}): Bloco => ({
  id: `bloco-${kind}`,
  kind,
  content: { kind },
  ...extra,
})

const message = (blocks: Bloco[], completed = false) =>
  kidsLessonCompletionMessage(lessonCompletionRequirements({ blocks } as never), {
    completed,
    nextLessonLocked: false,
  })

test('bloco de Molda sem envio: o rodapé pede o modelo 3D (antes ficava vazio e dava 409)', () => {
  expect(message([block('molda', { moldaState: null })])).toBe(
    'Envie o seu modelo 3D para concluir a aula',
  )
})

test('bloco de Molda enviado ou de experimentação não pede nada', () => {
  expect(message([block('molda', { moldaState: { submitted: true } })])).toBeNull()
  expect(
    message([{ ...block('molda'), content: { kind: 'molda', purpose: 'experiment' } }]),
  ).toBeNull()
})

test('Pinta e Estúdio seguem com o recado deles; aula concluída não tem recado', () => {
  expect(message([block('pinta')])).toBe('Envie o seu desenho para concluir a aula')
  expect(message([block('studio')])).toBe('Envie o seu projeto para concluir a aula')
  expect(message([block('molda')], true)).toBeNull()
})

test('aula em breve explica o cadeado das próximas', () => {
  const comingSoon: LessonRequirement = {
    blockId: 'aula',
    sectionId: null,
    title: 'Em breve',
    complete: false,
    action: 'Espere',
    reason: 'LESSON_COMING_SOON',
  }
  expect(
    kidsLessonCompletionMessage([comingSoon], { completed: false, nextLessonLocked: true }),
  ).toBe(
    'Essa aula ainda está sendo preparada. Quando ela ficar pronta, você termina e as próximas abrem',
  )
})
