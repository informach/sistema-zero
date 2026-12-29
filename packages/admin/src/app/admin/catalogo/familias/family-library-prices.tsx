'use client'

import {
  type ActivityLibraryCommercialSearchPage,
  ActivityLibraryCommercialSearchPageSchema,
} from '@sistemazero/core/activity-library'
import {
  type FamilyCatalogPreparation,
  FamilyCatalogPreparationSchema,
  type FamilyCatalogSourceView,
  FamilyCatalogSourceViewSchema,
} from '@sistemazero/core/family-commerce'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Spinner } from '@sistemazero/ui/spinner'
import { useId, useRef, useState } from 'react'
import { useCommunityRequests } from '@/components/admin/community-page'
import { useConfirm } from '@/components/admin/use-confirm'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import { formatCents } from '@/lib/format'

/** A busca escolhe o destino; só a nova consulta da fonte qualifica os rascunhos. */
export function FamilyLibraryPrices({
  onPrepared,
}: {
  onPrepared: (receipt: FamilyCatalogPreparation) => void
}) {
  const { send } = useCommunityRequests('kids'),
    id = useId(),
    { confirm, confirmDialog } = useConfirm()
  const [query, setQuery] = useState(''),
    [page, setPage] = useState<ActivityLibraryCommercialSearchPage | null>(null)
  const [source, setSource] = useState<FamilyCatalogSourceView | null>(null),
    [busy, setBusy] = useState(false)
  const [preparing, setPreparing] = useState(false),
    [error, setError] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<FamilyCatalogPreparation | null>(null)
  const operation = useRef<{ key: string; id: string } | null>(null),
    sequence = useRef(0)
  const fail = (cause: unknown) => {
    if (!isCanceledCommunityRequest(cause))
      setError(
        cause &&
          typeof cause === 'object' &&
          'status' in cause &&
          typeof cause.status === 'number' &&
          'message' in cause &&
          typeof cause.message === 'string'
          ? cause.message
          : 'Não foi possível consultar a biblioteca. Tente novamente.',
      )
  }
  async function search(afterLibraryId?: string) {
    const current = ++sequence.current,
      request = { query: query.trim(), limit: 20, ...(afterLibraryId ? { afterLibraryId } : {}) }
    setBusy(true)
    setError(null)
    try {
      const answer = ActivityLibraryCommercialSearchPageSchema.parse(
        await send<unknown>('/api/catalog/family-prices/libraries/search', 'POST', request),
      )
      if (JSON.stringify(answer.request) !== JSON.stringify(request))
        throw new Error('A página não corresponde à busca solicitada.')
      if (sequence.current === current) setPage(answer)
    } catch (cause) {
      if (sequence.current === current) fail(cause)
    } finally {
      if (sequence.current === current) setBusy(false)
    }
  }
  async function select(libraryId: string) {
    const current = ++sequence.current
    setBusy(true)
    setError(null)
    setSource(null)
    setReceipt(null)
    try {
      const next = FamilyCatalogSourceViewSchema.parse(
        await send<unknown>('/api/catalog/family-prices/source/library', 'POST', { libraryId }),
      )
      if (next.library?.libraryId !== libraryId)
        throw new Error('A fonte não corresponde à biblioteca selecionada.')
      if (sequence.current === current) {
        setSource(next)
        setReceipt(null)
      }
    } catch (cause) {
      if (sequence.current === current) fail(cause)
    } finally {
      if (sequence.current === current) setBusy(false)
    }
  }
  async function prepare() {
    const selected = source,
      library = selected?.library
    if (!selected || !library || preparing) return
    const key = JSON.stringify([selected.sourceSha256, library.libraryId, library.fingerprint])
    if (operation.current?.key !== key) operation.current = { key, id: crypto.randomUUID() }
    const operationId = operation.current.id
    setPreparing(true)
    setError(null)
    try {
      const result = FamilyCatalogPreparationSchema.parse(
        await send<unknown>('/api/catalog/family-prices/prepare', 'POST', {
          operationId,
          expectedSourceSha256: selected.sourceSha256,
          librarySelection: {
            libraryId: library.libraryId,
            expectedFingerprint: library.fingerprint,
          },
        }),
      )
      if (
        result.operationId !== operationId ||
        result.sourceSha256 !== selected.sourceSha256 ||
        result.library?.fingerprint !== library.fingerprint ||
        result.library.libraryId !== library.libraryId
      )
        throw new Error(
          'O recibo não corresponde à preparação da biblioteca. Confira antes de continuar.',
        )
      setReceipt(result)
      onPrepared(result)
    } catch (cause) {
      fail(cause)
    } finally {
      setPreparing(false)
    }
  }
  const selectedOffer = source?.offers[0]
  return (
    <Card className="min-w-0 space-y-4 p-5 md:p-6">
      <div>
        <h2 className="font-display text-xl font-bold">Preços de uma biblioteca</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Encontre um acervo publicado e confira suas duas condições. Novas atividades publicadas
          durante a vigência fazem parte da licença. Preparar não libera vendas.
        </p>
      </div>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          void search()
        }}
      >
        <label htmlFor={`${id}-query`} className="min-w-0 flex-1 space-y-2 text-sm font-medium">
          Nome ou assunto da biblioteca
          <Input
            id={`${id}-query`}
            value={query}
            maxLength={120}
            onChange={(event) => setQuery(event.target.value)}
            disabled={preparing}
          />
        </label>
        <Button type="submit" variant="outline" disabled={busy || preparing}>
          {busy ? <Spinner /> : null}Buscar bibliotecas
        </Button>
      </form>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {page ? (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Resultados desta página para{' '}
            {page.request.query ? `“${page.request.query}”` : 'todos os assuntos'}.
          </p>
          {page.libraries.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma biblioteca publicada com atividade vigente nesta busca.
            </p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {page.libraries.map((library) => (
                <li
                  key={library.libraryId}
                  className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div className="min-w-0">
                    <p className="break-words font-medium">{library.title}</p>
                    <p className="break-all text-xs text-muted-foreground">{library.slug}</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy || preparing}
                    aria-label={`Conferir preços de ${library.title}`}
                    onClick={() => void select(library.libraryId)}
                  >
                    Conferir preços
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {page.nextLibraryId ? (
            <Button
              type="button"
              variant="outline"
              disabled={busy || preparing || query.trim() !== page.request.query}
              onClick={() => void search(page.nextLibraryId ?? undefined)}
            >
              Próxima página de bibliotecas
            </Button>
          ) : null}
          {page.request.afterLibraryId ? (
            <Button
              type="button"
              variant="ghost"
              disabled={busy || preparing}
              onClick={() => void search()}
            >
              Voltar ao início da busca
            </Button>
          ) : null}
        </div>
      ) : null}
      {source?.library && selectedOffer ? (
        <div className="space-y-3 rounded-lg border border-border p-4">
          <h3 className="font-display text-lg font-bold">{source.library.title}</h3>
          <p className="text-sm text-muted-foreground">
            Até {selectedOffer.benefits.libraryProfileCapacity} perfis por licença. Acervo completo,
            novas atividades durante a vigência e ferramentas dentro das atividades.
          </p>
          <ul className="space-y-2 text-sm">
            {source.offers.map((offer) => (
              <li key={offer.code}>
                <strong>{formatCents(offer.priceCents)}</strong> ·{' '}
                {offer.pricingMode === 'subscription'
                  ? 'por mês, com renovação automática'
                  : `pagamento único para ${offer.months} meses, sem renovação automática`}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            Metadados conferidos na versão {source.library.metadataVersion}. Alterações antes da
            preparação pedem nova conferência.
          </p>
          <Button
            className="h-auto min-h-8 max-w-full whitespace-normal py-2"
            disabled={busy || preparing}
            onClick={() =>
              confirm({
                title: 'Preparar esta biblioteca?',
                message: `Serão preparados 1 produto e 2 rascunhos de oferta para ${source.library?.title}. O preço e a entrega ainda exigem os aceites da gestão.`,
                confirmText: 'Preparar biblioteca',
                onConfirm: prepare,
              })
            }
          >
            {preparing ? <Spinner /> : null}
            {receipt ? 'Conferir preparação da biblioteca' : 'Preparar biblioteca selecionada'}
          </Button>
          {receipt ? (
            <p role="status" className="text-sm">
              Biblioteca preparada. As duas ofertas estão selecionadas na gestão de revisões abaixo.
            </p>
          ) : null}
        </div>
      ) : null}
      {confirmDialog}
    </Card>
  )
}
