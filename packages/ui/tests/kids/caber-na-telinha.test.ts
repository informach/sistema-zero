import { expect, test } from 'bun:test'
import { caberNaTelinha } from '../../src/kids/jogo/caber-na-telinha'

test('a prévia pode chegar a 30% e o jogo recupera seu tamanho ao abrir', () => {
  let naPrevia = true
  let escala = ''
  const palco = {
    closest: () => (naPrevia ? {} : null),
    style: {
      removeProperty() {
        escala = ''
      },
      setProperty(_: string, valor: string) {
        escala = valor
      },
    },
    get scrollWidth() {
      return 1000 * Number(escala)
    },
    clientWidth: 300,
    scrollHeight: 80,
    clientHeight: 80,
  } as unknown as HTMLElement
  caberNaTelinha(palco)
  expect(Number(escala)).toBe(0.3)
  naPrevia = false
  caberNaTelinha(palco)
  expect(escala).toBe('')
})
