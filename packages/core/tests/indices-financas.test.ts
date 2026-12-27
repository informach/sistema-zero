import { expect, test } from 'bun:test'
import { gerarRegras, regrasDaVila } from '../scripts/gen-regras-financas'
import { carregarEdicao, EDICOES } from '../src/activity-games/edicoes-financas'
import { regraDaRodada, titulosDeFinancas } from '../src/activity-games/regras-financas'
import indice from '../src/activity-games/regras-financas.generated.json'
import vila from '../src/activity-games/regras-vila.generated.json'

test('ao alterar as cenas, regerar os dois índices com bun packages/core/scripts/gen-regras-financas.ts', async () => {
  expect(JSON.stringify(await gerarRegras())).toBe(JSON.stringify(indice))
  expect(regrasDaVila()).toEqual(vila)
})
test('mapa e jogo compartilham a edição, mantendo o título e os limites de cada rodada', async () => {
  for (const tier of EDICOES) {
    const pedido = carregarEdicao(tier)
    expect(carregarEdicao(tier)).toBe(pedido)
    const jogos = await pedido
    expect(titulosDeFinancas(tier)).toEqual(jogos.map((g) => g.title))
    for (const [j, jogo] of jogos.entries()) {
      for (const [r, cena] of jogo.rounds.entries()) {
        const regra = regraDaRodada(tier, j + 1, r + 1)
        expect(regra.kind).toBe(cena.kind)
        expect(regra.init).toEqual(cena.init)
        expect(regra.bounds).toEqual(cena.bounds)
        expect(regra.forecast?.slice(1)).toEqual(cena.forecast?.slice(1))
        expect(Boolean(regra.proof)).toBe(Boolean(cena.proof))
        expect(regra.testLimit).toBe(cena.testLimit)
        const total = cena.kind === 'split' ? cena.visual?.total : undefined
        if (total !== undefined && typeof total !== 'number')
          throw Error('O total da rodada precisa ser numérico.')
        expect(regra.visual?.total).toBe(total)
      }
    }
    expect(() => regraDaRodada(tier, jogos.length + 1, 1)).toThrow()
  }
})
