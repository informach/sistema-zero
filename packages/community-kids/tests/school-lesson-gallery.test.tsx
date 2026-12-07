import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'

/**
 * D3 (Sistema Zero Escola): a galeria da aula no tablet e em casa do perfil que veio da escola. A
 * criança escolhe entre os trabalhos DESTA aula (o rascunho guardado de cada editor do Pinta ou do
 * Estúdio da aula, lido na nuvem canônica do C1/C3b), nunca as criações livres. No tablet a entrega
 * vai pelo caminho de sempre da aula, que o documento desvia ao BFF do crachá; em casa, pelo BFF de
 * casa. Só o bloco e a revisão de cada trabalho vão no pedido. Compara textos e booleanos.
 */
const SESSAO = '33333333-3333-4333-8333-333333333333'
const AULA = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1'
const GALERIA = 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1'
const DESENHO = 'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1'
const OUTRO = 'd2d2d2d2-d2d2-4d2d-8d2d-d2d2d2d2d2d2'
const PERFIL = '22222222-cccc-4222-8222-222222222222'
const previousUrl = location.href
const happy: unknown = Reflect.get(window, 'happyDOM')
function setUrl(url: string) {
  if (happy && typeof happy === 'object' && 'setURL' in happy && typeof happy.setURL === 'function')
    happy.setURL(url)
}
// A página do tablet: endereço de verdade, a prova da sessão e o BFF do player do crachá.
setUrl(`http://kids.test/escola/aula/${AULA}`)
const previousHead = document.head.innerHTML
document.head.innerHTML = `<meta name="sz-session" content="${SESSAO}"><meta name="sz-lesson-api" content="/api/escola/membros">`
const { LessonGalleryWorks, LESSON_GALLERY_WORKS_COPY } = await import(
  '@sistemazero/member-shell/components/lesson-gallery-works'
)
const { LessonPlayerProvider } = await import(
  '@sistemazero/member-shell/components/lesson-player-context'
)
const { lessonGalleryWorks } = await import('@sistemazero/member-shell/lib/lesson-gallery-works')
const { createSchoolLessonDraftCloud } = await import(
  '@sistemazero/member-shell/lib/school-lesson-draft-transport'
)
const { pageSessionId } = await import('@sistemazero/member-shell/lib/session-fetch')
const { schoolOriginGalleryDeliveryUrl } = await import('../src/lib/school-origin-lesson')
afterAll(() => {
  document.head.innerHTML = previousHead
  setUrl(previousUrl)
})

const lesson = {
  blocks: [
    { id: 'texto', kind: 'rich_text', content: { kind: 'rich_text', markdown: 'Desenhe.' } },
    {
      id: DESENHO,
      kind: 'pinta',
      content: { kind: 'pinta', initialAsset: null, purpose: 'experiment' },
    },
    { id: OUTRO, kind: 'pinta', content: { kind: 'pinta', initialAsset: null } },
    { id: 'molde', kind: 'molda', content: { kind: 'molda' } },
    {
      id: GALERIA,
      kind: 'pinta',
      content: { kind: 'pinta', initialAsset: null, gallery: { minItems: 1, maxItems: 1 } },
    },
  ],
  sections: [
    { title: 'Desenhe o farol', blockIds: ['texto', DESENHO, OUTRO], workspaceBlockId: DESENHO },
    { title: 'Entregue', blockIds: [GALERIA], workspaceBlockId: null },
  ],
}
const galleryBlock = {
  id: GALERIA,
  kind: 'pinta',
  sortOrder: 4,
  blockRevision: 'g'.repeat(32),
  content: { kind: 'pinta', initialAsset: null, gallery: { minItems: 1, maxItems: 1 } },
}

type Seen = { url: string; method: string; body: unknown; headers: Headers }
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

/** O que a nuvem canônica guarda de um bloco (`null` = nada guardado). */
type Stored = {
  revision: number
  name: string
  formatVersion?: number
  contentFingerprint?: string | null
  sealed?: boolean
} | null

/**
 * A nuvem canônica do tablet: por padrão, só o desenho do primeiro bloco está guardado (revisão 2,
 * o desenho selado da aula). `stored` troca o que cada bloco guarda (e pode mudar entre leituras).
 */
