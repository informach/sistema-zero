import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type {
  ConversationBroadcastDetail,
  ConversationBroadcastSummary,
} from '@sistemazero/core/conversations'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act, createElement } = await import('react')
const { createRoot } = await import('react-dom/client')
const { BroadcastPanel } = await import('../src/app/admin/professor/recados/broadcast-panel')
const { SectionCompletionEditor } = await import(
  '../src/components/editor/section-completion-editor'
)
const { LessonLearningPanel } = await import('../src/components/professor/lesson-learning-panel')

function mockFetch(
  handler: (
    input: Parameters<typeof fetch>[0],
    init?: Parameters<typeof fetch>[1],
  ) => Promise<Response>,
): typeof fetch {
  return Object.assign(handler, { preconnect: globalThis.fetch.preconnect })
}

function fixture() {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const button = (label: string) => {
    const node = [...container.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === label,
    )
    if (!node) throw new Error(`Botão ausente: ${label}`)
    return node
  }
  return {
    container,
    root,
    button,
    close: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

test('the editor offers only compatible areas and reports changes that remove a required block', async () => {
  const f = fixture()
  const value = {
    version: 1 as const,
    blockIds: [],
    projectChecks: [
      {
        id: 'stage',
        label: 'Preparar a tela',
        rule: { type: 'usesBlock' as const, blockType: 'sz_g2d_setup_stage' },
      },
    ],
  }
  const workspace = {
    kind: 'studio',
    initialProject: { installedExtensions: [{ id: 'game-2d' }] },
    allowBlocks: ['sz_g2d_setup_stage', 'sz_val_number'],
  }
  try {
    await act(async () =>
      f.root.render(
        createElement(SectionCompletionEditor, {
          value,
          workspace,
          candidates: [],
          hasStudio: true,
          onChange: () => {},
        }),
      ),
    )
    const label = [...f.container.querySelectorAll('label')].find((node) =>
      node.textContent?.includes('Encaixado na área'),
    )!
    expect([...label.querySelectorAll('option')].map((option) => option.value)).toEqual([
      '',
      'start',
    ])
    await act(async () =>
      f.root.render(
        createElement(SectionCompletionEditor, {
          value,
          workspace: { ...workspace, allowBlocks: ['sz_val_number'] },
          candidates: [],
          hasStudio: true,
          onChange: () => {},
        }),
      ),
    )
    expect(f.container.textContent).toContain('O bloco do objetivo não está disponível')
  } finally {
    await f.close()
  }
})

function broadcastSummary(
  id: string,
  changes: Partial<ConversationBroadcastSummary> = {},
): ConversationBroadcastSummary {
  return {
    id,
    authorId: '99999999-9999-4999-8999-999999999999',
    authorName: 'Equipe',
    title: 'Oficina',
    audience: { kind: 'kids' },
    state: 'confirmed',
    createdAt: '2026-12-02T12:00:00.000000Z',
    confirmedAt: '2026-12-02T12:00:00.000000Z',
    cancelledAt: null,
    isAuthor: true,
    recipients: 0,
    pending: 0,
    delivered: 0,
    cancelled: 0,
    read: 0,
    preparation: { expectedRecipients: null, complete: true },
    ...changes,
  }
}
function broadcastDetail(
  summary: ConversationBroadcastSummary,
  items: ConversationBroadcastDetail['items'] = [],
  nextCursor: string | null = null,
): ConversationBroadcastDetail {
  return {
    ...summary,
    body: 'Mensagem',
    manifestHash: 'a'.repeat(64),
    matchingRecipients: summary.recipients,
    items,
    nextCursor,
  }
}

test('a closed recipient request cannot replace another broadcast opened later', async () => {
  const f = fixture(),
    originalFetch = globalThis.fetch,
    oldId = randomUUID(),
    currentId = randomUUID(),
    pendingOld = Promise.withResolvers<Response>(),
    old = broadcastSummary(oldId, { title: 'antigo' }),
    current = broadcastSummary(currentId, { title: 'atual' })
  globalThis.fetch = mockFetch(async (input) => {
    const url = new URL(String(input), 'http://localhost')
    if (url.pathname.endsWith(`/${oldId}`)) return pendingOld.promise
    if (url.pathname.endsWith(`/${currentId}`)) return Response.json(broadcastDetail(current))
    return Response.json({ items: [old, current], nextCursor: null })
  })
  try {
    await act(async () => f.root.render(createElement(BroadcastPanel, { courses: [] })))
    await act(async () => f.button('Recados enviados').click())
    await act(async () => f.button('Ver quem recebeu').click())
    await act(async () => f.button('Voltar aos recados enviados').click())
    const currentButton = [...f.container.querySelectorAll('button')].filter(
      (button) => button.textContent === 'Ver quem recebeu',
    )[1]
    if (!currentButton) throw new Error('Segundo envio ausente')
    await act(async () => currentButton.click())
    await act(async () => pendingOld.resolve(Response.json(broadcastDetail(old))))
    expect(f.container.querySelector('strong')?.textContent).toBe('atual')
  } finally {
    await f.close()
    globalThis.fetch = originalFetch
  }
})

test('detalhe dos destinatários atualiza a entrega e o acesso à conversa durante o polling', async () => {
  const f = fixture(),
    originalFetch = globalThis.fetch,
    originalInterval = globalThis.setInterval,
    broadcastId = randomUUID(),
    profileId = randomUUID(),
    conversationId = randomUUID()
  const ticks: (() => void)[] = []
  let delivered = false,
    detailReads = 0,
    listReads = 0
  globalThis.setInterval = ((callback: () => void, delay: number) => {
    if (delay === 5000) ticks.push(callback)
    return originalInterval(callback, delay === 5000 ? 1_000_000 : delay)
  }) as typeof setInterval
  const summary = () =>
    broadcastSummary(broadcastId, {
      recipients: 1,
      pending: delivered ? 0 : 1,
      delivered: delivered ? 1 : 0,
      preparation: { expectedRecipients: 1, complete: true },
    })
  globalThis.fetch = mockFetch(async (input) => {
    if (new URL(String(input), 'http://localhost').pathname.endsWith(`/${broadcastId}`)) {
      detailReads++
      return Response.json(
        broadcastDetail(summary(), [
          {
            subject: { kind: 'learner_profile', profileId },
            displayName: 'Alice',
            conversationId,
            status: delivered ? 'delivered' : 'pending',
            cancellationReason: null,
            read: false,
          },
        ]),
      )
    }
    listReads++
    return Response.json({ items: [summary()], nextCursor: null })
  })
  try {
    await act(async () => f.root.render(createElement(BroadcastPanel, { courses: [] })))
    await act(async () => f.button('Recados enviados').click())
    await act(async () => f.button('Ver quem recebeu').click())
    expect(f.container.textContent).toContain('Enviando')
    delivered = true
    await act(async () => {
      for (const tick of ticks) tick()
    })
    expect(listReads).toBe(2)
    expect(detailReads).toBe(2)
    expect(f.container.textContent).toContain('Recebeu')
    expect(f.container.textContent).toContain('Abrir o recado')
  } finally {
    await f.close()
    globalThis.fetch = originalFetch
    globalThis.setInterval = originalInterval
  }
})

test('simulação reavalia o projeto quando a regra muda', async () => {
  const f = fixture()
  const initial = {
    version: 1 as const,
    blockIds: [],
    projectChecks: [
      {
        id: 'check',
        label: 'Preparar a tela',
        rule: { type: 'usesBlock' as const, blockType: 'sz_frame_start' },
      },
    ],
  }
  try {
    await act(async () =>
      f.root.render(
        createElement(SectionCompletionEditor, {
          value: initial,
          candidates: [],
          hasStudio: true,
          onChange: () => {},
        }),
      ),
    )
    const input = f.container.querySelector<HTMLInputElement>('input[type="file"]')!
    const file = new File(
      [JSON.stringify({ blocksState: { blocks: { blocks: [{ type: 'sz_frame_start' }] } } })],
      'projeto.sz',
    )
    Object.defineProperty(input, 'files', { configurable: true, value: [file] })
    await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })))
    expect(f.container.textContent).toContain('Cumprido: Preparar a tela')
    await act(async () =>
      f.root.render(
        createElement(SectionCompletionEditor, {
          value: {
            ...initial,
            projectChecks: [
              {
                ...initial.projectChecks[0]!,
                rule: { type: 'usesBlock', blockType: 'sz_g2d_setup_stage', inputs: { W: 800 } },
              },
            ],
          },
          candidates: [],
          hasStudio: true,
          onChange: () => {},
        }),
      ),
    )
    expect(f.container.textContent).toContain('Falta: Preparar a tela')
    expect(f.container.textContent).not.toContain('Cumprido: Preparar a tela')
  } finally {
    await f.close()
  }
})

