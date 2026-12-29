import type {
  ScholarshipAwardAdminView,
  ScholarshipLibraryPage,
  ScholarshipProgramInput,
  ScholarshipProgramView,
  ScholarshipScope,
} from '@sistemazero/core/scholarships'
import { formatCents } from '@/lib/format'

export type Program = ScholarshipProgramView
export type Award = ScholarshipAwardAdminView
export type AwardTab = 'pending' | 'active' | 'expiring' | 'closed'
export type Tab = 'programs' | AwardTab | 'finance'

export const TABS: readonly { id: Tab; label: string }[] = [
  { id: 'programs', label: 'Programas' },
  { id: 'pending', label: 'Em análise' },
  { id: 'active', label: 'Ativas' },
  { id: 'expiring', label: 'A vencer' },
  { id: 'closed', label: 'Encerradas' },
  { id: 'finance', label: 'Resumo financeiro' },
]

const NONE = {
  familyProfileCapacity: 0,
  libraryProfileCapacity: 0,
  additionalProfileCapacity: 0,
  journey: false,
  globalCommunity: false,
  freeTools: false,
  game: false,
  library: null,
  includesNewLibraryPublications: false,
  digitalCatalog: false,
} as const

/** O que a bolsa cobre, no mesmo vocabulário das ofertas. Perfil extra e oficina ficam de fora. */
export const SCOPE_PRESETS = [
  {
    id: 'plan',
    label: 'Plano familiar: trilhas e ferramentas, 2 perfis',
    benefits: {
      ...NONE,
      familyProfileCapacity: 2,
      journey: true,
      globalCommunity: true,
      freeTools: true,
    },
  },
  {
    id: 'plan-game',
    label: 'Plano familiar com o jogo, 2 perfis',
    benefits: {
      ...NONE,
      familyProfileCapacity: 2,
      journey: true,
      globalCommunity: true,
      freeTools: true,
      game: true,
    },
  },
  { id: 'game', label: 'Jogo Arquipélago, 1 perfil', benefits: { ...NONE, game: true } },
  {
    id: 'tools',
    label: 'Ferramentas de criação, 1 perfil',
    benefits: { ...NONE, freeTools: true },
  },
] as const satisfies readonly {
  id: string
  label: string
  benefits: ScholarshipScope['benefits']
}[]

export type ScopePreset = (typeof SCOPE_PRESETS)[number]['id']
export type ScopeChoice = ScopePreset | 'library' | 'preserve'
export type ScholarshipLibrary = ScholarshipLibraryPage['items'][number]

export function presetOf(scope: ScholarshipScope): ScopePreset | null {
  const found = SCOPE_PRESETS.find(
    (preset) => JSON.stringify(preset.benefits) === JSON.stringify(scope.benefits),
  )
  return found?.id ?? null
}

export function scopeLabel(scope: ScholarshipScope) {
  const parts: string[] = []
  if (scope.benefits.journey) parts.push('Trilhas')
  if (scope.benefits.freeTools) parts.push('ferramentas')
  if (scope.benefits.game) parts.push('jogo')
  if (scope.benefits.library) parts.push('biblioteca')
  const profiles = Math.max(
    scope.benefits.familyProfileCapacity,
    scope.benefits.libraryProfileCapacity,
    1,
  )
  const months = scope.periodMonths === 1 ? '1 mês' : `${scope.periodMonths} meses`
  return `${parts.join(', ')} · até ${profiles} ${profiles === 1 ? 'perfil' : 'perfis'} · ${months}`
}

