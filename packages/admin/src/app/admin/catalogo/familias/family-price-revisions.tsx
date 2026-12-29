'use client'

import {
  type FamilyPricingStateRequest,
  type FamilyPricingStateView,
  FamilyPricingStateViewSchema,
} from '@sistemazero/core/family-commerce'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { Textarea } from '@sistemazero/ui/textarea'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useCommunityRequests } from '@/components/admin/community-page'
import { LoadError } from '@/components/admin/empty-state'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import { formatCents } from '@/lib/format'
import { FamilyPriceHistory } from './family-price-history'

type OfferState = FamilyPricingStateView['offers'][number]
type Approval = FamilyPricingStateView['approvals'][number]
type Action =
  | { kind: 'draft' | 'publish' | 'withdraw' | 'discard'; offerId: string }
  | { kind: 'revoke'; approvalId: string }

const OFFER_STATUS: Record<OfferState['offerStatus'], string> = {
  draft: 'Rascunho',
  active: 'À venda',
  paused: 'Pausada',
  archived: 'Arquivada',
}
const REVISION_STATE = { draft: 'em rascunho', published: 'publicada', withdrawn: 'retirada' }
const SHA256 = /^[a-f0-9]{64}$/

function message(error: unknown, fallback: string) {
  return error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message
    ? error.message
    : fallback
}

/**
 * Revisões de preço das ofertas familiares: criar a partir da fonte, publicar com aceites
 * registrados e retirar. Publicar não coloca a oferta à venda; a ativação é outra etapa.
 */
