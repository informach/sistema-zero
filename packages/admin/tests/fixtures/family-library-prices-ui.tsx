import { afterEach, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { activityLibraryCommercialIdentityText } from '@sistemazero/core/activity-library'
import { sha256Hex } from '@sistemazero/core/security'
import { familyCatalogSourceView } from '../../../catalog/src/domain/pricing/family-catalog'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://admin.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react'),
  { createRoot } = await import('react-dom/client')
const { FamilyLibraryPrices } = await import(
  '../../src/app/admin/catalogo/familias/family-library-prices'
)
const { FamilyPriceHistory } = await import(
  '../../src/app/admin/catalogo/familias/family-price-history'
)
const { FamilyPriceRevisions } = await import(
  '../../src/app/admin/catalogo/familias/family-price-revisions'
)
const originalFetch = globalThis.fetch
const roots: { root: ReturnType<typeof createRoot>; container: HTMLDivElement }[] = []
afterEach(async () => {
  for (const { root, container } of roots.splice(0)) {
    await act(async () => root.unmount())
    container.remove()
  }
  globalThis.fetch = originalFetch
})
async function settle() {
  for (let i = 0; i < 5; i++)
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
}
function button(text: string, within: ParentNode = document) {
  const result = [...within.querySelectorAll<HTMLButtonElement>('button')].find(
    (item) => item.textContent?.trim() === text,
  )
  if (!result) throw new Error(`Botão ausente: ${text}`)
  return result
}
async function click(element: HTMLElement) {
  await act(async () => element.click())
  await settle()
}
async function render() {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  const receipts: unknown[] = []
  await act(async () =>
    root.render(<FamilyLibraryPrices onPrepared={(receipt) => receipts.push(receipt)} />),
  )
  await settle()
  return receipts
}
function sourceFixture() {
  const metadata = {
    libraryId: randomUUID(),
    slug: 'matematica-livre',
    title: 'Matemática criativa',
    metadataVersion: 3,
  }
  const library = {
    ...metadata,
    fingerprint: sha256Hex(activityLibraryCommercialIdentityText(metadata)),
  }
  return {
    library,
    source: familyCatalogSourceView(() => randomUUID(), new Date('2027-01-10T15:00:00Z'), library),
  }
}
function searchMetadata(library: ReturnType<typeof sourceFixture>['library']) {
  return {
    libraryId: library.libraryId,
    slug: library.slug,
    title: library.title,
    metadataVersion: library.metadataVersion,
  }
}
/** Dublês de transporte somente para a UI. Publicação/fonte factual são provadas nos testesSQL. */
test('busca por nome, confere dois preços e retoma a mesma preparação após resposta perdida', async () => {
  const { source, library } = sourceFixture(),
    calls: { path: string; body: unknown }[] = []
  let loseReply = true
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://admin.test'),
        body = init?.body ? JSON.parse(String(init.body)) : null
      calls.push({ path: url.pathname, body })
      if (url.pathname.endsWith('/libraries/search'))
        return Response.json({
          request: { query: '', limit: 20 },
          libraries: [searchMetadata(library)],
          nextLibraryId: null,
        })
      if (url.pathname.endsWith('/source/library')) return Response.json(source)
      if (url.pathname.endsWith('/prepare')) {
        if (loseReply) {
          loseReply = false
          return Response.json(
            { error: { code: 'UNAVAILABLE', message: 'Resposta perdida. Repita para conferir.' } },
            { status: 503 },
          )
        }
        const productId = randomUUID()
        return Response.json({
          operationId: body.operationId,
          sourceSha256: source.sourceSha256,
          preparedAt: '2027-01-10T15:00:00Z',
          library,
          products: [{ key: source.offers[0]?.productKey, id: productId, created: true }],
          offers: source.offers.map((offer) => ({
            id: randomUUID(),
            productId,
            code: offer.code,
            created: true,
          })),
        })
      }
      return Response.json({ error: { message: 'Rota inesperada.' } }, { status: 404 })
    },
    { preconnect: originalFetch.preconnect },
  )
  const receipts = await render()
  expect(document.body.textContent).not.toContain('UUID')
  await click(button('Buscar bibliotecas'))
  expect(document.body.textContent).toContain(library.title)
  await click(button('Conferir preços'))
  expect(document.body.textContent).toContain('19,90')
  expect(document.body.textContent).toContain('199,00')
  expect(document.body.textContent).toContain('Até 2 perfis por licença')
  expect(document.body.textContent).toContain('sem renovação automática')
  await click(button('Preparar biblioteca selecionada'))
  const dialog = document.querySelector<HTMLElement>('[role="dialog"]')
  if (!dialog) throw new Error('Confirmação ausente.')
  await click(button('Preparar biblioteca', dialog))
  expect(document.body.textContent).toContain('Resposta perdida')
  await click(button('Preparar biblioteca selecionada'))
  const retry = document.querySelector<HTMLElement>('[role="dialog"]')
  if (!retry) throw new Error('Confirmação de retomada ausente.')
  await click(button('Preparar biblioteca', retry))
  expect(receipts).toHaveLength(1)
  const preparations = calls.filter((row) => row.path.endsWith('/prepare'))
  expect(preparations).toHaveLength(2)
  expect(preparations[0]?.body).toEqual(preparations[1]?.body)
  expect(preparations[0]?.body).toMatchObject({
    expectedSourceSha256: source.sourceSha256,
    librarySelection: { libraryId: library.libraryId, expectedFingerprint: library.fingerprint },
  })
  expect(document.body.textContent).toContain('As duas ofertas estão selecionadas')
})
test('fonte indisponível não herda preços da seleção anterior nem declara biblioteca inexistente', async () => {
  const { library, source } = sourceFixture(),
    other = {
      libraryId: randomUUID(),
      slug: 'biblia-livre',
      title: 'Bíblia publicada',
      metadataVersion: 1,
    }
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = new URL(String(input), 'http://admin.test').pathname
      if (path.endsWith('/libraries/search'))
        return Response.json({
          request: { query: '', limit: 20 },
          libraries: [searchMetadata(library), other].sort((left, right) =>
            left.libraryId.localeCompare(right.libraryId),
          ),
          nextLibraryId: null,
        })
      const body = init?.body ? JSON.parse(String(init.body)) : null
      if (body?.libraryId === library.libraryId) return Response.json(source)
      return Response.json(
        { error: { code: 'UNAVAILABLE', message: 'Fonte temporariamente indisponível.' } },
        { status: 503 },
      )
    },
    { preconnect: originalFetch.preconnect },
  )
  await render()
  await click(button('Buscar bibliotecas'))
  const choice = (title: string) => {
    const value = [...document.querySelectorAll<HTMLButtonElement>('button')].find(
      (item) => item.getAttribute('aria-label') === `Conferir preços de ${title}`,
    )
    if (!value) throw new Error('Seleção ausente.')
    return value
  }
  await click(choice(library.title))
  expect(button('Preparar biblioteca selecionada').disabled).toBe(false)
  await click(choice(other.title))
  expect(document.body.textContent).toContain('Fonte temporariamente indisponível')
  expect(
    [...document.querySelectorAll('button')].some((item) =>
      item.textContent?.includes('Preparar biblioteca'),
    ),
  ).toBe(false)
  expect(document.body.textContent).not.toContain('Nenhuma biblioteca publicada')
})

