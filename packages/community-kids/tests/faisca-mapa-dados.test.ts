import { expect, test } from 'bun:test'
import { EXPLORADOR_BASICO_STOPS } from '@sistemazero/core/activity-games'
import {
  type Acampamento,
  desenhoDaExpedicao,
  desenhoDoMapa,
} from '../src/components/kids/faisca/faisca-mapa-dados'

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

// O mapa da expedição (Explorador · Básico): as paradas vêm da trilha do catálogo.
const acampamentos = EXPLORADOR_BASICO_STOPS.map((stop) => stop.island as Acampamento)
for (const largura of [360, 820, 1440]) {
  test(`expedição de ${largura}px: todas as paradas, rótulos e o Dedé cabem no mapa`, () => {
    const mapa = desenhoDaExpedicao(largura, acampamentos)
    expect(mapa.paradas).toHaveLength(EXPLORADOR_BASICO_STOPS.length)
    const meio = mapa.parada / 2
    for (const parada of mapa.paradas) {
      expect(parada.x - meio).toBeGreaterThanOrEqual(0)
      expect(parada.x + meio).toBeLessThanOrEqual(mapa.largura)
      expect(parada.y - meio).toBeGreaterThanOrEqual(0)
      expect(parada.y + meio + mapa.letra * 2).toBeLessThanOrEqual(mapa.altura)
      expect(parada.dede.y - mapa.dede / 2).toBeGreaterThanOrEqual(0)
    }
    // Um rótulo por acampamento, dentro da largura do mapa.
    expect(mapa.rotulos.map((each) => each.acampamento)).toEqual([...new Set(acampamentos)])
    for (const rotulo of mapa.rotulos) {
      expect(rotulo.x).toBeGreaterThanOrEqual(0)
      expect(rotulo.x + rotulo.largura).toBeLessThanOrEqual(mapa.largura)
    }
    // As zonas de um acampamento não se cruzam com as de outro.
    for (const a of mapa.zonas)
      for (const b of mapa.zonas) {
        if (a === b || a.acampamento === b.acampamento) continue
        const cruza =
          a.x < b.x + b.largura &&
          b.x < a.x + a.largura &&
          a.y < b.y + b.altura &&
          b.y < a.y + a.altura
        expect(cruza).toBe(false)
      }
  })
}
