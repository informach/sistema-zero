import { afterEach, describe, expect, test } from 'bun:test'
import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { parentDashboardFixture } from '../../core/tests/fixtures/parent-dashboard'
import { GuardedChildProgress } from '../src/app/(app)/minha-familia/_components/guarded-child-progress'
import { GuardedChildClient } from '../src/app/(app)/minha-familia/crianca/[id]/guarded-child-client'
import { FamilyClient } from '../src/app/(app)/minha-familia/criancas/family-client'
import { ParentsClient } from '../src/app/(app)/minha-familia/parents-client'

const id = '11111111-1111-4111-8111-111111111111'
const guardianId = '22222222-2222-4222-8222-222222222222'
const profile: GuardedProfileSummary = {
  profileId: id,
  label: 'Sofia',
  avatarUrl: null,
  admission: 'ready',
  custodyKind: 'family_account',
  guardian: { role: 'companion', permissions: ['read_progress'], authorizationVersion: 2 },
}
const originalFetch = globalThis.fetch
let paths: string[] = []
function install() {
  paths = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const path = String(input)
      paths.push(path)
      if (path.endsWith('/controls')) return Response.json({ controls: DEFAULT_PARENT_CONTROLS })
      return Response.json({}, { status: 503 })
    },
    { preconnect: originalFetch.preconnect },
  )
}
afterEach(() => {
  globalThis.fetch = originalFetch
  window.history.replaceState(null, '', '/')
})

describe('percurso parental por guarda', () => {
  test('responsável acompanhante com organização abre o mesmo cadastro canônico', async () => {
    install()
    render(
      <GuardedChildClient
        accountId={guardianId}
        profile={{
          ...profile,
          guardian: { ...profile.guardian, permissions: ['organize_activities'] },
        }}
        initialTab="perfil"
        dashboard={null}
      />,
    )
    await waitFor(() => expect(paths.includes(`/api/familia/children/${id}/cadastro`)).toBe(true))
    expect(screen.queryByText('Seu acompanhamento') === null).toBe(true)
    expect(paths.some((path) => path.startsWith('/api/profiles/'))).toBe(false)
  })

  test('B acompanha progresso sem compra, cadastro privado, controles ou acesso a aparelhos', () => {
    install()
    const dashboard = ParentDashboardSchema.parse({
      ...parentDashboardFixture(id),
      counts: { badges: 7, coursesInProgress: 2, coursesCompleted: 3, submissions: 4 },
    })
    render(
      <GuardedChildClient
        accountId={guardianId}
        profile={profile}
        initialTab="progresso"
        dashboard={{ kind: 'ok', value: dashboard }}
      />,
    )
    expect(screen.getByRole('region', { name: 'No total' }).textContent).toContain(
      'Cursos concluídos3',
    )
    expect(screen.getByText(/XP e dias seguidos ainda não têm registro/)).toBeTruthy()
    expect(screen.queryByRole('tab', { name: 'Aparelhos' }) === null).toBe(true)
    expect(screen.queryByRole('tab', { name: 'Limites' }) === null).toBe(true)
    expect(screen.queryByLabelText('Nome completo da criança') === null).toBe(true)
    fireEvent.click(screen.getByRole('tab', { name: 'Perfil' }))
    expect(screen.getByText('Seu acompanhamento')).toBeTruthy()
    // Jogos, o que a criança contou, os desenhos e os testes das aulas têm fonte parental própria e não abrem cadastro,
    // aparelhos ou cobrança.
    expect(
      paths.every(
        (path) =>
          path.startsWith('/api/familia/learners?') ||
          path === `/api/familia/children/${id}/games` ||
          path === `/api/familia/children/${id}/lesson-notes` ||
          path === `/api/familia/children/${id}/lesson-drawings` ||
          path === `/api/familia/children/${id}/investigations`,
      ),
    ).toBe(true)
  })

  test('abas respeitam a delegação e têm navegação por teclado sem entrar em uma ação recusada', async () => {
    install()
    const limited: GuardedProfileSummary = {
      ...profile,
      guardian: { ...profile.guardian, permissions: ['manage_consents'] },
    }
    render(
      <GuardedChildClient
        accountId={guardianId}
        profile={limited}
        initialTab="progresso"
        dashboard={null}
      />,
    )
    const limits = screen.getByRole('tab', { name: 'Limites' })
    expect(limits.getAttribute('aria-selected')).toBe('true')
    expect(screen.queryByRole('tab', { name: 'Progresso' }) === null).toBe(true)
    await screen.findByRole('switch', { name: /conversar com o Zappy/ })
    fireEvent.keyDown(limits, { key: 'ArrowRight' })
    // Redesenho do Realizador (12/12/2026): Autorizações é a aba depois de Limites.
    const authorizations = screen.getByRole('tab', { name: 'Autorizações' })
    expect(authorizations.getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(authorizations, { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: 'Perfil' }).getAttribute('aria-selected')).toBe('true')
    expect(paths.some((path) => /\/usage$|\/cadastro$|children-stats|\/grants/.test(path))).toBe(
      false,
    )
  })

  for (const role of ['principal', 'companion'] as const) {
    test(`consulta as pendências permitidas para ${role} com gestão de consentimentos`, () => {
      install()
      render(
        <FamilyClient
          parentName="Bia"
          profiles={[]}
          guardedProfiles={[
            {
              ...profile,
              guardian: { ...profile.guardian, role, permissions: ['manage_consents'] },
            },
          ]}
          profileAllowance={{ kind: 'none' }}
          avatarPhotoByProfile={{}}
          access={{}}
        />,
      )
      expect(paths.some((path) => path.endsWith('/mural-pedidos'))).toBe(true)
      expect(paths.some((path) => path.endsWith('/consents/changes'))).toBe(true)
      expect(paths.some((path) => path.includes('/guardians?'))).toBe(role === 'principal')
    })
  }

  test('Família não transforma quantidade de crianças acompanhadas em vagas pagas', () => {
    install()
    render(
      <FamilyClient
        parentName="Bia"
        profiles={[]}
        guardedProfiles={[profile]}
        profileAllowance={{ kind: 'none' }}
        avatarPhotoByProfile={{}}
        access={{}}
      />,
    )
    expect(screen.getByRole('link', { name: /Ver a página de Sofia/ }).getAttribute('href')).toBe(
      `/minha-familia/crianca/${id}`,
    )
    expect(screen.getByRole('link', { name: 'Adicionar pela família' }).getAttribute('href')).toBe(
      '/minha-familia/criancas/nova',
    )
    expect(screen.queryByText(/Seu plano tem|Você usa|Nenhum perfil liberado/) === null).toBe(true)
    // Quem acompanha o progresso vê os números da criança da guarda nova (07/12/2026); o limite do
    // Arquipélago e as vagas do plano antigo continuam fora.
    expect(paths.some((path) => path.includes('children-stats'))).toBe(true)
    expect(paths.some((path) => path.includes('arquipelago'))).toBe(false)
    expect(paths.some((path) => /mural-pedidos|consents|guardians/.test(path))).toBe(false)
  })

  test('Início mostra a criança guardada sem orientar o convidado a criar um primeiro perfil', () => {
    install()
    render(
      <ParentsClient
        accountId={guardianId}
        parentName="Bia"
        initialProfiles={[]}
        guardedProfiles={[profile]}
        profileAllowance={{ kind: 'none' }}
        avatarPhotoByProfile={{}}
      />,
    )
    // Com o acompanhamento do progresso, a linha é a mesma do formato antigo (nome e semana).
    expect(screen.getByRole('link', { name: /Sofia/ }).getAttribute('href')).toBe(
      `/minha-familia/crianca/${id}`,
    )
    expect(screen.queryByText(/Vamos preparar a primeira entrada|Comece criando/) === null).toBe(
      true,
    )
    expect(paths.some((path) => path.includes('children-stats'))).toBe(true)
  })

  test('sem acompanhar o progresso, a criança da guarda nova fica só com a identidade', () => {
    install()
    const companion: GuardedProfileSummary = {
      ...profile,
      guardian: { ...profile.guardian, permissions: ['organize_activities'] },
    }
    render(
      <ParentsClient
        accountId={guardianId}
        parentName="Bia"
        initialProfiles={[]}
        guardedProfiles={[companion]}
        profileAllowance={{ kind: 'none' }}
        avatarPhotoByProfile={{}}
      />,
    )
    expect(
      screen.getByRole('link', { name: /Sofia Responsável acompanhante/ }).getAttribute('href'),
    ).toBe(`/minha-familia/crianca/${id}`)
    expect(paths.some((path) => path.includes('children-stats'))).toBe(false)
  })
})

