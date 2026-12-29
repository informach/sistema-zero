import { AGE_BAND_DEFINITIONS, type AgeBand } from '@sistemazero/core/age-bands'
import type { ContaDoMenu } from '../../src/components/kids/moldura/menu-da-conta'
export function contaDe(faixa: AgeBand): ContaDoMenu {
  return {
    user: {
      id: '11111111-1111-4111-8111-111111111111',
      email: '',
      firstName: faixa === 'realizador' ? 'Débora' : 'Debinha',
      lastName: '',
      role: 'customer',
      status: 'active',
      avatarUrl: null,
      activeProfile: { accountId: '22222222-2222-4222-8222-222222222222', name: 'Debinha' },
    },
    gamification: {
      xp: 1240,
      streak: { current: 12, best: 20, activeToday: true },
      badges: [],
      level: null,
      coins: { balance: 340 },
      ranking: { position: 4, total: 80 },
    } as unknown as ContaDoMenu['gamification'],
    familiaHref: 'https://familia.example/minha-familia',
    faixaNome: AGE_BAND_DEFINITIONS[faixa].defaultName,
    faixa,
  }
}
