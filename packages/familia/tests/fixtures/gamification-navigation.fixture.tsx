import { afterEach, expect, test } from 'bun:test'
import type { GamificationMeView } from '@sistemazero/member-shell/lib/types'
import { act, render } from '@testing-library/react'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import {
  AdultGamificationProvider,
  useAdultGamification,
} from '../../src/components/community/gamification-provider'

const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})
function Score() {
  const state = useAdultGamification()
  return (
    <button type="button" onClick={() => state?.reward(null)}>
      {state?.progress?.xp}
    </button>
  )
}
const initial = { xp: 10 } as GamificationMeView
const view = (path: string, snapshot: GamificationMeView | null) => (
  <PathnameContext.Provider value={path}>
    <AdultGamificationProvider initial={snapshot}>
      <Score />
    </AdultGamificationProvider>
  </PathnameContext.Provider>
)
test('reusa o progresso do servidor na primeira tela, atualiza ao navegar e após prêmio', async () => {
  let calls = 0
  globalThis.fetch = Object.assign(async () => Response.json({ xp: 10 + ++calls }), {
    preconnect: originalFetch.preconnect,
  })
  const ui = render(view('/', initial))
  expect(calls).toBe(0)
  expect(ui.container.textContent).toBe('10')
  await act(async () => ui.rerender(view('/progresso', initial)))
  expect(calls).toBe(1)
  expect(ui.container.textContent).toBe('11')
  await act(async () => ui.getByRole('button').click())
  expect(ui.container.textContent).toBe('12')
})
test('sem progresso na renderização do servidor, consulta na abertura', async () => {
  globalThis.fetch = Object.assign(async () => Response.json({ xp: 42 }), {
    preconnect: originalFetch.preconnect,
  })
  const ui = render(view('/', null))
  await ui.findByText('42')
})
