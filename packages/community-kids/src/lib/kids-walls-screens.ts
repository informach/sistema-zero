import { type MyWallsView, wallNavLabel } from '@sistemazero/core/institutions'
import { institutionWallPath, institutionWallsOf } from '@sistemazero/member-shell/lib/kids-walls'

/**
 * O que as telas do Kids mostram dos murais (Famílias e Escolas, lote 17, regra adotada 70;
 * contrato em `docs/familias-e-escolas/contratos/lote-17-mural.md`, seção 8). Puro e sem
 * `'use client'`: as páginas (Server Components) chamam daqui.
 *
 * O Mural dos Criadores sai da Comunidade, do Início e do curso SÓ para a criança cuja conta tem o
 * degrau da instituição ou do plano pelo código e não lê o Mural (`creators === 'not-in-plan'`).
 * Leitura falha (`null`) e todo o resto: as telas de hoje.
 */

/** A criança fora do Mural dos Criadores pelo degrau da conta. */
export function creatorsNotInPlan(view: MyWallsView | null): boolean {
  return view?.creators === 'not-in-plan'
}

/** O herói da Comunidade: o do Mural dos Criadores (hoje), o do mural da instituição, ou nenhum. */
export type CommunityHero =
  | { kind: 'creators' }
  | { kind: 'institution'; label: string; href: string }
  | { kind: 'none' }

export function communityHeroFor(view: MyWallsView | null): CommunityHero {
  if (!creatorsNotInPlan(view) || !view) return { kind: 'creators' }
  const wall = institutionWallsOf(view)[0]
  if (!wall?.institution) return { kind: 'none' }
  return {
    kind: 'institution',
    label: wallNavLabel(wall, view.walls),
    href: institutionWallPath(wall.institution.id),
  }
}

/**
 * O "Abrir o Mural" da página do curso: o primeiro mural de instituição para quem não lê o Mural
 * dos Criadores; senão `undefined` (o link de sempre). Sem mural nenhum, `null` (o link some).
 */
export function courseMuralHref(view: MyWallsView | null): string | null | undefined {
  if (!creatorsNotInPlan(view) || !view) return undefined
  const wall = institutionWallsOf(view)[0]
  return wall?.institution ? institutionWallPath(wall.institution.id) : null
}

/** O cartão do desafio do mês no Início (a prateleira é do Mural dos Criadores). */
export function showChallengeCard(view: MyWallsView | null): boolean {
  return !creatorsNotInPlan(view)
}
