import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import {
  type ParentDashboard,
  ParentDashboardSchema,
} from '@sistemazero/core/family-identity/parent-dashboard'
import type { StudyGrantView } from '@sistemazero/member-shell/lib/study-access'
import { parentDashboardFixture } from '../../../core/tests/fixtures/parent-dashboard'
import { permissoesDaGuarda, TODAS_AS_PERMISSOES } from '../../src/lib/crianca-data'
import { FALHOU, lido } from '../../src/lib/home-data'
import type { AdultoDaCasa, VisaoCrianca, VisaoGeral } from '../../src/lib/minha-familia'
import type { PendingDecision } from '../../src/lib/pending-decisions'

/**
 * Dados de exemplo da visão geral de Minha família (Mesa da família, lote 3): os mesmos nomes e
 * números das pranchas Familia e FamiliaCelular (Theo, Sofia, Mariana e Rafael), já lidos como o
 * `readFamilyOverview` entrega. Servem ao teste da tela e à prova de navegador.
 */
export const THEO = '44444444-aaaa-4444-8444-444444444444'
export const SOFIA = '55555555-aaaa-4555-8555-555555555555'
export const MARIANA = '66666666-aaaa-4666-8666-666666666666'
export const RAFAEL = '77777777-aaaa-4777-8777-777777777777'

const DIA = 24 * 60 * 60 * 1000

export function semanaDe(profileId: string, aulas: number, medalhas = 0): ParentDashboard {
  return ParentDashboardSchema.parse({
    ...parentDashboardFixture(profileId),
    gamification: { state: 'recorded', xp: 1240, streak: { current: 4, best: 9 } },
    week: {
      xpEarned: 90,
      lessonsCompleted: aulas,
      quizzesPassed: 1,
      badgesUnlocked: medalhas,
      submissionsSubmitted: 0,
    },
  })
}

export function aparelho(
  profileId: string,
  label: string,
  diasParaVencer: number,
  now = Date.now(),
): StudyGrantView {
  return {
    id: `${profileId.slice(0, 8)}-bbbb-4bbb-8bbb-${String(diasParaVencer).padStart(12, '0')}`,
    profileId,
    label,
    expiresAt: new Date(now + diasParaVencer * DIA).toISOString(),
    revokedAt: null,
    lastUsedAt: null,
  }
}

export function theo(overrides: Partial<VisaoCrianca> = {}): VisaoCrianca {
  return {
    id: THEO,
    name: 'Theo',
    photoUrl: null,
    band: 'construtor',
    formato: 'perfil',
    permissoes: TODAS_AS_PERMISSOES,
    pendente: false,
    identidadePendente: false,
    stats: lido(semanaDe(THEO, 3, 1)),
    aparelhos: lido([]),
    limite: lido(90),
    escola: null,
    ...overrides,
  }
}

export function sofia(overrides: Partial<VisaoCrianca> = {}): VisaoCrianca {
  return {
    id: SOFIA,
    name: 'Sofia',
    photoUrl: null,
    band: 'explorador',
    formato: 'perfil',
    permissoes: TODAS_AS_PERMISSOES,
    pendente: false,
    identidadePendente: false,
    stats: lido(semanaDe(SOFIA, 2)),
    aparelhos: lido([aparelho(SOFIA, 'Tablet da sala', 3)]),
    limite: lido(60),
    escola: null,
    ...overrides,
  }
}

export const DECISOES: readonly PendingDecision[] = [
  {
    kind: 'aparelho',
    profileId: THEO,
    name: 'Theo',
    title: 'Theo ainda não tem aparelho autorizado.',
    action: 'Autorizar um aparelho',
  },
  { kind: 'mural', profileId: THEO, name: 'Theo', pedidoId: 'p1', titulo: 'Corrida no farol' },
  {
    kind: 'autorizacao',
    profileId: SOFIA,
    name: 'Sofia',
    purpose: 'social_publication',
  },
]

