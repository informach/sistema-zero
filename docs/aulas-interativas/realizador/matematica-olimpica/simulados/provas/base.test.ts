import { describe, expect, test } from 'bun:test'
import { JOGO_DA_AULA_DO_REALIZADOR } from '../../../../../../packages/core/src/activity-games/realizador-basico'
import { REALIZADOR_DESENHOS_BASE } from '../../../../../../packages/core/src/activity-interactions/explorador-desenhos-realizador-base'
import {
  EXPLORADOR_DESENHOS,
  ExploradorFigureValuesSchema,
} from '../../../../../../packages/core/src/activity-interactions/explorador-figuras'
import { DESENHOS_REALIZADOR_BASE } from '../../../../../../packages/member-shell/src/components/activity-library/explorador-simulado/figuras/realizador-base'
import { BASE } from './base'
import type { QuestaoDaProva, QuestaoDeEscolha } from './tipos'

/**
 * Confere a prova de base do Realizador por conta: cada alternativa (a certa e cada errada pelo
 * engano que o porquê declara) é refeita aqui e tem de dar o texto da alternativa; cada "E se…?"
 * também. Depois, as regras da prova: a certa três vezes em cada letra, enunciado de até 30 palavras,
 * a aula do curso com o jogo do tema (a tabela do core), a faixa da estimativa (a certa na marcada e
 * alguma errada fora), ponto de milhar em tudo o que a pessoa lê e a figura registrada no core e no
 * member-shell.
 */

