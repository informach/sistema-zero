import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { parentDashboardFixture } from '../../core/tests/fixtures/parent-dashboard'
import {
  ChildrenBandGuides,
  ChildrenTrackCard,
} from '../src/components/familia/learn/children-band-cards'

const THEO = '22222222-2222-4222-8222-222222222222'
const SOFIA = '33333333-3333-4333-8333-333333333333'
const originalFetch = globalThis.fetch

afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

function serveStats() {
  globalThis.fetch = Object.assign(
    mock(async () =>
      Response.json({ children: [parentDashboardFixture(THEO), parentDashboardFixture(SOFIA)] }),
    ),
    { preconnect: originalFetch.preconnect },
  )
}

const family = [
  { id: THEO, name: 'Theo' },
  { id: SOFIA, name: 'Sofia' },
]

describe('os filhos nas telas do Aprender (U2)', () => {
  test('a trilha dos seus filhos: a da mesma área na faixa de cada um', async () => {
    serveStats()
    render(<ChildrenTrackCard family={family} areaSlug="criacao-de-jogos" />)
    expect(await screen.findByText('A trilha dos seus filhos')).toBeTruthy()
    expect(screen.getAllByText('Criação de Jogos · Explorador · 3 de 8')).toHaveLength(2)
  })

  test('outra área sem trilha dos filhos: o cartão não aparece', async () => {
    serveStats()
    const { container } = render(<ChildrenTrackCard family={family} areaSlug="matematica" />)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(container.textContent).toBe('')
  })

  test('os guias: o da faixa dos filhos (com os nomes) e o da faixa seguinte', async () => {
    serveStats()
    render(
      <ChildrenBandGuides
        family={family}
        guides={[
          { band: 'explorador', slug: 'guia-explorador', title: 'Guia Explorador' },
          { band: 'construtor', slug: 'guia-construtor', title: 'Guia Construtor' },
          { band: 'inventor', slug: 'guia-inventor', title: 'Guia Inventor' },
        ]}
      />,
    )
    expect(await screen.findByText('Guia da faixa Explorador')).toBeTruthy()
    expect(screen.getByText('7 e 8 anos · Theo e Sofia')).toBeTruthy()
    expect(screen.getByText('9 e 10 anos · a próxima faixa de Theo e Sofia')).toBeTruthy()
    expect(screen.queryByText('Guia da faixa Inventor') === null).toBe(true)
  })
})
