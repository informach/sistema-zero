import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import {
  ChildrenSchoolAccess,
  SchoolIfSomethingChanges,
} from '../src/components/familia/school/children-school-access'

/**
 * Lote D1 (F6 no Família): "De onde vem o acesso de cada filho" e "Se algo mudar" em Conta › Compras,
 * no happy-dom. A vaga é do perfil, não da conta: o selo "Escola" e a frase só no filho com a vaga
 * lida; o filho sem vaga e o que não deu para ler ficam sem a linha (nunca "sem escola"). As vagas da
 * família de cada filho continuam em "Acessos de <nome>".
 */
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const LIA = '66666666-aaaa-4666-8666-666666666666'
const page = () => document.body.textContent ?? ''

describe('De onde vem o acesso de cada filho', () => {
  test('o selo Escola só no filho com a vaga; as duas fontes somam com o plano ativo', () => {
    render(
      <ChildrenSchoolAccess
        view={{
          children: [
            { id: THEO, name: 'Theo', school: true },
            { id: SOFIA, name: 'Sofia', school: false },
            { id: LIA, name: 'Lia' },
          ],
          familyPlan: 'active',
        }}
      />,
    )
    expect(
      screen.getByRole('heading', { name: 'De onde vem o acesso de cada filho' }).tagName,
    ).toBe('H2')
    const cards = screen.getAllByRole('listitem')
    expect(cards.length).toBe(3)
    expect(cards[0]?.textContent).toContain('Escola')
    expect(cards[0]?.textContent).toContain(
      'A escola paga a vaga de Theo nas atividades da escola.',
    )
    // A Sofia (sem vaga) e a Lia (sem leitura) ficam sem a linha e sem dizer "sem escola".
    for (const card of [cards[1], cards[2]]) {
      expect(card?.textContent?.includes('A escola paga')).toBe(false)
      expect(card?.textContent?.includes('Escola')).toBe(false)
      expect(card?.textContent?.toLowerCase().includes('sem escola')).toBe(false)
    }
    expect(
      screen.getByRole('link', { name: 'Ver as vagas da família de Lia' }).getAttribute('href'),
    ).toBe(`/minha-familia/crianca/${LIA}/acessos`)
    expect(page()).toContain(
      'As duas fontes somam, sem cobrar duas vezes nem duplicar o que o filho fez.',
    )
  })

  test('sem assinatura, ou sem leitura do plano, a escola aparece e as fontes não somam', () => {
    for (const familyPlan of ['none', 'unknown'] as const) {
      const { unmount } = render(
        <ChildrenSchoolAccess
          view={{ children: [{ id: THEO, name: 'Bruno', school: true }], familyPlan }}
        />,
      )
      expect(page()).toContain('A escola paga a vaga de Bruno nas atividades da escola.')
      expect({ familyPlan, both: page().includes('As duas fontes somam') }).toEqual({
        familyPlan,
        both: false,
      })
      unmount()
    }
  })
})

describe('Se algo mudar, com a escola', () => {
  test('com a assinatura ativa, as três frases', () => {
    render(<SchoolIfSomethingChanges familyPlan="active" />)
    expect(screen.getByRole('heading', { name: 'Se algo mudar' }).tagName).toBe('H2')
    expect(page()).toContain('Se a escola deixar de pagar, a sua assinatura continua igual.')
    expect(page()).toContain(
      'Se a assinatura terminar, os filhos continuam com as atividades da escola na escola.',
    )
    expect(page()).toContain('A escola nunca cobra nada da família.')
  })

  test('sem assinatura, ou sem leitura do plano, só que a escola nunca cobra', () => {
    for (const familyPlan of ['none', 'unknown'] as const) {
      const { unmount } = render(<SchoolIfSomethingChanges familyPlan={familyPlan} />)
      expect(page()).toContain('A escola nunca cobra nada da família.')
      expect({ familyPlan, assinatura: page().includes('assinatura') }).toEqual({
        familyPlan,
        assinatura: false,
      })
      unmount()
    }
  })
})
