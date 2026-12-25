// Os laboratórios com conta própria do Visionário e do Realizador (25/12/2026): em toda posição da mesa,
// a leitura e o recado saem com os números do caso, e a montagem aceita é a única que não recebe recado
// de "ainda dá para melhorar" pela regra do enunciado.
import { expect, test } from 'bun:test'
import {
  realizadorAdvancedGames,
  realizadorGames,
  realizadorIntermediateGames,
  visionarioAdvancedGames,
  visionarioGames,
  visionarioIntermediateGames,
} from '../src/activity-games/arquiteto-financas'
import {
  enganoDoLaboratorioProprio,
  lerLaboratorioProprio,
} from '../src/activity-games/laboratorios-proprios'
import realizadorAvancado from '../src/activity-games/realizador-avancado-gabarito.json'
import realizadorBasico from '../src/activity-games/realizador-gabarito.json'
import realizadorIntermediario from '../src/activity-games/realizador-intermediario-gabarito.json'
import visionarioAvancado from '../src/activity-games/visionario-avancado-gabarito.json'
import visionarioBasico from '../src/activity-games/visionario-gabarito.json'
import visionarioIntermediario from '../src/activity-games/visionario-intermediario-gabarito.json'

type Gabarito = { rounds: { accepted: number[][] }[] }[]
const bases = [
  ['vb', visionarioGames, visionarioBasico],
  ['vi', visionarioIntermediateGames, visionarioIntermediario],
  ['va', visionarioAdvancedGames, visionarioAvancado],
  ['rb', realizadorGames, realizadorBasico],
  ['ri', realizadorIntermediateGames, realizadorIntermediario],
  ['ra', realizadorAdvancedGames, realizadorAvancado],
] as const

const mesas = bases.flatMap(([base, jogos, gabarito]) =>
  jogos.flatMap((jogo, j) =>
    jogo.rounds.flatMap((cena, r) => {
      const { conta, dados, dado, controls } = cena.visual
      if (!conta) return []
      const aceita = (gabarito as Gabarito)[j]?.rounds[r]?.accepted[0] ?? []
      return [
        {
          id: base + ' ' + (j + 1) + '.' + (r + 1),
          conta,
          dados: dados ?? {},
          dado,
          valores: (controls ?? []).map((c) => c.values),
          aceita,
        },
      ]
    }),
  ),
)

// A regra de cada enunciado, escrita de novo e longe do código da tela.
const juntar = (aporte: number, meses: number, taxa: number) => {
  let saldo = 0
  for (let i = 0; i < meses; i++) saldo = saldo * (1 + taxa / 100) + aporte
  return saldo
}
const maisPerto = (serve: number[], lado: 'menor' | 'maior') =>
  serve.length ? (lado === 'menor' ? Math.min(...serve) : Math.max(...serve)) : Number.NaN
function resposta(m: (typeof mesas)[number]): number[] {
  const d = m.dados,
    [xs = [], ys = []] = m.valores,
    x0 = xs[m.aceita[0] ?? 0] ?? 0,
    y0 = ys[m.aceita[1] ?? 0] ?? 0
  switch (m.conta) {
    case 'depositos':
      return d.meta
        ? [
            maisPerto(
              xs.filter((x) => juntar(x, y0, d.taxa ?? 0) >= (d.meta ?? 0)),
              'menor',
            ),
            y0,
          ]
        : [
            x0,
            maisPerto(
              ys.filter((y) => juntar(x0, y, d.taxa ?? 0) - x0 * y > (d.juros ?? 0)),
              'menor',
            ),
          ]
    case 'horas': {
      const livre = (d.ganho ?? 0) - (d.gasto ?? 0)
      return [livre, (d.preco ?? 0) / livre]
    }
    case 'quilometro': {
      const empate = x0 / ((d.app ?? 0) - (d.moto ?? 0))
      return [
        x0,
        d.menor
          ? maisPerto(
              ys.filter((y) => y > empate + 1e-6),
              'menor',
            )
          : Math.round(empate * 1e6) / 1e6,
      ]
    }
    case 'dolar':
      return [
        x0,
        maisPerto(
          ys.filter((y) => x0 * y * (1 + (d.imposto ?? 0) / 100) <= (d.verba ?? 0)),
          'maior',
        ),
      ]
    case 'aposentadoria': {
      const chega = (x: number, y: number) =>
        juntar(x, ((d.ate ?? 0) - y) * 12, d.taxa ?? 0) >= (d.meta ?? 0)
      return m.dado === 0
        ? [
            x0,
            maisPerto(
              ys.filter((y) => chega(x0, y)),
              'maior',
            ),
          ]
        : [
            maisPerto(
              xs.filter((x) => chega(x, y0)),
              'menor',
            ),
            y0,
          ]
    }
    case 'cota':
      return m.dado === 0
        ? [
            x0,
            maisPerto(
              ys.filter((y) => (100 * y) / x0 >= (d.meta ?? 0) - 1e-9),
              'menor',
            ),
          ]
        : [
            maisPerto(
              xs.filter((x) => (100 * y0) / x >= (d.meta ?? 0) - 1e-9),
              'maior',
            ),
            y0,
          ]
    case 'bdr':
      return m.dado === 0
        ? [x0, ((d.alvo ?? 0) * (d.partes ?? 1)) / x0]
        : [((d.alvo ?? 0) * (d.partes ?? 1)) / y0, y0]
    default:
      throw Error('Escreva a regra da conta ' + m.conta + ' neste teste.')
  }
}

test('a montagem aceita é a resposta do enunciado', () => {
  expect(mesas.length).toBeGreaterThan(0)
  for (const m of mesas)
    expect([m.id, ...resposta(m)]).toEqual([
      m.id,
      ...m.valores.map((v, i) => v[m.aceita[i] ?? 0] ?? Number.NaN),
    ])
})

test('toda posição da mesa tem leitura e recado com números de verdade', () => {
  for (const m of mesas) {
    const [xs = [], ys = []] = m.valores
    for (const x of xs)
      for (const y of ys) {
        const textos = [
          ...lerLaboratorioProprio(m.conta, m.dados, x, y).flat(3).map(String),
          ...enganoDoLaboratorioProprio(m.conta, m.dados, x, y, m.dado ?? -1),
        ]
        expect(textos.filter((t) => /NaN|undefined|Infinity|-0\b|;|—/.test(t))).toEqual([])
      }
  }
})
