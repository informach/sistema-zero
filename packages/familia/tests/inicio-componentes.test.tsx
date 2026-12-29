import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { ComunidadeCard } from '../src/components/familia/home/comunidade-card'
import { MuralCard } from '../src/components/familia/home/mural-card'
import { PrecisaDeVoce } from '../src/components/familia/home/precisa-de-voce'
import { ProximosDias } from '../src/components/familia/home/proximos-dias'
import { FALHOU, lido } from '../src/lib/home-data'
import { nenhumaDecisao, temDecisoes } from '../src/lib/inicio'
import type { PendingDecision } from '../src/lib/pending-decisions'
import { THEO } from './fixtures/home-children'

/**
 * As peças do Início que mudam a variação (Mesa da família, lote 2): sem decisão, "Precisa de
 * você" não aparece e "Nos próximos dias" diz que nada espera; a leitura que falhou não vira
 * "nenhuma decisão".
 */
const mural: PendingDecision = {
  kind: 'mural',
  profileId: THEO,
  name: 'Theo',
  pedidoId: '88888888-aaaa-4888-8888-888888888888',
  titulo: 'Corrida no espaço',
}
const criancas = [{ id: THEO, band: 'explorador' as const, photoUrl: null }]

describe('Precisa de você', () => {
  test('sem decisões, não renderiza nada', () => {
    const { container } = render(<PrecisaDeVoce items={[]} criancas={criancas} />)
    expect(container.innerHTML).toBe('')
    expect(screen.queryByText('Precisa de você') === null).toBe(true)
  })

  test('com uma decisão, o bloco aparece com o pedido e o caminho', () => {
    render(<PrecisaDeVoce items={[mural]} criancas={criancas} />)
    expect(screen.getByRole('heading', { name: 'Precisa de você' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver o pedido' }).getAttribute('href')).toBe(
      `/minha-familia/crianca/${THEO}?pedido=88888888-aaaa-4888-8888-888888888888`,
    )
  })
})

describe('a variação pelas decisões', () => {
  test('leitura com itens, vazia e que falhou', () => {
    const com = { decisions: lido({ count: 1, items: [mural] }) }
    const sem = { decisions: lido({ count: 0, items: [] }) }
    const falhou = { decisions: FALHOU }
    expect([temDecisoes(com), nenhumaDecisao(com)]).toEqual([true, false])
    expect([temDecisoes(sem), nenhumaDecisao(sem)]).toEqual([false, true])
    // A leitura que falhou não mostra o bloco nem a linha verde.
    expect([temDecisoes(falhou), nenhumaDecisao(falhou)]).toEqual([false, false])
  })
})

describe('Nos próximos dias', () => {
  test('a linha verde só quando a leitura disse que não há decisão', () => {
    const { unmount } = render(<ProximosDias itens={[]} semDecisoes agendaFalhou={false} />)
    expect(screen.queryByText('Nenhuma decisão esperando por você.') !== null).toBe(true)
    unmount()
    render(<ProximosDias itens={[]} semDecisoes={false} agendaFalhou={false} />)
    expect(screen.queryByText('Nenhuma decisão esperando por você.') === null).toBe(true)
    expect(screen.queryByText('Nada marcado para os próximos 7 dias.') !== null).toBe(true)
  })

  test('a agenda que falhou diz isso, nunca "nada marcado"', () => {
    render(<ProximosDias itens={[]} semDecisoes={false} agendaFalhou />)
    expect(screen.queryByText('Não deu para ler a agenda agora.') !== null).toBe(true)
    expect(screen.queryByText('Nada marcado para os próximos 7 dias.') === null).toBe(true)
  })
})

test('os cartões de espaços fechados mantêm o caminho para conferir o acesso', () => {
  const now = new Date()
  render(
    <>
      <ComunidadeCard community={{ state: 'fechado' }} now={now} />
      <MuralCard mural={{ state: 'fechado' }} now={now} />
    </>,
  )
  expect(screen.getByText('Acesso fechado para esta conta')).toBeTruthy()
  expect(screen.getByText('Conversas incluídas na assinatura')).toBeTruthy()
  expect(screen.queryByText('Não deu para ler agora')).toBeNull()
  expect(screen.queryByText('Nada novo')).toBeNull()
  expect(screen.getByRole('link', { name: 'Conhecer a Comunidade' }).getAttribute('href')).toBe(
    '/comunidade',
  )
  expect(screen.getByRole('link', { name: 'Ver o Mural' }).getAttribute('href')).toBe(
    '/comunidade/mural',
  )
})
