import { expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

/**
 * O trabalho da faixa embaixo do desenho entregue (`PintaSubmissionDocument`). O editor e a leitura
 * autorizada são dublês (o canvas não roda no happy-dom): o que se confere é que o painel lê o
 * desenho de cima já aberto. Roda à parte (`tests/pinta-submission-faixa-work.test.ts`).
 */
let raiz: unknown = null
mock.module('@/components/pinta/pinta-embed', () => ({
  PintaEmbed: () => <div data-testid="pinta-project" />,
}))
mock.module('@/lib/pinta-lesson-review', () => ({
  pintaReviewURL: () => '/api/members/blocks/b/studio-submissions/u/pinta-document',
  loadPintaReviewDocumentURL: async () => ({ json: '{}', root: raiz, assets: [] }),
  downloadPintaReviewDocument: async () => {},
}))

const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { PintaSubmissionDocument } = await import(
  '../../src/components/pinta/pinta-submission-document'
)

const snapshot = { requestId: 'r', copyGeneration: 'g', source: { itemId: 'b' } } as never
const scope = { kind: 'submission', userId: 'u', blockId: 'b' } as const

async function abrir(root: unknown) {
  raiz = root
  const container = document.createElement('div')
  document.body.append(container)
  const tela = createRoot(container)
  await act(async () => tela.render(<PintaSubmissionDocument snapshot={snapshot} scope={scope} />))
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  return {
    container,
    async fechar() {
      await act(async () => tela.unmount())
      container.remove()
    },
  }
}

test('com o trabalho do Arquiteto, o painel aparece embaixo do desenho', async () => {
  const tela = await abrir({
    id: 'a',
    name: 'Herói',
    kind: 'vector-sprite',
    arquiteto: {
      criterios: [{ id: 'c1', nome: 'Lê de longe', estado: 'naoPassou', evidencia: '' }],
    },
  })
  expect(tela.container.querySelector('[data-testid="pinta-project"]') !== null).toBe(true)
  const painel = tela.container.querySelector('[aria-label="Trabalho da faixa"]')
  expect(painel !== null).toBe(true)
  expect(painel?.textContent ?? '').toContain('Trabalho da faixa Arquiteto')
  expect(painel?.textContent ?? '').toContain('Lê de longe: Não passou')
  await tela.fechar()
})

test('sem trabalho da faixa, só o desenho', async () => {
  const tela = await abrir({ id: 'a', name: 'Herói', kind: 'pixel-sprite' })
  expect(tela.container.querySelector('[data-testid="pinta-project"]') !== null).toBe(true)
  expect(tela.container.querySelector('[aria-label="Trabalho da faixa"]') === null).toBe(true)
  await tela.fechar()
})
