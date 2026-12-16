import { expect, test } from 'bun:test'
import { FAISCA_TRAILS } from '@sistemazero/core/activity-games'
import {
  desenhoDoMapa,
  FUNDO_DO_MAPA,
  ICONE_DA_PARADA,
  ilhaCurta,
  ilhasDaLegenda,
  materiaDoNivel,
  NOME_DO_NIVEL,
} from '../src/components/kids/faisca/faisca-mapa-dados'

const TRILHAS = [
  { nivel: 'basico', paradas: 13 },
  { nivel: 'financas-basico', paradas: 9 },
] as const

for (const { nivel, paradas } of TRILHAS) {
  for (const largura of [288, 720]) {
    test(`Zappy deixa livres as estrelas das ${paradas} paradas (${nivel}) no mapa de ${largura}px`, () => {
      const mapa = desenhoDoMapa(largura, nivel)
      const raio = mapa.tamanhoZappy / 2
      const salto = (14 * mapa.largura) / largura
      expect(mapa.paradas).toHaveLength(paradas)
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
            Math.abs(x - parada.x) >= raio + 35 ||
              y + raio <= base - 22 ||
              y - raio - salto >= base,
          ).toBe(true)
        }
      }
    })
  }
}

test('cada parada da Educação financeira fica dentro da ilha dela, nos dois desenhos', () => {
  const trilha = FAISCA_TRAILS.find((each) => each.level === 'financas-basico')
  expect(trilha?.stops).toHaveLength(9)
  for (const largura of [288, 720]) {
    const mapa = desenhoDoMapa(largura, 'financas-basico')
    for (const [index, stop] of (trilha?.stops ?? []).entries()) {
      const numero = stop.desafio ? 'desafio' : stop.island
      const ilha = mapa.ilhas.find((each) => each.numero === numero)
      const ponto = mapa.paradas[index]
      expect(ilha).toBeDefined()
      expect(ponto).toBeDefined()
      if (!ilha || !ponto) continue
      expect(Math.abs(ponto.x - ilha.x)).toBeLessThanOrEqual(ilha.rx)
      expect(Math.abs(ponto.y - ilha.y)).toBeLessThanOrEqual(ilha.ry)
    }
  }
})

test('a Educação financeira tem fundo, nome, ícones e as cinco ilhas da legenda', () => {
  expect(FUNDO_DO_MAPA['financas-basico']).toBe('#fff0b8')
  expect(NOME_DO_NIVEL['financas-basico']).toBe('Básico')
  expect(ICONE_DA_PARADA['financas-basico']).toHaveLength(9)
  expect(materiaDoNivel('financas-basico')).toBe('financas')
  expect(materiaDoNivel('avancado')).toBe('matematica')
  expect(ilhasDaLegenda('financas-basico').map(([, texto]) => texto)).toEqual([
    'Ilha 1 · Pagar',
    'Ilha 2 · Escolher',
    'Ilha 3 · Guardar',
    'Ilha 4 · Planejar',
    'Desafio da Faísca',
  ])
  expect(ilhaCurta('basico', 'desafio')).toBe('Desafio 3D')
  expect(ilhaCurta('financas-basico', 4)).toBe('Ilha 4 · Planejar')
})
