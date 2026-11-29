import type { FamilyPlanOptionsView } from '@sistemazero/core/family-plan'
import {
  institutionCodeStateMessage,
  normalizeInstitutionCode,
} from '@sistemazero/core/institutions'
import { saoPauloDayKey } from '@sistemazero/core/time'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { CodigoRetryField } from '@/components/kids/codigo-retry-field'
import { InstitutionSeal } from '@/components/kids/institution-seal'
import {
  alreadyHasPlan,
  CODE_EXAMPLE,
  childAgeLabel,
  codeEnrollmentHref,
  codePlanPrices,
  predictedProfileLimit,
  profileLimitMessage,
} from '@/lib/codigo-inscricao'
import { canBuyExtraProfileNow } from '@/lib/planos'
import { resolveProfileAllowance } from '@/lib/profile-allowance'
import { readFamilyPlanOptions } from '@/server/family-plans'
import {
  readCodePlanOffers,
  readCommunityOffer,
  readEnrollmentOptions,
  readFamilyPlan,
} from '@/server/institution-enrollments'
import { getProfileAllowanceReadonly } from '@/server/members'
import { listReadonly } from '@/server/profiles'
import { getSession } from '@/server/session'
import { ParentShell } from '../../_components/parent-shell'
import { InscricaoClient } from './inscricao-client'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Inscrição pelo código',
  robots: { index: false, follow: false },
}

const UNAVAILABLE = 'Não conseguimos conferir o código agora. Tente de novo em instantes.'

/**
 * A inscrição pelo código na área dos pais (29/11/2026, Famílias e Escolas, lote 14; seções 2.2 a
 * 2.4 e 7.5 do contrato). A criança nunca chega aqui (é `/pais`). O servidor lê o código com as
 * opções da conta, os perfis, o teto, o plano da família e as ofertas do plano pelo código (a página
 * nunca abre sem preço). Lote 16: as opções trazem a indicação para o plano de cortesia, quando há
 * uma para o e-mail da conta.
 */
export default async function PaisCodigoPage({ params }: { params: Promise<{ codigo: string }> }) {
  const session = await getSession()
  const { codigo } = await params
  const code = normalizeInstitutionCode(codigo)
  if (session?.kids?.kind !== 'parent')
    redirect(`/login/responsavel?next=${encodeURIComponent(codeEnrollmentHref(code ?? codigo))}`)
  const frame = (children: ReactNode) => (
    <ParentShell active={null} parentName={session.firstName}>
      {children}
    </ParentShell>
  )
  if (!code) return frame(<NotFound />)
  if (code !== codigo) redirect(codeEnrollmentHref(code))

  const [options, profilesRes, allowanceRes, plan, offers, community] = await Promise.all([
    readEnrollmentOptions(code),
    listReadonly(),
    getProfileAllowanceReadonly(),
    readFamilyPlan(),
    readCodePlanOffers(),
    readCommunityOffer(),
  ])
  if (options.kind === 'not-found') return frame(<NotFound />)
  if (options.kind !== 'ok') return frame(<Problem text={UNAVAILABLE} />)
  const view = options.value
  if (view.code.state !== 'disponivel')
    return frame(
      <div className="flex flex-col gap-5">
        <InstitutionSeal name={view.code.institutionName} />
        <Problem
          text={institutionCodeStateMessage(view.code.state, view.code.institutionName)}
          role="status"
        />
      </div>,
    )
  // Sem as ofertas do plano no catálogo, a página não abre (nunca sem preço). Sem os perfis, idem:
  // a lista vazia ofereceria cadastrar de novo uma criança que já existe.
  if (!offers || profilesRes.status !== 200) return frame(<Problem text={UNAVAILABLE} />)
  const today = saoPauloDayKey(new Date())
  const profiles = (profilesRes.body?.profiles ?? []).map((profile) => ({
    id: profile.id,
    name: profile.name,
    label: childAgeLabel(profile.name, profile.birthDate, today),
  }))
  const prices = codePlanPrices(offers)
  const allowance = resolveProfileAllowance({
    status: allowanceRes.status,
    maxProfiles: allowanceRes.body?.maxProfiles,
  })
  const limit = predictedProfileLimit(allowance, prices.maxProfiles)
  const canAddChild = profiles.length < limit
  // Os planos da conta (`plan-options`), lidos só quando servem, de melhor esforço:
  // - no teto, o recado só aponta o perfil extra quando dá para comprá-lo agora (lote 15); sem a
  //   leitura, fica o Atendimento;
  // - com a cortesia (lote 16), a família que já paga o plano da família ganha o aviso de que pode
  //   cancelar o pago em Planos (regra adotada 53); sem a leitura, o aviso não aparece.
  const courtesy = view.courtesy ?? null
  const plans = !canAddChild || courtesy ? await readPlans() : null
  const canBuyExtraProfile = canAddChild ? false : canBuyExtraProfileNow(plans)
  const paidPlan = courtesy !== null && plans?.current.state === 'active'
  return frame(
    <InscricaoClient
      code={view.code}
      professionals={view.professionals}
      asksGrade={view.asksGrade}
      authorizationVersion={view.authorizationVersion}
      enrollments={view.enrollments}
      profiles={profiles}
      canAddChild={canAddChild}
      limitMessage={
        canAddChild ? null : profileLimitMessage(limit, profiles.length, canBuyExtraProfile)
      }
      familyPlanSku={plan.state === 'active' ? plan.sku : null}
      prices={prices}
      alreadyHasPlan={alreadyHasPlan(view.code.institutionKind, community, true)}
      parent={{ firstName: session.firstName, email: session.email }}
      today={today}
      courtesy={courtesy}
      paidPlan={paidPlan}
    />,
  )
}

async function readPlans(): Promise<FamilyPlanOptionsView | null> {
  const options = await readFamilyPlanOptions().catch(() => null)
  return options?.kind === 'ok' ? options.value : null
}

function Problem({ text, role = 'alert' }: { text: string; role?: 'alert' | 'status' }) {
  return (
    <section className="kids-carta max-w-2xl p-6">
      <p role={role} className="m-0 text-base">
        {text}
      </p>
    </section>
  )
}

function NotFound() {
  return (
    <section className="kids-carta flex max-w-xl flex-col gap-4 p-6">
      <h1 className="sz-display m-0 text-[1.75rem] leading-tight">Não encontramos este código</h1>
      <p className="m-0 text-muted-foreground">
        Confira o código com quem passou para você. Ele tem letras, números e hífen, como{' '}
        {CODE_EXAMPLE}.
      </p>
      <CodigoRetryField basePath="/pais/codigo" />
    </section>
  )
}
