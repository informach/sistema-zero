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

const outraAula = '33333333-3333-4333-8333-333333333333'
const desenho = (lessonId: string, updatedAt: string) => ({
  lessonId,
  lessonTitle: lessonId === aula ? 'O gato e a estrela' : 'A ponte',
  courseTitle: 'Explorador de Jogos',
  kind: 'reflexao',
  url: `https://r2.example/${lessonId}.png?assinado=1`,
  width: 640,
  height: 400,
  updatedAt,
})

test('o desenho da reflexão aparece com o texto da mesma aula, ou sozinho', async () => {
  const pedidos: string[] = []
  install(async (url) => {
    pedidos.push(url)
    if (url.endsWith('/lesson-drawings'))
      return Response.json({
        profileId: crianca,
        drawings: [
          desenho(outraAula, '2026-12-11T12:00:00.000Z'),
          desenho(aula, '2026-12-11T09:00:00.000Z'),
        ],
      })
    return Response.json({
      profileId: crianca,
      notes: [
        {
          lessonId: aula,
          lessonTitle: 'O gato e a estrela',
          courseTitle: 'Explorador de Jogos',
          sectionTitle: null,
          kind: 'reflexao',
          text: 'Troquei o 3 por 5.',
          spoken: false,
          updatedAt: '2026-12-11T10:00:00.000Z',
        },
      ],
    })
  })
  render(<GuardianLessonNotesCard profileId={crianca} />)
  expect(await screen.findByText('“Troquei o 3 por 5.”')).toBeTruthy()
  const comTexto = screen.getByRole('img', { name: 'Desenho da criança · O gato e a estrela' })
  expect(comTexto.getAttribute('src')).toBe(`https://r2.example/${aula}.png?assinado=1`)
  expect(comTexto.closest('li')?.textContent).toContain('Troquei o 3 por 5.')
  const sozinho = screen.getByRole('img', { name: 'Desenho da criança · A ponte' })
  expect(sozinho.closest('li')?.textContent).toContain('O que mudou · A ponte')
  // O mais recente primeiro: o desenho sozinho (12h) antes da reflexão com texto (10h).
  const linhas = [...document.querySelectorAll('li')].map((li) => li.textContent ?? '')
  expect(linhas[0]).toContain('A ponte')
  expect(pedidos.sort()).toEqual([
    `/api/familia/children/${crianca}/lesson-drawings`,
    `/api/familia/children/${crianca}/lesson-notes`,
  ])
})

test('sem a leitura dos desenhos, o cartão mostra os textos como antes', async () => {
  install(async (url) =>
    url.endsWith('/lesson-drawings')
      ? new Response(null, { status: 503 })
      : Response.json({
          profileId: crianca,
          notes: [
            {
              lessonId: aula,
              lessonTitle: 'O gato e a estrela',
              courseTitle: 'Explorador de Jogos',
              sectionTitle: null,
              kind: 'reflexao',
              text: 'Mudei a cor.',
              spoken: false,
              updatedAt: '2026-12-11T10:00:00.000Z',
            },
          ],
        }),
  )
  render(<GuardianLessonNotesCard profileId={crianca} />)
  expect(await screen.findByText('“Mudei a cor.”')).toBeTruthy()
  expect(screen.queryByRole('img') === null).toBe(true)
})
