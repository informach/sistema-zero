import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import { comunidadeContinuarUrl } from '@sistemazero/member-shell/lib/kids-links'
import type { ProfileAllowance } from '@sistemazero/member-shell/lib/profile-allowance'
import type { StudyGrantView } from '@sistemazero/member-shell/lib/study-access'
import { StudyRequestError } from '@sistemazero/member-shell/lib/study-request'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { parentDashboardFixture } from '../../core/tests/fixtures/parent-dashboard'
import { archiveProfile } from '../src/app/(app)/minha-familia/_components/remove-profile'
import {
  ChildClient,
  type ChildTab,
} from '../src/app/(app)/minha-familia/crianca/[id]/child-client'
import { FamilyClient } from '../src/app/(app)/minha-familia/criancas/family-client'
import { PARENT_SECTIONS } from '../src/app/(app)/minha-familia/parent-routes'
import { FamilyProfileAccess } from '../src/components/familia/parents/profiles-unavailable'
import type { ProfileView } from '../src/lib/types'

/**
 * A área dos pais no Família (veio do Kids em 12/2026, proposta Família 1.6): o Resumo de "Minha
 * família", a página Crianças e a página de cada filho. O guia v3 dos pais (o passo a passo de
 * preparar o acesso e os seus eventos) ficou no Kids e não veio para o Resumo.
 */

const originalFetch = globalThis.fetch
const profileId = '11111111-1111-4111-8111-111111111111'
const DAY = 86_400_000
const andre: ProfileView = {
  id: profileId,
  name: 'André',
  avatarUrl: null,
  whatsapp: null,
  birthDate: null,
  publicProfileEnabled: false,
  sortOrder: 0,
}
function grant(over: Partial<StudyGrantView> = {}): StudyGrantView {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    profileId,
    label: 'Computador de casa',
    expiresAt: new Date(Date.now() + 60 * DAY).toISOString(),
    revokedAt: null,
    lastUsedAt: null,
    ...over,
  }
}
const stats: ParentDashboard = {
  ...parentDashboardFixture(profileId),
  gamification: { state: 'recorded', xp: 1240, streak: { current: 5, best: 9 } },
  counts: { badges: 8, coursesInProgress: 1, coursesCompleted: 2, submissions: 3 },
  week: {
    xpEarned: 90,
    lessonsCompleted: 3,
    quizzesPassed: 1,
    badgesUnlocked: 1,
    submissionsSubmitted: 0,
  },
}

