import { afterEach, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { GuardianInvestigationsCard } from '../src/app/(app)/minha-familia/_components/guardian-investigations-card'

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

test('mostra os testes do diário: o caso, a hipótese com o rótulo e o resultado', async () => {
  const pedidos: string[] = []
  install(async (url) => {
    pedidos.push(url)
    return Response.json({
      profileId: crianca,
      investigations: [
        {
          lessonId: aula,
          lessonTitle: 'Drones em patrulha',
          courseTitle: 'Estação Órbita',
          sectionTitle: 'Teste a batida',
          caso: 'Drone com velocidade 6',
          hipotese: 'Com 6 ele pula a parede',
          rotulo: 'vou-verificar',
          resultado: 'Os 2 casos bateram.',
          estado: 'confirmada',
          updatedAt: '2026-12-11T10:00:00.000Z',
        },
      ],
    })
  })
  render(<GuardianInvestigationsCard profileId={crianca} />)
  expect(await screen.findByText('Vou verificar: “Com 6 ele pula a parede”')).toBeTruthy()
  expect(screen.getByText('Drones em patrulha · Teste a batida')).toBeTruthy()
  expect(screen.getByText(/A hipótese se confirmou · Os 2 casos bateram/)).toBeTruthy()
  expect(pedidos[0]).toBe(`/api/familia/children/${crianca}/investigations`)
})

test('sem testes, ou fora do ar, o cartão não aparece', async () => {
  install(async () => Response.json({ profileId: crianca, investigations: [] }))
  const vazio = render(<GuardianInvestigationsCard profileId={crianca} />)
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(vazio.container.textContent).toBe('')
  vazio.unmount()
  install(async () => new Response(null, { status: 503 }))
  const fora = render(<GuardianInvestigationsCard profileId={crianca} />)
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(fora.container.textContent).toBe('')
})