function cloud(saved: boolean, stored?: Record<string, Stored>) {
  const reads: string[] = []
  const shelf: Record<string, Stored> = stored ?? {
    [DESENHO]: saved ? { revision: 2, name: 'Meu farol', formatVersion: 8, sealed: true } : null,
  }
  const cloud = createSchoolLessonDraftCloud({
    lessonId: AULA,
    sessionId: SESSAO,
    fetch: async (input) => {
      const path = new URL(String(input), 'http://kids.test').pathname
      reads.push(path)
      const blockId = path.split('/').at(-1) ?? ''
      const item = path.startsWith(`/api/escola/aulas/${AULA}/rascunhos/lesson-pinta/`)
        ? shelf[blockId]
        : null
      if (item)
        return Response.json({
          item: {
            revision: item.revision,
            name: item.name,
            ...(item.formatVersion !== undefined ? { formatVersion: item.formatVersion } : {}),
            syncedAt: '2026-12-06T10:00:00.000Z',
            contentFingerprint:
              item.contentFingerprint === undefined
                ? `v1:${'a'.repeat(64)}`
                : item.contentFingerprint,
          },
          ...(item.sealed ? { pintaLessonStorage: 'pinta-lesson-sealed-v1' } : {}),
        })
      return Response.json({ item: null })
    },
  })
  return { cloud, reads, shelf }
}

function mount(options: {
  saved: boolean
  url?: (lessonId: string, blockId: string) => string
  stored?: Record<string, Stored>
  config?: { minItems: number; maxItems: number }
}) {
  const seen: Seen[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      seen.push({
        url: new URL(String(input), location.href).pathname,
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
        headers: new Headers(init?.headers),
      })
      return Response.json({ submittedAt: '2026-12-06T10:00:00.000Z' })
    }),
    { preconnect: originalFetch.preconnect },
  )
  const drafts = cloud(options.saved, options.stored)
  const config = options.config ?? { minItems: 1, maxItems: 1 }
  const refreshed: string[] = []
  render(
    <LessonPlayerProvider
      value={{
        lessonId: AULA,
        courseSlug: 'a-chave-do-farol',
        viewerId: options.url ? PERFIL : SESSAO,
        viewerWatermark: null,
        initialPositionSeconds: null,
        lessonDrafts: drafts.cloud,
        lessonGallery: options.url ? { url: options.url } : {},
        refreshAfterStudio: () => refreshed.push('estudio'),
        refreshAfterLearning: () => refreshed.push('aula'),
      }}
    >
      <LessonGalleryWorks
        block={{ ...galleryBlock, content: { ...galleryBlock.content, gallery: config } }}
        tool="pinta"
        config={config}
        works={lessonGalleryWorks(lesson, 'pinta')}
      />
    </LessonPlayerProvider>,
  )
  return { seen, refreshed, reads: drafts.reads, shelf: drafts.shelf }
}