test('evidência de bloco removido continua visível e disponível para download', async () => {
  const f = fixture(),
    originalFetch = globalThis.fetch
  globalThis.fetch = mockFetch(async () =>
    Response.json({
      lessonId: 'lesson',
      lessonTitle: 'Aula',
      userId: 'child',
      sectionId: 'section',
      sections: [
        {
          id: 'section',
          title: 'Etapa',
          objective: '',
          intent: 'closing',
          blockIds: ['new-block'],
          workspaceBlockId: null,
          externalTool: null,
          pendingMedia: [],
        },
      ],
      blocks: [],
      attempts: [],
      activities: [],
      evidence: [
        {
          id: 'historical',
          kind: 'studio',
          blockId: 'removed-block',
          sectionId: null,
          revision: 'original',
          createdAt: '2026-09-11T12:00:00Z',
          payload: { score: 100 },
        },
      ],
    }),
  ) as typeof fetch
  try {
    await act(async () =>
      f.root.render(
        createElement(LessonLearningPanel, {
          conversationId: 'conversation',
        }),
      ),
    )
    const open = [...f.container.querySelectorAll('button')][0]!
    await act(async () => open.click())
    expect(f.container.textContent).toContain('Etapa')
    expect(f.container.textContent).toContain('Revisão avaliada: original')
    expect(f.container.textContent).toContain('removed-block')
    expect(f.container.querySelector('a[download]')?.getAttribute('href')).toContain(
      '/teacher-threads/conversation/learning-evidence/historical',
    )
  } finally {
    await f.close()
    globalThis.fetch = originalFetch
  }
})

