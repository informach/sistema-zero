import { resolveProfileAllowance } from '@sistemazero/member-shell/lib/profile-allowance'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { offerMaxProfiles, PLANOS_HREF } from '@/lib/planos'
import {
  readCodePlanOffers,
  readCommunityOffer,
  readFamilyPlanOptions,
} from '@/server/family-plans'
import { getProfileAllowanceReadonly } from '@/server/members'
import { listReadonly } from '@/server/profiles'
import { getSession } from '@/server/session'
import { PlanosClient } from './planos-client'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Planos',
  robots: { index: false, follow: false },
}

/**
 * A tela Planos (B9, lote 15), em Conta. Só o responsável chega aqui: a criança vai ao login do
 * responsável e nunca vê preço nem oferta. O servidor lê os planos da conta (o `plan-options` do
 * funil, com as cotações), os perfis, o teto e o "até N filhos" das ofertas do catálogo. Sem a
 * leitura dos planos, a tela diz que não conseguiu conferir e não oferece nada.
 */
export default async function PlanosPage() {
  const session = await getSession()
  if (session?.kids?.kind !== 'parent')
    redirect(`/login/responsavel?next=${encodeURIComponent(PLANOS_HREF)}`)
  const [options, profilesRes, allowanceRes, codeOffers, community] = await Promise.all([
    readFamilyPlanOptions().catch(() => null),
    listReadonly().catch(() => null),
    getProfileAllowanceReadonly().catch(() => null),
    readCodePlanOffers().catch(() => null),
    readCommunityOffer().catch(() => null),
  ])
  const profiles = profilesRes?.status === 200 ? (profilesRes.body?.profiles ?? []) : []
  const allowance = resolveProfileAllowance({
    status: allowanceRes?.status ?? 503,
    maxProfiles: allowanceRes?.body?.maxProfiles,
  })
  return (
    <PlanosClient
      parentName={session.firstName}
      view={options?.kind === 'ok' ? options.value : null}
      maxProfiles={{
        code: offerMaxProfiles(codeOffers?.monthly),
        community: offerMaxProfiles(community),
      }}
      childNames={profiles.map((profile) => profile.name)}
      profileLimit={allowance.kind === 'limited' ? allowance.maxProfiles : null}
    />
  )
}
