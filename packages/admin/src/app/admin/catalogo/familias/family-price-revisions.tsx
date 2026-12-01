'use client'

import {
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

type OfferState = FamilyPricingStateView['offers'][number]
type Action =
  | { kind: 'draft' | 'publish' | 'withdraw'; offer: OfferState }
  | { kind: 'revoke'; approval: FamilyPricingStateView['approvals'][number] }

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
  audience,
  refreshKey,
}: {
  audience: 'kids'
  /** Muda quando a página prepara o catálogo: a lista é relida. */
  refreshKey: string | null
}) {
  const { get, send } = useCommunityRequests(audience)
  const [view, setView] = useState<FamilyPricingStateView | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [action, setAction] = useState<Action | null>(null)
  const load = useCallback(async () => {
    setLoading(true)
    setFailed(false)
    try {
      setView(
        FamilyPricingStateViewSchema.parse(await get<unknown>('/api/catalog/family-prices/state')),
      )
    } catch (error) {
      if (!isCanceledCommunityRequest(error)) setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [get])
  // biome-ignore lint/correctness/useExhaustiveDependencies: refreshKey só sinaliza releitura.
  useEffect(() => {
    void load()
  }, [load, refreshKey])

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
      ) : view.offers.length === 0 ? (
        <p className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
          Nenhuma oferta familiar preparada ainda. Prepare os rascunhos acima para começar.
        </p>
      ) : (
        <>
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
                            <p className="font-bold tabular-nums">{formatCents(head.priceCents)}</p>
                            <p className="mt-1 text-muted-foreground">
                              Revisão {head.revision}, {REVISION_STATE[head.state]} · termos{' '}
                              {head.termsVersion}
                            </p>
                          </>
                        ) : (
                          <p className="text-muted-foreground">Sem revisão publicada</p>
                        )}
                        {latest && latest.state === 'draft' ? (
                          <p className="mt-1 text-muted-foreground">
                            Revisão {latest.revision} aguardando publicação
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="align-top">
                        <div className="flex flex-wrap justify-end gap-2">
                          {latest && latest.state === 'draft' ? (
                            <Button size="sm" onClick={() => setAction({ kind: 'publish', offer })}>
                              Publicar revisão {latest.revision}
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setAction({ kind: 'draft', offer })}
                            >
                              Nova revisão
                            </Button>
                          )}
                          {offer.head?.state === 'published' ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setAction({ kind: 'withdraw', offer })}
                            >
                              Retirar
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <details className="rounded-lg border border-border px-4 py-3 text-sm">
            <summary className="cursor-pointer font-bold">
              Aceites registrados ({view.approvals.length})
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
                        onClick={() => setAction({ kind: 'revoke', approval })}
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
          </details>
          <p className="text-sm text-muted-foreground">
            Cotações: {view.quotes.open} vigentes, {view.quotes.claimed} reservadas por pedido e{' '}
            {view.quotes.expired} expiradas.
          </p>
        </>
      )}
      <RevisionDialog
        action={action}
        send={send}
        onClose={() => setAction(null)}
        onDone={() => {
          setAction(null)
          void load()
        }}
      />
    </Card>
  )
}

type Send = ReturnType<typeof useCommunityRequests>['send']

/** Um operationId por intenção: repetir depois de resposta perdida consulta a mesma operação. */
function useOperation() {
  const current = useRef<{ fingerprint: string; ids: Record<string, string> } | null>(null)
  return (fingerprint: string, names: readonly string[]) => {
    if (current.current?.fingerprint !== fingerprint)
      current.current = {
        fingerprint,
        ids: Object.fromEntries(names.map((name) => [name, crypto.randomUUID()])),
      }
    return current.current.ids
  }
}

function RevisionDialog({
  action,
  send,
  onClose,
  onDone,
}: {
  action: Action | null
  send: Send
  onClose: () => void
  onDone: () => void
}) {
  const id = useId()
  const operation = useOperation()
  const [fields, setFields] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const actionKey = action
    ? `${action.kind}:${action.kind === 'revoke' ? action.approval.id : action.offer.offerId}`
    : null
  useEffect(() => {
    setFields(actionKey?.startsWith('draft:') ? { guaranteeDays: '7' } : {})
    setError(null)
  }, [actionKey])
  if (!action) return null
  const offer = action.kind === 'revoke' ? null : action.offer
  const latest = offer?.revisions[0]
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
        await send(`/api/catalog/family-prices/approvals/${action.approval.id}/revoke`, 'POST', {
          reason: trimmed.reason,
        })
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
          offerId: action.offer.offerId,
          expectedPreviousRevision: action.offer.latestRevision,
          sourceCode: action.offer.code,
          terms: {
            version: trimmed.termsVersion,
            sha256: trimmed.termsSha256,
            documentUrl: trimmed.termsUrl,
          },
          guaranteeDays,
        }
        const ids = operation(JSON.stringify(body), ['revisionId'])
        await send('/api/catalog/family-prices/revisions', 'POST', {
          ...body,
          revisionId: ids.revisionId,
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
        const fingerprint = JSON.stringify({ revision: latest.id, ...trimmed })
        const ids = operation(fingerprint, ['pricing', 'delivery', 'publish'])
        for (const [kind, prefix] of [
          ['pricing', 'pricing'],
          ['delivery_qualification', 'delivery'],
        ] as const)
          await send('/api/catalog/family-prices/approvals', 'POST', {
            approvalId: ids[prefix],
            kind,
            scope: 'homologation',
            sourceSha256: latest.sourceSha256,
            offerIds: [action.offer.offerId],
            documentUrl: trimmed[`${prefix}Url`],
            documentSha256: trimmed[`${prefix}Sha256`],
          })
        await send(`/api/catalog/family-prices/revisions/${latest.id}/publish`, 'POST', {
          operationId: ids.publish,
          expectedHeadId: action.offer.head?.revisionId ?? null,
          pricingApprovalRecordRef: ids.pricing,
          deliveryQualificationRecordRef: ids.delivery,
        })
      } else {
        const headId = action.offer.head?.revisionId
        if (!headId) throw new Error('Não há revisão publicada para retirar.')
        if (!trimmed.reason) throw new Error('Explique por que a revisão será retirada.')
        const ids = operation(JSON.stringify({ headId, reason: trimmed.reason }), ['operation'])
        await send(`/api/catalog/family-prices/revisions/${headId}/withdraw`, 'POST', {
          operationId: ids.operation,
          reason: trimmed.reason,
        })
      }
      onDone()
    } catch (cause) {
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
    action.kind === 'revoke'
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
            {action.kind === 'revoke'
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
              Os aceites ficam registrados como homologação. Vender de verdade exige a ativação
              final, em outra etapa.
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
            {action.kind === 'revoke' ? 'Motivo da revogação' : 'Motivo da retirada'}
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
