import { afterEach, expect, test } from 'bun:test'
import { render, screen, waitFor, within } from '@testing-library/react'
import { ChildWeekSection } from '../src/components/familia/home/child-week'

const profile = { id: '44444444-aaaa-4444-8444-444444444444', name: 'Theo', photoUrl: null }
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

function reads(controls: Response) {
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const path = String(input)
      if (path.endsWith('/usage'))
        return Response.json({
          usage: { todaySeconds: 1500, weekSeconds: 0, activeDays: 0, days: [] },
        })
      if (path.endsWith('/controls')) return controls
      return new Response(null, { status: 503 })
    },
    { preconnect: originalFetch.preconnect },
  )
}

test('leituras indisponíveis não viram ausência de prática nem ausência de limite', async () => {
  reads(new Response(null, { status: 503 }))
  render(<ChildWeekSection profiles={[profile]} />)
  const card = within(screen.getByRole('region', { name: 'A semana de Theo' }))
  await waitFor(() => expect(card.queryByText('Lendo a semana…') === null).toBe(true))
  expect(card.queryByText('Theo ainda não praticou nesta semana.') === null).toBe(true)
  expect(card.queryByText('Nenhuma habilidade marcada nesta semana.') === null).toBe(true)
  expect(card.queryByText('Sem limite por dia.') === null).toBe(true)
  expect(card.getByText('25 min')).toBeTruthy()
  expect(card.getByText('Limite indisponível agora.')).toBeTruthy()
})

test('ausência de limite só é mostrada após resposta explícita dos controles', async () => {
  reads(Response.json({ controls: { dailyLimitMinutes: null } }))
  render(<ChildWeekSection profiles={[profile]} />)
  await waitFor(() => expect(screen.getByText('Sem limite por dia.')).toBeTruthy())
  expect(screen.queryByText('Limite indisponível agora.') === null).toBe(true)
})

test('resposta sem controles não é autorização para dizer que não existe limite', async () => {
  reads(Response.json({}))
  render(<ChildWeekSection profiles={[profile]} />)
  await waitFor(() => expect(screen.getByText('25 min')).toBeTruthy())
  expect(screen.queryByText('Sem limite por dia.') === null).toBe(true)
  expect(screen.getByText('Limite indisponível agora.')).toBeTruthy()
})
