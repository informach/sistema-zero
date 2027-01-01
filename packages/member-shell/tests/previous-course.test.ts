import { expect, test } from 'bun:test'
import { matchesPurchaseEntry, purchaseWindow } from '../src/lib/previous-course'

test('um favorito antigo não inicia a navegação e a entrada fica no perfil certo', () => {
  expect(matchesPurchaseEntry('bia', 'item', undefined)).toBe(false)
  expect(matchesPurchaseEntry('bia', 'item', 'bia.item')).toBe(true)
  expect(matchesPurchaseEntry('theo', 'item', 'bia.item')).toBe(false)
  expect(matchesPurchaseEntry(null, 'item', 'bia.item')).toBe(false)
  expect(matchesPurchaseEntry('bia', 'outro', 'bia.item')).toBe(false)
})
test('a janela respeita a validade e fecha diante de data inválida', () => {
  const now = Date.now()
  expect(purchaseWindow(new Date(now + 3500).toISOString(), now)).toBe(3)
  expect(purchaseWindow(null, now)).toBe(14400)
  expect(purchaseWindow('inválido', now)).toBe(0)
  expect(purchaseWindow(new Date(now).toISOString(), now)).toBe(0)
})
