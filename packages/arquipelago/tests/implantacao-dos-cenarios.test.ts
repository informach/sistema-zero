import { expect, test } from 'bun:test'
import { BufferGeometry, Scene } from 'three'
import fontes from '../src/aventura/cenarios/fontes.json'
import planta from '../src/aventura/cenarios/implantacao.json'
import type { Colisor } from '../src/aventura/contratos'
import { objetosDaIlha } from '../src/aventura/ilhas/objetos'

test('o lote inicial da Faísca barra decoração também pela largura da peça', () => {
  const geometria = new BufferGeometry()
  const modelos = Object.fromEntries(
    ['fence', 'cenario_copa', 'cenario_banco', 'rock'].map((id) => [
      id,
      { d: [4, 2, 1], frames: [geometria] },
    ]),
  )
  const colisor = {} as Colisor
  const chamadas: number[][] = []
  const { put, batch, shadows } = objetosDaIlha(
    new Scene(),
    modelos,
    () => 6,
    (x, z) => {
      chamadas.push([x, z])
      return colisor
    },
    -11,
    (i) => (i ? -650 : 40),
    (z) => (z < -323 ? 1 : 0),
  )
  // O pivô fica fora da grade, mas os ramos atravessariam a borda.
  put('cenario_copa', 7, 40, 8, 0, 0.13, 0, 0, { largura: 10, copa: true })
  put('rock', -21, 36, 1.7)
  put('cenario_banco', -6, 45, 1.3)
  expect(Object.keys(batch)).toEqual([])
  expect(chamadas).toEqual([])
  expect(shadows).toEqual([])

  put('fence', 5.45, 42, 1, Math.PI / 2, 0.77, 0, 0, { cercaDoLote: true })
  put('cenario_banco', 11, 49, 1.3, 0, 0.65)
  expect(batch.fence?.items).toHaveLength(1)
  expect(batch.cenario_banco?.items).toHaveLength(1)
  expect(chamadas).toHaveLength(2)
})

test('a implantação usa o acervo registrado e reserva o Castelo e a Morada', () => {
  expect(planta.areas).toHaveLength(30)
  expect(planta.areas.some(({ id }) => ['f00', 'f09', 'f17'].includes(id))).toBe(false)
  for (const peca of [...planta.areas.flatMap(({ pecas }) => pecas), ...planta.ponte]) {
    expect(peca[0]).toBeString()
    expect(Object.hasOwn(fontes.modelos, String(peca[0]))).toBe(true)
    expect(peca.slice(1, 7).every(Number.isFinite)).toBe(true)
  }
  expect(planta.ponte).toHaveLength(136)
})