export function programInput(form: {
  name: string
  criteria: string
  eligibility: string
  preset: ScopeChoice
  library?: ScholarshipLibrary | null
  existingScope?: ScholarshipScope
  periodMonths: number
  maxRenewals: number
}): ScholarshipProgramInput {
  let scope: ScholarshipScope
  if (form.preset === 'preserve') {
    if (!form.existingScope) throw new Error('Não há cobertura anterior para preservar.')
    scope = { ...form.existingScope, periodMonths: form.periodMonths }
  } else if (form.preset === 'library') {
    if (!form.library) throw new Error('Selecione uma biblioteca publicada.')
    scope = {
      benefits: {
        ...NONE,
        libraryProfileCapacity: 2,
        library: form.library.slug,
        includesNewLibraryPublications: true,
      },
      libraryId: form.library.id,
      periodMonths: form.periodMonths,
    }
  } else {
    const preset = SCOPE_PRESETS.find((item) => item.id === form.preset)
    if (!preset) throw new Error('Selecione uma cobertura válida.')
    scope = { benefits: { ...preset.benefits }, libraryId: null, periodMonths: form.periodMonths }
  }
  return {
    name: form.name.trim(),
    criteria: form.criteria.trim(),
    eligibility: form.eligibility.trim(),
    scope,
    renewal:
      form.maxRenewals > 0 ? { kind: 'review', maxRenewals: form.maxRenewals } : { kind: 'none' },
  }
}

export const PROGRAM_STATE: Record<Program['state'], string> = {
  draft: 'Em preparação',
  active: 'Aberto',
  closed: 'Encerrado',
}
export const AWARD_STATE: Record<Award['state'], string> = {
  pending: 'Em análise',
  active: 'Ativa',
  rejected: 'Recusada',
  canceled: 'Retirada',
  revoked: 'Revogada',
  ended: 'Encerrada',
}
export const HISTORY_KIND: Record<string, string> = {
  program_create: 'Programa criado',
  program_update: 'Programa editado',
  program_transition: 'Estado do programa',
  budget_add: 'Orçamento criado',
  budget_adjust: 'Orçamento ajustado',
  award_nominate: 'Indicação',
  award_approve: 'Aprovação',
  award_reject: 'Recusa',
  award_cancel: 'Indicação retirada',
  award_revoke: 'Revogação',
  award_renew: 'Renovação',
  award_end: 'Fim do período',
}
export const NOTE_KIND: Record<string, string> = {
  nomination: 'Justificativa da indicação',
  rejection: 'Motivo da recusa',
  cancellation: 'Motivo da retirada',
  revocation: 'Motivo da revogação',
  renewal: 'Motivo da renovação',
}

export function shortId(id: string) {
  return id.slice(0, 8)
}

export function day(instant: string) {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(
    new Date(instant),
  )
}

export function localDay(isoDate: string) {
  const [year, month, date] = isoDate.split('-')
  return `${date}/${month}/${year}`
}

export function usage(used: number, limit: number | null, money = false) {
  const show = (value: number) => (money ? formatCents(value) : String(value))
  return limit === null ? 'sem limite' : `${show(used)} de ${show(limit)}`
}

/** Quem indicou não aprova nem recusa (decisão da direção, 02/12); o Members confere de novo. */
export function canDecide(award: Award, userId: string, isAdmin: boolean) {
  return isAdmin && award.state === 'pending' && award.requestedBy !== userId
}
export function canWithdraw(award: Award, userId: string, isAdmin: boolean) {
  return award.state === 'pending' && (isAdmin || award.requestedBy === userId)
}

export function errorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = String((error as { code: unknown }).code)
    if (code === 'SCHOLARSHIP_VERSION_CONFLICT')
      return 'Outra pessoa da equipe mudou este registro. Atualize a lista e tente de novo.'
    if (code === 'SCHOLARSHIP_DEPENDENCY_UNAVAILABLE' || code === 'STAFF_AUTHORITY_UNAVAILABLE')
      return 'Não conseguimos conferir agora. Nada foi alterado; tente de novo em instantes.'
  }
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message
  )
    return error.message
  return fallback
}

/** A mesma tentativa repete a mesma operação: resposta perdida não cria segunda concessão. */
export function operationKeeper() {
  const known = new Map<string, string>()
  return (fingerprint: string) => {
    const existing = known.get(fingerprint)
    if (existing) return existing
    const fresh = crypto.randomUUID()
    known.set(fingerprint, fresh)
    return fresh
  }
}
