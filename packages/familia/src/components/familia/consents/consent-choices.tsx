'use client'

import { CONSENT_PURPOSES, type ConsentPurpose } from '@sistemazero/core/consents'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import { OwnConsentCard, ParentConsentCard, PURPOSE_LABELS } from './consent-card'

const PLATFORM = { kind: 'platform' } as const

/**
 * Autorizações por finalidade (P1-02): uma linha por finalidade, no contexto geral da plataforma.
 * O cartão só é montado (e só lê o Auth) quando o responsável abre a linha. Quem decide guarda,
 * texto vigente e login recente é o Auth; sessão de suporte recebe a recusa do BFF e não vê botões.
 */
export function ChildConsents({ profileId, name }: { profileId: string; name: string }) {
  return (
    <ConsentChoices key={profileId} profileId={profileId} author={{ kind: 'guardian', name }} />
  )
}

export function OwnConsents({ profileId, userId }: { profileId: string; userId: string }) {
  return (
    <ConsentChoices
      key={`${profileId}:${userId}`}
      profileId={profileId}
      author={{ kind: 'owner', userId }}
    />
  )
}

function ConsentChoices({
  profileId,
  author,
}: {
  profileId: string
  author: { kind: 'guardian'; name: string } | { kind: 'owner'; userId: string }
}) {
  const [opened, setOpened] = useState<ReadonlySet<ConsentPurpose>>(() => new Set())
  const [changed, setChanged] = useState(false)
  const titleId = useId()
  useLearningRequestInstance(
    `consent-choices:${profileId}:${author.kind === 'owner' ? author.userId : 'guardian'}`,
    () => setChanged(true),
  )
  if (changed)
    return (
      <p role="alert">
        A sessão mudou. Reabra esta página na sua própria conta para conferir as autorizações.
      </p>
    )
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <h2 id={titleId} className="sz-display font-extrabold text-lg">
        {author.kind === 'owner' ? 'Minhas autorizações' : 'Autorizações'}
      </h2>
      <p className="text-muted-foreground text-sm">
        {author.kind === 'owner'
          ? 'Suas escolhas de privacidade são suas. Abra uma finalidade para ler o texto atual e decidir; o acompanhamento dos responsáveis é escolhido separadamente.'
          : `Cada finalidade tem uma decisão separada para ${author.name}. Abra uma linha para ler o texto e decidir.`}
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
              <summary className="sz-card flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 p-4 font-extrabold text-sm [&::-webkit-details-marker]:hidden">
                {author.kind === 'owner' && purpose === 'support_access'
                  ? 'Ajuda do suporte no meu perfil'
                  : PURPOSE_LABELS[purpose]}
                <ChevronDown
                  className="size-4 shrink-0 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              {opened.has(purpose) ? (
                <div className="mt-3">
                  {author.kind === 'owner' ? (
                    <OwnConsentCard
                      userId={author.userId}
                      profileId={profileId}
                      purpose={purpose}
                      context={PLATFORM}
                    />
                  ) : (
                    <ParentConsentCard profileId={profileId} purpose={purpose} context={PLATFORM} />
                  )}
                </div>
              ) : null}
            </details>
          </li>
        ))}
      </ul>
    </section>
  )
}
