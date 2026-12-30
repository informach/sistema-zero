import { expect, test } from 'bun:test'
import { cameraDoLote, invadeLote, planta } from '../src/aventura/cameraDoLote'

test('a grade fica inteira em todos os ângulos e proporções, inclusive de cima', () => {
  const v = cameraDoLote()
  for (const [w, h] of [
    [320, 400],
    [760, 126],
    [1200, 700],
  ] as const) {
    for (let i = 0; i < 8; i++) {
      v.acao('e')
      for (const k of ['baixar', 'baixar', 'subir', 'subir', 'subir', 'subir']) {
        v.acao(k)
        const { giro, altura, escala } = v.ajustar(w, h)
        const a = (altura * Math.PI) / 180
        for (const x of [-16, 16])
          for (const z of [-14, 14]) {
            expect(Math.abs(x * Math.cos(giro) - z * Math.sin(giro)) * escala).toBeLessThan(w / 2)
            expect(
              (Math.abs(x * Math.sin(giro) + z * Math.cos(giro)) * Math.sin(a) + 2 * Math.cos(a)) *
                escala,
            ).toBeLessThan(h / 2)
          }
      }
    }
  }
})
test('o segundo dedo cancela a peça, mesmo se a pinça for interrompida', () => {
  const v = cameraDoLote()
  v.iniciar(1, 40, 60)
  v.iniciar(2, 50, 60)
  v.arrastar(2, 60, 60)
  expect(v.ajustar(400, 300).zoom).toBe(2)
  expect(v.soltar(1)).toBe(false)
  expect(v.soltar(2)).toBe(false)
  v.iniciar(3, 50, 70)
  v.cancelar()
  expect(v.soltar(3)).toBe(false)
  v.iniciar(4, 50, 70)
  expect(v.soltar(4)).toBe(true)
})
test('mover respeita o giro, enquadrar recupera a vista e o ponto de interesse', () => {
  const v = cameraDoLote()
  const inicio = v.ajustar(520, 300)
  v.acao('q')
  v.acao('q')
  v.acao('arrowleft')
  expect(v.ajustar(520, 300).z).toBeLessThan(0)
  v.acao('cima')
  expect(v.ajustar(520, 300).altura).toBeCloseTo(90, 2)
  v.acao('0')
  expect(v.ajustar(520, 300)).toEqual(inicio)
})
test('considera a largura das copas além dos pivôs, sem selecionar peças de outra categoria', () => {
  expect(invadeLote(-18, -11, 6, 2, 0)).toBe(true)
  expect(invadeLote(-18, -11, 6, 2, Math.PI / 2)).toBe(false)
  expect(invadeLote(0, -18, 3, 6, 0)).toBe(true)
  expect(
    ['bench', 'bed', 'pot', 'orchard', 'sakura', 'bush', 'post', 'flowers'].filter(planta),
  ).toEqual(['pot', 'orchard', 'sakura', 'bush', 'flowers'])
})
