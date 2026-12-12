import { afterEach, expect, mock, test } from 'bun:test'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import type { ModuleAnimation } from '@sistemazero/core/course/module-animation'
import { cleanup, render } from '@testing-library/react'

// O baú usa o roteador; ⚠️ espalhe o módulo inteiro e NÃO restaure no fim.
const nav = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nav,
  useRouter: () => ({ refresh: () => {}, push: () => {} }),
}))
const { FaiscaTrilha } = await import('../src/components/kids/faisca/faisca-trilha')

/**
 * Marco B (B6): a unidade da trilha igual ao módulo do curso: no começo dela, o título, o resumo e
 * a animação ao lado do caminho (o mesmo `TrailUnitBody` da página do curso, lado alternado). As
 * figuras fixas de antes (o Zappy e o gatinho) saíram do caminho.
 */
afterEach(cleanup)

const art = (name: string): ModuleAnimation => ({
  format: 'edi-animation',
  version: 1,
  title: name,
  url: `https://media.example.com/${name}.edi-animation.json`,
  bytes: 1234,
  sha256: 'a'.repeat(64),
  poster: {
    url: `https://media.example.com/${name}.png`,
    width: 512,
    height: 512,
    sha256: 'b'.repeat(64),
  },
})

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

const chest = { state: 'fechado' as const, xp: 50, coins: 30 }
const track = (withUnits: boolean): LearnerTrackView => ({
  id: 't',
  name: 'Criação de Jogos · Faísca',
  objective: 'Mexa nos blocos.',
  areaSlug: 'criacao-de-jogos',
  ageBand: 'faisca',
  goals: [],
  items: [item('um', true), item('dois'), item('tres')],
  done: 1,
  total: 3,
  ...(withUnits
    ? {
        units: [
          {
            id: 'u1',
            title: 'Primeiros passos',
            summary: 'Mover o herói.',
            animation: art('nave'),
            start: 0,
            count: 2,
            done: 1,
            chest,
          },
          { id: 'u2', title: 'Placar', start: 2, count: 1, done: 0, chest },
        ],
      }
    : {}),
})

test('cada unidade abre com título, resumo e a animação ao lado; sem animação, só o texto', () => {
  const view = render(<FaiscaTrilha track={track(true)} viewerId="v" readOnly />)
  const corpo = view.container.querySelectorAll('[data-trail-body]')
  expect(corpo).toHaveLength(2)
  expect(view.getByText('Mover o herói.')).toBeTruthy()
  expect(view.getByText('Primeiros passos')).toBeTruthy()
  expect(view.getByText('Placar')).toBeTruthy()
  // Só a primeira unidade tem animação (à esquerda; a segunda alternaria para a direita).
  const arte = view.container.querySelectorAll('[data-trail-art]')
  expect(arte).toHaveLength(1)
  expect(arte[0]?.className.includes('kids-trail-art--left')).toBe(true)
  // As figuras fixas saíram (o gatinho era uma <img> e o Zappy, o mascote).
  expect(view.container.querySelector('img[src*="gato"]') === null).toBe(true)
})

test('trilha antiga (sem unidades): o caminho de sempre, sem figura fixa nem animação', () => {
  const view = render(<FaiscaTrilha track={track(false)} viewerId="v" readOnly />)
  expect(view.container.querySelectorAll('[data-trail-body]')).toHaveLength(0)
  expect(view.container.querySelectorAll('[data-trail-art]')).toHaveLength(0)
  expect(view.container.querySelector('img[src*="gato"]') === null).toBe(true)
  expect(view.getByText('Curso dois')).toBeTruthy()
})
