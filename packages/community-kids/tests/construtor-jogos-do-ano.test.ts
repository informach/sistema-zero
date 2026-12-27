import { describe, expect, test } from 'bun:test'
import { PRIMEIRO_JOGO_DO_ANO_NO_CONSTRUTOR } from '@sistemazero/core/activity-games/construtor-biblioteca'
import { JOGOS_DE_MATEMATICA } from '@sistemazero/core/activity-games/jogos-de-matematica'
import { etapaTemMapa } from '../src/components/kids/bibliotecas/etapa-com-mapa'
import { MAPAS } from '../src/components/kids/bibliotecas/mapas'
import {
  paradaDepois,
  paradasDaBiblioteca,
} from '../src/components/kids/bibliotecas/proxima-parada'
import basico from '../src/components/kids/construtor/matematica/casos.json'
import identidades from '../src/components/kids/construtor/matematica/ids-jogos-do-ano.generated.json'
import {
  jogosDoAno,
  PRIMEIRO_JOGO_DO_ANO,
} from '../src/components/kids/construtor/matematica/jogos-do-ano'
import {
  constructorLevel,
  isConstructorLibrary,
  possibleConstructorLibrary,
} from '../src/components/kids/construtor/matematica/niveis'
import { catalogues } from './support/catalogos-matematica'

const NIVEIS = ['basico', 'intermediario', 'avancado'] as const
type Nivel = (typeof NIVEIS)[number]
type Itens = Parameters<typeof paradasDaBiblioteca>[0]
const item = (activityId: string, title: string) =>
  ({ activityId, title, revisionId: `r-${activityId}` }) as Itens[number]

const doQuadro = (nivel: Nivel) =>
  [
    ...new Map(
      (nivel === 'basico' ? basico : catalogues[nivel]).map((c) => [c.id, c.atividade] as const),
    ),
  ].map(([id, titulo]) => item(id, titulo))
const doAno = (nivel: Nivel) =>
  identidades[nivel].map((id, i) =>
    item(id, JOGOS_DE_MATEMATICA.construtor[nivel][PRIMEIRO_JOGO_DO_ANO - 1 + i] ?? ''),
  )

describe.each([...NIVEIS])('os jogos do conteúdo do ano no Construtor, %s', (nivel) => {
  const quadro = doQuadro(nivel)
  const novos = doAno(nivel)

  test('o mapa abre com os 25 jogos de antes e com os 39 de agora, nunca pela metade', () => {
    for (const inteira of [quadro, [...quadro, ...novos], [...novos, ...quadro].reverse()]) {
      expect(constructorLevel(inteira)).toBe(nivel)
      expect(isConstructorLibrary(inteira)).toBe(true)
      expect(
        etapaTemMapa(
          inteira.map(({ activityId, title, revisionId }) => ({
            id: activityId,
            title,
            revisionId,
          })),
        ),
      ).toBe(true)
    }
    const metade = [...quadro, ...novos.slice(0, 6)]
    expect(isConstructorLibrary(metade)).toBe(false)
    expect(possibleConstructorLibrary(metade)).toBe(true)
    expect(isConstructorLibrary([...quadro.slice(1), ...novos])).toBe(false)
  })

  test('os jogos do ano ficam na ordem do mapa, com um lugar para cada', async () => {
    expect(PRIMEIRO_JOGO_DO_ANO).toBe(PRIMEIRO_JOGO_DO_ANO_NO_CONSTRUTOR)
    const lidos = jogosDoAno(nivel, [...novos].reverse().concat(quadro))
    expect(lidos.map((i) => i.activityId)).toEqual([...identidades[nivel]])
    const { default: mapas } = await MAPAS.construtor.matematica()
    const paradas = mapas[nivel].lugares.flatMap((lugar) => lugar.paradas.map((p) => p.jogo))
    expect([...paradas].sort((a, b) => a - b)).toEqual(Array.from({ length: 39 }, (_, i) => i + 1))
    expect(mapas[nivel].lugares).toHaveLength(8)
  })

  test('o fim de um jogo leva ao próximo, e o último fecha o caminho', () => {
    const paradas = paradasDaBiblioteca([...quadro, ...novos])
    expect(paradas.map((p) => p.number)).toEqual(novos.map((_, i) => PRIMEIRO_JOGO_DO_ANO + i))
    const depois = ({ title }: { title: string }) => {
      const parada = paradas.find((p) => p.title === title)
      if (!parada) throw new Error(`${title}: fora da trilha`)
      return paradaDepois(paradas, [], { titulo: title, mecanica: parada.mechanic })
    }
    const [primeiro, segundo] = novos
    if (!primeiro || !segundo) throw new Error('sem jogos')
    expect(depois(primeiro)).toEqual({ nome: segundo.title, item: segundo })
    expect(novos.map(depois).at(-1)).toBe('fim')
    expect(paradasDaBiblioteca(quadro)).toEqual([])
  })
})