test('histórico navega versões e eventos mais antigos preservando o head atual e precisão do cursor', async () => {
  const offerId = randomUUID(),
    productId = randomUUID(),
    lastPublicationId = randomUUID(),
    currentHeadId = randomUUID(),
    calls: URL[] = []
  const revision = (version: number) => ({
    id: randomUUID(),
    revision: version,
    state: 'published',
    priceCents: 1990,
    sourceSha256: 'a'.repeat(64),
    termsVersion: `termos-${version}`,
    termsUrl: 'https://terms.example.invalid/library',
    guaranteeDays: 7,
    createdAt: '2027-01-10T15:00:00Z',
    createdBy: randomUUID(),
  })
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const url = new URL(String(input), 'http://admin.test')
      calls.push(url)
      const olderRevision = url.searchParams.has('revisionBefore'),
        olderPublication = url.searchParams.has('publicationBeforeId')
      return Response.json({
        generatedAt: '2027-01-10T15:00:00Z',
        sourceSha256: 'a'.repeat(64),
        offers: [
          {
            offerId,
            productId,
            code: 'biblioteca-preco-v1',
            name: 'Biblioteca de Matemática',
            offerStatus: 'draft',
            productStatus: 'draft',
            offerVersion: 0,
            offerPriceCents: 1990,
            latestRevision: 21,
            head: {
              revisionId: currentHeadId,
              revision: 21,
              state: 'published',
              priceCents: 1990,
              termsVersion: 'termos-21',
            },
            revisions: olderRevision
              ? [revision(1)]
              : Array.from({ length: 20 }, (_, index) => revision(21 - index)),
            publications: Array.from({ length: olderPublication ? 1 : 20 }, (_, index) => ({
              operationId: index === 19 ? lastPublicationId : randomUUID(),
              revisionId: randomUUID(),
              revision: olderPublication ? 1 : 21 - index,
              kind: 'publish',
              actorUserId: randomUUID(),
              happenedAt: '2027-01-10T15:00:00Z',
              reason: null,
            })),
            history: {
              revisionsTotal: 21,
              publicationsTotal: 21,
              nextRevisionBefore: olderRevision ? null : 2,
              nextPublicationBefore: olderPublication
                ? null
                : {
                    happenedAt: '2027-01-10T15:00:00.123456Z',
                    kind: 'publish',
                    operationId: lastPublicationId,
                  },
            },
          },
        ],
        approvals: [],
        quotes: { open: 0, claimed: 0, expired: 0 },
        pagination: { nextOfferId: null, nextApprovalId: null },
      })
    },
    { preconnect: originalFetch.preconnect },
  )
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  await act(async () => root.render(<FamilyPriceHistory offerId={offerId} onClose={() => {}} />))
  await settle()
  expect(document.body.textContent).toContain('Última revisão registrada: 21. Revisão vigente: 21.')
  await click(button('Carregar revisões mais antigas'))
  expect(document.body.textContent).toContain('Revisão 1')
  expect(document.body.textContent).toContain('Última revisão registrada: 21. Revisão vigente: 21.')
  await click(button('Carregar publicações mais antigas'))
  expect(calls.at(-1)?.searchParams.get('revisionBefore')).toBe('2')
  expect(calls.at(-1)?.searchParams.get('publicationBeforeAt')).toBe('2027-01-10T15:00:00.123456Z')
  expect(calls.at(-1)?.searchParams.get('publicationBeforeId')).toBe(lastPublicationId)
  expect(button('Carregar publicações mais antigas').disabled).toBe(true)
})

