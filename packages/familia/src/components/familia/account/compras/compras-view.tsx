'use client'

import { PendingPurchases } from '@sistemazero/member-shell/components/commerce/pending-purchases'
import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useCallback, useState } from 'react'
import { PurchasesClient, SubscriptionsSection } from '@/app/(app)/conta/compras/purchases-client'
import { CourseCreditsSection } from '@/components/familia/account/course-credits-section'
import { FamilyExtrasSection } from '@/components/familia/account/family-extras-section'
import { FamilyScholarships } from '@/components/familia/account/family-scholarships'
import type { AssinaturaNaTela, CriancaDaFamilia, CriancasNoPlano } from '@/lib/compras'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { PayerForm } from '@/lib/family-subscribe'
import { OrigemDasVagas } from './origem-das-vagas'

/**
 * Compras e assinatura da Mesa da família (lote 6, prancha `Compras`), na ordem da prancha: a
 * assinatura em destaque, "De onde vem a vaga" ao lado das crianças extras, o crédito de curso ao
 * lado das bolsas e compras pendentes, e o histórico. As partes da família (vagas, extras, crédito,
 * bolsas e o histórico da família) só na conta adulta própria (`contaPropria`); o servidor confere
 * tudo de novo. As seções da escola chegam prontas do servidor (`escola`, `escolaDepois`). A
 * página inteira (a migalha e o título) mora aqui: a prova de navegador monta o mesmo componente.
 */
export function ComprasView({
  contaPropria,
  criancas,
  filhos,
  initialPayer,
  pedidoDaExtra,
  escola,
  escolaDepois,
}: {
  /** O `sub` da sessão regular própria; `null` em suporte, perfil e Kids. */
  contaPropria: string | null
  criancas: CriancasNoPlano | null
  filhos: readonly CriancaDaFamilia[]
  initialPayer: PayerForm | null
  pedidoDaExtra: string | null
  escola?: ReactNode
  escolaDepois?: ReactNode
}) {
  const [destaque, setDestaque] = useState<AssinaturaNaTela | null>(null)
  const onDestaque = useCallback((item: AssinaturaNaTela | null) => setDestaque(item), [])
  const podeIncluir = Boolean(
    destaque?.daFamilia &&
      destaque.status === 'ACTIVE' &&
      !destaque.cancelRequestedAt &&
      destaque.podeTrocarCartao,
  )

  return (
    <div className="sz-page flex flex-col gap-6 pt-7 pb-16">
      <header className="flex flex-col gap-2">
        <nav aria-label="Caminho" className="flex items-center gap-1.5 text-[0.85rem]">
          <Link prefetch={false} href={FAMILIA_ROUTES.conta} className="sz-link font-bold">
            Conta
          </Link>
          <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
          <span aria-current="page" className="text-muted-foreground">
            Compras e assinatura
          </span>
        </nav>
        <h1 className="sz-h1">Compras e assinatura</h1>
        <p className="sz-lead">
          O que a família contratou, de onde vem a vaga de cada criança e tudo o que já foi pago.
        </p>
      </header>
      <SubscriptionsSection
        criancas={criancas}
        lerFamilia={contaPropria !== null}
        onDestaque={onDestaque}
      />
      {escola}
      {contaPropria ? (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <OrigemDasVagas criancas={filhos} />
          <FamilyExtrasSection
            viewerId={contaPropria}
            podeIncluir={podeIncluir}
            initialPayer={initialPayer ?? undefined}
            pedidoInicial={pedidoDaExtra}
          />
        </div>
      ) : null}
      {contaPropria ? (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <CourseCreditsSection viewerId={contaPropria} />
          <section
            aria-labelledby="compras-bolsas"
            className="sz-card flex flex-col gap-3.5 p-6 max-md:p-5"
          >
            <h2 id="compras-bolsas" className="sz-h3">
              Bolsas e compras pendentes
            </h2>
            <FamilyScholarships embutido />
            <PendingPurchases />
          </section>
        </div>
      ) : (
        <PendingPurchases />
      )}
      <PurchasesClient familia={contaPropria !== null} />
      {escolaDepois}
    </div>
  )
}
