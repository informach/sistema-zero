import { FAMILIA_ROUTES } from '@/lib/familia-routes'

/**
 * Os endereços da área dos pais no Família (proposta de 03/12/2026, 1.6): "Minha família" junta as
 * crianças, os responsáveis, os recados das crianças com a equipe, o acompanhamento, as duplas e as oficinas. Os cursos
 * para pais e a assinatura também moram aqui (#32): nada da área adulta abre mais no Kids.
 */
export type ParentSectionId =
  | 'inicio'
  | 'familia'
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

/**
 * As partes de "Minha família". Mesa da família, lote 3 (16/12/2026): a área não tem mais a
 * navegação própria em pílulas (o menu da moldura já leva a ela e às crianças); as outras telas
 * abrem pelos links da visão geral. Lote 6 (16/12/2026): os recados das crianças moram nos Recados
 * (`/minha-familia/recados` responde 308).
 */
export const FAZER_JUNTO_HREF = FAMILIA_ROUTES.fazerJunto
export const RESPONSAVEIS_HREF = FAMILIA_ROUTES.responsaveis
export const RECADOS_DAS_CRIANCAS_HREF = FAMILIA_ROUTES.recados

/**
 * As abas da página de cada criança (Mesa da família, lote 3, 16/12/2026, prancha CriancaSemana):
 * quatro, no lugar das sete de antes. Sem `aba`, abre na Semana. A Escola virou o filtro "Em casa |
 * Na escola" da Semana (`?onde=escola`); Aparelhos e o Arquipélago ("No jogo") moram em Limites.
 */
export type ChildTab = 'semana' | 'criacoes' | 'limites' | 'autorizacoes' | 'perfil'
export const CHILD_TABS: readonly ChildTab[] = [
  'semana',
  'criacoes',
  'limites',
  'autorizacoes',
  'perfil',
]

/** Os rótulos das abas, os da prancha. */
export const CHILD_TAB_LABELS: Readonly<Record<ChildTab, string>> = {
  semana: 'Semana',
  // Criações na área do responsável (16/12/2026): os desenhos do Pinta e as criações do Molda.
  criacoes: 'Criações',
  limites: 'Limites e aparelhos',
  autorizacoes: 'Autorizações',
  perfil: 'Perfil',
}

/**
 * Os nomes das abas de antes do lote 3. Links salvos (e-mails, favoritos) e telas que ainda não
 * passaram para os nomes novos continuam abrindo no lugar certo: `childTabOf` e `childHref` os
 * traduzem. `acesso` era o nome da aba de aparelhos até 14/11/2026.
 */
export type LegacyChildTab = 'progresso' | 'escola' | 'aparelhos' | 'jogo' | 'acesso'

const LEGACY_TABS: Readonly<Record<LegacyChildTab, ChildTab>> = {
  progresso: 'semana',
  escola: 'semana',
  aparelhos: 'limites',
  jogo: 'limites',
  acesso: 'limites',
}

export function childTabOf(value: string | null | undefined): ChildTab {
  const tab = CHILD_TABS.find((item) => item === value)
  if (tab) return tab
  return value && Object.hasOwn(LEGACY_TABS, value)
    ? LEGACY_TABS[value as LegacyChildTab]
    : 'semana'
}

/** Onde a Semana olha: em casa (o padrão) ou na escola (o filtro, ou o antigo `?aba=escola`). */
export type ChildPlace = 'casa' | 'escola'
export function childPlaceOf(
  aba: string | null | undefined,
  onde: string | null | undefined,
): ChildPlace {
  return onde === 'escola' || aba === 'escola' ? 'escola' : 'casa'
}

/** Os cursos para pais: a prateleira "Para pais" do Aprender e o curso pelo endereço de conteúdo. */
export const PARENT_COURSES_HREF = FAMILIA_ROUTES.aprender
export function parentCourseHref(slug: string, lessonId?: string | null): string {
  const base = `/cursos/${encodeURIComponent(slug)}`
  return lessonId ? `${base}/aulas/${encodeURIComponent(lessonId)}` : base
}

/**
 * Adicionar uma criança: um cadastro só, o canônico (Mesa da família, lote 3). O antigo
 * `/minha-familia/nova-crianca` responde 308 para cá.
 */
export const NEW_CHILD_HREF = FAMILIA_ROUTES.novaCrianca
export const FAMILY_CHILD_HREF = NEW_CHILD_HREF

/** A conversa com a equipe: a Ajuda do Família. */
export const PARENT_SUPPORT_HREF = FAMILIA_ROUTES.ajuda

/**
 * Mais uma criança: a assinatura do pacote pela conta (as crianças extras entram nela). Os planos
 * antigos do Kids não são vendidos aqui (#32: um pacote só).
 */
export const FAMILY_PLANS_HREF = FAMILIA_ROUTES.assinar

/**
 * A página da criança; `aba` escolhe a aba (sem ela, ou `semana`, a Semana). Os nomes de antes
 * (`LegacyChildTab`) viram os novos: `escola` é a Semana com o filtro "Na escola". `aluno` é a aula
 * do link que trouxe o responsável: ela viaja junto até a página e até a entrada da criança.
 * `pedido` abre o diálogo de um pedido do Mural na Semana.
 */
export function childHref(
  profileId: string,
  aba?: ChildTab | LegacyChildTab,
  aluno?: string,
  options: { onde?: ChildPlace; pedido?: string } = {},
): string {
  const params = new URLSearchParams()
  const tab = aba ? childTabOf(aba) : 'semana'
  if (tab !== 'semana') params.set('aba', tab)
  if (tab === 'semana' && (options.onde === 'escola' || aba === 'escola'))
    params.set('onde', 'escola')
  if (tab === 'semana' && options.pedido) params.set('pedido', options.pedido)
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