/** Fetch de mentira: responde as listas pedidas. */
function install(
  grants: () => StudyGrantView[] = () => [],
  children: ParentDashboard[] | null = [],
) {
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL) => {
      const path = String(input)
      if (path.includes('/api/study/grants?')) return Response.json({ grants: grants() })
      if (path.includes('children-stats'))
        return children ? Response.json({ children }) : Response.json({}, { status: 503 })
      return Response.json({}, { status: 503 })
    }),
    { preconnect: originalFetch.preconnect },
  )
}
afterEach(() => {
  globalThis.fetch = originalFetch
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

function renderFamily({
  profiles = [andre],
  access,
  allowance = { kind: 'limited', maxProfiles: 2 },
}: {
  profiles?: ProfileView[]
  access?: Record<string, StudyGrantView[] | null>
  allowance?: ProfileAllowance
} = {}) {
  // Redesenho do Realizador (12/12/2026): Resumo e Crianças viraram uma tela só (`FamilyClient`).
  return render(
    <FamilyClient
      parentName="Helena"
      profiles={profiles}
      avatarPhotoByProfile={{}}
      profileAllowance={allowance}
      access={access ?? {}}
    />,
  )
}

/** A página Família (redesenho de 14/11/2026): os cartões dos filhos e o limite do plano. */
function renderFamilyPage({
  profiles = [andre],
  access = {},
  allowance = { kind: 'limited', maxProfiles: 2 },
  studentDestination,
}: {
  profiles?: ProfileView[]
  access?: Record<string, StudyGrantView[] | null>
  allowance?: ProfileAllowance
  studentDestination?: string
} = {}) {
  return render(
    <FamilyClient
      parentName="Helena"
      profiles={profiles}
      profileAllowance={allowance}
      avatarPhotoByProfile={{}}
      access={access}
      studentDestination={studentDestination}
    />,
  )
}

describe('Minha família: as crianças numa tela só', () => {
  test('o menu de "Minha família" leva às partes e acende Crianças', async () => {
    install()
    renderFamily({ access: { [profileId]: [grant()] } })
    const nav = screen.getByRole('navigation', { name: 'Minha família' })
    for (const section of PARENT_SECTIONS)
      expect(within(nav).getByRole('link', { name: section.label }).getAttribute('href')).toBe(
        section.href,
      )
    expect(within(nav).getByRole('link', { name: 'Responsáveis' }).getAttribute('href')).toBe(
      '/minha-familia/responsaveis',
    )
    expect(within(nav).getByRole('link', { name: 'Crianças' }).getAttribute('aria-current')).toBe(
      'page',
    )
    expect(within(nav).getByRole('link', { name: 'Duplas' }).getAttribute('href')).toBe(
      '/minha-familia/duplas',
    )
    // A área da criança é a entrega do aparelho (fecha a área adulta), nunca um link para o Kids.
    expect(screen.queryByRole('link', { name: 'Ir para a área da criança' }) === null).toBe(true)
    expect(screen.getByRole('button', { name: 'Ir para a área da criança' })).toBeTruthy()
  })

  test('o que pede ação vem primeiro: sem aparelho, vencendo e vencido', () => {
    install()
    const view = renderFamily({ access: { [profileId]: [] } })
    let attention = screen.getByRole('region', { name: 'Precisa da sua atenção' })
    expect(within(attention).getByText('André ainda não tem aparelho autorizado.')).toBeTruthy()
    expect(
      within(attention).getByRole('link', { name: 'Preparar acesso' }).getAttribute('href'),
    ).toBe(`/minha-familia/crianca/${profileId}?aba=aparelhos`)
    view.unmount()
    renderFamily({
      access: { [profileId]: [grant({ expiresAt: new Date(Date.now() + 3 * DAY).toISOString() })] },
    })
    attention = screen.getByRole('region', { name: 'Precisa da sua atenção' })
    expect(within(attention).getByText(/no aparelho Computador de casa termina em/)).toBeTruthy()
    expect(within(attention).getByRole('link', { name: 'Renovar prazo' })).toBeTruthy()
  })

  test('o cartão do filho avisa o vencimento e mostra a semana', async () => {
    install(() => [], [stats])
    renderFamilyPage({
      access: { [profileId]: [grant({ expiresAt: new Date(Date.now() + 3 * DAY).toISOString() })] },
    })
    const card = screen.getByRole('heading', { name: 'André' }).closest('li') as HTMLElement
    expect(within(card).getByText('Vence em breve')).toBeTruthy()
    expect(within(card).getByText(/Computador de casa: até/)).toBeTruthy()
    expect(await within(card).findByText('1.240')).toBeTruthy()
    expect(within(card).getByText(/3 aulas concluídas e 1 medalha nova\./)).toBeTruthy()
    expect(
      within(card)
        .getByRole('link', { name: /Acesso nos aparelhos/ })
        .getAttribute('href'),
    ).toBe(`/minha-familia/crianca/${profileId}?aba=aparelhos`)
    expect(
      within(card)
        .getByRole('link', { name: /Ver a página de André/ })
        .getAttribute('href'),
    ).toBe(`/minha-familia/crianca/${profileId}`)
  })

  test('o cartão diz Vencido quando nenhum acesso segue valendo', () => {
    install()
    renderFamilyPage({
      access: { [profileId]: [grant({ expiresAt: new Date(Date.now() - DAY).toISOString() })] },
    })
    expect(screen.getByText('Vencido')).toBeTruthy()
  })

  test('a aula do link que trouxe o responsável segue até a página do filho', () => {
    install()
    renderFamilyPage({
      access: { [profileId]: [grant()] },
      studentDestination: '/cursos/cade/aulas/1',
    })
    expect(screen.getByRole('link', { name: /Acesso nos aparelhos/ }).getAttribute('href')).toBe(
      `/minha-familia/crianca/${profileId}?aba=aparelhos&aluno=%2Fcursos%2Fcade%2Faulas%2F1`,
    )
  })

  test('a primeira vaga da compra familiar independe do limite individual', () => {
    install()
    const page = renderFamilyPage({ profiles: [], allowance: { kind: 'none' } })
    for (const name of ['Adicionar pela família', 'confira as vagas da família']) {
      expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(
        '/minha-familia/criancas/nova',
      )
    }
    expect(screen.queryByText(/não inclui novos perfis/)).toBeNull()
    expect(screen.queryByRole('link', { name: /Comunidade dos Criadores/ })).toBeNull()
    page.unmount()
    render(<FamilyProfileAccess />)
    expect(screen.getByRole('link', { name: 'Consultar planos' }).getAttribute('href')).toBe(
      '/conta/assinar',
    )
    expect(screen.getByRole('link', { name: 'Ver vagas da família' }).getAttribute('href')).toBe(
      '/minha-familia/criancas/nova',
    )
  })

  test('o limite de perfis explica o plano e oferece o caminho', () => {
    install()
    const free = renderFamilyPage({ allowance: { kind: 'limited', maxProfiles: 2 } })
    expect(screen.getByRole('link', { name: /Adicionar filho/ }).getAttribute('href')).toBe(
      '/minha-familia/nova-crianca',
    )
    expect(screen.getByText('Seu plano tem 2 perfis. Você usa 1.')).toBeTruthy()
    free.unmount()
    const unlimited = renderFamilyPage({ allowance: { kind: 'unlimited' } })
    expect(screen.getByText('Perfis ilimitados neste acesso.')).toBeTruthy()
    unlimited.unmount()
    const atLimit = renderFamilyPage({ allowance: { kind: 'limited', maxProfiles: 1 } })
    expect(screen.queryByRole('link', { name: /Adicionar filho/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'amplie o seu acesso' }).getAttribute('href')).toBe(
      comunidadeContinuarUrl('pais-limite-perfis'),
    )
    atLimit.unmount()
    // No teto da Comunidade (o assinante), assinar de novo não abre vaga: o caminho é o Atendimento.
    const comunidade = renderFamilyPage({
      profiles: [andre, { ...andre, id: 'outra-crianca', name: 'Bia' }],
      allowance: { kind: 'limited', maxProfiles: 2 },
    })
    expect(screen.queryByRole('link', { name: 'amplie o seu acesso' })).toBeNull()
    expect(
      screen.getByRole('link', { name: 'fale com a gente no Atendimento' }).getAttribute('href'),
    ).toBe('/ajuda')
    comunidade.unmount()
    renderFamilyPage({ allowance: { kind: 'unavailable' } })
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
  })
})

describe('a página do filho', () => {
  function renderChild(initialTab: ChildTab = 'aparelhos') {
    return render(
      <ChildClient
        accountId="parent"
        parentName="Helena"
        profile={andre}
        photoUrl={null}
        initialTab={initialTab}
      />,
    )
  }

  test('o primeiro acesso pendente não vira progresso zerado nem falha genérica', async () => {
    globalThis.fetch = Object.assign(
      mock(async () =>
        Response.json(
          { error: { code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' } },
          { status: 409 },
        ),
      ),
      { preconnect: originalFetch.preconnect },
    )
    renderChild('progresso')
    expect(await screen.findByText(/abra o Kids com ele/)).toBeTruthy()
    expect(screen.queryByText('Esta semana')).toBeNull()
  })

  test('as abas trocam entre aparelhos e progresso, e o endereço acompanha', async () => {
    install(() => [], [stats])
    renderChild()
    expect(screen.getByRole('tab', { name: /Aparelhos/ }).getAttribute('aria-selected')).toBe(
      'true',
    )
    fireEvent.click(screen.getByRole('tab', { name: /Progresso/ }))
    expect(await screen.findByText('Esta semana')).toBeTruthy()
    expect(window.location.search).toBe('')
    fireEvent.click(screen.getByRole('tab', { name: /Aparelhos/ }))
    expect(window.location.search).toBe('?aba=aparelhos')
  })

  test('as abas: Progresso, Aparelhos, Limites, Autorizações, No jogo e Perfil', () => {
    install()
    renderChild('progresso')
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Progresso',
      'Aparelhos',
      'Limites',
      'Autorizações',
      'No jogo',
      'Perfil',
    ])
  })

  test('as setas trocam de aba e os painéis ficam montados', async () => {
    install(() => [grant()], [stats])
    renderChild()
    const aparelhos = screen.getByRole('tab', { name: /Aparelhos/ })
    expect(aparelhos.getAttribute('tabindex')).toBe('0')
    fireEvent.keyDown(aparelhos, { key: 'ArrowLeft' })
    const progresso = screen.getByRole('tab', { name: /Progresso/ })
    expect(progresso.getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(progresso)
    // O painel de aparelhos segue montado (escondido): trocar de aba não apaga o código gerado.
    const painelAparelhos = document.getElementById('painel-aparelhos') as HTMLElement
    expect(painelAparelhos.hidden).toBe(true)
    expect(await within(painelAparelhos).findByText('Computador de casa')).toBeTruthy()
    fireEvent.keyDown(progresso, { key: 'End' })
    expect(screen.getByRole('tab', { name: /Perfil/ }).getAttribute('aria-selected')).toBe('true')
  })

  test('com a aula do link, a volta à Família a leva junto', () => {
    install()
    render(
      <ChildClient
        accountId="parent"
        parentName="Helena"
        profile={andre}
        photoUrl={null}
        initialTab="aparelhos"
        studentDestination="/cursos/cade/aulas/1"
      />,
    )
    expect(screen.getByRole('link', { name: 'Família' }).getAttribute('href')).toBe(
      '/minha-familia/criancas?aluno=%2Fcursos%2Fcade%2Faulas%2F1',
    )
  })

  test('perfil antigo sem data de nascimento: o aviso pede a data e abre a aba Perfil', () => {
    install()
    renderChild()
    expect(
      screen.getByText(
        'Falta a data de nascimento de André. Com ela, a nossa equipe sabe a idade e avisamos você quando André fizer 18 anos.',
      ),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Informar a data' }))
    expect(screen.getByRole('tab', { name: /Perfil/ }).getAttribute('aria-selected')).toBe('true')
    expect(window.location.search).toBe('?aba=perfil')
    expect(screen.queryByRole('region', { name: 'Aviso dos 18 anos' })).toBeNull()
  })

  test('aos 18 anos o perfil segue e o aviso mostra a área adulta e o arquivamento', async () => {
    const calls: Array<{ path: string; method: string }> = []
    install()
    const listas = globalThis.fetch
    globalThis.fetch = Object.assign(
      mock(async (input: RequestInfo | URL, init?: RequestInit) => {
        const path = String(input)
        const method = init?.method ?? 'GET'
        calls.push({ path, method })
        if (method === 'DELETE') return new Response(null, { status: 409 })
        return listas(input, init)
      }),
      { preconnect: originalFetch.preconnect },
    )
    const year = new Date().getFullYear() - 19
    render(
      <ChildClient
        accountId="parent"
        parentName="Helena"
        profile={{ ...andre, birthDate: `${year}-01-01` }}
        photoUrl={null}
        initialTab="aparelhos"
      />,
    )
    const aviso = screen.getByRole('region', { name: 'Aviso dos 18 anos' })
    expect(aviso.textContent).toContain(
      'André fez 18 anos. O perfil Kids continua funcionando enquanto a sua assinatura estiver ativa, com os projetos que já estão aqui. Agora André também pode ter uma conta própria na área adulta, que começa nova e usa o mesmo Estúdio.',
    )
    expect(
      within(aviso)
        .getByRole('link', { name: /Conhecer a área adulta/ })
        .getAttribute('href'),
    ).toBe(
      'https://sistemazero.com.br/pro/comunidade-dos-criadores/oferta/continuar?utm_source=plataforma&utm_medium=app&utm_content=pais-perfil-18',
    )
    expect(screen.queryByText(/Informe a data de nascimento/)).toBeNull()
    // Arquivar passa pela MESMA confirmação do editor antes de qualquer pedido.
    fireEvent.click(within(aviso).getByRole('button', { name: 'Arquivar perfil' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Arquivar perfil')).toBeTruthy()
    expect(dialog.textContent).toContain(
      'Arquivar o perfil de André? Ele sai da sua conta e libera a vaga do plano, e André deixa de entrar com ele. O progresso e os projetos ficam guardados, mas não aparecem mais na plataforma.',
    )
    // O perfil de quem fez 18 anos não é chamado de criança.
    expect(dialog.textContent).not.toContain('criança')
    expect(calls.some((call) => call.method === 'DELETE')).toBe(false)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Arquivar' }))
    await waitFor(() =>
      expect(calls).toContainEqual({ path: `/api/profiles/${profileId}`, method: 'DELETE' }),
    )
  })

  test('arquivar com login antigo leva o código do servidor (o atalho "Entrar de novo")', async () => {
    globalThis.fetch = Object.assign(
      mock(async () =>
        Response.json({ error: { code: 'PARENT_REAUTH_REQUIRED' } }, { status: 403 }),
      ),
      { preconnect: originalFetch.preconnect },
    )
    const reauth = await archiveProfile(profileId).catch((error: unknown) => error)
    expect(reauth).toBeInstanceOf(StudyRequestError)
    expect((reauth as StudyRequestError).code).toBe('PARENT_REAUTH_REQUIRED')

    globalThis.fetch = Object.assign(
      mock(async () => new Response('<html>erro</html>', { status: 502 })),
      { preconnect: originalFetch.preconnect },
    )
    const failed = await archiveProfile(profileId).catch((error: unknown) => error)
    expect(failed).toBeInstanceOf(StudyRequestError)
    expect((failed as StudyRequestError).code).toBe('PROFILE_ARCHIVE_FAILED')
    expect((failed as StudyRequestError).message).toBe(
      'Não foi possível arquivar o perfil. Tente novamente.',
    )
  })

  test('volta à Família, e editar o perfil abre a aba Perfil', () => {
    install()
    renderChild()
    expect(screen.getByRole('link', { name: 'Família' }).getAttribute('href')).toBe(
      '/minha-familia/criancas',
    )
    fireEvent.click(screen.getByRole('button', { name: /Editar perfil/ }))
    expect(screen.getByRole('tab', { name: /Perfil/ }).getAttribute('aria-selected')).toBe('true')
    expect(window.location.search).toBe('?aba=perfil')
  })
})

test('um perfil da conta recebe pedidos do Mural sem buscar convites ou consentimentos da guarda', async () => {
  install()
  renderFamily()
  const paths = () =>
    (globalThis.fetch as unknown as { mock: { calls: [string][] } }).mock.calls.map(([url]) =>
      String(url),
    )
  await waitFor(() => expect(paths().some((path) => path.endsWith('/mural-pedidos'))).toBe(true))
  expect(
    paths().some((path) => path.includes('/guardians') || path.includes('/consents/changes')),
  ).toBe(false)
})
