import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import {
  ChildrenSchoolAccess,
  ChildrenSchoolAccessAfterRead,
  SchoolIfSomethingChanges,
  SchoolIfSomethingChangesAfterRead,
} from '../src/components/familia/school/children-school-access'
import type { ChildrenSchoolAccessView } from '../src/lib/child-school-seat'

/**
 * Lote D1 (F6 no Família): "De onde vem o acesso de cada filho" e "Se algo mudar" em Conta › Compras,
 * no happy-dom. A vaga é do perfil, não da conta: o selo "Escola" e a frase só no filho com a vaga
 * lida; o filho sem vaga e o que não deu para ler ficam sem a linha (nunca "sem escola"). As vagas da
 * família de cada filho continuam em "Acessos de <nome>", só para quem pode abrir essa página.
 */
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const LIA = '66666666-aaaa-4666-8666-666666666666'
const page = () => document.body.textContent ?? ''
const BOTH_SOURCES = 'As duas fontes somam'

const view: ChildrenSchoolAccessView = {
  children: [
    { id: THEO, name: 'Theo', school: true, seesFamilySeats: true },
    { id: SOFIA, name: 'Sofia', school: false, seesFamilySeats: true },
    // Acompanhada sem `organize_activities`: a vaga lida, sem o link das vagas da família.
    { id: LIA, name: 'Lia', school: true, seesFamilySeats: false },
  ],
  selfPaidPlan: true,
}

describe('De onde vem o acesso de cada filho', () => {
  test('o selo Escola só no filho com a vaga; o link das vagas só para quem pode abrir', () => {
    render(<ChildrenSchoolAccess view={view} />)
    expect(
      screen.getByRole('heading', { name: 'De onde vem o acesso de cada filho' }).tagName,
    ).toBe('H2')
    const cards = screen.getAllByRole('listitem')
    expect(cards.length).toBe(3)
    expect(cards[0]?.textContent).toContain('Escola')
    expect(cards[0]?.textContent).toContain(
      'A escola paga a vaga de Theo nas atividades da escola.',
    )
    // A Sofia (sem vaga) fica sem a linha e sem dizer "sem escola".
    expect(cards[1]?.textContent?.includes('A escola paga')).toBe(false)
    expect(cards[1]?.textContent?.includes('Escola')).toBe(false)
    expect(cards[1]?.textContent?.toLowerCase().includes('sem escola')).toBe(false)
    expect(
      screen.getByRole('link', { name: 'Ver as vagas da família de Sofia' }).getAttribute('href'),
    ).toBe(`/minha-familia/crianca/${SOFIA}/acessos`)
    // A Lia, acompanhada, tem a vaga lida e nenhum link para uma página que ela não abre.
    expect(cards[2]?.textContent).toContain('A escola paga a vaga de Lia nas atividades da escola.')
    expect(screen.queryByRole('link', { name: 'Ver as vagas da família de Lia' }) === null).toBe(
      true,
    )
  })

  test('"As duas fontes somam" não aparece: a vaga da família é de cada filho e não foi lida', () => {
    for (const selfPaidPlan of [true, false]) {
      const { unmount } = render(<ChildrenSchoolAccess view={{ ...view, selfPaidPlan }} />)
      expect(page()).toContain('A escola paga a vaga de Theo nas atividades da escola.')
      expect({ selfPaidPlan, both: page().includes(BOTH_SOURCES) }).toEqual({
        selfPaidPlan,
        both: false,
      })
      unmount()
    }
  })
})

describe('Se algo mudar, com a escola', () => {
  test('com o plano pago pela família, as três frases, com quem tem a vaga da escola', () => {
    render(<SchoolIfSomethingChanges view={view} />)
    expect(screen.getByRole('heading', { name: 'Se algo mudar' }).tagName).toBe('H2')
    expect(page()).toContain('Se a escola deixar de pagar, a sua assinatura continua igual.')
    expect(page()).toContain(
      'Se a assinatura terminar, Theo e Lia continuam com as atividades da escola na escola.',
    )
    expect(page()).toContain('A escola nunca cobra nada da família.')
  })

  test('sem o plano pago pela família, só que a escola nunca cobra', () => {
    render(<SchoolIfSomethingChanges view={{ ...view, selfPaidPlan: false }} />)
    expect(page()).toContain('A escola nunca cobra nada da família.')
    expect(page().includes('assinatura')).toBe(false)
  })
})

describe('as seções esperam a leitura dentro do Suspense da página', () => {
  test('com a leitura, as seções; sem filho com a vaga, nada', async () => {
    const { unmount } = render(
      <>
        {await ChildrenSchoolAccessAfterRead({ read: Promise.resolve(view) })}
        {await SchoolIfSomethingChangesAfterRead({ read: Promise.resolve(view) })}
      </>,
    )
    expect(page()).toContain('De onde vem o acesso de cada filho')
    expect(page()).toContain('Se algo mudar')
    unmount()
    expect(await ChildrenSchoolAccessAfterRead({ read: Promise.resolve(null) })).toBeNull()
    expect(await SchoolIfSomethingChangesAfterRead({ read: Promise.resolve(null) })).toBeNull()
  })
})
