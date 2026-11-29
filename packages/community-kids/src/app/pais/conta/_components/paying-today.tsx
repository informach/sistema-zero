'use client'

import type { FamilyPlanOptionsView } from '@sistemazero/core/family-plan'
import { SubscriptionCardUpdate } from '@sistemazero/member-shell/components/billing/subscription-card-update'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  FAMILY_PLAN_READ_FAILED,
  PLANOS_HREF,
  payingToday,
  renewingSubscriptionId,
} from '@/lib/planos'
import { PRIMARY_ACTION } from '../../_components/parent-actions'
import { ParentSection } from '../../_components/parent-ui'
import { CancelPlanDialog } from './cancel-plan-dialog'

/**
 * "Você paga hoje" (B8, texto 9.1): o plano, o preço, o meio, o cartão, a próxima cobrança ou até
 * quando vale, os perfis extras e a troca guardada. Os botões: "Ver os planos"; "Trocar o cartão" e
 * "Cancelar o plano" só com a assinatura do plano renovando. Sem a leitura dos planos, a frase de
 * "não conseguimos conferir" e o caminho para a tela Planos.
 */
export function PayingToday({
  view,
  maxProfiles,
  childNames,
}: {
  view: FamilyPlanOptionsView | null
  maxProfiles: { code: number | null; community: number | null }
  childNames: readonly string[]
}) {
  const router = useRouter()
  const [canceling, setCanceling] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  if (!view)
    return (
      <ParentSection title="Você paga hoje" id="conta-paga-hoje">
        <section className="kids-carta flex flex-col gap-3 p-6">
          <p role="alert" className="m-0">
            {FAMILY_PLAN_READ_FAILED}
          </p>
          <Link href={PLANOS_HREF} className={`${PRIMARY_ACTION} self-start`}>
            Ver os planos
          </Link>
        </section>
      </ParentSection>
    )
  const paying = payingToday(view, { maxProfiles })
  const subscriptionId = renewingSubscriptionId(view.current)
  return (
    <ParentSection title="Você paga hoje" id="conta-paga-hoje">
      <section className="kids-carta flex flex-col gap-3 p-6">
        <p className="sz-display m-0 text-[1.5rem] leading-tight">{paying.title}</p>
        {paying.lines.map((line) => (
          <p key={line} className="m-0 text-muted-foreground text-sm">
            {line}
          </p>
        ))}
        {paying.extras.length ? (
          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
            {paying.extras.map((line) => (
              <li key={line.id}>{line.text}</li>
            ))}
          </ul>
        ) : null}
        {paying.change ? (
          <p className="m-0 rounded-2xl bg-(--band-amarelo) px-4 py-3 text-sm">
            <strong>{paying.change.lead}</strong> {paying.change.text}
          </p>
        ) : null}
        {message ? (
          <p
            role={message.ok ? 'status' : 'alert'}
            className={message.ok ? 'm-0 text-sm' : 'm-0 text-destructive text-sm'}
          >
            {message.text}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Link href={PLANOS_HREF} className={PRIMARY_ACTION}>
            Ver os planos
          </Link>
          {subscriptionId ? (
            <>
              <SubscriptionCardUpdate
                subscriptionId={subscriptionId}
                label="Trocar o cartão"
                onUpdated={() => router.refresh()}
                className="h-11 rounded-full"
              />
              <button
                type="button"
                className="min-h-11 font-bold text-destructive text-sm underline-offset-4 hover:underline"
                onClick={() => setCanceling(true)}
              >
                Cancelar o plano
              </button>
            </>
          ) : null}
        </div>
      </section>
      {canceling ? (
        <CancelPlanDialog
          view={view}
          childNames={childNames}
          onClose={() => setCanceling(false)}
          onDone={(result) => {
            setCanceling(false)
            setMessage(result)
            router.refresh()
          }}
        />
      ) : null}
    </ParentSection>
  )
}