export function FamilyPriceRevisions({
  scope = 'homologation',
  audience,
  refreshKey,
  productId = null,
}: {
  audience: 'kids'
  scope?: 'homologation' | 'sale'
  productId?: string | null
  /** Muda quando a página prepara o catálogo: a lista é relida. */
  refreshKey: string | null
}) {
  const { get, send } = useCommunityRequests(audience)
  const [snapshot, setSnapshot] = useState<{
    productId: string | null
    view: FamilyPricingStateView
  } | null>(null)
  const view = snapshot?.productId === productId ? snapshot.view : null
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [action, setAction] = useState<Action | null>(null)
  const query = useRef<Partial<FamilyPricingStateRequest>>({ limit: 20 })
  const offerHistory = useRef<(string | undefined)[]>([]),
    approvalHistory = useRef<(string | undefined)[]>([])
  const requestSequence = useRef(0)
  const [historyOfferId, setHistoryOfferId] = useState<string | null>(null)
  const load = useCallback(async () => {
    const sequence = ++requestSequence.current,
      params = new URLSearchParams()
    for (const [key, value] of Object.entries({
      ...query.current,
      ...(productId ? { productId } : {}),
    }))
      if (value !== undefined) params.set(key, String(value))
    setLoading(true)
    setFailed(false)
    try {
      const next = FamilyPricingStateViewSchema.parse(
        await get<unknown>(`/api/catalog/family-prices/state?${params}`),
      )
      if (productId && next.offers.some((offer) => offer.productId !== productId))
        throw new Error('Resposta fora do produto selecionado.')
      if (sequence === requestSequence.current) setSnapshot({ productId, view: next })
    } catch (error) {
      if (sequence === requestSequence.current && !isCanceledCommunityRequest(error))
        setFailed(true)
    } finally {
      if (sequence === requestSequence.current) setLoading(false)
    }
  }, [get, productId])
  // biome-ignore lint/correctness/useExhaustiveDependencies: refreshKey sinaliza novo preparo.
  useEffect(() => {
    query.current = { limit: 20 }
    offerHistory.current = []
    approvalHistory.current = []
    setAction(null)
    setHistoryOfferId(null)
    void load()
  }, [load, refreshKey])
  const nextOffers = () => {
    const next = view?.pagination?.nextOfferId
    if (!next) return
    offerHistory.current.push(query.current.afterOfferId)
    query.current = { ...query.current, afterOfferId: next }
    void load()
  }
  const previousOffers = () => {
    if (!offerHistory.current.length) return
    query.current = { ...query.current, afterOfferId: offerHistory.current.pop() }
    void load()
  }
  const nextApprovals = () => {
    const next = view?.pagination?.nextApprovalId
    if (!next) return
    approvalHistory.current.push(query.current.afterApprovalId)
    query.current = { ...query.current, afterApprovalId: next }
    void load()
  }
  const previousApprovals = () => {
    if (!approvalHistory.current.length) return
    query.current = { ...query.current, afterApprovalId: approvalHistory.current.pop() }
    void load()
  }

  return (
    <Card className="space-y-4 p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <h2 className="font-display text-xl font-bold">Revisões de preço</h2>
          <p className="max-w-3xl text-[15px] text-muted-foreground">
            A cotação só usa o preço de uma revisão publicada. Para publicar, registre o aceite do
            preço e a qualificação da entrega. Publicar não coloca a oferta à venda.
          </p>
        </div>
        <Button variant="outline" onClick={() => void load()} disabled={loading}>
          Atualizar revisões
        </Button>
      </div>
      {loading && !view ? (
        <div role="status" className="flex items-center gap-3 py-6 text-muted-foreground">
          <Spinner /> Carregando as revisões…
        </div>
      ) : failed || !view ? (
        <LoadError what="as revisões de preço" onRetry={() => void load()} />
      ) : (
        <>
          {view.offers.length === 0 ? (
            <p className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
              Não há ofertas nesta página. Volte à página anterior, mude a seleção ou prepare os
              cadastros acima.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <caption className="sr-only">
                  Revisão vigente e próxima ação de cada oferta familiar.
                </caption>
                <TableHeader>
                  <TableRow>
                    <TableHead>Oferta</TableHead>
                    <TableHead>Revisão vigente</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {view.offers.map((offer) => {
                    const latest = offer.revisions[0]
                    const head = offer.head
                    const draft = latest?.state === 'draft' ? latest : null
                    const staleDraft = draft !== null && draft.sourceSha256 !== view.sourceSha256
                    return (
                      <TableRow key={offer.offerId} data-offer={offer.code}>
                        <TableCell className="whitespace-normal align-top">
                          <p className="font-bold">{offer.name}</p>
                          <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                            {offer.code}
                          </p>
                          <Badge variant="muted" className="mt-2">
                            {OFFER_STATUS[offer.offerStatus]}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-normal align-top text-sm">
                          {head ? (
                            <>
                              <p className="font-bold tabular-nums">
                                {formatCents(head.priceCents)}
                              </p>
                              <p className="mt-1 text-muted-foreground">
                                Revisão {head.revision}, {REVISION_STATE[head.state]} · termos{' '}
                                {head.termsVersion}
                              </p>
                            </>
                          ) : (
                            <p className="text-muted-foreground">Sem revisão publicada</p>
                          )}
                          {draft ? (
                            <p className="mt-1 text-muted-foreground">
                              Revisão {draft.revision} aguardando publicação
                            </p>
                          ) : null}
                          {staleDraft ? (
                            <p className="mt-1 font-medium text-destructive">
                              Rascunho feito com outra versão da tabela de preços. Descarte e crie
                              uma revisão nova.
                            </p>
                          ) : null}
                        </TableCell>
                        <TableCell className="align-top">
                          <fieldset
                            disabled={loading}
                            className="flex min-w-0 flex-wrap justify-end gap-2"
                          >
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setHistoryOfferId(offer.offerId)}
                            >
                              Histórico
                            </Button>
                            {draft ? (
                              <>
                                {staleDraft ? null : (
                                  <Button
                                    size="sm"
                                    onClick={() =>
                                      setAction({ kind: 'publish', offerId: offer.offerId })
                                    }
                                  >
                                    Publicar revisão {draft.revision}
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    setAction({ kind: 'discard', offerId: offer.offerId })
                                  }
                                >
                                  Descartar rascunho
                                </Button>
                              </>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setAction({ kind: 'draft', offerId: offer.offerId })}
                              >
                                Nova revisão
                              </Button>
                            )}
                            {offer.head?.state === 'published' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setAction({ kind: 'withdraw', offerId: offer.offerId })
                                }
                              >
                                Retirar
                              </Button>
                            ) : null}
                          </fieldset>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-muted-foreground">
              Página {offerHistory.current.length + 1} de ofertas · {view.offers.length} nesta
              página{productId ? ' · produto selecionado' : ''}.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={loading || !offerHistory.current.length || action !== null}
                onClick={previousOffers}
              >
                Ofertas anteriores
              </Button>
              <Button
                variant="outline"
                disabled={loading || !view.pagination?.nextOfferId || action !== null}
                onClick={nextOffers}
              >
                Próximas ofertas
              </Button>
            </div>
          </div>
          <details className="rounded-lg border border-border px-4 py-3 text-sm">
            <summary className="cursor-pointer font-bold">
              Aceites registrados nesta página ({view.approvals.length})
            </summary>
            {view.approvals.length === 0 ? (
              <p className="mt-3 text-muted-foreground">Nenhum aceite registrado ainda.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {view.approvals.map((approval) => (
                  <li
                    key={approval.id}
                    className="flex flex-wrap items-start justify-between gap-3 border-t border-border pt-3 first:border-t-0 first:pt-0"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium">
                        {approval.kind === 'pricing'
                          ? 'Aceite de preço'
                          : 'Qualificação da entrega'}{' '}
                        · {approval.scope === 'homologation' ? 'homologação' : 'venda'} ·{' '}
                        {approval.offerIds.length === 1
                          ? '1 oferta'
                          : `${approval.offerIds.length} ofertas`}
                      </p>
                      <a
                        href={approval.documentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block break-all text-muted-foreground underline underline-offset-4"
                      >
                        {approval.documentUrl}
                      </a>
                      {approval.state === 'revoked' ? (
                        <p className="text-muted-foreground">Revogado: {approval.revokeReason}</p>
                      ) : null}
                    </div>
                    {approval.state === 'active' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setAction({ kind: 'revoke', approvalId: approval.id })}
                      >
                        Revogar
                      </Button>
                    ) : (
                      <Badge variant="muted">Revogado</Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={loading || !approvalHistory.current.length || action !== null}
                onClick={previousApprovals}
              >
                Aceites anteriores
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={loading || !view.pagination?.nextApprovalId || action !== null}
                onClick={nextApprovals}
              >
                Próximos aceites
              </Button>
            </div>
          </details>
          <p className="text-sm text-muted-foreground">
            Cotações gerais do catálogo: {view.quotes.open} vigentes, {view.quotes.claimed}{' '}
            reservadas por pedido e {view.quotes.expired} expiradas.
          </p>
        </>
      )}
      {historyOfferId ? (
        <FamilyPriceHistory
          key={historyOfferId}
          offerId={historyOfferId}
          onClose={() => setHistoryOfferId(null)}
        />
      ) : null}
      <RevisionDialog
        scope={scope}
        action={action}
        view={view}
        send={send}
        onClose={() => setAction(null)}
        onDone={() => {
          setAction(null)
          void load()
        }}
        onFailure={() => void load()}
      />
    </Card>
  )
}

type Send = ReturnType<typeof useCommunityRequests>['send']

/**
 * Um id por intenção e por pedido: repetir depois de resposta perdida consulta a mesma
 * operação; corrigir um campo só gera id novo para o pedido que mudou.
 */
function useOperation() {
  const current = useRef(new Map<string, { fingerprint: string; id: string }>())
  return (name: string, fingerprint: string) => {
    const known = current.current.get(name)
    if (known?.fingerprint === fingerprint) return known.id
    const id = crypto.randomUUID()
    current.current.set(name, { fingerprint, id })
    return id
  }
}

function RevisionDialog({
  scope,
  action,
  view,
  send,
  onClose,
  onDone,
  onFailure,
}: {
  action: Action | null
  scope: 'sale' | 'homologation'
  view: FamilyPricingStateView | null
  send: Send
  onClose: () => void
  onDone: () => void
  /** Falha (conflito, aceite inválido): a página relê o estado; o diálogo continua aberto. */
  onFailure: () => void
}) {
  const id = useId()
  const operation = useOperation()
  const [fields, setFields] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const actionKey = action
    ? `${action.kind}:${action.kind === 'revoke' ? action.approvalId : action.offerId}`
    : null
  useEffect(() => {
    setFields(actionKey?.startsWith('draft:') ? { guaranteeDays: '7' } : {})
    setError(null)
  }, [actionKey])
  if (!action || !view) return null
  // Sempre o estado mais recente: depois de um conflito, o head e o rascunho são relidos.
  const offer: OfferState | null =
    action.kind === 'revoke'
      ? null
      : (view.offers.find((item) => item.offerId === action.offerId) ?? null)
  const approval: Approval | null =
    action.kind === 'revoke'
      ? (view.approvals.find((item) => item.id === action.approvalId) ?? null)
      : null
  if (action.kind === 'revoke' ? !approval : !offer) return null
  const latest = offer?.revisions[0]
  // Capturado aqui: dentro da função assíncrona o TypeScript não mantém o estreitamento.
  const currentSourceSha256 = view.sourceSha256
  const value = (name: string) => fields[name] ?? ''
  const field = (name: string, label: string, props: Record<string, unknown> = {}) => (
    <label htmlFor={`${id}-${name}`} className="block space-y-2 text-sm font-medium">
      {label}
      <Input
        id={`${id}-${name}`}
        required
        value={value(name)}
        onChange={(event) => setFields((old) => ({ ...old, [name]: event.target.value }))}
        disabled={saving}
        {...props}
      />
    </label>
  )

  async function submit() {
    if (saving || !action) return
    setError(null)
    const trimmed = Object.fromEntries(
      Object.entries(fields).map(([name, text]) => [name, text.trim()]),
    )
    try {
      setSaving(true)
      if (action.kind === 'revoke') {
        if (!trimmed.reason) throw new Error('Explique por que o aceite será revogado.')
        await send(`/api/catalog/family-prices/approvals/${action.approvalId}/revoke`, 'POST', {
          reason: trimmed.reason,
        })
      } else if (!offer) {
        throw new Error('Esta oferta não está mais na lista. Atualize as revisões.')
      } else if (action.kind === 'draft') {
        const guaranteeDays = Number(trimmed.guaranteeDays)
        if (
          !trimmed.termsVersion ||
          !trimmed.termsUrl?.startsWith('https://') ||
          !SHA256.test(trimmed.termsSha256 ?? '') ||
          !Number.isInteger(guaranteeDays) ||
          guaranteeDays < 0 ||
          guaranteeDays > 365
        )
          throw new Error(
            'Informe a versão, o endereço https e o SHA-256 (64 caracteres) dos termos, e a garantia em dias.',
          )
        const body = {
          offerId: offer.offerId,
          expectedPreviousRevision: offer.latestRevision,
          sourceCode: offer.code,
          terms: {
            version: trimmed.termsVersion,
            sha256: trimmed.termsSha256,
            documentUrl: trimmed.termsUrl,
          },
          guaranteeDays,
        }
        await send('/api/catalog/family-prices/revisions', 'POST', {
          ...body,
          revisionId: operation('revision', JSON.stringify(body)),
        })
      } else if (action.kind === 'publish') {
        if (latest?.state !== 'draft') throw new Error('Não há revisão para publicar.')
        for (const prefix of ['pricing', 'delivery'])
          if (
            !trimmed[`${prefix}Url`]?.startsWith('https://') ||
            !SHA256.test(trimmed[`${prefix}Sha256`] ?? '')
          )
            throw new Error(
              'Informe o endereço https e o SHA-256 (64 caracteres) dos dois documentos de aceite.',
            )
        if (latest.sourceSha256 !== currentSourceSha256)
          throw new Error('Rascunho feito com outra versão da tabela de preços. Descarte-o.')
        // Cada aceite tem id próprio: corrigir um documento não duplica o outro aceite.
        const refs: Record<string, string> = {}
        for (const [kind, prefix] of [
          ['pricing', 'pricing'],
          ['delivery_qualification', 'delivery'],
        ] as const) {
          const document = {
            scope,
            revision: latest.id,
            url: trimmed[`${prefix}Url`],
            sha256: trimmed[`${prefix}Sha256`],
          }
          refs[prefix] = operation(prefix, JSON.stringify(document))
          await send('/api/catalog/family-prices/approvals', 'POST', {
            approvalId: refs[prefix],
            kind,
            scope,
            revisionIds: [latest.id],
            documentUrl: document.url,
            documentSha256: document.sha256,
          })
        }
        const publish = {
          revision: latest.id,
          expectedHeadId: offer.head?.revisionId ?? null,
          pricingApprovalRecordRef: refs.pricing,
          deliveryQualificationRecordRef: refs.delivery,
        }
        await send(`/api/catalog/family-prices/revisions/${latest.id}/publish`, 'POST', {
          operationId: operation('publish', JSON.stringify(publish)),
          expectedHeadId: publish.expectedHeadId,
          pricingApprovalRecordRef: publish.pricingApprovalRecordRef,
          deliveryQualificationRecordRef: publish.deliveryQualificationRecordRef,
        })
      } else {
        // Retirar a revisão publicada ou descartar o rascunho pendente (mesma operação no Catalog).
        const target =
          action.kind === 'discard'
            ? latest?.state === 'draft'
              ? latest.id
              : null
            : offer.head?.state === 'published'
              ? offer.head.revisionId
              : null
        if (!target)
          throw new Error(
            action.kind === 'discard'
              ? 'Não há rascunho para descartar.'
              : 'Não há revisão publicada para retirar.',
          )
        if (!trimmed.reason)
          throw new Error(
            action.kind === 'discard'
              ? 'Explique por que o rascunho será descartado.'
              : 'Explique por que a revisão será retirada.',
          )
        await send(`/api/catalog/family-prices/revisions/${target}/withdraw`, 'POST', {
          operationId: operation('withdraw', JSON.stringify({ target, reason: trimmed.reason })),
          reason: trimmed.reason,
        })
      }
      onDone()
    } catch (cause) {
      if (!isCanceledCommunityRequest(cause)) onFailure()
      if (!isCanceledCommunityRequest(cause))
        setError(
          message(
            cause,
            'Não foi possível confirmar. Tente de novo para consultar a mesma operação.',
          ),
        )
    } finally {
      setSaving(false)
    }
  }

  const title =
    action.kind === 'discard'
      ? 'Descartar o rascunho'
      : action.kind === 'revoke'
        ? 'Revogar o aceite'
        : action.kind === 'draft'
          ? 'Nova revisão de preço'
          : action.kind === 'publish'
            ? `Publicar revisão ${latest?.revision ?? ''}`
            : 'Retirar a revisão publicada'
  return (
    <Dialog
      open
      onClose={onClose}
      title={title}
      description={
        offer?.name ??
        'Revogar não despublica revisões já publicadas. Para parar a cotação, retire a revisão.'
      }
      className="max-w-2xl"
      footer={
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          <Button type="submit" form={`${id}-form`} disabled={saving}>
            {saving ? <Spinner /> : null}
            {action.kind === 'discard'
              ? 'Descartar rascunho'
              : action.kind === 'revoke'
                ? 'Revogar aceite'
                : action.kind === 'draft'
                  ? 'Criar revisão'
                  : action.kind === 'publish'
                    ? 'Registrar aceites e publicar'
                    : 'Retirar revisão'}
          </Button>
        </div>
      }
    >
      <form
        id={`${id}-form`}
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        {action.kind === 'draft' ? (
          <>
            <p className="text-sm text-muted-foreground">
              O preço vem da tabela de preços em vigor. Aqui você só informa os termos e a garantia
              desta revisão.
            </p>
            {field('termsVersion', 'Versão dos termos', { maxLength: 120 })}
            {field('termsUrl', 'Endereço dos termos (https)', { type: 'url', maxLength: 2000 })}
            {field('termsSha256', 'SHA-256 dos termos', { maxLength: 64, spellCheck: false })}
            {field('guaranteeDays', 'Garantia (dias)', { inputMode: 'numeric', maxLength: 3 })}
          </>
        ) : action.kind === 'publish' && latest ? (
          <>
            <p className="text-sm">
              <span className="font-bold tabular-nums">{formatCents(latest.priceCents)}</span> ·
              termos {latest.termsVersion} · garantia de {latest.guaranteeDays} dias
            </p>
            <p className="text-sm text-muted-foreground">
              {scope === 'sale'
                ? 'Estes aceites autorizam a venda em produção. Confira os documentos de preço e de entrega antes de publicar. A ativação das vendas é uma etapa separada.'
                : 'Os aceites ficam registrados como homologação. A venda exige ativação em produção.'}
            </p>
            {field('pricingUrl', 'Documento do aceite de preço (https)', {
              type: 'url',
              maxLength: 2000,
            })}
            {field('pricingSha256', 'SHA-256 do aceite de preço', {
              maxLength: 64,
              spellCheck: false,
            })}
            {field('deliveryUrl', 'Documento da qualificação da entrega (https)', {
              type: 'url',
              maxLength: 2000,
            })}
            {field('deliverySha256', 'SHA-256 da qualificação da entrega', {
              maxLength: 64,
              spellCheck: false,
            })}
          </>
        ) : (
          <label htmlFor={`${id}-reason`} className="block space-y-2 text-sm font-medium">
            {action.kind === 'revoke'
              ? 'Motivo da revogação'
              : action.kind === 'discard'
                ? 'Motivo do descarte'
                : 'Motivo da retirada'}
            <Textarea
              id={`${id}-reason`}
              required
              maxLength={500}
              value={value('reason')}
              onChange={(event) => setFields((old) => ({ ...old, reason: event.target.value }))}
              disabled={saving}
            />
          </label>
        )}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </form>
    </Dialog>
  )
}
