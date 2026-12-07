import type { ParentLearnerDirectoryEntry } from '@sistemazero/core/family-identity/parent-directory'
import { type ActiveFamilyPlan, COMMUNITY_KIDS_PRODUCT_SKU } from '@sistemazero/core/family-tier'
import { parseParentChildSchool } from '@sistemazero/core/institutions'

/**
 * Lote D1 (Sistema Zero Escola, F6 no Família): a fonte Escola POR PERFIL em Conta › Compras, "De
 * onde vem o acesso de cada filho" e "Se algo mudar". Veio da Conta dos pais do Kids (lote F), que
 * saiu do Kids com a área dos pais. Puro: a tela usa estas regras, e a leitura no servidor mora em
 * `children-school-access-reader.ts` (composta com o shell em `server/school-routes.ts`).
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

/**
 * O plano que a família paga ela mesma: a Comunidade (`activeFamilyPlan` do core). O plano pelo
 * código fica fora (ele só se vende com a inscrição da escola), e a cortesia da escola também (ela
 * chega com a oferta do plano pelo código ou sem oferta, com a origem da instituição, e o core nunca
 * a lê como a Comunidade). Sem plano ou sem leitura, `false`: a tela não fala de uma assinatura que
 * não é da família.
 */
export function selfPaidFamilyPlan(plan: ActiveFamilyPlan): boolean {
  return plan.state === 'active' && plan.sku === COMMUNITY_KIDS_PRODUCT_SKU
}

/** Um filho do diretório dos pais, para a fonte Escola. */
export interface SchoolAccessChild {
  id: string
  name: string
  /**
   * A vaga pode ser lida: o filho da conta e o acompanhado com `manage_consents`, a permissão que o
   * Members pede nas chaves dos pais (a mesma da aba Limites em Minha família).
   */
  readsSeat: boolean
  /**
   * "Ver as vagas da família": o filho da conta e o acompanhado com `organize_activities` (a régua
   * de `/minha-familia/crianca/:id/acessos`, o "Gerenciar vagas" de Minha família).
   */
  seesFamilySeats: boolean
}

/**
 * Os filhos da fonte Escola: os mesmos de Minha família (os perfis da conta e os acompanhados, com o
 * rótulo da guarda). O diretório é o do Auth; cada permissão volta a ser conferida no serviço.
 */
export function schoolAccessChildren(
  entries: readonly ParentLearnerDirectoryEntry[],
): SchoolAccessChild[] {
  return entries.map((entry): SchoolAccessChild => {
    if (entry.kind === 'legacy_profile')
      return {
        id: entry.profile.id,
        name: entry.profile.name,
        readsSeat: true,
        seesFamilySeats: true,
      }
    const permissions = entry.profile.guardian.permissions
    return {
      id: entry.profile.profileId,
      name: entry.profile.label,
      readsSeat: permissions.includes('manage_consents'),
      seesFamilySeats: permissions.includes('organize_activities'),
    }
  })
}

/** Um filho e a vaga da escola dele (`undefined` = não deu para ler). */
export interface ChildSchoolAccess {
  id: string
  name: string
  school?: boolean
  seesFamilySeats: boolean
}

/** O que a Conta › Compras mostra da escola: os filhos e se a família paga o plano ela mesma. */
export interface ChildrenSchoolAccessView {
  children: ChildSchoolAccess[]
  selfPaidPlan: boolean
}

/**
 * Os filhos com a vaga lida de cada um. Só há o que mostrar quando ALGUM filho tem a vaga lida: sem
 * escola nenhuma (ou sem nada lido), `null` e a Conta › Compras fica como antes.
 */
export function childrenSchoolAccess(
  children: readonly { id: string; name: string; seesFamilySeats: boolean }[],
  seats: Readonly<Record<string, boolean | undefined>>,
  selfPaidPlan: boolean,
): ChildrenSchoolAccessView | null {
  const items = children.map((child): ChildSchoolAccess => {
    const base = { id: child.id, name: child.name, seesFamilySeats: child.seesFamilySeats }
    const school = seats[child.id]
    return school === undefined ? base : { ...base, school }
  })
  if (!items.some((child) => child.school === true)) return null
  return { children: items, selfPaidPlan }
}

/** Uma frase de "Se algo mudar": o começo em negrito e o resto. */
export interface IfSomethingChangesItem {
  lead: string
  text: string
}

/**
 * "Se algo mudar" com a escola. Só o que o sistema faz: a vaga da escola é uma fonte à parte, paga
 * pela escola, e a assinatura que a família paga não depende dela. As frases da assinatura só com
 * o plano pago pela própria família, e dizem quem tem a vaga da escola.
 */
export function schoolChanges(view: ChildrenSchoolAccessView): IfSomethingChangesItem[] {
  const always: IfSomethingChangesItem = { lead: 'A escola nunca cobra nada da família.', text: '' }
  const names = view.children.filter((child) => child.school === true).map((child) => child.name)
  if (!view.selfPaidPlan || names.length === 0) return [always]
  const who = new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(names)
  const verb = names.length === 1 ? 'continua' : 'continuam'
  return [
    { lead: 'Se a escola deixar de pagar,', text: 'a sua assinatura continua igual.' },
    {
      lead: 'Se a assinatura terminar,',
      text: `${who} ${verb} com as atividades da escola na escola.`,
    },
    always,
  ]
}
