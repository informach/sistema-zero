import { expect, test } from 'bun:test'
import { desenhoDoMapa } from '../src/components/kids/faisca/faisca-mapa-dados'

for (const largura of [288, 720]) {
  test(`Zappy deixa livres as estrelas das 13 paradas no mapa de ${largura}px`, () => {
    const mapa = desenhoDoMapa(largura)
    const raio = mapa.tamanhoZappy / 2
    const salto = (14 * mapa.largura) / largura
    expect(mapa.paradas).toHaveLength(13)
    for (const atual of mapa.paradas) {
      const { x, y } = atual.zappy
      expect(x - raio).toBeGreaterThanOrEqual(0)
      expect(x + raio).toBeLessThanOrEqual(mapa.largura)
      expect(y - raio - salto).toBeGreaterThanOrEqual(0)
      expect(y + raio).toBeLessThanOrEqual(mapa.altura)
      for (const parada of mapa.paradas) {
        const meio = (parada === atual ? mapa.paradaAtual : mapa.parada) / 2
        // Três estrelas de 22, com dois espaços de 2 e a base a 36 da parada.
        const base = parada.y + meio + 36
        expect(
          Math.abs(x - parada.x) >= raio + 35 || y + raio <= base - 22 || y - raio - salto >= base,
        ).toBe(true)
      }
    }
  })
}
