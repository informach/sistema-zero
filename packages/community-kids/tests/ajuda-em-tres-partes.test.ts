import { expect, test } from 'bun:test'
import { AJUDA_VAZIA, textoDaAjuda } from '../src/lib/ajuda-em-tres-partes'

test('as três partes viram o texto do pedido, sem a parte vazia', () => {
  expect(
    textoDaAjuda({
      queria: 'que o drone parasse na parede',
      acontece: ' ele atravessa com velocidade 6 ',
      tentei: '',
    }),
  ).toBe('Eu queria: que o drone parasse na parede\nO que acontece: ele atravessa com velocidade 6')
  expect(textoDaAjuda(AJUDA_VAZIA)).toBe('')
})
