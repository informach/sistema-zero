import { FAMILIA_ROUTES } from '@/lib/familia-routes'

/**
 * Os endereços da área dos pais no Família (proposta de 03/12/2026, 1.6): "Minha família" junta as
 * crianças, os responsáveis, os recados das crianças com a equipe, o acompanhamento, as duplas e as oficinas. Os cursos
 * para pais e a assinatura também moram aqui (#32): nada da área adulta abre mais no Kids.
 */
export type ParentSectionId =
  | 'inicio'
  | 'familia'
  | 'continuidade'
  | 'recados'
  | 'cursos'
  | 'oficinas'
  | 'duplas'
  | 'conta'
  | 'ajuda'

const BASE = FAMILIA_ROUTES.minhaFamilia

/** O responsável recebe dúvidas de aula e recados gerais enviados pela equipe à sua conta. */
export function isParentHelpContext(context: string): boolean {
  return context === 'lesson_section' || context === 'general'
}

/** As partes de "Minha família" (a navegação do topo da área). */
export const PARENT_SECTIONS: readonly { id: ParentSectionId; label: string; href: string }[] = [
  // Redesenho do Realizador (12/12/2026): Resumo e Crianças viram uma tela só, no endereço da área.
  { id: 'familia', label: 'Crianças', href: BASE },
  { id: 'recados', label: 'Recados das crianças', href: `${BASE}/recados` },
  { id: 'continuidade', label: 'Continuidade', href: `${BASE}/continuidade` },
  { id: 'oficinas', label: 'Oficinas', href: `${BASE}/oficinas` },
  { id: 'duplas', label: 'Duplas', href: `${BASE}/duplas` },
]

/**
 * As abas da página de cada filho. Sem `aba`, abre no Progresso. Lote F: `escola` só aparece para o
 * filho com matrícula ativa numa escola (sem ela, a página abre no Progresso).
 */
export type ChildTab =
  | 'progresso'
  | 'escola'
  | 'aparelhos'
  | 'limites'
  | 'autorizacoes'
  | 'jogo'
  | 'perfil'
export const CHILD_TABS: readonly ChildTab[] = [
  'progresso',
  'escola',
  'aparelhos',
  'limites',
  // Redesenho do Realizador (12/12/2026): as autorizações saem de Limites e ganham a própria aba.
  'autorizacoes',
  'jogo',
  'perfil',
]

export function childTabOf(value: string | null | undefined): ChildTab {
  // `acesso` era o nome da aba de aparelhos até 14/11/2026: links salvos continuam abrindo nela.
  if (value === 'acesso') return 'aparelhos'
  return CHILD_TABS.find((tab) => tab === value) ?? 'progresso'
}

/** Os cursos para pais: a prateleira "Para pais" do Aprender e o curso pelo endereço de conteúdo. */
export const PARENT_COURSES_HREF = FAMILIA_ROUTES.aprender
export function parentCourseHref(slug: string, lessonId?: string | null): string {
  const base = `/cursos/${encodeURIComponent(slug)}`
  return lessonId ? `${base}/aulas/${encodeURIComponent(lessonId)}` : base
}

export const NEW_CHILD_HREF = `${BASE}/nova-crianca`

/** A conversa com a equipe: a Ajuda do Família. */
export const PARENT_SUPPORT_HREF = FAMILIA_ROUTES.ajuda

/**
 * Mais uma criança: a assinatura do pacote pela conta (as crianças extras entram nela). Os planos
 * antigos do Kids não são vendidos aqui (#32: um pacote só).
 */
export const FAMILY_PLANS_HREF = '/conta/assinar'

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
/** Editar o perfil é a aba Perfil da página do filho. */
export function childEditHref(profileId: string): string {
  return childHref(profileId, 'perfil')
}
