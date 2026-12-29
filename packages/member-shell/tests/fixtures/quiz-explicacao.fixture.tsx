import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { LessonPlayerContextValue } from '../../src/components/lesson-player-context'

GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { LessonPlayerProvider } = await import('../../src/components/lesson-player-context')
const { QuizBlockView } = await import('../../src/components/quiz-block')

const content = {
  kind: 'quiz' as const,
  passingScore: 100,
  questions: [
    {
      id: 'q',
      prompt: 'Qual critério decidiu a sua escolha?',
      choices: [
        { id: 'casos', label: 'A solução que passa nos três casos de teste' },
        { id: 'menor', label: 'A solução que deixa o código menor' },
      ],
    },
  ],
}

async function responder(band: LessonPlayerContextValue['creatorBand']) {
  const originalFetch = globalThis.fetch
  const bodies: Record<string, unknown>[] = []
  globalThis.fetch = Object.assign(
    async (_input: RequestInfo | URL, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init?.body)))
      return Response.json({
        score: 100,
        passed: true,
        passingScore: 100,
        attemptsCount: 1,
        retryAvailableAt: null,
        questions: [{ questionId: 'q', correct: true, correctChoiceIds: ['casos'] }],
      })
    },
    { preconnect: originalFetch.preconnect },
  )
  const player: LessonPlayerContextValue = {
    lessonId: 'lesson',
    courseSlug: 'course',
    viewerWatermark: null,
    viewerId: `child-${band}`,
    initialPositionSeconds: null,
    creatorBand: band,
  }
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  await act(async () =>
    root.render(
      <LessonPlayerProvider value={player}>
        <QuizBlockView blockId="block" blockRevision="r1" content={content} quizState={null} />
      </LessonPlayerProvider>,
    ),
  )
  const campo = host.querySelector('textarea')
  try {
    await act(async () => {
      const radio = host.querySelector<HTMLInputElement>('input[value="casos"]')
      radio?.click()
    })
    if (campo) {
      await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set
        setter?.call(campo, '  O pulo por tempo passou no teto baixo.  ')
        campo.dispatchEvent(new Event('input', { bubbles: true }))
      })
    }
    await act(async () => {
      const botao = [...host.querySelectorAll('button')].find(
        (item) => item.textContent === 'Responder',
      )
      if (!botao) throw new Error('missing submit button')
      botao.click()
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
    return { temCampo: campo !== null, body: bodies[0] }
  } finally {
    await act(async () => root.unmount())
    host.remove()
    globalThis.fetch = originalFetch
  }
}

test('no Arquiteto a explicação vai aparada com a tentativa; nas outras faixas o campo não existe', async () => {
  const arquiteto = await responder('arquiteto')
  expect(arquiteto.temCampo).toBe(true)
  expect(arquiteto.body?.explanation).toBe('O pulo por tempo passou no teto baixo.')
  expect(arquiteto.body?.answers).toEqual({ q: ['casos'] })
  const inventor = await responder('inventor')
  expect(inventor.temCampo).toBe(false)
  expect(inventor.body && 'explanation' in inventor.body).toBe(false)
})
