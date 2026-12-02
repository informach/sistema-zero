'use client'

import { CONSENT_PURPOSES, type ConsentPurpose } from '@sistemazero/core/consents'
import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { ParentConsentCard, PURPOSE_LABELS } from './consent-card'

const PLATFORM = { kind: 'platform' } as const

/**
 * Autorizações por finalidade (P1-02): uma linha por finalidade, no contexto geral da plataforma.
 * O cartão só é montado (e só lê o Auth) quando o responsável abre a linha. Quem decide guarda,
 * texto vigente e login recente é o Auth; sessão de suporte recebe a recusa do BFF e não vê botões.
 */
export function ChildConsents({ profileId, name }: { profileId: string; name: string }) {
  const [opened, setOpened] = useState<ReadonlySet<ConsentPurpose>>(() => new Set())
  return (
    <section aria-labelledby="limites-autorizacoes" className="flex flex-col gap-3">
      <h2 id="limites-autorizacoes" className="sz-display font-extrabold text-lg">
        Autorizações
      </h2>
      <p className="text-muted-foreground text-sm">
        {`Cada finalidade tem uma decisão separada para ${name}. Abra uma linha para ler o texto e decidir.`}
      </p>
      <ul className="flex flex-col gap-3">
        {CONSENT_PURPOSES.map((purpose) => (
          <li key={purpose}>
            <details
              className="group"
              onToggle={(event) => {
                if (event.currentTarget.open && !opened.has(purpose))
                  setOpened((current) => new Set(current).add(purpose))
              }}
            >
              <summary className="kids-carta flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 p-4 font-extrabold text-sm [&::-webkit-details-marker]:hidden">
                {PURPOSE_LABELS[purpose]}
                <ChevronDown
                  className="size-4 shrink-0 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              {opened.has(purpose) ? (
                <div className="mt-3">
                  <ParentConsentCard profileId={profileId} purpose={purpose} context={PLATFORM} />
                </div>
              ) : null}
            </details>
          </li>
        ))}
      </ul>
    </section>
  )
}
