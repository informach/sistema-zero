import type { MyWallsView } from '@sistemazero/core/institutions'

/**
 * O que as telas do Kids mostram do Mural dos Criadores (Famílias e Escolas, lote 17, regra
 * adotada 70). Puro e sem `'use client'`: as páginas (Server Components) chamam daqui.
 *
 * O Mural dos Criadores sai da Comunidade, do Início e do curso SÓ para a criança cuja conta tem um
 * degrau que não lê o Mural, como o plano pelo código (`creators === 'not-in-plan'`). Leitura
 * falha (`null`) e todo o resto: as telas de sempre.
 */

/** A criança fora do Mural dos Criadores pelo degrau da conta. */
export function creatorsNotInPlan(view: MyWallsView | null): boolean {
  return view?.creators === 'not-in-plan'
}

/**
 * O "Abrir o Mural" da página do curso: `null` (o link some) para quem não lê o Mural dos
 * Criadores; senão `undefined` (o link de sempre).
 */
export function courseMuralHref(view: MyWallsView | null): null | undefined {
  return creatorsNotInPlan(view) ? null : undefined
}

/** O cartão do desafio do mês no Início (a prateleira é do Mural dos Criadores). */
export function showChallengeCard(view: MyWallsView | null): boolean {
  return !creatorsNotInPlan(view)
}