const VOCE: AdultoDaCasa = {
  userId: MARIANA,
  label: 'Mariana',
  voce: true,
  aceitouEm: null,
  criancas: [THEO, SOFIA].map((profileId) => ({
    profileId,
    name: profileId === THEO ? 'Theo' : 'Sofia',
    role: 'principal' as const,
    state: 'active' as const,
    current: true,
    permissions: TODAS_AS_PERMISSOES.lista,
  })),
}
export const ADULTOS: readonly AdultoDaCasa[] = [
  VOCE,
  {
    userId: RAFAEL,
    label: 'Rafael',
    voce: false,
    aceitouEm: '2026-12-10T15:00:00.000Z',
    criancas: [THEO, SOFIA].map((profileId) => ({
      profileId,
      name: profileId === THEO ? 'Theo' : 'Sofia',
      role: 'companion' as const,
      state: 'active' as const,
      current: true,
      permissions: ['read_progress', 'organize_activities'] as const,
    })),
  },
]

export type VariacaoDaFamilia =
  | 'decisoes'
  | 'em-dia'
  | 'uma-crianca'
  | 'falha'
  | 'guarda'
  | 'avulso'
  | 'primeira'
  | 'lotado'
  | 'pendente'

/** A guarda nova de quem acompanha sem ser a responsável principal (só vê a semana). */
export const LUA_GUARDADA: GuardedProfileSummary = {
  profileId: '11111111-1111-4111-8111-111111111111',
  label: 'Lua',
  avatarUrl: null,
  admission: 'ready',
  custodyKind: 'family_account',
  guardian: { role: 'companion', permissions: ['read_progress'], authorizationVersion: 2 },
}

export function visaoDeExemplo(variacao: VariacaoDaFamilia): VisaoGeral {
  if (variacao === 'avulso' || variacao === 'primeira')
    return {
      criancas: [],
      adultos: null,
      decisoes: lido([]),
      arquipelago: false,
      vaga:
        variacao === 'avulso'
          ? { kind: 'plano', allowance: { kind: 'none' }, usados: 0 }
          : { kind: 'pacote', limite: 2, usadas: 0, fim: null },
    }
  if (variacao === 'lotado')
    return {
      ...visaoDeExemplo('em-dia'),
      vaga: { kind: 'pacote', limite: 2, usadas: 2, fim: null },
    }
  if (variacao === 'pendente')
    return {
      ...visaoDeExemplo('uma-crianca'),
      criancas: [theo({ pendente: true, stats: null, aparelhos: null, limite: null })],
    }
  if (variacao === 'guarda')
    return {
      criancas: [
        {
          id: LUA_GUARDADA.profileId,
          name: LUA_GUARDADA.label,
          photoUrl: null,
          band: 'explorador',
          formato: 'guarda',
          permissoes: permissoesDaGuarda(LUA_GUARDADA),
          pendente: false,
          identidadePendente: false,
          stats: lido(semanaDe(LUA_GUARDADA.profileId, 2)),
          aparelhos: null,
          limite: null,
          escola: null,
        },
      ],
      decisoes: lido([]),
      vaga: { kind: 'cadastro' },
      adultos: null,
      arquipelago: false,
    }
  const comAparelho = { aparelhos: lido([aparelho(THEO, 'Computador de casa', 40)]) }
  if (variacao === 'uma-crianca')
    return {
      criancas: [theo(comAparelho)],
      decisoes: lido([]),
      vaga: { kind: 'plano', allowance: { kind: 'limited', maxProfiles: 2 }, usados: 1 },
      adultos: lido([{ ...VOCE, criancas: VOCE.criancas.slice(0, 1) }]),
      arquipelago: true,
    }
  if (variacao === 'em-dia')
    return {
      criancas: [theo(comAparelho), sofia({ aparelhos: lido([aparelho(SOFIA, 'Tablet', 50)]) })],
      decisoes: lido([]),
      vaga: { kind: 'plano', allowance: { kind: 'limited', maxProfiles: 2 }, usados: 2 },
      adultos: lido(ADULTOS),
      arquipelago: true,
    }
  if (variacao === 'falha')
    return {
      criancas: [theo({ stats: FALHOU, aparelhos: FALHOU, limite: FALHOU }), sofia()],
      decisoes: FALHOU,
      vaga: { kind: 'plano', allowance: { kind: 'unavailable' }, usados: 2 },
      adultos: FALHOU,
      arquipelago: true,
    }
  return {
    criancas: [theo(), sofia()],
    decisoes: lido(DECISOES),
    vaga: { kind: 'plano', allowance: { kind: 'limited', maxProfiles: 2 }, usados: 2 },
    adultos: lido(ADULTOS),
    arquipelago: true,
  }
}
