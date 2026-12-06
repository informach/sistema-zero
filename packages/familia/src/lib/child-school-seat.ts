import type { ActiveFamilyPlan } from '@sistemazero/core/family-tier'
import { parseParentChildSchool } from '@sistemazero/core/institutions'

/**
 * Lote D1 (Sistema Zero Escola, F6 no Família): a fonte Escola POR PERFIL em Conta › Compras, "De
 * onde vem o acesso de cada filho" e "Se algo mudar". Veio da Conta dos pais do Kids (lote F), que
 * saiu do Kids com a área dos pais. Puro: quem lê é `server/child-school-seats.ts`.
 */

/** A resposta de `GET /members/parents/children/:id/controls`, como o leitor do servidor a recebe. */
export type ChildControlsRead = {
  status: number
  body?: { controls?: unknown; school?: unknown } | null
} | null

/**
 * A vaga da escola de um filho, POR PERFIL, no campo `school` das chaves dos pais (a concessão
 * efetiva do perfil na fonte `institution_contract`, lida no Members; ausente = sem vaga). Só a vaga
 * lida responde. A leitura que falhou, o campo torto e a vaga que o Members não conseguiu ler
 * (`seatUnavailable`) ficam `undefined` (a linha da escola some), nunca "sem escola" nem "com escola".
 */
export function schoolSeatFromControls(read: ChildControlsRead): boolean | undefined {
  if (read?.status !== 200 || !read.body?.controls) return undefined
  if (read.body.school === undefined || read.body.school === null) return false
  const school = parseParentChildSchool(read.body.school)
  if (!school || school.seatUnavailable) return undefined
  return true
}

/** O plano da família da conta, como `readFamilyPlan` do shell o lê (`unknown` = não deu para ler). */
export type FamilyPlanState = ActiveFamilyPlan['state']

/** Um filho da conta e a vaga da escola dele (`undefined` = não deu para ler). */
export interface ChildSchoolAccess {
  id: string
  name: string
  school?: boolean
}

/** O que a Conta › Compras mostra da escola: os filhos da conta e o plano da família. */
export interface ChildrenSchoolAccessView {
  children: ChildSchoolAccess[]
  familyPlan: FamilyPlanState
}

/**
 * Os filhos com a vaga lida de cada um. Só há o que mostrar quando ALGUM filho tem a vaga lida: sem
 * escola nenhuma (ou sem nada lido), `null` e a Conta › Compras fica como antes.
 */
export function childrenSchoolAccess(
  children: readonly { id: string; name: string }[],
  seats: Readonly<Record<string, boolean | undefined>>,
  familyPlan: FamilyPlanState,
): ChildrenSchoolAccessView | null {
  const items = children.map((child): ChildSchoolAccess => {
    const school = seats[child.id]
    return school === undefined
      ? { id: child.id, name: child.name }
      : { id: child.id, name: child.name, school }
  })
  if (!items.some((child) => child.school === true)) return null
  return { children: items, familyPlan }
}

/** "As duas fontes somam": o plano da família ativo e algum filho com a vaga da escola. */
export function bothSourcesAdd(view: ChildrenSchoolAccessView): boolean {
  return view.familyPlan === 'active' && view.children.some((child) => child.school === true)
}

/** Uma frase de "Se algo mudar": o começo em negrito e o resto. */
export interface IfSomethingChangesItem {
  lead: string
  text: string
}

/**
 * "Se algo mudar" com a escola. Só o que o sistema faz: a vaga da escola é uma fonte à parte, paga
 * pela escola, e a assinatura da família não depende dela. As frases da assinatura só com o plano
 * da família lido como ativo (sem assinatura, ou sem leitura, não se fala dela).
 */
export function schoolChanges(familyPlan: FamilyPlanState): IfSomethingChangesItem[] {
  const always: IfSomethingChangesItem = { lead: 'A escola nunca cobra nada da família.', text: '' }
  if (familyPlan !== 'active') return [always]
  return [
    { lead: 'Se a escola deixar de pagar,', text: 'a sua assinatura continua igual.' },
    {
      lead: 'Se a assinatura terminar,',
      text: 'os filhos continuam com as atividades da escola na escola.',
    },
    always,
  ]
}
