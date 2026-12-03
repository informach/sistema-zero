'use client'

import {
  type FamilyPricingStateRequest,
  type FamilyPricingStateView,
  FamilyPricingStateViewSchema,
} from '@sistemazero/core/family-commerce'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Spinner } from '@sistemazero/ui/spinner'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useCommunityRequests } from '@/components/admin/community-page'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import { formatCents } from '@/lib/format'

/** Navegação separada preserva o head atual e não usa revisão antiga para uma nova publicação. */
export function FamilyPriceHistory({ offerId, onClose }: { offerId: string; onClose: () => void }) {
  const { get } = useCommunityRequests('kids'),
    [query, setQuery] = useState<Partial<FamilyPricingStateRequest>>({})
  const [view, setView] = useState<FamilyPricingStateView | null>(null),
    [loading, setLoading] = useState(true),
    [failed, setFailed] = useState(false)
  const sequence = useRef(0)
  const load = useCallback(async () => {
    const current = ++sequence.current,
      params = new URLSearchParams({ historyOfferId: offerId, limit: '20' })
    for (const [key, value] of Object.entries(query))
      if (value !== undefined) params.set(key, String(value))
    setLoading(true)
    setFailed(false)
    try {
      const next = FamilyPricingStateViewSchema.parse(
        await get<unknown>(`/api/catalog/family-prices/state?${params}`),
      )
      if (next.offers.length !== 1 || next.offers[0]?.offerId !== offerId)
        throw new Error('Oferta não encontrada no histórico.')
      if (sequence.current === current) setView(next)
    } catch (error) {
      if (sequence.current === current && !isCanceledCommunityRequest(error)) setFailed(true)
    } finally {
      if (sequence.current === current) setLoading(false)
    }
  }, [get, offerId, query])
  useEffect(() => {
    void load()
  }, [load])
  const offer = view?.offers[0]
  return (
    <Dialog
      open
      onClose={onClose}
      title="Histórico comercial"
      description={offer?.name ?? 'Revisões e publicações imutáveis desta oferta.'}
      className="max-w-3xl"
      footer={
        <Button variant="outline" onClick={onClose}>
          Fechar histórico
        </Button>
      }
    >
      <div className="min-w-0 space-y-5">
        {loading ? (
          <p role="status" className="flex items-center gap-2 text-sm">
            <Spinner />
            Consultando o histórico…
          </p>
        ) : null}
        {failed ? (
          <div role="alert" className="space-y-2 text-sm">
            <p>Não foi possível consultar esta página do histórico.</p>
            <Button variant="outline" onClick={() => void load()}>
              Tentar histórico novamente
            </Button>
          </div>
        ) : null}
        {offer && !failed ? (
          <>
            <p className="text-sm text-muted-foreground">
              Última revisão registrada: {offer.latestRevision}. Revisão vigente:{' '}
              {offer.head?.revision ?? 'nenhuma'}.
            </p>
            <section className="space-y-3">
              <h3 className="font-bold">Revisões anteriores</h3>
              <p className="text-sm text-muted-foreground">
                {offer.revisions.length} nesta página
                {offer.history ? ` · ${offer.history.revisionsTotal} registradas` : ''}.
              </p>
              <ul className="space-y-3 text-sm">
                {offer.revisions.map((revision) => (
                  <li key={revision.id} className="space-y-1 rounded-lg border border-border p-3">
                    <p className="font-medium">
                      Revisão {revision.revision} · {formatCents(revision.priceCents)}
                    </p>
                    <p>
                      Termos {revision.termsVersion} · garantia de {revision.guaranteeDays} dias
                    </p>
                    <a
                      href={revision.termsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="break-all underline underline-offset-4"
                    >
                      Documento dos termos
                    </a>
                  </li>
                ))}
              </ul>
              <Button
                variant="outline"
                disabled={loading || !offer.history?.nextRevisionBefore}
                onClick={() =>
                  setQuery((old) => ({
                    ...old,
                    revisionBefore: offer.history?.nextRevisionBefore ?? undefined,
                  }))
                }
              >
                Carregar revisões mais antigas
              </Button>
            </section>
            <section className="space-y-3">
              <h3 className="font-bold">Publicações e retiradas</h3>
              <p className="text-sm text-muted-foreground">
                {offer.publications.length} nesta página
                {offer.history ? ` · ${offer.history.publicationsTotal} registradas` : ''}.
              </p>
              <ul className="space-y-3 text-sm">
                {offer.publications.map((publication) => (
                  <li key={publication.operationId} className="rounded-lg border border-border p-3">
                    <p className="font-medium">
                      {publication.kind === 'publish' ? 'Publicação' : 'Retirada'}
                      {publication.revision ? ` da revisão ${publication.revision}` : ''} ·{' '}
                      {new Date(publication.happenedAt).toLocaleString('pt-BR')}
                    </p>
                    {publication.reason ? (
                      <p className="mt-1 whitespace-pre-wrap break-words">{publication.reason}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
              <Button
                variant="outline"
                disabled={loading || !offer.history?.nextPublicationBefore}
                onClick={() => {
                  const next = offer.history?.nextPublicationBefore
                  if (next)
                    setQuery((old) => ({
                      ...old,
                      publicationBeforeAt: next.happenedAt,
                      publicationBeforeKind: next.kind,
                      publicationBeforeId: next.operationId,
                    }))
                }}
              >
                Carregar publicações mais antigas
              </Button>
            </section>
            <Button variant="ghost" disabled={loading} onClick={() => setQuery({})}>
              Voltar ao início do histórico
            </Button>
          </>
        ) : null}
      </div>
    </Dialog>
  )
}
