import { PendingPurchases } from '@sistemazero/member-shell/components/commerce/pending-purchases'
import { Suspense } from 'react'
import { PageBand, PageBody } from '@/components/community/page'
import { CourseCreditsSection } from '@/components/familia/account/course-credits-section'
import { FamilyExtrasSection } from '@/components/familia/account/family-extras-section'
import { FamilyRenewalSection } from '@/components/familia/account/family-renewal-section'
import { FamilyScholarships } from '@/components/familia/account/family-scholarships'
import {
  ChildrenSchoolAccessAfterRead,
  SchoolIfSomethingChangesAfterRead,
} from '@/components/familia/school/children-school-access'
import { readChildrenSchoolAccessReadonly } from '@/server/school-routes'
import { getSession } from '@/server/session'
import { PurchasesClient, SubscriptionsSection } from './purchases-client'

export const dynamic = 'force-dynamic'

export default async function PurchasesPage() {
  // As extras da mensalidade e o crédito do curso são da conta adulta própria com a sessão regular do Família; o
  // servidor confere de novo e recusa suporte, perfil e Kids.
  const session = await getSession()
  const extrasViewer =
    session && !session.act && !session.kids && !session.activeProfile && session.regularSessionId
      ? session.id
      : null
  // Lote D1 (F6 do canvas): a fonte Escola de cada filho, POR PERFIL (a vaga lida no Members). A
  // leitura começa aqui e NÃO é esperada: as duas seções a esperam dentro do Suspense, e a assinatura
  // e as compras aparecem antes. Sem filho com a vaga lida, nada da escola aparece.
  const schoolAccess = readChildrenSchoolAccessReadonly(session).catch(() => null)
  return (
    <>
      <PageBand
        back={{ href: '/conta', label: 'Meu perfil' }}
        title="Compras e assinatura"
        lead="O que você comprou, como pagou e a sua assinatura."
      >
        {/* A assinatura no palco, o histórico na bancada (Estúdio à noite). */}
        <div className="mt-6">
          <SubscriptionsSection />
        </div>
      </PageBand>
      <PageBody className="gap-10">
        <Suspense fallback={null}>
          <ChildrenSchoolAccessAfterRead read={schoolAccess} />
        </Suspense>
        {extrasViewer ? <FamilyRenewalSection viewerId={extrasViewer} /> : null}
        {extrasViewer ? <FamilyExtrasSection viewerId={extrasViewer} /> : null}
        {extrasViewer ? <CourseCreditsSection viewerId={extrasViewer} /> : null}
        {/* As bolsas da família (P1-09, vindas do Kids com o #32): sem bolsa, nada aparece. */}
        {extrasViewer ? <FamilyScholarships /> : null}
        <PendingPurchases />
        <PurchasesClient />
        <Suspense fallback={null}>
          <SchoolIfSomethingChangesAfterRead read={schoolAccess} />
        </Suspense>
      </PageBody>
    </>
  )
}
