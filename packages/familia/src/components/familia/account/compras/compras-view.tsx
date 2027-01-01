'use client'

import { PendingPurchases } from '@sistemazero/member-shell/components/commerce/pending-purchases'
import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, Suspense, use, useCallback, useState } from 'react'
import { PurchasesClient, SubscriptionsSection } from '@/app/(app)/conta/compras/purchases-client'
import type { HistoricoDeCursos } from '@/components/familia/account/compras/cursos-comprados'
import { CourseCreditsSection } from '@/components/familia/account/course-credits-section'
import { FamilyExtrasSection } from '@/components/familia/account/family-extras-section'
import { FamilyScholarships } from '@/components/familia/account/family-scholarships'
import { SemanaEmFamilia } from '@/components/familia/home/semana-em-familia'
import {
  type AssinaturaNaTela,
  type CriancaDaFamilia,
  type CriancasNoPlano,
  podeIncluirExtra,
} from '@/lib/compras'
import { FAMILIA_ROUTES, MEUS_CURSOS_HREF } from '@/lib/familia-routes'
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
  plano,
  lotacao,
  vagas,
  contaPropria,
  criancas,
  filhos,
  initialPayer,
  pedidoDaExtra,
  escola,
  cursosAnteriores,
  escolaDepois,
}: {
  plano?: Promise<'active' | 'none' | 'unknown'>
  lotacao?: Promise<boolean | undefined>
  vagas?: ReactNode
  /** O `sub` da sessão regular própria; `null` em suporte, perfil e Kids. */
  contaPropria: string | null
  criancas: CriancasNoPlano | null
  filhos: readonly CriancaDaFamilia[]
  initialPayer: PayerForm | null
  pedidoDaExtra: string | null
  escola?: ReactNode
  cursosAnteriores?: HistoricoDeCursos['items']
  escolaDepois?: ReactNode
}) {
  const [revisao, atualizar] = useState(0)
  const [destaque, setDestaque] = useState<AssinaturaNaTela | null>(null)
  const onDestaque = useCallback((item: AssinaturaNaTela | null) => setDestaque(item), [])

  return (
    <div className="sz-page flex flex-col gap-6 pt-7 pb-16">
      <header className="flex flex-col gap-2">
        <nav aria-label="Caminho" className="flex items-center gap-1.5 text-[0.85rem]">
          <Link
            prefetch={false}
            href={FAMILIA_ROUTES.conta}
            className="sz-link inline-flex min-h-11 items-center min-w-11"
          >
            Conta
          </Link>
          <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
          <span aria-current="page" className="text-muted-foreground">
            Compras e assinatura
          </span>
        </nav>
        <h1 className="sz-h1">Compras e assinatura</h1>
        <p className="sz-lead">Confira o que você comprou e acompanhe os pagamentos.</p>
        <nav
          aria-label="Atalhos de compras"
          className="flex flex-wrap items-center gap-x-5 gap-y-1"
        >
          <a className="sz-link inline-flex items-center min-h-11" href="#compras-historico">
            Ver pagamentos
          </a>
          <Link
            className="sz-link inline-flex items-center min-h-11"
            href={MEUS_CURSOS_HREF}
            prefetch={false}
          >
            Ver meus cursos
          </Link>
          {contaPropria ? (
            <Link
              className="sz-link inline-flex items-center min-h-11"
              href="/ajuda?canal=financeiro#falar"
              prefetch={false}
            >
              Ajuda com uma cobrança
            </Link>
          ) : null}
        </nav>
      </header>
      {contaPropria ? <SemanaEmFamilia local="compras" viewerId={contaPropria} /> : null}
      <Suspense fallback={<p role="status">Conferindo sua assinatura…</p>}>
        <SubscriptionsSection
          plano={plano}
          key={revisao}
          criancas={criancas}
          lerFamilia={contaPropria !== null}
          onDestaque={onDestaque}
        />
      </Suspense>
      {contaPropria ? vagas : null}
      {escola}
      {contaPropria ? (
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <OrigemDasVagas criancas={filhos} />
          <Suspense fallback={null}>
            <ExtrasDoPacote
              lotacao={lotacao}
              destaque={destaque}
              viewerId={contaPropria}
              initialPayer={initialPayer ?? undefined}
              pedidoInicial={pedidoDaExtra}
            />
          </Suspense>
        </div>
      ) : null}
      {contaPropria ? (
        <div className="grid items-start gap-5 xl:grid-cols-2">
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
      <PurchasesClient
        historicoDeCursos={
          contaPropria && cursosAnteriores ? { items: cursosAnteriores, filhos } : undefined
        }
        semRenovacao={
          destaque &&
          (destaque.cancelRequestedAt ||
            destaque.status === 'CANCELED' ||
            destaque.status === 'EXPIRED')
            ? destaque.id
            : undefined
        }
        onRegularizada={() => atualizar((n) => n + 1)}
        familia={contaPropria !== null}
      />
      {escolaDepois}
    </div>
  )
}

/** Aguarda só esta seção, sem atrasar o histórico se a consulta de vagas demorar. */
function ExtrasDoPacote({
  lotacao,
  destaque,
  ...props
}: {
  lotacao?: Promise<boolean | undefined>
  destaque: AssinaturaNaTela | null
  viewerId: string
  initialPayer?: PayerForm
  pedidoInicial: string | null
}) {
  const lotado = lotacao ? use(lotacao) : undefined
  return <FamilyExtrasSection {...props} podeIncluir={podeIncluirExtra(destaque, lotado)} />
}
