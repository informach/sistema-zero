import { expect, test } from 'bun:test'
import { AventuraDasIlhasSchema } from '@sistemazero/arquipelago-contracts'
import { propostas } from '../src/aventura/faixas'
import {
  atracoes,
  type Brinquedo,
  pontoDeVisita,
  retomarEnigma,
  testarSequencia,
  visitas,
} from '../src/aventura/passeios'

test('as nove estações são distintas e ficam ao alcance no desembarque', () => {
  const ids = new Set<Brinquedo>()
  for (const a of atracoes) {
    ids.add(a.id)
    expect(pontoDeVisita(a.x, a.z, false)).toBe(a.id)
    expect(pontoDeVisita(a.x + 0.8, a.z - 1, true)).toBe(a.id)
    expect(a.segundos).toBeGreaterThan(0)
  }
  expect(ids.size).toBe(9)
  expect(pontoDeVisita(62, 28, false)).toBe('parque')
  expect(pontoDeVisita(-7, 45, false)).toBe('')
})
test('a biblioteca, o salão, o trono, a torre e a passagem têm acessos próprios', () => {
  for (const [x, z, nome] of [
    [112, -81, 'castelo'],
    [112, -96, 'sala'],
    [112, -106, 'trono'],
    [122, -102, 'torre'],
    [102, -103, 'livros'],
  ] as const)
    expect(pontoDeVisita(x, z, false)).toBe(nome)
  expect(pontoDeVisita(102, -111, false)).not.toBe('tesouro')
  expect(pontoDeVisita(102, -111, true)).toBe('tesouro')
})
for (const faixa of Object.keys(propostas) as (keyof typeof propostas)[]) {
  test('a passagem preserva acertos e exige o código de ' + faixa, () => {
    const codigo = visitas[faixa].codigo
    expect(retomarEnigma(faixa, undefined)).toBe('')
    expect(retomarEnigma(faixa, { faixa, acertos: codigo.length })).toBe('')
    for (const tecla of ['', codigo + '0', '3']) {
      expect(testarSequencia(faixa, '', tecla)).toEqual({ erro: true, atual: '', abriu: false })
    }
    let atual = ''
    for (const letra of codigo) {
      const erro = testarSequencia(faixa, atual, letra === '0' ? '1' : '0')
      expect(erro).toEqual({ erro: true, atual, abriu: false })
      const certo = testarSequencia(faixa, atual, letra)
      atual = certo.atual
      if (!certo.abriu) {
        const salvo = { faixa, acertos: atual.length }
        expect(retomarEnigma(faixa, salvo)).toBe(atual)
        expect(retomarEnigma(faixa === 'realizador' ? 'visionario' : 'realizador', salvo)).toBe('')
      }
      expect(certo.abriu).toBe(atual.length === codigo.length)
    }
    expect(atual).toBe(codigo)
  })
}
test('o diário aceita dados anteriores e rejeita duplicatas e estados impossíveis', () => {
  const diario = AventuraDasIlhasSchema.pick({ enigma: true, brinquedos: true, castelo: true })
  expect(diario.parse({})).toEqual({})
  expect(diario.safeParse({ brinquedos: [0, 1, 2, 3, 4, 5, 6, 7, 8], castelo: 2 }).success).toBe(
    true,
  )
  for (const valor of [
    { enigma: { faixa: 'visionario', acertos: 0 } },
    { enigma: { faixa: 'realizador', acertos: 7 } },
    { enigma: { faixa: 'outra', acertos: 1 } },
    { castelo: 3 },
    { brinquedos: [0, 0] },
    { brinquedos: [9] },
  ])
    expect(diario.safeParse(valor).success).toBe(false)
})
