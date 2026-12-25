// "Investigar o caso" (os painéis da terceira rodada nas finanças do Arquiteto, do Visionário e do Realizador)
// fala do caso que está na tela. Em 24/12/2026, 16 painéis do Visionário ainda mostravam os números do
// Arquiteto. Cada número, mês ou dia da semana de um painel precisa estar no caso da rodada ou na lista
// CONTAS, que diz de onde ele vem.
import { expect, test } from 'bun:test'
import arquitetoAv from '../src/activity-games/arquiteto-avancado-gabarito.json'
import {
  arquitetoAdvancedGames,
  arquitetoIntermediateGames,
  realizadorAdvancedGames,
  realizadorIntermediateGames,
  visionarioAdvancedGames,
  visionarioIntermediateGames,
} from '../src/activity-games/arquiteto-financas'
import arquitetoInt from '../src/activity-games/arquiteto-intermediario-gabarito.json'
import realizadorAv from '../src/activity-games/realizador-avancado-gabarito.json'
import realizadorInt from '../src/activity-games/realizador-intermediario-gabarito.json'
import visionarioAv from '../src/activity-games/visionario-avancado-gabarito.json'
import visionarioInt from '../src/activity-games/visionario-intermediario-gabarito.json'

type Gabarito = { rounds: { lesson: string }[] }[]
const NIVEIS = [
  ['arquiteto intermediario', arquitetoIntermediateGames, arquitetoInt],
  ['arquiteto avancado', arquitetoAdvancedGames, arquitetoAv],
  ['visionario intermediario', visionarioIntermediateGames, visionarioInt],
  ['visionario avancado', visionarioAdvancedGames, visionarioAv],
  ['realizador intermediario', realizadorIntermediateGames, realizadorInt],
  ['realizador avancado', realizadorAdvancedGames, realizadorAv],
] as const

// Números que o painel calcula a partir do caso, e palavras que não são data ("a segunda posição").
const CONTAS: Record<string, Record<number, string[]>> = {
  'arquiteto intermediario': {
    // exemplos de ponto percentual e de cesta, escritos como exemplo
    13: ['0,5', '0,5%', '100', '100,50', '9%', '9,5%'],
    // a parte do grupo com dois totais possíveis
    14: ['100', '12', '15', '150', '18'],
    // dia 90 mais 1 ou 7 dias
    16: ['1', '7', '91', '97'],
    // dois meses possíveis para a primeira parcela, e a duração do RendA+
    20: ['240', 'agosto', 'fevereiro', 'março'],
    // exemplo anual com fatores
    32: ['1,03', '1,04', '1,06', '10,24%', '3%', '4%', '6%', '7,12%'],
    // 1h05 mais 30 minutos
    34: ['05', '35'],
    // "a segunda posição"
    35: ['segunda'],
  },
  'arquiteto avancado': {
    // o preço final do desafio: 80 menos 10%
    28: ['72'],
    // "na segunda consulta"
    32: ['segunda'],
  },
  'visionario intermediario': {
    // 16% de dois totais possíveis
    14: ['240', '300', '38,4', '48'],
    // dia 60 mais 1 ou 7 dias
    16: ['1', '61', '67', '7'],
    // outro mês possível, e a duração do RendA+
    20: ['240', 'abril'],
    // 100% do CDI, no contrato de partida
    30: ['100%'],
    // fatores com duas inflações possíveis
    32: ['1,03', '1,04', '1,06', '4%', '6%', '7,12%', '9,18%'],
    // "a segunda posição"
    35: ['segunda'],
    // limite livre possível e o que passa dele
    37: ['20', '40'],
  },
  'visionario avancado': {
    // o corte legal da poupança nova
    19: ['8,5%'],
    // "na segunda consulta"
    32: ['segunda'],
  },
  'realizador intermediario': {
    // exemplo de cesta, escrito como exemplo
    13: ['0,5%', '800', '804'],
    // 15% de cada total do caso
    14: ['75', '96'],
    // dia 120 mais 1 ou 5 dias
    16: ['1', '121', '125'],
    // 100% do CDI, no contrato de partida
    30: ['100%'],
    // um dia depois do aniversário
    31: ['16'],
    // fatores com duas inflações possíveis
    32: ['1,02', '1,05', '1,07'],
  },
  'realizador avancado': {
    // o corte legal da poupança nova
    19: ['8,5%'],
    // "na segunda consulta"
    32: ['segunda'],
  },
}

const DATAS =
  'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro segunda terça quarta quinta sexta sábado domingo'.split(
    ' ',
  )
function numeros(texto: string) {
  const palavras = texto.toLowerCase().split(/[^a-zà-ú]+/)
  return new Set([
    ...[...texto.matchAll(/\d[\d.]*(?:,\d+)?%?/g)].map((v) => v[0].replace(/\.$/, '')),
    ...DATAS.filter((d) => palavras.includes(d)),
  ])
}

test('O painel "Investigar o caso" só tem números do próprio caso', () => {
  const falhas: string[] = []
  let paineis = 0
  for (const [nivel, jogos, gabarito] of NIVEIS)
    for (const [g, jogo] of jogos.entries()) {
      if (!jogo.sources) continue
      paineis++
      const m = jogo.rounds[2]
      if (!m) throw Error('sem a terceira rodada')
      const caso = numeros(
        [
          m.q,
          m.ask,
          m.h,
          m.cue,
          ...(m.proof ?? []),
          ...(m.visual.items as string[]),
          (gabarito as unknown as Gabarito)[g]?.rounds[2]?.lesson,
        ].join(' '),
      )
      const fora = [...numeros(jogo.sources.join(' '))].filter((v) => !caso.has(v)).sort()
      // A lista é exata: conta que saiu do painel sai daqui também.
      const contas = [...(CONTAS[nivel]?.[g + 1] ?? [])].sort()
      if (fora.join(' ') !== contas.join(' '))
        falhas.push(`${nivel} ${g + 1}: fora do caso [${fora}], esperado [${contas}]`)
    }
  expect(paineis).toBe(120)
  expect(falhas).toEqual([])
})
