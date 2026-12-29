import { describe, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands/vocabulary'
import {
  acaoDoConvite,
  filtrarLugares,
  juntarMapa,
  type ParadaDoJogo,
  paradaDeAgora,
  paradasDe,
  partesDoMapa,
} from '../../src/components/kids/bibliotecas/dados'
import { andamentoDaTentativa } from '../../src/components/kids/bibliotecas/estrelas'
import {
  faltamParaOBau,
  jogoDoPar,
  juntarPares,
} from '../../src/components/kids/bibliotecas/mapa-das-missoes'
import { MAPAS } from '../../src/components/kids/bibliotecas/mapas'
import { vizinhasDaBiblioteca } from '../../src/components/kids/bibliotecas/vizinhas'

const jogo = (nome: string, estrelas: number | null = 0, resto = {}): ParadaDoJogo => ({
  nome,
  estrelas,
  ...resto,
})
const NIVEIS = ['basico', 'intermediario', 'avancado'] as const
const MATERIAS = ['matematica', 'financas', 'computacao', 'digitacao', 'empreendedorismo'] as const

describe('os 84 mapas desenhados', () => {
  test('cada jogo aparece uma vez, com ícone, e nenhum número fica de fora', async () => {
    for (const faixa of AGE_BANDS)
      for (const materia of MATERIAS) {
        const { default: mapas } = await MAPAS[faixa][materia]()
        for (const nivel of NIVEIS) {
          const onde = `${faixa}/${materia}/${nivel}`
          const paradas = mapas[nivel].lugares.flatMap((lugar) => [...lugar.paradas])
          const numeros = paradas.map((p) => p.jogo).sort((a, b) => a - b)
          expect({ onde, numeros }).toEqual({ onde, numeros: numeros.map((_, i) => i + 1) })
          expect({ onde, icones: paradas.every((p) => !!p.icone) }).toEqual({ onde, icones: true })
        }
      }
  })
})

describe('juntar o desenho com os jogos', () => {
  test('o número segue o caminho, e jogo novo entra no último lugar em vez de sumir', async () => {
    const { default: mapas } = await MAPAS.faisca.computacao()
    const nomes = Array.from({ length: 8 }, (_, i) => jogo(`Jogo ${i + 1}`))
    const paradas = paradasDe(juntarMapa(mapas.basico, nomes))
    expect(paradas.map((p) => p.numero)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(paradas.map((p) => p.jogo).sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  test('jogo que o catálogo não tem não vira parada vazia', async () => {
    const { default: mapas } = await MAPAS.faisca.computacao()
    expect(paradasDe(juntarMapa(mapas.basico, [jogo('Só um')]))).toHaveLength(1)
  })
})

describe('a parada de agora', () => {
  const tres = (...estrelas: number[]) =>
    paradasDe(
      juntarMapa(
        { lugares: [] },
        estrelas.map((e, i) => jogo(`J${i + 1}`, e)),
      ),
    )

  test('é a última aberta; se ela terminou, a primeira que falta depois, dando a volta', () => {
    expect(paradaDeAgora(tres(0, 0, 0), null)?.jogo).toBe(1)
    expect(paradaDeAgora(tres(0, 1, 0), 2)?.jogo).toBe(2)
    expect(paradaDeAgora(tres(0, 3, 0), 2)?.jogo).toBe(3)
    expect(paradaDeAgora(tres(1, 3, 3), 3)?.jogo).toBe(1)
    expect(paradaDeAgora(tres(3, 3, 3), 2)).toBeNull()
  })

  test('o convite só diz a rodada do Inventor em diante', () => {
    const [parada = null] = tres(1)
    expect(acaoDoConvite('explorador', parada, true)).toBe('Continuar')
    expect(acaoDoConvite('inventor', parada, true)).toBe('Continuar, rodada 2 de 3')
    expect(acaoDoConvite('inventor', parada, false)).toBe('Começar')
    expect(acaoDoConvite('inventor', null, true)).toBe('Jogar de novo')
  })
})

test('a busca acha sem acento e pelo número; o filtro separa o que falta', () => {
  const lugares = juntarMapa({ lugares: [] }, [
    jogo('A balança das maçãs', 3),
    jogo('O barquinho', 1, { rodada: 2 }),
    jogo('Gira e encaixa'),
  ])
  const nomes = (filtro: Parameters<typeof filtrarLugares>[1]) =>
    paradasDe(filtrarLugares(lugares, filtro)).map((p) => p.nome)
  expect(nomes({ busca: 'macas' })).toEqual(['A balança das maçãs'])
  expect(nomes({ busca: '3' })).toEqual(['Gira e encaixa'])
  expect(nomes({ filtro: 'feitas' })).toEqual(['A balança das maçãs'])
  expect(nomes({ filtro: 'andamento' })).toEqual(['O barquinho'])
  expect(nomes({ filtro: 'fazer' })).toEqual(['Gira e encaixa'])
})

test('só Educação financeira do Construtor em diante tem duas partes', () => {
  expect(partesDoMapa('explorador', 'financas')).toBeNull()
  expect(partesDoMapa('construtor', 'matematica')).toBeNull()
  expect(partesDoMapa('construtor', 'financas')).toEqual(['Dia a dia', 'Investigações'])
  expect(partesDoMapa('realizador', 'financas')).toEqual(['Fundamentos', 'Aplicações'])
})

describe('as estrelas de uma tentativa aberta', () => {
  const ver = (feitas: readonly boolean[], mexida?: number) =>
    andamentoDaTentativa({
      content: { steps: feitas.map((_, i) => ({ id: `e${i}` })) },
      steps: feitas.map((done, i) => ({ stepId: `e${i}`, done })),
      interactions:
        mexida === undefined
          ? []
          : [{ stepId: `e${mexida}`, state: { kind: 'x' }, recordedAt: '2026-12-25T10:00:00Z' }],
    } as unknown as Parameters<typeof andamentoDaTentativa>[0])

  test('cada etapa pronta é uma estrela, e a rodada é a que ficou aberta', () => {
    expect(ver([true, false, false])).toEqual({ estrelas: 1, rodada: 2 })
    expect(ver([false, false, false], 2)).toEqual({ estrelas: 0, rodada: 3 })
    expect(ver([true, true, true])).toEqual({ estrelas: 3, rodada: null })
    // O desafio final não tira a terceira estrela.
    expect(ver([true, true, true, false]).estrelas).toBe(3)
  })

  test('uma prova de vinte questões ganha uma estrela a cada terço', () => {
    const prova = (feitas: number) => ver(Array.from({ length: 20 }, (_, i) => i < feitas))
    expect([3, 7, 19, 20].map((n) => prova(n).estrelas)).toEqual([0, 1, 2, 3])
  })
})

describe('os níveis e a prova em volta', () => {
  const lib = (slug: string) => ({ libraryId: `id-${slug}`, slug })
  const todas = [
    'matematica-construtor-basico',
    'matematica-construtor-avancado',
    'matematica-inventor-basico',
    'avaliacao-obmep-construtor',
    'educacao-financeira-construtor-basico',
    'educacao-financeira-construtor-avaliacao',
  ].map(lib)

  test('vêm só da mesma matéria e da mesma faixa', () => {
    const { niveis, final } = vizinhasDaBiblioteca(todas, 'id-matematica-construtor-basico')
    expect(niveis.map((n) => n.id)).toEqual(['basico', 'avancado'])
    expect(final).toEqual({
      nome: 'Simulado final',
      href: '/bibliotecas/id-avaliacao-obmep-construtor',
    })
  })

  test('com um nível só não há troca, e Educação financeira termina na Revisão', () => {
    const { niveis, final } = vizinhasDaBiblioteca(
      todas,
      'id-educacao-financeira-construtor-basico',
    )
    expect(niveis).toEqual([])
    expect(final?.nome).toBe('Revisão final')
  })
})

describe('as paradas de dois jogos da Faísca', () => {
  const dezessete = (mudar: Record<number, Partial<ParadaDoJogo>> = {}) =>
    Array.from({ length: 17 }, (_, i) => ({ ...jogo(`Jogo ${i + 1}`), ...mudar[i + 1] }))

  test('viram nove, e as três estrelas enchem com os dois jogos', () => {
    const { jogos, ultimo } = juntarPares({
      jogos: dezessete({ 1: { estrelas: 3 }, 2: { estrelas: 3 }, 3: { estrelas: 3 } }),
      ultimo: 3,
    })
    expect(jogos).toHaveLength(9)
    expect(jogos.map((j) => j.estrelas)).toEqual([3, 1, 0, 0, 0, 0, 0, 0, 0])
    expect(jogos.at(-1)?.nome).toBe('Baú da Faísca')
    expect(ultimo).toBe(2)
  })

  test('sem as estrelas de um deles a parada não inventa zero', () => {
    expect(
      juntarPares({ jogos: dezessete({ 2: { estrelas: null } }), ultimo: null }).jogos[0],
    ).toMatchObject({ estrelas: null })
  })

  test('o baú indica as paradas pendentes, sem incluir a si próprio nem uma rodada em andamento', () => {
    const jogos = dezessete().map((j, i) => ({ ...j, estrelas: i < 10 ? 3 : 0 }))
    const faltam = () =>
      faltamParaOBau(juntarPares({ jogos, ultimo: null }).jogos).map((j) => j.numero)
    expect(faltam()).toEqual([6, 7, 8])
    jogos[10] = { ...jogos[10]!, rodada: 1 }
    jogos[12] = { ...jogos[12]!, estrelas: 3 }
    expect(faltam()).toEqual([8])
    jogos[14] = { ...jogos[14]!, estrelas: 3 }
    expect(faltam()).toEqual([])
  })

  test('o toque abre o jogo que está no meio ou o primeiro que falta', () => {
    expect(jogoDoPar(dezessete(), 1)).toBe(1)
    expect(jogoDoPar(dezessete({ 1: { estrelas: 3 } }), 1)).toBe(2)
    expect(jogoDoPar(dezessete({ 2: { rodada: 2 } }), 1)).toBe(2)
    expect(jogoDoPar(dezessete({ 1: { estrelas: 3 }, 2: { estrelas: 3 } }), 1)).toBe(1)
    expect(jogoDoPar(dezessete(), 9)).toBe(17)
  })
})
