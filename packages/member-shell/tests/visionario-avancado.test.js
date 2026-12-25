import { expect, test } from 'bun:test'
import { visionarioAdvancedCatalogue } from '@sistemazero/core/activity-games/catalog-visionario'
import { calculateAdvanced } from '../src/components/activity-library/games/construtor-financeira/arquiteto-avancado-calculos'
import {
  EXPERIMENTOS_RA,
  METAS_RA,
} from '../src/components/activity-library/games/construtor-financeira/realizador-avancado-casos'
import {
  calculateFilm,
  filmCash,
  investigationIndex,
  legendaDaLiberacao,
  pedidoDoTeste,
  recadoDoTeste,
} from '../src/components/activity-library/games/construtor-financeira/visionario-avancado'
import {
  EXPERIMENTOS_VA,
  METAS_VA,
} from '../src/components/activity-library/games/construtor-financeira/visionario-avancado-casos'
import practice from '../src/components/activity-library/games/construtor-financeira/visionario-avancado-pratica.json'

test('Os 48 testes correspondem ao avaliador e cada questão extra tem seu próprio enunciado', () => {
  expect(visionarioAdvancedCatalogue).toHaveLength(48)
  expect(new Set(practice.quizVA.map(([q]) => q)).size).toBe(48)
  expect(Object.keys(practice.fontesVA)).toHaveLength(20)
  for (const { number, rounds } of visionarioAdvancedCatalogue) {
    expect(investigationIndex(number)).toBe(rounds[2].solution.investigation)
  }
})
test('O orçamento do Visionário usa os valores do caso na estrela correta', () => {
  expect(calculateAdvanced(4, 0, 510, 515, true)[0]).toBe('Saldo final · -R$ 5')
  expect(calculateAdvanced(4, 1, 520, 530, true)[0]).toBe('Saldo final · -R$ 10')
  expect(calculateAdvanced(4, 1, 270, 280)[0]).toBe('Saldo final · -R$ 10')
})
test('A receita pode chegar tarde mesmo quando a reserva está coberta', () => {
  const v = [100, 10, 90]
  const a = calculateFilm(v, 21, true)
  expect(a.net).toBe(152)
  expect(a.short).toBe(100)
  expect(a.issues).toHaveLength(1)
  expect(filmCash(v, a, true).final).toBe(452)
  expect(calculateFilm(v, 22).net).toBe(144)
})
test('Ocupação, caixa e limite de desistências nas duas salas', () => {
  // São 57 mil casos: junta os que não batem e confere uma vez só, para caber no tempo do teste.
  const diferentes = []
  for (const cap of [60, 100])
    for (let price = 6; price <= 12; price++)
      for (let demand = 40; demand <= 120; demand += 5) {
        const v = [cap, price, demand],
          rent = cap === 60 ? 260 : 400
        const { possible, limit } = filmCash(v, calculateFilm(v), false)
        if (possible) {
          expect(calculateFilm(v, limit).net).toBeGreaterThanOrEqual(150)
          expect(calculateFilm(v, limit + 1).net).toBeLessThan(150)
        }
        for (let loss = 0; loss <= 120; loss++)
          for (const late of [false, true]) {
            const a = calculateFilm(v, loss, late),
              c = filmCash(v, a, late)
            const people = Math.min(cap, Math.max(0, demand - loss)),
              net = people * (price - 2) - rent,
              available = 300 + (late ? 0 : people * price) - rent
            const obtido = [
              a.people,
              a.waiting,
              a.net,
              c.available,
              c.final,
              a.issues.length === 0,
            ]
            const certo = [
              people,
              Math.max(0, demand - loss - cap),
              net,
              available,
              300 + net,
              net >= 150 && price <= 10 && available >= 0,
            ]
            if (obtido.some((valor, i) => valor !== certo[i]))
              diferentes.push({ cap, price, demand, loss, late, obtido, certo })
          }
      }
  expect(diferentes).toEqual([])
})
test('O pedido e o recado do teste usam os números do caso, no Visionário e no Realizador', () => {
  // Até 24/12/2026 as duas faixas liam a meta de R$ 135, as 60 peças e o mês 9 do Arquiteto.
  const liso = (t) => t.replaceAll('\u00a0', ' ')
  expect(liso(pedidoDoTeste(6, EXPERIMENTOS_RA, METAS_RA))).toContain('leva a R$ 1.940 ou mais')
  // Os jogos 6 e 44 do Visionário têm ideia própria desde 25/12/2026, com as frases escritas no teste.
  expect(pedidoDoTeste(6, EXPERIMENTOS_VA, METAS_VA)).toBe('Procure a semana em que Dedé parou.')
  expect(pedidoDoTeste(44, EXPERIMENTOS_VA, METAS_VA)).toContain('desconto do caso')
  for (const [testes, metas, partes] of [
    [EXPERIMENTOS_VA, METAS_VA, '45'],
    [EXPERIMENTOS_RA, METAS_RA, '32'],
  ]) {
    expect(pedidoDoTeste(7, testes, metas)).toContain(`dá ${partes}, a mesma quantidade`)
    expect(recadoDoTeste(7, testes, metas, 5)).toContain(`Compare com ${partes} de A`)
    for (const n of [6, 26, 44]) {
      const [, valores] = testes[n]
      const antes = valores.filter((x) => x < metas[n])
      const depois = valores.filter((x) => x > metas[n])
      const recados = (lista) => new Set(lista.map((x) => recadoDoTeste(n, testes, metas, x)))
      expect(antes.length * depois.length).toBeGreaterThan(0)
      expect(recados(antes).size).toBe(1)
      expect(recados(depois).size).toBe(1)
      expect(recados(antes)).not.toEqual(recados(depois))
    }
  }
  expect(legendaDaLiberacao(EXPERIMENTOS_RA[46], 10)).toBe('Liberação até o mês 10.')
  expect(legendaDaLiberacao(EXPERIMENTOS_RA[46], 11)).toBe('Atraso em meses · 1')
})
test('Os testes próprios do Visionário avançado batem com a conta refeita', () => {
  // A resposta da segunda pergunta de cada jogo, calculada de outro jeito.
  const na = (n) => EXPERIMENTOS_VA[n][5](METAS_VA[n]).replaceAll('\u00a0', ' ')
  let soma = 0
  for (let semana = 1; semana <= 26; semana++) soma += semana
  let celular = 4000
  for (let ano = 0; ano < 3; ano++) celular -= celular / 4
  let divida = 1000,
    mes = 0
  while (divida <= 3000) {
    divida += divida / 10
    mes++
  }
  expect(na(5)).toBe(`R$ ${80 * 4}`)
  expect(na(6)).toBe(`R$ ${soma}`)
  expect(na(9)).toBe(`R$ ${500 * 0.02 + (500 * 0.01 * 12) / 30}`)
  expect(na(25)).toBe(`${String((90 / 2000) * 100).replace('.', ',')}%`)
  expect(na(30)).toBe('0%')
  expect(na(37)).toBe(
    celular
      .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
      .replaceAll('\u00a0', ' '),
  )
  expect(METAS_VA[42]).toBe(mes)
  expect(na(44)).toBe(`${((250 - 200) / 200) * 100}%`)
  expect(na(46)).toBe('R$ 1.125')
  expect(1125 * 1.12).toBeCloseTo(1260, 8)
  expect(na(47)).toBe(`R$ ${(12000 + 2400) / 60}`)
  // O primeiro nível com mais gente do que o Brasil (IBGE, 2026: 214,2 milhões).
  let nivel = 1
  while (10 ** nivel < 214_211_951) nivel++
  expect(METAS_VA[48]).toBe(nivel)
})
