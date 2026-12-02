'use client'

import type { FamilyPlanOptionsView } from '@sistemazero/core/family-plan'
import { PendingPurchases } from '@sistemazero/member-shell/components/commerce/pending-purchases'
import { useState } from 'react'
import { ParentPasswordChange } from '@/components/kids/profile-management'
import { AiTransparencyNotice, FamilyAiCredits } from '../_components/ai-credits-card'
import { AmbassadorCard } from '../_components/ambassador-card'
import { ParentShell } from '../_components/parent-shell'
import { ParentPageTitle, ParentSection } from '../_components/parent-ui'
import { ParentSubscriptions, PasswordCard, PurchaseHistory } from '../_components/purchase-history'
import { StudioOpenRouterCard } from '../_components/studio-openrouter-card'
import { WeeklyReportToggle } from '../_components/weekly-report-toggle'
import { AccountData, type AccountDataView } from './_components/account-data'
import { type ChildAccess, ChildrenAccess } from './_components/children-access'
import { CodeButton } from './_components/code-dialog'
import { FamilyScholarships } from './_components/family-scholarships'
import { IfSomethingChanges } from './_components/if-something-changes'
import { PayingToday } from './_components/paying-today'

export interface AccountClientProps {
  parentName?: string
  /** Os planos da conta (o `plan-options` do funil); `null` = a leitura falhou. */
  plans: FamilyPlanOptionsView | null
  /** Quantas crianças cada plano cobre (`content.maxProfiles` das ofertas do catálogo). */
  maxProfiles: { code: number | null; community: number | null }
  /** Os filhos e as inscrições de cada um (`null` = os perfis não vieram). */
  kids: ChildAccess[] | null
  /** O teto de perfis da conta (`null` = ilimitado ou sem leitura). */
  profileLimit: number | null
  /** Os dados da conta (`null` = o `/auth/me` não veio). */
  me: AccountDataView | null
}

/**
 * A Conta (B8, lote 15; antes, 11/10/2026: assinatura, créditos, compras, senha e indicação num
 * lugar só). Primeiro o dinheiro e o acesso: "Você paga hoje", "De onde vem o acesso de cada
 * filho", "Minhas compras" (com o mesmo título: os Termos de Uso e as páginas de venda apontam
 * para ele) e "Se algo mudar". Ao lado, "Seus dados", os créditos, as chaves e a senha. O botão
 * "Tenho um código" leva à inscrição pelo código.
 */
export function AccountClient({
  parentName,
  plans,
  maxProfiles,
  kids,
  profileLimit,
  me,
}: AccountClientProps) {
  const [password, setPassword] = useState(false)
  const childNames = (kids ?? []).map((child) => child.name)
  return (
    <ParentShell active="conta" parentName={parentName}>
      <ParentPageTitle
        title="Conta"
        text="De onde vem o acesso dos seus filhos, o que você paga e os seus dados."
        action={<CodeButton />}
      />
      {/* Duas colunas que se acomodam quando um cartão some (sem assinatura, equipe sem teto de
          créditos): a da esquerda é o dinheiro e o acesso, a da direita os dados e a segurança. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <PayingToday view={plans} maxProfiles={maxProfiles} childNames={childNames} />
          <ChildrenAccess view={plans} items={kids} maxProfiles={profileLimit} />
          <FamilyScholarships
            names={new Map((kids ?? []).map((child) => [child.id, child.name]))}
          />
          {/* "Minhas compras" é o nome que os Termos de Uso e as páginas de venda dão ao lugar do
              cancelamento: o título precisa continuar existindo nesta página. */}
          <ParentSection title="Minhas compras" id="parents-my-purchases" className="min-w-0">
            <PendingPurchases />
            <ParentSubscriptions />
            <PurchaseHistory />
          </ParentSection>
          <IfSomethingChanges view={plans} childNames={childNames} />
        </div>
        <aside className="flex flex-col gap-6">
          <AccountData me={me} />
          <FamilyAiCredits />
          <AiTransparencyNotice />
          <StudioOpenRouterCard />
          {/* E-mails que você recebe (redesenho de 14/11/2026): o resumo da semana também mora
              na aba Progresso de cada filho, onde o próprio e-mail manda desligar. */}
          <WeeklyReportToggle />
          <PasswordCard onChange={() => setPassword(true)} />
        </aside>
      </div>
      <AmbassadorCard />
      {password ? <ParentPasswordChange onCancel={() => setPassword(false)} /> : null}
    </ParentShell>
  )
}
