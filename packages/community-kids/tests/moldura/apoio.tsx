import { mock } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { type ReactNode, useContext } from 'react'
import { FocusModeProvider } from '@/components/kids/focus-mode'
import type { ContaDoMenu } from '@/components/kids/moldura/menu-da-conta'
import { KidsTeacherUnreadProvider } from '@/components/kids/teacher-unread-provider'
import type { GamificationMeView, SessionUserWithAvatar } from '@/lib/types'

/**
 * A rota dos testes do menu vem do contexto do Next, não de um caminho fixo. ⚠️ `mock.module` vale
 * para TODO arquivo seguinte no Bun: chame no `beforeAll` e o que ela devolve no `afterAll`.
 */
export async function rotaDoContexto(): Promise<() => void> {
  const deAntes = { ...(await import('next/navigation')) }
  mock.module('next/navigation', () => ({
    ...deAntes,
    usePathname: () => useContext(PathnameContext),
    useRouter: () => useContext(AppRouterContext),
  }))
  return () => {
    mock.module('next/navigation', () => deAntes)
  }
}

const router = {
  push() {},
  replace() {},
  refresh() {},
  prefetch() {},
  back() {},
  forward() {},
} as never

export const CRIANCA: SessionUserWithAvatar = {
  id: '11111111-1111-4111-8111-111111111111',
  email: '',
  firstName: 'Debinha',
  lastName: '',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
  activeProfile: { accountId: '22222222-2222-4222-8222-222222222222', name: 'Debinha' },
  kids: { kind: 'student', sessionId: 'sessao-1' } as SessionUserWithAvatar['kids'],
}

export const NUMEROS = {
  xp: 1240,
  streak: { current: 4, best: 9, activeToday: true },
  badges: [],
  level: null,
  coins: { balance: 30 },
} as unknown as GamificationMeView

export function contaDe(faixa: AgeBand | null, mais: Partial<ContaDoMenu> = {}): ContaDoMenu {
  return {
    user: CRIANCA,
    gamification: NUMEROS,
    familiaHref: 'https://familia.example/minha-familia',
    faixaNome: null,
    faixa,
    ...mais,
  }
}

export function Moldura({ rota = '/', children }: { rota?: string; children: ReactNode }) {
  return (
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value={rota}>
        <KidsTeacherUnreadProvider viewerId={CRIANCA.id}>
          <FocusModeProvider viewerId={CRIANCA.id}>{children}</FocusModeProvider>
        </KidsTeacherUnreadProvider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}
