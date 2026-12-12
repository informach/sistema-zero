import { afterEach, describe, expect, test } from 'bun:test'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import { cleanup, render } from '@testing-library/react'
import { anelDoAtual, FaiscaTrilha } from '../src/components/kids/faisca/faisca-trilha'

/**
 * Marco C (C2c): o anel da etapa atual envolve o botão inteiro (o círculo e o degrau), centrado no
 * conjunto, e o nome não encosta nele.
 */
afterEach(cleanup)

const item = (id: string, done = false) => ({
  id,
  slug: id,
  title: `Curso ${id}`,
  subtitle: null,
  coverImageUrl: null,
  kind: 'course' as const,
  ageBand: 'faisca' as const,
  done,
  lessons: { done: 0, total: 3 },
  activity: null,
})
const trilha = {
  id: 't',
  name: 'Criação de Jogos',
  objective: 'Faça o gato andar.',
  areaSlug: 'criacao-de-jogos',
  ageBand: 'faisca',
  goals: [],
  done: 1,
  total: 3,
  items: [item('um', true), item('dois'), item('tres')],
} as unknown as LearnerTrackView

describe('o anel da etapa atual', () => {
  test('é um círculo centrado no conjunto círculo + degrau', () => {
    for (const [lado, degrau, folga] of [
      [144, 9, 12],
      [112, 8, 10],
      [96, 8, 10],
    ] as const) {
      const anel = anelDoAtual(degrau, folga)
      const largura = lado - anel.left - anel.right
      const altura = lado - anel.top - anel.bottom
      expect(largura).toBe(altura)
      // O centro do anel é o centro do conjunto (o círculo mais o degrau embaixo).
      expect((anel.top + (lado - anel.bottom)) / 2).toBe((lado + degrau) / 2)
      expect((anel.left + (lado - anel.right)) / 2).toBe(lado / 2)
      expect(anel.bottom).toBe(-(folga + degrau))
    }
  })

  for (const compacta of [false, true])
    test(`${compacta ? 'compacta' : 'Faísca'}: um anel só, atrás do botão, e o nome afastado`, () => {
      const view = render(<FaiscaTrilha track={trilha} viewerId="v" readOnly compacta={compacta} />)
      const aneis = view.container.querySelectorAll('[data-anel-atual]')
      expect(aneis).toHaveLength(1)
      const anel = aneis[0] as HTMLElement
      // O anel vem antes do botão, dentro do mesmo invólucro.
      expect(anel.nextElementSibling?.className.includes('bg-(--sz-action)')).toBe(true)
      expect(anel.nextElementSibling?.className.includes('0_0_0_')).toBe(false)
      const atual = view.container.querySelector('[aria-current="step"]')
      const nome = [...(atual?.querySelectorAll('span') ?? [])]
        .filter((s) => s.textContent?.includes('Curso dois'))
        .at(-1)
      // O nome fica ao lado do nó, centrado na altura dele, e passa do anel com folga (o anel sai
      // 16,5px do círculo na Faísca e 14px no compacto).
      expect(nome?.className.includes('absolute top-1/2')).toBe(true)
      expect(nome?.className.includes(compacta ? '100%+2rem' : '100%+2.25rem')).toBe(true)
    })
})