test('a slower simulation file cannot overwrite the most recently selected project', async () => {
  const f = fixture()
  let finishFirst!: (value: string) => void
  const oldFile = new File([], 'antigo.sz')
  Object.defineProperty(oldFile, 'text', {
    value: () =>
      new Promise<string>((resolve) => {
        finishFirst = resolve
      }),
  })
  const value = {
    version: 1 as const,
    blockIds: [],
    projectChecks: [
      {
        id: 'check',
        label: 'Preparar a tela',
        rule: { type: 'usesBlock' as const, blockType: 'sz_frame_start' },
      },
    ],
  }
  try {
    await act(async () =>
      f.root.render(
        createElement(SectionCompletionEditor, {
          value,
          candidates: [],
          hasStudio: true,
          onChange: () => {},
        }),
      ),
    )
    const input = f.container.querySelector<HTMLInputElement>('input[type="file"]')!
    const select = async (file: File) => {
      Object.defineProperty(input, 'files', { configurable: true, value: [file] })
      await act(async () => {
        input.dispatchEvent(new Event('change', { bubbles: true }))
      })
    }
    await select(oldFile)
    await select(new File(['{}'], 'mais-recente.sz'))
    expect(f.container.textContent).toContain('Falta: Preparar a tela')
    await act(async () =>
      finishFirst(
        JSON.stringify({ blocksState: { blocks: { blocks: [{ type: 'sz_frame_start' }] } } }),
      ),
    )
    expect(f.container.textContent).toContain('Falta: Preparar a tela')
    expect(f.container.textContent).not.toContain('Cumprido: Preparar a tela')
  } finally {
    await f.close()
  }
})

