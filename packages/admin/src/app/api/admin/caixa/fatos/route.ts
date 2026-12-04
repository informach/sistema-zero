import type { FamilyDirectoryDetail, FamilyDirectoryPage } from '@sistemazero/core/family-directory'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { paymentsOfEmails, whatHappened } from '@/lib/family-facts'
import type { Paginated, PaymentView } from '@/lib/types'
import { isTeamRole } from '@/lib/types'
import { getFamily, getFamilyOfUser, searchFamilies } from '@/server/families'
import { listPayments } from '@/server/payments'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

const UUID = new RegExp(IDENTITY_UUID_PATTERN)
const HEADERS = { 'cache-control': 'private, no-store' }

/**
 * "O que aconteceu" de um item da Caixa: acha a família pela conta responsável ou pelo e-mail de
 * quem pediu e aplica as regras sobre fatos registrados (aparelho desligado, cobrança recusada,
 * convite vencido), sem IA lendo o pedido. Fonte que não responde só tira o fato dela.
 */
export async function GET(request: Request) {
  const session = await getSession()
  if (!session || !isTeamRole(session.role) || session.status !== 'active')
    return NextResponse.json(
      { error: { code: 'FORBIDDEN', message: 'Sem acesso.' } },
      { status: 403, headers: HEADERS },
    )
  const search = new URL(request.url).searchParams
  const conta = search.get('conta')
  const email = search.get('email')?.trim().toLowerCase() ?? null
  let familyId: string | null = null
  if (conta && UUID.test(conta)) {
    const result = await getFamilyOfUser(conta)
    // Conta em mais de uma família: a Caixa não escolhe; o link leva ao seletor da conta.
    if (result.status === 200) {
      const ids = (result.body as { familyIds: string[] }).familyIds
      familyId = ids.length === 1 ? (ids[0] ?? null) : null
    }
  } else if (email?.includes('@')) {
    const result = await searchFamilies({ q: email, limit: 5, offset: 0 })
    if (result.status === 200) {
      const matches = (result.body as FamilyDirectoryPage).items.filter((item) =>
        item.guardians.some((guardian) => guardian.email.toLowerCase() === email),
      )
      familyId = matches.length === 1 ? (matches[0]?.familyId ?? null) : null
    }
  }
  const family =
    familyId !== null
      ? await getFamily(familyId).then((result) =>
          result.status === 200 ? (result.body as FamilyDirectoryDetail) : null,
        )
      : null
  const payer = email ?? family?.guardians.find((guardian) => guardian.principal)?.email ?? null
  const payments = payer
    ? await listPayments({ customerEmail: payer, limit: 50, offset: 0 }).then((result) =>
        result.status === 200
          ? paymentsOfEmails((result.body as Paginated<PaymentView>).items ?? [], [payer])
          : [],
      )
    : []
  return NextResponse.json(
    { familyId, facts: whatHappened({ family, payments, now: new Date() }) },
    { headers: HEADERS },
  )
}