const r2 = (x: number) => Math.round((x + 1e-9) * 100) / 100
const milhar = (inteiro: string) => inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
/** Número no formato brasileiro, sem casas a mais: 3500 → "3.500"; 1.75 → "1,75". */
const numero = (x: number) => {
  const [i = '', d] = String(Math.round(x * 1e6) / 1e6).split('.')
  return d ? `${milhar(i)},${d}` : milhar(i)
}
/** Reais com centavos: 26.6 → "R$ 26,60". */
const reais = (x: number) => {
  const [i = '', d = '00'] = r2(x).toFixed(2).split('.')
  return `R$ ${milhar(i)},${d}`
}
/** Reais inteiros: 1650 → "R$ 1.650". */
const reaisInteiros = (x: number) => {
  expect(Number.isInteger(r2(x))).toBe(true)
  return `R$ ${numero(r2(x))}`
}
/** Minutos depois da meia-noite como horário: 960 → "16h"; 940 → "15h40". */
const hora = (min: number) => {
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`
}
/** "Em cada casa, o algarismo menor do maior": 5000 e 2340 → 3340. */
const menorDoMaior = (a: number, b: number) => {
  const da = String(a)
  const db = String(b).padStart(da.length, '0')
  return Number([...da].map((x, i) => Math.abs(Number(x) - Number(db[i]))).join(''))
}

type Faixa = (v: number) => boolean
const abaixo =
  (x: number): Faixa =>
  (v) =>
    v < x
const ate =
  (x: number): Faixa =>
  (v) =>
    v <= x
const acima =
  (x: number): Faixa =>
  (v) =>
    v > x
const desde =
  (x: number): Faixa =>
  (v) =>
    v >= x
/** De a até b, com as pontas. */
const de =
  (a: number, b: number): Faixa =>
  (v) =>
    v >= a && v <= b
/** Entre a e b, sem as pontas. */
const entreAberto =
  (a: number, b: number): Faixa =>
  (v) =>
    v > a && v < b
type Conta = Readonly<{
  /** As cinco alternativas, cada uma refeita pela conta (a certa e o engano de cada errada). */
  alternativas: readonly [string, string, string, string, string]
  /** O que a resposta do "E se…?" tem de trazer, refeito pela conta. */
  eSe: readonly string[]
  /** O valor de cada alternativa (null se não é número) e as três faixas da estimativa. */
  valores: readonly (number | null)[]
  faixas: readonly [Faixa, Faixa, Faixa]
  /** As conferências que o porquê de alguma errada cita. */
  extra?: () => void
}>

const MIN_7H40 = 7 * 60 + 40
const DURA_8H20 = 8 * 60 + 20
const OPCOES_15 = [80, 20, 100, 60, 800]
const perto = (x: number) =>
  OPCOES_15.reduce((melhor, o) => (Math.abs(o - x) < Math.abs(melhor - x) ? o : melhor))

const CONTAS: readonly Conta[] = [
  // 1. Troco
  {
    alternativas: [
      reais(50 - 23 + (100 - 40) / 100), // tirou os centavos sem trocar o real
      reais(menorDoMaior(5000, 2340) / 100), // o algarismo menor do maior em cada casa
      reais(50 - 23.4), // certa
      reais(30 - 23.4), // completou só até R$ 30
      reais(23.4 + 50), // somou a compra e a nota
    ],
    eSe: [reais(50.4 - 23.4)],
    valores: [27.6, 33.4, 26.6, 6.6, 73.4],
    faixas: [abaixo(20), de(20, 30), acima(30)],
    extra: () => {
      expect(reais(23.4 + 27.6)).toBe('R$ 51,00')
      expect(reais(0.6 + 26)).toBe(reais(50 - 23.4))
    },
  },
  // 2. Desconto
  {
    alternativas: [
      reais(85 * 0.1), // o desconto
      reais(85 - 10), // tirou R$ 10
      reais(85 * 1.1), // somou os 10%
      reais(85 - 85 * 0.01), // tirou 1%
      reais(85 * 0.9), // certa
    ],
    eSe: [reais(85 * 0.8), reais(85 * 0.2), reais(2 * 8.5)],
    valores: [8.5, 75, 93.5, 84.15, 76.5],
    faixas: [abaixo(70), de(70, 85), acima(85)],
    extra: () => expect(numero(85 * 0.01)).toBe('0,85'),
  },
  // 3. Litros e copos
  {
    alternativas: [
      `${1500 / 250} copos`, // certa
      `${numero(1.5 / 250)} copo`, // sem passar para mL
      `${1000 / 250} copos`, // só o primeiro litro
      `${1.5 * 250} copos`, // multiplicou
      `${15000 / 250} copos`, // 1,5 L como 15.000 mL
    ],
    eSe: [`${1500 / 300} copos`],
    valores: [6, 0.006, 4, 375, 60],
    faixas: [abaixo(1), de(1, 10), acima(10)],
    extra: () => expect(1000 / 250 + 500 / 250).toBe(6),
  },
  // 4. Horário de saída
  {
    alternativas: [
      `${7 + 8}h${40 + 20}`, // somou sem trocar 60 minutos por 1 hora
      hora(MIN_7H40 + 8 * 60), // esqueceu os 20 minutos
      hora(DURA_8H20), // a duração, não a hora da saída
      hora(MIN_7H40 + DURA_8H20), // certa
      hora(MIN_7H40 + DURA_8H20 + 60), // mais 1 hora de almoço
    ],
    eSe: [hora(MIN_7H40 + 8 * 60 + 30)],
    valores: [(7 + 8) * 60 + 60, MIN_7H40 + 480, DURA_8H20, MIN_7H40 + DURA_8H20, 1020],
    faixas: [abaixo(720), de(720, 1080), acima(1080)],
  },
  // 5. Tabela de horários
  {
    alternativas: [
      `${730 - 645} minutos`, // conta de números comuns
      `${7 * 60 + 30 - (6 * 60 + 45)} minutos`, // certa
      `${7 - 6} hora e ${45 - 30} minutos`, // minutos ao contrário
      `${7 * 60 + 30 - 7 * 60} minutos`, // só de 7h a 7h30
      '1 hora', // arredondou para a hora cheia
    ],
    eSe: [`${7 * 60 + 30 - (6 * 60 + 50)} minutos`],
    valores: [85, 45, 75, 30, 60],
    faixas: [ate(30), entreAberto(30, 60), desde(60)],
    extra: () => {
      expect(hora(6 * 60 + 45 + 60)).toBe('7h45')
      expect(6 * 60 + 45 + 60).toBeGreaterThan(7 * 60 + 30)
      expect([6 * 60 + 45, 7 * 60 + 30]).toEqual([405, 450])
    },
  },
  // 6. Piso
  {
    alternativas: [
      `${(2 * (3 + 4)) / 2} caixas`, // o contorno
      `${3 * 4} caixas`, // a área
      `${Math.ceil((3 + 4) / 2)} caixas`, // somou os lados
      `${(3 * 4) / 2} caixas`, // certa
      `${3 * 4 * 2} caixas`, // multiplicou por 2
    ],
    eSe: [`${Math.ceil(12 / 2.5)} caixas`, numero(12 / 2.5)],
    valores: [7, 12, 4, 6, 24],
    faixas: [abaixo(5), de(5, 10), acima(10)],
    extra: () => {
      expect(2 * (3 + 4)).toBe(14)
      expect(4 * 2).toBeLessThan(3 * 4)
    },
  },
  // 7. Escala de mapa
  {
    alternativas: [
      `${3.5 * 2} km`, // certa
      `${numero(3.5 + 2)} km`, // somou
      `${numero(3.5 / 2)} km`, // dividiu
      `${35 * 2} km`, // a vírgula sumiu
      `${3 * 2} km`, // só os 3 cm inteiros
    ],
    eSe: [`${numero(3.5 * 5)} km`],
    valores: [7, 5.5, 1.75, 70, 6],
    faixas: [abaixo(5), de(5, 10), acima(10)],
  },
  // 8. Dias até o vencimento
  {
    alternativas: [
      `${27 - 10} dias`, // subtraiu dias de meses diferentes
      `${30 - 27 + 1 + 10} dias`, // contou o dia de hoje
      `${30 - 27} dias`, // só até o fim do mês
      `${30 + 10} dias`, // somou os dois meses
      `${30 - 27 + 10} dias`, // certa
    ],
    eSe: [`${31 - 27 + 10} dias`],
    valores: [17, 14, 3, 40, 13],
    faixas: [abaixo(7), de(7, 20), acima(20)],
    extra: () => {
      // Contando na folhinha, de amanhã até o dia 10.
      const dias = [28, 29, 30, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
      expect(dias.length).toBe(13)
      expect(30 + 10 - 27).toBe(13)
    },
  },
  // 9. Divisão que sobra
  {
    alternativas: [
      `${Math.floor(50 / 12)} vans`, // arredondou para baixo
      `${Math.ceil(50 / 12)} vans`, // certa
      `${50 % 12} vans`, // o resto
      `${numero(r2(50 / 12))} vans`, // o resultado da calculadora
      'Não dá: 50 não se divide por 12', // achou que a divisão tinha de ser exata
    ],
    eSe: [`${Math.ceil(61 / 12)} vans`, `${5 * 12}`],
    valores: [4, 5, 2, 4.17, null],
    faixas: [abaixo(3), de(3, 6), acima(6)],
    extra: () => {
      expect(4 * 12).toBe(48)
      expect(50 - 48).toBe(2)
      expect(50 % 12).not.toBe(0)
    },
  },
  // 10. Média de gastos
  {
    alternativas: [
      reaisInteiros(210 + 190 + 260), // o total
      reaisInteiros([210, 190, 260].sort((a, b) => a - b)[1] ?? 0), // o valor do meio
      reaisInteiros((210 + 190 + 260) / 3), // certa
      reaisInteiros((210 + 190 + 260) / 2), // dividiu por 2
      reaisInteiros((190 + 260) / 2), // o meio entre o menor e o maior
    ],
    eSe: [reaisInteiros((660 + 300) / 4), `${660 + 300} ÷ 4`],
    valores: [660, 210, 220, 330, 225],
    faixas: [abaixo(190), de(190, 260), acima(260)],
    extra: () => {
      expect(3 * 210).toBe(630)
      expect(260 - 220).toBe(40)
      expect([220 - 210, 220 - 190]).toEqual([10, 30])
    },
  },
  // 11. Receita para mais gente
  {
    alternativas: [
      `${2 * 2} xícaras`, // dobrou (serve 8)
      `${10 * (2 / 4)} xícaras`, // certa
      `${numero(10 / 4)} xícaras`, // quantas vezes a receita cabe
      `${2 * 10} xícaras`, // 2 xícaras por pessoa
      `${2 + (10 - 4)} xícaras`, // uma xícara por pessoa a mais
    ],
    eSe: [`${6 * (2 / 4)} xícaras`],
    valores: [4, 5, 2.5, 20, 8],
    faixas: [abaixo(3), de(3, 7), acima(7)],
    extra: () => expect(4 * 2).toBe(8),
  },
  // 12. Preço por quilo
  {
    alternativas: [
      reais(6 * 4), // 1 kg como 4 pacotes
      reais(6 / 4), // o preço de 100 g
      reais(6 * 0.4), // multiplicou por 0,4
      reais((6 / 400) * 1000), // certa
      reais(6 * 2), // 2 pacotes, 800 g
    ],
    eSe: [reais((7 / 500) * 1000)],
    valores: [24, 1.5, 2.4, 15, 12],
    faixas: [abaixo(6), de(6, 20), acima(20)],
    extra: () => {
      expect(4 * 400).toBe(1600)
      expect(1000 / 400).toBe(2.5)
      expect(6 + 6 + 3).toBe(15)
      expect((7 / 500) * 1000).toBeLessThan((6 / 400) * 1000)
    },
  },
  // 13. Parcelado ou à vista
  {
    alternativas: [
      reaisInteiros(10 * 165), // o total do parcelado
      reaisInteiros(165 - 1500 / 10), // uma parcela só
      reaisInteiros(10 * 165 - 1500), // certa
      'Nada: é o mesmo preço', // não conferiu o total
      reaisInteiros(1500 - 165), // tirou uma parcela do preço à vista
    ],
    eSe: [reaisInteiros(12 * 135 - 1500), reaisInteiros(12 * 135)],
    valores: [1650, 15, 150, 0, 1335],
    faixas: [abaixo(50), de(50, 500), acima(500)],
    extra: () => {
      expect(10 * 165).toBeGreaterThan(1500)
      expect(10 * 15).toBe(150)
    },
  },
  // 14. Gráfico com escala
  {
    alternativas: [
      `${7} pessoas`, // os quadradinhos
      `${50 + 7} pessoas`, // somou
      `${6 * 50} pessoas`, // contou 6 quadradinhos
      `${numero(7 * 500)} pessoas`, // um zero a mais
      `${7 * 50} pessoas`, // certa
    ],
    eSe: [`${7 * 20} pessoas`],
    valores: [7, 57, 300, 3500, 350],
    faixas: [abaixo(100), de(100, 1000), acima(1000)],
    extra: () => expect(3500 / 50).toBe(70),
  },
  // 15. Estimar antes da conta
  {
    alternativas: [
      `R$ ${perto(4 * 19.9)}`, // certa
      `R$ ${perto(1 * 19.9)}`, // um item só
      `R$ ${perto(4 * 19 + (4 * 90) / 10)}`, // 360 centavos como R$ 36
      `R$ ${perto(3 * 19.9)}`, // 3 itens
      `R$ ${perto(4 * 199)}`, // R$ 19,90 como R$ 199
    ],
    eSe: [`R$ ${6 * 20}`, reais(6 * 19.9)],
    valores: [4 * 19.9, 20, 100, 60, 800],
    faixas: [abaixo(50), de(50, 150), acima(150)],
    extra: () => {
      expect(reais(4 * 19.9)).toBe('R$ 79,60')
      expect(reais(80 - 0.4)).toBe('R$ 79,60')
      expect(4 * 19).toBe(76)
      expect(reais((4 * 90) / 100)).toBe('R$ 3,60')
    },
  },
]

const escolha = (q: QuestaoDaProva): QuestaoDeEscolha => {
  if (q.tipo === 'numero' || q.tipo === 'itens')
    throw new Error(`questão não é de escolha: ${q.tema}`)
  return q
}
const QUESTOES = BASE.questoes.map(escolha)
const INDICES = [0, 1, 2, 3, 4] as const

/** Tudo o que a pessoa lê da questão (antes e depois de responder). */
const legiveis = (q: QuestaoDeEscolha): string[] => [
  q.tema,
  q.enunciado,
  q.figura.titulo,
  q.figura.descricao,
  ...q.alternativas,
  ...Object.values(q.porques).filter((p): p is string => typeof p === 'string'),
  q.comoPensar,
  q.outroCaminho.rotulo,
  q.outroCaminho.texto,
  q.eSe.pergunta,
  q.eSe.resposta,
  q.onde,
  ...(q.estimativa?.faixas ?? []),
  ...(q.lerEmPartes?.sei ?? []),
  q.lerEmPartes?.pede ?? '',
]

/** Os números escritos num texto ("R$ 1.500", "1,5 L", "7h40" → "1.500", "1,5", "7", "40"). */
const numerosDe = (s: string) => s.match(/\d+(?:[.,]\d+)*/g) ?? []

describe('Prova de base do Realizador', () => {
  test('15 questões de escolha em 3 trechos de 5', () => {
    expect(BASE.arquivo).toBe('base')
    expect(BASE.pausas).toEqual([5, 10])
    expect(QUESTOES).toHaveLength(15)
    expect(CONTAS).toHaveLength(15)
  })

  QUESTOES.forEach((q, i) => {
    const conta = CONTAS[i]
    test(`${i + 1} · ${q.tema}: as contas da certa, das erradas e do E se`, () => {
      if (!conta) throw new Error('falta a conta')
      expect(q.alternativas).toEqual(conta.alternativas)
      for (const esperado of conta.eSe) expect(q.eSe.resposta).toContain(esperado)
      conta.extra?.()
    })

    test(`${i + 1} · ${q.tema}: a faixa da estimativa`, () => {
      if (!conta) throw new Error('falta a conta')
      const estimativa = q.estimativa
      if (!estimativa) throw new Error('falta a estimativa')
      for (const f of estimativa.faixas) expect(f.length).toBeLessThanOrEqual(60)
      const faixa = (v: number) => {
        const dentro = conta.faixas.map((f) => f(v))
        expect(dentro.filter(Boolean)).toHaveLength(1)
        return dentro.indexOf(true)
      }
      const certa = conta.valores[q.certa]
      if (typeof certa !== 'number') throw new Error('a certa precisa de valor')
      expect(faixa(certa)).toBe(estimativa.certa)
      const fora = INDICES.filter((k) => k !== q.certa).some((k) => {
        const v = conta.valores[k]
        return typeof v === 'number' && faixa(v) !== estimativa.certa
      })
      expect(fora).toBe(true)
    })

    test(`${i + 1} · ${q.tema}: porquê e tipo de cada errada, Ler em partes e Onde`, () => {
      expect(new Set(q.alternativas).size).toBe(5)
      const erradas = INDICES.filter((k) => k !== q.certa)
      expect(Object.keys(q.porques).map(Number).sort()).toEqual([...erradas])
      expect(Object.keys(q.tipos).map(Number).sort()).toEqual([...erradas])
      for (const k of erradas) {
        expect(q.porques[k]?.trim().length ?? 0).toBeGreaterThan(0)
        expect(['pergunta', 'relacao', 'casos', 'testar']).toContain(q.tipos[k] ?? '')
      }
      expect(q.outroCaminho.texto).not.toBe(q.comoPensar)
      expect(q.eSe.pergunta.startsWith('E ')).toBe(true)
      expect(q.onde.startsWith('Ao ')).toBe(true)
      const ler = q.lerEmPartes
      if (!ler) throw new Error('falta o Ler em partes')
      expect(ler.sei.length).toBeGreaterThanOrEqual(1)
      expect(ler.sei.length).toBeLessThanOrEqual(4)
      expect(ler.pede.trim().length).toBeGreaterThan(0)
      // O que eu sei só traz números do enunciado.
      const doEnunciado = new Set(numerosDe(q.enunciado))
      for (const n of ler.sei.flatMap(numerosDe)) expect(doEnunciado.has(n)).toBe(true)
      for (const n of numerosDe(ler.pede)) expect(doEnunciado.has(n)).toBe(true)
    })

    test(`${i + 1} · ${q.tema}: enunciado curto e números no formato brasileiro`, () => {
      expect(q.enunciado.trim().split(/\s+/).length).toBeLessThanOrEqual(30)
      for (const t of legiveis(q)) {
        // Ponto de milhar: nenhum número com 4 algarismos seguidos (horários como 7h40 não chegam a 4).
        expect(/\d{4,}/.test(t) ? t : '').toBe('')
        // Vírgula decimal: nenhum ponto seguido de 1 ou 2 algarismos.
        expect(/\d\.\d{1,2}(?!\d)/.test(t) ? t : '').toBe('')
        expect(t.includes(String.fromCodePoint(0x2014)) ? t : '').toBe('')
      }
    })

    test(`${i + 1} · ${q.tema}: a figura existe e só repete números do enunciado`, () => {
      expect(EXPLORADOR_DESENHOS).toContain(q.figura.desenho)
      expect(REALIZADOR_DESENHOS_BASE as readonly string[]).toContain(q.figura.desenho)
      expect(typeof DESENHOS_REALIZADOR_BASE[q.figura.desenho]).toBe('function')
      expect(ExploradorFigureValuesSchema.safeParse(q.figura.valores).success).toBe(true)
      const doEnunciado = new Set(numerosDe(q.enunciado))
      const valores = Object.values(q.figura.valores).flatMap((v) =>
        Array.isArray(v) ? v.flat() : [v],
      )
      for (const v of valores) {
        const numeros = typeof v === 'number' ? [String(v)] : numerosDe(String(v))
        for (const n of numeros) expect(doEnunciado.has(n) ? n : `${n} fora do enunciado`).toBe(n)
      }
      for (const n of numerosDe(q.figura.descricao))
        expect(doEnunciado.has(n) ? n : `${n} fora do enunciado`).toBe(n)
    })
  })

  test('a certa três vezes em cada letra', () => {
    const porLetra = [0, 0, 0, 0, 0]
    for (const q of QUESTOES) porLetra[q.certa] = (porLetra[q.certa] ?? 0) + 1
    expect(porLetra).toEqual([3, 3, 3, 3, 3])
  })

  test('a aula do curso tem o jogo do tema (as aulas podem repetir entre as provas)', () => {
    const jogos = QUESTOES.map((q) => JOGO_DA_AULA_DO_REALIZADOR[q.aula])
    expect(jogos.every((jogo) => typeof jogo === 'number')).toBe(true)
    // Troco, desconto, medidas, horários, leitura de dados, piso, escala, calendário, divisão,
    // média, receita, preço por quilo, parcelado, gráfico e estimativa.
    expect(jogos).toEqual([2, 7, 6, 5, 10, 9, 8, 5, 4, 10, 8, 3, 7, 10, 3])
  })

  test('uma figura por questão, todas as da lista e todas desenhadas', () => {
    const desenhos = QUESTOES.map((q) => q.figura.desenho)
    expect(new Set(desenhos).size).toBe(15)
    expect([...desenhos].sort()).toEqual([...REALIZADOR_DESENHOS_BASE].sort())
    expect(Object.keys(DESENHOS_REALIZADOR_BASE).sort()).toEqual(
      [...REALIZADOR_DESENHOS_BASE].sort(),
    )
  })
})
