import { afterEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { creatorCurriculumFixture } from '../../core/tests/fixtures/creator-curriculum'
import { creatorJourneyPath, creatorJourneyTab } from '../src/lib/creator-journey-path'
import { DEFAULT_PLATFORM } from '../src/lib/platform'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

const replaced: string[] = []
const nextNavigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nextNavigation,
  useRouter: () => ({
    back: () => {},
    forward: () => {},
    prefetch: () => {},
    push: () => {},
    refresh: () => {},
    replace: (path: string) => replaced.push(path),
  }),
}))

const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { CreatorJourneyWorkspace } = await import(
  '../src/app/admin/professor/jornada/creator-journey-workspace'
)
const { PlatformProvider } = await import('../src/components/admin/platform-provider')
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('endereço do editor único (J6)', () => {
  test('os endereços antigos levam a preparação, o posto e a aba', () => {
    expect(creatorJourneyPath({})).toBe('/admin/professor/jornada')
    expect(creatorJourneyPath({ preparacao: 'p-1', posto: 'coder', outro: 'x' })).toBe(
      '/admin/professor/jornada?preparacao=p-1&posto=coder',
    )
    expect(creatorJourneyPath({ preparacao: ['p-2'] }, 'familia')).toBe(
      '/admin/professor/jornada?aba=familia&preparacao=p-2',
    )
    expect(creatorJourneyTab('previas')).toBe('previas')
    expect(creatorJourneyTab('qualquer')).toBe('editar')
  })
})

describe('editor único da Jornada (J6)', () => {
  test('as prévias mostram a mesma revisão em cada app, e o Escola em preparação', async () => {
    const curriculum = creatorCurriculumFixture()
    const stage = curriculum.stages[0]!
    const courses = [
      {
        id: stage.base2dCourseId,
        title: 'Base 2D da Jornada',
        status: 'published',
        origin: 'shared_journey',
        destination: null,
      },
      {
        id: stage.base3dCourseId,
        title: 'Base 3D só do Kids',
        status: 'published',
        origin: 'app_specific',
        destination: 'kids',
      },
    ]
    globalThis.fetch = (async (url: string) => {
      const href = String(url)
      if (href.includes('/journey/kids')) return Response.json({ policy: { curriculum } })
      if (href.includes('/api/members/courses'))
        return Response.json({ items: courses, total: courses.length })
      return Response.json({})
    }) as unknown as typeof fetch
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    const button = (text: string) =>
      [...container.querySelectorAll('button')].find((item) => item.textContent?.trim() === text)
    try {
      await act(async () =>
        root.render(
          <PlatformProvider initialPlatform={DEFAULT_PLATFORM}>
            <CreatorJourneyWorkspace initialTab="previas" />
          </PlatformProvider>,
        ),
      )
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
      expect(container.textContent).toContain('Quem recebe esta revisão')
      expect(container.textContent).toContain('A prévia não grava progresso, XP, certificado')
      const row = (title: string) =>
        [...container.querySelectorAll('li')].find((item) => item.textContent?.includes(title))
          ?.textContent ?? ''
      expect(row('Base 2D da Jornada')).toContain('Aparece')
      expect(row('Base 3D só do Kids')).toContain('Aparece')
      await act(async () => button('Prévia Família')?.click())
      expect(row('Base 2D da Jornada')).toContain('Aparece')
      expect(row('Base 3D só do Kids')).toContain('Fora deste app')
      await act(async () => button('Prévia Escola')?.click())
      expect(container.textContent).toContain(
        'O app Escola e a licença escolar ainda não estão disponíveis',
      )
      // Trocar de aba guarda a aba no endereço.
      await act(async () => button('Regras do Família')?.click())
      expect(replaced.at(-1)).toBe('/admin/professor/jornada?aba=familia')
      // As abas ficam montadas: o editor da Jornada continua lá, só escondido.
      const editar = container.querySelector('#jornada-painel-editar') as HTMLElement
      expect(editar.hidden).toBe(true)
      expect(editar.childElementCount).toBeGreaterThan(0)
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })
})
