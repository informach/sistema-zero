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

  for (const compacta of [false, true])
    test(`${compacta ? 'compacta' : 'Faísca'}: o balão "Começar" fica tão longe do anel quanto o nome`, () => {
      const view = render(<FaiscaTrilha track={trilha} viewerId="v" readOnly compacta={compacta} />)
      const atual = view.container.querySelector('[aria-current="step"]')
      const balao = [...(atual?.querySelectorAll('span') ?? [])].find((s) =>
        s.className.includes('bottom-[calc('),
      )
      // Folga em cima do círculo, mais a sombra do balão (5px + 2px), mais ~20px de ar: o mesmo ar
      // que sobra entre o anel e o nome da etapa ao lado (pedido de 14/12/2026).
      const [degrau, folga, distancia] = compacta ? [8, 10, 36] : [9, 12, 40]
      const anel = anelDoAtual(degrau, folga)
      const arEmCima = distancia + anel.top - 7
      const arDoLado = (compacta ? 32 : 36) + anel.left
      expect(balao?.className.includes(`bottom-[calc(100%+${distancia / 16}rem)]`)).toBe(true)
      expect(Math.abs(arEmCima - arDoLado)).toBeLessThanOrEqual(2)
    })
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