describe('relatório mínimo sem valores inventados', () => {
  for (const kind of ['unavailable', 'pending', 'forbidden'] as const)
    test(`${kind} é um estado próprio, sem estatísticas preenchidas com zeros`, () => {
      render(<GuardedChildProgress name="Sofia" read={{ kind }} canEditDetails={false} />)
      expect(screen.queryByRole('region', { name: 'No total' }) === null).toBe(true)
      expect(screen.getByRole('status')).toBeTruthy()
      expect(screen.queryByRole('button', { name: 'Tentar de novo' }) !== null).toBe(
        kind !== 'forbidden',
      )
    })

  test('zero registrado, recortes e prática de habilidade preservam seus significados', () => {
    const value = ParentDashboardSchema.parse({
      ...parentDashboardFixture(id),
      gamification: { state: 'recorded', xp: 0, streak: { current: 0, best: 0 } },
      skills: { week: [], month: [{ skill: 'testar', count: 3 }], highlight: null },
      limits: { skills: true, topics: true },
    })
    render(
      <GuardedChildProgress name="Sofia" read={{ kind: 'ok', value }} canEditDetails={false} />,
    )
    expect(screen.queryByText(/XP e dias seguidos ainda não têm registro/) === null).toBe(true)
    expect(screen.getByText(/não mede o quanto sabe/)).toBeTruthy()
    expect(screen.getByText(/mapa de habilidades mostra um recorte/)).toBeTruthy()
    expect(screen.getByText(/lista mostra um recorte das aulas/)).toBeTruthy()
    expect(screen.getByRole('region', { name: 'No total' }).textContent).toContain('XP0')
  })
})