describe('D3: a galeria da aula na escola', () => {
  test('os trabalhos são os editores desta aula da mesma ferramenta, com o nome da parte', () => {
    expect(lessonGalleryWorks(lesson, 'pinta')).toEqual([
      { blockId: DESENHO, label: 'Desenhe o farol (1)' },
      { blockId: OUTRO, label: 'Desenhe o farol (2)' },
    ])
    expect(lessonGalleryWorks(lesson, 'studio')).toEqual([])
    expect(lessonGalleryWorks({ blocks: lesson.blocks }, 'pinta')).toEqual([
      { blockId: DESENHO, label: 'Desenho 1' },
      { blockId: OUTRO, label: 'Desenho 2' },
    ])
  })

  test('no tablet: escolhe o desenho guardado nesta aula e entrega pelo BFF do crachá só com o bloco e a revisão', async () => {
    const { seen, refreshed, reads } = mount({ saved: true })
    expect(screen.queryAllByRole('button', { name: /Escolher no/ }).length).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: LESSON_GALLERY_WORKS_COPY.escolher }))
    await waitFor(() => expect(screen.queryAllByText('Meu farol').length).toBe(1))
    // O bloco sem nada guardado aparece, mas não pode ser escolhido.
    expect(screen.queryAllByText(LESSON_GALLERY_WORKS_COPY.naoGuardado).length).toBe(1)
    const radios = screen.getAllByRole('radio') as HTMLInputElement[]
    expect(radios.map((radio) => radio.disabled)).toEqual([false, true])
    // A lista veio da nuvem canônica da aula (nunca das criações livres).
    expect(reads.every((path) => path.startsWith(`/api/escola/aulas/${AULA}/rascunhos/`))).toBe(
      true,
    )
    const radio = radios[0]
    if (!radio) throw new Error('Escolha ausente.')
    fireEvent.click(radio)
    fireEvent.click(screen.getByRole('button', { name: 'Enviar (1)' }))
    await waitFor(() => expect(screen.queryAllByText('Recebido!').length).toBe(1))
    const sent = seen.filter((call) => call.method === 'POST')
    expect(sent.map((call) => call.url)).toEqual([
      `/api/escola/membros/lessons/${AULA}/blocks/${GALERIA}/gallery-delivery`,
    ])
    const body = sent[0]?.body as { requestId?: unknown; revision?: unknown; items?: unknown }
    expect(typeof body.requestId).toBe('string')
    expect({ revision: body.revision, items: body.items }).toEqual({
      revision: 'g'.repeat(32),
      items: [{ itemId: DESENHO, revision: 2 }],
    })
    expect(Object.keys(body).sort()).toEqual(['items', 'requestId', 'revision'])
    expect(sent[0]?.headers.get('x-sz-session')).toBe(pageSessionId())
    expect(sent[0]?.headers.get('x-sz-viewer')).toBe(SESSAO)
    expect(refreshed.sort()).toEqual(['aula', 'estudio'])
  })

  test('em casa do perfil que veio da escola: a entrega vai ao BFF de casa, com o perfil da aba', async () => {
    const { seen } = mount({ saved: true, url: schoolOriginGalleryDeliveryUrl })
    fireEvent.click(screen.getByRole('button', { name: LESSON_GALLERY_WORKS_COPY.escolher }))
    await waitFor(() => expect(screen.queryAllByText('Meu farol').length).toBe(1))
    const radio = screen.getAllByRole('radio')[0]
    if (!radio) throw new Error('Escolha ausente.')
    fireEvent.click(radio)
    fireEvent.click(screen.getByRole('button', { name: 'Enviar (1)' }))
    await waitFor(() => expect(screen.queryAllByText('Recebido!').length).toBe(1))
    const sent = seen.filter((call) => call.method === 'POST')
    expect(sent.map((call) => call.url)).toEqual([`/api/aulas/${AULA}/entregas/galeria/${GALERIA}`])
    expect(sent[0]?.headers.get('x-sz-viewer')).toBe(PERFIL)
  })

  test('sem trabalho guardado nesta aula, a lista diz isso e nada é enviado', async () => {
    const { seen } = mount({ saved: false })
    fireEvent.click(screen.getByRole('button', { name: LESSON_GALLERY_WORKS_COPY.escolher }))
    await waitFor(() =>
      expect(screen.queryAllByText(LESSON_GALLERY_WORKS_COPY.vazio('Pinta')).length).toBe(1),
    )
    const send = screen.getByRole('button', { name: 'Enviar' }) as HTMLButtonElement
    expect(send.disabled).toBe(true)
    expect(seen.some((call) => call.method === 'POST')).toBe(false)
  })

  test('revisão do D3: só deixa escolher o trabalho que o Members aceita; o resto diz que ainda não foi guardado', async () => {
    // O primeiro desenho foi guardado sem a impressão; o segundo não é o documento selado da aula.
    // O Members recusaria os dois: nenhum pode ser escolhido.
    const { seen } = mount({
      saved: true,
      stored: {
        [DESENHO]: {
          revision: 2,
          name: 'Sem impressão',
          formatVersion: 8,
          sealed: true,
          contentFingerprint: null,
        },
        [OUTRO]: { revision: 5, name: 'Desenho antigo', formatVersion: 8 },
      },
    })
    fireEvent.click(screen.getByRole('button', { name: LESSON_GALLERY_WORKS_COPY.escolher }))
    await waitFor(() => expect(screen.queryAllByText('Desenho antigo').length).toBe(1))
    expect(screen.queryAllByText('Sem impressão').length).toBe(1)
    expect(screen.queryAllByText(LESSON_GALLERY_WORKS_COPY.naoGuardado).length).toBe(2)
    const radios = screen.getAllByRole('radio') as HTMLInputElement[]
    expect(radios.map((radio) => radio.disabled)).toEqual([true, true])
    expect(screen.queryAllByText(LESSON_GALLERY_WORKS_COPY.vazio('Pinta')).length).toBe(1)
    const send = screen.getByRole('button', { name: 'Enviar' }) as HTMLButtonElement
    expect(send.disabled).toBe(true)
    expect(seen.some((call) => call.method === 'POST')).toBe(false)
  })

  test('revisão do D3: o desenho de um editor de outra versão não derruba a lista; só ele fica sem escolha', async () => {
    mount({
      saved: true,
      stored: {
        [DESENHO]: { revision: 2, name: 'Meu farol', formatVersion: 8, sealed: true },
        [OUTRO]: { revision: 5, name: 'De outro editor', formatVersion: 9 },
      },
    })
    fireEvent.click(screen.getByRole('button', { name: LESSON_GALLERY_WORKS_COPY.escolher }))
    await waitFor(() => expect(screen.queryAllByText('Meu farol').length).toBe(1))
    expect(screen.queryAllByRole('alert').length).toBe(0)
    expect(screen.queryAllByText(LESSON_GALLERY_WORKS_COPY.naoGuardado).length).toBe(1)
    const radios = screen.getAllByRole('radio') as HTMLInputElement[]
    expect(radios.map((radio) => radio.disabled)).toEqual([false, true])
  })

  test('revisão do D3: com menos trabalhos guardados do que a galeria pede, a lista diz quantos faltam', async () => {
    mount({ saved: true, config: { minItems: 2, maxItems: 2 } })
    fireEvent.click(screen.getByRole('button', { name: LESSON_GALLERY_WORKS_COPY.escolher }))
    await waitFor(() => expect(screen.queryAllByText('Meu farol').length).toBe(1))
    expect(screen.queryAllByText(LESSON_GALLERY_WORKS_COPY.faltam(2, 1, 'Pinta')).length).toBe(1)
    expect(screen.queryAllByText(LESSON_GALLERY_WORKS_COPY.vazio('Pinta')).length).toBe(0)
  })

  test('revisão do D3: a escolha cuja revisão mudou sai da seleção e a criança escolhe de novo', async () => {
    const { seen, shelf } = mount({ saved: true })
    fireEvent.click(screen.getByRole('button', { name: LESSON_GALLERY_WORKS_COPY.escolher }))
    await waitFor(() => expect(screen.queryAllByText('Meu farol').length).toBe(1))
    const first = screen.getAllByRole('radio')[0] as HTMLInputElement | undefined
    if (!first) throw new Error('Escolha ausente.')
    fireEvent.click(first)
    expect(first.checked).toBe(true)
    // O desenho foi guardado de novo (revisão 3) e a lista foi atualizada.
    shelf[DESENHO] = { revision: 3, name: 'Meu farol', formatVersion: 8, sealed: true }
    fireEvent.click(screen.getByRole('button', { name: LESSON_GALLERY_WORKS_COPY.atualizar }))
    await waitFor(() => expect(screen.queryAllByRole('button', { name: 'Enviar' }).length).toBe(1))
    expect((screen.getByRole('button', { name: 'Enviar' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    const again = screen.getAllByRole('radio')[0] as HTMLInputElement | undefined
    if (!again) throw new Error('Escolha ausente.')
    expect(again.checked).toBe(false)
    expect(seen.some((call) => call.method === 'POST')).toBe(false)
    // Escolhe de novo: vai a revisão nova.
    fireEvent.click(again)
    fireEvent.click(screen.getByRole('button', { name: 'Enviar (1)' }))
    await waitFor(() => expect(screen.queryAllByText('Recebido!').length).toBe(1))
    const sent = seen.filter((call) => call.method === 'POST')
    expect((sent[0]?.body as { items?: unknown }).items).toEqual([{ itemId: DESENHO, revision: 3 }])
  })
})
