'use client'

import {
  type FamilyCatalogPreparation,
  FamilyCatalogPreparationSchema,
  type FamilyCatalogSourceView,
  FamilyCatalogSourceViewSchema,
  type FamilyOfferBenefits,
} from '@sistemazero/core/family-commerce'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { CatalogTabs } from '@/components/admin/catalog-tabs'
import { communityPage, useCommunityRequests } from '@/components/admin/community-page'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { setPlatform } from '@/components/admin/platform-store'
import { useConfirm } from '@/components/admin/use-confirm'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import { formatCents } from '@/lib/format'
import type { Platform } from '@/lib/platform'
import { FamilyLibraryPrices } from './family-library-prices'
import { FamilyPriceRevisions } from './family-price-revisions'

function coverage(benefits: FamilyOfferBenefits): string {
  if (benefits.familyProfileCapacity && benefits.digitalCatalog)
    return `Dois adultos e até ${benefits.familyProfileCapacity} crianças. Todo o catálogo digital publicado durante a vigência: cursos e trilhas, bibliotecas, ferramentas, Arquipélago, comunidade, Clube e Mural. Oficinas à parte.`
  if (benefits.familyProfileCapacity)
    return `Até ${benefits.familyProfileCapacity} perfis. Trilhas, criação livre, Clube/Mural e Arquipélago incluídos. Bibliotecas e oficinas à parte.`
  if (benefits.additionalProfileCapacity)
    return 'Uma criança a mais na assinatura, com a mesma periodicidade e o mesmo término.'
  if (benefits.libraryProfileCapacity)
    return `Avulsa, para quem não assina. Até ${benefits.libraryProfileCapacity} perfis por licença. Acervo completo e novas atividades durante a vigência.`
  if (benefits.game) return 'Acesso ao Arquipélago por perfil.'
  return 'Ferramentas fora das aulas, por perfil.'
}

