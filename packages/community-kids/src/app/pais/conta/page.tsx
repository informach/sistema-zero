import type { InstitutionEnrollmentView } from '@sistemazero/core/institutions'
import { redirect } from 'next/navigation'
import { canViewParentArea } from '@/lib/parent-view-session'
import { offerMaxProfiles } from '@/lib/planos'
import { resolveProfileAllowance } from '@/lib/profile-allowance'
import { getMeReadonly } from '@/server/auth'
import { readFamilyPlanOptions } from '@/server/family-plans'
import {
  listEnrollments,
  readCodePlanOffers,
  readCommunityOffer,
} from '@/server/institution-enrollments'
import { getProfileAllowanceReadonly } from '@/server/members'
import { listReadonly } from '@/server/profiles'
import { getSession } from '@/server/session'
import { AccountClient } from './account-client'

export const dynamic = 'force-dynamic'

/**
 * A Conta (B8, lote 15). Só o responsável chega aqui (a criança vai ao login do responsável e nunca
 * vê preço nem oferta). O servidor lê os planos da conta (o `plan-options` do funil), as
 * inscrições, os perfis, o teto, os dados da conta e o "até N filhos" das ofertas; cada leitura é de
 * melhor esforço (a falha vira a frase de "não conseguimos conferir" do bloco, nunca "sem plano").
 * As compras, os créditos e a senha seguem pelos BFFs de sempre, no navegador.
 */
export default async function ContaPage() {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login/responsavel')
  const [options, enrollments, profilesRes, allowanceRes, meRes, codeOffers, community] =
    await Promise.all([
      readFamilyPlanOptions().catch(() => null),
      listEnrollments().catch(() => null),
      listReadonly().catch(() => null),
      getProfileAllowanceReadonly().catch(() => null),
      getMeReadonly().catch(() => null),
      readCodePlanOffers().catch(() => null),
      readCommunityOffer().catch(() => null),
    ])
  const profiles = profilesRes?.status === 200 ? (profilesRes.body?.profiles ?? []) : null
  const byChild = (id: string): InstitutionEnrollmentView[] =>
    (enrollments ?? []).filter((item) => item.child.profileId === id)
  const allowance = resolveProfileAllowance({
    status: allowanceRes?.status ?? 503,
    maxProfiles: allowanceRes?.body?.maxProfiles,
  })
  const user = meRes?.status === 200 ? meRes.body?.user : undefined
  return (
    <AccountClient
      parentName={session.firstName}
      plans={options?.kind === 'ok' ? options.value : null}
      maxProfiles={{
        code: offerMaxProfiles(codeOffers?.monthly),
        community: offerMaxProfiles(community),
      }}
      kids={
        profiles
          ? profiles.map((profile) => ({
              id: profile.id,
              name: profile.name,
              enrollments: byChild(profile.id),
            }))
          : null
      }
      profileLimit={allowance.kind === 'limited' ? allowance.maxProfiles : null}
      me={
        user
          ? {
              firstName: user.firstName,
              lastName: user.lastName,
              email: user.email,
              phone: typeof user.phone === 'string' ? user.phone : null,
            }
          : null
      }
    />
  )
}
