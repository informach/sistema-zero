import { afterEach, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { GuardianLessonNotesCard } from '../src/app/(app)/minha-familia/_components/guardian-lesson-notes-card'

const originalFetch = globalThis.fetch
const crianca = '11111111-1111-4111-8111-111111111111'
const aula = '22222222-2222-4222-8222-222222222222'
function install(handler: (url: string) => Promise<Response>) {
  globalThis.fetch = Object.assign((input: RequestInfo | URL) => handler(String(input)), {
    preconnect: originalFetch.preconnect,
  })
}
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

test('mostra o que a criança contou, com o tipo, a aula, a parte e se foi falado', async () => {
  const pedidos: string[] = []
  install(async (url) => {
    pedidos.push(url)
    return Response.json({
      profileId: crianca,
      notes: [
        {
          lessonId: aula,
          lessonTitle: 'Duas condições',
          courseTitle: 'A chave e a porta',
          sectionTitle: 'Teste os casos',
          kind: 'previsao',
          text: 'A porta continua fechada.',
          spoken: true,
          updatedAt: '2026-12-11T10:00:00.000Z',
        },
      ],
    })
  })
  render(<GuardianLessonNotesCard profileId={crianca} />)
  expect(await screen.findByText('“A porta continua fechada.”')).toBeTruthy()
  expect(screen.getByText(/O que esperava · Duas condições · Teste os casos/)).toBeTruthy()
  expect(screen.getByText(/falado/)).toBeTruthy()
  expect(pedidos[0]).toBe(`/api/familia/children/${crianca}/lesson-notes`)
})

test('sem registros o cartão não aparece; fora do ar, o recado de indisponível', async () => {
  install(async () => Response.json({ profileId: crianca, notes: [] }))
  const vazio = render(<GuardianLessonNotesCard profileId={crianca} />)
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(vazio.container.innerHTML).toBe('')
  cleanup()
  install(async () => new Response(null, { status: 503 }))
  render(<GuardianLessonNotesCard profileId={crianca} />)
  expect(await screen.findByText(/Não foi possível mostrar agora/)).toBeTruthy()
})
