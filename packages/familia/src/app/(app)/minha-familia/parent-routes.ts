import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { kidsHref } from '@/lib/kids-bridge'

/**
 * Os endereços da área dos pais no Família (proposta de 03/12/2026, 1.6): "Minha família" junta as
 * crianças, os responsáveis, os recados das crianças com a equipe, o acompanhamento, as duplas e as oficinas. O que ainda mora no Kids
 * (planos e compras da família até a Etapa 2, cursos para pais até a Etapa 3) abre pela ponte
 * `/kids/<caminho>` (`lib/kids-bridge.ts`), nunca por um endereço escrito à mão.
 */
export type ParentSectionId =
  | 'inicio'
  | 'familia'
  | 'recados'
  | 'cursos'
  | 'oficinas'
  | 'conta'
  | 'ajuda'

const BASE = FAMILIA_ROUTES.minhaFamilia

/** O responsável recebe dúvidas de aula e recados gerais enviados pela equipe à sua conta. */
export function isParentHelpContext(context: string): boolean {
  return context === 'lesson_section' || context === 'general'
}

/** As partes de "Minha família" (a navegação do topo da área). */
export const PARENT_SECTIONS: readonly { id: ParentSectionId; label: string; href: string }[] = [
  { id: 'inicio', label: 'Resumo', href: BASE },
  { id: 'familia', label: 'Crianças', href: `${BASE}/criancas` },
  { id: 'recados', label: 'Recados', href: `${BASE}/recados` },
  { id: 'oficinas', label: 'Oficinas', href: `${BASE}/oficinas` },
]

/** As abas da página de cada filho. Sem `aba`, abre no Progresso. */
export type ChildTab = 'progresso' | 'aparelhos' | 'limites' | 'jogo' | 'perfil'
export const CHILD_TABS: readonly ChildTab[] = [
  'progresso',
  'aparelhos',
  'limites',
  'jogo',
  'perfil',
]

export function childTabOf(value: string | null | undefined): ChildTab {
  // `acesso` era o nome da aba de aparelhos até 14/11/2026: links salvos continuam abrindo nela.
  if (value === 'acesso') return 'aparelhos'
  return CHILD_TABS.find((tab) => tab === value) ?? 'progresso'
}

/** Os cursos para pais ainda moram no Kids (Etapa 3 os traz para o Aprender). */
export const PARENT_COURSES_HREF = kidsHref('pais/cursos')
export function parentCourseHref(slug: string, lessonId?: string | null): string {
  const base = `pais/cursos/${encodeURIComponent(slug)}`
  return kidsHref(lessonId ? `${base}/aulas/${encodeURIComponent(lessonId)}` : base)
}

export const NEW_CHILD_HREF = `${BASE}/nova-crianca`

/** A conversa com a equipe: a Ajuda do Família. */
export const PARENT_SUPPORT_HREF = FAMILIA_ROUTES.ajuda

/** Planos e compras da família, ainda no Kids até a Etapa 2. */
export const FAMILY_PLANS_HREF = kidsHref('pais/conta/planos')

/**
 * A página do filho; `aba` escolhe a aba (sem ela, o Progresso). `aluno` é a aula do link que
 * trouxe o responsável: ela viaja junto até a página do filho e até a entrada da criança.
 */
export function childHref(profileId: string, aba?: ChildTab, aluno?: string): string {
  const params = new URLSearchParams()
  if (aba) params.set('aba', aba)
  if (aluno) params.set('aluno', aluno)
  const query = params.toString()
  return `${BASE}/crianca/${encodeURIComponent(profileId)}${query ? `?${query}` : ''}`
}

/** As crianças da família, levando a aula pendente de volta quando houver. */
export function familyHref(aluno?: string): string {
  return aluno ? `${BASE}/criancas?aluno=${encodeURIComponent(aluno)}` : `${BASE}/criancas`
}

/**
 * Para onde vai o "Ir para a área da criança": a entrada do Kids (a aula do link, depois da escolha
 * do perfil). A entrega do aparelho com a sessão adulta encerrada é do 1.7.
 */
export function studentEntryFor(aluno?: string): string {
  return aluno ? kidsHref(`login/aluno?next=${encodeURIComponent(aluno)}`) : kidsHref('perfis')
}

/** Editar o perfil é a aba Perfil da página do filho. */
export function childEditHref(profileId: string): string {
  return childHref(profileId, 'perfil')
}
