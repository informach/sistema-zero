import { afterEach, describe, expect, test } from 'bun:test'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import { cleanup, render } from '@testing-library/react'
import { FaiscaTrilha } from '../src/components/kids/faisca/faisca-trilha'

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

describe('selos do caminho', () => {
  for (const compacta of [false, true]) {
    test(`${compacta ? 'compacta' : 'Faísca'}: um único anel na sugestão, sem alterar os outros estados`, () => {
      const view = render(<FaiscaTrilha track={trilha} viewerId="v" readOnly compacta={compacta} />)
      const path = view.container
      expect(path.querySelectorAll('[data-anel-atual]')).toHaveLength(1)
      const atual = path.querySelector('[aria-current="step"]')
      expect(atual?.querySelector('.trilha-selo.jogando > [data-anel-atual]')).toBeTruthy()
      expect(atual?.querySelector('.trilha-balao')?.textContent).toBe('Começar')
      expect(atual?.querySelector('.trilha-bolinha svg')).toBeTruthy()
      expect(path.querySelectorAll('.trilha-selo.feito .trilha-bolinha')).toHaveLength(1)
      expect(
        path.querySelectorAll('.trilha-selo:not(.feito,.jogando) .trilha-bolinha'),
      ).toHaveLength(0)
      const nome = atual?.querySelector('span[data-trail-obstacle]')
      expect(nome?.className.includes('absolute top-1/2')).toBe(true)
      expect(nome?.className.includes(compacta ? '100%+2rem' : '100%+2.25rem')).toBe(true)
      expect(path.querySelectorAll('a[aria-haspopup="dialog"]')).toHaveLength(3)
    })
  }
})

describe('o caminho em curva', () => {
  for (const compacta of [false, true])
    test(`${compacta ? 'compacta' : 'Faísca'}: o centro de cada nó é um ponto da curva, sem ondinha entre dois nós`, () => {
      // O happy-dom não tem layout: a largura medida do trecho vira 600px.
      const original = HTMLElement.prototype.getBoundingClientRect
      HTMLElement.prototype.getBoundingClientRect = () =>
        ({ x: 0, y: 0, top: 0, left: 0, right: 600, bottom: 0, width: 600, height: 0 }) as DOMRect
      try {
        const view = render(
          <FaiscaTrilha track={trilha} viewerId="v" readOnly compacta={compacta} />,
        )
        const lista = view.container.querySelector('ol[aria-label="Etapas da trilha"]')
        const d = lista?.parentElement?.querySelector(':scope > svg path')?.getAttribute('d') ?? ''
        const nos = [...(lista?.children ?? [])] as HTMLElement[]
        expect(nos).toHaveLength(3)
        // Um trecho (cúbica) por par de nós, cada um terminando no centro do nó seguinte.
        const trechos = d.split('C').slice(1)
        expect(trechos).toHaveLength(nos.length - 1)
        let inicio =
          d
            .match(/^M(\S+) (\S+)/)
            ?.slice(1)
            .map(Number) ?? []
        for (const trecho of trechos) {
          const n = trecho.split(/[ ,]+/).filter(Boolean).map(Number)
          // O polígono de controle (início, os dois controles, fim) muda de direção na horizontal no
          // máximo uma vez: o "S" vai sempre para o mesmo lado e a barriga é um arco só.
          const xs = [inicio[0] ?? 0, n[0] ?? 0, n[2] ?? 0, n[4] ?? 0]
          const sentidos = xs
            .slice(1)
            .map((x, i) => Math.sign(Math.round(x - (xs[i] ?? 0))))
            .filter((sinal) => sinal !== 0)
          const viradas = sentidos.filter((sinal, i) => i > 0 && sinal !== sentidos[i - 1]).length
          expect(viradas <= 1).toBe(true)
          inicio = [n[4] ?? 0, n[5] ?? 0]
        }
        nos.forEach((li, index) => {
          const { left, top } = li.style
          const x = Number.parseFloat(left)
          const y = Number.parseFloat(top)
          // O nó vai para o ponto em pixels (não para uma conta em CSS que pode divergir da curva).
          expect(left.endsWith('px')).toBe(true)
          const centro = index === 0 ? `M${x} ${y}` : `, ${x} ${y}`
          expect(
            index === 0
              ? d.startsWith(centro)
              : (trechos[index - 1] ?? '').trimEnd().endsWith(centro.slice(2)),
          ).toBe(true)
        })
      } finally {
        HTMLElement.prototype.getBoundingClientRect = original
      }
    })
})