test('polling refreshes all recipient pages already opened, including read receipts', async () => {
  const f = fixture(),
    originalFetch = globalThis.fetch,
    originalInterval = globalThis.setInterval,
    originalClear = globalThis.clearInterval,
    broadcastId = randomUUID()
  const ticks = new Map<ReturnType<typeof setInterval>, () => void>(),
    children = Array.from({ length: 51 }, () => ({
      profileId: randomUUID(),
      conversationId: randomUUID(),
    })),
    boundary = children[49]
  if (!boundary) throw new Error('Limite de página ausente')
  let delivered = false
  const cursors: (string | null)[] = []
  globalThis.setInterval = ((callback: () => void, delay: number) => {
    const timer = originalInterval(callback, delay === 5000 ? 1_000_000 : delay)
    if (delay === 5000) ticks.set(timer, callback)
    return timer
  }) as typeof setInterval
  globalThis.clearInterval = ((timer) => {
    ticks.delete(timer as ReturnType<typeof setInterval>)
    originalClear(timer as ReturnType<typeof originalInterval>)
  }) as typeof clearInterval
  const summary = () =>
    broadcastSummary(broadcastId, {
      recipients: 51,
      pending: delivered ? 0 : 51,
      delivered: delivered ? 51 : 0,
      read: delivered ? 1 : 0,
      preparation: { expectedRecipients: 51, complete: true },
    })
  globalThis.fetch = mockFetch(async (input) => {
    const url = new URL(String(input), 'http://localhost')
    if (!url.pathname.endsWith(`/${broadcastId}`))
      return Response.json({ items: [summary()], nextCursor: null })
    const after = url.searchParams.get('after')
    cursors.push(after)
    if (after !== null && after !== boundary.profileId)
      throw new Error('Cursor diferente do manifesto')
    const offset = after === null ? 0 : 50,
      selected = after === null ? children.slice(0, 50) : children.slice(50)
    return Response.json(
      broadcastDetail(
        summary(),
        selected.map((child, index) => ({
          subject: { kind: 'learner_profile', profileId: child.profileId },
          displayName: `Aluno ${offset + index}`,
          conversationId: child.conversationId,
          status: delivered ? 'delivered' : 'pending',
          cancellationReason: null,
          read: delivered && offset === 50,
        })),
        after === null ? boundary.profileId : null,
      ),
    )
  })
  try {
    await act(async () => f.root.render(createElement(BroadcastPanel, { courses: [] })))
    await act(async () => f.button('Recados enviados').click())
    await act(async () => f.button('Ver quem recebeu').click())
    await act(async () => f.button('Ver mais crianças').click())
    expect(f.container.textContent).toContain('Aluno 50')
    delivered = true
    cursors.length = 0
    await act(async () => {
      for (const tick of ticks.values()) tick()
    })
    expect(cursors).toEqual([null, boundary.profileId])
    expect(
      [...f.container.querySelectorAll('button')].filter(
        (button) => button.textContent === 'Abrir o recado',
      ),
    ).toHaveLength(51)
    expect(f.container.textContent).toContain('Leu')
    expect(f.container.textContent).not.toContain('Enviando')
  } finally {
    await f.close()
    globalThis.fetch = originalFetch
    globalThis.setInterval = originalInterval
    globalThis.clearInterval = originalClear
  }
})

test('historical evidence pagination keeps the first page and exposes removed sections', async () => {
  const f = fixture(),
    originalFetch = globalThis.fetch
  const evidence = (id: string, sectionId: string | null) => ({
    id,
    sectionId,
    kind: 'studio',
    blockId: 'removed-block',
    revision: 'original',
    createdAt: '2026-09-11T12:00:00Z',
    payload: { score: 100 },
  })
  globalThis.fetch = mockFetch(async (input) => {
    if (String(input).includes('/learning-evidence?')) {
      expect(String(input)).toContain('beforeId=historical')
      return Response.json({ items: [evidence('older', 'removed-section')], nextCursor: null })
    }
    return Response.json({
      lessonId: 'lesson',
      lessonTitle: 'Aula',
      userId: 'child',
      sectionId: null,
      sections: [],
      blocks: [],
      attempts: [],
      activities: [],
      evidence: [evidence('historical', null)],
      evidenceNextCursor: 'historical',
    })
  })
  try {
    await act(async () =>
      f.root.render(
        createElement(LessonLearningPanel, {
          conversationId: 'conversation',
        }),
      ),
    )
    await act(async () => f.button('Acompanhamento da aula').click())
    await act(async () => f.button('Ver registros anteriores').click())
    expect(f.container.querySelectorAll('a[download]')).toHaveLength(2)
    expect(f.container.textContent).toContain('removed-section')
    expect(f.container.textContent).not.toContain('Ver registros anteriores')
  } finally {
    await f.close()
    globalThis.fetch = originalFetch
  }
})
