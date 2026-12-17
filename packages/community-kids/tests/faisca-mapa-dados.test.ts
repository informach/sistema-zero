import { expect, test } from 'bun:test'
import {
  EXPLORADOR_AVANCADO_STOPS,
  EXPLORADOR_BASICO_STOPS,
  EXPLORADOR_INTERMEDIARIO_STOPS,
  FAISCA_TRAILS,
} from '@sistemazero/core/activity-games'
import {
  type Acampamento,
  desenhoDaExpedicao,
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

// O mapa da expedição (Explorador · Básico): as paradas vêm da trilha do catálogo.
// O Intermediário e o Avançado usam o mesmo mapa; no celular, uma fileira por acampamento
// (canvas do Intermediário).
const acampamentos = EXPLORADOR_BASICO_STOPS.map((stop) => stop.island as Acampamento)
for (const [level, largura] of [
  ['basico', 360],
  ['basico', 820],
  ['basico', 1440],
  ['intermediario', 360],
  ['intermediario', 820],
  ['intermediario', 1440],
  ['avancado', 360],
  ['avancado', 820],
  ['avancado', 1440],
] as const) {
  test(`expedição ${level} de ${largura}px: todas as paradas, rótulos e o Dedé cabem no mapa`, () => {
    const mapa = desenhoDaExpedicao(largura, acampamentos, level)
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

test('expedição Intermediário no celular: uma fileira por acampamento e paradas de 56 px', () => {
  const doIntermediario = EXPLORADOR_INTERMEDIARIO_STOPS.map((stop) => stop.island as Acampamento)
  const mapa = desenhoDaExpedicao(360, doIntermediario, 'intermediario')
  expect(mapa.parada).toBe(56)
  const fileiras = new Map<number, Set<Acampamento>>()
  mapa.paradas.forEach((parada, index) => {
    const acampamento = doIntermediario[index] as Acampamento
    fileiras.set(parada.y, (fileiras.get(parada.y) ?? new Set()).add(acampamento))
  })
  // Cinco fileiras (4, 4, 4, 4 e 2 paradas), cada uma de um acampamento só.
  expect(fileiras.size).toBe(5)
  for (const deUma of fileiras.values()) expect(deUma.size).toBe(1)
  // E o Básico continua com 2 paradas por fileira no celular.
  expect(new Set(desenhoDaExpedicao(360, acampamentos).paradas.map((p) => p.y)).size).toBe(9)
})

test('expedição Avançado: a terceira expedição, uma fileira por acampamento no celular', async () => {
  const { rotuloDaExpedicao, CURSO_DO_EXPLORADOR } = await import(
    '../src/components/kids/faisca/faisca-mapa-dados'
  )
  expect(rotuloDaExpedicao('avancado')).toBe('Matemática · Avançado · a terceira expedição')
  expect(CURSO_DO_EXPLORADOR.avancado).toBe('Detetives dos números e das formas')
  const doAvancado = EXPLORADOR_AVANCADO_STOPS.map((stop) => stop.island as Acampamento)
  const mapa = desenhoDaExpedicao(360, doAvancado, 'avancado')
  expect(mapa.parada).toBe(56)
  expect(new Set(mapa.paradas.map((parada) => parada.y)).size).toBe(5)
  expect(
    FAISCA_TRAILS.some((trail) => trail.perfil === 'explorador' && trail.level === 'avancado'),
  ).toBe(true)
})
