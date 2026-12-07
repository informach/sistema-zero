import { afterEach, describe, expect, test } from 'bun:test'
import { CLUBE_OFF_BY_PARENT_MESSAGE } from '@sistemazero/core/parent-controls'
import { cleanup, render, screen } from '@testing-library/react'
import { KidsClubeOffByParent } from '../src/components/kids/kids-clube-off'

/**
 * A chave dos pais do Clube (Famílias e Escolas, lote 17, regra adotada 71; seções 7 e 13.6 do
 * contrato `docs/familias-e-escolas/contratos/lote-17-mural.md`): a tela neutra da criança. A
 * chave na aba Limites mudou com a área dos pais para o Família (`packages/familia/tests/clube-parent-off.test.tsx`).
 */

afterEach(() => {
  cleanup()
})

describe('o Clube desligado pelos pais: a tela da criança', () => {
  test('a frase do core, o motivo da família e nenhuma compra', () => {
    render(<KidsClubeOffByParent />)
    const text = document.body.textContent ?? ''
    expect(text).toContain(CLUBE_OFF_BY_PARENT_MESSAGE)
    expect(text).toContain('Combinado da família')
    expect(text).toContain('Essa é uma escolha da sua família.')
    expect(screen.getByRole('heading', { name: 'Clube dos Criadores' })).toBeTruthy()
    // Nada de plano, preço, compra ou convite a liberar (regra adotada 71: a tela é neutra).
    for (const proibido of [
      'R$',
      'Assinar',
      'assinatura',
      'plano',
      'Comunidade',
      'Liberar',
      'comprar',
    ])
      expect(text.includes(proibido)).toBe(false)
    const link = screen.getByRole('link', { name: /Ver as minhas trilhas/ }) as HTMLAnchorElement
    expect(link.getAttribute('href')).toBe('/trilhas')
  })
})
