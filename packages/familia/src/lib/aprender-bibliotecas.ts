import type {
  GuardianLearnerActivityProgress,
  GuardianLibraryAccess,
} from '@sistemazero/core/activity-attempts'
import { activitySuggestedAgesLabel } from '@sistemazero/core/activity-library'

/**
 * Bibliotecas de atividades na Mesa da família (lote 4, prancha Bibliotecas): as frases da grade
 * das bibliotecas e da tabela das atividades. As regras de sempre (escolha da criança, endereços,
 * sugestões) continuam em `activity-libraries.ts`.
 */

/** A etiqueta da biblioteca: "Incluído na sua assinatura" ou "Avulsa". Sem o dado, nada. */
export function etiquetaDoAcesso(
  access: GuardianLibraryAccess | undefined,
): { texto: string; tom: 'ok' | 'neutro' } | null {
  if (access === 'included') return { texto: 'Incluído na sua assinatura', tom: 'ok' }
  if (access === 'standalone') return { texto: 'Avulsa', tom: 'neutro' }
  return null
}

/** O acesso na ficha da atividade ("Matemática olímpica · incluída"). */
export const acessoNaFicha = (access: GuardianLibraryAccess | undefined) =>
  access === 'included' ? 'incluída' : access === 'standalone' ? 'avulsa' : null

/** "Já fez", "Em andamento", "Ainda não": o andamento da criança na atividade (neutro). */
export function andamentoDaCrianca(progress: GuardianLearnerActivityProgress): string {
  if (progress === 'completed') return 'Já fez'
  if (progress === 'in_progress') return 'Em andamento'
  return 'Ainda não'
}

/** "7 e 8 anos" / "6 a 8 anos" / "7 anos": a idade sugerida da ficha; `null` sem ela. */
export function idadeSugerida(
  ages: { from: number; to: number } | null | undefined,
): string | null {
  if (!ages) return null
  return ages.to === ages.from + 1
    ? `${ages.from} e ${ages.to} anos`
    : activitySuggestedAgesLabel(ages)
}

/** "1" ou "1 a 2": o nível da ficha na tabela; `null` sem ficha. */
export function nivelCurto(levels: { from: number; to: number } | null | undefined): string | null {
  if (!levels) return null
  return levels.from === levels.to ? String(levels.from) : `${levels.from} a ${levels.to}`
}

/** As faixas de cor das capas das bibliotecas: os tons das partes, em rodízio (nunca a única pista). */
export const TONS_DAS_BIBLIOTECAS = [
  'sz-parte-aprender',
  'sz-parte-criar',
  'sz-parte-comunidade',
  'sz-parte-familia',
] as const
export const tomDaBiblioteca = (index: number) =>
  TONS_DAS_BIBLIOTECAS[index % TONS_DAS_BIBLIOTECAS.length] ?? 'sz-parte-aprender'