type ApprovalProps = { scope?: 'homologation' | 'sale' }
function FamilyCatalog({
  audience,
  scope = 'homologation',
}: ApprovalProps & { audience: Platform }) {
  const { get, send } = useCommunityRequests(audience)
  const [source, setSource] = useState<FamilyCatalogSourceView | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const [prepareError, setPrepareError] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<FamilyCatalogPreparation | null>(null)
  const [libraryReceipt, setLibraryReceipt] = useState<FamilyCatalogPreparation | null>(null)
  const [productScope, setProductScope] = useState<string | null>(null)
  const operation = useRef<{ id: string; source: string } | null>(null)
  const loadedSource = useRef<string | null>(null)
  const { confirm, confirmDialog } = useConfirm()
  const load = useCallback(async () => {
    if (audience !== 'kids') return
    setLoading(true)
    setLoadFailed(false)
    try {
      const nextSource = FamilyCatalogSourceViewSchema.parse(
        await get<unknown>('/api/catalog/family-prices/source'),
      )
      if (loadedSource.current !== null && loadedSource.current !== nextSource.sourceSha256) {
        operation.current = null
        setReceipt(null)
        setPrepareError(null)
      }
      loadedSource.current = nextSource.sourceSha256
      setSource(nextSource)
    } catch (error) {
      if (!isCanceledCommunityRequest(error)) setLoadFailed(true)
    } finally {
      setLoading(false)
    }
  }, [audience, get])
  useEffect(() => {
    void load()
  }, [load])

  async function prepare() {
    if (!source || preparing) return
    if (operation.current?.source !== source.sourceSha256)
      operation.current = { id: crypto.randomUUID(), source: source.sourceSha256 }
    const operationId = operation.current.id
    setPreparing(true)
    setPrepareError(null)
    try {
      const result = await send<unknown>('/api/catalog/family-prices/prepare', 'POST', {
        operationId,
        expectedSourceSha256: source.sourceSha256,
      })
      const prepared = FamilyCatalogPreparationSchema.parse(result)
      if (prepared.operationId !== operationId || prepared.sourceSha256 !== source.sourceSha256)
        throw new Error(
          'A resposta não corresponde à preparação solicitada. Confira a tabela e tente de novo.',
        )
      setReceipt(prepared)
      setLibraryReceipt(null)
      setProductScope(null)
    } catch (error) {
      if (!isCanceledCommunityRequest(error)) {
        const message =
          error &&
          typeof error === 'object' &&
          'message' in error &&
          typeof error.message === 'string'
            ? error.message
            : 'Não foi possível confirmar a preparação. Tente de novo para consultar a mesma operação.'
        setPrepareError(message)
      }
    } finally {
      setPreparing(false)
    }
  }

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Catálogo"
        description="Confira a cobertura e as condições das ofertas para famílias antes de preparar os cadastros."
        action={
          audience === 'kids' ? (
            <Button variant="outline" onClick={() => void load()} disabled={loading || preparing}>
              <RefreshCw className="size-4" aria-hidden /> Atualizar tabela
            </Button>
          ) : undefined
        }
      />
      <CatalogTabs />
      {audience !== 'kids' ? (
        <EmptyState
          title="O catálogo das famílias fica no Kids"
          description="Troque a comunidade para consultar estas condições."
          action={<Button onClick={() => setPlatform('kids')}>Abrir no Kids</Button>}
        />
      ) : loading ? (
        <div role="status" className="flex items-center gap-3 py-12 text-muted-foreground">
          <Spinner /> Carregando as condições das famílias…
        </div>
      ) : loadFailed || !source ? (
        <LoadError what="as condições das famílias" onRetry={() => void load()} />
      ) : (
        <>
          <Card className="space-y-4 p-5 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-2">
                <Badge variant="warning">Hipóteses para revisão</Badge>
                <h2 className="font-display text-xl font-bold">O que cada compra entrega</h2>
              </div>
              <Button
                disabled={preparing}
                onClick={() =>
                  confirm({
                    title: 'Preparar os cadastros das famílias?',
                    message: `Serão preparados ${source.offers.length} rascunhos de oferta. Cadastros existentes serão preservados. Depois, a gestão ainda precisa revisar termos, entrega e publicação.`,
                    confirmText: 'Preparar rascunhos',
                    onConfirm: prepare,
                  })
                }
              >
                {preparing ? <Spinner /> : null}
                {receipt ? 'Conferir preparação' : 'Preparar rascunhos'}
              </Button>
            </div>
            <p className="max-w-3xl text-[15px] text-muted-foreground">
              Os valores abaixo ainda precisam de aprovação comercial. Preparar os rascunhos não
              libera vendas. Avatar e quarto fazem parte do perfil em todos os planos.
            </p>
            {prepareError ? (
              <p role="alert" className="text-sm text-destructive">
                {prepareError}
              </p>
            ) : null}
            {receipt ? (
              <div
                role="status"
                className="rounded-lg border border-border bg-muted/40 p-4 text-sm"
              >
                <p className="font-bold">Preparação confirmada</p>
                <p className="mt-1 text-muted-foreground">
                  {receipt.products.filter((item) => item.created).length} produtos e{' '}
                  {receipt.offers.filter((item) => item.created).length} ofertas criados nesta
                  operação. Os demais cadastros já existiam e foram preservados.
                </p>
                <Link
                  href="/admin/catalogo/ofertas"
                  className="mt-3 inline-block font-bold text-foreground underline underline-offset-4"
                >
                  Conferir as ofertas cadastradas
                </Link>
              </div>
            ) : null}
          </Card>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <caption className="sr-only">
                  Preços propostos, frequência de cobrança e cobertura por licença das famílias.
                </caption>
                <TableHeader>
                  <TableRow>
                    <TableHead>Compra</TableHead>
                    <TableHead>Preço proposto</TableHead>
                    <TableHead className="hidden md:table-cell">Cobertura por licença</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {source.offers.map((offer) => (
                    <TableRow key={offer.code}>
                      <TableCell className="w-1/2 whitespace-normal align-top md:w-auto md:min-w-48">
                        <p className="font-bold">{offer.productName}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {offer.months === 1 ? 'Mensal' : `${offer.months} meses`}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-muted-foreground md:hidden">
                          {coverage(offer.benefits)}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-normal align-top md:min-w-44">
                        <p className="font-display text-lg font-bold tabular-nums">
                          {formatCents(offer.priceCents)}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {offer.pricingMode === 'subscription'
                            ? 'Por mês · renovação automática'
                            : `Pagamento único · ${offer.months} meses`}
                        </p>
                      </TableCell>
                      <TableCell className="hidden min-w-64 max-w-md whitespace-normal align-top text-sm leading-relaxed text-muted-foreground md:table-cell">
                        {coverage(offer.benefits)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
          <FamilyLibraryPrices
            onPrepared={(next) => {
              setLibraryReceipt(next)
              setProductScope(next.products[0]?.id ?? null)
            }}
          />
          {productScope ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4 text-sm">
              <p>Revisões da biblioteca preparada estão selecionadas.</p>
              <Button variant="outline" onClick={() => setProductScope(null)}>
                Ver todas as ofertas
              </Button>
            </div>
          ) : null}
          <FamilyPriceRevisions
            scope={scope}
            audience="kids"
            productId={productScope}
            refreshKey={libraryReceipt?.operationId ?? receipt?.operationId ?? null}
          />
          <details className="rounded-xl border border-border px-5 py-4 text-sm">
            <summary className="cursor-pointer font-bold">Origem e versão da tabela</summary>
            <dl className="mt-4 grid gap-2 text-muted-foreground">
              <div>
                <dt className="font-medium text-foreground">Versão</dt>
                <dd>{source.sourceVersion}</dd>
              </div>
              <div>
                <dt className="font-medium text-foreground">Identificação da fonte</dt>
                <dd className="break-all font-mono text-xs">{source.sourceSha256}</dd>
              </div>
            </dl>
          </details>
        </>
      )}
      {confirmDialog}
    </div>
  )
}
export const FamilyCatalogClient = communityPage<ApprovalProps>(FamilyCatalog)
