import { describe, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands/vocabulary'
import { type Materia, marcoDoLugar } from '@sistemazero/ui/kids/mapa'
import { parteDoLugar } from '../../src/components/kids/bibliotecas/dados'
import {
  comLaboratorio,
  ILHA_DO_LABORATORIO,
  paradasDoLaboratorio,
} from '../../src/components/kids/bibliotecas/ilha-do-laboratorio'
import { MAPAS } from '../../src/components/kids/bibliotecas/mapas'
import {
  paradaDepois,
  paradasDaBiblioteca,
} from '../../src/components/kids/bibliotecas/proxima-parada'
import { jogosDoAno } from '../../src/components/kids/construtor/matematica/jogos-do-ano'

const MATERIAS = ['computacao', 'matematica', 'financas'] as const satisfies readonly Materia[]
const NIVEIS = ['basico', 'intermediario', 'avancado'] as const

describe('a ilha do computador das atividades no mapa', () => {
  test('entra nos 63 mapas, com as três paradas depois das outras', async () => {
    for (const faixa of AGE_BANDS)
      for (const materia of MATERIAS) {
        const { default: niveis } = await MAPAS[faixa][materia]()
        for (const nivel of NIVEIS) {
          const desenho = niveis[nivel]
          const paradas = (d: typeof desenho) => d.lugares.flatMap((l) => l.paradas)
          const jogos = paradas(desenho).length
          const novo = comLaboratorio(desenho, { faixa, materia, jogos, missoes: 3 })
          const ilhas = novo.lugares.filter((l) => !desenho.lugares.includes(l))
          const daIlha = ilhas.flatMap((l) => l.paradas.map((p) => p.jogo))
          expect(daIlha).toEqual([jogos + 1, jogos + 2, jogos + 3])
          expect(novo.lugares.filter((l) => !ilhas.includes(l))).toEqual([...desenho.lugares])
          // Uma ilha com nome, ou uma para cada parada onde os jogos também ficam sozinhos.
          expect(ilhas.length).toBe(desenho.lugares[0]?.nome ? 1 : 3)
          for (const ilha of ilhas) expect(marcoDoLugar(ilha.marco)).toBeTruthy()
          expect(novo.lugares.at(-1)?.marco === 'bau').toBe(desenho.lugares.at(-1)?.marco === 'bau')
          expect(comLaboratorio(desenho, { faixa, materia, jogos, missoes: 0 })).toBe(desenho)
        }
      }
  })

  test('o mapa em duas partes guarda todos os lugares, mesmo depois do décimo', () => {
    expect([0, 4, 5, 9, 10, 11].map(parteDoLugar)).toEqual([0, 0, 1, 1, 1, 1])
  })

  test('diz o nome das rodadas e para que serve só onde o mapa já diz', () => {
    const jogos = [{ nome: 'A mochila digital', estrelas: 0 }]
    const de = (faixa: 'construtor' | 'inventor' | 'realizador', materia: Materia) =>
      paradasDoLaboratorio(jogos, { faixa, materia })[0]
    expect(de('construtor', 'computacao')?.rodadas).toBeUndefined()
    expect(de('inventor', 'computacao')?.rodadas).toHaveLength(3)
    expect(de('inventor', 'matematica')?.rodadas).toBeUndefined()
    expect(de('construtor', 'financas')?.serve).toBeUndefined()
    expect(de('realizador', 'financas')?.serve).toBe(ILHA_DO_LABORATORIO.financas.treina[0])
  })
})

test('depois do último jogo vem a primeira missão, e depois da última, o mapa', async () => {
  const { default: ids } = await import(
    '../../src/components/kids/construtor/matematica/ids-jogos-do-ano.generated.json'
  )
  const { JOGOS_DE_MATEMATICA } = await import(
    '@sistemazero/core/activity-games/jogos-de-matematica'
  )
  const novos = ids.basico.map((activityId, i) => ({
    activityId,
    title: JOGOS_DE_MATEMATICA.construtor.basico[25 + i] ?? '',
    revisionId: `r${i}`,
  }))
  const paradas = paradasDaBiblioteca(jogosDoAno('basico', novos))
  const ultima = paradas.at(-1)
  if (!ultima) throw new Error('sem jogos')
  const missoes = ['Horta quadriculada', 'Diário do clima'].map((nome, i) => ({
    activityId: `m${i}`,
    title: `Laboratório · ${nome}`,
    revisionId: `rm${i}`,
  }))
  const depois = (titulo: string, mecanica = ultima.mechanic, lista = missoes) =>
    paradaDepois(paradas, [], { titulo, mecanica }, lista)
  expect(depois(ultima.title)).toEqual({ nome: missoes[0]?.title ?? '', item: missoes[0] as never })
  expect(depois(ultima.title, ultima.mechanic, [])).toBe('fim')
  expect(depois(missoes[0]?.title ?? '', 'simulador')).toMatchObject({ item: missoes[1] })
  expect(depois(missoes[1]?.title ?? '', 'simulador')).toBe('mapa')
})
