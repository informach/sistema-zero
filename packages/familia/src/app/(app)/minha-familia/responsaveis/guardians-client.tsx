'use client'

import {
  GuardedProfilePageSchema,
  type GuardedProfileSummary,
} from '@sistemazero/core/family-identity'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { Button } from '@sistemazero/ui/button'
import { RefreshCw, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useId, useState } from 'react'
import { apiGet } from '@/lib/api'
import { ParentShell } from '../_components/parent-shell'
import { ParentPageTitle, PRIMARY_ACTION, SECONDARY_ACTION } from '../_components/parent-ui'
import { GuardianManagementPanel } from './guardian-management-panel'
import { GuardianReviewInbox } from './guardian-review-inbox'
import { GuardianFeedback, guardianErrorCode } from './guardian-ui'

export function GuardiansClient({
  parentName,
  userId,
  initialProfileId,
  initialCaseId = null,
}: {
  parentName: string
  userId: string
  initialProfileId: string | null
  initialCaseId?: string | null
}) {
  const [profiles, setProfiles] = useState<GuardedProfileSummary[]>([]),
    [selected, setSelected] = useState<string | null>(null),
    [cursor, setCursor] = useState<string | null>(null),
    [error, setError] = useState<string | null>(null),
    [loading, setLoading] = useState(true),
    [reviewCaseId, setReviewCaseId] = useState<string | null>(initialCaseId),
    id = useId(),
    read = useCallback(
      async (after: string | null, signal?: AbortSignal) => {
        setLoading(true)
        setError(null)
        try {
          const query = after ? `?after=${encodeURIComponent(after)}` : '',
            page = GuardedProfilePageSchema.parse(
              await apiGet<unknown>(`/api/familia/guardians${query}`, undefined, { signal }),
            )
          if (signal?.aborted) return
          setProfiles((previous) =>
            after
              ? [
                  ...new Map(
                    [...previous, ...page.profiles].map((profile) => [profile.profileId, profile]),
                  ).values(),
                ]
              : [...page.profiles],
          )
          setCursor(page.nextCursor)
          setSelected(
            (previous) =>
              previous ??
              (initialProfileId
                ? (page.profiles.find((profile) => profile.profileId === initialProfileId)
                    ?.profileId ?? null)
                : (page.profiles[0]?.profileId ?? null)),
          )
        } catch (cause) {
          if (!signal?.aborted) {
            setProfiles([])
            setSelected(null)
            setError(guardianErrorCode(cause))
          }
        } finally {
          if (!signal?.aborted) setLoading(false)
        }
      },
      [initialProfileId],
    )
  useEffect(() => {
    const controller = new AbortController()
    void read(null, controller.signal)
    return () => controller.abort()
  }, [read])
  const profile = profiles.find((value) => value.profileId === selected),
    loginHref = `/minha-familia/confirmar?next=${encodeURIComponent('/minha-familia/responsaveis')}`
  return (
    <ParentShell active="familia" parentName={parentName}>
      <ParentPageTitle
        title="Responsáveis"
        text="Confira quem acompanha cada criança e escolha as permissões de cada pessoa."
        action={
          <Link href="/minha-familia/criancas" className={SECONDARY_ACTION}>
            Voltar para Família
          </Link>
        }
      />
      <GuardianReviewInbox
        key={reviewCaseId ?? 'all-review-cases'}
        userId={userId}
        initialCaseId={reviewCaseId}
        onAccepted={() => void read(null)}
      />
      <GuardianFeedback code={error} loginHref={loginHref} />
      {loading && profiles.length === 0 ? (
        <p role="status" className="sz-card p-6 text-muted-foreground">
          Conferindo as crianças que você acompanha…
        </p>
      ) : profiles.length === 0 ? (
        <div className="sz-card space-y-4 p-6">
          <ShieldCheck className="size-8 text-primary" aria-hidden="true" />
          <h2 className="sz-display text-xl">
            {error
              ? 'Não conseguimos conferir seus vínculos'
              : 'Nenhuma criança vinculada a este acesso'}
          </h2>
          <p className="text-muted-foreground">
            {error
              ? 'Tente consultar novamente antes de continuar.'
              : 'Se recebeu um convite, abra o link enviado pelo responsável e entre com o email convidado. O aceite não exige uma assinatura própria.'}
          </p>
          <Button type="button" className={PRIMARY_ACTION} onClick={() => void read(null)}>
            Consultar novamente
          </Button>
        </div>
      ) : (
        <>
          <div className="sz-card flex flex-wrap items-end gap-4 p-5 sm:p-6">
            <div className="min-w-0 flex-1 space-y-2">
              <label htmlFor={id} className="text-sm font-semibold">
                Criança
              </label>
              <select
                id={id}
                className="h-11 w-full rounded-xl border border-input bg-background px-3"
                value={selected ?? ''}
                onChange={(event) => setSelected(event.target.value || null)}
              >
                <option value="">Escolha uma criança</option>
                {profiles.map((value) => (
                  <option key={value.profileId} value={value.profileId}>
                    {value.label}
                  </option>
                ))}
              </select>
            </div>
            <Button
              type="button"
              className={SECONDARY_ACTION}
              disabled={loading}
              onClick={() => {
                setSelected(null)
                void read(null)
              }}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Atualizar lista
            </Button>
          </div>
          {cursor ? (
            <Button
              type="button"
              className={SECONDARY_ACTION}
              disabled={loading}
              onClick={() => void read(cursor)}
            >
              Carregar mais crianças
            </Button>
          ) : null}
          {profile ? (
            <GuardianManagementPanel
              key={profile.profileId}
              profile={profile}
              userId={userId}
              onDeparted={() => {
                setSelected(null)
                void read(null)
              }}
              onReviewRequested={setReviewCaseId}
            />
          ) : (
            <p className="sz-card p-6 text-sm text-muted-foreground">
              Selecione uma criança para conferir seus responsáveis. Se ela ainda não apareceu,
              carregue os próximos vínculos.
            </p>
          )}
        </>
      )}
    </ParentShell>
  )
}
