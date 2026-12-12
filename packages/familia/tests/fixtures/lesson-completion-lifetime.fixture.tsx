import { afterEach, expect, mock, test } from 'bun:test'
import { LearningDocumentProvider } from '@sistemazero/member-shell/components/learning-document-provider'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createElement, type ReactNode, StrictMode } from 'react'
import {
  course,
  lesson as originalLesson,
} from '../../../member-shell/tests/browser/lesson-parity-data'

const errors: string[] = []
const rewards: unknown[] = []
const calls: Array<ReturnType<typeof Promise.withResolvers<unknown>>> = []
mock.module('@sistemazero/member-shell/components/lesson-ui/blocks', () => ({
  CreatorLessonBlocks: () => null,
}))
mock.module('@sistemazero/member-shell/components/lesson-ui/celebration', () => ({
  LessonCelebration: () => createElement('p', null, 'Concluída'),
}))
mock.module('next/navigation', () => ({
  useRouter: () => ({ refresh() {} }),
  usePathname: () => `/cursos/${course.slug}/aulas/${originalLesson.id}`,
}))
mock.module('sonner', () => ({ toast: { error: (message: string) => errors.push(message) } }))
mock.module('@/components/community/gamification-provider', () => ({
  useAdultGamification: () => ({ reward: (value: unknown) => rewards.push(value) }),
}))
mock.module('@/components/community/lesson-outline-content', () => ({
  LessonOutlineContent: () => null,
}))
mock.module('@sistemazero/member-shell/components/lesson-resume', () => ({
  LessonResume: ({ lesson, children }: { lesson: unknown; children(value: unknown): ReactNode }) =>
    children(lesson),
}))
mock.module('@sistemazero/member-shell/components/lesson-sections', () => ({
  useLessonLearning: () => ({ progress: undefined, onProgress() {} }),
  LessonSections: ({ completionAction }: { completionAction: ReactNode }) =>
    createElement('div', null, completionAction),
}))
mock.module('@/lib/api', () => ({
  apiSend: () => {
    const call = Promise.withResolvers<unknown>()
    calls.push(call)
    return call.promise
  },
}))
const { LessonPlayer } = await import(
  '../../src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client'
)
const lesson = {
  ...originalLesson,
  blocks: [],
  sections: [],
  learningProgress: undefined,
  completed: false,
}
const original = {
  course,
  lesson,
  nextLessonHref: null,
  viewerWatermark: null,
  viewerId: '11111111-1111-4111-8111-111111111111',
  viewerSessionId: '22222222-2222-4222-8222-222222222222',
  lessonDraftsEnabled: true,
  creationSharingEnabled: false,
  viewer: {
    firstName: 'Pessoa',
    lastName: 'Sintética',
    email: 'synthetic@example.invalid',
    avatarUrl: null,
  },
  shareUrl: null,
}
afterEach(() => {
  cleanup()
  calls.length = 0
  errors.length = 0
  rewards.length = 0
})

function player(props: typeof original, profileId: string | null) {
  return (
    <StrictMode>
      <LearningDocumentProvider
        scope={{ accountId: props.viewerId, sessionId: props.viewerSessionId, profileId }}
      >
        <LessonPlayer {...props} />
      </LearningDocumentProvider>
    </StrictMode>
  )
}

test.each([
  'new-account',
  'new-SID',
  'new-profile',
  'unmount',
])('late failure stays with its original lesson lifetime: %s', async (change) => {
  const profileId = change === 'new-profile' ? '55555555-5555-4555-8555-555555555555' : null
  const view = render(player(original, profileId))
  fireEvent.click(await screen.findByRole('button', { name: 'Concluir aula' }))
  await waitFor(() => expect(calls.length).toBe(1))
  if (change === 'unmount') view.unmount()
  else
    view.rerender(
      player(
        {
          ...original,
          viewerId:
            change === 'new-account' ? '33333333-3333-4333-8333-333333333333' : original.viewerId,
          viewerSessionId:
            change === 'new-profile'
              ? original.viewerSessionId
              : '44444444-4444-4444-8444-444444444444',
        },
        change === 'new-profile' ? '66666666-6666-4666-8666-666666666666' : profileId,
      ),
    )
  await act(async () => {
    calls[0]!.reject(new Error('Erro do documento antigo'))
    await Promise.resolve()
  })
  expect(errors).toEqual([])
  expect(rewards).toEqual([])
  if (change !== 'unmount') {
    fireEvent.click(await screen.findByRole('button', { name: 'Concluir aula' }))
    await waitFor(() => expect(calls.length).toBe(2))
    await act(async () => {
      calls[1]!.reject(new Error('Erro da aula atual'))
      await Promise.resolve()
    })
    expect(errors).toEqual(['Erro da aula atual'])
  }
})
