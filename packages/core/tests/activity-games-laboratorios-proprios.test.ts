// Os laboratórios com conta própria do Visionário e do Realizador (25/12/2026): em toda posição da mesa,
// a leitura e o recado saem com os números do caso, e a montagem aceita é a única que não recebe recado
// de "ainda dá para melhorar" pela regra do enunciado.
import { expect, test } from 'bun:test'
import {
  arquitetoScene,
  type FinanceMove,
  realizadorAdvancedGames,
  realizadorGames,
  realizadorIntermediateGames,
  visionarioAdvancedGames,
  visionarioGames,
  visionarioIntermediateGames,
} from '../src/activity-games/arquiteto-financas'
import { orientarArquiteto } from '../src/activity-games/arquiteto-retorno'
import {
  arquitetoAdvancedCatalogue,
  arquitetoCatalogue,
  arquitetoIntermediateCatalogue,
} from '../src/activity-games/catalog-arquiteto'
import {
  realizadorAdvancedCatalogue,
  realizadorCatalogue,
  realizadorIntermediateCatalogue,
} from '../src/activity-games/catalog-realizador'
import {
  visionarioAdvancedCatalogue,
  visionarioCatalogue,
  visionarioIntermediateCatalogue,
} from '../src/activity-games/catalog-visionario'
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
// As datas e os contratos dos enunciados do Realizador, que não estão nos dados da conta.
const CONTRATOS: Record<string, [entrada: string, saida: string]> = {
  'rb 30.1': ['2026-08-01', '2026-12-31'],
  'rb 30.2': ['2026-03-20', '2026-12-31'],
  'ri 42.1': ['2025-10-01', '2026-05-31'],
  'ri 42.2': ['2026-02-10', '2026-06-20'],
}
const ALUGUEIS: Record<string, { aluguel: number; multa: number; prazo: number; sai: number }> = {
  'ri 46.1': { aluguel: 1500, multa: 3, prazo: 30, sai: 20 },
  'ri 46.2': { aluguel: 1200, multa: 2, prazo: 12, sai: 9 },
}
const DIA = 86_400_000
const dia = (t: string) => Date.parse(t + 'T00:00:00Z')
/** Meses do calendário com 15 dias ou mais de trabalho no ano da saída (a regra do décimo terceiro). */
function mesesDoAno(id: string) {
  const [entrada, saida] = (CONTRATOS[id] ?? ['', '']).map(dia) as [number, number],
    ano = new Date(saida).getUTCFullYear()
  let conta = 0
  for (let mes = 0; mes < 12; mes++) {
    const inicio = Math.max(entrada, Date.UTC(ano, mes, 1)),
      fim = Math.min(saida, Date.UTC(ano, mes + 1, 0))
    if ((fim - inicio) / DIA + 1 >= 15) conta++
  }
  return conta
}
/** Meses contados do dia da contratação, com a sobra de 15 dias ou mais valendo um mês (as férias). */
function mesesDeCasa(id: string) {
  const [entrada, saida] = (CONTRATOS[id] ?? ['', '']).map(dia) as [number, number],
    d = new Date(entrada),
    faz = (n: number) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, d.getUTCDate())
  let inteiros = 0
  while (faz(inteiros + 1) <= saida + DIA) inteiros++
  return inteiros + ((saida + DIA - faz(inteiros)) / DIA >= 15 ? 1 : 0)
}
/** Em quantos meses um pagamento fixo acaba com um valor que rende todo mês (pela fórmula fechada). */
const mesesAte = (valor: number, parcela: number, taxa: number) => {
  const i = taxa / 100,
    resto = 1 - (valor * i) / parcela
  return resto <= 1e-12 ? Number.POSITIVE_INFINITY : Math.ceil(-Math.log(resto) / Math.log(1 + i))
}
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
    case 'decimo':
      return [x0, mesesDoAno(m.id)]
    case 'margem':
      return [
        x0,
        maisPerto(
          ys.filter((y) => (100 * (y + (d.outra ?? 0))) / x0 <= (d.limite ?? 0) + 1e-9),
          'maior',
        ),
      ]
    case 'declaracao':
      return [
        x0,
        maisPerto(
          ys.filter((y) => y > Math.min(x0 / 5, d.limite ?? 0)),
          'menor',
        ),
      ]
    case 'quitacao':
      return [
        x0,
        maisPerto(
          ys.filter((y) => mesesAte(x0, y, d.taxa ?? 0) <= (d.prazo ?? Number.MAX_VALUE)),
          'menor',
        ),
      ]
    case 'rescisao':
      return [mesesDeCasa(m.id), mesesDoAno(m.id)]
    case 'multa': {
      const c = ALUGUEIS[m.id]
      return c ? [c.aluguel * c.multa, c.prazo - c.sai] : []
    }
    case 'retirada':
      return [
        x0,
        maisPerto(
          ys.filter((y) =>
            d.anos ? mesesAte(x0, y, d.taxa ?? 0) >= d.anos * 12 : (100 * y) / x0 <= (d.taxa ?? 0),
          ),
          'maior',
        ),
      ]
    case 'beneficio':
      return [x0, (d.base ?? 0) + ((d.alvo ?? 0) - 60) / 2]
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

test('O recado que compara a mesa com o caso usa os números do caso, nas nove edições', () => {
  // Até 25/12/2026 o jogo 4 do Visionário e do Realizador intermediários dizia o saldo do Arquiteto, e o
  // 12 dizia R$ 6 onde sobram R$ 5. Com a resposta certa na mesa, os dois lados da frase dão o mesmo valor.
  const diferentes: string[] = []
  let comparados = 0
  for (const catalogo of [
    arquitetoCatalogue,
    arquitetoIntermediateCatalogue,
    arquitetoAdvancedCatalogue,
    visionarioCatalogue,
    visionarioIntermediateCatalogue,
    visionarioAdvancedCatalogue,
    realizadorCatalogue,
    realizadorIntermediateCatalogue,
    realizadorAdvancedCatalogue,
  ])
    for (const { rounds } of catalogo)
      for (const { config, solution } of rounds) {
        if (arquitetoScene(config).kind !== 'lab') continue
        const certa = {
          mechanic: config.mechanic,
          values: solution.accepted[0] ?? [],
          reason: -1,
          proving: false,
        } as FinanceMove
        const recado = orientarArquiteto(config, certa, solution).replaceAll('\u00a0', ' ')
        const [mesa = '', caso] = (recado.split('\n')[0] ?? '').split('No caso,')
        const reais = (t: string): string[] => t.match(/R\$ [\d.]*\d(?:,\d+)?/g) ?? []
        const [valor] = reais(caso ?? '')
        // O teto do FGC é a regra, e não o resultado da mesa.
        if (!valor || caso?.includes('teto')) continue
        comparados++
        if (!reais(mesa).includes(valor)) diferentes.push(recado)
      }
  expect(diferentes).toEqual([])
  expect(comparados).toBeGreaterThan(40)
})
