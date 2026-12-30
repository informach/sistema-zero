import { expect, test } from 'bun:test'
import { AventuraDasIlhasSchema } from '@sistemazero/arquipelago-contracts'
import { type Faixa, propostas } from '../src/aventura/faixas'
import { abrirLivro } from '../src/aventura/jornada'
import {
  abrirSinais,
  ajustar,
  igual,
  lugares,
  modelo,
  preparar,
  proximo,
} from '../src/aventura/sinais'

const schema = AventuraDasIlhasSchema.pick({ livro: true })
for (const faixa of Object.keys(propostas) as Faixa[]) {
  test(faixa + ' · os quatro sinais têm solução depois de qualquer escolha', () => {
    const s = abrirSinais(abrirLivro({ farm: 0 }))
    for (const i of lugares.keys()) {
      for (let v = 0; v < 3; v++) {
        const r = preparar(s, i, faixa, v > 0)
        expect(r.variacao).toBe(v)
        const alvo = modelo(i, v)
        expect(igual(r.valores, alvo)).toBe(false)
        for (let n = 0; n < 27; n++) {
          r.valores = [1 + (n % 3), 1 + (Math.floor(n / 3) % 3), 1 + Math.floor(n / 9)]
          let passos = 0
          while (!igual(r.valores, alvo) && passos < 7) {
            const j = proximo(r, i)
            expect(j).toBeGreaterThanOrEqual(0)
            ajustar(s, i, j)
            passos++
          }
          expect(igual(r.valores, alvo)).toBe(true)
          expect(proximo(r, i)).toBe(-1)
        }
      }
    }
    expect(s.acesos).toEqual([0, 1, 2, 3])
  })
}
test('preserva o desenho na mudança de faixa e na retomada, sem alterar a coleção', () => {
  const livro = abrirLivro({ farm: 1 })
  livro.paginas = [0, 3]
  const s = abrirSinais(livro)
  const r = preparar(s, 1, 'realizador')
  ajustar(s, 1, 0)
  const salvo = schema.parse({ livro }).livro!
  const estados = abrirSinais(salvo)
  expect(preparar(estados, 1, 'inventor')).toEqual(r)
  expect(salvo.paginas).toEqual([0, 3])
  expect(salvo.canteiros[0]?.etapa).toBe(1)
  expect(ajustar(s, 1, 9)).toBe(false)
  expect(ajustar(s, 1, -1)).toBe(false)
})
test('recusa marcas inválidas e não exige os sinais dos perfis antigos', () => {
  const livro = abrirLivro({ farm: 0 })
  expect(schema.safeParse({ livro }).success).toBe(true)
  const s = abrirSinais(livro)
  for (const mudanca of [
    { acesos: [0, 0] },
    { lembrancas: [4] },
    { bandeira: { cor: 12, simbolo: 0 } },
    { lugares: [null] },
  ]) {
    expect(schema.safeParse({ livro: { ...livro, sinais: { ...s, ...mudanca } } }).success).toBe(
      false,
    )
  }
})