test('troca de produto retira ações da coleção anterior enquanto a nova consulta está pendente', async () => {
  const previousId = randomUUID(),
    nextId = randomUUID(),
    pending = Promise.withResolvers<Response>()
  const state = (productId: string) => ({
    generatedAt: '2027-01-10T15:00:00Z',
    sourceSha256: 'a'.repeat(64),
    offers: [
      {
        offerId: productId,
        productId,
        code: `produto-${productId}`,
        name: productId === previousId ? 'Acervo antigo' : 'Acervo selecionado',
        offerStatus: 'draft',
        productStatus: 'draft',
        offerVersion: 0,
        offerPriceCents: 1990,
        latestRevision: 0,
        head: null,
        revisions: [],
        publications: [],
      },
    ],
    approvals: [],
    quotes: { open: 0, claimed: 0, expired: 0 },
    pagination: { nextOfferId: null, nextApprovalId: null },
  })
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const productId = new URL(String(input), 'http://admin.test').searchParams.get('productId')
      return productId === nextId ? pending.promise : Response.json(state(previousId))
    },
    { preconnect: originalFetch.preconnect },
  )
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  await act(async () =>
    root.render(<FamilyPriceRevisions audience="kids" refreshKey={null} productId={previousId} />),
  )
  await settle()
  expect(document.body.textContent).toContain('Acervo antigo')
  await act(async () =>
    root.render(<FamilyPriceRevisions audience="kids" refreshKey={null} productId={nextId} />),
  )
  await settle()
  try {
    expect(document.body.textContent).not.toContain('Acervo antigo')
    expect(
      [...document.querySelectorAll('button')].some(
        (item) => item.textContent?.trim() === 'Nova revisão',
      ),
    ).toBe(false)
  } finally {
    pending.resolve(Response.json(state(nextId)))
    await settle()
  }
})

test('página vazia mantém retorno ao inventário sem declarar que não há ofertas', async () => {
  const offerId = randomUUID(),
    productId = randomUUID()
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const later = new URL(String(input), 'http://admin.test').searchParams.has('afterOfferId')
      return Response.json({
        generatedAt: '2027-01-10T15:00:00Z',
        sourceSha256: 'a'.repeat(64),
        offers: later
          ? []
          : [
              {
                offerId,
                productId,
                code: 'oferta-existente',
                name: 'Oferta existente',
                offerStatus: 'draft',
                productStatus: 'draft',
                offerVersion: 0,
                offerPriceCents: 1990,
                latestRevision: 0,
                head: null,
                revisions: [],
                publications: [],
              },
            ],
        approvals: [],
        quotes: { open: 0, claimed: 0, expired: 0 },
        pagination: { nextOfferId: later ? null : offerId, nextApprovalId: null },
      })
    },
    { preconnect: originalFetch.preconnect },
  )
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push({ root, container })
  await act(async () => root.render(<FamilyPriceRevisions audience="kids" refreshKey={null} />))
  await settle()
  await click(button('Próximas ofertas'))
  expect(button('Ofertas anteriores').disabled).toBe(false)
  expect(document.body.textContent).not.toContain('Nenhuma oferta familiar preparada ainda')
  await click(button('Ofertas anteriores'))
  expect(document.body.textContent).toContain('Oferta existente')
})
